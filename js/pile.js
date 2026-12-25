/* Skills as stickers with some weight to them. Each is a rod with two round ends; the ends move, the rod keeps its length.
   The more projects a skill is in, the bigger its sticker. */
{
  const pile = $('#pile'), used = $('#used'), items = $$('li', pile);
  const looks = [
    { bg: '#ffd60a', fg: '#0d0b0f', ff: 'var(--loud)', fw: 900, wd: '120%', ls: '0', caps: true },
    { bg: '#ff4a26', fg: '#0d0b0f' },
    { bg: '#ffbcd3', fg: '#2a0714', ff: 'var(--book)', st: 'italic', fw: 600 },
    { bg: '#0d0b0f', fg: '#9dffb8', ff: 'var(--crt)', fw: 400, ls: '0' },
    { bg: '#a4d6ff', fg: '#0d0b0f' },
    { bg: '#fff', fg: '#0d0b0f', ff: 'var(--pixel)', fw: 600, ls: '0' },
    { bg: '#00a562', fg: '#0d0b0f', ff: 'var(--loud)', fw: 900, wd: '70%', ls: '.01em', caps: true },
    { bg: '#ddd4ff', fg: '#0d0b0f', ff: 'var(--sign)', fw: 600, ls: '-.02em' },
    { bg: '#2046ff', fg: '#fff' },
  ];
  const buttons = items.map((li, i) => {
    const name = li.textContent.trim(), where = li.dataset.in, count = where ? where.split(/, | and /).length : 0, look = looks[i % looks.length];
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    li.textContent = ''; li.append(button);
    const size = [22, 28, 34, 41, 46, 54, 54, 66][count];
    li.style.setProperty('--size', size);
    for (const [key, value] of Object.entries(look)) if (key !== 'caps') button.style.setProperty('--' + key, value);
    if (look.caps) button.style.textTransform = 'uppercase';
    if (!still) button.style.rotate = '0deg';
    const tell = () => {
      buttons.forEach(b => b.classList.toggle('on', b === button));
      used.textContent = where ? `${name} is in ${where}.` : `I also use ${name}.`;
    };
    button.addEventListener('click', tell);
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) tell(); });
    return button;
  });

  if (still) pile.classList.add('flat');
  else {
    let w = 0, h = 0, rods = [], held = null, asleep = false, calm = 0;
    // First they stand in neat rows, so everything can be read. Gravity starts when you get here.
    const place = () => {
      pile.style.height = '';
      w = pile.clientWidth; h = pile.clientHeight;
      pile.style.setProperty('--fit', clamp(w / 1380, .56, 1.6).toFixed(3));
      const sizes = buttons.map(b => [b.offsetWidth, b.offsetHeight]);
      let x = 14, y = 10, tall = 0;
      rods = sizes.map(([bw, bh], i) => {
        if (x + bw > w - 14) { x = 14; y += tall + 8; tall = 0; }
        const r = bh / 2, rod = { r, half: bw / 2, ax: x + r, ay: y + r, bx: x + bw - r, by: y + r, long: Math.max(1, bw - bh), li: items[i], button: buttons[i], weight: bw * bh };
        rod.pax = rod.ax - Math.sin(i * 7) * .6; rod.pay = rod.ay; rod.pbx = rod.bx + Math.sin(i * 3) * .6; rod.pby = rod.by;
        x += bw + 8; tall = Math.max(tall, bh);
        return rod;
      });
      if (y + tall + 10 > h) { h = Math.ceil(y + tall + 10); pile.style.height = h + 'px'; }
      asleep = false; calm = 0;
      paint();
      wake();
    };
    const paint = () => rods.forEach(rod => {
      const angle = Math.atan2(rod.by - rod.ay, rod.bx - rod.ax);
      rod.li.style.transform = `translate(${((rod.ax + rod.bx) / 2 - rod.half).toFixed(1)}px, ${((rod.ay + rod.by) / 2 - rod.r).toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`;
    });

    // The two closest points of two rods, as how far along each one they are.
    const closest = (p, q) => {
      const ux = p.bx - p.ax, uy = p.by - p.ay, vx = q.bx - q.ax, vy = q.by - q.ay, wx = p.ax - q.ax, wy = p.ay - q.ay;
      const a = ux * ux + uy * uy, b = ux * vx + uy * vy, c = vx * vx + vy * vy, d = ux * wx + uy * wy, e = vx * wx + vy * wy, D = a * c - b * b;
      let s = D > 1e-6 ? clamp((b * e - c * d) / D) : .5, t = c > 1e-6 ? (b * s + e) / c : 0;
      if (t < 0) { t = 0; s = clamp(-d / a); } else if (t > 1) { t = 1; s = clamp((b - d) / a); }
      return [s, t];
    };
    const nudge = (rod, t, x, y) => {
      // Push at one spot along the rod: the nearer end takes more of it.
      const a = 1 - t, b = t, k = 1 / (a * a + b * b);
      rod.ax += x * a * k; rod.ay += y * a * k; rod.bx += x * b * k; rod.by += y * b * k;
    };
    const straighten = rod => {
      const dx = rod.bx - rod.ax, dy = rod.by - rod.ay, d = Math.hypot(dx, dy) || 1, k = (d - rod.long) / d / 2;
      rod.ax += dx * k; rod.ay += dy * k; rod.bx -= dx * k; rod.by -= dy * k;
    };
    const walls = (rod, grip) => {
      for (const end of ['a', 'b']) {
        const x = end + 'x', y = end + 'y';
        if (rod[x] < rod.r) rod[x] = rod.r; else if (rod[x] > w - rod.r) rod[x] = w - rod.r;
        if (rod[y] > h - rod.r) { rod[y] = h - rod.r; if (grip) rod['p' + x] += (rod[x] - rod['p' + x]) * .12; }     // the floor has some grip
        else if (rod[y] < rod.r - h * .5) rod[y] = rod.r - h * .5;
      }
    };
    const step = dt => {
      const g = 2100 * dt * dt;
      let fastest = 0;
      for (const rod of rods) {
        for (const end of ['a', 'b']) {
          const x = rod[end + 'x'], y = rod[end + 'y'], vx = (x - rod['p' + end + 'x']) * .992, vy = (y - rod['p' + end + 'y']) * .992;
          rod['p' + end + 'x'] = x; rod['p' + end + 'y'] = y;
          rod[end + 'x'] = x + clamp(vx, -44, 44); rod[end + 'y'] = y + clamp(vy, -44, 44) + g;
          fastest = Math.max(fastest, Math.abs(vx) + Math.abs(vy));
        }
        // Words that land upside down slowly turn the right way up.
        const dx = rod.bx - rod.ax;
        if (dx < rod.long * .35) { const lift = (.35 - dx / rod.long) * .5; rod.bx += lift; rod.ax -= lift; }
      }
      if (held) {
        const { rod, t } = held, x = mix(rod.ax, rod.bx, t), y = mix(rod.ay, rod.by, t);
        nudge(rod, t, clamp((held.x - x) * .3, -60, 60), clamp((held.y - y) * .3, -60, 60));
      }
      for (let pass = 0; pass < 7; pass++) {
        rods.forEach(straighten);
        for (let i = 0; i < rods.length; i++) for (let j = i + 1; j < rods.length; j++) {
          const p = rods[i], q = rods[j], reach = p.r + q.r;
          if (Math.max(p.ax, p.bx) + reach < Math.min(q.ax, q.bx) || Math.max(q.ax, q.bx) + reach < Math.min(p.ax, p.bx) || Math.max(p.ay, p.by) + reach < Math.min(q.ay, q.by) || Math.max(q.ay, q.by) + reach < Math.min(p.ay, p.by)) continue;
          const [s, t] = closest(p, q);
          let nx = mix(p.ax, p.bx, s) - mix(q.ax, q.bx, t), ny = mix(p.ay, p.by, s) - mix(q.ay, q.by, t), d = Math.hypot(nx, ny);
          if (d >= reach) continue;
          if (d < .01) { nx = 0; ny = -1; d = 1; }
          const deep = (reach - d) * .5, share = q.weight / (p.weight + q.weight);
          nudge(p, s, nx / d * deep * share, ny / d * deep * share);
          nudge(q, t, -nx / d * deep * (1 - share), -ny / d * deep * (1 - share));
        }
        for (const rod of rods) walls(rod, true);
      }
      // A small one under a heavy pile keeps its length and stays inside.
      for (const rod of rods) for (let n = 0; n < 4; n++) { straighten(rod); walls(rod, false); }
      calm = fastest < .32 && !held ? calm + 1 : 0;
      if (calm > 50) asleep = true;
    };

    let left = 0;
    scene(pile, dt => {
      if (asleep || pile.getBoundingClientRect().top > innerHeight * .82) return false;
      left = Math.min(left + dt, .05);
      while (left >= 1 / 120) { step(1 / 120); left -= 1 / 120; }
      paint();
      return !asleep;
    });

    pile.addEventListener('pointerdown', e => {
      const button = e.target.closest('button');
      if (!button) return;
      const rod = rods.find(r => r.button === button), box = pile.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      const dx = rod.bx - rod.ax, dy = rod.by - rod.ay, t = clamp(((x - rod.ax) * dx + (y - rod.ay) * dy) / (dx * dx + dy * dy || 1));
      held = { rod, t, x, y }; asleep = false; calm = 0;
      button.setPointerCapture(e.pointerId);
      const move = m => { const b = pile.getBoundingClientRect(); held.x = m.clientX - b.left; held.y = clamp(m.clientY - b.top, -60, h); wake(); };
      const drop = () => { held = null; for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.removeEventListener(type, drop); button.removeEventListener('pointermove', move); };
      button.addEventListener('pointermove', move);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, drop);
      wake();
    });

    let known = 0;
    new ResizeObserver(() => { if (pile.clientWidth !== known) { known = pile.clientWidth; place(); } }).observe(pile);
    if (document.fonts) document.fonts.ready.then(place);
  }
}

/* The last thing on the page: the same stretching letters as the first. */
stretchy($$('.bye .word'), .3);
