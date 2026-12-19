// Donation payment pages: SMS verification (OTP) and result.
// Ported from odeme-platformu/public/js/otp.js and adapted to YuvaBul's Flask API.
window.PayPages = (function () {
  const lang = localStorage.getItem("yuvabul_lang") === "en" ? "en" : "tr";
  const P = {
    tr: {
      secure: "🔒 Güvenli bağış ödemesi", sms_head: "MESAJLAR · şimdi", sms_hint: "Kodu doldurmak için dokun",
      v_title: "Bağışını onayla", v_sub: "3D Secure · Tek kullanımlık SMS kodu",
      merchant: "Alıcı", for: "Destek", amount: "Tutar", card: "Kart", date: "Tarih", items: "Bağış", ref: "Referans",
      time_left: "Kalan süre", confirm: "Onayla", no_code: "Kod gelmedi mi?", cancel: "İşlemi iptal et",
      never_share: "Bu kodu kimseyle paylaşma. Bankan veya barınak bu kodu asla sormaz.", back: "YuvaBul'a dön",
      sending: "Doğrulama kodu gönderiliyor…",
      instruction: (ph) => `<b>${ph}</b> numarasına gönderilen <b>6 haneli</b> kodu gir.`,
      resend: "Kodu tekrar gönder", resending: "Gönderiliyor…", no_more: "Başka kod gönderilemez",
      new_code: (ph) => `${ph} numarasına yeni kod gönderildi.`,
      expired_resend: "Kodun süresi doldu. Yeni kod için “Kodu tekrar gönder”e dokun.",
      expired_final: "Kodun süresi doldu ve başka kod gönderilemez.", timeout: "Doğrulama süresi doldu.",
      attempts_left: (n) => `Kalan deneme: ${n}`,
      verifying: "Kod doğrulanıyor…", dont_close: "Lütfen bu sayfayı kapatma.",
      received: "Bağış alındı", redirecting: "Teşekkürler! Yönlendiriliyorsun…",
      confirm_cancel: "Bu bağışı iptal etmek istiyor musun?", you_cancelled: "İşlemi sen iptal ettin.",
      sms_text: (m, a, c) => `${m}: ${a} tutarındaki bağış işleminin doğrulama kodu <b>${c}</b>. Bu kodu kimseyle paylaşma.`,
      paid_title: "Bağışın için teşekkürler! 🧡", cancelled_title: "İşlem iptal edildi", failed_title: "Ödeme başarısız",
      paid_text: (who) => `SMS doğrulaması başarılı, tutar kartından çekildi.${who ? ` Desteğin ${who} için kullanılacak.` : ""}`,
      fail_text: "Kartından para çekilmedi, bekletilen tutar serbest bırakıldı.",
      digit: (n) => `${n}. hane`, code_group: "6 haneli doğrulama kodu",
      stripe_back: "Stripe ödeme sayfasından geri döndün.",
    },
    en: {
      secure: "🔒 Secure donation payment", sms_head: "MESSAGES · now", sms_hint: "Tap to autofill the code",
      v_title: "Confirm your donation", v_sub: "3D Secure · One-time SMS passcode",
      merchant: "Recipient", for: "Supporting", amount: "Amount", card: "Card", date: "Date", items: "Donation", ref: "Reference",
      time_left: "Time remaining", confirm: "Confirm", no_code: "Didn't get the code?", cancel: "Cancel transaction",
      never_share: "Never share this code. Your bank or the shelter will never ask for it.", back: "Back to YuvaBul",
      sending: "Sending verification code…",
      instruction: (ph) => `Enter the <b>6-digit</b> code we sent to <b>${ph}</b>.`,
      resend: "Resend code", resending: "Sending…", no_more: "No more codes available",
      new_code: (ph) => `A new code has been sent to ${ph}.`,
      expired_resend: "The code has expired. Tap “Resend code” to get a new one.",
      expired_final: "The code has expired and no more codes can be sent.", timeout: "The verification time ran out.",
      attempts_left: (n) => `Attempts left: ${n}`,
      verifying: "Verifying code…", dont_close: "Please don't close this page.",
      received: "Donation received", redirecting: "Thank you! Redirecting…",
      confirm_cancel: "Do you want to cancel this donation?", you_cancelled: "You cancelled the transaction.",
      sms_text: (m, a, c) => `${m}: your verification code for the ${a} donation is <b>${c}</b>. Do not share this code with anyone.`,
      paid_title: "Thank you for your donation! 🧡", cancelled_title: "Transaction cancelled", failed_title: "Payment failed",
      paid_text: (who) => `SMS verification succeeded and the amount was charged to your card.${who ? ` Your support goes to ${who}.` : ""}`,
      fail_text: "Your card was not charged and the held amount has been released.",
      digit: (n) => `Digit ${n}`, code_group: "6-digit verification code",
      stripe_back: "You came back from Stripe's payment page.",
    },
  }[lang];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cardText = (s) => s.card_last4 ? `${s.card_brand ? s.card_brand[0].toUpperCase() + s.card_brand.slice(1) : ""} •••• ${s.card_last4}` : "—";

  function translate() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-p]").forEach((el) => (el.textContent = P[el.dataset.p]));
  }

  async function api(path, body) {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, ...body }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.error || "Error"); e.data = data; throw e; }
    return data;
  }

  // ------------------------------------------------------------ verify page
  function verify() {
    translate();
    const LENGTH = 6;
    const paymentId = new URLSearchParams(location.search).get("p");
    if (!paymentId) { location.replace("/"); return; }

    const CACHE_KEY = `otp_session_${paymentId}`;
    let session = null, timerId = null, busy = false, sending = false;
    $("instruction").textContent = P.sending;

    // digit boxes
    const wrap = $("otpInputs");
    wrap.setAttribute("aria-label", P.code_group);
    const inputs = Array.from({ length: LENGTH }, (_, i) => {
      const el = document.createElement("input");
      el.type = "text"; el.inputMode = "numeric"; el.maxLength = LENGTH;
      el.autocomplete = i === 0 ? "one-time-code" : "off";
      el.setAttribute("aria-label", P.digit(i + 1));
      el.disabled = true;
      wrap.appendChild(el);
      return el;
    });
    const code = () => inputs.map((i) => i.value).join("");

    function fillFrom(index, digits) {
      digits = digits.replace(/\D/g, "").slice(0, LENGTH - index);
      [...digits].forEach((d, k) => (inputs[index + k].value = d));
      inputs[Math.min(index + digits.length, LENGTH - 1)].focus();
      refresh();
    }
    function refresh() {
      inputs.forEach((i) => i.classList.toggle("filled", !!i.value));
      $("verifyBtn").disabled = busy || code().length !== LENGTH || isExpired();
      wrap.classList.remove("error");
      if (code().length === LENGTH && !busy) submit(); // auto-confirm on the 6th digit
    }
    function clearInputs() {
      inputs.forEach((i) => { i.value = ""; i.classList.remove("filled"); });
      inputs[0].focus();
      $("verifyBtn").disabled = true;
    }
    inputs.forEach((el, i) => {
      el.addEventListener("input", () => { const v = el.value.replace(/\D/g, ""); el.value = ""; if (v) fillFrom(i, v); else refresh(); });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !el.value && i > 0) { inputs[i - 1].value = ""; inputs[i - 1].focus(); refresh(); e.preventDefault(); }
        if (e.key === "ArrowLeft" && i > 0) { inputs[i - 1].focus(); e.preventDefault(); }
        if (e.key === "ArrowRight" && i < LENGTH - 1) { inputs[i + 1].focus(); e.preventDefault(); }
      });
      el.addEventListener("paste", (e) => { e.preventDefault(); fillFrom(0, (e.clipboardData || window.clipboardData).getData("text")); });
      el.addEventListener("focus", () => el.select());
    });

    // messages & overlay
    function showError(msg) { $("otpInfo").hidden = true; $("otpError").textContent = msg; $("otpError").hidden = false; }
    function showInfo(msg) { $("otpError").hidden = true; $("otpInfo").textContent = msg; $("otpInfo").hidden = false; }
    function hideMessages() { $("otpError").hidden = true; $("otpInfo").hidden = true; }
    function overlay(show, title, text, success) {
      $("overlay").hidden = !show;
      if (!show) return;
      $("overlayTitle").textContent = title;
      $("overlayText").textContent = text;
      $("overlayIcon").innerHTML = success ? `<div class="result-icon ok" style="margin:0">✓</div>` : `<div class="spinner"></div>`;
    }

    function renderSummary(s) {
      $("sMerchant").textContent = s.merchant_name;
      $("sAmount").textContent = s.amount_text;
      $("sCard").textContent = cardText(s);
      $("sDate").textContent = new Date(s.sent_at).toLocaleString(lang === "tr" ? "tr-TR" : "en-US", { dateStyle: "medium", timeStyle: "short" });
      if (s.animal) { $("rowAnimal").hidden = false; $("sAnimal").textContent = `${s.animal.emoji} ${s.animal.name}`; }
      $("instruction").innerHTML = P.instruction(esc(s.masked_phone));
    }

    let smsTimer;
    function showSms(s) {
      if (!s.dev_code) return; // with a real SMS provider the code is not returned
      $("smsBody").innerHTML = P.sms_text(esc(s.merchant_name), esc(s.amount_text), esc(s.dev_code));
      const box = $("sms");
      box.classList.remove("show"); void box.offsetWidth; box.classList.add("show");
      clearTimeout(smsTimer);
      smsTimer = setTimeout(() => box.classList.remove("show"), 12000);
      box.onclick = () => { box.classList.remove("show"); clearInputs(); fillFrom(0, s.dev_code); };
    }

    // code lifetime (uses the server's TTL so the browser clock does not matter)
    const isExpired = () => !session || session.deadline <= Date.now();
    function startTimer() {
      clearInterval(timerId);
      const total = session.ttl_seconds;
      const tick = () => {
        const left = Math.max(0, Math.round((session.deadline - Date.now()) / 1000));
        $("timerText").textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
        $("barFill").style.width = `${(left / total) * 100}%`;
        $("bar").classList.toggle("low", left <= 30);
        if (left === 0) { clearInterval(timerId); onExpired(); }
      };
      tick();
      timerId = setInterval(tick, 1000);
    }
    function onExpired() {
      inputs.forEach((i) => (i.disabled = true));
      $("verifyBtn").disabled = true;
      if (session.sends_left > 0) showError(P.expired_resend);
      else { showError(P.expired_final); setTimeout(() => finish("failed", P.timeout), 1500); }
    }

    function updateResendButton() {
      const btn = $("resendBtn");
      if (sending) { btn.disabled = true; btn.textContent = P.resending; return; }
      if (session && session.sends_left <= 0) { btn.disabled = true; btn.textContent = P.no_more; return; }
      btn.disabled = busy || !session;
      btn.textContent = P.resend;
    }

    async function requestCode(isResend) {
      if (sending) return;
      sending = true; hideMessages(); updateResendButton();
      try {
        const res = await api("/api/pay/send-otp", { payment_id: paymentId });
        session = { ...res, sent_at: Date.now(), deadline: Date.now() + res.ttl_seconds * 1000 };
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(session));
        begin();
        if (isResend) showInfo(P.new_code(session.masked_phone));
        showSms(session);
      } catch (err) {
        if (err.data?.status) return finish(err.data.status === "paid" ? "paid" : "failed", err.message);
        showError(err.message);
      } finally { sending = false; updateResendButton(); }
    }

    function begin() {
      renderSummary(session);
      inputs.forEach((i) => (i.disabled = false));
      clearInputs(); startTimer(); updateResendButton();
    }

    async function submit() {
      if (busy || code().length !== LENGTH || isExpired()) return;
      busy = true; hideMessages(); updateResendButton();
      $("verifyBtn").disabled = true;
      inputs.forEach((i) => i.blur());
      overlay(true, P.verifying, P.dont_close);
      try {
        await api("/api/pay/verify-otp", { payment_id: paymentId, code: code() });
        clearInterval(timerId);
        wrap.classList.add("success");
        overlay(true, P.received, P.redirecting, true);
        setTimeout(() => finish("paid"), 1200);
      } catch (err) {
        overlay(false); busy = false; updateResendButton();
        if (err.data?.locked) return finish("failed", err.message);
        if (err.data?.status) return finish(err.data.status === "paid" ? "paid" : "failed", err.message);
        if (err.data?.expired) { session.deadline = Date.now(); startTimer(); return; }
        const left = err.data?.attempts_left;
        showError(left != null ? `${err.message} ${P.attempts_left(left)}` : err.message);
        wrap.classList.add("error", "shake");
        setTimeout(() => wrap.classList.remove("shake"), 450);
        setTimeout(clearInputs, 450);
      }
    }

    function finish(status, reason = "") {
      clearInterval(timerId);
      sessionStorage.removeItem(CACHE_KEY);
      const q = new URLSearchParams({ p: paymentId, ...(reason ? { r: reason } : {}) });
      location.replace(`/bagis/sonuc?${q}`);
    }

    $("otpForm").addEventListener("submit", (e) => { e.preventDefault(); submit(); });
    $("resendBtn").addEventListener("click", () => requestCode(true));
    $("cancelBtn").addEventListener("click", async () => {
      if (!confirm(P.confirm_cancel)) return;
      $("cancelBtn").disabled = true;
      try { await api("/api/pay/cancel", { payment_id: paymentId }); } catch (_) { /* show the result page anyway */ }
      finish("cancelled", P.you_cancelled);
    });

    // on refresh reuse the current code instead of sending a new one
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached && cached.deadline > Date.now()) { session = cached; begin(); }
    else requestCode(false);
  }

  // ------------------------------------------------------------ result page
  async function result() {
    translate();
    const q = new URLSearchParams(location.search);
    const id = q.get("p");
    let reason = q.get("r");
    let s = null;
    if (id) {
      // came back from Stripe's payment page without paying: cancel the open payment
      if (q.get("c") === "1") {
        await api("/api/pay/cancel", { payment_id: id }).catch(() => {});
        reason = P.stripe_back;
      }
      const res = await fetch(`/api/pay/status/${encodeURIComponent(id)}?lang=${lang}`);
      if (res.ok) s = await res.json();
    }
    const status = s ? s.status : "failed"; // the server decides what happened, not the URL
    const paid = status === "paid";
    $("icon").classList.add(paid ? "ok" : "fail");
    $("icon").textContent = paid ? "✓" : "✕";
    $("title").textContent = paid ? P.paid_title : status === "cancelled" ? P.cancelled_title : P.failed_title;
    $("text").textContent = paid
      ? P.paid_text(s.animal ? `${s.animal.emoji} ${s.animal.name}` : "")
      : `${reason ? reason + " " : ""}${P.fail_text}`;
    if (s) {
      $("summary").hidden = false;
      $("sMerchant").textContent = s.merchant_name;
      if (s.animal) { $("rowAnimal").hidden = false; $("sAnimal").textContent = `${s.animal.emoji} ${s.animal.name}`; }
      $("sItems").textContent = s.items.map((i) => `${i.emoji} ${i.name} × ${i.qty}`).join(", ");
      $("sAmount").textContent = s.amount_text;
      $("sCard").textContent = cardText(s);
      $("sRef").textContent = s.payment_id.slice(0, 8).toUpperCase();
    }
  }

  return { verify, result };
})();
