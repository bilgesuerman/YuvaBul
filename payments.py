"""YuvaBul - donation payments with SMS verification (3D Secure-style step).

Ported from the odeme-platformu (Payora) project into YuvaBul's Flask server.
Flow:  create (card is authorized, money only HELD)  ->  send-otp  ->  verify-otp (money captured)
       3 wrong codes / cancel  ->  hold released, nothing is charged.

Two modes:
  * Demo (default): card authorization is simulated, nothing is charged. The SMS code is shown on screen.
  * Stripe: put STRIPE_SECRET_KEY (sk_test_...) in the .env file and `pip install stripe`.
    The donor is sent to Stripe's own payment page (Stripe Checkout); the card never reaches this server.
    Stripe only HOLDS the amount (manual capture); YuvaBul captures it after the SMS code is verified.

Rules (same as the original project): 6-digit random code, valid 3 minutes, 3 wrong attempts,
at most 5 codes per payment, only the SHA-256 hash of the code is stored, prices live on the server.
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import urllib.parse
import urllib.request
import uuid
from contextlib import closing
from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify, request

bp = Blueprint("payments", __name__)

BASE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE, "data", "payments.db")

OTP_TTL_SECONDS = 180
OTP_MAX_ATTEMPTS = 3
OTP_MAX_SENDS = 5
CURRENCY = "usd"
MERCHANT = {"tr": "YuvaBul Barınak Bağışı", "en": "YuvaBul Shelter Donation"}

# Prices live on the server (in cents, $8.00 => 800); amounts sent by the browser are never trusted.
CATALOG = {
    "food":    {"price": 800,  "emoji": "🥣", "tr": "1 haftalık mama",      "en": "One week of food"},
    "vaccine": {"price": 2000, "emoji": "💉", "tr": "Aşı paketi",           "en": "Vaccine package"},
    "vet":     {"price": 3000, "emoji": "🩺", "tr": "Veteriner kontrolü",   "en": "Vet check-up"},
    "neuter":  {"price": 8000, "emoji": "✂️", "tr": "Kısırlaştırma",        "en": "Spay / neuter"},
}

# Demo mode: no card number is ever typed; one of these test cards is chosen.
DEMO_CARDS = {"visa": "4242", "mastercard": "4444"}

MSG = {
    "tr": {
        "empty": "Bağış sepetin boş.",
        "phone": "Lütfen geçerli bir telefon numarası gir.",
        "item": "Geçersiz bağış kalemi.",
        "animal": "Geçersiz hayvan seçimi.",
        "card": "Lütfen bir kart seç.",
        "start": "Ödeme başlatılamadı.",
        "not_found": "Ödeme bulunamadı.",
        "no_verify": "Bu ödeme artık doğrulanamaz.",
        "not_auth": "Kart onayı tamamlanmadı.",
        "max_codes": "Gönderilebilecek kod sayısına ulaştın.",
        "send_fail": "Kod gönderilemedi.",
        "code_format": "Kod 6 haneli olmalı.",
        "not_waiting": "Bu ödeme doğrulama beklemiyor.",
        "no_code": "Geçerli kod yok. Lütfen yeni kod iste.",
        "expired": "Kodun süresi doldu. Lütfen yeni kod iste.",
        "locked": "Çok fazla hatalı deneme. İşlem iptal edildi.",
        "wrong": "Hatalı kod.",
        "capture": "Ödeme tahsil edilemedi.",
        "verify_fail": "Doğrulama sırasında bir hata oluştu.",
        "paid_cancel": "Tamamlanmış bir ödeme iptal edilemez.",
        "cancel_fail": "Ödeme iptal edilemedi.",
        "sms": "{merchant}: {amount} tutarındaki bağış işleminin doğrulama kodu {code}. Bu kodu kimseyle paylaşma.",
    },
    "en": {
        "empty": "Your donation basket is empty.",
        "phone": "Please enter a valid phone number.",
        "item": "Invalid donation item.",
        "animal": "Invalid animal selection.",
        "card": "Please choose a card.",
        "start": "The payment could not be started.",
        "not_found": "Payment not found.",
        "no_verify": "This payment can no longer be verified.",
        "not_auth": "Card authorization is not complete.",
        "max_codes": "You have reached the maximum number of codes.",
        "send_fail": "The code could not be sent.",
        "code_format": "The code must be 6 digits.",
        "not_waiting": "This payment is not awaiting verification.",
        "no_code": "No valid code. Please request a new one.",
        "expired": "The code has expired. Please request a new one.",
        "locked": "Too many incorrect attempts. The transaction was cancelled.",
        "wrong": "Incorrect code.",
        "capture": "The payment could not be captured.",
        "verify_fail": "An error occurred during verification.",
        "paid_cancel": "A completed payment cannot be cancelled.",
        "cancel_fail": "The payment could not be cancelled.",
        "sms": "{merchant}: your verification code for the {amount} donation is {code}. Do not share this code with anyone.",
    },
}

_ANIMALS = {}  # filled by init_app


# ------------------------------------------------------------------ setup

def init_app(app, animals):
    _ANIMALS.update({a["id"]: a for a in animals})
    with closing(_db()) as con, con:
        con.executescript("""
        create table if not exists payments (
            id text primary key,
            created_at text not null,
            amount integer not null check (amount > 0),
            currency text not null,
            lang text not null,
            items text not null,
            animal_id text,
            customer_name text,
            customer_email text,
            customer_phone text not null,
            card_last4 text,
            card_brand text,
            stripe_checkout_session_id text,
            stripe_payment_intent_id text unique,
            status text not null default 'created'
                check (status in ('created','authorized','awaiting_otp','paid','failed','cancelled'))
        );
        create table if not exists otp_challenges (
            id text primary key,
            payment_id text not null references payments(id) on delete cascade,
            code_hash text not null,
            created_at text not null,
            expires_at text not null,
            attempts integer not null default 0,
            max_attempts integer not null default 3,
            consumed_at text
        );
        create index if not exists otp_payment_idx on otp_challenges (payment_id, created_at);
        """)
        # databases created by the previous version lack this column
        cols = [r["name"] for r in con.execute("pragma table_info(payments)")]
        if "stripe_checkout_session_id" not in cols:
            con.execute("alter table payments add column stripe_checkout_session_id text")
    app.register_blueprint(bp)


def _db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con


def _now():
    return datetime.now(timezone.utc)


def _iso(dt):
    return dt.isoformat(timespec="seconds")


def _stripe():
    """Returns the stripe module when a Stripe secret key is configured, else None (demo mode)."""
    if not os.environ.get("STRIPE_SECRET_KEY"):
        return None
    try:
        import stripe
    except ImportError:
        return None
    stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
    return stripe


def _twilio_configured():
    return all(os.environ.get(k) for k in ("TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM_NUMBER"))


def _dev_mode():
    # Without an SMS provider the code can only be shown on screen.
    return os.environ.get("OTP_DEV_MODE", "1") == "1" or not _twilio_configured()


def _lang(body):
    return "en" if (body or {}).get("lang") == "en" else "tr"


def _err(lang, key, http_status, **extra):
    return jsonify({"error": MSG[lang][key], **extra}), http_status


def format_amount(amount, lang, currency=CURRENCY):
    value = amount / 100
    symbol = {"usd": "$", "try": "₺"}.get(currency, currency.upper() + " ")
    if lang == "tr":  # Turkish style: $1.100,00
        return symbol + f"{value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{symbol}{value:,.2f}"


def _hash_code(code, payment_id):
    return hashlib.sha256(f"{payment_id}:{code}".encode()).hexdigest()


def _mask_phone(phone):
    d = re.sub(r"\D", "", phone)
    return f"+{d[:2]} {d[2:3]}** *** ** {d[-2:]}"


def _log(msg):
    """Writing to the console must never break a payment (e.g. '₺' on a non-UTF-8 console)."""
    try:
        print(msg, flush=True)
    except UnicodeEncodeError:
        print(msg.encode("ascii", "replace").decode("ascii"), flush=True)


def _send_sms(to, text):
    if not _twilio_configured():
        _log(f"[SMS] {to}: {text}")
        return
    sid = os.environ["TWILIO_ACCOUNT_SID"]
    req = urllib.request.Request(
        f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json",
        data=urllib.parse.urlencode({"To": to, "From": os.environ["TWILIO_FROM_NUMBER"], "Body": text}).encode(),
        method="POST",
    )
    import base64
    token = base64.b64encode(f"{sid}:{os.environ['TWILIO_AUTH_TOKEN']}".encode()).decode()
    req.add_header("Authorization", "Basic " + token)
    try:
        urllib.request.urlopen(req, timeout=15)
    except Exception as e:
        _log(f"Twilio error: {e}")


def _public(p, lang=None):
    """Fields of a payment that are safe to show in the browser."""
    lang = lang or p["lang"]
    animal = _ANIMALS.get(p["animal_id"]) if p["animal_id"] else None
    return {
        "payment_id": p["id"],
        "status": p["status"],
        "merchant_name": MERCHANT[lang],
        "amount": p["amount"],
        "amount_text": format_amount(p["amount"], lang, p["currency"]),
        "card_last4": p["card_last4"],
        "card_brand": p["card_brand"],
        "animal": {"id": animal["id"], "name": animal["name"], "emoji": animal["emoji"]} if animal else None,
        "items": [{"name": CATALOG[i["id"]][lang], "emoji": CATALOG[i["id"]]["emoji"], "qty": i["qty"]}
                  for i in json.loads(p["items"])],
    }


# ------------------------------------------------------------------ catalog & stats

@bp.get("/api/pay/config")
def config():
    stripe = _stripe()
    return jsonify({
        "mode": "stripe" if stripe else "demo",
        # sk_test_, rk_test_ and sandbox keys such as rkcs_test_ are all test keys
        "stripe_test": bool(stripe) and "_test_" in os.environ["STRIPE_SECRET_KEY"],
        "catalog": [{"id": k, **v} for k, v in CATALOG.items()],
        "demo_cards": [{"brand": b, "last4": l} for b, l in DEMO_CARDS.items()],
    })


@bp.get("/api/donations/summary")
def summary():
    with closing(_db()) as con:
        rows = con.execute(
            "select animal_id, sum(amount) total, count(*) n from payments"
            " where status='paid' and currency=? group by animal_id", (CURRENCY,)  # only donations in today's currency
        ).fetchall()
    per_animal = {r["animal_id"]: r["total"] for r in rows if r["animal_id"]}
    return jsonify({
        "total": sum(r["total"] for r in rows),
        "count": sum(r["n"] for r in rows),
        "per_animal": per_animal,
    })


# ------------------------------------------------------------------ step 1: create

@bp.post("/api/pay/create")
def create_payment():
    body = request.get_json(silent=True) or {}
    lang = _lang(body)
    items = body.get("items")
    customer = body.get("customer") or {}
    animal_id = body.get("animal_id") or None

    if not isinstance(items, list) or not items:
        return _err(lang, "empty", 400)
    phone = str(customer.get("phone", ""))
    if not re.fullmatch(r"\+?[0-9 ]{10,16}", phone):
        return _err(lang, "phone", 400)
    if animal_id and animal_id not in _ANIMALS:
        return _err(lang, "animal", 400)

    amount, clean_items = 0, []
    for it in items:
        product = CATALOG.get(str((it or {}).get("id")))
        qty = (it or {}).get("qty")
        if not product or not isinstance(qty, int) or not 1 <= qty <= 10:
            return _err(lang, "item", 400)
        amount += product["price"] * qty
        clean_items.append({"id": it["id"], "qty": qty})

    stripe = _stripe()
    card_brand = card_last4 = None
    status = "created"
    if not stripe:
        brand = body.get("card")
        if brand not in DEMO_CARDS:
            return _err(lang, "card", 400)
        card_brand, card_last4, status = brand, DEMO_CARDS[brand], "authorized"  # simulated hold

    pid = str(uuid.uuid4())
    try:
        with closing(_db()) as con, con:
            con.execute(
                "insert into payments (id, created_at, amount, currency, lang, items, animal_id, customer_name,"
                " customer_email, customer_phone, card_last4, card_brand, status) values (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (pid, _iso(_now()), amount, CURRENCY, lang, json.dumps(clean_items), animal_id,
                 str(customer.get("name", ""))[:80] or None, str(customer.get("email", ""))[:120] or None,
                 re.sub(r"\s", "", phone), card_last4, card_brand, status),
            )
        checkout_url = None
        if stripe:
            animal = _ANIMALS.get(animal_id) if animal_id else None
            note = (f"{animal['name']} için" if lang == "tr" else f"for {animal['name']}") if animal else MERCHANT[lang]
            email = str(customer.get("email", "")).strip()
            host = request.host_url  # e.g. http://127.0.0.1:5050/
            session = stripe.checkout.Session.create(
                mode="payment",
                locale=lang,
                allowed_payment_method_types=["card"],  # manual capture (hold, then capture) works with cards
                line_items=[{
                    "quantity": i["qty"],
                    "price_data": {
                        "currency": CURRENCY,
                        "unit_amount": CATALOG[i["id"]]["price"],
                        "product_data": {"name": f"{CATALOG[i['id']]['emoji']} {CATALOG[i['id']][lang]}", "description": note},
                    },
                } for i in clean_items],
                # Stripe only HOLDS the money; YuvaBul captures it after the SMS code is verified
                payment_intent_data={
                    "capture_method": "manual",
                    "description": f"{MERCHANT['en']} {pid[:8].upper()}",
                    "metadata": {"payment_id": pid, "animal_id": animal_id or ""},
                },
                **({"customer_email": email} if re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) else {}),
                client_reference_id=pid,
                metadata={"payment_id": pid},
                success_url=f"{host}bagis/dogrula?p={pid}",
                cancel_url=f"{host}bagis/sonuc?p={pid}&c=1",
            )
            checkout_url = session.url
            with closing(_db()) as con, con:
                con.execute("update payments set stripe_checkout_session_id=? where id=?", (session.id, pid))
        return jsonify({"payment_id": pid, "checkout_url": checkout_url, "amount": amount})
    except Exception as e:
        _log(f"create_payment: {e}")
        return _err(lang, "start", 500)


# ------------------------------------------------------------------ step 2: send code

@bp.post("/api/pay/send-otp")
def send_otp():
    body = request.get_json(silent=True) or {}
    lang = _lang(body)
    pid = str(body.get("payment_id", ""))
    try:
        with closing(_db()) as con, con:
            p = con.execute("select * from payments where id=?", (pid,)).fetchone()
            if not p:
                return _err(lang, "not_found", 404)
            if p["status"] not in ("created", "authorized", "awaiting_otp"):
                return _err(lang, "no_verify", 409, status=p["status"])

            card_last4, card_brand = p["card_last4"], p["card_brand"]
            stripe = _stripe()
            intent_id = p["stripe_payment_intent_id"]
            if p["stripe_checkout_session_id"] and not intent_id:
                # back from Stripe's payment page: did the donor really complete it?
                if not stripe:
                    return _err(lang, "not_auth", 409)
                session = stripe.checkout.Session.retrieve(p["stripe_checkout_session_id"])
                if session.status != "complete" or not session.payment_intent:
                    return _err(lang, "not_auth", 409)
                intent_id = session.payment_intent if isinstance(session.payment_intent, str) else session.payment_intent.id
                con.execute("update payments set stripe_payment_intent_id=? where id=?", (intent_id, pid))
            if intent_id:
                if not stripe:
                    return _err(lang, "not_auth", 409)
                intent = stripe.PaymentIntent.retrieve(intent_id, expand=["payment_method"])
                if intent.status != "requires_capture":
                    return _err(lang, "not_auth", 409)
                card = getattr(intent.payment_method, "card", None)
                if card:
                    card_last4, card_brand = card.last4, card.brand
            elif p["status"] == "created":
                return _err(lang, "not_auth", 409)

            sent = con.execute("select count(*) from otp_challenges where payment_id=?", (pid,)).fetchone()[0]
            if sent >= OTP_MAX_SENDS:
                return _err(lang, "max_codes", 429)

            now = _now()
            con.execute("update otp_challenges set consumed_at=? where payment_id=? and consumed_at is null",
                        (_iso(now), pid))  # a new code makes older codes invalid
            code = f"{secrets.randbelow(1_000_000):06d}"
            expires = now + timedelta(seconds=OTP_TTL_SECONDS)
            con.execute(
                "insert into otp_challenges (id, payment_id, code_hash, created_at, expires_at, max_attempts)"
                " values (?,?,?,?,?,?)",
                (str(uuid.uuid4()), pid, _hash_code(code, pid), _iso(now), _iso(expires), OTP_MAX_ATTEMPTS),
            )
            con.execute("update payments set status='awaiting_otp', card_last4=?, card_brand=? where id=?",
                        (card_last4, card_brand, pid))
            p = con.execute("select * from payments where id=?", (pid,)).fetchone()

        _send_sms(p["customer_phone"], MSG[lang]["sms"].format(
            merchant=MERCHANT[lang], amount=format_amount(p["amount"], lang, p["currency"]), code=code))

        out = _public(p, lang)
        out.update({
            "masked_phone": _mask_phone(p["customer_phone"]),
            "expires_at": _iso(expires),
            "ttl_seconds": OTP_TTL_SECONDS,
            "sends_left": OTP_MAX_SENDS - sent - 1,
            "attempts_left": OTP_MAX_ATTEMPTS,
        })
        if _dev_mode():
            out["dev_code"] = code  # shown on screen as an SMS notification
        return jsonify(out)
    except Exception as e:
        _log(f"send_otp: {e}")
        return _err(lang, "send_fail", 500)


# ------------------------------------------------------------------ step 3: verify & capture

@bp.post("/api/pay/verify-otp")
def verify_otp():
    body = request.get_json(silent=True) or {}
    lang = _lang(body)
    pid = str(body.get("payment_id", ""))
    code = body.get("code")
    if not isinstance(code, str) or not re.fullmatch(r"\d{6}", code):
        return _err(lang, "code_format", 400)
    try:
        with closing(_db()) as con, con:
            p = con.execute("select * from payments where id=?", (pid,)).fetchone()
            if not p:
                return _err(lang, "not_found", 404)
            if p["status"] != "awaiting_otp":
                return _err(lang, "not_waiting", 409, status=p["status"])
            ch = con.execute(
                "select * from otp_challenges where payment_id=? and consumed_at is null"
                " order by created_at desc limit 1", (pid,)).fetchone()
            if not ch:
                return _err(lang, "no_code", 409)

            now = _now()
            if datetime.fromisoformat(ch["expires_at"]) < now:
                con.execute("update otp_challenges set consumed_at=? where id=?", (_iso(now), ch["id"]))
                return _err(lang, "expired", 410, expired=True)

            if not hmac.compare_digest(_hash_code(code, pid), ch["code_hash"]):  # constant-time compare
                attempts = ch["attempts"] + 1
                left = ch["max_attempts"] - attempts
                con.execute("update otp_challenges set attempts=?, consumed_at=? where id=?",
                            (attempts, _iso(now) if left <= 0 else None, ch["id"]))
                if left <= 0:
                    _release_hold(p)
                    con.execute("update payments set status='failed' where id=?", (pid,))
                    return _err(lang, "locked", 403, locked=True, attempts_left=0)
                return _err(lang, "wrong", 401, attempts_left=left)

            con.execute("update otp_challenges set consumed_at=? where id=?", (_iso(now), ch["id"]))
            if p["stripe_payment_intent_id"]:
                captured = _stripe().PaymentIntent.capture(p["stripe_payment_intent_id"])
                if captured.status != "succeeded":
                    con.execute("update payments set status='failed' where id=?", (pid,))
                    return _err(lang, "capture", 402)
            con.execute("update payments set status='paid' where id=?", (pid,))
        return jsonify({"ok": True, "status": "paid"})
    except Exception as e:
        _log(f"verify_otp: {e}")
        return _err(lang, "verify_fail", 500)


def _release_hold(p):
    stripe = _stripe()
    if not stripe:
        return
    try:
        if p["stripe_payment_intent_id"]:
            stripe.PaymentIntent.cancel(p["stripe_payment_intent_id"])  # releases the held amount
        elif p["stripe_checkout_session_id"]:
            stripe.checkout.Session.expire(p["stripe_checkout_session_id"])  # payment page not completed
    except Exception as e:
        _log(f"stripe cancel: {e}")


@bp.post("/api/pay/cancel")
def cancel_payment():
    body = request.get_json(silent=True) or {}
    lang = _lang(body)
    pid = str(body.get("payment_id", ""))
    try:
        with closing(_db()) as con, con:
            p = con.execute("select * from payments where id=?", (pid,)).fetchone()
            if not p:
                return _err(lang, "not_found", 404)
            if p["status"] == "paid":
                return _err(lang, "paid_cancel", 409)
            _release_hold(p)
            con.execute("update payments set status='cancelled' where id=?", (pid,))
            con.execute("update otp_challenges set consumed_at=? where payment_id=? and consumed_at is null",
                        (_iso(_now()), pid))
        return jsonify({"ok": True, "status": "cancelled"})
    except Exception as e:
        _log(f"cancel_payment: {e}")
        return _err(lang, "cancel_fail", 500)


@bp.get("/api/pay/status/<pid>")
def status(pid):
    lang = "en" if request.args.get("lang") == "en" else "tr"
    with closing(_db()) as con:
        p = con.execute("select * from payments where id=?", (pid,)).fetchone()
    if not p:
        return _err(lang, "not_found", 404)
    return jsonify(_public(p, lang))
