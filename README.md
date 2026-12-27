# The Weather Station: wall dashboard

An ink-on-white weather and family dashboard for the Apolosign 15.6" (1920×1080) wall
calendar: live readings from the Ambient Weather WS-2000, forecast, NOAA radar,
a month calendar and a photo album, rotating like "Local on the 8s".
The original 90s cable-weather look is archived, still working, at `v1/`.

## How it fits together

| Piece | Source | How often | Where it runs |
|---|---|---|---|
| Live station readings, 24h history | Ambient Weather API | every 60 s / 10 min | browser |
| Forecast, sky condition, fallback readings | Open-Meteo | 15 min | browser |
| Forecast text, alerts | api.weather.gov | 30 min / 5 min | browser |
| Radar | NOAA NEXRAD via Iowa State Mesonet | 10 min | browser |
| Calendar (iCloud or Google `.ics`) + photos (Google Photos album) | `scripts/refresh_data.py` | 30 min | GitHub Action |

The Action packs the calendar, photo links and Ambient keys into
`data/bundle.json` (plain JSON) and deploys the site to GitHub Pages.
**That file is public:** anyone with the URL can read the calendar entries,
photo links and Ambient keys. To lock it down again, add a `DASH_PASSPHRASE`
secret (and to the workflow env); the bundle is then AES-GCM encrypted and the
screen needs `#k=PASSPHRASE` once.

## Dark mode

The main page with `?mode=dark`, or its short address `/dark/`: chalk on
near-black, same slides, data and seasonal skins. Use either as the kiosk's
start URL.

## Slides

Current conditions · station report · 24-hour trends · month calendar · photos ·
extended forecast · local forecast · week ahead · radar · almanac · alerts (only
when active). Order and timing are in `config.js`.

Touch: **right third** = next, **left third** = back, **middle** = pause (resumes
after 5 minutes). Between 10 PM and 6 AM it dims to a quiet clock; tap to wake.

## Seasonal skins

The main dashboard dresses up by date and goes back to its normal look in
between (`v1/` does so for Christmas and New Year only). Dates are the `seasons` list in `config.js`; the drawings are in
`seasons/`. Preview any skin with `?season=newyear`, or `?season=off` for none.

To add one: copy `seasons/valentines.js`, change the drawings (small ones to reuse
are in `seasons/motifs.js`), add its `<script>` to `index.html` and its dates to
`config.js`. The year's calendar is in `seasons/PLAN.md`. Auburn game days come
from the `games` list in `config.js`, which needs the new schedule each year.

## Run it locally

```sh
python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt
cp .env.example .env               # fill in links + Ambient keys, leave DASH_PASSPHRASE blank
.venv/bin/python scripts/refresh_data.py
python3 scripts/dev_server.py      # live-reloads on save
```

Open `http://localhost:8000/`. `?demo` uses fake data, `?slide=month` pins
one slide. The server prints a `http://192.168.x.x:8000/` address the Apolosign
can load over Wi-Fi.

## Ambient Weather keys

ambientweather.net → **Account** → **API Keys**: create an **API Key** and an
**Application Key**. The station's MAC address and location come back from the
API automatically. Set `AMBIENT_MAC` only if the account has several stations.

## Publish (GitHub Pages)

1. Push this repo to GitHub. Secrets stay in Actions secrets, but the built
   `data/bundle.json` (calendar, photos, Ambient keys) is committed and public.
2. **Settings → Pages → Source: GitHub Actions.**
3. **Settings → Secrets and variables → Actions**: add `CAL_ICS_URLS`,
   `PHOTOS_ALBUM_URLS`, `AMBIENT_API_KEY`, `AMBIENT_APP_KEY` (and optionally
   `AMBIENT_MAC`).
4. **Actions → Refresh data & deploy → Run workflow.**

The site is then at `https://<user>.github.io/<repo>/`.

## Set up the Apolosign

No jailbreak is needed: the device has an Android mode with the Play Store.

1. On the calendar: **Menu** (top-left) → **Settings → Advanced → Mode Switch →
   Android System Mode**.
2. Play Store → install **Fully Kiosk Browser & App Lockdown**.
3. In Fully's settings (names can shift a little between versions):
   - **Web Content Settings → Start URL**:
     `https://<user>.github.io/<repo>/` (or a theme, e.g. `.../themes/splitflap2/`)
   - **Device Management → Keep Screen On**: on. **Launch on Boot**: on.
   - **Toolbars & Appearance**: hide the status bar and navigation bar.
   - **Web Auto Reload → Reload on Network Reconnect**: on.
   - Optional (Plus license): **Kiosk Mode** to lock the screen to this page,
     and scheduled screen-off at night.
4. No Fully? Open the URL in Chrome → ⋮ → **Add to Home screen**. It opens
   full screen.

(Only if you turn encryption back on: the page asks for the access code once;
`#reset` forgets it.)

## Things that can go stale (and how you'll know)

The ticker turns yellow and says so when:
- the station hasn't reported for 20+ minutes (the page falls back to the forecast model)
- the calendar hasn't refreshed for 2+ days (GitHub disables scheduled
  workflows on repos with no activity for 60 days. Re-enable under Actions.)
- the data bundle can't be loaded.
