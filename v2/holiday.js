'use strict';
/* Christmas accents for the ink dashboard: ink-outlined drawings with spot
   color. Switched by CFG.holidayDecor in config.js, same as the main page.
   Artwork goes into CSS variables so it survives the slides re-rendering;
   holiday.css decides where each piece sits. */
(function () {
  if (!window.DASH_CONFIG?.holidayDecor) return;
  const INK = '#1c1814', RED = '#c8281e', GREEN = '#2f7d4a', DARK = '#1f5c36', GOLD = '#e2a922', BLUE = '#3d78b8';
  const root = document.documentElement;
  root.classList.add('holiday');

  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const art = (name, s) => root.style.setProperty(`--art-${name}`, `url("data:image/svg+xml,${encodeURIComponent(s)}")`);
  // Same "random" numbers every load, so the drawings never change.
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // ── pieces ──
  const leaf = (x, y, rot, s, fill) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
    `<path d="M0 0Q-4-3-9-3Q-7-8-10-13Q-6-15-7-21Q-3-22 0-30Q3-22 7-21Q6-15 10-13Q7-8 9-3Q4-3 0 0Z" fill="${fill}" stroke="${INK}" stroke-width="1.4"/>` +
    `<path d="M0-2V-24M0-8L-5-11M0-8L5-11M0-15L-4-18M0-15L4-18" fill="none" stroke="${INK}" stroke-width=".8"/></g>`;
  const berry = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${RED}" stroke="${INK}" stroke-width="1.1"/>` +
    `<circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .22}" fill="#fff"/>`;
  const holly = leaf(32, 34, -68, 1, GREEN) + leaf(32, 34, 68, 1, GREEN) + leaf(32, 32, 0, .85, DARK) +
    berry(27, 35, 5) + berry(37, 35, 5) + berry(32, 42, 5);
  const bow = `<g fill="${RED}" stroke="${INK}" stroke-width="1.6"><path d="M36 22L22 46L31 43L35 50L41 24Z"/><path d="M44 22L58 46L49 43L45 50L39 24Z"/>` +
    '<path d="M40 20Q18 0 8 8Q2 20 10 31Q22 34 40 20Z"/><path d="M40 20Q62 0 72 8Q78 20 70 31Q58 34 40 20Z"/>' +
    '<path d="M36 20Q22 14 15 16M36 21Q24 24 17 24M44 20Q58 14 65 16M44 21Q56 24 63 24" fill="none" stroke-width="1"/>' +
    '<rect x="34" y="13" width="12" height="14" rx="4"/></g>';

  function wreath() {
    let s = '';
    for (const [r, n] of [[78, 34], [62, 28], [70, 32]]) {
      for (let i = 0; i < n; i++) {
        const a = i / n * 360 + rnd() * 6, t = a * Math.PI / 180;
        s += `<g transform="translate(${(100 + Math.cos(t) * r).toFixed(1)} ${(100 + Math.sin(t) * r).toFixed(1)}) rotate(${(a + 180 + (rnd() - .5) * 90).toFixed(0)})">` +
          `<path d="M0 10Q-6 0 0-13Q6 0 0 10Z" fill="${rnd() > .45 ? GREEN : DARK}" stroke="${INK}" stroke-width="1"/><path d="M0 8V-8" stroke="${INK}" stroke-width=".6"/></g>`;
      }
    }
    for (const a of [205, 250, 295, 340, 25, 160]) {
      const t = a * Math.PI / 180, x = 100 + Math.cos(t) * 70, y = 100 + Math.sin(t) * 70;
      s += berry(x - 4, y, 4.2) + berry(x + 4, y + 1, 4.2) + berry(x, y - 6, 4.2);
    }
    return svg(200, 204, s + `<g transform="translate(60 148)">${bow}</g>`);
  }

  // Ornament on a long thread; the panel edge clips the spare thread.
  const ornament = (fill, deco) => svg(60, 260,
    `<path d="M30 0V194" stroke="${INK}" stroke-width="1"/><circle cx="30" cy="196" r="4" fill="none" stroke="${INK}" stroke-width="1.4"/>` +
    `<circle cx="30" cy="230" r="26" fill="${fill}" stroke="${INK}" stroke-width="1.8"/>${deco}` +
    `<rect x="23" y="199" width="14" height="8" rx="1.5" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>` +
    '<path d="M13 221Q16 213 23 211" fill="none" stroke="#fff" stroke-width="2.4"/>');
  const star = (cx, cy, r, fill) => {
    const p = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
      return `${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`;
    });
    return `<polygon points="${p.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.4"/>`;
  };

  function tree() {
    let s = `<rect x="90" y="262" width="20" height="30" fill="#8a5a34" stroke="${INK}" stroke-width="2"/>`;
    // tiers, bottom first, each with a scalloped hem and pen hatching
    for (const [top, bot, half] of [[150, 268, 88], [92, 198, 68], [36, 128, 47]]) {
      const n = 6, w = half * 2 / n;
      let hem = '';
      for (let i = 0; i < n; i++) hem += `q${-w / 2} 13 ${-w} 0`;
      s += `<path d="M100 ${top}L${100 + half} ${bot}${hem}Z" fill="${GREEN}" stroke="${INK}" stroke-width="2.2"/>`;
      for (let i = 0; i < 26; i++) {
        const f = .25 + rnd() * .65, x = 100 + (rnd() * 2 - 1) * half * f * .85, y = top + (bot - top) * f;
        s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${x < 100 ? -4 : 4} 8" stroke="${INK}" stroke-width=".9"/>`;
      }
      s += `<path d="M${100 - half * .62} ${top + (bot - top) * .66}Q100 ${bot + 6} ${100 + half * .72} ${top + (bot - top) * .76}" fill="none" stroke="${GOLD}" stroke-width="3.4"/>`;
    }
    [[86, 82, RED], [113, 104, BLUE], [74, 118, GOLD], [70, 160, BLUE], [104, 150, RED], [134, 180, GOLD], [50, 186, RED],
     [44, 250, GOLD], [80, 226, RED], [116, 214, BLUE], [152, 246, RED], [122, 256, GOLD]].forEach(([x, y, c]) =>
      (s += `<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="${INK}" stroke-width="1.5"/><circle cx="${x - 2}" cy="${y - 2.4}" r="1.5" fill="#fff"/>`));
    const gift = (x, y, w, h, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="${x + w / 2 - 4}" y="${y}" width="8" height="${h}" fill="${r}" stroke="${INK}" stroke-width="1.2"/>` +
      `<path d="M${x + w / 2} ${y}q-16-16-18-4q2 6 18 4q16-16 18-4q-2 6-18 4" fill="${r}" stroke="${INK}" stroke-width="1.4"/>`;
    s += gift(22, 276, 46, 34, RED, GOLD) + gift(122, 270, 54, 40, BLUE, '#fff') + gift(74, 288, 42, 22, GOLD, RED);
    return svg(200, 314, s + star(100, 26, 22, GOLD) + `<path d="M8 311H192" stroke="${INK}" stroke-width="2"/>`);
  }

  art('holly', svg(64, 50, holly));
  art('bow', svg(80, 52, bow));
  art('wreath', wreath());
  art('tree', tree());
  art('orn-red', ornament(RED, `<path d="M5 224Q30 236 55 224M5 236Q30 248 55 236" fill="none" stroke="${GOLD}" stroke-width="3"/>`));
  art('orn-green', ornament(GREEN, star(30, 232, 13, GOLD)));
  art('orn-blue', ornament(BLUE, '<path d="M30 218V246M18 225L42 239M42 225L18 239" stroke="#fff" stroke-width="2.4"/>'));
  art('orn-gold', ornament(GOLD, `<path d="M5 232L12 225L20 232L30 225L40 232L48 225L55 232" fill="none" stroke="${RED}" stroke-width="3"/>`));

  // ── string of lights along the top edge ──
  (function lights() {
    const W = 1920, SWAGS = 6, PER = 7, w = W / SWAGS, colors = [RED, GREEN, GOLD, BLUE];
    let wire = 'M0 2', bulbs = '';
    for (let s = 0; s < SWAGS; s++) {
      wire += `Q${(s + .5) * w} 34 ${(s + 1) * w} 2`;
      for (let i = 0; i < PER; i++) {
        const t = (i + .5) / PER, x = (s + t) * w, y = 2 + 64 * t * (1 - t);
        bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((.5 - t) * 24).toFixed(0)})">` +
          `<path class="bulb" d="M-4 6Q-10 14 0 27Q10 14 4 6Z" fill="${colors[(s * PER + i) % 4]}" stroke="${INK}" stroke-width="1.3"/>` +
          `<rect x="-4" y="0" width="8" height="7" rx="1.5" fill="${INK}"/></g>`;
      }
    }
    document.querySelector('.header').insertAdjacentHTML('afterbegin',
      `<svg class="lights" viewBox="0 0 ${W} 50" aria-hidden="true"><path d="${wire}" fill="none" stroke="${INK}" stroke-width="2"/>${bulbs}</svg>`);
    const all = [...document.querySelectorAll('.lights .bulb')];
    all.forEach(b => b.addEventListener('animationend', () => b.classList.remove('blink')));
    setInterval(() => all[Math.floor(Math.random() * all.length)].classList.add('blink'), 450);
  })();

  // ── a few slow snowflakes, behind the type ──
  (function snow() {
    let arms = '';
    for (let i = 0; i < 6; i++) arms += `<path transform="rotate(${i * 60})" d="M0 0V-20M0-12L-5-17M0-12L5-17M0-6L-4-10M0-6L4-10"/>`;
    const flakes = Array.from({ length: 10 }, (_, i) => {
      const size = 1.3 + rnd() * 1.7, dur = 26 + rnd() * 26;
      return `<svg viewBox="-22 -22 44 44" style="left:${(i * 9.8 + rnd() * 5).toFixed(1)}%;width:${size.toFixed(2)}rem;` +
        `animation-duration:${dur.toFixed(0)}s;animation-delay:-${(rnd() * dur).toFixed(0)}s">${arms}</svg>`;
    }).join('');
    document.querySelector('.paper').insertAdjacentHTML('afterend', `<div class="snow" aria-hidden="true">${flakes}</div>`);
  })();

  // ── Santa over the radar ──
  (function santa() {
    const deer = (x, y, lead) => `<g transform="translate(${x} ${y})"><g fill="none" stroke="${INK}" stroke-width="2">` +
      '<path class="leg-f" d="M23 22L30 28L35 26M21 23L26 31L31 31"/><path class="leg-b" d="M8 22L3 29L-2 28M10 23L6 31L1 32"/></g>' +
      `<path d="M30 6L27-2M28.6 2L24 0M32 5.5L34-2M32.8 2L37 0" fill="none" stroke="${INK}" stroke-width="1.5"/>` +
      `<g fill="#b98556" stroke="${INK}" stroke-width="1.2"><path d="M6 19L1 14L7 15Z"/><ellipse cx="16" cy="19.5" rx="11.5" ry="5.6"/><path d="M21 17L29 7L34 11L27 22Z"/>` +
      '<ellipse cx="33.5" cy="8.8" rx="5.2" ry="3.1" transform="rotate(14 33.5 8.8)"/></g>' +
      `<path d="M22.5 15.5L27.5 22" stroke="${RED}" stroke-width="2.2"/><circle cx="33" cy="7.8" r=".9" fill="${INK}"/>` +
      `<circle cx="38.4" cy="10.2" r="${lead ? 2.4 : 1.2}" fill="${lead ? RED : INK}"/></g>`;
    document.querySelector('.radar-wrap').insertAdjacentHTML('beforeend',
      '<div class="santa" aria-hidden="true"><svg viewBox="0 -8 212 68" stroke-linecap="round" stroke-linejoin="round">' +
      `<path d="M42 28Q66 38 88 32L132 28L176 24" fill="none" stroke="${INK}" stroke-width="1"/>` +
      `<g transform="translate(3 15)" stroke="${INK}" stroke-width="1.3"><path d="M5 39H42Q51 39 49 31M14 32V39M35 32V39" fill="none" stroke-width="2"/>` +
      `<path d="M8 20Q3 6 12 3L15 0L18 3Q25 8 20 21Z" fill="${GREEN}"/><ellipse cx="28" cy="15" rx="7.5" ry="9" fill="${RED}"/>` +
      `<path d="M30 9L39 11.5L38 15L29 14Z" fill="${RED}"/><circle cx="40" cy="13" r="2.2" fill="#fff"/><circle cx="29" cy="3" r="4.4" fill="#f2c39b"/>` +
      `<path d="M25 4Q30 6 33.6 3.6Q34 11 29 12Q24 10 25 4Z" fill="#fff"/><path d="M24.5 0L18-7Q28-10 33.4-.6Z" fill="${RED}"/><circle cx="18" cy="-6.5" r="2.2" fill="#fff"/>` +
      `<path d="M4 14Q2 7 8 8Q10 20 20 20H35Q41 20 42 13Q48 14 45 23Q43 33 33 33H14Q5 31 4 14Z" fill="${RED}"/><path d="M9 25Q24 29 41 24" fill="none" stroke="${GOLD}" stroke-width="2.4"/></g>` +
      deer(74, 17) + deer(118, 13) + deer(162, 9, true) + '</svg></div>');
  })();

  const miniTree = `<svg class="day-mark" viewBox="0 0 30 34" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"><rect x="13" y="27" width="4" height="6" fill="#8a5a34"/>` +
    `<path d="M15 4L22 14H19L27 27H3L11 14H8Z" fill="${GREEN}"/>${star(15, 5, 5, GOLD)}<g fill="${RED}" stroke="none"><circle cx="12" cy="22" r="2"/><circle cx="19" cy="24" r="2"/><circle cx="16" cy="15" r="1.8"/></g></svg>`;

  window.InkHoliday = {
    dayMark: d => d.getMonth() === 11 && d.getDate() === 25 ? miniTree : '',
    greeting(now = new Date()) {
      const m = now.getMonth(), d = now.getDate(), days = n => `${n} DAY${n === 1 ? '' : 'S'}`;
      if (m === 11 && d < 25) return `${days(25 - d)} UNTIL CHRISTMAS`;
      if (m === 11 && d === 25) return 'MERRY CHRISTMAS!';
      if (m === 11) return `HAPPY HOLIDAYS! ${days(32 - d)} UNTIL THE NEW YEAR`;
      if (m === 0 && d === 1) return 'HAPPY NEW YEAR!';
      return "SEASON'S GREETINGS";
    },
  };
})();
