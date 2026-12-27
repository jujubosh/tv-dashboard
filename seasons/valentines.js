'use strict';
/* Valentine's Day: hearts, roses and love letters. */
Seasons.define('valentines', kit => {
  const { m, g, p, c, e, at, text, vase, until, isDay } = kit;
  const RED = '#cf2338', PINK = '#ef8fa6', ROSE = '#b3275a', BLUSH = '#f9d3dc', GOLD = '#e2a922';
  const wing = g(p('M0 0Q-6-26-30-30Q-26-22-32-18Q-24-14-28-8Q-18-6-20 0Q-10 2 0 0Z', '#fff'));
  const cupid = g(`<g transform="translate(52 34)"><g class="flap">${wing}</g></g>` +
    p('M58 62Q44 72 30 68M64 66Q54 82 40 82', 'none', 'stroke="#1c1814" stroke-width="9"') + p('M58 62Q44 72 30 68M64 66Q54 82 40 82', 'none', 'stroke="#f6cba8" stroke-width="6"') +
    e(66, 48, 14, 18, '#f6cba8') + p('M52 56Q66 66 80 54L78 66Q66 74 54 66Z', '#fff') + c(74, 24, 13, '#f6cba8') +
    p('M61 24Q58 8 72 9Q86 6 88 20Q80 14 74 18Q66 16 61 24Z', GOLD) + c(80, 23, 1.4, '#1c1814') + p('M81 29Q84 30 85 27', 'none') +
    p('M74 42L104 40', 'none', 'stroke="#1c1814" stroke-width="8"') + p('M74 42L104 40', 'none', 'stroke="#f6cba8" stroke-width="5"') +
    p('M102 14Q126 38 104 66', 'none', 'stroke="#8a4a24" stroke-width="3.4"') + p('M102 14L92 40L104 66', 'none', 'stroke-width="1"') + p('M84 40H136', 'none', 'stroke-width="2"') + at(140, 40, .42, m.heart(RED), -90)) +
    at(172, 30, .5, m.heart(PINK), 12) + at(196, 48, .38, m.heart(RED), -10);
  return kit.dress({
    corner: m.heart(RED), photo: m.rose(RED), stripe: [RED, BLUSH], accent: RED,
    garland: [m.heart(RED), m.heart(PINK), m.heart(ROSE)],
    ring: [m.rose(RED), m.heart(PINK), m.rose(PINK), m.heart(ROSE)], hoop: '#4f9a5c',
    hang: [m.heart(RED), m.letter(RED), m.heart(PINK), m.letter(ROSE), m.heart(ROSE)],
    fall: [m.heart(PINK), m.heart(RED)], fallOpacity: .2,
    side: vase([m.rose(RED), m.rose(PINK), m.rose(RED), m.rose(ROSE)], '#e8f0f4', at(100, 262, 1.1, m.heart(RED))),
    flyer: { w: 210, h: 90, rem: 21, svg: cupid },
    panel: { icon: m.heart(RED), kicker: 'Happy', title: 'Valentine’s Day', note: d => until(d, '02-14', x => x, 'With love, today') },
    mark: d => isDay(d, '02-14') && m.heart(RED),
    greeting: d => until(d, '02-14', x => `VALENTINE'S DAY: ${x.toUpperCase()}`, "HAPPY VALENTINE'S DAY!"),
  });
});
