'use strict';
/* ══════════════════════════════════════════════════════════════════
   core.js: shared data layer for every dashboard theme.
   Themes load config.js + core.js, then their own script, which calls
   Dash.start(), subscribes with Dash.on(...) and renders however it likes.

   Sources (all fetched by the browser):
     Ambient Weather API ... live station obs + 24h history (keys from bundle)
     Open-Meteo ............ forecast, sky condition, fallback obs
     api.weather.gov ....... forecast text + alerts (US)
     Iowa State Mesonet .... NOAA NEXRAD radar tiles (US)
     data/bundle.json ...... calendar + photos + keys (AES-GCM), built by
                             scripts/refresh_data.py
   URL options: ?demo fake data · ?slide=<id> pin a slide · ?noreload
                #k=PASSPHRASE store the decrypt code · #reset forget it
   Events: bundle, weather, history, nws, alerts, radar, tick (each second)
   ══════════════════════════════════════════════════════════════════ */
(function () {
const CFG = window.DASH_CONFIG;
const ROOT = window.DASH_ROOT || '';   // themes in subfolders set '../../'
const QS = new URLSearchParams(location.search);
const DEMO = QS.has('demo');
const PIN = QS.get('slide');
const $ = id => document.getElementById(id);
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms) => Promise.race([p, sleep(ms)]);

const S = {
  lat: CFG.lat, lon: CFG.lon, locName: CFG.locationName,
  bundle: null, bundleErr: null, wrongCode: false,
  station: null, stationInfo: {}, stationMac: null, stationErr: null, history: [],
  wx: null, nwsText: null, nwsPeriods: [], alerts: [], photos: [], photoSlots: [], radar: [],
};

// ── events ──
const subs = {};
const on = (evt, fn) => ((subs[evt] = subs[evt] || []).push(fn), fn);
const emit = (evt, data) => (subs[evt] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(evt, e); } });

// ── formatting ──
const DAYS = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
const DAYS_FULL = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONTHS_FULL = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const COMPASS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const compass = d => d == null ? '' : COMPASS[Math.round(d / 22.5) % 16];
const num = (v, dp = 0) => v == null || isNaN(v) ? '--' : Number(v).toFixed(dp);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400e3);
const title = s => String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
function clock12(d, secs) {
  const h = d.getHours() % 12 || 12, ap = d.getHours() >= 12 ? 'PM' : 'AM';
  return `${h}:${pad2(d.getMinutes())}${secs ? ':' + pad2(d.getSeconds()) : ''} ${ap}`;
}
function shortTime(d) {   // "3:30P", "9A"
  const h = d.getHours() % 12 || 12, m = d.getMinutes();
  return h + (m ? ':' + pad2(m) : '') + (d.getHours() >= 12 ? 'P' : 'A');
}
function hexRgba(hex, a) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '');
  return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : `rgba(255,221,68,${a})`;
}
function safe(fn) { try { fn(); } catch (e) { console.error(fn.name || 'render', e); } }

// ── weather codes (WMO, as used by Open-Meteo) ──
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
// coarse family, handy for themes that draw their own icons
function wxKind(code, night) {
  if (code == null) return 'cloud';
  if (code <= 1) return night ? 'moon' : 'sun';
  if (code === 2) return night ? 'cloud' : 'partly';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'rain';
}
function wxEmoji(code, night) {
  return { sun: '☀️', moon: '🌙', partly: code === 1 ? '🌤️' : '⛅', cloud: '☁️', fog: '🌫️', snow: '❄️', storm: '⛈️',
           rain: code >= 80 && code <= 82 ? '🌦️' : '🌧️' }[wxKind(code, night)];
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
async function decryptBundle(blob, pass) {   // mirrors encrypt() in scripts/refresh_data.py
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
async function loadBundle() {   // 'ok' | 'setup' | 'missing'
  if (DEMO) { S.bundle = demoBundle(); return 'ok'; }
  const urls = location.protocol === 'http:' ? ['data/bundle.local.json', 'data/bundle.json'] : ['data/bundle.json'];
  for (const u of urls) {
    let blob;
    try {
      const r = await fetch(`${ROOT}${u}?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) continue;
      blob = await r.json();
    } catch { continue; }
    if (!blob.ct) { S.bundle = blob; S.bundleErr = null; return 'ok'; }
    const pass = localStorage.getItem(KEY_STORE);
    if (!pass) return 'setup';
    try { S.bundle = await decryptBundle(blob, pass); S.bundleErr = null; return 'ok'; }
    catch (e) {
      if (e.message === 'INSECURE_CONTEXT') { S.bundleErr = 'ENCRYPTED DATA NEEDS HTTPS'; return 'missing'; }
      localStorage.removeItem(KEY_STORE); S.wrongCode = true; return 'setup';
    }
  }
  S.bundleErr = 'CALENDAR/PHOTO DATA NOT FOUND';
  return 'missing';
}
// Photos are shuffled, then grouped into "slots": two portrait shots
// share the screen side by side; landscape ones get it to themselves.
function setPhotos(list) {
  const ps = (list || []).map(p => ({ u: p.u, w: p.w || 4, h: p.h || 3 }));
  for (let i = ps.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ps[i], ps[j]] = [ps[j], ps[i]];
  }
  const portrait = p => p.h > p.w * 1.05, slots = [], used = new Set();
  ps.forEach((p, i) => {
    if (used.has(i)) return;
    used.add(i);
    if (portrait(p)) {
      const j = ps.findIndex((q, k) => !used.has(k) && portrait(q));
      if (j >= 0) { used.add(j); slots.push([p, ps[j]]); return; }
    }
    slots.push([p]);
  });
  S.photos = ps; S.photoSlots = slots;
}
async function refreshBundle() {
  const before = JSON.stringify(S.bundle?.photos || []);
  if (await loadBundle() !== 'ok') return;
  if (JSON.stringify(S.bundle.photos || []) !== before) setPhotos(S.bundle.photos);
  emit('bundle');
}
const photoUrl = (u, w = 1920, h = 1080) => u.startsWith('https://lh3.') ? `${u}=w${w}-h${h}` : u;

// Generic setup screen; themes can restyle .dash-setup
function showSetup() {
  const d = document.createElement('div');
  d.className = 'dash-setup';
  d.style.cssText = 'position:fixed;inset:0;z-index:5000;background:#111;color:#eee;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4rem;font:2rem system-ui,sans-serif';
  d.innerHTML = `<div>${S.wrongCode ? 'That code did not work. Try again.' : 'Enter access code'}</div>
    <form style="display:flex;gap:1rem"><input type="password" autocomplete="off" style="font:inherit;padding:.5rem 1rem;width:30rem;border-radius:8px;border:2px solid #666;background:#222;color:#fff">
    <button style="font:inherit;padding:.5rem 1.4rem;border-radius:8px;border:0;background:#3a6df0;color:#fff">Go</button></form>
    <div style="font-size:1.1rem;opacity:.6">Only needed once per device. It's the DASH_PASSPHRASE secret.</div>`;
  document.body.appendChild(d);
  const input = d.querySelector('input'); input.focus();
  d.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (input.value.trim()) { localStorage.setItem(KEY_STORE, input.value.trim()); location.reload(); }
  };
}

// ══════════════════════════════════════════════════════════════════
// Ambient Weather station
// ══════════════════════════════════════════════════════════════════
const AMB = 'https://api.ambientweather.net/v1/devices';
let ambChain = Promise.resolve();
function ambFetch(path, extra = '') {   // 1 request/second limit: serialise
  const k = S.bundle?.ambient;
  if (!k) return Promise.reject(new Error('no keys'));
  const run = ambChain.then(async () => {
    // Ambient allows 1 request/second per key; other tabs or screens using the
    // same key can collide, so back off and retry a few times on 429.
    for (let attempt = 0; ; attempt++) {
      const r = await fetch(`${AMB}${path}?applicationKey=${encodeURIComponent(k.appKey)}&apiKey=${encodeURIComponent(k.apiKey)}${extra}`);
      if (r.ok) return r.json();
      if (r.status !== 429 || attempt >= 5) throw new Error(`HTTP ${r.status}`);
      await sleep(1200 + Math.random() * 2500 * (attempt + 1));
    }
  });
  ambChain = run.catch(() => {}).then(() => sleep(1100));
  return run;
}
let refetchAll = () => {};
async function fetchStation() {
  if (DEMO) { demoStation(); return emit('weather'); }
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
      if (moved && S.wx) refetchAll();
    }
    if (c?.location) S.locName = c.location;
  } catch (e) { S.stationErr = e.message; console.error('Station fetch failed:', e); }
  emit('weather');
}
async function fetchHistory() {
  if (!DEMO && S.stationMac) {
    try {
      const recs = await ambFetch(`/${encodeURIComponent(S.stationMac)}`, '&limit=288');
      S.history = recs.filter(r => r.dateutc).sort((a, b) => a.dateutc - b.dateutc);
    } catch (e) { console.error('History fetch failed:', e); }
  }
  emit('history');
}
const stationAgeMin = () => S.station?.dateutc ? (Date.now() - S.station.dateutc) / 60000 : Infinity;
const stationFresh = () => stationAgeMin() <= CFG.stationStaleMins;
function dewPointF(tf, rh) {
  if (tf == null || !rh) return null;
  const tc = (tf - 32) * 5 / 9, a = 17.625, b = 243.04, g = Math.log(rh / 100) + a * tc / (b + tc);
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
  const om = S.wx?.current, st = stationFresh() ? S.station : null;
  let code = om?.weather_code ?? null;
  const rate = st?.hourlyrainin;   // the rain gauge can overrule the model's sky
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
function forecastFor(d) {   // daily forecast entry for a Date, or null
  const dd = S.wx?.daily, i = dd ? dd.time.indexOf(dayKey(d)) : -1;
  return i < 0 ? null : { code: dd.weather_code[i], hi: dd.temperature_2m_max[i], lo: dd.temperature_2m_min[i],
    pop: dd.precipitation_probability_max?.[i], sunrise: dd.sunrise[i], sunset: dd.sunset[i] };
}

// ══════════════════════════════════════════════════════════════════
// Forecast (Open-Meteo), NWS text + alerts
// ══════════════════════════════════════════════════════════════════
async function fetchForecast() {
  const q = [
    `latitude=${S.lat}`, `longitude=${S.lon}`,
    'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,uv_index,is_day,dew_point_2m',
    'hourly=temperature_2m,weather_code,precipitation_probability,is_day,wind_speed_10m,wind_direction_10m',
    'daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,daylight_duration,wind_speed_10m_max,wind_direction_10m_dominant',
    'temperature_unit=fahrenheit', 'wind_speed_unit=mph', 'precipitation_unit=inch', 'timezone=auto', 'forecast_days=10',
  ].join('&');
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    S.wx = await r.json();
  } catch (e) { console.error('Forecast fetch failed:', e); }
  emit('weather');
}
function hourly(n = 12) {   // next n hours from now
  const h = S.wx?.hourly;
  if (!h) return [];
  const now = Date.now(), out = [];
  for (let i = 0; i < h.time.length && out.length < n; i++) {
    const t = new Date(h.time[i]);
    if (t.getTime() + 3600e3 <= now) continue;
    out.push({ t, temp: h.temperature_2m[i], code: h.weather_code[i], pop: h.precipitation_probability?.[i], night: !h.is_day[i] });
  }
  return out;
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
    S.nwsPeriods = ((await fr.json()).properties.periods || []).map(p => ({ name: p.name, text: p.detailedForecast, short: p.shortForecast, temp: p.temperature }));
    S.nwsText = S.nwsPeriods.slice(0, 3).map(p => `${p.name.toUpperCase()}...${trimSentences(p.text, 200).toUpperCase()}`).join('\n\n');
  } catch (e) { S.nwsText = null; }
  emit('nws');
}
function localForecastText() {
  if (S.nwsText) return S.nwsText;
  const d = S.wx?.daily;
  if (!d) return '';
  return `TODAY...${WMO_LONG[d.weather_code[0]] || ''}. HIGH NEAR ${num(d.temperature_2m_max[0])}. ` +
    `WINDS ${compass(d.wind_direction_10m_dominant[0])} UP TO ${num(d.wind_speed_10m_max[0])} MPH.\n\n` +
    `TONIGHT...LOW AROUND ${num(d.temperature_2m_min[1])}.\n\n` +
    `TOMORROW...${WMO_LONG[d.weather_code[1]] || ''}. HIGH NEAR ${num(d.temperature_2m_max[1])}. ` +
    `CHANCE OF PRECIPITATION ${num(d.precipitation_probability_max?.[1])} PERCENT.`;
}
async function fetchAlerts() {
  try {
    const r = await fetch(`https://api.weather.gov/alerts/active?point=${S.lat.toFixed(4)},${S.lon.toFixed(4)}&status=actual`);
    const data = await r.json();
    S.alerts = (data.features || []).map(f => {
      const p = f.properties, ev = (p.event || '').toUpperCase();
      return { title: ev, headline: (p.headline || '').toUpperCase(), desc: (p.description || '').toUpperCase().slice(0, 600),
               sev: ev.includes('WARNING') ? 'warning' : ev.includes('WATCH') ? 'watch' : 'advisory' };
    });
  } catch (e) { console.error('Alerts fetch failed:', e); }
  emit('alerts');
}

// ── Almanac ──
const SYNODIC = 29.530588853, NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);
const moonAge = d => (((d - NEW_MOON_MS) / 86400e3 / SYNODIC) % 1 + 1) % 1;
function moonNow() {
  const a = moonAge(Date.now());
  const names = [['NEW MOON','🌑'],['WAXING CRESCENT','🌒'],['FIRST QUARTER','🌓'],['WAXING GIBBOUS','🌔'],
                 ['FULL MOON','🌕'],['WANING GIBBOUS','🌖'],['LAST QUARTER','🌗'],['WANING CRESCENT','🌘']];
  const [phase, emoji] = names[Math.floor(((a + 1 / 16) % 1) * 8)];
  return { phase, emoji, age: a, illum: Math.round((1 - Math.cos(a * 2 * Math.PI)) / 2 * 100) };
}
function nextMoonPhases() {
  const phases = [{ n: 'NEW', e: '🌑', t: 0 }, { n: 'FIRST', e: '🌓', t: .25 }, { n: 'FULL', e: '🌕', t: .5 }, { n: 'LAST', e: '🌗', t: .75 }];
  const start = Date.now();
  for (const p of phases) {
    for (let h = 0; h < 24 * 31; h++) {
      const a0 = moonAge(start + h * 3600e3), a1 = moonAge(start + (h + 1) * 3600e3);
      if (p.t === 0 ? a1 < a0 : a0 < p.t && a1 >= p.t) { p.date = new Date(start + (h + 1) * 3600e3); break; }
    }
  }
  return phases.filter(p => p.date).sort((a, b) => a.date - b.date);
}

// ══════════════════════════════════════════════════════════════════
// Calendar
// ══════════════════════════════════════════════════════════════════
const calColor = ev => S.bundle?.calendars?.[ev.c]?.color || '#ffdd44';
const calName = ev => S.bundle?.calendars?.[ev.c]?.name || '';
// Spans several days? (all-day >1 day, or a timed event lasting past midnight for 6h+)
function isMultiDay(ev) {
  if (ev.d) return daysBetween(keyDate(ev.s), keyDate(ev.e)) > 1;
  const s = new Date(ev.s), e = new Date(ev.e);
  return dayKey(s) !== dayKey(new Date(e - 1)) && e - s >= 6 * 3600e3;
}
function evRange(ev) {   // [firstDay, lastDayExclusive] as local-midnight Dates
  if (ev.d) return [keyDate(ev.s), keyDate(ev.e)];
  const s = new Date(ev.s), e = new Date(Math.max(Date.parse(ev.e), Date.parse(ev.s) + 1));
  return [startOfDay(s), addDays(startOfDay(new Date(e - 1)), 1)];
}
function eventsOn(day) {
  const evs = S.bundle?.events;
  if (!evs) return [];
  const key = dayKey(day), d0 = startOfDay(day).getTime(), d1 = d0 + 86400e3;
  return evs.filter(ev => {
    if (ev.d) return key >= ev.s && key < ev.e;
    const s = Date.parse(ev.s), e = Math.max(Date.parse(ev.e), s + 1);
    return s < d1 && e > d0;
  }).sort((a, b) => (b.d - a.d) || (Date.parse(a.s) - Date.parse(b.s)));
}
function evTime(ev, day, compact) {   // '' for all-day / continuing events
  if (ev.d) return '';
  const s = new Date(ev.s);
  if (s < startOfDay(day)) return '';
  return compact ? shortTime(s) : clock12(s);
}
function nextEvent() {
  const now = Date.now();
  for (let i = 0; i < 2; i++) {
    const day = addDays(startOfDay(new Date()), i);
    const ev = eventsOn(day).find(e => !e.d && Date.parse(e.s) > now);
    if (ev) return { ev, day: i, when: `${i ? 'TOMORROW ' : ''}${clock12(new Date(ev.s))}`, mins: Math.round((Date.parse(ev.s) - now) / 60000) };
  }
  return null;
}
/* Month model for grid renderers:
   { year, month, weeks: [{ days:[{date,key,inMonth,isToday,isPast,weekend,fc}],
       bars:[{ev,col,span,lane,contL,contR}], lanes, timed:[[ev...] x7], past, focus }] }
   Multi-day events become bars with lanes (like Google Calendar); everything
   else is listed per day. `focus` marks the current week and the following
   week so themes can give those rows more height as the date moves. */
function monthModel(ref = new Date(), maxLanes = 3) {
  const y = ref.getFullYear(), m = ref.getMonth(), first = new Date(y, m, 1);
  const lead = first.getDay();
  // Enough Sunday-start rows to cover the month…
  let nWeeks = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7);
  const today = startOfDay(new Date()), todayK = dayKey(today);
  // …and always enough to show the current week plus the following week,
  // even when that second week spills into the next month.
  const focusStart = addDays(today, -today.getDay());
  const focusEnd = addDays(focusStart, 14);
  const gridStart = addDays(first, -lead);
  while (addDays(gridStart, nWeeks * 7) < focusEnd) nWeeks++;
  const evs = S.bundle?.events || [];
  const weeks = [];
  for (let w = 0; w < nWeeks; w++) {
    const ws = addDays(first, w * 7 - lead), we = addDays(ws, 7);
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(ws, i), key = dayKey(date);
      return { date, key, inMonth: date.getMonth() === m, isToday: key === todayK, isPast: key < todayK,
               weekend: i === 0 || i === 6, fc: forecastFor(date) };
    });
    const bars = [];
    for (const ev of evs) {
      if (!isMultiDay(ev)) continue;
      const [a, b] = evRange(ev);
      if (b <= ws || a >= we) continue;
      const col = Math.max(0, daysBetween(ws, a)), end = Math.min(7, daysBetween(ws, b));
      bars.push({ ev, col, span: end - col, contL: a < ws, contR: b > we });
    }
    bars.sort((p, q) => p.col - q.col || q.span - p.span);
    const laneEnd = [], hiddenPerCol = Array(7).fill(0);
    for (const b of bars) {
      let lane = laneEnd.findIndex(e => e <= b.col);
      if (lane < 0) { lane = laneEnd.length; laneEnd.push(0); }
      laneEnd[lane] = b.col + b.span; b.lane = lane;
      if (lane >= maxLanes) for (let c = b.col; c < b.col + b.span; c++) hiddenPerCol[c]++;
    }
    const timed = days.map(d => eventsOn(d.date).filter(ev => !isMultiDay(ev)));
    weeks.push({ days, bars: bars.filter(b => b.lane < maxLanes), lanes: Math.min(maxLanes, laneEnd.length),
                 timed, hiddenPerCol, past: dayKey(addDays(we, -1)) < todayK,
                 focus: ws < focusEnd && we > focusStart });
  }
  return { year: y, month: m, weeks };
}
// Trim overflowing lists to what fits, ending with a "+N more" item
function fitList(list, cls, fmt = n => `+${n} MORE`) {
  if (list.scrollHeight <= list.clientHeight + 1) return;
  const items = [...list.children];
  const more = document.createElement('div');
  more.className = cls;
  list.appendChild(more);
  let hidden = 0;
  while (items.length && list.scrollHeight > list.clientHeight + 1) {
    items.pop().remove(); hidden++;
    more.textContent = fmt(hidden);
  }
}

// ══════════════════════════════════════════════════════════════════
// Radar: NOAA NEXRAD mosaic (Iowa State Mesonet) on a choice of basemaps.
// buildRadar(opts) composites frames into canvases; themes animate them.
// ══════════════════════════════════════════════════════════════════
let statesGeo = null;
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
const loadImg = url => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
function mercPx(lat, lon, z) {
  const s = 256 * 2 ** z, r = lat * Math.PI / 180;
  return { x: (lon + 180) / 360 * s, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s };
}
// ══════════════════════════════════════════════════════════════════
// Wind compass over a north-up aerial photo of home (Esri World Imagery,
// fetched live). Centre = CFG.home.lat/lon if set, else the station's coords.
// ══════════════════════════════════════════════════════════════════
const aerialCache = {};
async function aerial(size = 512) {
  const lat = CFG.home?.lat ?? S.lat, lon = CFG.home?.lon ?? S.lon, zoom = CFG.home?.zoom ?? 19;
  const key = `${size}|${zoom}|${lat.toFixed(5)}|${lon.toFixed(5)}`;
  if (aerialCache[key]) return aerialCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'), c = mercPx(lat, lon, zoom), x0 = c.x - size / 2, y0 = c.y - size / 2, jobs = [];
  for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + size) / 256); ty++)
    for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + size) / 256); tx++)
      jobs.push(loadImg(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${tx}`)
        .then(img => ctx.drawImage(img, tx * 256 - x0, ty * 256 - y0)).catch(() => {}));
  await Promise.all(jobs);
  return (aerialCache[key] = cv);
}
// windCompass(canvas, {accent, font}): draws from S.station (or the forecast when the station is offline).
// The arrow blows FROM the reported direction across the house; the small notch is the 10-minute average.
async function windCompass(cv, o = {}) {
  const st = stationFresh() ? S.station : null, cur = current();
  const dir = st?.winddir ?? cur.dir, avg = st?.winddir_avg10m, spd = st?.windspeedmph ?? cur.wind, gust = st?.windgustmph ?? cur.gust;
  const accent = o.accent || '#ffdd44', font = o.font || "700 {s}px 'Roboto Condensed', sans-serif";
  const img = await aerial(o.size || 512).catch(() => null);
  const W = cv.width, cx = W / 2, cy = W / 2, R = W * .47, ring = W * .075, ctx = cv.getContext('2d');
  const P = (deg, r) => [cx + Math.sin(deg * Math.PI / 180) * r, cy - Math.cos(deg * Math.PI / 180) * r];
  const F = s => font.replace('{s}', Math.round(W * s));
  ctx.clearRect(0, 0, W, W);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - ring, 0, 7); ctx.clip();
  if (img) ctx.drawImage(img, cx - R, cy - R, 2 * R, 2 * R); else { ctx.fillStyle = '#223'; ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, W, W);
  ctx.restore();
  // bezel with ticks and cardinal letters
  ctx.lineWidth = ring; ctx.strokeStyle = 'rgba(8,8,14,.88)'; ctx.beginPath(); ctx.arc(cx, cy, R - ring / 2, 0, 7); ctx.stroke();
  for (let d = 0; d < 360; d += 10) {
    const big = d % 45 === 0, [x1, y1] = P(d, R - ring * (big ? .15 : .25)), [x2, y2] = P(d, R - ring * (big ? .45 : .4));
    ctx.strokeStyle = big ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = big ? W * .006 : W * .003;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.font = F(.05); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, d]) => {
    const [x, y] = P(d, R - ring * .62); ctx.fillStyle = t === 'N' ? accent : '#fff'; ctx.fillText(t, x, y);
  });
  // home marker
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = W * .006;
  ctx.beginPath(); ctx.arc(cx, cy, W * .014, 0, 7); ctx.fill(); ctx.stroke();
  if (avg != null) {   // 10-minute average notch on the bezel
    const [ax, ay] = P(avg, R - ring - W * .005), [bx, by] = P(avg - 4, R - ring - W * .045), [qx, qy] = P(avg + 4, R - ring - W * .045);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(qx, qy); ctx.fill();
  }
  if (dir == null || spd == null || spd < 1) {
    ctx.font = F(.075); ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = W * .02;
    ctx.fillText('CALM', cx, cy + W * .1); ctx.shadowBlur = 0;
  } else {
    // the arrow enters at the wind's source and blows across the house
    const w = W * (.022 + Math.min(spd, 30) / 30 * .03);
    const [tx, ty] = P(dir, R - ring - W * .06), [hx, hy] = P(dir + 180, R - ring - W * .1);
    const ang = Math.atan2(hy - ty, hx - tx), head = W * .075;
    ctx.save(); ctx.lineCap = 'round';
    for (const [col, extra] of [['rgba(0,0,0,.65)', W * .016], [accent, 0]]) {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w + extra;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx - Math.cos(ang) * head * .6, hy - Math.sin(ang) * head * .6); ctx.stroke();
      const g = extra / 2;
      ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * g, hy + Math.sin(ang) * g);
      ctx.lineTo(hx - Math.cos(ang - .45) * (head + g), hy - Math.sin(ang - .45) * (head + g));
      ctx.lineTo(hx - Math.cos(ang + .45) * (head + g), hy - Math.sin(ang + .45) * (head + g)); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.font = F(.026); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'center';
  ctx.fillText('IMAGERY © ESRI', cx, cy + R - ring - W * .03);
  return { dir, avg, spd, gust };
}

const BASEMAPS = {
  terrain: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/${z <= 8 ? 'World_Physical_Map' : 'World_Shaded_Relief'}/MapServer/tile/${z}/${y}/${x}`,
  // CARTO now watermarks keyless tiles, so the plain maps come from Esri too
  dark: (z, x, y) => `https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`,
  light: (z, x, y) => `https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/${z}/${y}/${x}`,
};
async function buildRadar(o) {
  const { W, H, zoom = 8, basemap = 'terrain', tint, stateColor = 'rgba(15,18,30,0.85)', stateHalo = 'rgba(255,255,250,0.3)',
          stateWidth = 3.5, pinColor = '#ffdd44', font = "bold 30px 'Share Tech Mono', monospace", radarAlpha = 0.85, credit = true,
          // Vertical pin placement as a fraction of the frame height (0 = top, 0.5 = center).
          // Below 0.5 pans the map south so more of Georgia / Alabama shows under the station.
          pinAt = 0.5 } = o;
  await loadStates();
  const c = mercPx(S.lat, S.lon, zoom), pinY = H * pinAt, x0 = c.x - W / 2, y0 = c.y - pinY;
  async function tiles(ctx, urlFn, alpha = 1) {
    const jobs = [];
    for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H) / 256); ty++)
      for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W) / 256); tx++)
        jobs.push(loadImg(urlFn(zoom, tx, ty)).then(img => {
          ctx.globalAlpha = alpha; ctx.drawImage(img, tx * 256 - x0, ty * 256 - y0); ctx.globalAlpha = 1;
        }).catch(() => {}));
    await Promise.all(jobs);
  }
  function states(ctx) {
    if (!statesGeo) return;
    ctx.save(); ctx.beginPath();
    for (const f of statesGeo.features) {
      const g = f.geometry; if (!g) continue;
      for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
        for (const ring of poly) ring.forEach(([lon, lat], i) => {
          const p = mercPx(lat, lon, zoom);
          i ? ctx.lineTo(p.x - x0, p.y - y0) : ctx.moveTo(p.x - x0, p.y - y0);
        });
    }
    ctx.lineJoin = 'round';
    if (stateHalo) { ctx.strokeStyle = stateHalo; ctx.lineWidth = stateWidth + 2.5; ctx.stroke(); }
    ctx.strokeStyle = stateColor; ctx.lineWidth = stateWidth; ctx.stroke();
    ctx.restore();
  }
  let valid = Date.now();
  try {
    const meta = await (await fetch('https://mesonet.agron.iastate.edu/data/gis/images/4326/USCOMP/n0q_0.json', { cache: 'no-store' })).json();
    valid = Date.parse(meta.meta.valid);
  } catch {}
  const base = document.createElement('canvas');
  base.width = W; base.height = H;
  const bctx = base.getContext('2d');
  bctx.fillStyle = '#1b2a4a'; bctx.fillRect(0, 0, W, H);
  if (basemap !== 'none') await tiles(bctx, BASEMAPS[basemap]);
  if (tint) { bctx.fillStyle = tint; bctx.fillRect(0, 0, W, H); }
  const bust = Math.floor(valid / 300e3), frames = [];
  for (const off of [50, 40, 30, 20, 10, 0]) {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.drawImage(base, 0, 0);
    const layer = off ? `nexrad-n0q-900913-m${pad2(off)}m` : 'nexrad-n0q-900913';
    await tiles(ctx, (z, x, y) => `https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/${layer}/${z}/${x}/${y}.png?v=${bust}`, radarAlpha);
    states(ctx);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 2;
    ctx.fillStyle = pinColor; ctx.beginPath(); ctx.arc(W / 2, pinY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = font; ctx.textBaseline = 'middle';
    ctx.fillText((S.locName || 'HOME').split(',')[0].toUpperCase(), W / 2 + 18, pinY);
    ctx.restore();
    if (credit) {
      ctx.font = '13px Arial'; ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.fillText(`RADAR: NOAA NEXRAD VIA IOWA STATE MESONET${basemap !== 'none' ? ' · MAP © ESRI' : ''}`, 14, 22);
    }
    frames.push({ cv, time: valid - off * 60e3 });
  }
  return frames;
}
// Animate frames onto a target canvas; returns a stop() function
function playRadar(canvas, frames, onFrame, ms = 650) {
  let i = 0;
  const ctx = canvas.getContext('2d');
  const draw = () => {
    const f = frames[Math.min(i, frames.length - 1)];
    if (!f) return;
    ctx.drawImage(f.cv, 0, 0, canvas.width, canvas.height);
    onFrame?.(f, Math.min(i, frames.length - 1) === frames.length - 1);
    i = (i + 1) % (frames.length + 3);   // linger on the newest frame
  };
  draw();
  const t = setInterval(draw, ms);
  return () => clearInterval(t);
}

// ══════════════════════════════════════════════════════════════════
// Status lines (for tickers): problems first, said plainly
// ══════════════════════════════════════════════════════════════════
function statusItems() {
  const out = [];
  for (const a of S.alerts) out.push({ text: `⚠ ${a.title}: ${a.headline.slice(0, 140)}`, kind: a.sev });
  if (S.station && !stationFresh()) out.push({ text: `⚠ WEATHER STATION OFFLINE SINCE ${clock12(new Date(S.station.dateutc))}`, kind: 'stale' });
  if (S.stationErr && !S.station) out.push({ text: '⚠ CANNOT REACH WEATHER STATION', kind: 'stale' });
  if (S.bundleErr) out.push({ text: `⚠ ${S.bundleErr}`, kind: 'stale' });
  const calDate = S.bundle?.calendarUpdated;
  if (!DEMO && calDate && Date.now() - keyDate(calDate) > 2 * 86400e3) out.push({ text: `⚠ CALENDAR NOT UPDATED SINCE ${calDate}`, kind: 'stale' });
  return out;
}
function tickerItems() {
  const items = statusItems();
  const nx = nextEvent();
  if (nx) items.push({ text: `UP NEXT: ${nx.when} · ${nx.ev.t.toUpperCase()}`, kind: 'event' });
  const c = current();
  if (c.temp != null) {
    const tr = c.fromStation ? pressureTrend() : null;
    items.push(
      { text: `${c.fromStation ? 'BACKYARD' : 'NOW'}: ${num(c.temp)}°F ${WMO_LONG[c.code] || ''}` },
      { text: `HUMIDITY: ${num(c.hum)}%` }, { text: `DEW POINT: ${num(c.dew)}°F` },
      { text: `WIND: ${c.wind < 1 ? 'CALM' : `${compass(c.dir)} AT ${num(c.wind)} MPH`} · GUSTS ${num(c.gust)}` },
      { text: `PRESSURE: ${num(c.baro, 2)} IN${tr ? ' ' + tr.word : ''}` });
    if (c.rainToday != null) items.push({ text: `RAIN TODAY: ${num(c.rainToday, 2)} IN` });
  }
  const d = S.wx?.daily;
  if (d) items.push(
    { text: `TODAY: HIGH ${num(d.temperature_2m_max[0])}° · LOW ${num(d.temperature_2m_min[0])}°` },
    { text: `TOMORROW: ${(WMO_CARD[d.weather_code[1]] || '').toUpperCase()} · ${num(d.temperature_2m_max[1])}°/${num(d.temperature_2m_min[1])}°` },
    { text: `SUNRISE ${clock12(new Date(d.sunrise[0]))} · SUNSET ${clock12(new Date(d.sunset[0]))}` });
  const mn = moonNow();
  items.push({ text: `${mn.emoji} ${mn.phase} · ${mn.illum}% ILLUMINATED` });
  return items;
}

// ══════════════════════════════════════════════════════════════════
// Slide rotator shared by the rotating themes
// ══════════════════════════════════════════════════════════════════
function rotator({ slides, el, available = () => true, onShow, onHide, exitMs = 400 }) {
  const seq = slides.filter(s => el(s.id));
  let idx = -1, timer = null, paused = false, resumeT = null, active = null;
  function show(id) {
    if (active !== id) {
      const prev = active && el(active);
      if (prev) { prev.classList.remove('active'); prev.classList.add('exiting'); setTimeout(() => prev.classList.remove('exiting'), exitMs); }
      const nx = el(id);
      nx.classList.remove('exiting'); void nx.offsetWidth; nx.classList.add('active');
      if (active) onHide?.(active);
    }
    active = id;
    onShow?.(id, seq[idx]);
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || PIN) return;
    timer = setTimeout(() => {
      // A seasonal skin can hold one slide (the New Year countdown). Taps still move.
      const hold = window.Seasons?.hold(new Date()), at = hold ? seq.findIndex(s => s.id === hold) : -1;
      if (at >= 0 && available(hold)) { idx = at; if (active !== hold) show(hold); schedule(); } else go(1);
    }, (seq[idx]?.secs || 10) * 1000);
  }
  function go(dir = 1) {
    if (!seq.length) return;
    for (let i = 0; i < seq.length; i++) {
      idx = (idx + dir + seq.length) % seq.length;
      if (available(seq[idx].id)) break;
    }
    show(seq[idx].id); schedule();
  }
  return {
    seq, go, get index() { return idx; }, get active() { return active; }, get paused() { return paused; },
    start() { if (PIN) { idx = Math.max(0, seq.findIndex(s => s.id === PIN)); show(seq[idx]?.id || PIN); } else go(1); },
    stop() { clearTimeout(timer); },
    setPaused(p) {
      paused = p; clearTimeout(resumeT);
      if (p) resumeT = setTimeout(() => this.setPaused(false), CFG.pauseMins * 60e3);
      schedule();
    },
  };
}
// Tap zones: right third next, left third back, middle pause
function tapZones(el, { next, prev, toggle }) {
  el.addEventListener('pointerup', e => {
    if (music.unlockTap) { music.unlockTap = false; return; }
    const x = e.clientX / window.innerWidth;
    if (x > 2 / 3) next?.(); else if (x < 1 / 3) prev?.(); else toggle?.();
  });
}

// ══════════════════════════════════════════════════════════════════
// Night, wake lock, reload, demo data
// ══════════════════════════════════════════════════════════════════
let wakeUntil = 0;
const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
function isNight(d = new Date()) {
  const n = CFG.night;
  if (!n?.enabled || PIN || Date.now() < wakeUntil || window.Seasons?.keepLit(d)) return false;
  const t = d.getHours() * 60 + d.getMinutes(), a = hm(n.start), b = hm(n.end);
  return a > b ? (t >= a || t < b) : (t >= a && t < b);
}
const wake = () => { wakeUntil = Date.now() + CFG.night.wakeMins * 60e3; };
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.onrelease = () => (wakeLock = null); } } catch {}
}
// Hourly refresh, to pick up site updates. Never in the middle of a countdown, and
// if music is playing it waits for the current part to end (startMusic's onended).
// A part is under an hour, so if we are still waiting an hour later the sound has
// stalled: refresh anyway.
let reloadDue = false;
function maybeReload() {
  if (window.Seasons?.hold(new Date())) return;
  if (music.playing && !music.audio.paused && !reloadDue) { reloadDue = true; return; }
  return reloadNow();
}
async function reloadNow() {   // only when the site is reachable
  try { const r = await fetch(location.pathname + '?ping=' + Date.now(), { method: 'HEAD', cache: 'no-store' }); if (r.ok) { location.reload(); return true; } } catch {}
  return false;
}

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
  ev.push({ t: 'Ski Trip', s: dd(27), e: dd(32), d: true, c: 0 });
  ev.push({ t: 'Holiday Party', s: at(19, 18, 30), e: at(19, 22), d: false, c: 0, loc: 'The Club' });
  ev.push({ t: 'Christmas Eve', s: dd(24), e: dd(25), d: true, c: 2 });
  ev.push({ t: 'Christmas Day', s: dd(25), e: dd(26), d: true, c: 2 });
  ev.push({ t: 'Dentist', s: at(now.getDate(), 15, 30), e: at(now.getDate(), 16, 30), d: false, c: 0, loc: 'Main St Dental' });
  ev.push({ t: 'Trash Night', s: at(now.getDate(), 19), e: at(now.getDate(), 19, 30), d: false, c: 1 });
  ev.push({ t: 'Pick up groceries', s: at(now.getDate() + 1, 11), e: at(now.getDate() + 1, 12), d: false, c: 0 });
  const photo = (i, hue) => ({ u: 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${i % 2 ? 1200 : 900}"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,45%)"/><stop offset="1" stop-color="hsl(${hue + 60},70%,25%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="70%" cy="35%" r="120" fill="hsla(${hue + 30},90%,75%,.5)"/><text x="50%" y="55%" fill="#fff" font-family="sans-serif" font-size="80" text-anchor="middle">Demo photo ${i}</text></svg>`) });
  return {
    generated: dayKey(now), calendarUpdated: dayKey(now),
    calendars: [{ name: 'Family', color: '#ffdd44' }, { name: 'Sports', color: '#66ddff' }, { name: 'Holidays', color: '#ff8866' }],
    events: ev.sort((a, b) => a.s < b.s ? -1 : 1), photos: [1, 2, 3, 4].map(i => photo(i, i * 70)),
  };
}

// ══════════════════════════════════════════════════════════════════
// Music: config.music.tracks in music/. Pick with config.music.track
// (number, or 'shuffle'), or per screen with ?music=2 / ?music=off.
// Browsers need one tap before sound unless the kiosk allows autoplay
// (Fully Kiosk: Web Content Settings > Autoplay Audio).
// ══════════════════════════════════════════════════════════════════
const music = { audio: null, playing: false, order: [], pos: 0 };
function musicTracks() {
  const m = CFG.music || {};
  const tracks = (m.tracks || []).filter(t => t.file);
  const q = QS.get('music');
  if (q === 'off' || (!m.enabled && !q) || !tracks.length) return [];
  const pick = q && q !== 'shuffle' ? Number(q) : (m.track ?? 'shuffle');
  if (pick === 'shuffle' || q === 'shuffle') {   // Fisher-Yates: every part equally likely to come first
    const list = tracks.slice();
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  const t = tracks[(Number(pick) || 1) - 1];
  return t ? [t] : tracks.slice(0, 1);
}
function startMusic(e) {
  if (music.playing) return;
  if (e && music.order.length !== 0) music.unlockTap = true;   // this tap was for sound: don't also pause/skip
  if (!music.audio) {
    music.order = musicTracks();
    if (!music.order.length) return;
    const a = music.audio = new Audio();
    a.preload = 'none';   // stream; the mixes are long
    a.volume = CFG.music?.volume ?? 0.35;
    a.loop = music.order.length === 1;
    a.onended = async () => {
      if (reloadDue && !window.Seasons?.hold(new Date()) && await reloadNow()) return;   // the fresh page picks a new part
      music.pos = (music.pos + 1) % music.order.length; a.src = ROOT + 'music/' + music.order[music.pos].file; a.play().catch(() => {});
    };
    a.src = ROOT + 'music/' + music.order[0].file;   // shuffled fresh on every load
  }
  music.audio.play().then(() => (music.playing = true)).catch(() => (music.unlockTap = false));   // blocked until the first touch unless the kiosk allows autoplay
}
// No prompt, no tap needed: keep trying on our own until the browser lets it play
// (Fully Kiosk with "Autoplay audio" on lets it start straight away).
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && startMusic());
const musicRetry = setInterval(() => (music.playing || CFG.music?.enabled === false || QS.get('music') === 'off') ? clearInterval(musicRetry) : startMusic(), 4000);
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, startMusic));

// ══════════════════════════════════════════════════════════════════
// Boot
// ══════════════════════════════════════════════════════════════════
// opts.radar: radar options for buildRadar (omit for no radar)
async function start(opts = {}) {
  takeHashSecrets();
  const tick = () => emit('tick', new Date());
  tick(); setInterval(tick, 1000);
  const res = await loadBundle();
  if (res === 'setup') { (opts.onSetup || showSetup)(S.wrongCode); return false; }
  if (S.bundle?.photos) setPhotos(S.bundle.photos);

  const radar = async () => {
    if (!opts.radar) return;
    try { S.radar = await buildRadar(opts.radar); emit('radar'); } catch (e) { console.error('Radar failed:', e); }
  };
  refetchAll = () => { fetchForecast(); fetchAlerts(); fetchNWS(); radar(); };

  await withTimeout(fetchStation(), 8000);   // station first: it knows its own coordinates
  await withTimeout(fetchForecast(), 10000);
  emit('bundle');
  keepAwake(); startMusic();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && keepAwake());

  fetchHistory(); fetchNWS(); fetchAlerts(); radar();
  setInterval(fetchStation, 60e3);
  setInterval(fetchHistory, 10 * 60e3);
  setInterval(fetchForecast, 15 * 60e3);
  setInterval(fetchNWS, 30 * 60e3);
  setInterval(fetchAlerts, 5 * 60e3);
  setInterval(radar, 10 * 60e3);
  setInterval(refreshBundle, 10 * 60e3);
  setInterval(maybeReload, 60 * 60e3);
  return true;
}

// Local dev server (scripts/dev_server.py) pushes a reload on file save
// with the changed paths. Reload only for files this page uses; swap CSS in place.
if (!QS.has('noreload') && (['localhost', '127.0.0.1'].includes(location.hostname) || /^(192\.168|10\.|172\.)/.test(location.hostname))) {
  const SHARED = ['config.js', 'core.js', 'themes/icons.js'];
  const myDir = location.pathname.replace(/^\//, '').replace(/[^/]*$/, '');   // '' for the 90s page, 'themes/80s/' etc.
  const mine = f => SHARED.includes(f) || f.startsWith('seasons/') || (myDir ? f.startsWith(myDir) : !f.includes('/'));
  try {
    new EventSource('/__reload').onmessage = e => {
      const files = (e.data || '').split('|').filter(mine);
      if (!files.length) return;
      if (files.every(f => f.endsWith('.css'))) {
        document.querySelectorAll('link[rel=stylesheet]').forEach(l => {
          if (files.some(f => l.href.includes(f.split('/').pop()))) l.href = l.href.replace(/(\?v=\d+)?$/, '?v=' + Date.now());
        });
        return;
      }
      location.reload();
    };
  } catch {}
}

window.Dash = {
  CFG, S, QS, DEMO, PIN, $, rem, on, emit, start, safe,
  DAYS, DAYS_FULL, MONTHS, MONTHS_FULL, WMO_LONG, WMO_CARD,
  compass, num, esc, pad2, dayKey, keyDate, addDays, startOfDay, daysBetween, title, clock12, shortTime, hexRgba,
  wxEmoji, wxKind, current, forecastFor, hourly, pressureTrend, observedHiLo, stationFresh, dewPointF,
  localForecastText, moonNow, nextMoonPhases,
  calColor, calName, eventsOn, evTime, nextEvent, monthModel, fitList, isMultiDay,
  photoUrl, startMusic, buildRadar, playRadar, windCompass, statusItems, tickerItems, rotator, tapZones, isNight, wake,
};
})();
