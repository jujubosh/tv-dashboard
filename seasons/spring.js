'use strict';
/* Spring, and Mother's Day in the middle of it. */
(() => {
  const make = mom => kit => {
    const { m, g, p, c, e, at, vase, until, isDay } = kit;
    const PINK = '#ee8fb0', YELLOW = '#f6cf4a', LILAC = '#a98ad6', CORAL = '#ee7a5a', GRASS = '#5fa04e', SKY = '#7db8e2', ACC = mom ? '#b8386f' : '#3f7d3a', MOM = '05/sun/2';
    const flutter = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) rotate(18) scale(${s})"><g class="flap">${m.butterfly(a, b)}</g></g>`;
    const stem = (x, y, b, s) => p(`M${x} 306Q${x - 6} ${(306 + y) / 2} ${x} ${y}`, 'none', 'stroke="#1c1814" stroke-width="6"') + p(`M${x} 306Q${x - 6} ${(306 + y) / 2} ${x} ${y}`, 'none', `stroke="${GRASS}" stroke-width="3.6"`) +
      at(x - 14, 264, .9, m.leaf(GRASS), -48) + at(x + 11, 238, .8, m.leaf('#7fbf62'), 48) + at(x, y, s, b);
    const garden = at(158, 40, 1.1, m.butterfly(CORAL, YELLOW), 14) + at(34, 78, .8, m.butterfly(SKY, LILAC), -12) + stem(50, 158, m.flower(PINK), 1.5) + stem(152, 142, m.flower(LILAC), 1.5) + stem(100, 96, m.flower(YELLOW, '#8a5a34', 9), 2.1) +
      p('M4 311Q8 290 14 306Q20 286 28 306Q36 290 44 306Q52 286 60 306Q70 288 78 306Q88 288 96 306Q106 286 114 306Q124 290 132 306Q142 286 150 306Q160 290 168 306Q178 288 186 306Q192 292 196 311Z', GRASS);
    return kit.dress({
      corner: m.flower(PINK), photo: m.flower(LILAC), topper: m.butterfly(CORAL, YELLOW), stripe: mom ? [PINK, '#fff'] : [GRASS, YELLOW], accent: ACC,
      garland: [m.flower(PINK), m.leaf(GRASS), m.flower(YELLOW, CORAL), m.flower(LILAC), m.leaf('#7fbf62')],
      ring: [m.flower(PINK), m.leaf(GRASS), m.flower(YELLOW, CORAL), m.leaf('#7fbf62'), m.flower(LILAC), m.leaf(GRASS)], hoop: '#6d9a4a',
      hang: mom ? [m.heart(PINK), m.tulip(CORAL), m.tag('MOM', ACC), m.tulip(LILAC), m.heart(PINK)] : [m.tulip(PINK), m.butterfly(SKY, LILAC), m.tulip(YELLOW), m.butterfly(CORAL, YELLOW), m.tulip(LILAC)],
      fall: [m.flower(PINK), m.flower(YELLOW), m.flower(LILAC)], fallOpacity: .22,
      side: mom ? vase([m.flower(PINK), m.tulip(CORAL), m.flower(LILAC), m.rose(PINK), m.flower('#fff')], '#cfe3ee', at(100, 262, 1.1, m.heart(PINK))) : garden,
      flyer: { w: 230, h: 90, rem: 24, svg: flutter(40, 50, 1.1, CORAL, YELLOW) + flutter(116, 28, .85, SKY, LILAC) + flutter(186, 58, 1, PINK, '#fff') },
      panel: mom ? { icon: m.rose(PINK), kicker: 'Happy', title: 'Mother’s Day', note: d => until(d, MOM, x => x, 'We love you, Mom') }
        : { icon: m.tulip(CORAL), kicker: 'Hello,', title: 'Spring', note: () => 'Everything’s in bloom' },
      mark: d => isDay(d, MOM) && m.rose(PINK),
      greeting: mom ? d => until(d, MOM, x => `MOTHER'S DAY: ${x.toUpperCase()}`, "HAPPY MOTHER'S DAY!") : () => 'HELLO, SPRING!',
    });
  };
  Seasons.define('spring', make(false));
  Seasons.define('mothersday', make(true));
})();
