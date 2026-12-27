'use strict';
/* Thanksgiving: the harvest table and one nervous turkey. */
Seasons.define('thanksgiving', kit => {
  const { m, g, p, c, e, at, until, isDay } = kit;
  const CRAN = '#a62a3c', GOLD = '#e0a52e', RUST = '#c4562c', BROWN = '#8a5a34', ORANGE = '#e27a2c', MOSS = '#8a9a45', DAY = '11/thu/4';
  const fan = r => [CRAN, GOLD, RUST, ORANGE, BROWN, ORANGE, RUST, GOLD, CRAN].map((f, i) => `<g transform="rotate(${-88 + i * 22})">${p(`M0 0Q-${r * .2}-${r * .7} 0-${r}Q${r * .2}-${r * .7} 0 0Z`, f)}${p(`M0-${r * .35}V-${r * .82}`, 'none', 'stroke-width="1"')}</g>`).join('');
  const turkey = legs => g(fan(34) + legs + p('M-8 0Q-2-34 11-33Q21-32 19-23Q14-14 17 0Z', BROWN) + e(0, 2, 18, 18, BROWN) + p('M-2-13Q2-10 11-10', 'none', `stroke="${BROWN}" stroke-width="5"`) + c(13, -27, 1.7, '#1c1814') + p('M19-27L28-23L19-21Z', GOLD) + p('M20-21Q25-14 20-11Q16-14 18-21Z', CRAN) + p('M-12-2Q-6 14 8 6Q-2 2-3-6Z', '#a9743f'));
  const stand = p('M-6 17V32M6 17V32M-12 33H-1M1 33H12', 'none', `stroke="${GOLD}" stroke-width="3"`), run = p('M-5 17L-16 28H-24M6 17L16 24L14 32H22', 'none', `stroke="${GOLD}" stroke-width="3"`);
  const small = at(0, 0, .72, turkey(stand));
  return kit.dress({
    corner: small, photo: m.maple(RUST), topper: m.pie('#d9a05a', CRAN), stripe: [CRAN, GOLD], accent: CRAN, garland: [m.maple(RUST), m.corn(), m.maple(GOLD), m.pumpkin(ORANGE)],
    ring: [m.maple(RUST), m.leaf(MOSS), m.pumpkin(ORANGE), m.maple(GOLD), m.leaf(MOSS), m.acorn('#c98a4a', BROWN)], hoop: '#b98556',
    hang: [m.corn(), m.pie('#d9a05a', CRAN), m.pumpkin(ORANGE), m.pie('#c4703a', GOLD), m.corn()], fall: [m.maple(RUST), m.maple(GOLD)], fallOpacity: .2,
    side: at(100, 214, 2.75, turkey(stand)) + at(34, 292, 1.15, m.pumpkin(ORANGE)) + at(168, 292, 1.1, m.pumpkin(GOLD)) + p('M8 311H192', 'none', 'stroke-width="2"'),
    flyer: { w: 90, h: 80, rem: 13, svg: at(42, 42, 1, turkey(run)), gait: 'hop' }, panel: { icon: small, kicker: 'Happy', title: 'Thanksgiving', note: d => until(d, DAY, x => x, 'Grateful for all of you') },
    mark: d => isDay(d, DAY) && small, greeting: d => until(d, DAY, x => `THANKSGIVING: ${x.toUpperCase()}`, 'HAPPY THANKSGIVING!'),
  });
});
