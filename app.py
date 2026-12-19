"""YuvaBul - AI shelter animal matcher for Northern Cyprus.

Run:  python app.py   then open http://127.0.0.1:5050
"""

import base64
import json
import os


def _load_env_file():
    """Reads KEY=value lines from yuvabul/.env (keys stay out of the code; never share that file)."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8-sig") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            value = value.strip().strip('"').strip("'")
            if value:
                os.environ.setdefault(key.strip(), value)  # a variable set in the terminal wins


_load_env_file()

from flask import Flask, jsonify, render_template, request  # noqa: E402

import payments  # noqa: E402
from ai import match_animals, write_adoption_ad

BASE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(BASE, "data", "animals.json"), encoding="utf-8") as f:
    ANIMALS = json.load(f)

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
payments.init_app(app, ANIMALS)  # donation payments with SMS verification


def _lang(value):
    return "en" if value == "en" else "tr"


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/bagis/dogrula")
def donation_verify():
    return render_template("verify.html")


@app.get("/bagis/sonuc")
def donation_result():
    return render_template("result.html")


@app.get("/api/animals")
def animals():
    return jsonify(ANIMALS)


@app.post("/api/match")
def match():
    body = request.get_json(silent=True) or {}
    profile = {
        "story": str(body.get("story", ""))[:2000],
        "home": body.get("home", "apartment"),
        "hours_away": body.get("hours_away", 8),
        "kids": bool(body.get("kids")),
        "other_pets": body.get("other_pets", "none"),
        "experience": body.get("experience", "first"),
        "activity": body.get("activity", "medium"),
        "preference": body.get("preference", "any"),
    }
    return jsonify(match_animals(profile, ANIMALS, _lang(body.get("lang"))))


@app.post("/api/ad")
def ad():
    lang = _lang(request.form.get("lang"))
    info = {
        "name": request.form.get("name", "")[:60],
        "species": request.form.get("species", "dog"),
        "age": request.form.get("age", "")[:20],
        "traits": request.form.get("traits", "")[:800],
    }
    image_b64, media_type = None, None
    photo = request.files.get("photo")
    if photo and photo.filename:
        if photo.mimetype not in ALLOWED_IMAGE_TYPES:
            return jsonify({"error": "JPG, PNG, WEBP veya GIF yükleyin." if lang == "tr" else "Upload a JPG, PNG, WEBP or GIF."}), 400
        data = photo.read()
        if len(data) > MAX_IMAGE_BYTES:
            return jsonify({"error": "Fotoğraf 5 MB'tan küçük olmalı." if lang == "tr" else "Photo must be under 5 MB."}), 400
        image_b64 = base64.standard_b64encode(data).decode("utf-8")
        media_type = photo.mimetype
    return jsonify(write_adoption_ad(info, image_b64, media_type, lang))


def _open_browser_when_ready(url):
    """Open the browser only once the server answers (used by BASLAT.bat)."""
    import threading
    import time
    import urllib.request
    import webbrowser

    def wait_then_open():
        for _ in range(60):
            try:
                urllib.request.urlopen(url, timeout=1)
                webbrowser.open(url)
                return
            except Exception:
                time.sleep(0.5)

    threading.Thread(target=wait_then_open, daemon=True).start()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    if os.environ.get("YUVABUL_OPEN_BROWSER") == "1":
        _open_browser_when_ready(f"http://127.0.0.1:{port}")
    app.run(host="127.0.0.1", port=port, debug=False)
