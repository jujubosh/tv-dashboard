'use strict';
/* Line-art weather icons (SVG, stroke = currentColor) for themes that
   don't want emoji. wxIcon(kind) where kind comes from Dash.wxKind(). */
(function () {
  const sun = (cx, cy, r) => {
    let rays = '';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, x1 = cx + Math.cos(a) * (r + 5), y1 = cy + Math.sin(a) * (r + 5);
      const x2 = cx + Math.cos(a) * (r + 11), y2 = cy + Math.sin(a) * (r + 11);
      rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }
    return `<circle cx="${cx}" cy="${cy}" r="${r}"/>${rays}`;
  };
  const cloud = (dx = 0, dy = 0) =>
    `<path transform="translate(${dx} ${dy})" d="M18 46h30a10 10 0 0 0 0-20 14 14 0 0 0-27-3 9 9 0 0 0-3 23z" fill="var(--icon-fill, none)"/>`;
  const drops = (sym) => [18, 30, 42].map((x, i) => sym === 'snow'
    ? `<text x="${x - 4}" y="${58 + (i % 2) * 4}" font-size="12" stroke="none" fill="currentColor">✻</text>`
    : `<line x1="${x + 2}" y1="${51 + (i % 2) * 3}" x2="${x - 2}" y2="${59 + (i % 2) * 3}"/>`).join('');
  const shapes = {
    sun: sun(32, 32, 11),
    moon: `<path d="M40 14a18 18 0 1 0 12 26 14 14 0 0 1-12-26z"/>`,
    partly: `<g transform="translate(-6 -8) scale(.8)">${sun(32, 32, 10)}</g>${cloud(4, 4)}`,
    cloud: cloud(0, 0),
    fog: `${cloud(0, -6)}<line x1="12" y1="48" x2="52" y2="48"/><line x1="16" y1="55" x2="48" y2="55"/>`,
    rain: `${cloud(0, -6)}${drops('rain')}`,
    snow: `${cloud(0, -6)}${drops('snow')}`,
    storm: `${cloud(0, -6)}<path d="M33 42l-6 10h7l-5 10" />`,
  };
  window.wxIcon = (kind, cls = '') =>
    `<svg class="wxi ${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shapes[kind] || shapes.cloud}</svg>`;
})();
