'use strict';
/* Independence Day: stars, rockets and fireworks. */
Seasons.define('july4', kit => {
  const { m, g, p, c, e, at, flag, fireworks, burst, until, isDay } = kit;
  const RED = '#c8323a', BLUE = '#2b4f96', GOLD = '#f0b833', WHITE = '#fff';
  const rocket = (x, y, s, f, b) => at(x, y, s, m.rocket(f, b));
  return kit.dress({
    corner: m.star(RED), photo: burst(0, 0, 25, RED, BLUE, 14), topper: burst(0, 0, 24, BLUE, RED, 14), stripe: [RED, WHITE], accent: BLUE,
    garland: [m.star(RED), m.star(WHITE), m.star(BLUE)], ring: [m.star(RED), m.star(WHITE), m.star(BLUE)], hoop: BLUE,
    hang: [m.rocket(RED, BLUE), m.star(BLUE), at(-23, -14, 1, g(flag(46, 28))), m.star(RED), m.rocket(BLUE, RED)],
    fall: [m.star(RED), m.star(BLUE)], fallOpacity: .16,
    side: burst(52, 56, 44, RED, GOLD, 16) + burst(148, 84, 40, BLUE, RED, 16) + burst(96, 128, 26, GOLD, BLUE, 12) +
      rocket(56, 236, 2.3, RED, BLUE) + rocket(104, 212, 2.7, GOLD, RED) + rocket(152, 240, 2.2, BLUE, RED) + `<rect x="24" y="292" width="156" height="18" rx="3" fill="#b98556" stroke-width="2.4"/>` + p('M8 311H192', 'none', 'stroke-width="2"'),
    radar: fireworks([[RED, BLUE], [BLUE, GOLD], [GOLD, RED], [RED, GOLD], [BLUE, RED]]),
    panel: { icon: burst(0, 0, 25, RED, BLUE, 14), kicker: 'Happy', title: 'Fourth of July', note: d => until(d, '07-04', x => x, 'Look up tonight') },
    mark: d => isDay(d, '07-04') && m.star(RED),
    greeting: d => until(d, '07-04', x => `FOURTH OF JULY: ${x.toUpperCase()}`, 'HAPPY FOURTH OF JULY!') || 'HAPPY FOURTH OF JULY!',
  });
});
