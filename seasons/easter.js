'use strict';
/* Easter: painted eggs, a basket and a bunny in a hurry. */
Seasons.define('easter', kit => {
  const { m, g, p, c, e, at, until, isDay } = kit;
  const PINK = '#f3a6c0', BLUE = '#8fc3e8', YELLOW = '#f8dc6e', MINT = '#9ed8b4', LILAC = '#c4a8e4', GRASS = '#6fae52', PLUM = '#7a4fa0';
  const eggs = [m.egg(PINK, '#fff', YELLOW), m.egg(BLUE, YELLOW, '#fff'), m.egg(YELLOW, PINK, MINT), m.egg(MINT, '#fff', LILAC), m.egg(LILAC, YELLOW, PINK)];
  const run = g(c(18, 50, 8, '#fff') + e(48, 46, 30, 20, '#fbf7f2') + p('M28 58Q18 74 34 76H48Q44 62 38 56M66 60Q70 74 80 76H88Q86 64 76 56', '#fbf7f2') + c(86, 28, 15, '#fbf7f2') +
    e(72, 4, 5, 17, '#fbf7f2', 'transform="rotate(-32 72 4)"') + e(84, 2, 5, 17, '#fbf7f2', 'transform="rotate(-14 84 2)"') + e(84, 3, 2, 11, PINK, 'stroke="none" transform="rotate(-14 84 3)"') + c(91, 25, 2, '#1c1814') + p('M99 29L103 30L100 33Z', '#f08aa0') + p('M94 34L82 38M95 36L86 43', 'none', 'stroke-width="1"')) +
    at(10, 20, .5, eggs[1], 20);
  return kit.dress({
    corner: m.bunny('#fff'), photo: eggs[4], topper: eggs[0], stripe: [LILAC, YELLOW], accent: PLUM,
    garland: eggs, ring: [m.flower(PINK), m.leaf(GRASS), m.flower(YELLOW, '#e88b3a'), m.leaf(MINT), m.flower(LILAC), m.leaf(GRASS)], hoop: '#c79a5e',
    hang: eggs, fall: [m.flower(PINK), m.flower(LILAC)], fallOpacity: .26,
    side: g(p('M40 214Q100 60 160 214', 'none', 'stroke="#1c1814" stroke-width="13"') + p('M40 214Q100 60 160 214', 'none', 'stroke="#d2a463" stroke-width="9"')) + at(100, 158, 2.3, m.bunny('#fff')) +
      [[48, 212], [78, 208], [124, 208], [154, 212]].map(([x, y], i) => at(x, y, 1.25, eggs[i], (i - 1.5) * 10)).join('') +
      p('M22 222Q30 206 38 222Q46 204 54 222Q62 206 70 222Q78 204 86 222Q94 206 102 222Q110 204 118 222Q126 206 134 222Q142 204 150 222Q158 206 166 222Q172 206 178 222Z', GRASS) +
      p('M22 222H178L162 310H38Z', '#d9ae6e', 'stroke-width="2.4"') + p('M26 244H174M30 266H170M34 288H166M58 222L64 310M88 222L90 310M112 222L110 310M142 222L136 310', 'none', 'stroke-width="1.4"') + at(100, 262, 1.25, m.flower('#fff')),
    flyer: { w: 110, h: 80, rem: 13, svg: run, gait: 'hop' },
    panel: { icon: eggs[4], kicker: 'Happy', title: 'Easter', note: d => until(d, 'easter', x => x, 'The hunt is on') },
    mark: d => isDay(d, 'easter') && eggs[4],
    greeting: d => until(d, 'easter', x => `EASTER: ${x.toUpperCase()}`, 'HAPPY EASTER!'),
  });
});
