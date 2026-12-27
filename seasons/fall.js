'use strict';
/* Fall: leaves, acorns and geese heading south. */
Seasons.define('fall', kit => {
  const { m, g, p, c, e, at, isDay } = kit;
  const RUST = '#c4562c', MUST = '#e0a52e', PLUM = '#8a3b52', BROWN = '#8a5a34', ORANGE = '#e27a2c', MOSS = '#8a9a45';
  const leaves = [m.maple(RUST), m.maple(MUST), m.maple(PLUM), m.maple(ORANGE)];
  const goose = (x, y) => at(x, y, 1, g(p('M-22 6Q-8-4 10 0Q18 1 24-6Q28-10 32-7L37-5L31-3Q26 6 12 9Q-6 12-22 6Z', '#8d8378') + p('M18-1Q24-10 32-7', 'none', 'stroke="#1c1814" stroke-width="4"') + `<g class="flap">${p('M-6 2Q-14-18-2-26Q8-14 8 2Z', '#6d645a')}</g>`));
  const puffs = [[56, 96, 36, RUST], [144, 94, 37, ORANGE], [100, 56, 42, MUST], [38, 138, 28, MUST], [163, 138, 29, PLUM], [78, 134, 34, ORANGE], [124, 136, 34, RUST], [100, 98, 38, '#d68a2c']];
  const canopy = puffs.map(([x, y, r]) => c(x, y, r, '#1c1814', 'stroke-width="4.6"')).join('') + puffs.map(([x, y, r, f]) => c(x, y, r, f, 'stroke="none"')).join('') +
    [[60, 80, 0, 20], [140, 78, 3, -25], [100, 40, 2, 8], [84, 112, 1, -30], [122, 118, 1, 35], [44, 134, 3, 10], [160, 134, 1, -10], [104, 82, 0, 50]].map(([x, y, i, r]) => at(x, y, .52, leaves[i], r)).join('');
  return kit.dress({
    corner: leaves[0], photo: leaves[3], topper: m.acorn('#c98a4a', BROWN), stripe: [RUST, MUST], accent: RUST, garland: leaves,
    ring: [leaves[0], leaves[1], m.acorn('#c98a4a', BROWN), leaves[2], leaves[3], m.leaf(MOSS)], hoop: BROWN,
    hang: [leaves[0], m.acorn('#c98a4a', BROWN), m.pumpkin(ORANGE), m.acorn('#c98a4a', BROWN), leaves[2]], fall: leaves, fallOpacity: .26,
    side: p('M78 310Q92 270 88 214L62 160L72 156L96 190L98 150H106L107 186L132 152L141 158L113 212Q110 270 124 310Z', BROWN, 'stroke-width="2.4"') + canopy + [[26, 196, 30], [172, 204, -20], [136, 236, 60], [58, 246, 100]].map(([x, y, r], i) => at(x, y, .75, leaves[i], r)).join('') +
      at(44, 286, 1.35, m.pumpkin(ORANGE)) + at(154, 290, 1.1, m.pumpkin(MUST)) + p('M8 311H192', 'none', 'stroke-width="2"'),
    flyer: { w: 260, h: 130, rem: 25, svg: goose(210, 64) + goose(152, 40) + goose(152, 92) + goose(94, 22) + goose(94, 114) },
    panel: { icon: leaves[0], kicker: 'Hello,', title: 'Fall', note: () => 'Sweater weather' }, mark: () => null, greeting: () => 'HELLO, FALL!',
  });
});
