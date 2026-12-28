'use strict';
/* Seasonal skins for the main (ink) and archived v1 (90s) dashboards.

   config.js decides WHEN (CFG.seasons: id + from/to dates); the files here
   decide WHAT. Outside every date range both pages wear their normal look.
   The skin changes by itself at midnight, no reload needed.
   Preview any skin on any day with ?season=<id>, or ?season=off.

   A skin is Seasons.define('id', kit => ({ ... })) with any of:
     art       drawings (SVG strings) for the standard slots, placed by
               ink.css / tv.css: corner, title, ring, topper, side, photo,
               hang1 … hang5. <html> gets has-<slot> for each one given.
     vars      other CSS variables (--stripe-a, --stripe-b, --greet, …)
     add       [[selector, position, html], …] extra elements
     dayMark   date => html beside a calendar day number
     greeting  date => ticker text
     tick      date => runs every second
     keepLit   date => true to hold off night mode
     hold      date => slide id to stay on instead of rotating
   kit.look holds the page's own colors, so one skin can suit both. */
(function () {
  const CFG = window.DASH_CONFIG || {}, forced = new URLSearchParams(location.search).get('season');
  const root = document.documentElement, defs = {};
  let id = null, skin = null, undo = [];

  // The page says which look it has: <html data-look="ink"> or "tv".
  // (<html data-mode="dark"> turns ink into inkdark.)
  //   INK outlines shapes · LINE is for bare lines on the background · FACE is a blank area
  const LOOKS = {
    ink: { dark: false, INK: '#1c1814', LINE: '#1c1814', FACE: '#fdfdfd', backdrop: '.paper' },
    // Dark mode: the drawings keep their ink outlines and get a chalk edge around them.
    inkdark: { dark: true, halo: '#efe7d6', INK: '#1c1814', LINE: '#efe7d6', FACE: '#1c1916', backdrop: '.paper' },
    tv: { dark: true, INK: '#140a30', LINE: '#f0d9a8', FACE: '#2a2170', backdrop: '.bg-timeshift' },
  };
  const look = LOOKS[root.dataset.look + (root.dataset.mode || '')] || LOOKS[root.dataset.look] || LOOKS.ink, { INK } = look;
  const kit = {
    look, INK,
    svg: (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${look.halo
      ? `<filter id="chalk" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feMorphology in="SourceAlpha" operator="dilate" radius="1.1"/><feComposite in2="SourceAlpha" operator="over"/><feColorMatrix values="0 0 0 0 .94 0 0 0 0 .91 0 0 0 0 .84 0 0 0 1 0"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#chalk)">${body}</g>`
      : body}</svg>`,
    // Same "random" numbers every load, so the drawings never change.
    rng: (seed = 7) => () => (seed = seed * 16807 % 2147483647) / 2147483647,
    star(cx, cy, r, fill, inner = .42) {
      const p = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r;
        return `${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`;
      });
      return `<polygon points="${p.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.4"/>`;
    },
    // Libre Franklin has no even-width numerals, so ticking digits each get a fixed slot.
    digits: s => s.replace(/\d/g, '<span class="dg">$&</span>'),
    // Garland along the top edge. piece(i, x, y, tilt) draws one hanging item.
    garland(piece, { swags = 6, per = 7 } = {}) {
      const W = 1920, w = W / swags;
      let wire = 'M0 2', items = '';
      for (let s = 0; s < swags; s++) {
        wire += `Q${(s + .5) * w} 34 ${(s + 1) * w} 2`;
        for (let i = 0; i < per; i++) {
          const t = (i + .5) / per;
          items += piece(s * per + i, ((s + t) * w).toFixed(1), (2 + 64 * t * (1 - t)).toFixed(1), ((.5 - t) * 24).toFixed(0));
        }
      }
      return ['.header', 'afterbegin', `<svg class="garland" viewBox="0 0 ${W} 50" aria-hidden="true"><path d="${wire}" fill="none" stroke="${look.LINE}" stroke-width="2"/>${items}</svg>`];
    },
    // Things drifting down behind the type. piece(i) returns the inside of a 44×44 svg centred on 0,0.
    falling(piece, { count = 10, min = 1.3, max = 3, seed = 31 } = {}) {
      const rnd = kit.rng(seed);
      return [look.backdrop, 'afterend', '<div class="falling" aria-hidden="true">' + Array.from({ length: count }, (_, i) => {
        const dur = 26 + rnd() * 26;
        return `<svg viewBox="-22 -22 44 44" style="left:${((i + rnd() * .5) * 98 / count).toFixed(1)}%;width:${(min + rnd() * (max - min)).toFixed(2)}rem;` +
          `animation-duration:${dur.toFixed(0)}s;animation-delay:-${(rnd() * dur).toFixed(0)}s">${piece(i)}</svg>`;
      }).join('') + '</div>'];
    },
  };
  // One firework centred on x,y: streaks with a dot at each tip.
  kit.burst = function (x, y, r, a, b, rays = 14, hole = .25) {
    let s = '';
    for (let i = 0; i < rays; i++) {
      const t = i / rays * Math.PI * 2, long = i % 2 ? .72 : 1, c = i % 2 ? b : a;
      const px = q => (x + Math.cos(t) * r * q).toFixed(1), py = q => (y + Math.sin(t) * r * q).toFixed(1);
      s += `<path d="M${px(hole)} ${py(hole)}L${px(long * .86)} ${py(long * .86)}" stroke="${INK}" stroke-width="${(r * .085).toFixed(1)}"/>` +
        `<path d="M${px(hole)} ${py(hole)}L${px(long * .86)} ${py(long * .86)}" stroke="${c}" stroke-width="${(r * .05).toFixed(1)}"/>` +
        `<circle cx="${px(long)}" cy="${py(long)}" r="${(r * .06).toFixed(1)}" fill="${c}" stroke="${INK}" stroke-width="${(r * .018).toFixed(2)}"/>`;
    }
    return s;
  };
  // A sky of them, going off in turn. pairs: five [color, color].
  kit.fireworks = (pairs, cls = '') => `<div class="fireworks ${cls}" aria-hidden="true">` +
    [[8, 10, 15, 0], [40, 5, 19, 1.6], [72, 12, 16, 3], [24, 36, 13, 4.2], [60, 42, 14, 5]].map(([l, t, w, d], i) =>
      `<svg viewBox="0 0 200 200" stroke-linecap="round" style="left:${l}%;top:${t}%;width:${w}rem;animation-delay:${d}s">${kit.burst(100, 100, 90, ...pairs[i], 18)}</svg>`).join('') + '</div>';

  /* A date rule, as 'YYYY-MM-DD' in the given year:
       '02-14'        the same day every year
       '2026-12-27'   that day only
       'easter-10'    ten days before Easter
       '11/thu/4+1'   the day after the 4th Thursday of November ('05/mon/-1' = last Monday) */
  const pad = n => String(n).padStart(2, '0');
  function day(rule, year) {
    if (/^\d{4}-/.test(rule)) return rule;
    if (/^\d\d-\d\d$/.test(rule)) return `${year}-${rule}`;
    const r = /^(?:(easter)|(\d\d)\/(\w{3})\/(-1|\d))([+-]\d+)?$/.exec(rule);
    if (!r) { console.error('Bad season date:', rule); return ''; }
    let d;
    if (r[1]) {   // Gregorian Easter
      const a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
      const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, k = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
      d = new Date(Date.UTC(year, Math.floor(k / 31) - 1, k % 31 + 1));
    } else {
      const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(r[3]), last = r[4] === '-1';
      d = new Date(Date.UTC(year, r[2] - (last ? 0 : 1), last ? 0 : 1));
      d.setUTCDate(d.getUTCDate() + (last ? -((d.getUTCDay() - wd + 7) % 7) : (wd - d.getUTCDay() + 7) % 7 + 7 * (r[4] - 1)));
    }
    d.setUTCDate(d.getUTCDate() + Number(r[5] || 0));
    return d.toISOString().slice(0, 10);
  }
  // First match wins, so holidays are listed above the longer seasons. An entry
  // has from/to (both days included; may run past New Year) or days: the name of
  // a config list whose entries have a date.
  function pick(d) {
    if (forced) return defs[forced] ? forced : null;
    const y = d.getFullYear(), k = `${y}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return (CFG.seasons || []).find(s => {
      if (!defs[s.id]) return false;
      if (s.days) return (CFG[s.days] || []).some(x => x.date === k);
      const from = day(s.from, y), to = day(s.to, y);
      return from <= to ? k >= from && k <= to : k >= from || k <= to;
    })?.id || null;
  }
  // Same hue, lifted to a lightness that reads on black.
  const lighten = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
    const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const sat = !d ? 0 : d / (1 - Math.abs(2 * l - 1));
    return `hsl(${Math.round(h * 60)}, ${Math.round(Math.min(.85, Math.max(sat, .5)) * 100)}%, ${Math.round(Math.max(l, .68) * 100)}%)`;
  };
  function mount(next) {
    undo.forEach(fn => fn());
    undo = []; skin = null; id = next;
    if (!next) return;
    skin = defs[next](kit);
    const classes = ['season', `season-${next}`, ...Object.keys(skin.art || {}).map(k => `has-${k}`)];
    root.classList.add(...classes);
    undo.push(() => root.classList.remove(...classes));
    const vars = { ...skin.vars };
    for (const [k, s] of Object.entries(skin.art || {})) vars[`--art-${k}`] = `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
    // Skin accents are mixed for white paper; lift them to read on black.
    if (look.halo) for (const k of ['--red', '--greet', '--accent']) if (vars[k]) vars[k] = lighten(vars[k]);
    for (const [k, v] of Object.entries(vars)) { root.style.setProperty(k, v); undo.push(() => root.style.removeProperty(k)); }
    for (const [sel, pos, html] of skin.add || []) {
      const t = document.createElement('template');
      t.innerHTML = html;
      const els = [...t.content.children];
      const at = document.querySelector(sel);
      if (!at) continue;
      ({ afterbegin: () => at.prepend(...els), beforeend: () => at.append(...els), afterend: () => at.after(...els) })[pos]();
      undo.push(() => els.forEach(e => e.remove()));
    }
    // Header pieces marked .blinker dim one at a time.
    const lights = [...document.querySelectorAll('.header .blinker')];
    if (lights.length) {
      lights.forEach(b => b.addEventListener('animationend', () => b.classList.remove('blink')));
      const t = setInterval(() => lights[Math.floor(Math.random() * lights.length)].classList.add('blink'), 450);
      undo.push(() => clearInterval(t));
    }
  }

  window.Seasons = {
    define: (name, make) => (defs[name] = make),
    pick, kit, day,
    get id() { return id; },
    // Call every second. True when the skin just changed and the page should re-render.
    update(now) {
      const next = pick(now), changed = next !== id;
      if (changed) mount(next);
      skin?.tick?.(now);
      return changed;
    },
    keepLit: d => !!skin?.keepLit?.(d),
    hold: d => skin?.hold?.(d),
    dayMark: d => skin?.dayMark?.(d) || '',
    greeting: () => skin?.greeting?.(new Date()) || '',
  };
})();
