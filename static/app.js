const I18N = {
  tr: {
    tagline: "KKTC barınak hayvanları için yapay zekâ destekli sahiplendirme asistanı",
    demo: "Bu demo örnek (kurgusal) hayvan verisi kullanır. Gerçek bir barınakla bağlantılı değildir.",
    tab_match: "🔍 Bana uygun hayvanı bul", tab_ad: "✍️ Sahiplendirme ilanı yaz", tab_all: "🐾 Tüm hayvanlar",
    story_label: "Bize hayatını anlat",
    story_ph: "Örn: Lefkoşa'da küçük bir dairede yaşıyorum, gün boyu işteyim, hafta sonları sahilde yürümeyi seviyorum...",
    home: "Ev tipi", home_apartment: "Daire", home_small: "Bahçesiz ev", home_garden: "Bahçeli ev",
    hours: "Günde kaç saat evde değilsin?", activity: "Hareket seviyen",
    act_low: "Sakin", act_med: "Orta", act_high: "Çok aktif",
    pets: "Evde başka hayvan var mı?", pets_none: "Yok", pets_dog: "Köpek", pets_cat: "Kedi", pets_both: "İkisi de",
    exp: "Deneyim", exp_first: "İlk hayvanım olacak", exp_some: "Biraz deneyimim var", exp_lot: "Çok deneyimliyim",
    pref: "Tercih", pref_any: "Fark etmez", pref_dog: "Köpek", pref_cat: "Kedi",
    kids: "Evde çocuk var", find: "Eşleşmeleri bul",
    ad_title: "Fotoğraftan sahiplendirme ilanı",
    ad_desc: "Barınak gönüllüleri için: fotoğraf yükle, birkaç not yaz, yapay zekâ sosyal medyaya hazır bir ilan yazsın.",
    drop: "📷 Fotoğraf seç (isteğe bağlı)", prefill: "Listeden doldur", name: "Adı", species: "Tür", age: "Yaş",
    traits: "Kişilik ve notlar", write: "İlanı yaz",
    ethics: "Yapay zekâ yalnızca öneri sunar. Son kararı, adayla tanıştıktan sonra barınak verir.",
    thinking: "Patiler düşünüyor...", writing: "İlan yazılıyor...",
    mode_ai: "Yapay zekâ", mode_off: "Kural tabanlı", tips: "Hazırlık önerileri", copy: "Kopyala", copied: "Kopyalandı ✓",
    no_match: "Bu tercihlere uyan hayvan bulunamadı.", years: "yaş", dog: "Köpek", cat: "Kedi",
    size: { small: "Küçük", medium: "Orta boy", large: "Büyük" },
    kids_ok: "Çocuklarla iyi", dogs_ok: "Köpeklerle iyi", cats_ok: "Kedilerle iyi", garden: "Bahçe ister",
    alone: (h) => `${h} saate kadar yalnız kalabilir`, energy: (e) => `Enerji ${e}/5`,
    err: "Bir hata oluştu, lütfen tekrar dene.",
    tab_donate: "💝 Bağış yap", support: "💝 Destek ol",
    don_title: "Barınağa destek ol",
    don_desc: "Bağışın mama, aşı ve veteriner masraflarına gider. İstersen belirli bir hayvana destek olabilirsin.",
    don_for: "Kime destek olmak istersin?", don_general: "🏠 Genel barınak ihtiyaçları",
    don_name: "Ad soyad", don_email: "E-posta (isteğe bağlı)",
    don_phone: "Cep telefonu (doğrulama kodu buraya gönderilir)",
    don_card: "Kart bilgileri", don_demo_cards: "Demo kartları (gerçek para çekilmez)",
    don_basket: "Bağış sepeti", don_total: "Toplam", don_empty: "Henüz bir şey seçmedin.",
    don_secure: "🔒 Ödeme, telefonuna gelen SMS koduyla onaylanınca tahsil edilir.",
    don_pay: (a) => `${a} bağış yap`, don_choose: "Bağış seç", don_busy: "Kart onaylanıyor…",
    don_for_animal: (n) => `${n} için`, expires: "Son kullanma",
    raised: (n) => `${n} bağışla toplandı. Teşekkürler! 🧡`, raised_none: "Henüz bağış yok. İlk destekçi sen ol!",
    raised_pill: (a) => `💝 ${a} destek`,
    mode_demo: "Demo mod", mode_stripe: "Stripe test modu", mode_stripe_live: "Stripe",
    don_stripe_note: "Kart bilgilerini Stripe'ın güvenli ödeme sayfasında gireceksin. Ardından SMS koduyla onaylayacaksın.",
    don_pay_stripe: (a) => `Stripe ile öde · ${a}`, don_redirect: "Stripe'a yönlendiriliyorsun…",
    bad_phone: "Lütfen geçerli bir telefon numarası gir.",
    examples: [
      "Girne'de küçük bir dairede yaşıyorum, gün boyu işteyim, akşamları evde dinleniyorum.",
      "Bahçeli bir evimiz var, iki çocuğumuz var, her sabah koşuya çıkarım.",
      "Öğrenciyim, yurt dışından geldim, ilk kez hayvan sahipleneceğim, evde bir kedim var.",
    ],
  },
  en: {
    tagline: "An AI adoption assistant for shelter animals in Northern Cyprus",
    demo: "This demo uses sample (fictional) animal data. It is not connected to a real shelter.",
    tab_match: "🔍 Find my match", tab_ad: "✍️ Write an adoption ad", tab_all: "🐾 All animals",
    story_label: "Tell us about your life",
    story_ph: "E.g. I live in a small flat in Nicosia, I'm at work all day, I like beach walks at the weekend...",
    home: "Home type", home_apartment: "Apartment", home_small: "House, no garden", home_garden: "House with garden",
    hours: "Hours away from home per day", activity: "Your activity level",
    act_low: "Calm", act_med: "Medium", act_high: "Very active",
    pets: "Other pets at home?", pets_none: "None", pets_dog: "Dog", pets_cat: "Cat", pets_both: "Both",
    exp: "Experience", exp_first: "First pet", exp_some: "Some experience", exp_lot: "Very experienced",
    pref: "Preference", pref_any: "Any", pref_dog: "Dog", pref_cat: "Cat",
    kids: "Children at home", find: "Find matches",
    ad_title: "Adoption ad from a photo",
    ad_desc: "For shelter volunteers: upload a photo, add a few notes, and the AI writes a ready-to-post ad.",
    drop: "📷 Choose a photo (optional)", prefill: "Fill from list", name: "Name", species: "Species", age: "Age",
    traits: "Personality & notes", write: "Write the ad",
    ethics: "The AI only suggests. The shelter makes the final decision after meeting the adopter.",
    thinking: "Paws are thinking...", writing: "Writing the ad...",
    mode_ai: "AI", mode_off: "Rule-based", tips: "Preparation tips", copy: "Copy", copied: "Copied ✓",
    no_match: "No animals match these preferences.", years: "yrs", dog: "Dog", cat: "Cat",
    size: { small: "Small", medium: "Medium", large: "Large" },
    kids_ok: "Good with kids", dogs_ok: "Good with dogs", cats_ok: "Good with cats", garden: "Needs garden",
    alone: (h) => `Fine alone up to ${h}h`, energy: (e) => `Energy ${e}/5`,
    err: "Something went wrong, please try again.",
    tab_donate: "💝 Donate", support: "💝 Support",
    don_title: "Support the shelter",
    don_desc: "Your donation pays for food, vaccines and vet care. You can also support a specific animal.",
    don_for: "Who would you like to support?", don_general: "🏠 General shelter needs",
    don_name: "Full name", don_email: "Email (optional)",
    don_phone: "Mobile number (we'll text the verification code here)",
    don_card: "Card details", don_demo_cards: "Demo cards (no real money is charged)",
    don_basket: "Donation basket", don_total: "Total", don_empty: "Nothing selected yet.",
    don_secure: "🔒 You are charged only after confirming with the SMS code sent to your phone.",
    don_pay: (a) => `Donate ${a}`, don_choose: "Choose a donation", don_busy: "Authorizing card…",
    don_for_animal: (n) => `for ${n}`, expires: "Expires",
    raised: (n) => `raised from ${n} donations. Thank you! 🧡`, raised_none: "No donations yet. Be the first supporter!",
    raised_pill: (a) => `💝 ${a} raised`,
    mode_demo: "Demo mode", mode_stripe: "Stripe test mode", mode_stripe_live: "Stripe",
    don_stripe_note: "You will enter your card on Stripe's secure payment page, then confirm with an SMS code.",
    don_pay_stripe: (a) => `Pay with Stripe · ${a}`, don_redirect: "Redirecting to Stripe…",
    bad_phone: "Please enter a valid phone number.",
    examples: [
      "I live in a small flat in Kyrenia, I'm at work all day and relax at home in the evenings.",
      "We have a house with a garden and two kids, and I go running every morning.",
      "I'm an international student, this is my first pet, and I already have a cat.",
    ],
  },
};

let lang = localStorage.getItem("yuvabul_lang") === "en" ? "en" : "tr"; // shared with the payment pages
let animals = [];
const $ = (s) => document.querySelector(s);
const t = (k) => I18N[lang][k];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
  document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  $("#examples").innerHTML = t("examples").map((e) => `<button type="button" class="chip">${esc(e)}</button>`).join("");
  if (!$("#preview").hidden) $("#drop-text").hidden = true;
  renderAll();
  renderPrefill();
  renderDonate();
}

document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
  lang = b.dataset.lang; localStorage.setItem("yuvabul_lang", lang); applyLang();
}));
function openTab(name) {
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x.dataset.tab === name));
  document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "tab-" + name));
}
document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => openTab(b.dataset.tab)));
// "Support" buttons on animal cards open the donation tab with that animal selected
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-support]");
  if (!btn) return;
  $("#don-animal").value = btn.dataset.support;
  openTab("donate");
  window.scrollTo({ top: 0, behavior: "smooth" });
});
$("#examples").addEventListener("click", (e) => { if (e.target.classList.contains("chip")) $("#story").value = e.target.textContent; });

function scoreColor(s) { return s >= 75 ? "#2f8f5b" : s >= 50 ? "#e0a019" : "#d0533a"; }
function animalMeta(a) {
  return `${a.species === "dog" ? t("dog") : t("cat")} · ${a.age_years < 1 ? Math.round(a.age_years * 12) + (lang === "tr" ? " ay" : " mo") : a.age_years + " " + t("years")} · ${t("size")[a.size]} · 📍 ${esc(a.town)}`;
}
function loading(msg) { return `<div class="loading"><span class="paw">🐾</span><div>${msg}</div></div>`; }

// ---------- matching
$("#match-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; btn.disabled = true;
  const out = $("#match-result");
  out.innerHTML = loading(t("thinking"));
  const body = {
    lang, story: $("#story").value, home: $("#home").value, hours_away: Number($("#hours_away").value),
    activity: $("#activity").value, other_pets: $("#other_pets").value, experience: $("#experience").value,
    preference: $("#preference").value, kids: $("#kids").checked,
  };
  try {
    const res = await fetch("/api/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || res.status);
    out.innerHTML = renderMatches(data);
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    out.innerHTML = `<div class="error">${t("err")}</div>`;
  } finally { btn.disabled = false; }
});

function renderMatches(d) {
  let html = d.note ? `<div class="note">${esc(d.note)}</div>` : "";
  html += `<div class="card summary"><span class="badge ${d.mode === "ai" ? "ai" : "offline"}">${d.mode === "ai" ? "✨ " + t("mode_ai") : "⚙️ " + t("mode_off")}</span><div>${esc(d.summary)}</div></div>`;
  if (!d.matches.length) html += `<div class="card">${t("no_match")}</div>`;
  for (const m of d.matches) {
    const a = m.animal;
    html += `<div class="card match">
      <div class="avatar ${a.species}">${a.emoji}</div>
      <div>
        <h3>${esc(a.name)}</h3>
        <div class="meta">${animalMeta(a)}</div>
        <div class="score"><div class="bar"><i style="width:${m.score}%;background:${scoreColor(m.score)}"></i></div><b>%${m.score}</b></div>
        <div class="meta">${esc(a.personality[lang])}</div>
        <ul class="reasons">${m.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        ${m.cautions.length ? `<ul class="cautions">${m.cautions.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
        <button type="button" class="support-btn" data-support="${a.id}">${t("support")}</button>
      </div></div>`;
  }
  if (d.tips && d.tips.length) html += `<div class="card tips"><h3>💡 ${t("tips")}</h3><ul>${d.tips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  return html;
}

// ---------- ad writer
$("#photo").addEventListener("change", () => {
  const f = $("#photo").files[0];
  if (!f) return;
  $("#preview").src = URL.createObjectURL(f);
  $("#preview").hidden = false; $("#drop-text").hidden = true;
});
function renderPrefill() {
  const sel = $("#prefill"), v = sel.value;
  sel.innerHTML = `<option value="">—</option>` + animals.map((a) => `<option value="${a.id}">${a.emoji} ${esc(a.name)}</option>`).join("");
  sel.value = v;
}
$("#prefill").addEventListener("change", () => {
  const a = animals.find((x) => x.id === $("#prefill").value);
  if (!a) return;
  $("#ad-name").value = a.name; $("#ad-species").value = a.species;
  $("#ad-age").value = a.age_years < 1 ? Math.round(a.age_years * 12) + (lang === "tr" ? " ay" : " months") : String(a.age_years);
  $("#ad-traits").value = `${a.personality[lang]} ${a.health[lang]}`;
});
$("#ad-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; btn.disabled = true;
  const out = $("#ad-result");
  out.innerHTML = loading(t("writing"));
  const fd = new FormData();
  fd.append("lang", lang); fd.append("name", $("#ad-name").value); fd.append("species", $("#ad-species").value);
  fd.append("age", $("#ad-age").value); fd.append("traits", $("#ad-traits").value);
  if ($("#photo").files[0]) fd.append("photo", $("#photo").files[0]);
  try {
    const res = await fetch("/api/ad", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error);
    out.innerHTML = (d.note ? `<div class="note">${esc(d.note)}</div>` : "") +
      `<div class="card ad-out"><span class="badge ${d.mode === "ai" ? "ai" : "offline"}">${d.mode === "ai" ? "✨ " + t("mode_ai") : "⚙️ " + t("mode_off")}</span>
      <h2>${esc(d.title)}</h2><div class="text">${esc(d.ad_text)}</div>
      <div class="tags">${d.hashtags.map(esc).join(" ")}</div>
      ${d.photo_observations && d.photo_observations !== "no photo" ? `<p class="muted">📷 ${esc(d.photo_observations)}</p>` : ""}
      <button type="button" class="copy">${t("copy")}</button></div>`;
    out.querySelector(".copy").addEventListener("click", (ev) => {
      navigator.clipboard.writeText(`${d.title}\n\n${d.ad_text}\n\n${d.hashtags.join(" ")}`);
      ev.target.textContent = t("copied");
    });
  } catch (err) {
    out.innerHTML = `<div class="error">${esc(err.message || t("err"))}</div>`;
  } finally { btn.disabled = false; }
});

// ---------- all animals
function renderAll() {
  $("#all-grid").innerHTML = animals.map((a) => {
    const pills = [t("energy")(a.energy), t("alone")(a.alone_hours)];
    if (a.good_with_kids) pills.push(t("kids_ok"));
    if (a.good_with_dogs) pills.push(t("dogs_ok"));
    if (a.good_with_cats) pills.push(t("cats_ok"));
    if (a.needs_garden) pills.push(t("garden"));
    const raised = donationStats.per_animal[a.id];
    return `<div class="card"><div class="head"><div class="avatar ${a.species}">${a.emoji}</div>
      <div><h3 style="margin:0">${esc(a.name)}</h3><div class="meta">${animalMeta(a)}</div></div></div>
      <div>${esc(a.personality[lang])}</div><div class="meta">🩺 ${esc(a.health[lang])}</div>
      <div class="tagline">${pills.map((p) => `<span class="pill">${esc(p)}</span>`).join("")}
        ${raised ? `<span class="pill love">${esc(t("raised_pill")(money(raised)))}</span>` : ""}</div>
      <button type="button" class="support-btn" data-support="${a.id}">${t("support")}</button></div>`;
  }).join("");
}

// ---------- donations (payment with SMS verification)
let payConfig = null;
let donationStats = { total: 0, count: 0, per_animal: {} };
const basket = {};

function money(cents) {
  return new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function renderDonate() {
  if (!payConfig) return;
  // animal selector (keeps the current choice across language changes)
  const sel = $("#don-animal"), v = sel.value;
  sel.innerHTML = `<option value="">${t("don_general")}</option>` +
    animals.map((a) => `<option value="${a.id}">${a.emoji} ${esc(a.name)} · ${esc(a.town)}</option>`).join("");
  sel.value = v;

  $("#don-items").innerHTML = payConfig.catalog.map((it) => `
    <div class="don-item">
      <span class="don-emoji">${it.emoji}</span>
      <div class="grow"><b>${esc(it[lang])}</b><div class="muted small">${money(it.price)}</div></div>
      <div class="qty" data-item="${it.id}">
        <button type="button" data-step="-1" aria-label="−">−</button><span>${basket[it.id] || 0}</span><button type="button" data-step="1" aria-label="+">+</button>
      </div>
    </div>`).join("");

  if (payConfig.mode === "demo") {
    const checked = document.querySelector("input[name=demoCard]:checked")?.value || payConfig.demo_cards[0].brand;
    $("#demo-cards").innerHTML = payConfig.demo_cards.map((c) => `
      <label class="saved-card"><input type="radio" name="demoCard" value="${c.brand}" ${c.brand === checked ? "checked" : ""}>
        <span><b>${c.brand === "visa" ? "Visa" : "Mastercard"} •••• ${c.last4}</b><br><span class="muted small">${t("expires")} 12/29 · test</span></span></label>`).join("");
  }
  $("#pay-mode-badge").textContent = payConfig.mode === "demo" ? "🧪 " + t("mode_demo")
    : "💳 " + t(payConfig.stripe_test ? "mode_stripe" : "mode_stripe_live");
  $("#pay-mode-badge").className = "badge " + (payConfig.mode === "demo" ? "offline" : "ai");
  $("#raised-total").textContent = money(donationStats.total);
  $("#raised-text").textContent = donationStats.count ? t("raised")(donationStats.count) : t("raised_none");
  renderBasket();
}

function renderBasket() {
  let total = 0;
  const lines = payConfig.catalog.filter((it) => basket[it.id]).map((it) => {
    total += it.price * basket[it.id];
    return `<div class="line"><span>${it.emoji} ${esc(it[lang])} × ${basket[it.id]}</span><span>${money(it.price * basket[it.id])}</span></div>`;
  });
  const animal = animals.find((a) => a.id === $("#don-animal").value);
  $("#basket-lines").innerHTML = (animal ? `<div class="for-animal">${animal.emoji} ${esc(t("don_for_animal")(animal.name))}</div>` : "") +
    (lines.join("") || t("don_empty"));
  $("#don-total").textContent = money(total);
  const payLabel = payConfig.mode === "stripe" ? t("don_pay_stripe") : t("don_pay");
  $("#don-btn").textContent = total ? payLabel(money(total)) : t("don_choose");
  $("#don-btn").disabled = !total;
}

$("#don-items").addEventListener("click", (e) => {
  const b = e.target.closest("[data-step]");
  if (!b) return;
  const id = b.parentElement.dataset.item;
  basket[id] = Math.max(0, Math.min(10, (basket[id] || 0) + Number(b.dataset.step)));
  b.parentElement.querySelector("span").textContent = basket[id];
  renderBasket();
});
$("#don-animal").addEventListener("change", renderBasket);

$("#donate-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errBox = $("#don-error");
  errBox.hidden = true;
  const customer = { name: $("#don-name").value.trim(), email: $("#don-email").value.trim(), phone: $("#don-phone").value.trim() };
  if (!/^\+?[0-9 ]{10,16}$/.test(customer.phone)) { errBox.textContent = t("bad_phone"); errBox.hidden = false; return; }
  const items = Object.entries(basket).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty }));
  const btn = $("#don-btn");
  btn.disabled = true; btn.textContent = payConfig.mode === "stripe" ? t("don_redirect") : t("don_busy");
  try {
    const body = { lang, items, customer, animal_id: $("#don-animal").value || null };
    if (payConfig.mode === "demo") body.card = document.querySelector("input[name=demoCard]:checked").value;
    // 1) the server creates the payment (Stripe: a Checkout page that only HOLDS the amount)
    const res = await fetch("/api/pay/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    // 2) Stripe: go to Stripe's payment page; Stripe sends the donor back to the SMS page afterwards
    if (data.checkout_url) { location.href = data.checkout_url; return; }
    // 2) Demo: straight to the SMS verification page
    location.href = `/bagis/dogrula?p=${encodeURIComponent(data.payment_id)}`;
  } catch (err) {
    errBox.textContent = err.message || t("err"); errBox.hidden = false;
    renderBasket();
  }
});

async function loadDonations() {
  const [cfg, stats] = await Promise.all([fetch("/api/pay/config").then((r) => r.json()), fetch("/api/donations/summary").then((r) => r.json())]);
  payConfig = cfg; donationStats = stats;
  if (cfg.mode === "stripe") $("#stripe-field").hidden = false; else $("#demo-field").hidden = false;
  applyLang();
}

fetch("/api/animals").then((r) => r.json()).then((d) => { animals = d; applyLang(); loadDonations(); });
applyLang();
