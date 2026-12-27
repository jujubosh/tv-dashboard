'use strict';
/* New Year for both dashboards: gold, blue, berry and teal. */
Seasons.define('newyear', ({ look, INK, svg, rng, star, garland, falling }) => {
  const { LINE, FACE, dark } = look, CREAM = '#fff6dc';
  const [GOLD, NAVY, PINK, TEAL] = dark ? ['#ffcf3f', '#4a74e8', '#f0508e', '#2fc4bb'] : ['#e2a922', '#27408b', '#c4316b', '#1f8f8a'];
  const colors = [GOLD, NAVY, PINK, TEAL], rnd = rng(11);
  // The year being welcomed: next year in December, this year in January.
  const yearFor = d => d.getFullYear() + (d.getMonth() >= 6 ? 1 : 0);
  // The first half hour of January 1.
  const justAfter = d => d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 30;
  const year = String(yearFor(new Date()));

  // One firework centred on x,y: streaks with a dot at each tip.
  function burst(x, y, r, a, b, rays = 14, hole = .25) {
    let s = '';
    for (let i = 0; i < rays; i++) {
      const t = i / rays * Math.PI * 2, long = i % 2 ? .72 : 1, c = i % 2 ? b : a;
      const px = q => (x + Math.cos(t) * r * q).toFixed(1), py = q => (y + Math.sin(t) * r * q).toFixed(1);
      s += `<path d="M${px(hole)} ${py(hole)}L${px(long * .86)} ${py(long * .86)}" stroke="${INK}" stroke-width="${(r * .085).toFixed(1)}"/>` +
        `<path d="M${px(hole)} ${py(hole)}L${px(long * .86)} ${py(long * .86)}" stroke="${c}" stroke-width="${(r * .05).toFixed(1)}"/>` +
        `<circle cx="${px(long)}" cy="${py(long)}" r="${(r * .06).toFixed(1)}" fill="${c}" stroke="${INK}" stroke-width="${(r * .018).toFixed(2)}"/>`;
    }
    return s;
  }
  const hat = '<g transform="rotate(-8 32 28)">' +
    `<path d="M32 8L50 44Q32 51 14 44Z" fill="${NAVY}" stroke="${INK}" stroke-width="1.8"/>` +
    `<path d="M27 18Q33 21 37.5 18.500M22.5 27Q33 32 42 27.500M18 36Q33 42 46.5 36.5" fill="none" stroke="${GOLD}" stroke-width="2.6"/>` +
    `<path d="M13 43q3 6 6 1q3 6 6.5 1q3 6 6.5 0q3 6 6.5 0q3 5 6.5-1q3 5 6-1" fill="none" stroke="${PINK}" stroke-width="3"/>` +
    `${star(32, 8, 8, GOLD)}</g>`;

  // The icon's ring: a clock face with its hour marks, ringed with stars.
  function clockRing() {
    let s = '';
    for (let i = 0; i < 24; i++) {
      const t = i * Math.PI / 12, x = 100 + Math.sin(t) * 89, y = 100 - Math.cos(t) * 89;
      s += i % 2 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${i % 4 === 1 ? PINK : TEAL}" stroke="${INK}" stroke-width="1"/>` : star(x, y, 8.5, GOLD);
    }
    s += `<circle cx="100" cy="100" r="77" fill="${NAVY}" stroke="${INK}" stroke-width="2.4"/><circle cx="100" cy="100" r="60" fill="${FACE}" stroke="${INK}" stroke-width="2"/>`;
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) =>
      (s += `<text transform="rotate(${i * 30} 100 100)" x="100" y="37" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="11.5" fill="${i ? '#fff' : GOLD}">${n}</text>`));
    return svg(200, 200, s);
  }

  // Digits of the year hung on the forecast cards, a star in the middle.
  const thread = `<path d="M30 0V196" stroke="${LINE}" stroke-width="1"/>`;
  const plaque = (ch, fill, ink) => svg(60, 260, thread +
    `<rect x="4" y="196" width="52" height="60" rx="6" fill="${fill}" stroke="${INK}" stroke-width="2"/><rect x="8.5" y="200.5" width="43" height="51" rx="3" fill="none" stroke="${ink}" stroke-width="1"/>` +
    `<circle cx="30" cy="196" r="3.5" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>` +
    `<text x="30" y="243" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="46" fill="${ink}">${ch}</text>`);

  function champagne() {
    let s = '';
    for (let i = 0; i < 30; i++) {
      const x = 14 + rnd() * 172, y = 4 + rnd() * 84, c = colors[i % 4];
      s += i % 3 ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="7" height="4" transform="rotate(${(rnd() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" stroke="${INK}" stroke-width=".8"/>`
        : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${c}" stroke="${INK}" stroke-width=".8"/>`;
    }
    s += star(38, 40, 13, GOLD) + star(160, 30, 10, PINK);
    // cork and spray
    s += `<path d="M100 104Q96 82 80 66M100 104Q100 78 98 56M100 104Q106 82 122 68" fill="none" stroke="${GOLD}" stroke-width="4"/>` +
      `<g transform="rotate(18 112 34)"><rect x="105" y="30" width="14" height="14" fill="#d9b382" stroke="${INK}" stroke-width="1.8"/><path d="M103 30Q103 21 112 21Q121 21 121 30Z" fill="#d9b382" stroke="${INK}" stroke-width="1.8"/></g>`;
    // bottle
    s += `<path d="M90 106H110V152Q110 166 122 180Q128 188 128 200V304Q128 310 122 310H78Q72 310 72 304V200Q72 188 78 180Q90 166 90 152Z" fill="${TEAL}" stroke="${INK}" stroke-width="2.4"/>` +
      `<path d="M90 106H110V152Q110 160 114 167H86Q90 160 90 152Z" fill="${GOLD}" stroke="${INK}" stroke-width="2"/><rect x="87" y="102" width="26" height="8" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="72" y="214" width="56" height="58" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>${star(100, 232, 10, GOLD)}` +
      `<text x="100" y="262" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="18" fill="${INK}">${year}</text><path d="M79 200Q79 190 84 184" fill="none" stroke="#fff" stroke-width="2.4"/>`;
    // flutes
    const flute = (x, r) => `<g transform="rotate(${r} ${x} 306)"><path d="M${x - 14} 196H${x + 14}Q${x + 14} 250 ${x} 258Q${x - 14} 250 ${x - 14} 196Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M${x - 13.5} 212H${x + 13.5}Q${x + 11} 249 ${x} 256Q${x - 11} 249 ${x - 13.5} 212Z" fill="${GOLD}"/><path d="M${x} 258V304M${x - 14} 308Q${x} 300 ${x + 14} 308Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
      `<g fill="#fff"><circle cx="${x - 4}" cy="222" r="2"/><circle cx="${x + 4}" cy="231" r="1.7"/><circle cx="${x - 1}" cy="241" r="1.5"/></g></g>`;
    return svg(200, 314, s + flute(38, 0) + flute(162, 0) + `<path d="M8 311H192" stroke="${LINE}" stroke-width="2"/>`);
  }

  const bunting = garland((i, x, y, tilt) => `<g transform="translate(${x} ${y}) rotate(${tilt})">` + (i % 7 === 3
    ? `<g class="blinker">${star(0, 14, 14, GOLD)}</g>`
    : `<path d="M-15 0H15L0 27Z" fill="${colors[i % 4]}" stroke="${INK}" stroke-width="1.4"/><circle cy="9" r="3" fill="#fff"/>`) + '</g>');

  const pale = dark ? colors : ['#f1dca6', '#bfcae6', '#efc3d3', '#b9dedb'];
  const confetti = falling(i => i % 3 ? `<rect x="-14" y="-7" width="28" height="14" rx="2" fill="${pale[i % 4]}"/>`
    : `<path d="M-18 0Q-12-12-6 0T6 0T18 0" fill="none" stroke="${pale[i % 4]}" stroke-width="6" stroke-linecap="round"/>`, { count: 18, min: .7, max: 1.5 });

  const show = cls => `<div class="fireworks ${cls}" aria-hidden="true">` +
    [[8, 10, 15, GOLD, PINK, 0], [40, 5, 19, PINK, NAVY, 1.6], [72, 12, 16, TEAL, GOLD, 3], [24, 36, 13, NAVY, TEAL, 4.2], [60, 42, 14, GOLD, TEAL, 5]].map(([l, t, w, a, b, d]) =>
      `<svg viewBox="0 0 200 200" stroke-linecap="round" style="left:${l}%;top:${t}%;width:${w}rem;animation-delay:${d}s">${burst(100, 100, 90, a, b, 18)}</svg>`).join('') + '</div>';

  // small marks for the calendar
  const mark = body => `<svg class="day-mark" viewBox="0 0 30 34" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const glass = mark(`<path d="M9 3H21Q21 18 15 20Q9 18 9 3ZM15 20V30M9 31H21" fill="${GOLD}" stroke="${INK}" stroke-width="1.6"/>`);
  const sparkle = mark(burst(15, 17, 13, GOLD, PINK, 10));

  return {
    vars: { '--stripe-a': GOLD, '--stripe-b': dark ? PINK : NAVY, '--greet': dark ? GOLD : NAVY, '--ny-year': GOLD },
    art: {
      corner: svg(64, 54, hat), title: svg(64, 54, hat), photo: svg(120, 120, burst(60, 60, 54, GOLD, PINK, 16)),
      ring: clockRing(), topper: svg(80, 52, burst(40, 26, 24, GOLD, PINK, 14)), side: champagne(),
      hang1: plaque(year[0], NAVY, CREAM), hang2: plaque(year[1], GOLD, INK),
      hang3: svg(60, 260, thread + star(30, 228, 30, PINK, .48)),
      hang4: plaque(year[2], TEAL, CREAM), hang5: plaque(year[3], NAVY, CREAM),
    },
    add: [bunting, confetti, ['.radar-wrap', 'beforeend', show('')], ['[data-slide="current"]', 'afterbegin', show('midnight')], ['[data-slide="current"]', 'beforeend',
      `<div class="ny-count"><div class="ny-kicker"></div><div class="ny-year">${year}</div><div class="ny-left"></div></div>`]],
    dayMark: d => d.getMonth() === 11 && d.getDate() === 31 ? glass : d.getMonth() === 0 && d.getDate() === 1 ? sparkle : '',
    greeting(now) {
      if (now.getMonth() < 6) return `HAPPY NEW YEAR! WELCOME TO ${yearFor(now)}`;
      const days = 32 - now.getDate();
      return now.getMonth() === 11 && days === 1 ? `HAPPY NEW YEAR'S EVE! ${yearFor(now)} ARRIVES AT MIDNIGHT` : `${yearFor(now)} IS ALMOST HERE`;
    },
    // New Year's Eve: stay lit until 12:30, and sit on the countdown around midnight.
    keepLit: d => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 12) || justAfter(d),
    hold(d) {
      const m = d.getHours() * 60 + d.getMinutes();
      return (d.getMonth() === 11 && d.getDate() === 31 && m >= 23 * 60 + 50) || (justAfter(d) && m < 10) ? 'current' : null;
    },
    tick(now) {
      document.querySelector('.fireworks.midnight').hidden = !justAfter(now);
      const box = document.querySelector('.ny-count'), y = yearFor(now), left = new Date(y, 0, 1) - now;
      const p = n => String(n).padStart(2, '0'), s = Math.ceil(left / 1000), d = Math.floor(s / 86400);
      box.children[0].textContent = left > 0 ? 'Counting down to' : 'Happy New Year!';
      box.children[2].textContent = left > 0
        ? `${d ? `${d} day${d === 1 ? '' : 's'} · ` : ''}${p(Math.floor(s % 86400 / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}` : 'Cheers to a bright one';
    },
  };
});
