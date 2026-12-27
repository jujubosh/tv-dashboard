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
  //   INK outlines shapes · LINE is for bare lines on the background · FACE is a blank area
  const LOOKS = {
    ink: { dark: false, INK: '#1c1814', LINE: '#1c1814', FACE: '#fdfdfd', backdrop: '.paper' },
    tv: { dark: true, INK: '#140a30', LINE: '#f0d9a8', FACE: '#2a2170', backdrop: '.bg-timeshift' },
  };
  const look = LOOKS[root.dataset.look] || LOOKS.ink, { INK } = look;
  const kit = {
    look, INK,
    svg: (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`,
    // Same "random" numbers every load, so the drawings never change.
    rng: (seed = 7) => () => (seed = seed * 16807 % 2147483647) / 2147483647,
    star(cx, cy, r, fill, inner = .42) {
      const p = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r;
        return `${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`;
      });
      return `<polygon points="${p.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.4"/>`;
    },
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

  // from/to are 'MM-DD' (every year; may run past New Year) or 'YYYY-MM-DD' (once). Both days included.
  function pick(d) {
    if (forced) return defs[forced] ? forced : null;
    const p = n => String(n).padStart(2, '0'), md = `${p(d.getMonth() + 1)}-${p(d.getDate())}`, ymd = `${d.getFullYear()}-${md}`;
    const hit = (CFG.seasons || []).find(s => {
      const k = s.from.length > 5 ? ymd : md;
      return s.from <= s.to ? k >= s.from && k <= s.to : k >= s.from || k <= s.to;
    });
    return hit && defs[hit.id] ? hit.id : null;
  }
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
    pick,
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
