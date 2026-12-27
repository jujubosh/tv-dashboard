'use strict';
/* 90s "Local on the 8s" theme: the main dashboard. Data comes from core.js. */
const D = window.Dash, { S, CFG, $ } = D;
const { num, esc, compass, clock12, shortTime, DAYS, MONTHS, MONTHS_FULL, WMO_LONG, WMO_CARD, wxEmoji, safe } = D;

// ══════════════════════════════════════════════════════════════════
// Weather slides
// ══════════════════════════════════════════════════════════════════
function renderHeaderTemp() {
  const c = D.current();
  if (c.temp == null) return;
  const inside = S.station?.tempinf;
  $('headerTemp').innerHTML =
    `<div class="ht-blk"><div class="ht-val">${num(c.temp)}°F</div><div class="ht-feels">OUTSIDE · FEELS ${num(c.feels)}°</div></div>` +
    (inside != null ? `<div class="ht-blk in"><div class="ht-val">${num(inside)}°F</div><div class="ht-feels">INSIDE · ${num(S.station.humidityin)}% RH</div></div>` : '');
  $('locationName').textContent = (S.locName || '').toUpperCase();
}
const uvSpan = uv => `<span class="${uv >= 8 ? 'warn' : uv >= 6 ? 'caution' : ''}">${uv}</span>`;

function renderCurrent() {
  const c = D.current();
  if (c.temp == null) return;
  $('curIcon').innerHTML = `<span class="wx-emoji">${wxEmoji(c.code, c.night)}</span>`;
  $('curTemp').textContent = `${num(c.temp)}°`;
  $('curDesc').textContent = WMO_LONG[c.code] || '';
  $('curFeels').textContent = `FEELS LIKE ${num(c.feels)}°F`;
  const tr = c.fromStation ? D.pressureTrend() : null, hl = D.observedHiLo(), fc = S.wx?.daily;
  const uv = Math.round(c.uv ?? 0);
  const rows = [
    ['HUMIDITY', `${num(c.hum)}%`],
    ['DEW POINT', `${num(c.dew)}°F`],
    ['WIND', c.wind < 1 ? 'CALM' : `${compass(c.dir)} ${num(c.wind)} MPH`],
    ['GUSTS', `${num(c.gust)} MPH`],
    ['PRESSURE', `${num(c.baro, 2)} IN ${tr ? tr.arrow : ''}`],
    c.rainToday != null ? ['RAIN TODAY', `${num(c.rainToday, 2)} IN`] : null,
    ['UV INDEX', uvSpan(uv)],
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
  const lr = st.lastRain ? new Date(st.lastRain) : null;
  const lastRain = !lr ? '--' : Date.now() - lr < 86400e3 ? clock12(lr) : `${MONTHS[lr.getMonth()]} ${lr.getDate()}`;
  const calm = st.windspeedmph < 1;
  $('stationBoxes').innerHTML = `
    <div class="sbox"><h3>RAINFALL</h3>
      <div class="big">${num(st.dailyrainin, 2)}<small> IN TODAY</small></div>
      <div class="rows">
        ${row('RATE', `${num(st.hourlyrainin, 2)} IN/HR`)}
        ${st.eventrainin != null ? row('THIS STORM', `${num(st.eventrainin, 2)} IN`) : ''}
        ${row('THIS WEEK', `${num(st.weeklyrainin, 2)} IN`)}
        ${row('THIS MONTH', `${num(st.monthlyrainin, 2)} IN`)}
        ${row('THIS YEAR', `${num(st.yearlyrainin, 2)} IN`)}
        ${row('LAST RAIN', lastRain)}
      </div></div>
    <div class="sbox"><h3>WIND</h3>
      <div class="big">${calm ? 'CALM' : `${compass(st.winddir)} ${num(st.windspeedmph)}`}<small>${calm ? '' : ' MPH'}</small></div>
      <canvas class="wind-cv" id="windCv" width="640" height="640"></canvas>
      <div class="rows">
        ${row('GUSTING', `${num(st.windgustmph)} MPH`)}
        ${st.windspdmph_avg10m != null ? row('10-MIN AVG', `${num(st.windspdmph_avg10m)} MPH`) : ''}
        ${row('PEAK TODAY', `${num(st.maxdailygust)} MPH`)}
        ${row('DIRECTION', `${num(st.winddir)}° FROM ${compass(st.winddir)}`)}
      </div></div>
    <div class="sbox"><h3>INSIDE &amp; SKY</h3>
      <div class="big">${num(st.tempinf)}°<small> INSIDE</small></div>
      <div class="rows">
        ${row('INDOOR HUMIDITY', `${num(st.humidityin)}%`)}
        ${row('UV INDEX', uvSpan(Math.round(st.uv ?? 0)))}
        ${row('SOLAR', `${num(st.solarradiation)} W/M²`)}
        ${st.lightning_day != null ? row('LIGHTNING TODAY', num(st.lightning_day)) : ''}
        ${st.lightning_time ? row('LAST STRIKE', `${(() => { const t = new Date(st.lightning_time); return Date.now() - t < 864e5 ? clock12(t) : `${MONTHS[t.getMonth()]} ${t.getDate()}`; })()} · ${num(st.lightning_distance, 1)} MI`) : ''}
      </div></div>`;
  D.windCompass($('windCv'), { accent: '#ffdd44', font: "700 {s}px 'Share Tech Mono', monospace" });
}

function renderExtended() {
  const d = S.wx?.daily;
  if (!d) return;
  let html = '';
  for (let i = 1; i <= 5 && i < d.time.length; i++) {
    const day = new Date(d.time[i] + 'T12:00:00'), pop = d.precipitation_probability_max?.[i];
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

function renderAlerts() {
  $('alertWrap').innerHTML = !S.alerts.length ? '' :
    S.alerts.slice(0, 3).map(a => `<div class="alert-title ${a.sev}">⚠ ${esc(a.title)}</div>`).join('') +
    `<div class="alert-desc">${esc(S.alerts[0].desc)}</div>`;
}

function renderAlmanac() {
  const d = S.wx?.daily;
  if (!d) return;
  const sun = iso => clock12(new Date(iso));
  const len = s => s ? `${Math.floor(s / 3600)}H ${D.pad2(Math.round(s % 3600 / 60))}M` : '--';
  $('almanacSun').innerHTML = `<span></span><span class="h">TODAY</span><span class="h">TOMORROW</span>
    <span class="lbl">SUNRISE</span><span class="c">${sun(d.sunrise[0])}</span><span class="c">${sun(d.sunrise[1])}</span>
    <span class="lbl">SUNSET</span><span class="c">${sun(d.sunset[0])}</span><span class="c">${sun(d.sunset[1])}</span>
    <span class="lbl">DAYLIGHT</span><span class="c">${len(d.daylight_duration?.[0])}</span><span class="c">${len(d.daylight_duration?.[1])}</span>`;
  $('moonRow').innerHTML = D.nextMoonPhases().map(p =>
    `<div class="moon"><div class="ph">${p.n}</div><div class="em">${p.e}</div><div class="dt">${MONTHS[p.date.getMonth()]} ${p.date.getDate()}</div></div>`).join('');
}

// ── 24-hour trend charts ──
function niceStep(range, ticks) {
  const raw = range / ticks, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
}
function drawChart(canvas, series, { dp = 0, unit = '' } = {}) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1, R = D.rem();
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
    ctx.strokeStyle = s.color; ctx.lineWidth = R * 0.22; ctx.lineJoin = 'round';
    ctx.shadowColor = s.color; ctx.shadowBlur = R * 0.6;
    if (s.dash) ctx.setLineDash([R * 0.5, R * 0.35]);
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(X(p.t), Y(p.v)) : ctx.moveTo(X(p.t), Y(p.v)));
    ctx.stroke();
    const last = pts[pts.length - 1];
    ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(X(last.t), Y(last.v), R * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.font = font(1.6); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(last.v.toFixed(dp) + unit, X(last.t) + R * 0.7, Y(last.v));
    ctx.restore();
  }
}
function drawTrends() {
  const h = S.history;
  if (h.length < 6) return;
  const pts = key => h.filter(r => r[key] != null).map(r => ({ t: r.dateutc, v: r[key] }));
  const dew = h.filter(r => r.tempf != null && r.humidity != null).map(r => ({ t: r.dateutc, v: r.dewPoint ?? D.dewPointF(r.tempf, r.humidity) }));
  drawChart($('chartTemp'), [{ pts: dew, color: '#66ddff', dash: true }, { pts: pts('tempf'), color: '#f0b87a' }], { unit: '°' });
  drawChart($('chartBaro'), [{ pts: pts('baromrelin'), color: '#ffdd44' }], { dp: 2 });
  const tr = D.pressureTrend();
  $('baroTrendLbl').textContent = tr ? `${tr.arrow} ${tr.word} (${tr.diff >= 0 ? '+' : ''}${tr.diff.toFixed(2)} IN / 3 HR)` : '';
}

// ══════════════════════════════════════════════════════════════════
// Calendar: month grid with spanning bars + today/tomorrow panel
// ══════════════════════════════════════════════════════════════════
function renderMonth() {
  if (!S.bundle?.events) return;
  const M = D.monthModel(new Date(), 3);
  $('monthTitle').textContent = `${MONTHS_FULL[M.month]} ${M.year}`;
  const cals = S.bundle.calendars || [];
  $('calLegend').innerHTML = cals.length > 1 ? cals.map(c => `<span style="--c:${esc(c.color)}">${esc(c.name)}</span>`).join('') : '';
  $('monthDow').innerHTML = DAYS.map(d => `<div>${d}</div>`).join('');
  // Equal fr tracks: both focus weeks (this + next) get the same large share.
  $('monthWeeks').style.gridTemplateRows = M.weeks.map(wk =>
    wk.focus ? '2.6fr' : wk.past ? '0.35fr' : '0.55fr').join(' ');
  $('monthWeeks').innerHTML = M.weeks.map(wk => {
    let h = '';
    wk.days.forEach((d, i) => {
      const cls = ['wk-cell', !d.inMonth && 'other', d.isToday && 'today', d.isPast && 'past', d.weekend && 'weekend'].filter(Boolean).join(' ');
      h += `<div class="${cls}" style="grid-column:${i + 1};grid-row:1/-1"></div>`;
      const fc = !d.isPast && d.fc ? `<span class="fc">${wxEmoji(d.fc.code)}<b>${num(d.fc.hi)}°</b></span>` : '';
      h += `<div class="wk-num${d.isToday ? ' today' : ''}${d.inMonth ? '' : ' other'}" style="grid-column:${i + 1};grid-row:1">` +
           `<span class="n">${d.date.getDate()}</span>${fc}</div>`;
    });
    for (const b of wk.bars) {
      const c = D.calColor(b.ev);
      h += `<div class="wk-bar${b.contL ? ' contL' : ''}${b.contR ? ' contR' : ''}" style="grid-column:${b.col + 1}/span ${b.span};grid-row:${b.lane + 2};--c:${esc(c)};--cbg:${D.hexRgba(c, 0.32)}">${esc(b.ev.t)}</div>`;
    }
    wk.timed.forEach((evs, i) => {
      const more = wk.hiddenPerCol[i];
      h += `<div class="wk-list" style="grid-column:${i + 1};grid-row:${wk.lanes + 2}">` + evs.map(ev => {
        const t = D.evTime(ev, wk.days[i].date, true), c = esc(D.calColor(ev));
        return ev.d
          ? `<div class="mev allday" style="--c:${c};--cbg:${D.hexRgba(D.calColor(ev), 0.32)}">${esc(ev.t)}</div>`
          : `<div class="mev" style="--c:${c}">${t ? `<span class="tm">${t}</span> ` : ''}${esc(ev.t)}</div>`;
      }).join('') + (more ? `<div class="mev more">+${more} MORE</div>` : '') + '</div>';
    });
    // (repeat(0, …) is invalid CSS, so spell the lane rows out)
    // `.focus` = this week + next week — those rows stay larger as the date moves.
    return `<div class="wk${wk.past ? ' past' : ''}${wk.focus ? ' focus' : ''}" style="grid-template-rows:auto ${'auto '.repeat(wk.lanes)}minmax(0,1fr)">${h}</div>`;
  }).join('');
  document.querySelectorAll('#monthWeeks .wk-list').forEach(l => D.fitList(l, 'mev more'));
  renderMonthSide();
}

function renderMonthSide() {
  const today = D.startOfDay(new Date());
  const block = (day, label) => {
    const evs = D.eventsOn(day), fc = D.forecastFor(day);
    const wx = fc ? `<span class="side-wx">${wxEmoji(fc.code)} <span class="hi">${num(fc.hi)}°</span>/<span class="lo">${num(fc.lo)}°</span></span>` : '';
    const items = evs.map(ev => {
      const t = ev.d ? 'ALL DAY' : D.evTime(ev, day, false) || 'CONT.';
      return `<div class="side-ev" style="--c:${esc(D.calColor(ev))}"><div class="side-tm">${t}</div>` +
             `<div class="side-tt">${esc(ev.t)}${ev.loc ? `<div class="side-loc">${esc(ev.loc.split('\n')[0])}</div>` : ''}</div></div>`;
    }).join('') || '<div class="side-none">NOTHING SCHEDULED</div>';
    return `<div class="side-day"><div class="side-head"><span>${label}</span>${wx}</div><div class="side-list">${items}</div></div>`;
  };
  const nx = D.nextEvent();
  const inTxt = nx ? (nx.mins < 60 ? `${nx.mins} MIN` : `${Math.floor(nx.mins / 60)}H ${D.pad2(nx.mins % 60)}M`) : '';
  $('monthSide').innerHTML =
    block(today, 'TODAY') +
    block(D.addDays(today, 1), 'TOMORROW') +
    (nx ? `<div class="side-next">NEXT UP IN <b>${inTxt}</b><br>${esc(nx.ev.t.toUpperCase())}</div>` : '');
  document.querySelectorAll('#monthSide .side-list').forEach(l => D.fitList(l, 'side-none', n => `+${n} MORE`));
}

function renderUpcoming() {
  if (!S.bundle?.events) return;
  const today = D.startOfDay(new Date());
  let html = '';
  for (let i = 0; i < 7; i++) {
    const day = D.addDays(today, i), evs = D.eventsOn(day), fc = D.forecastFor(day);
    const label = i === 0 ? 'TODAY' : i === 1 ? 'TOMORROW' : `${DAYS[day.getDay()]} ${day.getMonth() + 1}/${day.getDate()}`;
    const wx = fc ? `<span class="wx-emoji">${wxEmoji(fc.code)}</span> <span class="hi">${num(fc.hi)}°</span>` : '';
    const items = evs.map(ev => {
      const t = D.evTime(ev, day, false);
      return `<span class="dotc" style="--c:${esc(D.calColor(ev))}">●</span> ${t ? `<span class="tm">${t}</span> ` : ''}${esc(ev.t)}`;
    }).join('<span class="sep">◆</span>');
    html += `<div class="up-row${i === 0 ? ' today' : ''}"><span class="up-day">${label}</span><span class="up-wx">${wx}</span>` +
      `<span class="up-evs">${items || '<span class="up-none">—</span>'}</span></div>`;
  }
  $('upcomingWrap').innerHTML = html;
}

// ══════════════════════════════════════════════════════════════════
// Photos: crossfading layers; two portraits share the screen
// ══════════════════════════════════════════════════════════════════
let slotIdx = 0, photoTimer = null, front = false, photoErrs = 0;
let photoVisitShown = 0, photoVisitTotal = 2;
function showNextPhoto() {
  const slots = S.photoSlots;
  if (!slots.length) return;
  if (photoVisitShown >= photoVisitTotal) { stopPhotos(); return; }
  const n = slotIdx % slots.length, slot = slots[n];
  slotIdx++;
  photoVisitShown++;
  front = !front;
  const layer = $(front ? 'photoA' : 'photoB'), other = $(front ? 'photoB' : 'photoA');
  const wide = slot.length === 1;
  const urls = slot.map(p => D.photoUrl(p.u, wide ? 1920 : 960, 1080));
  Promise.all(urls.map(u => new Promise((res, rej) => { const i = new Image(); i.onload = res; i.onerror = rej; i.src = u; })))
    .then(() => {
      photoErrs = 0;
      layer.querySelector('.photo-bg').style.backgroundImage = `url("${urls[0]}")`;
      layer.querySelector('.photo-imgs').className = `photo-imgs${wide ? '' : ' pair'}`;
      layer.querySelector('.photo-imgs').innerHTML = urls.map(u => `<img src="${u}" alt="">`).join('');
      layer.classList.add('show'); other.classList.remove('show');
      // Count within this photos visit (always 2), not the whole album.
      $('photoCount').textContent = `${photoVisitShown} / ${photoVisitTotal}`;
      slots[slotIdx % slots.length].forEach(p => (new Image().src = D.photoUrl(p.u, 1920, 1080)));
      if (photoVisitShown >= photoVisitTotal) stopPhotos();
    })
    .catch(() => { if (++photoErrs < Math.min(slots.length, 10)) { photoVisitShown--; showNextPhoto(); } });
}
const startPhotos = () => {
  stopPhotos();
  photoVisitShown = 0;
  photoVisitTotal = Math.max(1, CFG.photosPerVisit || 2);
  showNextPhoto();
  photoTimer = setInterval(showNextPhoto, CFG.photoSecs * 1000);
};
const stopPhotos = () => { clearInterval(photoTimer); photoTimer = null; };

// ── Radar ──
let stopRadarAnim = null;
function startRadar() {
  stopRadar();
  if (!S.radar.length) return;
  let c = $('radarImg').querySelector('canvas');
  if (!c) {
    c = document.createElement('canvas'); c.width = S.radar[0].cv.width; c.height = S.radar[0].cv.height;
    $('radarImg').appendChild(c);
  }
  stopRadarAnim = D.playRadar(c, S.radar, (f, last) => {
    $('radarTime').textContent = `RADAR ${clock12(new Date(f.time))}`;
    $('radarTime').style.color = last ? '#fff' : 'rgba(232,232,232,.55)';
  });
}
const stopRadar = () => { stopRadarAnim?.(); stopRadarAnim = null; };

// ══════════════════════════════════════════════════════════════════
// Slides, ticker, clock, night
// ══════════════════════════════════════════════════════════════════
const LABELS = {
  current: 'Current Conditions', station: 'Station Report', trends: '24-Hour Trends',
  month: 'Family Calendar', upcoming: 'The Week Ahead', photos: 'Photo Album',
  extended: 'Extended Forecast', local: 'Local Forecast', radar: 'Local Radar',
  almanac: 'Almanac', alerts: 'Weather Alerts',
};
function available(id) {
  switch (id) {
    case 'current': return D.current().temp != null;
    case 'station': return !!S.station;
    case 'trends': return S.history.length >= 6;
    case 'month': case 'upcoming': return !!S.bundle?.events;
    case 'photos': return S.photoSlots.length > 0;
    case 'extended': case 'almanac': return !!S.wx;
    case 'local': return !!(S.nwsText || S.wx);
    case 'radar': return S.radar.length > 0;
    case 'alerts': return S.alerts.length > 0;
  }
  return true;
}
const R = D.rotator({
  slides: CFG.slides,
  el: id => document.querySelector(`[data-slide="${id}"]`),
  available,
  onShow(id) {
    $('slideLabel').textContent = LABELS[id] || '';
    if (id === 'photos') startPhotos();
    if (id === 'radar') startRadar();
    if (id === 'trends') safe(drawTrends);
    if (id === 'month') safe(renderMonth);
    if (id === 'upcoming') safe(renderUpcoming);
    updateDots();
  },
  onHide(id) { if (id === 'photos') stopPhotos(); if (id === 'radar') stopRadar(); },
});
function updateDots() {
  const c = $('slideDots');
  if (c.children.length !== R.seq.length) c.innerHTML = R.seq.map(() => '<div class="dot"></div>').join('');
  [...c.children].forEach((d, i) => { d.hidden = !available(R.seq[i].id); d.classList.toggle('active', i === R.index); });
}

let tickerHtml = '';
function buildTicker() {
  const items = D.tickerItems();
  const one = items.map(i => `<span class="ticker-text ${i.kind || ''}">${esc(i.text)}</span><span class="ticker-sep">◆</span>`).join('');
  const bar = $('bottomBar');
  bar.classList.toggle('alert-warning', S.alerts.some(a => a.sev === 'warning'));
  bar.classList.toggle('alert-watch', !S.alerts.some(a => a.sev === 'warning') && S.alerts.some(a => a.sev === 'watch'));
  if (one + one === tickerHtml) return;
  tickerHtml = one + one;
  const track = $('tickerTrack');
  track.innerHTML = tickerHtml;
  requestAnimationFrame(() => track.style.setProperty('--dur', `${Math.max(20, track.scrollWidth / 2 / (D.rem() * 7))}s`));
}

let nightOn = false;
D.on('tick', now => {
  $('clock').textContent = clock12(now, true);
  $('dateDisplay').textContent = `${DAYS[now.getDay()]} ${MONTHS[now.getMonth()]} ${now.getDate()}`;
  const night = D.isNight(now);
  if (night !== nightOn) {
    nightOn = night; $('night').hidden = !night;
    if (night) { stopPhotos(); stopRadar(); R.stop(); } else if (R.index >= 0) R.go(0);
  }
  if (night) {
    $('nightTime').textContent = clock12(now);
    $('nightDate').textContent = `${DAYS[now.getDay()]} ${MONTHS[now.getMonth()]} ${now.getDate()}`;
    const c = D.current(), nx = D.nextEvent();
    $('nightTemp').textContent = c.temp != null ? `${num(c.temp)}°F` : '';
    $('nightNext').textContent = nx ? `${nx.when} · ${nx.ev.t.toUpperCase()}` : '';
  }
  const hr = now.getHours();
  $('bgTimeshift').className = 'bg-timeshift ' + (hr >= 5 && hr < 8 ? 'dawn' : hr >= 8 && hr < 17 ? 'day' : hr >= 17 && hr < 20 ? 'dusk' : 'night');
});

let toastT = null;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 1500);
}

// ── wiring ──
const renderWeather = () => {
  [renderHeaderTemp, renderCurrent, renderStation, renderExtended, renderAlmanac, renderUpcoming].forEach(safe);
  $('forecastText').textContent = D.localForecastText();
  buildTicker(); updateDots();
};
D.on('weather', renderWeather);
D.on('history', () => { safe(drawTrends); renderWeather(); });
D.on('nws', () => { $('forecastText').textContent = D.localForecastText(); updateDots(); });
D.on('alerts', () => { safe(renderAlerts); buildTicker(); updateDots(); });
D.on('radar', () => { updateDots(); if (R.active === 'radar') startRadar(); });
D.on('bundle', () => { safe(renderMonth); safe(renderUpcoming); buildTicker(); updateDots(); });

(async function init() {
  document.querySelectorAll('[data-logo]').forEach(el => (el.textContent = CFG.logoText));
  // Holiday accents: logo Santa hat, header lights, snowflakes. Toggle via CFG.holidayDecor.
  if (CFG.holidayDecor) {
    document.body.classList.add('holiday');
    const hatSvg =
      '<svg class="santa-hat" viewBox="0 0 48 34" aria-hidden="true">' +
      '<path fill="#c62828" d="M36 24 L22 3 L8 23 Z"/>' +
      '<ellipse cx="22" cy="4.2" rx="4.2" ry="3.8" fill="#f5f5f7"/>' +
      '<rect x="4" y="22" width="38" height="8" rx="4" fill="#f5f5f7"/>' +
      '</svg>';
    // Perch on the top-left corner of every logo (header + loading).
    document.querySelectorAll('.logo').forEach(logo => {
      if (!logo.querySelector('.santa-hat')) logo.insertAdjacentHTML('beforeend', hatSvg);
    });
    // Repeat a few draped hanging sections across the header (not one stretched string).
    const header = document.querySelector('.header');
    if (header && !header.querySelector('.xmas-lights')) {
      const colors = ['#e05555', '#3dba6a', '#f0c040', '#5a9be8'];
      const sections = 3;
      const n = 9; // dense within each section — same drape look as before
      const wireY = t => 0.25 + Math.sin(t * Math.PI) * 1.7 + Math.sin(t * Math.PI * 2) * 0.45;
      let html = '';
      for (let s = 0; s < sections; s++) {
        let bulbs = '', pts = [];
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          const x = 2 + t * 96;
          const y = wireY(t);
          pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
          const c = colors[(i + s) % colors.length];
          bulbs += `<g class="xmas-bulb">` +
            `<circle cx="${x.toFixed(2)}" cy="${(y + 1.25).toFixed(2)}" r="1.15" fill="${c}"/>` +
            `<rect x="${(x - 0.45).toFixed(2)}" y="${(y + 0.15).toFixed(2)}" width="0.9" height="0.55" rx="0.15" fill="#3a3a48"/>` +
            `</g>`;
        }
        const left = (s * (100 / sections)).toFixed(3);
        const width = (100 / sections).toFixed(3);
        html += `<svg class="xmas-lights" data-sec="${s}" style="left:${left}%;width:${width}%" ` +
          `viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">` +
          `<polyline class="xmas-wire" points="${pts.join(' ')}" fill="none" stroke="#2a2a3a" stroke-width="0.32" stroke-linecap="round" stroke-linejoin="round"/>` +
          bulbs +
          `</svg>`;
      }
      header.insertAdjacentHTML('afterbegin', html);
      // Dim one random bulb at a time, at random intervals.
      const bulbs = [...header.querySelectorAll('.xmas-bulb')];
      bulbs.forEach(b => b.addEventListener('animationend', () => b.classList.remove('blink')));
      (function twinkle() {
        bulbs[Math.floor(Math.random() * bulbs.length)].classList.add('blink');
        setTimeout(twinkle, 150 + Math.random() * 600);
      })();
    }
    // Santa and his reindeer cross the radar map each time that slide shows.
    const deer = (x, y, nose) => `<g transform="translate(${x} ${y})" stroke-linecap="round" stroke-linejoin="round">` +
      '<g fill="none" stroke="#7a4a26" stroke-width="2.2">' +
      '<path class="leg-f" d="M23 22L30 28L35 26M21 23L26 31L31 31"/><path class="leg-b" d="M8 22L3 29L-2 28M10 23L6 31L1 32"/></g>' +
      '<path d="M30 6L27-2M28.6 2L24 0M32 5.5L34-2M32.8 2L37 0" fill="none" stroke="#f0d9a8" stroke-width="1.5"/>' +
      '<g fill="#a5683a"><path d="M6 19L1 14L7 15Z"/><ellipse cx="16" cy="19.5" rx="11.5" ry="5.6"/><path d="M21 17L29 7L34 11L27 22Z"/>' +
      '<ellipse cx="33.5" cy="8.8" rx="5.2" ry="3.1" transform="rotate(14 33.5 8.8)"/></g>' +
      `<path d="M22.5 15.5L27.5 22" stroke="#e03c3c" stroke-width="2"/><circle cx="33" cy="7.8" r=".8" fill="#1a1020"/>` +
      `<circle cx="38.4" cy="10.2" r="${nose ? 2 : 1.3}" fill="${nose ? '#ff3b30' : '#2a1a14'}"/></g>`;
    document.querySelector('.radar-wrap')?.insertAdjacentHTML('beforeend',
      '<div class="santa-fly" aria-hidden="true"><svg viewBox="0 0 212 60">' +
      '<path d="M42 28Q66 38 88 32L132 28L176 24" fill="none" stroke="#f0c040" stroke-width="1"/>' +
      '<g transform="translate(3 15)" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 39H42Q51 39 49 31M14 32V39M35 32V39" fill="none" stroke="#f0c040" stroke-width="2"/>' +
      '<path d="M8 20Q3 6 12 3L15 0L18 3Q25 8 20 21Z" fill="#3f8a55"/>' +
      '<ellipse cx="28" cy="15" rx="7.5" ry="9" fill="#d32f2f"/><path d="M30 11L39 13" stroke="#d32f2f" stroke-width="4"/><circle cx="40" cy="13" r="2.2" fill="#f5f5f7"/>' +
      '<circle cx="29" cy="3" r="4.4" fill="#f2c39b"/><path d="M25 4Q30 6 33.6 3.6Q34 11 29 12Q24 10 25 4Z" fill="#f5f5f7"/>' +
      '<path d="M24.5 0L18-7Q28-10 33.4-.6Z" fill="#d32f2f"/><path d="M24.5.4L33.4-.4" stroke="#f5f5f7" stroke-width="2.6"/><circle cx="18" cy="-6.5" r="2.2" fill="#f5f5f7"/>' +
      '<path d="M4 14Q2 7 8 8Q10 20 20 20H35Q41 20 42 13Q48 14 45 23Q43 33 33 33H14Q5 31 4 14Z" fill="#b71c1c" stroke="#f0c040" stroke-width="1.2"/></g>' +
      deer(74, 17) + deer(118, 13) + deer(162, 9, true) + '</svg></div>');
  }
  // pinAt < 0.5 keeps Clover higher; zoom 7 (was 8) so northern GA / AL fit below.
  const ok = await D.start({ radar: { W: 1824, H: 860, zoom: 7, basemap: 'terrain', tint: 'rgba(20,12,50,0.28)', pinAt: 0.22 } });
  $('loadingScreen').classList.add('hidden');
  if (!ok) return;
  $('app').classList.add('ready');
  $('night').addEventListener('pointerup', () => D.wake());
  D.tapZones($('app'), {
    next: () => { R.go(1); toast('NEXT ▶'); },
    prev: () => { R.go(-1); toast('◀ BACK'); },
    toggle: () => { R.setPaused(!R.paused); $('pauseBadge').hidden = !R.paused; toast(R.paused ? '❚❚ PAUSED' : '▶ RESUMED'); },
  });
  window.addEventListener('resize', () => { safe(drawTrends); safe(renderMonth); });
  document.fonts?.ready.then(() => { safe(renderMonth); safe(drawTrends); tickerHtml = ''; buildTicker(); });
  setInterval(buildTicker, 60e3);
  R.start();
})();
