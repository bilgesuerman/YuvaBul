"""YuvaBul - AI layer.

Two features, each with an online (Claude API) path and an offline fallback:
  1. match_animals(): reads the adopter's lifestyle and ranks shelter animals.
  2. write_adoption_ad(): writes an adoption ad from an animal photo + notes.

If no Anthropic credentials are available (or YUVABUL_OFFLINE=1), the app
still works with a transparent rule-based scorer and template-based ads,
so the demo never breaks in class.
"""

import json
import os

import anthropic

MODEL = os.environ.get("YUVABUL_MODEL", "claude-opus-5-5")
FORCE_OFFLINE = os.environ.get("YUVABUL_OFFLINE") == "1"

_client = None


def _get_client():
    global _client
    if _client is None:
        _client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from the environment
    return _client


def _call_claude(system, content, schema):
    """One structured-output call. Returns a dict, or raises on any failure."""
    response = _get_client().beta.messages.create(
        model=MODEL,
        max_tokens=16000,
        system=system,
        messages=[{"role": "user", "content": content}],
        output_config={
            "effort": "medium",
            "format": {"type": "json_schema", "schema": schema},
        },
        # If a safety classifier declines, the API retries on a fallback model.
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
    )
    if response.stop_reason == "refusal":
        raise RuntimeError("The model declined this request.")
    if response.stop_reason == "max_tokens":
        raise RuntimeError("The response was cut off.")
    text = next(b.text for b in response.content if b.type == "text")
    return json.loads(text)


def _lang_name(lang):
    return "Turkish" if lang == "tr" else "English"


# ---------------------------------------------------------------- matching

MATCH_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "matches": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "animal_id": {"type": "string"},
                    "score": {"type": "integer"},
                    "reasons": {"type": "array", "items": {"type": "string"}},
                    "cautions": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["animal_id", "score", "reasons", "cautions"],
                "additionalProperties": False,
            },
        },
        "tips": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["summary", "matches", "tips"],
    "additionalProperties": False,
}

MATCH_SYSTEM = """You are the matching assistant of YuvaBul, a pet adoption helper for animal shelters in Northern Cyprus.
An adopter describes their life. You compare it with the shelter animals given as JSON and pick the best 3-4 matches.

Rules:
- Only use animal_ids that appear in the list. Never invent animals.
- score is 0-100 compatibility. Be honest: a poor fit must get a low score, even if it is the best available.
- Weigh the things that make adoptions fail: hours the animal is left alone vs alone_hours, energy vs the adopter's activity level,
  space and garden needs, children and other pets (good_with_*), experience_needed, grooming and health needs, and costs.
- reasons: 2-3 short concrete sentences tied to what the adopter wrote. cautions: 0-2 honest warnings (empty list if none).
- summary: one or two warm sentences about what kind of animal fits this person.
- tips: 2-3 practical preparation tips for this adopter (e.g. local climate: hot Cyprus summers, vet costs, microchip).
- You only suggest. The shelter makes the final decision after meeting the adopter; do not promise an adoption.
- Write every text field in {lang}."""


def match_animals(profile, animals, lang):
    """Return {"mode", "summary", "matches":[{animal, score, reasons, cautions}], "tips", "note"}."""
    if not FORCE_OFFLINE:
        try:
            content = (
                "Adopter's own words:\n" + (profile.get("story") or "(nothing written)") +
                "\n\nQuick answers from the form:\n" + json.dumps(_form_fields(profile), ensure_ascii=False) +
                "\n\nShelter animals:\n" + json.dumps(_animals_for_prompt(animals, lang), ensure_ascii=False)
            )
            data = _call_claude(MATCH_SYSTEM.replace("{lang}", _lang_name(lang)), content, MATCH_SCHEMA)
            by_id = {a["id"]: a for a in animals}
            matches = []
            for m in data["matches"]:
                if m["animal_id"] in by_id:  # never trust ids we did not send
                    matches.append({
                        "animal": by_id[m["animal_id"]],
                        "score": max(0, min(100, int(m["score"]))),
                        "reasons": m["reasons"],
                        "cautions": m["cautions"],
                    })
            matches.sort(key=lambda m: m["score"], reverse=True)
            return {"mode": "ai", "summary": data["summary"], "matches": matches, "tips": data["tips"], "note": None}
        except Exception as e:  # no key, network error, refusal... fall back so the demo keeps working
            note = _offline_note(e, lang)
    else:
        note = None
    result = _rule_based_match(profile, animals, lang)
    result["note"] = note
    return result


def _form_fields(profile):
    keys = ["home", "hours_away", "kids", "other_pets", "experience", "activity", "preference"]
    return {k: profile.get(k) for k in keys}


def _animals_for_prompt(animals, lang):
    out = []
    for a in animals:
        b = {k: v for k, v in a.items() if k not in ("emoji", "personality", "health")}
        b["personality"] = a["personality"]["en"]
        b["health"] = a["health"]["en"]
        out.append(b)
    return out


def _offline_note(err, lang):
    if isinstance(err, (anthropic.AuthenticationError, TypeError)) or "api_key" in str(err).lower() or "auth" in str(err).lower():
        return ("Yapay zekâ bağlı değil (API anahtarı yok). Kural tabanlı eşleştirme gösteriliyor."
                if lang == "tr" else
                "AI is not connected (no API key). Showing rule-based matching instead.")
    return (f"Yapay zekâya ulaşılamadı ({type(err).__name__}). Kural tabanlı eşleştirme gösteriliyor."
            if lang == "tr" else
            f"Could not reach the AI ({type(err).__name__}). Showing rule-based matching instead.")


ACTIVITY_LEVEL = {"low": 1, "medium": 3, "high": 5}


def _rule_based_match(profile, animals, lang):
    tr = lang == "tr"
    home = profile.get("home", "apartment")
    hours = float(profile.get("hours_away") or 0)
    kids = bool(profile.get("kids"))
    pets = profile.get("other_pets", "none")
    exp = profile.get("experience", "first")
    act = ACTIVITY_LEVEL.get(profile.get("activity", "medium"), 3)
    pref = profile.get("preference", "any")

    results = []
    for a in animals:
        if pref in ("dog", "cat") and a["species"] != pref:
            continue
        score, reasons, cautions = 85, [], []

        if hours > a["alone_hours"]:
            score -= min(35, int((hours - a["alone_hours"]) * 7))
            cautions.append(f"{a['name']} en fazla ~{a['alone_hours']} saat yalnız kalabilir; sen {hours:g} saat dışarıdasın."
                            if tr else f"{a['name']} can stay alone ~{a['alone_hours']}h; you are away {hours:g}h.")
        else:
            reasons.append(f"{hours:g} saatlik yokluğuna dayanabilir." if tr else f"Can handle your {hours:g} hours away.")

        diff = abs(a["energy"] - act)
        score -= diff * 7
        if diff <= 1:
            reasons.append("Enerji seviyesi senin tempona uygun." if tr else "Energy level fits your pace.")
        elif diff >= 3:
            cautions.append("Enerji seviyeleriniz çok farklı." if tr else "Your energy levels are very different.")

        if a["needs_garden"] and home != "house_garden":
            score -= 25
            cautions.append("Bahçeye ihtiyacı var." if tr else "Needs a garden.")
        if a["size"] == "large" and home == "apartment":
            score -= 10
        if home == "apartment" and a["size"] == "small" and not a["needs_garden"]:
            reasons.append("Daire hayatına uygun boyutta." if tr else "Good size for apartment life.")

        if kids and not a["good_with_kids"]:
            score -= 35
            cautions.append("Çocuklu evlere önerilmiyor." if tr else "Not recommended with children.")
        elif kids:
            reasons.append("Çocuklarla iyi anlaşıyor." if tr else "Good with children.")
        if pets in ("dog", "both") and not a["good_with_dogs"]:
            score -= 35
            cautions.append("Köpeklerle anlaşamıyor." if tr else "Does not get along with dogs.")
        if pets in ("cat", "both") and not a["good_with_cats"]:
            score -= 35
            cautions.append("Kedilerle anlaşamıyor." if tr else "Does not get along with cats.")

        if exp == "first" and a["experience_needed"]:
            score -= 20
            cautions.append("Deneyimli bir sahip gerekiyor." if tr else "Needs an experienced owner.")

        results.append({"animal": a, "score": max(0, min(100, score)), "reasons": reasons[:3], "cautions": cautions[:2]})

    results.sort(key=lambda r: r["score"], reverse=True)
    summary = ("Formdaki cevaplarına göre kural tabanlı bir sıralama. Serbest metni okuyan yapay zekâ modu daha kişisel öneriler verir."
               if tr else
               "Rule-based ranking from your form answers. The AI mode reads your own words and gives more personal advice.")
    tips = (["Sahiplenmeden önce barınakta hayvanla en az bir kez tanış.",
             "KKTC yazları çok sıcak: gölge, su ve öğle saatlerinde yürüyüş yapmamak önemli.",
             "Aşı, mikroçip ve veteriner masraflarını aylık bütçene ekle."]
            if tr else
            ["Meet the animal at the shelter at least once before adopting.",
             "Cyprus summers are very hot: shade, water and no midday walks.",
             "Budget for vaccines, microchip and vet costs every month."])
    return {"mode": "offline", "summary": summary, "matches": results[:4], "tips": tips}


# ---------------------------------------------------------------- ad writer

AD_SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "ad_text": {"type": "string"},
        "hashtags": {"type": "array", "items": {"type": "string"}},
        "photo_observations": {"type": "string"},
    },
    "required": ["title", "ad_text", "hashtags", "photo_observations"],
    "additionalProperties": False,
}

AD_SYSTEM = """You write adoption ads for a shelter in Northern Cyprus. The ad will be posted on social media to help a shelter animal find a home.
- Warm, honest and a little playful, written as if the animal is introducing itself or in a friendly shelter voice.
- 80-130 words. Use only facts given in the notes or clearly visible in the photo; never invent health facts or claims.
- Mention needs honestly (e.g. needs a garden, should be the only cat) - honest ads lead to adoptions that last.
- End with a call to action to contact the shelter (no phone numbers or links; the shelter adds those).
- photo_observations: one sentence on what you can see in the photo (colour, expression, setting), or "no photo" if none.
- hashtags: 4-6, include #sahiplen and #KKTC.
- Write title and ad_text in {lang}."""


def write_adoption_ad(info, image_b64, media_type, lang):
    """Return {"mode", "title", "ad_text", "hashtags", "photo_observations", "note"}."""
    note = None
    if not FORCE_OFFLINE:
        try:
            content = []
            if image_b64:
                content.append({"type": "image", "source": {"type": "base64", "media_type": media_type, "data": image_b64}})
            content.append({"type": "text", "text": "Animal notes from the shelter:\n" + json.dumps(info, ensure_ascii=False)})
            data = _call_claude(AD_SYSTEM.replace("{lang}", _lang_name(lang)), content, AD_SCHEMA)
            data.update({"mode": "ai", "note": None})
            return data
        except Exception as e:
            note = _offline_note(e, lang).replace("eşleştirme", "ilan şablonu").replace("matching", "ad template")
    return _template_ad(info, lang, note)


def _template_ad(info, lang, note):
    name = info.get("name") or ("Patili dostumuz" if lang == "tr" else "Our furry friend")
    species = info.get("species", "dog")
    age = info.get("age") or "?"
    traits = info.get("traits") or ""
    if lang == "tr":
        kind = "köpek" if species == "dog" else "kedi"
        text = (f"Merhaba, ben {name}! {age} yaşında bir {kind}im. {traits} "
                f"Barınakta beni ziyaret edip tanışırsan çok sevinirim. Bir yuva, bir kanepe köşesi ve biraz sevgi bana yeter. "
                f"Beni sahiplenmek istersen barınakla iletişime geç!")
        title = f"{name} yuva arıyor! 🏠"
    else:
        kind = "dog" if species == "dog" else "cat"
        text = (f"Hi, I'm {name}! I'm a {age}-year-old {kind}. {traits} "
                f"I'd love it if you visited me at the shelter. A home, a corner of the sofa and some love is all I need. "
                f"Contact the shelter if you'd like to adopt me!")
        title = f"{name} is looking for a home! 🏠"
    return {"mode": "offline", "title": title, "ad_text": text,
            "hashtags": ["#sahiplen", "#KKTC", "#adoptdontshop", f"#{name.replace(' ', '')}"],
            "photo_observations": "", "note": note}
