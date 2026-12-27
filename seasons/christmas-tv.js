'use strict';
/* Christmas on the archived v1 (90s) dashboard: Santa hat on the logo, header
   lights, snowflakes, Santa crossing the radar. Styled in tv.css. */
Seasons.define('christmas', () => {
  const hatSvg =
    '<svg class="santa-hat" viewBox="0 0 48 34" aria-hidden="true">' +
    '<path fill="#c62828" d="M36 24 L22 3 L8 23 Z"/>' +
    '<ellipse cx="22" cy="4.2" rx="4.2" ry="3.8" fill="#f5f5f7"/>' +
    '<rect x="4" y="22" width="38" height="8" rx="4" fill="#f5f5f7"/>' +
    '</svg>';
  // A few draped sections across the header (not one stretched string).
  const lights = (() => {
    const colors = ['#e05555', '#3dba6a', '#f0c040', '#5a9be8'];
    const sections = 3;
    const n = 9; // dense within each section — same drape look as before
    const wireY = t => 0.25 + Math.sin(t * Math.PI) * 1.7 + Math.sin(t * Math.PI * 2) * 0.45;
    let html = '';
    for (let s = 0; s < sections; s++) {
      let bulbs = '', pts = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const x = 2 + t * 96;
        const y = wireY(t);
        pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
        const c = colors[(i + s) % colors.length];
        bulbs += `<g class="xmas-bulb blinker">` +
          `<circle cx="${x.toFixed(2)}" cy="${(y + 1.25).toFixed(2)}" r="1.15" fill="${c}"/>` +
          `<rect x="${(x - 0.45).toFixed(2)}" y="${(y + 0.15).toFixed(2)}" width="0.9" height="0.55" rx="0.15" fill="#3a3a48"/>` +
          `</g>`;
      }
      const left = (s * (100 / sections)).toFixed(3);
      const width = (100 / sections).toFixed(3);
      html += `<svg class="xmas-lights" data-sec="${s}" style="left:${left}%;width:${width}%" ` +
        `viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">` +
        `<polyline class="xmas-wire" points="${pts.join(' ')}" fill="none" stroke="#2a2a3a" stroke-width="0.32" stroke-linecap="round" stroke-linejoin="round"/>` +
        bulbs +
        `</svg>`;
    }
    return html;
  })();
  // Santa and his reindeer cross the radar map each time that slide shows.
  const deer = (x, y, nose) => `<g transform="translate(${x} ${y})" stroke-linecap="round" stroke-linejoin="round">` +
    '<g fill="none" stroke="#7a4a26" stroke-width="2.2">' +
    '<path class="leg-f" d="M23 22L30 28L35 26M21 23L26 31L31 31"/><path class="leg-b" d="M8 22L3 29L-2 28M10 23L6 31L1 32"/></g>' +
    '<path d="M30 6L27-2M28.6 2L24 0M32 5.5L34-2M32.8 2L37 0" fill="none" stroke="#f0d9a8" stroke-width="1.5"/>' +
    '<g fill="#a5683a"><path d="M6 19L1 14L7 15Z"/><ellipse cx="16" cy="19.5" rx="11.5" ry="5.6"/><path d="M21 17L29 7L34 11L27 22Z"/>' +
    '<ellipse cx="33.5" cy="8.8" rx="5.2" ry="3.1" transform="rotate(14 33.5 8.8)"/></g>' +
    `<path d="M22.5 15.5L27.5 22" stroke="#e03c3c" stroke-width="2"/><circle cx="33" cy="7.8" r=".8" fill="#1a1020"/>` +
    `<circle cx="38.4" cy="10.2" r="${nose ? 2 : 1.3}" fill="${nose ? '#ff3b30' : '#2a1a14'}"/></g>`;
  const santa =
    '<div class="santa-fly" aria-hidden="true"><svg viewBox="0 0 212 60">' +
    '<path d="M42 28Q66 38 88 32L132 28L176 24" fill="none" stroke="#f0c040" stroke-width="1"/>' +
    '<g transform="translate(3 15)" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M5 39H42Q51 39 49 31M14 32V39M35 32V39" fill="none" stroke="#f0c040" stroke-width="2"/>' +
    '<path d="M8 20Q3 6 12 3L15 0L18 3Q25 8 20 21Z" fill="#3f8a55"/>' +
    '<ellipse cx="28" cy="15" rx="7.5" ry="9" fill="#d32f2f"/><path d="M30 11L39 13" stroke="#d32f2f" stroke-width="4"/><circle cx="40" cy="13" r="2.2" fill="#f5f5f7"/>' +
    '<circle cx="29" cy="3" r="4.4" fill="#f2c39b"/><path d="M25 4Q30 6 33.6 3.6Q34 11 29 12Q24 10 25 4Z" fill="#f5f5f7"/>' +
    '<path d="M24.5 0L18-7Q28-10 33.4-.6Z" fill="#d32f2f"/><path d="M24.5.4L33.4-.4" stroke="#f5f5f7" stroke-width="2.6"/><circle cx="18" cy="-6.5" r="2.2" fill="#f5f5f7"/>' +
    '<path d="M4 14Q2 7 8 8Q10 20 20 20H35Q41 20 42 13Q48 14 45 23Q43 33 33 33H14Q5 31 4 14Z" fill="#b71c1c" stroke="#f0c040" stroke-width="1.2"/></g>' +
    deer(74, 17) + deer(118, 13) + deer(162, 9, true) + '</svg></div>';
  return {
    // Hat on the top-left corner of both logos (header + loading).
    add: [['.header .logo', 'beforeend', hatSvg], ['.loading-screen .logo', 'beforeend', hatSvg],
      ['.header', 'afterbegin', lights], ['.radar-wrap', 'beforeend', santa]],
  };
});
