'use strict';
/* Summer, and Father's Day in June. */
(() => {
  const make = dad => kit => {
    const { m, g, p, c, e, at, plane, until, isDay } = kit;
    const SUN = '#f8c63a', CORAL = '#f0705a', AQUA = '#3fb3c4', LIME = '#9ccb58', NAVY = '#27406f', TAN = '#d9a86a', DAD = '06/sun/3';
    const ball = g(c(0, 0, 20, '#fff') + p('M0 0Q-12-6-14-14A20 20 0 0 1 4-19.6Q6-8 0 0Z', CORAL) + p('M0 0Q10-4 18-8A20 20 0 0 1 14 14Q6 8 0 0Z', AQUA) + p('M0 0Q-2 12-6 19A20 20 0 0 1-20 2Q-10-2 0 0Z', SUN) + c(0, 0, 20, 'none'));
    const palm = at(0, 0, 1, m.leaf(LIME));
    const beach = at(38, 52, 1.7, m.sun(SUN, '#f39a2d')) + p('M112 96L126 306', 'none', 'stroke="#1c1814" stroke-width="7"') + p('M112 96L126 306', 'none', 'stroke="#fff" stroke-width="4"') +
      p('M22 142Q46 62 112 72Q176 66 196 126Q184 116 170 124Q156 112 140 122Q124 112 108 126Q92 116 76 130Q60 122 46 138Q34 130 22 142Z', CORAL, 'stroke-width="2.4"') + p('M112 72Q88 82 76 130Q92 116 108 126Q124 112 140 122Q138 86 112 72Z', '#fff') +
      `<rect x="22" y="258" width="72" height="50" rx="5" fill="${AQUA}" stroke-width="2.4"/><rect x="18" y="246" width="80" height="16" rx="5" fill="#fff" stroke-width="2.4"/>` + p('M36 246Q58 222 80 246', 'none', 'stroke-width="3"') + at(162, 284, 1.2, ball) + p('M4 311Q50 302 100 309T196 307', 'none', 'stroke="#d9a86a" stroke-width="7"');
    const grill = p('M70 108Q58 92 70 78T68 44M100 104Q88 86 100 70T98 32M130 108Q118 92 130 78T128 48', 'none', 'stroke="#9aa3ad" stroke-width="4"') +
      p('M62 214L38 308M138 214L162 308M46 276H154', 'none', 'stroke-width="6"') + c(158, 300, 10, '#444') + p('M28 156H172Q168 222 100 222Q32 222 28 156Z', CORAL, 'stroke-width="2.4"') + `<rect x="22" y="148" width="156" height="10" rx="4" fill="#444"/>` +
      [[56, 138], [100, 138], [144, 138]].map(([x, y]) => `<rect x="${x - 17}" y="${y - 6}" width="34" height="13" rx="6.5" fill="#8a4a24"/>` + p(`M${x - 9}-0`.replace('-0', ' ' + (y - 5)) + `l5 11M${x + 2} ${y - 5}l5 11`, 'none')).join('') + p('M40 172Q48 200 76 210', 'none', 'stroke="#fff" stroke-width="3"') + p('M4 311H196', 'none', 'stroke-width="2"');
    return kit.dress({
      corner: dad ? m.tie(NAVY, SUN) : m.sun(SUN, '#f39a2d'), photo: ball, topper: dad ? m.mug(CORAL) : m.icepop(CORAL, SUN), stripe: dad ? [NAVY, TAN] : [AQUA, SUN], accent: dad ? NAVY : '#1f7f92',
      garland: dad ? [m.tie(NAVY, SUN), m.tie(CORAL, '#fff'), m.tie(AQUA, NAVY)] : [m.sun(SUN, '#f39a2d'), ball, m.icepop(CORAL, SUN), m.icepop(AQUA, LIME)], garlandS: .58,
      ring: dad ? [m.star(SUN), m.star(CORAL), m.star(AQUA)] : [m.flower(CORAL), palm, m.flower(SUN, CORAL), palm, m.flower('#fff'), palm], hoop: dad ? NAVY : LIME,
      hang: dad ? [m.tie(NAVY, SUN), m.mug(CORAL), m.tag('DAD', NAVY), m.mug(AQUA), m.tie(CORAL, '#fff')] : [m.icepop(CORAL, SUN), ball, m.sun(SUN, '#f39a2d'), ball, m.icepop(AQUA, LIME)],
      fall: null, side: dad ? grill : beach, flyer: plane(dad ? 'HAPPY FATHER’S DAY' : 'HELLO, SUMMER!', dad ? NAVY : CORAL, dad ? CORAL : '#1f7f92'),
      panel: dad ? { icon: m.mug(CORAL), kicker: 'Happy', title: 'Father’s Day', note: d => until(d, DAD, x => x, 'World’s best, no contest') }
        : { icon: m.sun(SUN, '#f39a2d'), kicker: 'Hello,', title: 'Summer', note: () => 'Sunscreen first' },
      mark: d => isDay(d, DAD) && m.tie(NAVY, SUN),
      greeting: dad ? d => until(d, DAD, x => `FATHER'S DAY: ${x.toUpperCase()}`, "HAPPY FATHER'S DAY!") : () => 'HELLO, SUMMER!',
    });
  };
  Seasons.define('summer', make(false));
  Seasons.define('fathersday', make(true));
})();
