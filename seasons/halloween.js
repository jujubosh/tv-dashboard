'use strict';
/* Halloween: friendly spooky. */
Seasons.define('halloween', kit => {
  const { m, g, p, c, e, at, spin, until, isDay } = kit;
  const ORANGE = '#ee7f22', PURPLE = '#6b3fa0', SLIME = '#86c440', NIGHT = '#33264d', MOON = '#ffe9a3';
  const jack = m.pumpkin(ORANGE, true), bat = m.bat(NIGHT);
  const spider = g(spin(1, p('M-6-4L-18-12L-22-4M-7 0L-20 0L-22 8M-6 4L-16 10L-17 18M6-4L18-12L22-4M7 0L20 0L22 8M6 4L16 10L17 18', 'none')) + c(0, 0, 10, NIGHT) + c(-3.5, -2, 2.6, '#fff') + c(3.5, -2, 2.6, '#fff') + c(-3.5, -2, 1, '#1c1814') + c(3.5, -2, 1, '#1c1814'));
  const web = g(spin(8, p('M0 0V-26', 'none', 'stroke-width="1"')) + [9, 16, 23].map(r => spin(8, p(`M0-${r}Q${r * .3}-${r * .72} ${r * .707}-${r * .707}`, 'none', 'stroke-width="1"'))).join(''));
  const witch = c(74, 46, 42, MOON, 'stroke="#1c1814" stroke-width="1.6"') + g(p('M12 66L128 48', 'none', 'stroke="#1c1814" stroke-width="6"') + p('M12 66L128 48', 'none', 'stroke="#a5683a" stroke-width="3.4"') + p('M14 58L-14 56Q-20 68-12 80L16 72Z', '#e0a52e') + p('M-10 62L12 63M-11 72L12 68', 'none', 'stroke-width="1"') +
    p('M58 60Q42 40 56 26Q38 34 26 30Q34 50 44 62Z', PURPLE) + p('M54 60Q52 28 72 26Q88 30 84 56Z', NIGHT) + p('M78 36L104 48', 'none', 'stroke="#1c1814" stroke-width="7"') + p('M78 36L104 48', 'none', `stroke="${NIGHT}" stroke-width="4.4"`) +
    p('M66 56Q80 58 82 74H92', 'none', 'stroke-width="5"') + c(80, 18, 9.5, SLIME) + p('M88 18L97 22L88 23Z', SLIME) + c(83, 16, 1.3, '#1c1814') + p('M66 14Q62 26 66 32Q72 26 72 14Z', ORANGE) + p('M62 14Q80 4 98 10Q82 8 62 14Z', NIGHT, 'stroke-width="3"') + p('M70 11L68-18Q82-10 89 8Z', NIGHT));
  return kit.dress({
    corner: jack, photo: web, topper: bat, stripe: [ORANGE, NIGHT], accent: PURPLE, garland: [bat, m.candycorn(), jack, m.candycorn()],
    ring: [m.candycorn(), bat, jack, bat], hoop: PURPLE, ringN: 12, ringUpright: true,
    hang: [m.ghost(), spider, jack, spider, m.ghost()], fall: [bat, m.ghost()], fallOpacity: .16,
    side: c(140, 62, 40, MOON) + at(120, 40, .9, bat, -10) + at(160, 78, .7, bat, 12) + at(38, 86, 1, bat) + at(104, 264, 2.4, jack) + at(104, 198, 2.05, m.pumpkin('#f39a3a', true)) + at(104, 140, 1.7, jack) + at(28, 278, 1.45, m.ghost()) + p('M8 311H192', 'none', 'stroke-width="2"'),
    flyer: { w: 150, h: 95, rem: 18, svg: witch }, panel: { icon: jack, kicker: 'Happy', title: 'Halloween', note: d => until(d, '10-31', x => x, 'Trick or treat!') },
    mark: d => isDay(d, '10-31') && jack, greeting: d => until(d, '10-31', x => `HALLOWEEN: ${x.toUpperCase()}`, 'HAPPY HALLOWEEN!'),
  });
});
