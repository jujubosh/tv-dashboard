'use strict';
/* St. Patrick's Day: shamrocks, gold and a rainbow. */
Seasons.define('stpatricks', kit => {
  const { m, g, p, c, e, at, until, isDay } = kit;
  const GREEN = '#2f8a4a', LIME = '#7cb84e', DARK = '#1f5c36', GOLD = '#eeb62b';
  const bow = ['#d8433b', '#f08c2e', '#f3cf3a', '#4fa35a', '#3d78b8', '#7b4ea3'];
  const hat = g(p('M-15 8L-12-20H12L15 8Z', GREEN) + p('M-14.5 1H14.5L15 8H-15Z', '#1c1814') + `<rect x="-5" y="-.5" width="10" height="9" fill="${GOLD}"/><rect x="-2.5" y="2" width="5" height="4" fill="#1c1814"/>` + p('M-24 8H24Q22 16 0 16Q-22 16-24 8Z', GREEN));
  const rainbow = bow.map((f, i) => p(`M${10 + i * 7} 250V130A${90 - i * 7} ${90 - i * 7} 0 0 1 ${190 - i * 7} 130V176`, 'none', `stroke="${f}" stroke-width="7.5"`)).join('');
  const cloud = p('M150 190Q138 188 142 176Q146 166 156 170Q162 156 174 164Q188 162 188 176Q198 180 190 190Z', '#fff');
  const coins = [[46, 226], [64, 218], [84, 214], [104, 217], [122, 226], [56, 232], [76, 226], [96, 226], [112, 232]].map(([x, y]) => at(x, y, .62, m.coin(GOLD, GREEN))).join('');
  const trail = bow.map((f, i) => p(`M4 ${14 + i * 6}Q50 ${2 + i * 6} 96 ${14 + i * 6}T190 ${14 + i * 6}`, 'none', `stroke="${f}" stroke-width="6.4"`)).join('');
  return kit.dress({
    corner: m.shamrock(GREEN), photo: m.shamrock(GREEN, 4), stripe: [GREEN, GOLD], accent: GREEN,
    garland: [m.shamrock(GREEN), m.coin(GOLD, GREEN), m.shamrock(LIME)],
    ring: [m.shamrock(GREEN), m.shamrock(LIME), m.coin(GOLD, GREEN)], hoop: DARK, ringN: 12,
    hang: [m.shamrock(GREEN, 4), m.coin(GOLD, GREEN), m.horseshoe('#c9d0d6'), m.coin(GOLD, GREEN), m.shamrock(LIME, 4)],
    fall: [m.shamrock(GREEN), m.shamrock(LIME)], fallOpacity: .2,
    side: rainbow + cloud + coins + p('M36 236H134Q152 262 134 292Q124 306 85 306Q46 306 36 292Q18 262 36 236Z', '#33302e', 'stroke-width="2.4"') + `<rect x="30" y="230" width="110" height="13" rx="6" fill="#4a4643"/>` +
      p('M34 262Q34 282 46 292', 'none', 'stroke="#fff" stroke-width="3"') + at(85, 272, .95, m.shamrock(LIME)) + p('M50 302L42 311M120 302L128 311', 'none', 'stroke-width="6"') + at(166, 296, 1.05, hat) + p('M8 311H192', 'none', 'stroke-width="2"'),
    flyer: { w: 240, h: 70, rem: 25, svg: trail + at(206, 32, 1.25, m.shamrock(GREEN, 4), 14) },
    panel: { icon: hat, kicker: 'Happy', title: 'St. Patrick’s Day', note: d => until(d, '03-17', x => x, 'Wear something green') },
    mark: d => isDay(d, '03-17') && m.shamrock(GREEN),
    greeting: d => until(d, '03-17', x => `ST. PATRICK'S DAY: ${x.toUpperCase()}`, "HAPPY ST. PATRICK'S DAY!"),
  });
});
