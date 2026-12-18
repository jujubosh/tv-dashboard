#!/usr/bin/env python3
"""Build the dashboard's private data bundle.

Fetches:
  * one or more calendar feeds: iCloud public-calendar links (webcal://...)
    or Google Calendar's "Secret address in iCal format"
  * one or more Google Photos shared-album links
and packs them, plus the Ambient Weather API keys, into one JSON bundle.

The bundle is plain JSON. In GitHub Actions it goes to data/bundle.json, which
the public site serves (so calendar entries, photo links and Ambient keys are
readable by anyone with the URL: the owner chose that). Run locally, it goes
to data/bundle.local.json (git-ignored) so local runs don't touch the
committed file.

Optional: with DASH_PASSPHRASE set, data/bundle.json is AES-256-GCM encrypted
instead and the screen needs the passphrase once (#k=...).

Configuration comes from environment variables, or from a .env file in the
repo root (see .env.example):

  CAL_ICS_URLS      one per line:  URL   or   Name|#hexcolor|URL
                    (iCloud webcal:// or Google .ics links both work)
  PHOTOS_ALBUM_URLS one per line:  https://photos.app.goo.gl/...
  AMBIENT_API_KEY   from ambientweather.net -> Account -> API Keys
  AMBIENT_APP_KEY   (same page, "Application Key")
  AMBIENT_MAC       optional: pick one station if the account has several
  DASH_TZ           IANA timezone of the display, default America/New_York
  DASH_PASSPHRASE   optional: encrypt the output (required for GitHub Pages)

Run:  .venv/bin/python scripts/refresh_data.py
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import recurring_ical_events
import requests
from icalendar import Calendar

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
ENC_PATH = DATA_DIR / "bundle.json"
# in CI the plain bundle is the published one; locally it stays git-ignored
PLAIN_PATH = DATA_DIR / ("bundle.json" if os.environ.get("GITHUB_ACTIONS") else "bundle.local.json")

UA = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
}
MAX_PHOTOS = 150
PBKDF2_ITER = 200_000
# Fallback palette for calendars that don't name a colour (retro-friendly)
CAL_COLORS = ["#ffdd44", "#66ddff", "#ff8866", "#99ee77", "#dd88ff", "#ffaa33"]


# ── config ────────────────────────────────────────────────────────────────
def load_dotenv() -> None:
    env = ROOT / ".env"
    if not env.exists():
        return
    key = None
    for raw in env.read_text().splitlines():
        line = raw.rstrip()
        if not line or line.lstrip().startswith("#"):
            continue
        m = re.match(r"^([A-Z_][A-Z0-9_]*)=(.*)$", line)
        if m:
            key, val = m.group(1), m.group(2).strip().strip('"').strip("'")
            os.environ.setdefault(key, val)
        elif key and raw.startswith((" ", "\t")):
            # indented continuation line -> multi-value variable
            os.environ[key] = os.environ.get(key, "") + "\n" + line.strip()


def lines(var: str) -> list[str]:
    return [l.strip() for l in os.environ.get(var, "").splitlines() if l.strip()]


# ── calendar ──────────────────────────────────────────────────────────────
def parse_cal_spec(spec: str, idx: int) -> tuple[str | None, str, str]:
    parts = [p.strip() for p in spec.split("|")]
    if len(parts) >= 3:
        name, color, url = parts[0] or None, parts[1] or None, "|".join(parts[2:])
    else:
        name, color, url = None, None, parts[-1]
    # iCloud / Apple share links use webcal://, which is just https
    url = re.sub(r"^webcals?://", "https://", url, flags=re.I)
    return name, color or CAL_COLORS[idx % len(CAL_COLORS)], url


def fetch_calendars(tz: ZoneInfo) -> dict:
    specs = lines("CAL_ICS_URLS")
    if not specs:
        raise RuntimeError("CAL_ICS_URLS is not set")
    today = datetime.now(tz).date()
    month1 = today.replace(day=1)
    start = month1 - timedelta(days=7)
    # through the end of next month, plus the trailing grid week
    end = (month1 + timedelta(days=64)).replace(day=1) + timedelta(days=7)

    calendars, events, errors = [], [], []
    for i, spec in enumerate(specs):
        name, color, url = parse_cal_spec(spec, i)
        try:
            resp = requests.get(url, headers=UA, timeout=60)
            resp.raise_for_status()
            cal = Calendar.from_ical(resp.content)
        except Exception as exc:  # one bad feed shouldn't sink the rest
            errors.append(f"calendar {name or i + 1}: {exc}")
            continue
        name = name or str(cal.get("X-WR-CALNAME", f"Calendar {i + 1}"))
        ci = len(calendars)
        calendars.append({"name": name, "color": color})
        for ev in recurring_ical_events.of(cal).between(start, end):
            if str(ev.get("STATUS", "")).upper() == "CANCELLED":
                continue
            if str(ev.get("TRANSP", "")).upper() == "TRANSPARENT" and not ev.get("SUMMARY"):
                continue
            dtstart = ev["DTSTART"].dt
            dtend = ev["DTEND"].dt if "DTEND" in ev else None
            all_day = not isinstance(dtstart, datetime)
            if all_day:
                if dtend is None or dtend <= dtstart:
                    dtend = dtstart + timedelta(days=1)  # DTEND is exclusive
                s, e = dtstart.isoformat(), dtend.isoformat()
            else:
                if dtstart.tzinfo is None:  # floating time = display's local time
                    dtstart = dtstart.replace(tzinfo=tz)
                if dtend is None:
                    dtend = dtstart
                elif dtend.tzinfo is None:
                    dtend = dtend.replace(tzinfo=tz)
                # Google feeds are in UTC; pin to the display's zone so
                # the page can bucket events by local day
                s = dtstart.astimezone(tz).isoformat()
                e = dtend.astimezone(tz).isoformat()
            events.append(
                {
                    "t": str(ev.get("SUMMARY", "(busy)")).strip(),
                    "s": s,
                    "e": e,
                    "d": all_day,
                    "c": ci,
                    "loc": str(ev.get("LOCATION", "")).strip(),
                }
            )
    if not calendars:
        raise RuntimeError("; ".join(errors) or "no calendars loaded")
    events.sort(key=lambda e: (e["s"], not e["d"], e["t"]))
    print(f"calendar: {len(events)} events from {len(calendars)} calendar(s)")
    return {"calendars": calendars, "events": events, "errors": errors}


# ── photos ────────────────────────────────────────────────────────────────
def fetch_photos() -> dict:
    urls = lines("PHOTOS_ALBUM_URLS")
    if not urls:
        raise RuntimeError("PHOTOS_ALBUM_URLS is not set")
    seen, photos, errors = set(), [], []
    for album in urls:
        try:
            html = requests.get(album, headers=UA, timeout=60).text
        except Exception as exc:
            errors.append(f"album {album[:40]}: {exc}")
            continue
        # Shared-album pages embed [ "https://lh3.googleusercontent.com/pw/...", w, h ]
        found = re.findall(
            r'\["(https://lh3\.googleusercontent\.com/pw/[^",]+)",(\d+),(\d+)', html
        )
        if not found:
            errors.append(f"album {album[:40]}: no photos parsed (page format changed?)")
        for url, w, h in found:
            if url in seen:
                continue
            seen.add(url)
            photos.append({"u": url, "w": int(w), "h": int(h)})
            if len(photos) >= MAX_PHOTOS:
                break
    if not photos:
        raise RuntimeError("; ".join(errors) or "no photos found")
    print(f"photos: {len(photos)}")
    return {"photos": photos, "errors": errors}


# ── bundle crypto (must match decryptBundle() in app.js) ──────────────────
def b64(b: bytes) -> str:
    return base64.b64encode(b).decode()


def encrypt(plaintext: bytes, passphrase: str) -> dict:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(
        algorithm=hashes.SHA256(), length=32, salt=salt, iterations=PBKDF2_ITER
    ).derive(passphrase.encode())
    return {
        "v": 1,
        "alg": "AES-256-GCM",
        "kdf": "PBKDF2-SHA256",
        "iter": PBKDF2_ITER,
        "salt": b64(salt),
        "iv": b64(iv),
        "ct": b64(AESGCM(key).encrypt(iv, plaintext, None)),
    }


def decrypt(blob: dict, passphrase: str) -> bytes:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

    key = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=base64.b64decode(blob["salt"]),
        iterations=blob["iter"],
    ).derive(passphrase.encode())
    return AESGCM(key).decrypt(base64.b64decode(blob["iv"]), base64.b64decode(blob["ct"]), None)


def fingerprint(plaintext: bytes, passphrase: str) -> str:
    # keyed so the public file doesn't leak a hash of the private contents
    return hmac.new(passphrase.encode(), plaintext, hashlib.sha256).hexdigest()


def load_previous(passphrase: str | None) -> dict:
    try:
        if passphrase and ENC_PATH.exists():
            return json.loads(decrypt(json.loads(ENC_PATH.read_text()), passphrase))
        if not passphrase and PLAIN_PATH.exists():
            prev = json.loads(PLAIN_PATH.read_text())
            return {} if "ct" in prev else prev   # an old encrypted bundle: start fresh
    except Exception as exc:
        print(f"note: previous bundle unreadable ({exc}); starting fresh", file=sys.stderr)
    return {}


# ── main ──────────────────────────────────────────────────────────────────
def main() -> int:
    load_dotenv()
    tz_name = os.environ.get("DASH_TZ", "America/New_York")
    tz = ZoneInfo(tz_name)
    passphrase = os.environ.get("DASH_PASSPHRASE") or None
    prev = load_previous(passphrase)

    bundle: dict = {
        "v": 1,
        # date only, so an unchanged calendar rewrites the file at most once a day
        "generated": datetime.now(tz).date().isoformat(),
        "tz": tz_name,
        "errors": [],
    }
    ok = 0
    for label, task in (("calendar", lambda: fetch_calendars(tz)), ("photos", fetch_photos)):
        try:
            result = task()
            bundle["errors"] += result.pop("errors")
            bundle.update(result)
            bundle[f"{label}Updated"] = bundle["generated"]
            ok += 1
        except Exception as exc:
            msg = f"{label}: {exc}"
            print(f"ERROR {msg}", file=sys.stderr)
            bundle["errors"].append(msg)
            # keep the last good copy so one outage doesn't blank the screen
            keys = ("calendars", "events") if label == "calendar" else ("photos",)
            for k in keys:
                if k in prev:
                    bundle[k] = prev[k]
            if f"{label}Updated" in prev:
                bundle[f"{label}Updated"] = prev[f"{label}Updated"]

    api, app = os.environ.get("AMBIENT_API_KEY"), os.environ.get("AMBIENT_APP_KEY")
    if api and app:
        bundle["ambient"] = {"apiKey": api, "appKey": app, "mac": os.environ.get("AMBIENT_MAC", "")}
    else:
        bundle["errors"].append("ambient: AMBIENT_API_KEY / AMBIENT_APP_KEY not set")

    plaintext = json.dumps(bundle, ensure_ascii=False, separators=(",", ":")).encode()
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if passphrase:
        fp = fingerprint(plaintext, passphrase)
        if ENC_PATH.exists() and json.loads(ENC_PATH.read_text()).get("h") == fp:
            print("bundle.json unchanged")
        else:
            blob = encrypt(plaintext, passphrase)
            blob["h"] = fp
            ENC_PATH.write_text(json.dumps(blob) + "\n")
            print(f"wrote {ENC_PATH.relative_to(ROOT)} (encrypted)")
    else:
        out = json.dumps(bundle, ensure_ascii=False, indent=1) + "\n"
        if PLAIN_PATH.exists() and PLAIN_PATH.read_text() == out:
            print(f"{PLAIN_PATH.relative_to(ROOT)} unchanged")
        else:
            PLAIN_PATH.write_text(out)
            print(f"wrote {PLAIN_PATH.relative_to(ROOT)} (plain text)")

    for e in bundle["errors"]:
        print(f"warning: {e}", file=sys.stderr)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
