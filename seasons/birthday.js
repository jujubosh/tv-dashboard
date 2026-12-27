'use strict';
/* Birthdays. Names stay out of here: this repo is public. */
Seasons.define('birthday', kit => {
  const { m, g, p, c, e, at } = kit;
  const PINK = '#ee6f9e', BLUE = '#3f8fd8', GOLD = '#f2b632', GREEN = '#4fae7a', PURPLE = '#8a5cc4', colors = [PINK, BLUE, GOLD, GREEN, PURPLE];
  const balloon = f => g(p('M0 14Q4 20 0 26', 'none') + e(0, -5, 15, 18, f) + p('M-3 13H3L0 9Z', f) + p('M-8-10Q-7-16-2-18', 'none', 'stroke="#fff" stroke-width="2.6"'));
  const gift = (f, b) => g(`<rect x="-18" y="-8" width="36" height="28" fill="${f}"/><rect x="-21" y="-12" width="42" height="9" fill="${f}"/><rect x="-4" y="-12" width="8" height="32" fill="${b}"/>` + p('M0-12Q-16-26-15-15Q-12-11 0-12Q16-26 15-15Q12-11 0-12Z', b));
  const cupcake = at(0, 3, .86, g(p('M-14 4H14L10 21H-10Z', BLUE) + p('M-7 5L-5 20M0 5V20M7 5L5 20', 'none', 'stroke-width="1"') + p('M-17 5Q-20-6-9-6Q-8-14 0-14Q8-14 9-6Q20-6 17 5Z', PINK) + `<rect x="-2" y="-22" width="4" height="9" fill="${GOLD}"/>` + p('M0-29Q4-25 0-22Q-4-25 0-29Z', '#f58a1f') + [[-8, 0], [0, -6], [8, 0]].map(([x, y]) => c(x, y, 1.5, '#fff')).join('')));
  const tier = (x, y, w, h, f, ice) => { let d = `M${x} ${y}H${x + w}V${y + 12}`; const n = Math.round(w / 16), s = w / n; for (let i = 0; i < n; i++) d += `q${-s / 2} ${i % 2 ? 20 : 11} ${-s} 0`; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke-width="2.4"/>` + p(d + 'Z', ice); };
  const candles = [76, 92, 108, 124].map((x, i) => `<rect x="${x - 3.5}" y="126" width="7" height="30" fill="${colors[i]}"/><g class="blinker">${p(`M${x} 106Q${x + 7} 116 ${x} 124Q${x - 7} 116 ${x} 106Z`, '#f9a12b')}</g>`).join('');
  return kit.dress({
    corner: cupcake, photo: balloon(BLUE), topper: gift(PINK, GOLD), stripe: [PINK, BLUE], accent: '#c43d74', garland: colors.map(balloon), garlandS: .5,
    ring: [balloon(PINK), m.star(GOLD), balloon(BLUE), m.star(PINK), balloon(GREEN), m.star(PURPLE)], hoop: GOLD, hang: [balloon(PINK), gift(BLUE, GOLD), cupcake, gift(GREEN, PINK), balloon(PURPLE)],
    fall: colors.map(balloon), fallOpacity: .2,
    side: at(32, 58, 1.6, balloon(BLUE)) + at(166, 48, 1.7, balloon(PINK)) + at(100, 40, 1.4, balloon(GOLD)) + candles + tier(62, 154, 76, 46, '#fff3dc', PINK) + tier(42, 200, 116, 50, '#fbdce6', '#fff') + tier(22, 250, 156, 54, '#fff3dc', BLUE) +
      [40, 66, 92, 118, 144, 166].map((x, i) => c(x, 288, 4.5, colors[i % 5])).join('') + `<rect x="8" y="302" width="184" height="9" rx="4" fill="#cfd8df"/>`,
    flyer: { w: 230, h: 80, rem: 24, svg: colors.map((f, i) => at(28 + i * 42, 36 + (i % 2) * 12, 1.05, balloon(f))).join('') },
    panel: { icon: cupcake, kicker: 'Today is the day', title: 'Happy Birthday!', note: () => 'Make a wish' }, mark: () => null, greeting: () => 'HAPPY BIRTHDAY!',
  });
});
