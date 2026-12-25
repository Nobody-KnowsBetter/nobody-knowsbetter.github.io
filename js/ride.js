/* The timeline as a metro map. On a big screen you ride it sideways; on a small one it runs down the page. */
{
  const ride = $('.ride'), car = $('.car', ride), track = $('#track'), stops = $$('li', track), sign = $('#next');
  const names = stops.map(li => $('h3', li).textContent);
  const here = stops.length - 2;                       // the last stop reached so far; the one after it is still being built
  const colours = { red: '#e5323f', green: '#12a05c', violet: '#7d3cc0' };

  track.insertAdjacentHTML('afterbegin', `<svg class="map" aria-hidden="true"><path class="river" fill="none" stroke="#cfe6f5"/><g class="lines"></g><g class="dots"></g></svg>
    <div class="train" aria-hidden="true"><svg viewBox="0 0 150 66"><path d="M3 54V12Q3 3 12 3H112Q128 3 138 20L146 38Q148 54 138 54Z" fill="#e9edf2" stroke="#14213f" stroke-width="4" stroke-linejoin="round"/><path d="M5 37H146L147 45H5Z" fill="#ffbf00"/><path d="M12 13H34V28H12ZM42 13H62V52H42ZM70 13H92V28H70ZM100 13H114Q122 15 128 28H100Z" fill="#14213f"/><path d="M52 13V52" stroke="#e9edf2" stroke-width="2.5"/><path d="M22 59H40M66 59H84M106 59H124" stroke="#14213f" stroke-width="8" stroke-linecap="round"/></svg></div>`);
  const map = $('.map', track), river = $('.river', map), lines = $('.lines', map), dots = $('.dots', map), train = $('.train', track);
  let sideways = false, points = [], length = 0, at = 0, marks = [];

  const layout = () => {
    sideways = !still && innerWidth >= 900 && innerHeight >= 620;
    ride.classList.toggle('sideways', sideways);
    if (sideways) {
      const step = clamp(innerWidth * .24, 290, 460), tall = Math.max(innerHeight, 620) - $('header', car).offsetHeight;
      ride.style.setProperty('--step', step + 'px');
      ride.style.setProperty('--rail', Math.round(tall * .54) + 'px');
      ride.style.setProperty('--aside', Math.round(clamp(tall * .11, 50, 104)) + 'px');
      ride.style.height = track.offsetWidth - innerWidth + Math.max(innerHeight, 620) + 'px';
    } else ride.style.height = '';
    const box = track.getBoundingClientRect(), w = track.offsetWidth, h = track.offsetHeight;
    map.setAttribute('width', w); map.setAttribute('height', h);

    const own = getComputedStyle(ride), rail = parseFloat(own.getPropertyValue('--rail')), aside = parseFloat(own.getPropertyValue('--aside')), g = parseFloat(getComputedStyle(track).paddingLeft);
    // Where every stop is. Branch lines run beside the main one.
    points = stops.map(li => {
      const off = li.classList.contains('off'), up = li.classList.contains('up');
      if (sideways) return { x: li.offsetLeft + 20, y: rail + (off ? (up ? -aside : aside) : 0), main: rail };
      return { x: g + (off ? 34 : 12), y: $('div', li).getBoundingClientRect().top - box.top + 12, main: g + 12 };
    });
    const p = points, end = p[here], last = p[here + 1];
    const run = sideways ? `M${p[0].x} ${p[0].main}H${end.x}` : `M${p[0].main} ${p[0].y}V${end.y}`;
    const ahead = sideways ? `M${end.x} ${end.main}H${last.x}` : `M${end.main} ${end.y}V${last.y}`;
    const branch = (i, open) => {
      if (sideways) {
        const step = p[1].x - p[0].x, a = p[i], slope = Math.abs(a.y - a.main), from = a.x - step * .42;
        const out = `M${from} ${a.main}L${from + slope} ${a.y}`;
        return out + (open ? `H${p[here].x + step * .5}` : `H${a.x + step * .42 - slope}L${a.x + step * .42} ${a.main}`);
      }
      const a = p[i], before = p[i - 1], after = p[i + 1], side = a.x - a.main;
      const from = Math.max(before.y + 24, a.y - 60);
      return `M${a.main} ${from}L${a.x} ${from + side}V${open ? p[here].y + 34 : after.y - 24 - side}${open ? '' : `L${a.main} ${after.y - 24}`}`;
    };
    const width = sideways ? 24 : 12;
    // The Yamuna, because every metro map of Delhi has it.
    const reach = sideways ? w : h, across = sideways ? h : w, bend = sideways ? Math.max(560, innerWidth * .46) : 420, banks = sideways ? [.2, .9] : [.98, .8];
    let water = '', bank = banks[0] * across;
    for (let from = -bend * .3, i = 1; from < reach + 200; from += bend, i++) {
      const to = banks[i % 2] * across, half = from + bend / 2, next = from + bend;
      water += sideways ? `${i > 1 ? '' : `M${from} ${bank}`}C${half} ${bank} ${half} ${to} ${next} ${to}` : `${i > 1 ? '' : `M${bank} ${from}`}C${bank} ${half} ${to} ${half} ${to} ${next}`;
      bank = to;
    }
    river.setAttribute('d', water); river.setAttribute('stroke-width', sideways ? h * .13 : 34);
    lines.innerHTML = [
      ...stops.map((li, i) => { const c = Object.keys(colours).find(name => li.classList.contains(name)); return c ? `<path stroke="${colours[c]}" stroke-width="${width}" d="${branch(i, li.classList.contains('on'))}"/>` : ''; }),
      `<path stroke="#ffbf00" stroke-width="${width}" d="${run}"/>`,
      `<path stroke="#a9b0bf" stroke-width="${width}" stroke-dasharray="3 ${width * 1.7}" d="${ahead}"/>`,
    ].join('');
        dots.innerHTML = p.map(q => `<circle cx="${q.x}" cy="${q.y}" r="${sideways ? 18 : 10}"/>`).join('');
    marks = $$('circle', dots);
    length = track.offsetWidth - innerWidth;
    move();
  };

  const move = () => {
    if (!points.length) return;
    const first = sideways ? points[0].x : points[0].y, last = sideways ? points[here].x : points[here].y;
    if (sideways) {
      const box = ride.getBoundingClientRect(), t = clamp(-box.top / Math.max(1, box.height - car.offsetHeight));
      track.style.transform = `translate3d(${(-t * length).toFixed(1)}px, 0, 0)`;
      at = mix(first, last, clamp(t * 1.02));
      train.style.transform = `translate(${Math.max(at, 96).toFixed(1)}px, ${points[0].main}px)`;
    } else {
      track.style.transform = '';
      at = still ? last : clamp(innerHeight * .55 - track.getBoundingClientRect().top, first, last);
      train.style.transform = `translate(${points[0].main}px, ${(at + 44).toFixed(1)}px) rotate(90deg) scale(.42)`;
    }
    const passed = points.filter(q => (sideways ? q.x : q.y) <= at + 2).length;
    marks.forEach((mark, i) => mark.setAttribute('class', i < passed && i <= here ? 'been' : ''));
    const name = passed > here ? 'Graduation, 2028. This stretch is still being built.' : names[passed];
    if (sign.textContent !== name) sign.textContent = name;
  };

  new ResizeObserver(layout).observe(car);
  addEventListener('resize', layout);
  if (document.fonts) document.fonts.ready.then(layout);
  layout();
  scene(ride, move);

  // Tabbing to a link in a stop rides there.
  track.addEventListener('focusin', e => {
    if (!sideways) return;
    const i = stops.indexOf(e.target.closest('li')), t = clamp((points[i].x - innerWidth * .4) / length);
    scrollTo({ top: ride.getBoundingClientRect().top + scrollY + t * (ride.offsetHeight - car.offsetHeight), behavior: 'instant' });
  });
}
