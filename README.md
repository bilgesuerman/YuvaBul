# 🏠 YuvaBul: AI Shelter Animal Matcher (KKTC)

> **AI452 – AI Implementation dersi ödevi**

**The problem:** Northern Cyprus has a serious stray animal problem, and shelters are full. Many adoptions fail because the animal doesn't fit the adopter's life: the dog is left alone too long, an energetic dog lives in a small flat, and the animal ends up back at the shelter.

**The solution:** YuvaBul reads the adopter's own description of their life and suggests the shelter animals that fit best. For each match it gives a **score, the reasons and honest warnings**. Shelter volunteers can also generate a social media adoption ad from an animal's **photo**. People who can't adopt can still help: they can **donate** to the shelter or to a specific animal, with a secure payment confirmed by an SMS code.

## Features
1. **Matching** – The user describes their life in free text ("I live in a small flat and I'm at work all day"). The AI compares this with the animals' data (time it can be left alone, energy, garden need, compatibility with children and other pets, experience needed) and suggests the best 3–4 animals with a % score.
2. **Adoption ad from a photo** – The AI looks at the uploaded photo and the notes and writes an honest, warm ad with hashtags.
3. **Turkish / English** interface. The AI answers in the selected language.
4. **Offline mode** – If there is no API key or no internet, the app switches to rule-based matching automatically, so the demo never breaks in class.
5. **Donations with SMS verification** – The "💝 Donate" tab lets people donate food, vaccines, vet check-ups or spay/neuter costs, either to the shelter in general or to a specific animal (every animal card has a "💝 Support" button). The total raised is shown on the page and on each animal's card.

## How the payment works
```
[Donate tab] basket + card        [/bagis/dogrula] SMS code             [/bagis/sonuc]
     │ 1. /api/pay/create               │ 3. /api/pay/send-otp           │
     │    card authorized,              │    6-digit code, only its      │
     │    amount only HELD              │    SHA-256 hash is stored      │
     │                                  │ 4. /api/pay/verify-otp         │
     │                                  │    correct => money captured ──► "Thank you"
     └──────────────────────────────────┘    3 wrong / cancel => released► "Payment failed"
```
| Rule | Value |
|---|---|
| Prices | Fixed on the server (`payments.py`); prices sent by the browser are ignored |
| Code | 6 digits, cryptographically random, valid for **3 minutes** |
| Wrong attempts | 3, then the payment is cancelled and the hold released |
| Resend | At most 5 codes per payment; a new code makes the old one invalid |
| Storage | SQLite (`data/payments.db`, created automatically); only the code's hash is stored |

**Two modes:**
- **Demo (default):** no card number is typed. You choose a test card, nothing is charged, and the SMS code appears on screen like a phone notification.
- **Stripe:** the donor is sent to **Stripe's own payment page (Stripe Checkout)**, enters the card there, and comes back to YuvaBul for the SMS code. Stripe only holds the money ("manual capture"); YuvaBul captures it after the code is verified, and releases it after 3 wrong codes or a cancel. The card never reaches our server.

### Turning on Stripe
Donations are in **US dollars** (food $8, vaccines $20, vet check-up $30, spay/neuter $80).

**Quickest way, no account needed:** install the [Stripe CLI](https://github.com/stripe/stripe-cli/releases) and run `stripe sandboxes create --email you@example.com`. It prints a test secret key (put it in `.env` as below) and a claim link; an unclaimed sandbox lasts 7 days.

**Or with an account:**
1. Create a free account at [dashboard.stripe.com](https://dashboard.stripe.com) and switch on **Test mode**.
2. Go to **Developers → API keys** and copy the **Secret key** (`sk_test_...`).
3. In the `yuvabul` folder, copy `.env.example` as `.env` and fill in this line:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   ```
4. Install the package and restart the site:
   ```powershell
   pip install stripe
   ```
The Donate tab now shows "Stripe test mode" and the button "Pay with Stripe". On Stripe's page use the test card `4242 4242 4242 4242`, any future date, any CVC. Payments appear in Stripe Dashboard → Payments, first as *Uncaptured*, then as *Succeeded* after the SMS code.

> **Never share the `.env` file** (it holds your secret keys). It is not included in the zip.

For real SMS, also fill in `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` and set `OTP_DEV_MODE=0` in `.env`.

> The payment module comes from the earlier `odeme-platformu` (Payora) project. Its Supabase Edge Functions were moved into YuvaBul's Flask server (with SQLite instead of the Supabase database), so the whole app runs as one program with one start file.

## Setup
```powershell
cd yuvabul
pip install -r requirements.txt
```
To use the AI, get a key from [console.anthropic.com](https://console.anthropic.com) and put it in the `.env` file (copy `.env.example` as `.env`):
```
ANTHROPIC_API_KEY=sk-ant-...
```
Run it:
```powershell
python app.py
```
Then open **http://127.0.0.1:5050** in your browser.

> Without a key the app opens in "Rule-based" mode. To force offline mode: `$env:YUVABUL_OFFLINE = "1"`

## Technical details
| Part | Technology |
|---|---|
| Backend | Python, Flask (`app.py`) |
| AI | Claude API, `claude-opus-5-5` model, structured JSON output, image understanding (`ai.py`) |
| Payments | `payments.py` (Flask Blueprint), SQLite, optional Stripe test mode and Twilio SMS |
| Frontend | HTML, CSS, JavaScript (`templates/`, `static/`); payment pages: `verify.html`, `result.html`, `static/pay.js` |
| Data | `data/animals.json`: 12 sample (fictional) animals |

- The AI returns a fixed JSON schema, so its answer always has the same shape.
- If the model mentions an animal ID that isn't in the list, the app discards it (it can't invent animals).
- Uploaded photos are not stored on the server; they are only sent to the AI.

## Ethics and limitations
- **The AI only suggests. The final decision is made by the shelter** after meeting the adopter.
- The data is a **sample**. It is not connected to a real shelter. In a real deployment, the shelter would enter its own animals into `animals.json` or a database.
- Warnings are shown honestly: the system says when an animal is a "poor fit" for someone. The goal is not more adoptions, but adoptions that **last**.
- Donations run in **demo mode** by default: no real money is collected. A real shelter would connect its own Stripe account.

## Future work
- A panel where shelters can add and update their own animals
- Using real shelter photos in the matching
- Linking adoption applications to a form
- Including lost/found pet listings
