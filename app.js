'use strict';
/* ══════════════════════════════════════════════════════════════════
   The Weather Station: wall dashboard for the Apolosign 15.6"
   Data sources (all fetched by the browser):
     Ambient Weather API ... live station obs + 24h history (keys from bundle)
     Open-Meteo ............ forecast, sky condition, fallback obs (no key)
     api.weather.gov ....... forecast text + alerts (no key, US)
     Iowa State Mesonet .... NOAA NEXRAD radar tiles (no key, US)
     data/bundle.json ...... calendar + photos + keys, AES-GCM encrypted,
                             built by scripts/refresh_data.py
   URL options:  ?demo  fake data   ?slide=month  pin a slide
                 #k=PASSPHRASE  store the decrypt code on this device
                 #reset  forget it
   ══════════════════════════════════════════════════════════════════ */

const CFG = window.DASH_CONFIG;
const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const DEMO = QS.has('demo');
const PIN = QS.get('slide');
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms) => Promise.race([p, sleep(ms)]);

const S = {
  lat: CFG.lat, lon: CFG.lon, locName: CFG.locationName,
  bundle: null, bundleErr: null,
  station: null, stationInfo: {}, stationMac: null, stationErr: null, history: [],
  wx: null, nwsText: null, alerts: [], photos: [],
};

// ── formatting ─────────────────────────────────────────────────────
const DAYS = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONTHS_FULL = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const COMPASS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const compass = d => d == null ? '' : COMPASS[Math.round(d / 22.5) % 16];
const num = (v, dp = 0) => v == null || isNaN(v) ? '--' : Number(v).toFixed(dp);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function clock12(d, secs) {
  const h = d.getHours() % 12 || 12, ap = d.getHours() >= 12 ? 'PM' : 'AM';
  return `${h}:${pad2(d.getMinutes())}${secs ? ':' + pad2(d.getSeconds()) : ''} ${ap}`;
}
// "3:30P" / "9A": compact for calendar cells
function shortTime(d) {
  const h = d.getHours() % 12 || 12, m = d.getMinutes();
  return h + (m ? ':' + pad2(m) : '') + (d.getHours() >= 12 ? 'P' : 'A');
}
function hexRgba(hex, a) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '');
  return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : `rgba(255,221,68,${a})`;
}
function safe(fn) { try { fn(); } catch (e) { console.error(fn.name || 'render', e); } }

// ── weather codes (WMO, as used by Open-Meteo) ─────────────────────
const WMO_LONG = {
  0:'CLEAR', 1:'MOSTLY CLEAR', 2:'PARTLY CLOUDY', 3:'CLOUDY', 45:'FOG', 48:'FREEZING FOG',
  51:'LIGHT DRIZZLE', 53:'DRIZZLE', 55:'HEAVY DRIZZLE', 56:'FREEZING DRIZZLE', 57:'FREEZING DRIZZLE',
  61:'LIGHT RAIN', 63:'RAIN', 65:'HEAVY RAIN', 66:'FREEZING RAIN', 67:'FREEZING RAIN',
  71:'LIGHT SNOW', 73:'SNOW', 75:'HEAVY SNOW', 77:'SNOW GRAINS', 80:'SHOWERS', 81:'RAIN SHOWERS',
  82:'HEAVY SHOWERS', 85:'SNOW SHOWERS', 86:'HEAVY SNOW SHOWERS', 95:'THUNDERSTORMS', 96:'T-STORMS & HAIL', 99:'SEVERE T-STORMS',
};
const WMO_CARD = {
  0:'Sunny', 1:'Mostly Sunny', 2:'Partly Cloudy', 3:'Cloudy', 45:'Fog', 48:'Fog', 51:'Drizzle', 53:'Drizzle',
  55:'Drizzle', 56:'Frz Drizzle', 57:'Frz Drizzle', 61:'Light Rain', 63:'Rain', 65:'Heavy Rain', 66:'Frz Rain',
  67:'Frz Rain', 71:'Light Snow', 73:'Snow', 75:'Heavy Snow', 77:'Snow', 80:'Showers', 81:'Showers',
  82:'Heavy Showers', 85:'Snow Showers', 86:'Snow Showers', 95:'T-Storms', 96:'T-Storms', 99:'Severe Storms',
};
function wxEmoji(code, night) {
  if (code === 0) return night ? '🌙' : '☀️';
  if (code === 1) return night ? '🌙' : '🌤️';
  if (code === 2) return night ? '☁️' : '⛅';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 67) return '🌧️';
  if (code >= 71 && code <= 77) return '❄️';
  if (code >= 80 && code <= 82) return '🌦️';
  if (code >= 85 && code <= 86) return '🌨️';
  if (code >= 95) return '⛈️';
  return '☁️';
}

// ══════════════════════════════════════════════════════════════════
// Data bundle (calendar, photos, Ambient keys)
// ══════════════════════════════════════════════════════════════════
const KEY_STORE = 'dash.passphrase';

function takeHashSecrets() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (location.hash === '#reset') localStorage.removeItem(KEY_STORE);
  if (h.get('k')) localStorage.setItem(KEY_STORE, h.get('k'));
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

const b64bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let keyCache = { salt: null, key: null };
// Mirrors encrypt() in scripts/refresh_data.py
async function decryptBundle(blob, pass) {
  if (!crypto.subtle) throw new Error('INSECURE_CONTEXT');
  let key = keyCache.salt === blob.salt ? keyCache.key : null;
  if (!key) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: b64bytes(blob.salt), iterations: blob.iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    keyCache = { salt: blob.salt, key };
  }
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64bytes(blob.iv) }, key, b64bytes(blob.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

// Returns 'ok' | 'setup' | 'missing'
async function loadBundle() {
  if (DEMO) { S.bundle = demoBundle(); return 'ok'; }
  // on plain http (testing on the LAN) prefer the unencrypted local file
  const urls = location.protocol === 'http:' ? ['data/bundle.local.json', 'data/bundle.json'] : ['data/bundle.json'];
  for (const u of urls) {
    let blob;
    try {
      const r = await fetch(`${u}?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) continue;
      blob = await r.json();
    } catch { continue; }
    if (!blob.ct) { S.bundle = blob; S.bundleErr = null; return 'ok'; }
    const pass = localStorage.getItem(KEY_STORE);
    if (!pass) return 'setup';
    try {
      S.bundle = await decryptBundle(blob, pass); S.bundleErr = null; return 'ok';
    } catch (e) {
      if (e.message === 'INSECURE_CONTEXT') { S.bundleErr = 'ENCRYPTED DATA NEEDS HTTPS'; return 'missing'; }
      localStorage.removeItem(KEY_STORE);
      S.wrongCode = true;
      return 'setup';
    }
  }
  S.bundleErr = 'CALENDAR/PHOTO DATA NOT FOUND';
  return 'missing';
}

async function refreshBundle() {
  const before = JSON.stringify(S.bundle?.photos || []);
  const res = await loadBundle();
  if (res !== 'ok') return;
  if (JSON.stringify(S.bundle.photos || []) !== before) setPhotos(S.bundle.photos || []);
  safe(renderMonth); safe(renderUpcoming); buildTicker(); updateDots();
}

function showSetup(wrong) {
  $('loadingScreen').classList.add('hidden');
  $('setupScreen').hidden = false;
  if (wrong) $('setupMsg').textContent = 'That code did not work. Try again.';
  $('setupInput').focus();
  $('setupForm').onsubmit = e => {
    e.preventDefault();
    const v = $('setupInput').value.trim();
    if (!v) return;
    localStorage.setItem(KEY_STORE, v);
    location.reload();
  };
}

// ══════════════════════════════════════════════════════════════════
// Ambient Weather station
// ══════════════════════════════════════════════════════════════════
const AMB = 'https://api.ambientweather.net/v1/devices';
let ambChain = Promise.resolve();
// Ambient allows 1 request/second per key: serialise calls with a gap
function ambFetch(path, extra = '') {
  const k = S.bundle?.ambient;
  if (!k) return Promise.reject(new Error('no keys'));
  const run = ambChain.then(async () => {
    const r = await fetch(`${AMB}${path}?applicationKey=${encodeURIComponent(k.appKey)}&apiKey=${encodeURIComponent(k.apiKey)}${extra}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
  ambChain = run.catch(() => {}).then(() => sleep(1100));
  return run;
}

async function fetchStation() {
  if (DEMO) { demoStation(); return renderWeather(); }
  if (!S.bundle?.ambient) return;
  try {
    const devs = await ambFetch('');
    const mac = (S.bundle.ambient.mac || '').toLowerCase();
    const dev = devs.find(d => d.macAddress?.toLowerCase() === mac) || devs[0];
    if (!dev) throw new Error('no devices on account');
    S.station = dev.lastData; S.stationMac = dev.macAddress; S.stationInfo = dev.info || {};
    S.stationErr = null;
    const c = dev.info?.coords;
    if (c?.coords?.lat != null) {
      const moved = Math.abs(c.coords.lat - S.lat) + Math.abs(c.coords.lon - S.lon) > 0.05;
      S.lat = c.coords.lat; S.lon = c.coords.lon;
      if (moved && S.wx) { fetchForecast(); fetchAlerts(); fetchNWS(); fetchRadar(); }
    }
    if (c?.location) S.locName = c.location;
  } catch (e) {
    S.stationErr = e.message;
    console.error('Station fetch failed:', e);
  }
  renderWeather();
}

async function fetchHistory() {
  if (DEMO) return safe(drawTrends);
  if (!S.stationMac) return;
  try {
    const recs = await ambFetch(`/${encodeURIComponent(S.stationMac)}`, '&limit=288');
    S.history = recs.filter(r => r.dateutc).sort((a, b) => a.dateutc - b.dateutc);
  } catch (e) { console.error('History fetch failed:', e); }
  renderWeather(); safe(drawTrends);
}

const stationAgeMin = () => S.station?.dateutc ? (Date.now() - S.station.dateutc) / 60000 : Infinity;
const stationFresh = () => stationAgeMin() <= CFG.stationStaleMins;

function dewPointF(tf, rh) {
  if (tf == null || !rh) return null;
  const tc = (tf - 32) * 5 / 9, a = 17.625, b = 243.04;
  const g = Math.log(rh / 100) + a * tc / (b + tc);
  return (b * g / (a - g)) * 9 / 5 + 32;
}

function pressureTrend() {
  const now = S.station?.baromrelin;
  if (now == null || S.history.length < 6) return null;
  const target = Date.now() - 3 * 3600e3;
  const old = S.history.reduce((best, r) =>
    r.baromrelin != null && Math.abs(r.dateutc - target) < Math.abs((best?.dateutc ?? 0) - target) ? r : best, null);
  if (!old || Math.abs(old.dateutc - target) > 3600e3) return null;
  const diff = now - old.baromrelin;
  if (diff > 0.06) return { arrow: '⇈', word: 'RISING FAST', diff };
  if (diff > 0.02) return { arrow: '↑', word: 'RISING', diff };
  if (diff < -0.06) return { arrow: '⇊', word: 'FALLING FAST', diff };
  if (diff < -0.02) return { arrow: '↓', word: 'FALLING', diff };
  return { arrow: '→', word: 'STEADY', diff };
}

function observedHiLo() {
  const midnight = startOfDay(new Date()).getTime();
  const temps = S.history.filter(r => r.dateutc >= midnight && r.tempf != null).map(r => r.tempf);
  if (stationFresh() && S.station?.tempf != null) temps.push(S.station.tempf);
  return temps.length ? { hi: Math.max(...temps), lo: Math.min(...temps) } : null;
}

// Station + Open-Meteo merged into one "current conditions" view
function current() {
  const om = S.wx?.current;
  const st = stationFresh() ? S.station : null;
  let code = om?.weather_code ?? null;
  // The sky condition comes from the model; the rain gauge can overrule it.
  const rate = st?.hourlyrainin;
  if (rate > 0 && (code == null || code < 51)) code = rate >= 0.3 ? 65 : rate >= 0.1 ? 63 : 61;
  return {
    fromStation: !!st,
    temp: st?.tempf ?? om?.temperature_2m,
    feels: st?.feelsLike ?? om?.apparent_temperature,
    hum: st?.humidity ?? om?.relative_humidity_2m,
    dew: st ? (st.dewPoint ?? dewPointF(st.tempf, st.humidity)) : om?.dew_point_2m,
    dir: st?.winddir ?? om?.wind_direction_10m,
    wind: st?.windspeedmph ?? om?.wind_speed_10m,
    gust: st?.windgustmph ?? om?.wind_gusts_10m,
    baro: st?.baromrelin ?? (om?.pressure_msl != null ? om.pressure_msl * 0.02953 : null),
    uv: st?.uv ?? om?.uv_index,
    rainToday: st?.dailyrainin,
    code, night: om ? !om.is_day : false,
  };
}

// ══════════════════════════════════════════════════════════════════
// Forecast (Open-Meteo), NWS text + alerts
// ══════════════════════════════════════════════════════════════════
async function fetchForecast() {
  const q = [
    `latitude=${S.lat}`, `longitude=${S.lon}`,
    'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,uv_index,is_day,dew_point_2m',
    'daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,daylight_duration,wind_speed_10m_max,wind_direction_10m_dominant',
    'temperature_unit=fahrenheit', 'wind_speed_unit=mph', 'precipitation_unit=inch', 'timezone=auto', 'forecast_days=8',
  ].join('&');
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    S.wx = await r.json();
  } catch (e) { console.error('Forecast fetch failed:', e); }
  renderWeather();
}

function trimSentences(text, maxLen) {
  let out = '';
  for (const p of text.split('. ')) {
    if (out && out.length + p.length > maxLen) break;
    out += p.endsWith('.') ? p + ' ' : p + '. ';
  }
  return out.trim() || text.slice(0, maxLen);
}

async function fetchNWS() {
  try {
    const pr = await fetch(`https://api.weather.gov/points/${S.lat.toFixed(4)},${S.lon.toFixed(4)}`);
    if (!pr.ok) throw new Error(pr.status);
    const fr = await fetch((await pr.json()).properties.forecast);
    if (!fr.ok) throw new Error(fr.status);
    const periods = ((await fr.json()).properties.periods || []).slice(0, 3);
    if (!periods.length) throw new Error('no periods');
    S.nwsText = periods.map(p => `${p.name.toUpperCase()}...${trimSentences(p.detailedForecast, 200).toUpperCase()}`).join('\n\n');
  } catch (e) { S.nwsText = null; }
  safe(renderLocalForecast);
}

async function fetchAlerts() {
  try {
    const r = await fetch(`https://api.weather.gov/alerts/active?point=${S.lat.toFixed(4)},${S.lon.toFixed(4)}&status=actual`);
    const data = await r.json();
    S.alerts = (data.features || []).map(f => {
      const p = f.properties, ev = (p.event || '').toUpperCase();
      return {
        title: ev, headline: (p.headline || '').toUpperCase(),
        desc: (p.description || '').toUpperCase().slice(0, 600),
        sev: ev.includes('WARNING') ? 'warning' : ev.includes('WATCH') ? 'watch' : 'advisory',
      };
    });
  } catch (e) { console.error('Alerts fetch failed:', e); }
  safe(renderAlerts); buildTicker(); updateDots();
}

// ══════════════════════════════════════════════════════════════════
// Weather rendering
// ══════════════════════════════════════════════════════════════════
function renderWeather() {
  safe(renderHeaderTemp); safe(renderCurrent); safe(renderStation);
  safe(renderExtended); safe(renderLocalForecast); safe(renderAlmanac); safe(renderUpcoming);
  buildTicker(); updateDots();
}

function renderHeaderTemp() {
  const c = current();
  if (c.temp == null) return;
  $('headerTemp').innerHTML = `<div class="ht-val">${num(c.temp)}°F</div><div class="ht-feels">FEELS LIKE ${num(c.feels)}°</div>`;
  $('locationName').textContent = (S.locName || '').toUpperCase();
}

function renderCurrent() {
  const c = current();
  if (c.temp == null) return;
  $('curIcon').innerHTML = `<span class="wx-emoji">${wxEmoji(c.code, c.night)}</span>`;
  $('curTemp').textContent = `${num(c.temp)}°`;
  $('curDesc').textContent = WMO_LONG[c.code] || '';
  $('curFeels').textContent = `FEELS LIKE ${num(c.feels)}°F`;
  const tr = c.fromStation ? pressureTrend() : null;
  const hl = observedHiLo();
  const fc = S.wx?.daily;
  const uv = Math.round(c.uv ?? 0);
  const rows = [
    ['HUMIDITY', `${num(c.hum)}%`],
    ['DEW POINT', `${num(c.dew)}°F`],
    ['WIND', c.wind < 1 ? 'CALM' : `${compass(c.dir)} ${num(c.wind)} MPH`],
    ['GUSTS', `${num(c.gust)} MPH`],
    ['PRESSURE', `${num(c.baro, 2)} IN ${tr ? tr.arrow : ''}`],
    c.rainToday != null ? ['RAIN TODAY', `${num(c.rainToday, 2)} IN`] : ['UV INDEX', `${uv}`],
    c.rainToday != null ? ['UV INDEX', `<span class="${uv >= 8 ? 'warn' : uv >= 6 ? 'caution' : ''}">${uv}</span>`] : null,
    hl ? ['TODAY HI/LO', `<span class="hi">${num(hl.hi)}°</span> / <span class="lo">${num(hl.lo)}°</span>`]
       : fc ? ['FCST HI/LO', `<span class="hi">${num(fc.temperature_2m_max[0])}°</span> / <span class="lo">${num(fc.temperature_2m_min[0])}°</span>`] : null,
  ].filter(Boolean);
  $('curGrid').innerHTML = rows.map(([k, v]) => `<span class="lbl">${k}</span><span class="val">${v}</span>`).join('');
  const name = (S.stationInfo.name || 'BACKYARD').toUpperCase();
  $('curFoot').textContent = c.fromStation
    ? `◉ ${name} STATION · UPDATED ${clock12(new Date(S.station.dateutc))}`
    : S.station ? `⚠ ${name} STATION OFFLINE SINCE ${clock12(new Date(S.station.dateutc))} · SHOWING FORECAST MODEL`
      : '◌ FORECAST MODEL DATA';
}

function renderStation() {
  const st = S.station;
  if (!st) return;
  const row = (k, v) => `<span class="lbl">${k}</span><span class="val">${v}</span>`;
  const lastRain = st.lastRain ? new Date(st.lastRain) : null;
  const lastRainTxt = !lastRain ? '--'
    : Date.now() - lastRain < 86400e3 ? clock12(lastRain)
    : `${MONTHS[lastRain.getMonth()]} ${lastRain.getDate()}`;
  const boxes = [];
  boxes.push(`<div class="sbox"><h3>RAINFALL</h3>
    <div class="big">${num(st.dailyrainin, 2)}<small> IN TODAY</small></div>
    <div class="rows">
      ${row('RATE', `${num(st.hourlyrainin, 2)} IN/HR`)}
      ${st.eventrainin != null ? row('THIS STORM', `${num(st.eventrainin, 2)} IN`) : ''}
      ${row('THIS WEEK', `${num(st.weeklyrainin, 2)} IN`)}
      ${row('THIS MONTH', `${num(st.monthlyrainin, 2)} IN`)}
      ${row('THIS YEAR', `${num(st.yearlyrainin, 2)} IN`)}
      ${row('LAST RAIN', lastRainTxt)}
    </div></div>`);
  boxes.push(`<div class="sbox"><h3>WIND</h3>
    <div class="big">${st.windspeedmph < 1 ? 'CALM' : `${compass(st.winddir)} ${num(st.windspeedmph)}`}<small>${st.windspeedmph < 1 ? '' : ' MPH'}</small></div>
    <div class="rows">
      ${row('GUSTING', `${num(st.windgustmph)} MPH`)}
      ${st.windspdmph_avg10m != null ? row('10-MIN AVG', `${num(st.windspdmph_avg10m)} MPH`) : ''}
      ${row('PEAK TODAY', `${num(st.maxdailygust)} MPH`)}
      ${row('DIRECTION', `${num(st.winddir)}°`)}
    </div></div>`);
  const uv = Math.round(st.uv ?? 0);
  boxes.push(`<div class="sbox"><h3>INSIDE &amp; SKY</h3>
    <div class="big">${num(st.tempinf)}°<small> INSIDE</small></div>
    <div class="rows">
      ${row('INDOOR HUMIDITY', `${num(st.humidityin)}%`)}
      ${row('UV INDEX', `<span class="${uv >= 8 ? 'warn' : uv >= 6 ? 'caution' : ''}">${uv}</span>`)}
      ${row('SOLAR', `${num(st.solarradiation)} W/M²`)}
      ${st.lightning_day != null ? row('LIGHTNING TODAY', `${num(st.lightning_day)}`) : ''}
      ${st.lightning_day > 0 && st.lightning_distance != null ? row('LAST STRIKE', `${num(st.lightning_distance, 1)} MI`) : ''}
    </div></div>`);
  $('stationBoxes').innerHTML = boxes.join('');
}

function renderExtended() {
  const d = S.wx?.daily;
  if (!d) return;
  let html = '';
  for (let i = 1; i <= 5 && i < d.time.length; i++) {
    const day = new Date(d.time[i] + 'T12:00:00');
    const pop = d.precipitation_probability_max?.[i];
    html += `<div class="fcard">
      <div class="fcard-day">${DAYS[day.getDay()]}</div>
      <div class="fcard-icon wx-emoji">${wxEmoji(d.weather_code[i], false)}</div>
      <div class="fcard-cond">${WMO_CARD[d.weather_code[i]] || ''}</div>
      <div class="fcard-pop">${pop != null ? `💧 ${pop}%` : '&nbsp;'}</div>
      <div class="fcard-temps"><div>HI<b class="hi">${num(d.temperature_2m_max[i])}°</b></div><div>LO<b class="lo">${num(d.temperature_2m_min[i])}°</b></div></div>
    </div>`;
  }
  $('extendedForecast').innerHTML = html;
}

function renderLocalForecast() {
  if (S.nwsText) { $('forecastText').textContent = S.nwsText; return; }
  const d = S.wx?.daily;
  if (!d) return;
  $('forecastText').textContent =
    `TODAY...${WMO_LONG[d.weather_code[0]] || ''}. HIGH NEAR ${num(d.temperature_2m_max[0])}. ` +
    `WINDS ${compass(d.wind_direction_10m_dominant[0])} UP TO ${num(d.wind_speed_10m_max[0])} MPH.\n\n` +
    `TONIGHT...LOW AROUND ${num(d.temperature_2m_min[1])}.\n\n` +
    `TOMORROW...${WMO_LONG[d.weather_code[1]] || ''}. HIGH NEAR ${num(d.temperature_2m_max[1])}. ` +
    `CHANCE OF PRECIPITATION ${num(d.precipitation_probability_max?.[1])} PERCENT.`;
}

function renderAlerts() {
  if (!S.alerts.length) { $('alertWrap').innerHTML = ''; return; }
  $('alertWrap').innerHTML = S.alerts.slice(0, 3).map(a =>
    `<div class="alert-title ${a.sev}">⚠ ${esc(a.title)}</div>`).join('') +
    `<div class="alert-desc">${esc(S.alerts[0].desc)}</div>`;
}

// ── Almanac ──
const SYNODIC = 29.530588853, NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);
const moonAge = d => (((d - NEW_MOON_MS) / 86400e3 / SYNODIC) % 1 + 1) % 1;
function moonNow() {
  const a = moonAge(new Date());
  const names = [['NEW MOON','🌑'],['WAXING CRESCENT','🌒'],['FIRST QUARTER','🌓'],['WAXING GIBBOUS','🌔'],
                 ['FULL MOON','🌕'],['WANING GIBBOUS','🌖'],['LAST QUARTER','🌗'],['WANING CRESCENT','🌘']];
  const [phase, emoji] = names[Math.floor(((a + 1 / 16) % 1) * 8)];
  return { phase, emoji, illum: Math.round((1 - Math.cos(a * 2 * Math.PI)) / 2 * 100) };
}
function nextMoonPhases() {
  const phases = [{ n: 'NEW', e: '🌑', t: 0 }, { n: 'FIRST', e: '🌓', t: .25 }, { n: 'FULL', e: '🌕', t: .5 }, { n: 'LAST', e: '🌗', t: .75 }];
  const start = Date.now();
  for (const p of phases) {
    // walk forward in 1-hour steps to the moment the age crosses the target
    for (let h = 0; h < 24 * 31; h++) {
      const a0 = moonAge(start + h * 3600e3), a1 = moonAge(start + (h + 1) * 3600e3);
      const crossed = p.t === 0 ? a1 < a0 : a0 < p.t && a1 >= p.t;
      if (crossed) { p.date = new Date(start + (h + 1) * 3600e3); break; }
    }
  }
  return phases.filter(p => p.date).sort((a, b) => a.date - b.date);
}
function renderAlmanac() {
  const d = S.wx?.daily;
  if (!d) return;
  const sun = iso => clock12(new Date(iso));
  const len = s => s ? `${Math.floor(s / 3600)}H ${pad2(Math.round(s % 3600 / 60))}M` : '--';
  $('almanacSun').innerHTML = `<span></span><span class="h">TODAY</span><span class="h">TOMORROW</span>
    <span class="lbl">SUNRISE</span><span class="c">${sun(d.sunrise[0])}</span><span class="c">${sun(d.sunrise[1])}</span>
    <span class="lbl">SUNSET</span><span class="c">${sun(d.sunset[0])}</span><span class="c">${sun(d.sunset[1])}</span>
    <span class="lbl">DAYLIGHT</span><span class="c">${len(d.daylight_duration?.[0])}</span><span class="c">${len(d.daylight_duration?.[1])}</span>`;
  $('moonRow').innerHTML = nextMoonPhases().map(p =>
    `<div class="moon"><div class="ph">${p.n}</div><div class="em">${p.e}</div><div class="dt">${MONTHS[p.date.getMonth()]} ${p.date.getDate()}</div></div>`).join('');
}

// ══════════════════════════════════════════════════════════════════
// 24-hour trend charts (canvas)
// ══════════════════════════════════════════════════════════════════
function niceStep(range, ticks) {
  const raw = range / ticks, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
}
function drawChart(canvas, series, { dp = 0, unit = '' } = {}) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1, R = rem();
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const L = R * 5.4, Rt = R * 6.5, T = R * 0.8, B = R * 2.1;
  const t1 = Date.now(), t0 = t1 - 24 * 3600e3;
  const vals = series.flatMap(s => s.pts.map(p => p.v));
  if (vals.length < 2) return;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const step = niceStep(Math.max(hi - lo, dp ? 0.04 : 4), 4);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  if (hi === lo) hi = lo + step;
  const X = t => L + (t - t0) / (t1 - t0) * (w - L - Rt);
  const Y = v => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  const font = s => `${s * R}px 'Share Tech Mono', monospace`;

  ctx.font = font(1.15); ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(160,150,220,0.18)'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(232,232,232,0.6)';
  for (let v = lo; v <= hi + step / 2; v += step) {
    ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(w - Rt, Y(v)); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillText(v.toFixed(dp) + unit, L - R * 0.5, Y(v));
  }
  // vertical lines every 3 hours on the local clock
  const first = new Date(t0); first.setMinutes(0, 0, 0);
  first.setHours(first.getHours() + (3 - first.getHours() % 3) % 3);
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let t = first.getTime(); t <= t1; t += 3 * 3600e3) {
    const d = new Date(t), x = X(t);
    ctx.strokeStyle = d.getHours() === 0 ? 'rgba(255,221,68,0.45)' : 'rgba(160,150,220,0.18)';
    ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, h - B); ctx.stroke();
    ctx.fillStyle = d.getHours() === 0 ? '#ffdd44' : 'rgba(232,232,232,0.6)';
    if (x > L + R * 1.5) ctx.fillText(d.getHours() === 0 ? DAYS[d.getDay()] : shortTime(d), x, h - B + R * 0.45);
  }
  for (const s of series) {
    const pts = s.pts.filter(p => p.t >= t0);
    if (pts.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = s.color; ctx.lineWidth = s.width || R * 0.22; ctx.lineJoin = 'round';
    ctx.shadowColor = s.color; ctx.shadowBlur = R * 0.6;
    if (s.dash) ctx.setLineDash([R * 0.5, R * 0.35]);
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(X(p.t), Y(p.v)) : ctx.moveTo(X(p.t), Y(p.v)));
    ctx.stroke();
    const last = pts[pts.length - 1];
    ctx.setLineDash([]); ctx.shadowBlur = 0;
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(X(last.t), Y(last.v), R * 0.35, 0, Math.PI * 2); ctx.fill();
    if (s.label !== false) {
      ctx.font = font(1.6); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(last.v.toFixed(dp) + unit, X(last.t) + R * 0.7, Y(last.v));
    }
    ctx.restore();
  }
}
function drawTrends() {
  const h = S.history;
  if (h.length < 6) return;
  const pts = key => h.filter(r => r[key] != null).map(r => ({ t: r.dateutc, v: r[key] }));
  const dew = h.filter(r => r.tempf != null && r.humidity != null)
    .map(r => ({ t: r.dateutc, v: r.dewPoint ?? dewPointF(r.tempf, r.humidity) }));
  drawChart($('chartTemp'), [
    { pts: dew, color: '#66ddff', dash: true },
    { pts: pts('tempf'), color: '#f0b87a' },
  ], { unit: '°' });
  drawChart($('chartBaro'), [{ pts: pts('baromrelin'), color: '#ffdd44' }], { dp: 2 });
  const tr = pressureTrend();
  $('baroTrendLbl').textContent = tr ? `${tr.arrow} ${tr.word} (${tr.diff >= 0 ? '+' : ''}${tr.diff.toFixed(2)} IN / 3 HR)` : '';
}

// ══════════════════════════════════════════════════════════════════
// Calendar
// ══════════════════════════════════════════════════════════════════
function calColor(ev) { return S.bundle?.calendars?.[ev.c]?.color || '#ffdd44'; }
function eventsOn(day) {
  const evs = S.bundle?.events;
  if (!evs) return [];
  const key = dayKey(day), d0 = startOfDay(day).getTime(), d1 = d0 + 86400e3;
  return evs.filter(ev => {
    if (ev.d) return key >= ev.s && key < ev.e;    // all-day: [s, e) date strings
    const s = Date.parse(ev.s), e = Math.max(Date.parse(ev.e), s + 1);
    return s < d1 && e > d0;
  }).sort((a, b) => (b.d - a.d) || (Date.parse(a.s) - Date.parse(b.s)));
}
function evLabel(ev, day, compact) {
  if (ev.d) return '';
  const s = new Date(ev.s);
  if (s < startOfDay(day)) return compact ? '' : 'CONT. ';  // multi-day timed event
  return compact ? shortTime(s) : clock12(s);
}

function renderMonth() {
  if (!S.bundle?.events) return;
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1), lead = first.getDay();
  const weeks = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7);
  const todayK = dayKey(now);
  $('monthTitle').textContent = `${MONTHS_FULL[m]} ${y}`;
  const cals = S.bundle.calendars || [];
  $('calLegend').innerHTML = cals.length > 1
    ? cals.map(c => `<span style="--c:${esc(c.color)}">${esc(c.name)}</span>`).join('') : '';
  const grid = $('monthGrid');
  grid.style.gridTemplateRows = `auto repeat(${weeks}, minmax(0, 1fr))`;
  let html = DAYS.map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < weeks * 7; i++) {
    const day = addDays(first, i - lead), k = dayKey(day);
    const cls = ['mcell', day.getMonth() !== m && 'other', k === todayK && 'today', k < todayK && 'past',
                 (day.getDay() === 0 || day.getDay() === 6) && 'weekend'].filter(Boolean).join(' ');
    const evs = eventsOn(day).map(ev => {
      const c = esc(calColor(ev)), t = evLabel(ev, day, true);
      return ev.d
        ? `<div class="mev allday" style="--c:${c};--cbg:${hexRgba(calColor(ev), 0.3)}">${esc(ev.t)}</div>`
        : `<div class="mev timed" style="--c:${c}">${t ? `<span class="tm">${t}</span> ` : ''}${esc(ev.t)}</div>`;
    }).join('');
    html += `<div class="${cls}"><div class="mnum">${day.getDate()}</div><div class="mevs">${evs}</div></div>`;
  }
  grid.innerHTML = html;
  fitMonthCells();
}
// Trim each day's list to what fits, ending with "+N MORE"
function fitMonthCells() {
  for (const list of document.querySelectorAll('#monthGrid .mevs')) {
    if (list.scrollHeight <= list.clientHeight + 1) continue;
    const items = [...list.children];
    let hidden = 0;
    const more = document.createElement('div');
    more.className = 'mev more';
    list.appendChild(more);
    while (items.length && list.scrollHeight > list.clientHeight + 1) {
      items.pop().remove(); hidden++;
      more.textContent = `+${hidden} MORE`;
    }
  }
}

function renderUpcoming() {
  if (!S.bundle?.events) return;
  const today = startOfDay(new Date()), d = S.wx?.daily;
  let html = '';
  for (let i = 0; i < 7; i++) {
    const day = addDays(today, i), evs = eventsOn(day);
    const label = i === 0 ? 'TODAY' : i === 1 ? 'TOMORROW' : `${DAYS[day.getDay()]} ${day.getMonth() + 1}/${day.getDate()}`;
    const wi = d ? d.time.indexOf(dayKey(day)) : -1;
    const wx = wi >= 0 ? `<span class="wx-emoji">${wxEmoji(d.weather_code[wi], false)}</span> <span class="hi">${num(d.temperature_2m_max[wi])}°</span>` : '';
    const items = evs.map(ev => {
      const t = evLabel(ev, day, false);
      return `<span class="dotc" style="--c:${esc(calColor(ev))}">●</span> ${t ? `<span class="tm">${t}</span> ` : ''}${esc(ev.t)}`;
    }).join('<span class="sep">◆</span>');
    html += `<div class="up-row${i === 0 ? ' today' : ''}"><span class="up-day">${label}</span><span class="up-wx">${wx}</span>` +
      `<span class="up-evs">${items || '<span class="up-none">—</span>'}</span></div>`;
  }
  $('upcomingWrap').innerHTML = html;
}

function nextEvent() {
  const now = Date.now();
  for (let i = 0; i < 2; i++) {
    const day = addDays(startOfDay(new Date()), i);
    const ev = eventsOn(day).find(e => !e.d && Date.parse(e.s) > now);
    if (ev) return { ev, when: `${i ? 'TOMORROW ' : ''}${clock12(new Date(ev.s))}` };
  }
  return null;
}

// ══════════════════════════════════════════════════════════════════
// Photos
// ══════════════════════════════════════════════════════════════════
let photoIdx = 0, photoTimer = null, photoFront = false, photoErrs = 0;
function setPhotos(list) {
  S.photos = list.map(p => p.u);
  for (let i = S.photos.length - 1; i > 0; i--) {   // shuffle
    const j = Math.floor(Math.random() * (i + 1));
    [S.photos[i], S.photos[j]] = [S.photos[j], S.photos[i]];
  }
  photoIdx = 0;
}
const photoUrl = u => u.startsWith('https://lh3.') ? `${u}=w1920-h1080` : u;
function showNextPhoto() {
  if (!S.photos.length) return;
  const url = photoUrl(S.photos[photoIdx % S.photos.length]);
  const n = photoIdx % S.photos.length + 1;
  photoIdx++;
  photoFront = !photoFront;
  const layer = $(photoFront ? 'photoA' : 'photoB'), other = $(photoFront ? 'photoB' : 'photoA');
  const img = layer.querySelector('img');
  img.onload = () => {
    photoErrs = 0;
    layer.querySelector('.photo-bg').style.backgroundImage = `url("${url}")`;
    layer.classList.add('show'); other.classList.remove('show');
    $('photoCount').textContent = `${n} / ${S.photos.length}`;
    new Image().src = photoUrl(S.photos[photoIdx % S.photos.length]);  // preload the next one
  };
  img.onerror = () => { if (++photoErrs < Math.min(S.photos.length, 10)) showNextPhoto(); };
  img.src = url;
}
function startPhotos() { stopPhotos(); showNextPhoto(); photoTimer = setInterval(showNextPhoto, CFG.photoSecs * 1000); }
function stopPhotos() { clearInterval(photoTimer); photoTimer = null; }

// ══════════════════════════════════════════════════════════════════
// Radar: NOAA NEXRAD mosaic tiles (Iowa Environmental Mesonet) over
// Esri terrain with bold state lines, the classic cable-weather look.
// Frames are pre-composited canvases; one visible canvas flips through them.
// ══════════════════════════════════════════════════════════════════
const RADAR_ZOOM = 8, RADAR_W = 1824, RADAR_H = 860;
const RADAR_OFFSETS = [50, 40, 30, 20, 10, 0];  // minutes ago
let radarFrames = [], radarAnim = null, radarIdx = 0, statesGeo = null;

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
async function loadStates() {
  if (statesGeo) return;
  try {
    if (!window.topojson) await loadScript('https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js');
    const topo = await (await fetch('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json')).json();
    statesGeo = topojson.feature(topo, topo.objects.states);
  } catch (e) { console.error('State borders failed:', e); }
}
function loadImg(url) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
}
function mercPx(lat, lon, z) {
  const s = 256 * 2 ** z, r = lat * Math.PI / 180;
  return { x: (lon + 180) / 360 * s, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s };
}
async function drawTiles(ctx, urlFn, z, alpha = 1) {
  const c = mercPx(S.lat, S.lon, z);
  const x0 = c.x - RADAR_W / 2, y0 = c.y - RADAR_H / 2;
  const jobs = [];
  for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + RADAR_H) / 256); ty++)
    for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + RADAR_W) / 256); tx++)
      jobs.push(loadImg(urlFn(z, tx, ty)).then(img => {
        ctx.globalAlpha = alpha; ctx.drawImage(img, tx * 256 - x0, ty * 256 - y0); ctx.globalAlpha = 1;
      }).catch(() => {}));
  await Promise.all(jobs);
}
function drawStates(ctx, z) {
  if (!statesGeo) return;
  const c = mercPx(S.lat, S.lon, z), x0 = c.x - RADAR_W / 2, y0 = c.y - RADAR_H / 2;
  ctx.save(); ctx.beginPath();
  for (const f of statesGeo.features) {
    const g = f.geometry; if (!g) continue;
    for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
      for (const ring of poly) ring.forEach(([lon, lat], i) => {
        const p = mercPx(lat, lon, z);
        i ? ctx.lineTo(p.x - x0, p.y - y0) : ctx.moveTo(p.x - x0, p.y - y0);
      });
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,250,0.3)'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(15,18,30,0.85)'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.restore();
}
function drawPin(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#ffdd44'; ctx.beginPath(); ctx.arc(RADAR_W / 2, RADAR_H / 2, 8, 0, Math.PI * 2); ctx.fill();
  ctx.font = "bold 30px 'Share Tech Mono', monospace";
  ctx.fillText((S.locName || 'HOME').toUpperCase().split(',')[0], RADAR_W / 2 + 16, RADAR_H / 2 + 10);
  ctx.restore();
}
async function fetchRadar() {
  try {
    await loadStates();
    let valid = Date.now();
    try {
      const meta = await (await fetch('https://mesonet.agron.iastate.edu/data/gis/images/4326/USCOMP/n0q_0.json', { cache: 'no-store' })).json();
      valid = Date.parse(meta.meta.valid);
    } catch {}
    const base = document.createElement('canvas');
    base.width = RADAR_W; base.height = RADAR_H;
    const bctx = base.getContext('2d');
    bctx.fillStyle = '#1b2a4a'; bctx.fillRect(0, 0, RADAR_W, RADAR_H);
    const terrain = RADAR_ZOOM <= 8 ? 'World_Physical_Map' : 'World_Shaded_Relief';
    await drawTiles(bctx, (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/${terrain}/MapServer/tile/${z}/${y}/${x}`, RADAR_ZOOM);
    // mute the terrain so the echoes pop
    bctx.fillStyle = 'rgba(20,12,50,0.28)'; bctx.fillRect(0, 0, RADAR_W, RADAR_H);
    const frames = [];
    for (const off of RADAR_OFFSETS) {
      const cv = document.createElement('canvas');
      cv.width = RADAR_W; cv.height = RADAR_H;
      const ctx = cv.getContext('2d');
      ctx.drawImage(base, 0, 0);
      const layer = off ? `nexrad-n0q-900913-m${pad2(off)}m` : 'nexrad-n0q-900913';
      // cache-bust per 5-minute slot so tiles refresh as the mosaic updates
      const bust = Math.floor(valid / 300e3);
      await drawTiles(ctx, (z, x, y) => `https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/${layer}/${z}/${x}/${y}.png?v=${bust}`, RADAR_ZOOM, 0.85);
      drawStates(ctx, RADAR_ZOOM);
      drawPin(ctx);
      ctx.font = '13px Arial'; ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.fillText('RADAR: NOAA NEXRAD VIA IOWA STATE MESONET · TERRAIN © ESRI', 14, 22);
      frames.push({ cv, time: valid - off * 60e3 });
    }
    radarFrames = frames;
    if (!$('radarImg').querySelector('canvas')) {
      const c = document.createElement('canvas');
      c.width = RADAR_W; c.height = RADAR_H;
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
      $('radarImg').appendChild(c);
    }
    showRadarFrame(frames.length - 1);
    updateDots();
  } catch (e) { console.error('Radar failed:', e); }
}
function showRadarFrame(i) {
  const f = radarFrames[i]; if (!f) return;
  $('radarImg').querySelector('canvas').getContext('2d').drawImage(f.cv, 0, 0);
  const last = i === radarFrames.length - 1;
  $('radarTime').textContent = `RADAR ${clock12(new Date(f.time))}`;
  $('radarTime').style.color = last ? '#fff' : 'rgba(232,232,232,.55)';
}
function startRadar() {
  stopRadar(); radarIdx = 0; showRadarFrame(0);
  // loop, lingering on the newest frame
  radarAnim = setInterval(() => {
    radarIdx = (radarIdx + 1) % (radarFrames.length + 3);
    showRadarFrame(Math.min(radarIdx, radarFrames.length - 1));
  }, 650);
}
function stopRadar() { clearInterval(radarAnim); radarAnim = null; }

// ══════════════════════════════════════════════════════════════════
// Slide engine
// ══════════════════════════════════════════════════════════════════
const LABELS = {
  current: 'Current Conditions', station: 'Station Report', trends: '24-Hour Trends',
  month: 'Family Calendar', upcoming: 'The Week Ahead', photos: 'Photo Album',
  extended: 'Extended Forecast', local: 'Local Forecast', radar: 'Local Radar',
  almanac: 'Almanac', alerts: 'Weather Alerts',
};
const SEQ = CFG.slides.filter(s => document.querySelector(`[data-slide="${s.id}"]`));
const slideEl = id => document.querySelector(`[data-slide="${id}"]`);
let seqIdx = -1, slideTimer = null, paused = false, resumeTimer = null, activeId = null;

function available(id) {
  switch (id) {
    case 'current': return current().temp != null;
    case 'station': return !!S.station;
    case 'trends': return S.history.length >= 6;
    case 'month': case 'upcoming': return !!S.bundle?.events;
    case 'photos': return S.photos.length > 0;
    case 'extended': case 'almanac': return !!S.wx;
    case 'local': return !!(S.nwsText || S.wx);
    case 'radar': return radarFrames.length > 0;
    case 'alerts': return S.alerts.length > 0;
  }
  return true;
}

function updateDots() {
  const c = $('slideDots');
  if (c.children.length !== SEQ.length) c.innerHTML = SEQ.map(() => '<div class="dot"></div>').join('');
  [...c.children].forEach((d, i) => {
    d.hidden = !available(SEQ[i].id);
    d.classList.toggle('active', i === seqIdx);
  });
}

function showSlide(id) {
  if (activeId !== id) {
    const prev = activeId && slideEl(activeId);
    if (prev) {
      prev.classList.remove('active'); prev.classList.add('exiting');
      setTimeout(() => prev.classList.remove('exiting'), 400);
    }
    const el = slideEl(id);
    el.classList.remove('exiting');
    void el.offsetWidth;  // restart the entry animation
    el.classList.add('active');
    if (activeId === 'photos') stopPhotos();
    if (activeId === 'radar') stopRadar();
  }
  activeId = id;
  $('slideLabel').textContent = LABELS[id] || '';
  if (id === 'photos') startPhotos();
  if (id === 'radar') startRadar();
  if (id === 'trends') safe(drawTrends);
  if (id === 'month') safe(renderMonth);
  if (id === 'upcoming') safe(renderUpcoming);
  updateDots();
}

function go(dir = 1) {
  if (!SEQ.length) return;
  for (let i = 0; i < SEQ.length; i++) {
    seqIdx = (seqIdx + dir + SEQ.length) % SEQ.length;
    if (available(SEQ[seqIdx].id)) break;
  }
  showSlide(SEQ[seqIdx].id);
  schedule();
}
function schedule() {
  clearTimeout(slideTimer);
  if (paused || PIN) return;
  slideTimer = setTimeout(() => go(1), (SEQ[seqIdx]?.secs || 10) * 1000);
}
function setPaused(p) {
  paused = p;
  $('pauseBadge').hidden = !p;
  clearTimeout(resumeTimer);
  if (p) resumeTimer = setTimeout(() => setPaused(false), CFG.pauseMins * 60e3);
  schedule();
}

// ══════════════════════════════════════════════════════════════════
// Ticker
// ══════════════════════════════════════════════════════════════════
let tickerHtml = '';
function buildTicker() {
  const items = [];
  for (const a of S.alerts) items.push([`⚠ ${a.title}: ${a.headline.slice(0, 140)}`, a.sev]);
  // Say plainly when a source is down instead of showing stale numbers
  if (S.station && !stationFresh())
    items.push([`⚠ WEATHER STATION OFFLINE SINCE ${clock12(new Date(S.station.dateutc))}`, 'stale']);
  if (S.stationErr && !S.station) items.push(['⚠ CANNOT REACH WEATHER STATION', 'stale']);
  if (S.bundleErr) items.push([`⚠ ${S.bundleErr}`, 'stale']);
  const calDate = S.bundle?.calendarUpdated;
  if (S.bundle && !DEMO && calDate && (Date.now() - Date.parse(calDate + 'T00:00')) > 2 * 86400e3)
    items.push([`⚠ CALENDAR NOT UPDATED SINCE ${calDate}`, 'stale']);

  const nx = nextEvent();
  if (nx) items.push([`UP NEXT: ${nx.when} · ${nx.ev.t.toUpperCase()}`, 'event']);
  const c = current();
  if (c.temp != null) {
    const tr = c.fromStation ? pressureTrend() : null;
    items.push(
      [`${c.fromStation ? 'BACKYARD' : 'NOW'}: ${num(c.temp)}°F ${WMO_LONG[c.code] || ''}`],
      [`HUMIDITY: ${num(c.hum)}%`], [`DEW POINT: ${num(c.dew)}°F`],
      [`WIND: ${c.wind < 1 ? 'CALM' : `${compass(c.dir)} AT ${num(c.wind)} MPH`} · GUSTS ${num(c.gust)}`],
      [`PRESSURE: ${num(c.baro, 2)} IN${tr ? ' ' + tr.word : ''}`]);
    if (c.rainToday != null) items.push([`RAIN TODAY: ${num(c.rainToday, 2)} IN`]);
  }
  const d = S.wx?.daily;
  if (d) items.push(
    [`TODAY: HIGH ${num(d.temperature_2m_max[0])}° · LOW ${num(d.temperature_2m_min[0])}°`],
    [`TOMORROW: ${(WMO_CARD[d.weather_code[1]] || '').toUpperCase()} · ${num(d.temperature_2m_max[1])}°/${num(d.temperature_2m_min[1])}°`],
    [`SUNRISE ${clock12(new Date(d.sunrise[0]))} · SUNSET ${clock12(new Date(d.sunset[0]))}`]);
  const mn = moonNow();
  items.push([`${mn.emoji} ${mn.phase} · ${mn.illum}% ILLUMINATED`]);

  const one = items.map(([t, cls]) => `<span class="ticker-text ${cls || ''}">${esc(t)}</span><span class="ticker-sep">◆</span>`).join('');
  const html = one + one;  // doubled for a seamless loop
  const bar = $('bottomBar');
  bar.classList.toggle('alert-warning', S.alerts.some(a => a.sev === 'warning'));
  bar.classList.toggle('alert-watch', !S.alerts.some(a => a.sev === 'warning') && S.alerts.some(a => a.sev === 'watch'));
  if (html === tickerHtml) return;  // don't restart the crawl for no reason
  tickerHtml = html;
  const track = $('tickerTrack');
  track.innerHTML = html;
  requestAnimationFrame(() => {
    const pxPerSec = rem() * 7;
    track.style.setProperty('--dur', `${Math.max(20, track.scrollWidth / 2 / pxPerSec)}s`);
  });
}

// ══════════════════════════════════════════════════════════════════
// Clock, night mode, touch, wake lock, music
// ══════════════════════════════════════════════════════════════════
let wakeUntil = 0;
const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
function isNight(d = new Date()) {
  const n = CFG.night;
  if (!n?.enabled) return false;
  const t = d.getHours() * 60 + d.getMinutes(), a = hm(n.start), b = hm(n.end);
  return a > b ? (t >= a || t < b) : (t >= a && t < b);
}
function tick() {
  const now = new Date();
  $('clock').textContent = clock12(now, true);
  $('dateDisplay').textContent = `${DAYS[now.getDay()]} ${MONTHS[now.getMonth()]} ${now.getDate()}`;
  const night = isNight(now) && Date.now() > wakeUntil && !PIN;
  const nEl = $('night');
  if (night !== !nEl.hidden) {
    nEl.hidden = !night;
    if (night) { stopPhotos(); stopRadar(); clearTimeout(slideTimer); }
    else go(0);
  }
  if (night) {
    $('nightTime').textContent = clock12(now);
    $('nightDate').textContent = `${DAYS[now.getDay()]} ${MONTHS[now.getMonth()]} ${now.getDate()}`;
    const c = current();
    $('nightTemp').textContent = c.temp != null ? `${num(c.temp)}°F` : '';
    const nx = nextEvent();
    $('nightNext').textContent = nx ? `${nx.when} · ${nx.ev.t.toUpperCase()}` : '';
  }
  const hr = now.getHours(), bg = $('bgTimeshift');
  bg.className = 'bg-timeshift ' + (hr >= 5 && hr < 8 ? 'dawn' : hr < 17 && hr >= 8 ? 'day' : hr >= 17 && hr < 20 ? 'dusk' : 'night');
}

let toastTimer = null;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 1500);
}

function setupTouch() {
  $('night').addEventListener('pointerup', () => {
    wakeUntil = Date.now() + CFG.night.wakeMins * 60e3; tick();
  });
  $('app').addEventListener('pointerup', e => {
    startMusic();
    const x = e.clientX / window.innerWidth;
    if (x > 2 / 3) { go(1); toast('NEXT ▶'); }
    else if (x < 1 / 3) { go(-1); toast('◀ BACK'); }
    else { setPaused(!paused); toast(paused ? '❚❚ PAUSED' : '▶ RESUMED'); }
  });
}

let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.onrelease = () => (wakeLock = null); } } catch {}
}

let musicOn = false;
function startMusic() {
  if (!CFG.music || musicOn) return;
  const a = $('bgMusic');
  if (!a.src) a.src = 'music.mp3';
  a.volume = 0.35;
  a.play().then(() => (musicOn = true)).catch(() => {});
}

// Hourly reload keeps a long-running kiosk fresh and picks up new
// deploys; only reload when the site is reachable, so a network blip
// never leaves the screen on a browser error page.
async function maybeReload() {
  try {
    const r = await fetch(location.pathname + '?ping=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
    if (r.ok) location.reload();
  } catch {}
}

// ══════════════════════════════════════════════════════════════════
// Demo data (?demo): lets you check the layout before keys exist
// ══════════════════════════════════════════════════════════════════
function demoStation() {
  const now = Date.now(), hrs = n => n * 3600e3;
  const temp = t => 46 + 9 * Math.sin((new Date(t).getHours() - 9) / 24 * 2 * Math.PI);
  S.history = Array.from({ length: 288 }, (_, i) => {
    const t = now - hrs(24) + i * 300e3;
    return { dateutc: t, tempf: temp(t) + Math.sin(i / 7) * 0.6, humidity: 62 + 10 * Math.cos(i / 40), baromrelin: 30.02 + i * 0.0004 + Math.sin(i / 30) * 0.01 };
  });
  S.station = {
    dateutc: now - 60e3, tempf: temp(now), feelsLike: temp(now) - 3, humidity: 61, dewPoint: 34.2,
    windspeedmph: 6.7, windgustmph: 12.1, maxdailygust: 19.5, winddir: 315, windspdmph_avg10m: 5.2,
    baromrelin: 30.14, hourlyrainin: 0, dailyrainin: 0.12, eventrainin: 0.31, weeklyrainin: 0.48,
    monthlyrainin: 2.37, yearlyrainin: 41.82, lastRain: new Date(now - hrs(5)).toISOString(),
    uv: 2, solarradiation: 212.4, tempinf: 69.8, humidityin: 38,
  };
  S.stationInfo = { name: 'Backyard' };
}
function demoBundle() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const at = (day, h, mi = 0) => new Date(y, m, day, h, mi).toISOString();
  const dd = day => dayKey(new Date(y, m, day));
  const ev = [];
  for (let day = 1; day <= 28; day++) {
    const dow = new Date(y, m, day).getDay();
    if (dow === 2 || dow === 4) ev.push({ t: 'Cardiac Rehab', s: at(day, 8), e: at(day, 9), d: false, c: 0 });
    if (dow === 3) ev.push({ t: 'Wed Gold League', s: at(day, 16), e: at(day, 20), d: false, c: 1 });
    if (dow === 6) ev.push({ t: 'Soccer Practice', s: at(day, 9, 30), e: at(day, 11), d: false, c: 1 });
  }
  ev.push({ t: 'E in Tampa', s: dd(9), e: dd(12), d: true, c: 0 });
  ev.push({ t: 'Holiday Party', s: at(19, 18, 30), e: at(19, 22), d: false, c: 0 });
  ev.push({ t: 'Christmas Eve', s: dd(24), e: dd(25), d: true, c: 0 });
  ev.push({ t: 'Christmas Day', s: dd(25), e: dd(26), d: true, c: 0 });
  ev.push({ t: 'Dentist', s: at(now.getDate(), 15, 30), e: at(now.getDate(), 16, 30), d: false, c: 0 });
  ev.push({ t: 'Trash Night', s: at(now.getDate(), 19), e: at(now.getDate(), 19, 30), d: false, c: 1 });
  const photo = (i, hue) => ({ u: 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${i % 2 ? 1200 : 900}"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,45%)"/><stop offset="1" stop-color="hsl(${hue + 60},70%,25%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" fill="#fff" font-family="monospace" font-size="90" text-anchor="middle">DEMO PHOTO ${i}</text></svg>`) });
  return {
    generated: dayKey(now), calendarUpdated: dayKey(now),
    calendars: [{ name: 'Family', color: '#ffdd44' }, { name: 'Sports', color: '#66ddff' }],
    events: ev, photos: [1, 2, 3, 4].map(i => photo(i, i * 70)),
  };
}

// ══════════════════════════════════════════════════════════════════
// Boot
// ══════════════════════════════════════════════════════════════════
async function init() {
  document.querySelectorAll('[data-logo]').forEach(el => (el.textContent = CFG.logoText));
  takeHashSecrets();
  tick(); setInterval(tick, 1000);

  const res = await loadBundle();
  if (res === 'setup') return showSetup(S.wrongCode);
  if (S.bundle?.photos) setPhotos(S.bundle.photos);

  await withTimeout(fetchStation(), 8000);   // station first: it knows its own coordinates
  await withTimeout(fetchForecast(), 10000);
  safe(renderMonth); safe(renderUpcoming);

  $('loadingScreen').classList.add('hidden');
  $('app').classList.add('ready');
  setupTouch(); keepAwake(); startMusic();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && keepAwake());
  window.addEventListener('resize', () => { safe(drawTrends); safe(renderMonth); });
  document.fonts?.ready.then(() => { safe(renderMonth); safe(drawTrends); tickerHtml = ''; buildTicker(); });

  if (PIN) { seqIdx = Math.max(0, SEQ.findIndex(s => s.id === PIN)); showSlide(SEQ[seqIdx]?.id || PIN); }
  else go(1);

  fetchHistory(); fetchNWS(); fetchAlerts(); fetchRadar();
  setInterval(fetchStation, 60e3);
  setInterval(fetchHistory, 10 * 60e3);
  setInterval(fetchForecast, 15 * 60e3);
  setInterval(fetchNWS, 30 * 60e3);
  setInterval(fetchAlerts, 5 * 60e3);
  setInterval(fetchRadar, 10 * 60e3);
  setInterval(refreshBundle, 10 * 60e3);
  setInterval(buildTicker, 60e3);
  setInterval(maybeReload, 60 * 60e3);
}

// Local dev server (scripts/dev_server.py) pushes a reload on file save
if (!QS.has('noreload') && (['localhost', '127.0.0.1'].includes(location.hostname) || /^(192\.168|10\.|172\.)/.test(location.hostname))) {
  try { new EventSource('/__reload').onmessage = () => location.reload(); } catch {}
}

init();
