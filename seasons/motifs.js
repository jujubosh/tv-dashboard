'use strict';
/* Small drawings shared by the skins, plus dress(), which turns a handful of
   them into a full skin. Every motif is centred on 0,0 and about 44 across. */
(function () {
  const kit = Seasons.kit, { INK, svg, star } = kit;
  const g = (body, t = '') => `<g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${t ? `transform="${t}"` : ''}>${body}</g>`;
  const p = (d, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const c = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const e = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
  const at = (x, y, s, body, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`;
  const spin = (n, body, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${off + i * 360 / n})">${body}</g>`).join('');
  const HEART = 'M0 18C-30-2-20-22-8-20C-3-19 0-15 0-12C0-15 3-19 8-20C20-22 30-2 0 18Z';
  const LEAF = 'M0 20C-15 8-13-10 0-22C13-10 15 8 0 20Z';
  const NOLINE = 'stroke="none"';
  const text = (x, y, size, s, fill = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${size}" fill="${fill}" stroke="none">${s}</text>`;

  const m = {
    heart: f => g(p(HEART, f) + p('M-12-12Q-16-8-13-2', 'none', 'stroke="#fff" stroke-width="2.4"')),
    letter: f => g(`<rect x="-22" y="-15" width="44" height="30" rx="2" fill="#fffaf0"/>` + p('M-22-14L0 5L22-14M-22 14L-6 0M22 14L6 0') + at(0, 4, .42, p(HEART, f))),
    rose: (f, green = '#3f8a4f') => g(at(-15, 12, .5, p(LEAF, green), -70) + at(15, 12, .5, p(LEAF, green), 70) + c(0, 0, 16, f) +
      p('M-15 4Q-4 13 6 8Q15 2 9-7Q2-14-6-8Q-11-2-4 3Q3 5 4-1Q2-6-1-3M-16-2Q-10-14 2-16M16 3Q12 14-2 16')),
    shamrock: (f, n = 3) => g(p('M0 0Q3 14-5 24', 'none', `stroke="${INK}" stroke-width="4.6"`) + p('M0 0Q3 14-5 24', 'none', `stroke="${f}" stroke-width="2.2"`) +
      spin(n, `<g transform="scale(.66) translate(0 -18)">${p(HEART, f, 'stroke-width="2.2"')}${p('M0 14V-6', 'none', 'stroke-width="1.2"')}</g>`, n === 4 ? 45 : 0)),
    coin: (f, green) => g(c(0, 0, 20, f) + c(0, 0, 15.5, 'none', 'stroke-width="1"') + at(0, 0, .5, m.shamrock(green))),
    horseshoe: f => g(p('M-15 20C-26-4-17-22 0-22C17-22 26-4 15 20L6 18C13 0 10-11 0-11C-10-11-13 0-6 18Z', f) +
      [[-15.5, -2], [-12, -12], [0, -17], [12, -12], [15.5, -2], [-13, 9], [13, 9]].map(([x, y]) => c(x, y, 1.3, INK)).join('')),
    egg: (f, a, b) => { const E = 'M0-23C12-23 18-3 18 6C18 17 10 23 0 23C-10 23-18 17-18 6C-18-3-12-23 0-23Z';
      return g(p(E, f) + p('M-15.5-5L-10-10L-5-5L0-10L5-5L10-10L15.5-5', 'none', `stroke="${a}" stroke-width="3"`) + p('M-17.5 7H17.5', 'none', `stroke="${b}" stroke-width="5" stroke-linecap="butt"`) + [-10, 0, 10].map(x => c(x, 15, 2, a, NOLINE)).join('') + p(E)); },
    bunny: f => g(e(-8, -15, 5, 13, f, 'transform="rotate(-8 -8 -15)"') + e(8, -15, 5, 13, f, 'transform="rotate(8 8 -15)"') + e(-8, -14, 2, 8, '#f4b6c2', NOLINE) + e(8, -14, 2, 8, '#f4b6c2', NOLINE) +
      c(0, 7, 15, f) + c(-5.5, 4, 1.8, INK) + c(5.5, 4, 1.8, INK) + p('M-2.5 9H2.500L0 12Z', '#f08aa0') + p('M0 12Q-4 17-7 14M0 12Q4 17 7 14M-9 11L-20 9M-9 13L-19 16M9 11L20 9M9 13L19 16', 'none', 'stroke-width="1.1"')),
    flower: (f, mid = '#f2b632', n = 6) => g(spin(n, e(0, -13, 6.5, 10, f)) + c(0, 0, 6.5, mid)),
    tulip: (f, green = '#3f8a4f') => g(p('M0 4V23', 'none', `stroke="${INK}" stroke-width="4.4"`) + p('M0 4V23', 'none', `stroke="${green}" stroke-width="2.2"`) + p('M0 22Q-15 18-16 4Q-5 8 0 22Z', green) +
      p('M-12-18L-6-9L0-22L6-9L12-18Q17 6 0 7Q-17 6-12-18Z', f)),
    leaf: f => g(p(LEAF, f) + p('M0 24V-14M0 10L-7 3M0 10L7 3M0 0L-6-6M0 0L6-6', 'none', 'stroke-width="1.1"')),
    butterfly: (f, b) => g(p('M0-2C-8-24-26-20-22-6C-20 2-8 3 0 2C8 3 20 2 22-6C26-20 8-24 0-2Z', f) + p('M0 2C-10 2-18 10-12 18C-6 22 0 12 0 4C0 12 6 22 12 18C18 10 10 2 0 2Z', b) +
      c(-14, -9, 3, b) + c(14, -9, 3, b) + e(0, 2, 2.2, 10, INK) + p('M0-8Q-3-16-7-18M0-8Q3-16 7-18', 'none', 'stroke-width="1.2"')),
    star: (f, r = 21) => star(0, 1, r, f, .45),
    sun: (f, b) => g(spin(12, p('M-3.5-14L0-23L3.5-14Z', b)) + c(0, 0, 13.5, f) + p('M-5 3Q0 8 5 3', 'none', 'stroke-width="1.4"') + c(-4.5, -2, 1.3, INK) + c(4.5, -2, 1.3, INK)),
    icepop: (f, b) => g(`<rect x="-2.5" y="10" width="5" height="13" rx="2" fill="#e3bd8a"/>` + p('M-11 12V-10Q-11-22 0-22Q11-22 11-10V12Z', f) + p('M-11 0H11V12H-11Z', b) + p('M-5-13V5M4-15V5', 'none', 'stroke="#fff" stroke-width="2.2"')),
    ball: (a, b, d) => g(c(0, 0, 20, '#fff') + spin(3, p('M0 0Q-10-10-6.8-18.800A20 20 0 0 1 10-17.300Q6-6 0 0Z', a)).replace(a, d).replace(a, b) + c(0, 0, 20, 'none') + c(0, 0, 3, '#fff')),
    tie: (f, b) => g(p('M-6-22H6L4-13H-4Z', f) + p('M-4-13H4L10 14L0 23L-10 14Z', f) + p('M-5.5-5L4.5-10M-7 3L6.5-4M-9 11L8.5 3M-5 18L10 11', 'none', `stroke="${b}" stroke-width="2.6"`) + p('M-4-13H4L10 14L0 23L-10 14Z')),
    mug: f => g(p('M12-8Q24-10 23 3Q22 14 11 11', 'none', `stroke="${INK}" stroke-width="6.4"`) + p('M12-8Q24-10 23 3Q22 14 11 11', 'none', `stroke="${f}" stroke-width="3.2"`) + p('M-16-13H13V14Q13 20 7 20H-10Q-16 20-16 14Z', f) + p('M-8-17Q-11-20-8-23M0-17Q-3-20 0-23M7-17Q4-20 7-23', 'none', 'stroke-width="1.3"') + text(-1.5, 7, 10.5, 'DAD', '#fff')),
    rocket: (f, b) => g(p('M0 12V26', 'none') + p('M-8 12V-8H8V12Z', f) + p('M-11-8L0-23L11-8Z', b) + p('M-8-2H8M-8 6H8', 'none', 'stroke="#fff" stroke-width="3"') + p('M-8 12V-8H8V12Z')),
    maple: f => g(p('M0 23V10', 'none', 'stroke-width="2.6"') + p('M0-23L5-14L10-17L8-6L16-11L18-6L23-6L16 3L18 7L4 10H-4L-18 7L-16 3L-23-6L-18-6L-16-11L-8-6L-10-17L-5-14Z', f) + p('M0 10V-12M0 6L-13-3M0 6L13-3', 'none', 'stroke-width="1"')),
    acorn: (f, b) => g(p('M-11-4Q-12 14 0 22Q12 14 11-4Z', f) + p('M-14-4Q-14-15 0-15Q14-15 14-4Z', b) + p('M0-15Q0-21 4-22M-9-12L-4-5M-1-14L5-5M7-13L11-6', 'none', 'stroke-width="1.3"')),
    pumpkin: (f, face) => g(p('M-1-13Q-2-21 5-22', 'none', 'stroke-width="4"') + e(-11, 4, 11, 15, f) + e(11, 4, 11, 15, f) + e(0, 4, 9, 16.5, f) +
      (face ? p('M-12 0L-5 0L-8.5-7ZM5 0L12 0L8.5-7ZM-13 7Q0 12 13 7Q9 17 0 16Q-9 17-13 7Z', '#ffdf5a') + p('M-4 9.500V13H0V10', '#ffdf5a') : '')),
    bat: f => p('M0-6L-4-12L-5-5Q-14-14-25-6Q-18-5-17 3Q-11-1-8 5Q-3 3 0 10Q3 3 8 5Q11-1 17 3Q18-5 25-6Q14-14 5-5L4-12Z', f, `stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"`) + c(-2, -3, 1, '#ffdf5a') + c(2, -3, 1, '#ffdf5a'),
    ghost: () => g(p('M-15 20V-5Q-15-22 0-22Q15-22 15-5V20L10 15L5 21L0 15L-5 21L-10 15Z', '#fbfbff') + e(-5, -6, 2.4, 3.6, INK) + e(5, -6, 2.4, 3.6, INK) + e(0, 3, 3, 4, INK)),
    candycorn: () => g(p('M0-22Q4-22 14 12Q15 19 9 20H-9Q-15 19-14 12Q-4-22 0-22Z', '#f58a1f') + p('M-12.5 6H12.500L14 12Q15 19 9 20H-9Q-15 19-14 12Z', '#ffd23f') + p('M0-22Q3-22 7-9H-7Q-3-22 0-22Z', '#fff')),
    pie: (f, b) => g(e(0, 8, 23, 7, '#cfd3d8') + p('M-21 5Q-18-12 0-12Q18-12 21 5Q10 11 0 11Q-10 11-21 5Z', f) + p('M-9-3L-5 3M0-6V2M9-3L5 3', 'none', `stroke="${b}" stroke-width="2.6"`) + p('M-22 5q3.7 5 7.3 1q3.7 5 7.3 1q3.7 4 7.4 0q3.6 4 7.3-1q3.7 4 7.3-1q3.7 3 7.4-1', 'none', 'stroke-width="2"')),
    corn: () => g(e(0, -4, 8.5, 18, '#f4c430') + p('M-3-20V10M3-20V10M-8-10H8M-8.5-3H8.500M-8 4H8', 'none', 'stroke-width=".9"') + p('M0 22Q-20 10-12-10Q-8 8 0 22Q8 8 12-10Q20 10 0 22Z', '#7fa650')),
    football: (f = '#8a4a24') => g(p('M-23 0Q-12-15 0-15Q12-15 23 0Q12 15 0 15Q-12 15-23 0Z', f) + p('M-15-9Q-11 0-15 9M15-9Q11 0 15 9', 'none', 'stroke="#fff" stroke-width="2.6"') + p('M-8 0H8M-5-3.500V3.500M0-3.500V3.500M5-3.500V3.5', 'none', 'stroke="#fff" stroke-width="2"')),
    paw: f => g(p('M0 0C10 0 16 9 13 15C10 21 4 17 0 17C-4 17-10 21-13 15C-16 9-10 0 0 0Z', f) + e(-15, -3, 4.5, 6.5, f, 'transform="rotate(-24 -15 -3)"') + e(-6, -12, 4.8, 7, f) + e(6, -12, 4.8, 7, f) + e(15, -3, 4.5, 6.5, f, 'transform="rotate(24 15 -3)"')),
    // Rounded banner tag with words, for hanging or holding.
    tag: (words, f, ink = '#fff', size = 13) => g(`<rect x="-24" y="-17" width="48" height="34" rx="4" fill="${f}"/>` + text(0, size * .35, size, words, ink)),
  };

  // ── bigger pieces ──
  const flag = (w, h) => { let s = ''; const sh = h / 13;
    for (let i = 0; i < 13; i++) s += `<rect y="${(i * sh).toFixed(2)}" width="${w}" height="${sh.toFixed(2)}" fill="${i % 2 ? '#fff' : '#b8343c'}" stroke="none"/>`;
    s += `<rect width="${w * .42}" height="${(sh * 7).toFixed(2)}" fill="#2b4a86" stroke="none"/>`;
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) s += c((k + .5) * w * .42 / 5, (r + .5) * sh * 7 / 4, w * .012, '#fff', NOLINE);
    return s + `<rect width="${w}" height="${h}" fill="none"/>`; };
  const vase = (blooms, f, label) => {
    const spots = [[100, 62], [62, 84], [138, 84], [80, 118], [122, 118], [42, 126], [158, 126], [100, 148], [64, 160], [138, 160]];
    return g(spots.map(([x, y]) => p(`M100 222Q${(100 + x) / 2} ${y + 60} ${x} ${y}`, 'none', 'stroke="#3f8a4f" stroke-width="3.4"')).join('') +
      [[52, 178, -60], [148, 178, 60], [82, 190, -25], [120, 190, 25], [30, 156, -75], [170, 156, 75]].map(([x, y, r]) => at(x, y, .9, m.leaf('#4f9a5c'), r)).join('') +
      spots.map(([x, y], i) => at(x, y, 1.15, blooms[i % blooms.length])).join('') +
      p('M66 206H134Q128 226 140 256Q148 296 126 310H74Q52 296 60 256Q72 226 66 206Z', f, 'stroke-width="2.4"') + p('M70 262Q68 284 78 298', 'none', 'stroke="#fff" stroke-width="3.4"') + (label || ''));
  };
  // A plane towing a banner.
  const plane = (words, f, b) => ({ w: 340, h: 70, rem: 38, svg: g(
    `<g class="wave">${p('M4 18Q30 10 60 18T116 18T172 18T214 18V50Q186 58 158 50T102 50T46 50T4 50L14 34Z', '#fffdf5')}${text(112, 40, 17, words, b)}</g>` + p('M214 34H244', 'none') +
    p('M244 34L238 14H250L262 28H306Q328 30 328 38Q326 48 300 48H262Q250 46 244 34Z', f) + p('M286 28Q290 18 302 20L308 28Z', '#cfe6f5') + p('M272 38H304L286 56H274Z', b) + e(331, 38, 2.5, 17, '#d8d2c4')) });

  Object.assign(kit, { m, g, p, c, e, at, spin, text, flag, vase, plane, HEART, LEAF, NOLINE });

  /* dress({...}) → a skin. All drawings are motifs unless noted.
       corner, topper        one motif (corner also marks titles and photos)
       garland, ring, hang   lists; ring sits on a hoop of color `hoop`
       fall                  pale motifs drifting behind the type
       side                  200×314 scene for the local forecast, ground at 311
       flyer                 { w, h, rem, svg, gait } crossing the radar
       panel                 { icon, kicker, title, note(date) } beside current conditions
       stripe, accent        colors; greeting, mark as in the engine */
  kit.dress = (o, live) => {
    const icon = (x, s = 64) => svg(s, s, at(s / 2, s / 2, s / 64 * 1.2, x));
    const ring = () => { const n = o.ringN || 12;
      return svg(200, 200, g(c(100, 100, 74, 'none', `stroke="${INK}" stroke-width="13"`) + c(100, 100, 74, 'none', `stroke="${o.hoop}" stroke-width="9.5"`)) +
        Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2;
          return at((100 + Math.sin(a) * 76).toFixed(1), (100 - Math.cos(a) * 76).toFixed(1), o.ringS || .78, o.ring[i % o.ring.length], o.ringUpright ? 0 : i * 360 / n); }).join('')); };
    const art = { corner: icon(o.corner), title: icon(o.corner), photo: icon(o.photo || o.corner), topper: svg(80, 52, at(40, 26, 1.05, o.topper || o.corner)), ring: ring(), side: svg(200, 314, g(o.side)) };
    o.hang.forEach((x, i) => (art[`hang${i + 1}`] = svg(60, 260, g(p(`M30 0V206`, 'none', 'stroke-width="1"')) + at(30, 229, 1.18, x))));
    const add = [kit.garland((i, x, y, tilt) => `<g transform="translate(${x} ${+y + 14}) rotate(${tilt})">${`<path d="M0-14V-6" stroke="${INK}" stroke-width="1.2"/>`}<g class="${i % 3 ? '' : 'blinker'}"><g transform="scale(${o.garlandS || .62})">${o.garland[i % o.garland.length]}</g></g></g>`)];
    if (o.fall) add.push(kit.falling(i => `<g opacity="${o.fallOpacity || .28}">${o.fall[i % o.fall.length]}</g>`, { count: 11, min: 1.2, max: 2.2 }));
    if (o.flyer) add.push(['.radar-wrap', 'beforeend', `<div class="flyer ${o.flyer.gait || ''}" aria-hidden="true"><svg viewBox="0 0 ${o.flyer.w} ${o.flyer.h}" style="width:${o.flyer.rem}rem">${o.flyer.svg}</svg></div>`]);
    if (o.radar) add.push(['.radar-wrap', 'beforeend', o.radar]);
    if (o.panel) add.push(['[data-slide="current"]', 'beforeend', `<div class="panel-note">${svg(64, 64, at(32, 32, 1.2, o.panel.icon || o.corner))}<div class="pn-kicker">${o.panel.kicker}</div><div class="pn-title">${o.panel.title}</div><div class="pn-note"></div></div>`]);
    return {
      art, add, vars: { '--stripe-a': o.stripe[0], '--stripe-b': o.stripe[1], '--greet': o.accent, '--accent': o.accent },
      dayMark: d => { const x = o.mark?.(d); return x ? `<svg class="day-mark" viewBox="0 0 60 60">${at(30, 30, 1.15, x)}</svg>` : ''; },
      greeting: o.greeting,
      tick(now) {
        const box = document.querySelector('.panel-note');
        if (!box) return;
        const x = live ? live(now) : {};
        if (x.title) box.querySelector('.pn-title').textContent = x.title;
        box.querySelector('.pn-note').textContent = x.note || o.panel.note?.(now) || '';
      },
    };
  };
  // "3 days to go" helpers. rule is any config.js date rule.
  kit.daysTo = (now, rule) => Math.round((Date.parse(Seasons.day(rule, now.getFullYear()) + 'T00:00Z') - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  kit.isDay = (d, rule) => kit.daysTo(d, rule) === 0;
  kit.until = (now, rule, before, on) => { const n = kit.daysTo(now, rule); return n === 0 ? on : n > 0 ? before(n === 1 ? 'Tomorrow' : `${n} days to go`, n) : ''; };
})();
