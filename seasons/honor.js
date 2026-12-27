'use strict';
/* Memorial Day and Veterans Day: flags, stars and laurel.
   Memorial Day is kept quiet: flag at half-staff, nothing falling or flying.
   Veterans Day flies the flag at full staff, with medals and a flyover. */
(() => {
  const make = vets => kit => {
    const { m, g, p, c, at, flag, until, isDay } = kit;
    const RED = '#b8343c', BLUE = '#2b4a86', WHITE = '#fff', GOLD = '#e2a922', LAUREL = '#4f8a4a', DAY = vets ? '11-11' : '05/mon/-1';
    const small = at(-23, -14, 1, g(flag(46, 28)));
    const medal = g(p('M-11-23H11V-4L0 3L-11-4Z', BLUE) + p('M-4-23H4V.6L0 3L-4 .6Z', WHITE) + p('M-1.6-23H1.6V2L0 3L-1.6 2Z', RED, 'stroke="none"') + p('M-11-23H11V-4L0 3L-11-4Z') + at(0, 12, .6, m.star(GOLD)));
    const mark = vets ? medal : m.star(BLUE);
    const handFlag = (x, tilt) => at(x, 308, 1, p('M0 0V-52', 'none', 'stroke-width="3"') + at(0, -52, 1, flag(32, 20)), tilt);
    const jet = (x, y) => at(x, y, 1, p('M-14-1H-74', 'none', `stroke="${{ 18: RED, 44: '#dfe3ea', 70: BLUE }[y]}" stroke-width="6" stroke-linecap="butt"`) + g(p('M-14-3L-20-11H-14L-6-3H10L24 0L10 4H-14Z', '#9aa6b4') + p('M4 1L-10 11H-16L-9 1Z', '#7d8997') + p('M8-3Q12-7 16-2', '#cfe6f5')));
    return kit.dress({
      corner: mark, photo: m.star(BLUE), topper: m.star(RED), stripe: [RED, BLUE], accent: BLUE,
      garland: [m.star(RED), m.star(WHITE), m.star(BLUE)], garlandS: .55,
      ring: [m.star(vets ? GOLD : BLUE), m.leaf(LAUREL), m.leaf('#6fa35f')], hoop: '#3f6b3c', ringN: 15,
      hang: vets ? [m.star(RED), medal, small, medal, m.star(BLUE)] : [m.star(RED), m.star(WHITE), small, m.star(WHITE), m.star(BLUE)],
      side: `<rect x="96" y="22" width="7" height="288" fill="#c9ccd1"/>` + c(99.5, 17, 7, GOLD) + at(103, vets ? 30 : 92, 1, flag(92, 56)) +
        [[26, -8], [50, -4], [74, -2], [122, 2], [140, 5]].map(([x, t]) => handFlag(x, t)).join('') + (vets ? at(46, 176, 1.9, medal) : '') + p('M8 311H192', 'none', 'stroke-width="2"'),
      flyer: vets ? { w: 210, h: 90, rem: 24, svg: jet(120, 18) + jet(180, 44) + jet(120, 70) } : null,
      panel: vets ? { icon: medal, kicker: 'Veterans Day', title: 'Thank you for your service', note: d => until(d, DAY, x => x, '') }
        : { icon: small, kicker: 'Memorial Day', title: 'Remember and honor' },
      mark: d => isDay(d, DAY) && mark,
      greeting: () => vets ? 'VETERANS DAY: THANK YOU TO ALL WHO SERVED' : 'MEMORIAL DAY: REMEMBERING THOSE WHO GAVE ALL',
    });
  };
  Seasons.define('memorial', make(false));
  Seasons.define('veterans', make(true));
})();
