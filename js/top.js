/* The poster, the big sentence and the bento tiles. */

/* ---------- Poster: the name fills the screen and its letters give way to each other ---------- */
{
  const hero = $('.hero'), poster = $('.poster');
  const first = new Stretch($('.one', poster)), second = new Stretch($('h1 .two', poster)), over = new Stretch($('.over .two', poster));
  let width = 0, size = 0, at = .5, pull = 0, born = 0;

  const fit = () => {
    const box = first.el.getBoundingClientRect();
    if (!box.width) return;                                        // loaded in a tab or frame that isn't shown yet
    width = box.width;
    size = sizeFor([first, second], width, poster.clientHeight * (getComputedStyle(poster).getPropertyValue('--tall') || .31));
    draw(0, performance.now() / 1000);
  };
  const draw = (dt, now) => {
    // Once the next section covers the poster there is nothing left to draw.
    if (!width) return false;
    const next = hero.nextElementSibling.getBoundingClientRect().top;
    hero.classList.toggle('gone', next <= 0 && !still);
    if (next <= 0) return false;

    born = born || now;
    const age = still ? 9 : now - born;
    const goal = clamp(mouse.seen ? mouse.x / innerWidth : 1 - next / innerHeight);
    const strength = still ? 0 : mouse.seen ? 58 : 58 * part(1 - next / innerHeight, 0, .3);
    const a = chase(at, goal, 7, dt), p = chase(pull, strength, 5, dt);
    const moving = Math.abs(a - at) > .0004 || Math.abs(p - pull) > .05 || age < 1.9;
    at = a; pull = p;

    // One wave runs through the name when the page opens.
    const wave = (x, delay) => {
      const t = part(age - delay, 0, 1.5), centre = mix(-.35, 1.35, soft(t));
      return t < 1 ? 74 * Math.exp(-(((x - centre) / .2) ** 2)) : 0;
    };
    const lean = x => pull * Math.exp(-(((x - at) / .22) ** 2));
    first.draw(width, size, x => lean(x) + wave(x, .1));
    const below = x => lean(1 - x) + wave(1 - x, .25);
    second.draw(width, size, below);
    over.draw(width, size, below);
    return moving;
  };
  new ResizeObserver(fit).observe(poster);
  fit();
  scene(hero, draw);
  // Tabbing back to a link on the poster uncovers it again.
  hero.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible') && hero.nextElementSibling.getBoundingClientRect().top < innerHeight - 2) scrollTo({ top: 0, behavior: 'instant' });
  });
}

/* ---------- The sentence fills with ink as you read down it ---------- */
{
  const says = $('.says'), line = $('#sentence');
  for (const node of [...line.childNodes]) {
    if (node.nodeType !== 3) continue;
    const pieces = document.createDocumentFragment();
    for (const bit of node.data.split(/(\s+)/)) {
      if (!bit) continue;
      if (/^\s/.test(bit)) pieces.append(' ');
      else pieces.append(Object.assign(document.createElement('span'), { className: 'w', textContent: bit }));
    }
    node.replaceWith(pieces);
  }
  const words = $$('.w', line);
  let spots = [];
  new ResizeObserver(() => {
    const box = line.getBoundingClientRect();
    spots = words.map(word => {
      const r = word.getBoundingClientRect();
      return r.top - box.top + (r.left - box.left) / box.width * r.height;
    });
    wake();
  }).observe(line);
  scene(says, () => {
    const reached = innerHeight * .7 - line.getBoundingClientRect().top;
    words.forEach((word, i) => word.classList.toggle('lit', still || spots[i] < reached));
  });

  // The switch in the sentence, which also reacts when your connection really drops.
  const wifi = $('#wifi'), note = $('#still'), invite = note.textContent;
  const set = on => {
    wifi.setAttribute('aria-checked', on);
    says.classList.toggle('off', !on);
    note.textContent = on ? invite : 'And everything here still works. Go offline for real and it will too.';
  };
  wifi.addEventListener('click', () => set(wifi.getAttribute('aria-checked') !== 'true'));
  addEventListener('offline', () => set(false));
  addEventListener('online', () => set(true));
  if (!navigator.onLine) set(false);
}

/* ---------- Bento: noise that turns into a signal near the pointer ---------- */
{
  const tile = $('.noise'), view = sharp($('#signal'));
  const dots = Array.from({ length: 900 }, (_, i) => {
    const r = n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    return { x: (i + r(1)) / 900, off: r(2) + r(3) - 1, pace: .4 + r(4) * 1.6, turn: r(5) * 6.28, r: .9 + r(6) * 1.3 };
  });
  const curve = x => .56 + .11 * Math.sin(x * 9.5 + .6) - .07 * Math.sin(x * 4.1) + .04 * Math.sin(x * 23) - .1 * x;
  let at = .7;
  scene(tile, (dt, now) => {
    const { w, h, pen } = view, box = tile.getBoundingClientRect();
    const inside = mouse.seen && mouse.x > box.left && mouse.x < box.right && mouse.y > box.top && mouse.y < box.bottom;
    const goal = inside ? (mouse.x - box.left) / box.width : .5 + .34 * Math.sin(now * .35);
    at = still ? .74 : chase(at, goal, inside ? 9 : 2, dt);
    pen.clearRect(0, 0, w, h);
    for (const d of dots) {
      const near = Math.exp(-(((d.x - at) / .15) ** 2)), calm = clamp(near * 1.25);
      const shake = still ? d.off : d.off + .12 * Math.sin(now * d.pace * 3 + d.turn);
      const y = (curve(d.x) + shake * .3 * (1 - calm)) * h;
      pen.fillStyle = calm > .55 ? '#ffd60a' : '#ffffff70';
      pen.beginPath(); pen.arc(d.x * w, y, d.r * (1 + calm * .7), 0, 6.3); pen.fill();
    }
    return !still;
  });
}

/* ---------- Bento: a clock on Delhi time ---------- */
{
  const face = $('.clock svg'), text = $('#time');
  $('.ticks', face).innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="M0 -${i % 3 ? 45 : 41}V-49" transform="rotate(${i * 30})"/>`).join('');
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false });
  const words = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', weekday: 'long' });
  const show = () => {
    const now = new Date(), [h, m, s] = parts.format(now).split(':').map(Number);
    $('.h', face).setAttribute('transform', `rotate(${(h % 12) * 30 + m / 2})`);
    $('.m', face).setAttribute('transform', `rotate(${m * 6 + s / 10})`);
    $('.s', face).setAttribute('transform', `rotate(${s * 6})`);
    const p = Object.fromEntries(words.formatToParts(now).map(x => [x.type, x.value]));
    text.textContent = `${p.hour}:${p.minute} ${(p.dayPeriod || '').toLowerCase()} on ${p.weekday}`;
    setTimeout(show, 1000 - now % 1000);
  };
  show();
}

/* ---------- Bento: hello in two languages, and how far through the degree ---------- */
{
  const lang = $('.lang');
  lang.addEventListener('click', () => lang.classList.toggle('said'));
  const years = $$('.study li'), today = Date.now();
  years.forEach((year, i) => {
    const from = Date.UTC(2024 + i, 7, 1), to = Date.UTC(2025 + i, 6, 31);
    year.style.setProperty('--done', Math.round(part(today, from, to) * 100) + '%');
  });
}

/* ---------- Bento: keep the shuttle up ---------- */
{
  const tile = $('#play'), view = sharp($('canvas', tile)), score = $('#score'), words = $('p', tile);
  const racket = { x: 0, y: 0, vx: 0, vy: 0, swing: 0 }, bird = { x: 0, y: 0, vx: 0, vy: 0, turn: Math.PI };
  let run = 0, best = 0, wait = 0, playing = false, hand = null, keys = 0;
  const reset = () => { bird.x = view.w * .62; bird.y = Math.max(view.h * .3, words.offsetTop + words.offsetHeight + 42); bird.vx = 0; bird.vy = 0; wait = .35; };
  const canvas = view.pen.canvas;
  tile.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); hand = { x: e.clientX - b.left, y: e.clientY - b.top }; playing = true; wake(); });
  tile.addEventListener('pointerdown', e => { const b = canvas.getBoundingClientRect(); hand = { x: e.clientX - b.left, y: e.pointerType === 'touch' ? b.height * .8 : e.clientY - b.top }; playing = true; wake(); });
  tile.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') playing = false; });
  tile.tabIndex = 0;
  tile.setAttribute('role', 'group');
  tile.setAttribute('aria-label', 'Badminton. Move the racket with the left and right arrow keys.');
  tile.addEventListener('keydown', e => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!way) return;
    e.preventDefault(); keys = way; playing = true; hand = null; wake();
  });
  tile.addEventListener('keyup', () => { keys = 0; });
  tile.addEventListener('blur', () => { keys = 0; playing = false; });

  const say = text => { if (score.textContent !== text) score.textContent = text; };
  scene(tile, dt => {
    const { w, h, pen } = view;
    if (view.changed) { view.changed = false; racket.x = w * .62; racket.y = h * .76; reset(); }
    const rest = { x: w * .62, y: h * .76 };
    const to = hand && playing ? hand : keys || playing ? { x: clamp(racket.x + keys * 90, 30, w - 30), y: h * .78 } : rest;
    const x = chase(racket.x, to.x, 26, dt), y = chase(racket.y, to.y, 26, dt);
    racket.vx = (x - racket.x) / dt; racket.vy = (y - racket.y) / dt; racket.x = x; racket.y = y;
    racket.swing = chase(racket.swing, clamp(racket.vx / 1400, -.6, .6), 10, dt);

    if (playing) {
      if (wait > 0) wait -= dt;
      else {
        const speed = Math.hypot(bird.vx, bird.vy), drag = Math.exp(-dt * speed * .0021);
        bird.vx *= drag; bird.vy = bird.vy * drag + 1150 * dt;
        bird.x += bird.vx * dt; bird.y += bird.vy * dt;
        if (bird.x < 14 || bird.x > w - 14) { bird.x = clamp(bird.x, 14, w - 14); bird.vx *= -.6; }
        const reach = 36;
        if (bird.vy > 0 && Math.abs(bird.x - racket.x) < reach + 6 && Math.abs(bird.y - racket.y) < 26 + bird.vy * dt) {
          bird.y = racket.y - 20;
          bird.vy = -clamp(560 + h * .55 - racket.vy * .25, 520, 1150);
          bird.vx = clamp((bird.x - racket.x) * 5 + racket.vx * .16 + (w / 2 - bird.x) * .5, -420, 420);
          run++; best = Math.max(best, run);
          say(`${run} in a row`);
        }
        if (bird.y > h + 20) { say(best ? `${run} in a row. Best: ${best}` : 'Missed. Try again'); run = 0; reset(); }
      }
    }
    const angle = bird.vx || bird.vy ? Math.atan2(bird.vy, bird.vx) + Math.PI / 2 : Math.PI;
    bird.turn += Math.atan2(Math.sin(angle - bird.turn), Math.cos(angle - bird.turn)) * (1 - Math.exp(-12 * dt));

    pen.clearRect(0, 0, w, h);
    pen.lineCap = 'round';
    // racket
    pen.save(); pen.translate(racket.x, racket.y); pen.rotate(.5 + racket.swing);
    pen.strokeStyle = '#0d0b0f'; pen.lineWidth = 6; pen.beginPath(); pen.moveTo(0, 34); pen.lineTo(0, 66); pen.stroke();
    pen.lineWidth = 11; pen.beginPath(); pen.moveTo(0, 70); pen.lineTo(0, 100); pen.stroke();
    pen.fillStyle = '#ffffff40'; pen.beginPath(); pen.ellipse(0, 0, 28, 35, 0, 0, 6.3); pen.fill();
    pen.save(); pen.clip(); pen.strokeStyle = '#ffffffc0'; pen.lineWidth = 1.2; pen.beginPath();
    for (let i = -30; i <= 30; i += 8) { pen.moveTo(i, -40); pen.lineTo(i, 40); pen.moveTo(-40, i * 1.2); pen.lineTo(40, i * 1.2); }
    pen.stroke(); pen.restore();
    pen.strokeStyle = '#0d0b0f'; pen.lineWidth = 5; pen.beginPath(); pen.ellipse(0, 0, 28, 35, 0, 0, 6.3); pen.stroke();
    pen.restore();
    // shuttle
    pen.save(); pen.translate(bird.x, bird.y); pen.rotate(bird.turn);
    pen.fillStyle = '#fff'; pen.beginPath(); pen.moveTo(-6, 4); pen.lineTo(-16, 32); pen.lineTo(-8, 29); pen.lineTo(0, 33); pen.lineTo(8, 29); pen.lineTo(16, 32); pen.lineTo(6, 4); pen.fill();
    pen.strokeStyle = '#0d0b0f'; pen.lineWidth = 1.5; pen.beginPath(); pen.moveTo(-3, 6); pen.lineTo(-7, 28); pen.moveTo(3, 6); pen.lineTo(7, 28); pen.stroke();
    pen.fillStyle = '#ff4a26'; pen.beginPath(); pen.arc(0, 0, 8.5, 0, 6.3); pen.fill();
    pen.restore();
    return playing || Math.abs(racket.vx) + Math.abs(racket.vy) > 1;
  });
}
