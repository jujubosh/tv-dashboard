'use strict';
/* Auburn football game days. Games are the `games` list in config.js. */
Seasons.define('auburn', kit => {
  const { m, g, p, c, e, at, text } = kit;
  const ORANGE = '#e8641b', NAVY = '#0c2340', WHITE = '#fff';
  const games = window.DASH_CONFIG.games || [], key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const on = d => games.find(x => x.date === key(d)), game = d => on(d) || games.find(x => x.date > key(d)) || {};
  const ball = m.football(), pennant = (f, b) => g(p('M-20-22V24', 'none', 'stroke-width="2.6"') + p('M-20-20L23-6L-20 8Z', f) + p('M-20-20L-12-17.4V5.4L-20 8Z', b));
  const sign = g(`<rect x="-25" y="-19" width="50" height="38" rx="4" fill="${NAVY}"/><rect x="-22" y="-16" width="44" height="32" rx="2" fill="none" stroke="${ORANGE}" stroke-width="1.4"/>` + text(0, -1.5, 11.5, 'WAR', WHITE) + text(0, 11, 11.5, 'EAGLE', WHITE));
  const eagle = g(p('M22 46L-4 38L2 48L-6 56L24 58Z', WHITE) + p('M16 44Q40 30 76 36Q92 38 100 32Q96 56 66 62Q36 66 16 54Z', NAVY) + `<g class="flap">${p('M44 42Q26 6 52-22Q56-12 64-18Q64-8 73-11Q72 0 81-1Q80 20 74 40Z', '#16365f')}${p('M52 34Q46 12 56-8M62 34Q60 14 67-4M70 34Q72 18 76 6', 'none', `stroke="${ORANGE}" stroke-width="2"`)}</g>` +
    p('M86 38Q88 22 102 22Q116 23 116 33Q110 38 104 38Q98 46 86 38Z', WHITE) + p('M114 27Q126 28 124 39Q118 35 113 36Z', '#f2b632') + c(108, 29, 1.7, '#1c1814') + p('M60 60L64 70M68 60L74 69', 'none', 'stroke="#f2b632" stroke-width="3"'));
  const big = (x, y, r, f, b, w) => at(x, y, 1, p('M0-34V96', 'none', 'stroke-width="4"') + p('M0-32L78-6L0 20Z', f, 'stroke-width="2"') + p('M0-32L11-28V16L0 20Z', b) + text(33, 0, 13, w, WHITE), r);
  return kit.dress({
    corner: ball, photo: m.paw(ORANGE), topper: m.paw(ORANGE), stripe: [ORANGE, NAVY], accent: ORANGE, garland: [pennant(ORANGE, NAVY), ball, pennant(NAVY, ORANGE), m.paw(ORANGE)],
    ring: [ball, m.paw(NAVY), m.star('#fff'), m.paw(NAVY)], hoop: ORANGE, hang: [m.paw(ORANGE), ball, sign, ball, m.paw(NAVY)],
    fall: [m.paw(ORANGE), m.paw(NAVY)], fallOpacity: .14,
    side: p('M100 306V206M40 206H160M40 206V44M160 206V44', 'none', 'stroke="#1c1814" stroke-width="11"') + p('M100 306V206M40 206H160M40 206V44M160 206V44', 'none', 'stroke="#f2c53a" stroke-width="7"') + p('M100 306V250', 'none', `stroke="${NAVY}" stroke-width="13"`) +
      p('M20 236Q58 160 92 112', 'none', 'stroke="#9aa3ad" stroke-width="2.4" stroke-dasharray="3 8"') + at(106, 96, 1.8, ball, -38) + big(14, 214, -6, ORANGE, NAVY, 'WAR') + big(120, 214, 5, NAVY, ORANGE, 'EAGLE') + p('M4 311H196', 'none', 'stroke="#4f8a4a" stroke-width="6"'),
    flyer: { w: 130, h: 80, rem: 20, svg: eagle },
    panel: { icon: ball, kicker: 'Auburn', title: 'War Eagle!' }, mark: d => on(d) && ball,
    greeting: d => { const x = on(d); return x ? `WAR EAGLE! AUBURN ${x.vs.toUpperCase()}${x.time ? ` AT ${x.time}` : ''}` : 'WAR EAGLE!'; },
  }, d => { const x = game(d); return { title: x.vs, note: [x.time, x.where].filter(Boolean).join(' · ') }; });
});
