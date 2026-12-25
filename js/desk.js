/* The retro desktop: windows you can move, and four pocket versions of real projects. */

/* ---------- Windows ---------- */
{
  const desktop = $('#desktop'), windows = $$('.win', desktop), list = $('#open-now'), time = $('#bar-time');
  const icons = new Map($$('[data-open]', desktop).map(button => [button.dataset.open, button]));
  const phone = matchMedia('(max-width: 700px)');
  let front = 1;
  // left, top, width: seven windows fit on a wide screen, fewer on a narrow one
  const places = {
    wide: { 'w-net': [126, 18, 384], 'w-calc': [524, 46, 300], 'w-qr': [838, 16, 262], 'w-type': [142, 478, 384], 'w-zupiq': [1098, 44, 252], 'w-recipe': [1086, 262, 252], 'w-money': [1104, 446, 252] },
    middle: { 'w-net': [126, 18, 384], 'w-calc': [524, 46, 300], 'w-type': [142, 478, 384] },
    narrow: { 'w-net': [126, 18, 384], 'w-type': [150, 478, 384] },
    phone: { 'w-type': [0, 0, 340] },
  };
  const raise = win => {
    windows.forEach(w => w.classList.toggle('front', w === win));
    if (win) win.style.zIndex = ++front;
  };
  const named = () => {
    const open = windows.filter(w => !w.hidden);
    list.textContent = open.map(w => $('h3', w).textContent).join(', ');
    icons.forEach((button, id) => button.classList.toggle('on', !document.getElementById(id).hidden));
  };
  const keepIn = win => {
    win.style.setProperty('--x', clamp(win.x, 0, Math.max(0, desktop.clientWidth - win.w)) + 'px');
    win.style.setProperty('--y', clamp(win.y, 0, desktop.clientHeight - 90) + 'px');
  };
  const show = (win, focus) => {
    if (phone.matches) windows.forEach(w => { if (w !== win) w.hidden = true; });
    win.hidden = false;
    keepIn(win); raise(win); named();
    win.dispatchEvent(new Event('opened'));
    if (focus) win.focus({ preventScroll: true });
  };
  windows.forEach((win, i) => {
    const bar = $('header', win), title = $('h3', win).textContent;
    win.tabIndex = -1;
    win.x = 170 + i * 22; win.y = 30 + i * 26; win.w = 300;
    bar.insertAdjacentHTML('beforeend', `<button type="button" class="x" aria-label="Close ${title}"><span aria-hidden="true">×</span></button>`);
    $('.x', bar).addEventListener('click', () => {
      win.hidden = true; named();
      raise(windows.filter(w => !w.hidden).sort((a, b) => b.style.zIndex - a.style.zIndex)[0]);
      icons.get(win.id).focus({ preventScroll: true });
    });
    win.addEventListener('pointerdown', () => raise(win));
    win.addEventListener('focusin', () => raise(win));
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('.x') || phone.matches) return;
      const from = { x: e.clientX - win.offsetLeft, y: e.clientY - win.offsetTop };
      bar.setPointerCapture(e.pointerId);
      const move = m => { win.x = m.clientX - from.x; win.y = m.clientY - from.y; keepIn(win); };
      const drop = () => { bar.removeEventListener('pointermove', move); };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', drop, { once: true });
      bar.addEventListener('pointercancel', drop, { once: true });
    });
  });
  icons.forEach((button, id) => button.addEventListener('click', () => show(document.getElementById(id), true)));

  let shape = '';
  const arrange = () => {
    const w = desktop.clientWidth, now = phone.matches ? 'phone' : w >= 1330 ? 'wide' : w >= 850 ? 'middle' : 'narrow';
    if (now !== shape) {
      shape = now;
      for (const win of windows) {
        const place = places[now][win.id];
        win.hidden = !place;
        const [x, y, width] = place || places.wide[win.id];
        win.w = width;
        win.style.setProperty('--w', width + 'px');
        if (place) { win.x = x + (now === 'wide' ? Math.max(0, (w - 1360) / 2) : 0); win.y = y; }
        else { win.x = 170 + windows.indexOf(win) * 26; win.y = 40 + windows.indexOf(win) * 18; }
      }
      raise(windows.find(win => !win.hidden));
      named();
    }
    windows.forEach(keepIn);
  };
  new ResizeObserver(arrange).observe(desktop);
  arrange();

  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
  const tell = () => { time.textContent = 'Delhi ' + clock.format(new Date()); setTimeout(tell, 60050 - Date.now() % 60000); };
  tell();
}

/* ---------- SciCalcX: reads the sum itself, without eval ---------- */
{
  const calc = $('#calc'), out = $('#c-out'), pad = $('.keys', calc);
  const names = { '*': 'times', '/': 'divided by', '-': 'minus', '+': 'plus', '^': 'to the power of', '=': 'equals', C: 'Clear', del: 'Delete', '(': 'open bracket', ')': 'close bracket', '%': 'per cent', '.': 'point', sqrt: 'square root' };
  const look = { '*': '×', '/': '÷', '-': '−' };
  const keys = 'sin cos tan ( ) ln log sqrt pi e 7 8 9 / C 4 5 6 * del 1 2 3 - ^ 0 . % + ='.split(' ');
  const calls = {
    sin: v => Math.sin(v * Math.PI / 180), cos: v => Math.cos(v * Math.PI / 180), ln: Math.log, log: Math.log10, sqrt: Math.sqrt,
    tan: v => (Math.abs(v % 180) === 90 ? NaN : Math.tan(v * Math.PI / 180)),
  };
  function solve(text) {
    const bits = text.match(/\d+\.?\d*(?:E[+-]?\d+)?|\.\d+|sin|cos|tan|ln|log|sqrt|pi|e|[-+*/^()%]/g) || [];
    if (bits.join('') !== text || !bits.length) throw 0;
    let i = 0;
    const sum = () => { let v = product(); while (bits[i] === '+' || bits[i] === '-') v = bits[i++] === '+' ? v + product() : v - product(); return v; };
    const product = () => {
      let v = signed();
      for (;;) {
        if (bits[i] === '*') { i++; v *= signed(); }
        else if (bits[i] === '/') { i++; const by = signed(); if (!by) throw 'You can’t divide by 0'; v /= by; }
        else if (bits[i] && !/^[-+)%^]/.test(bits[i]) && !(/^[\d.]/.test(bits[i]) && /[\d.]$/.test(bits[i - 1]))) v *= signed();       // 2pi and 3(4), but not 1..2
        else return v;
      }
    };
    const signed = () => (bits[i] === '-' ? (i++, -signed()) : bits[i] === '+' ? (i++, signed()) : power());
    const power = () => { const v = single(); return bits[i] === '^' ? (i++, v ** signed()) : v; };
    const single = () => {
      let v;
      const bit = bits[i++];
      if (bit === '(') { v = sum(); if (bits[i] === ')') i++; else if (i < bits.length) throw 0; }
      else if (bit === 'pi') v = Math.PI;
      else if (bit === 'e') v = Math.E;
      else if (calls[bit]) v = calls[bit](single());
      else if (/^[\d.]/.test(bit)) v = +bit;
      else throw 0;
      while (bits[i] === '%') { i++; v /= 100; }
      return v;
    };
    const v = sum();
    if (i < bits.length) throw 0;
    if (!Number.isFinite(v)) throw 'No real answer';
    return String(+v.toPrecision(11)).replace('e', 'E');
  }
  let text = '', fresh = false;
  const show = message => { out.textContent = message || text.replace(/[*/-]/g, c => look[c]) || '0'; };
  const press = key => {
    if (key === 'C') text = '';
    else if (key === 'del') text = fresh ? '' : text.replace(/(?:sin|cos|tan|ln|log|sqrt)\(?$|pi$|.$/, '');
    else if (key === '=') {
      try { text = solve(text); fresh = true; show(); } catch (why) { show(why || 'That doesn’t add up'); fresh = false; }
      return;
    } else {
      if (fresh && !/^[-+*/^%]$/.test(key)) text = '';
      if (text.length < 40) text += calls[key] ? key + '(' : key;
    }
    fresh = false;
    show();
  };
  for (const key of keys) {
    const button = pad.appendChild(Object.assign(document.createElement('button'), { type: 'button', textContent: look[key] || key, className: key === '=' ? 'eq' : '' }));
    if (names[key]) button.setAttribute('aria-label', names[key]);
    button.addEventListener('click', () => press(key));
  }
  calc.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = { Backspace: 'del', Delete: 'C', x: '*' }[e.key] || e.key;
    if (key === 'Enter' || key === ' ') return;
    if (keys.includes(key)) { e.preventDefault(); press(key); }
  });
  calc.solve = solve;
}

/* ---------- LinkQR: a small QR code writer (byte mode, medium error correction, versions 1 to 9) ---------- */
{
  // for each version: error-correction bytes per block, then pairs of (blocks, data bytes in each)
  const shapes = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37]];
  const marks = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
  const times = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) r = (r << 1) ^ ((r >>> 7) * 0x11d) ^ (((b >>> i) & 1) * a); return r; };
  const masks = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

  function code(text) {
    const bytes = new TextEncoder().encode(text);
    const room = shapes.map(([, ...g]) => { let n = 0; for (let i = 0; i < g.length; i += 2) n += g[i] * g[i + 1]; return n; });
    const version = room.findIndex(n => bytes.length + 2 <= n) + 1;
    if (!version) return null;

    // message: mode, length, text, padding
    const bits = [];
    const push = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
    push(4, 4); push(bytes.length, 8); bytes.forEach(b => push(b, 8));
    push(0, Math.min(4, room[version - 1] * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    for (let pad = 0xec; bits.length < room[version - 1] * 8; pad ^= 0xec ^ 0x11) push(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

    // Reed-Solomon bytes for each block, then the blocks woven together
    const [extra, ...groups] = shapes[version - 1], divisor = new Array(extra).fill(0);
    divisor[extra - 1] = 1;
    for (let i = 0, root = 1; i < extra; i++, root = times(root, 2)) {
      for (let j = 0; j < extra; j++) divisor[j] = times(divisor[j], root) ^ (divisor[j + 1] || 0);
    }
    const blocks = [];
    for (let g = 0, at = 0; g < groups.length; g += 2) {
      for (let n = 0; n < groups[g]; n++) {
        const part = data.slice(at, at += groups[g + 1]), rest = new Array(extra).fill(0);
        for (const b of part) { const lead = b ^ rest.shift(); rest.push(0); divisor.forEach((d, i) => { rest[i] ^= times(d, lead); }); }
        blocks.push([part, rest]);
      }
    }
    const woven = [], longest = Math.max(...blocks.map(b => b[0].length));
    for (let i = 0; i < longest; i++) for (const [part] of blocks) if (i < part.length) woven.push(part[i]);
    for (let i = 0; i < extra; i++) for (const [, rest] of blocks) woven.push(rest[i]);

    // the fixed patterns
    const size = version * 4 + 17, make = () => Array.from({ length: size }, () => new Uint8Array(size)), grid = make(), fixed = make();
    const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { grid[y][x] = on ? 1 : 0; fixed[y][x] = 1; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
    }
    const spots = marks[version - 1], last = spots[spots.length - 1];
    for (const cx of spots) for (const cy of spots) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6)) continue;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    }
    const format = mask => {
      let rest = mask;
      for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
      const word = ((mask << 10) | rest) ^ 0x5412, bit = i => (word >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, 1);
    };
    format(0);
    if (version > 6) {
      let rest = version;
      for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
      const word = (version << 12) | rest;
      for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3), on = (word >>> i) & 1; set(a, b, on); set(b, a, on); }
    }

    // the message, in columns that go up and down from the right
    let n = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let down = 0; down < size; down++) for (let j = 0; j < 2; j++) {
        const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - down : down;
        if (!fixed[y][x] && n < woven.length * 8) { grid[y][x] = (woven[n >>> 3] >>> (7 - (n & 7))) & 1; n++; }
      }
    }

    // try all eight masks and keep the one that is easiest to scan
    const flip = mask => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && masks[mask](x, y) === 0) grid[y][x] ^= 1; };
    const cost = () => {
      let total = 0, dark = 0;
      for (const at of [(a, b) => grid[a][b], (a, b) => grid[b][a]]) for (let a = 0; a < size; a++) {
        let line = '', run = 0;
        for (let b = 0; b < size; b++) { line += at(a, b); run = b && at(a, b) === at(a, b - 1) ? run + 1 : 1; if (run === 5) total += 3; else if (run > 5) total++; }
        for (const look of ['00001011101', '10111010000']) for (let k = line.indexOf(look); k >= 0; k = line.indexOf(look, k + 1)) total += 40;
      }
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        dark += grid[y][x];
        if (x && y && grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) total += 3;
      }
      return total + Math.floor(Math.abs(dark / size / size - .5) * 20) * 10;
    };
    let best = 0, least = Infinity;
    for (let mask = 0; mask < 8; mask++) { flip(mask); format(mask); const c = cost(); if (c < least) { least = c; best = mask; } flip(mask); }
    flip(best); format(best);
    return grid;
  }

  const field = $('#q-text'), canvas = $('#q-code'), pen = canvas.getContext('2d');
  const draw = () => {
    const text = field.value.trim(), grid = text && code(text);
    if (!grid) { canvas.width = canvas.width; canvas.setAttribute('aria-label', 'Type a link to see its QR code'); return; }
    canvas.width = canvas.height = grid.length + 8;             // four empty modules on every side
    pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.fillStyle = '#0d0b0f';
    grid.forEach((row, y) => row.forEach((on, x) => { if (on) pen.fillRect(x + 4, y + 4, 1, 1); }));
    canvas.setAttribute('aria-label', 'QR code for ' + text);
  };
  field.addEventListener('input', draw);
  draw();
}

/* ---------- KeyBlitz: a one-line typing test ---------- */
{
  const line = $('#k-line'), field = $('#k-text'), out = $('#k-out');
  const lines = ['your code stays on your own laptop', 'the docs should always match the code', 'an open model still runs in twenty years', 'one bad template should not block the rest'];
  const kept = { get: () => { try { return +localStorage.getItem('keyblitz-best') || 0; } catch { return 0; } }, set: v => { try { localStorage.setItem('keyblitz-best', v); } catch { /* private windows keep nothing */ } } };
  let which = 0, start = 0, keys = 0, wrong = 0;
  const paint = () => {
    const typed = field.value;
    line.innerHTML = [...lines[which]].map((c, i) => `<span class="${i < typed.length ? (typed[i] === c ? 'ok' : 'no') : ''}">${c}</span>`).join('');
  };
  field.addEventListener('input', e => {
    const want = lines[which], typed = field.value;
    if (!start && typed) { start = performance.now(); keys = wrong = 0; out.textContent = 'Go.'; }
    if (!typed) { start = 0; out.textContent = 'The clock starts with your first key.'; }
    if (!(e.inputType || '').startsWith('delete') && typed) { keys++; if (typed[typed.length - 1] !== want[typed.length - 1]) wrong++; }
    if (typed === want) {
      const speed = Math.round(want.length / 5 / ((performance.now() - start) / 60000)), best = Math.max(kept.get(), speed < 260 ? speed : 0);
      kept.set(best);
      out.textContent = `${speed} words a minute, ${Math.round((1 - wrong / keys) * 100)}% right. Your best is ${best}.`;
      which = (which + 1) % lines.length; start = 0; field.value = '';
    }
    paint();
  });
  field.addEventListener('keydown', e => e.stopPropagation());
  if (kept.get()) out.textContent = `Your best is ${kept.get()} words a minute. The clock starts with your first key.`;
  paint();
}

/* ---------- Private network: follow one request around four Macs ---------- */
{
  const net = $('#net'), map = $('.macs', net), log = $('#n-log'), send = $('#n-send'), cut = $('#n-cut');
  const mac = { dns: $('#n-dns'), edge: $('#n-edge'), a: $('#n-a'), b: $('#n-b') };
  let turn = 'a', off = false, busy = false;
  const spot = el => { const m = map.getBoundingClientRect(), s = $('svg', el).getBoundingClientRect(); return { x: s.left - m.left + s.width / 2, y: s.top - m.top + s.height / 2 }; };
  const wait = ms => new Promise(done => setTimeout(done, still ? ms / 2 : ms));
  const go = async (dot, from, to) => {
    const a = spot(from), b = spot(to);
    from.classList.remove('busy');
    if (!still) await dot.animate([{ transform: `translate(${a.x}px, ${a.y}px)` }, { transform: `translate(${b.x}px, ${b.y}px)` }], { duration: 480, easing: 'ease-in-out', fill: 'forwards' }).finished;
    to.classList.add('busy');
  };
  send.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const dot = map.appendChild(document.createElement('i')), home = spot(mac.dns);
    dot.style.transform = `translate(${home.x}px, ${home.y}px)`;
    const name = off ? 'b' : turn, back = mac[name];
    turn = name === 'a' ? 'b' : 'a';
    mac.dns.classList.add('busy'); log.textContent = 'The DNS on this Mac says where the site lives.';
    await wait(900);
    await go(dot, mac.dns, mac.edge); log.textContent = off ? 'nginx knows A is gone, so it picks B.' : `nginx picks backend ${name.toUpperCase()} this time.`;
    await wait(700);
    await go(dot, mac.edge, back); log.textContent = `Backend ${name.toUpperCase()} answers over HTTPS.`;
    await wait(600);
    await go(dot, back, mac.edge); await go(dot, mac.edge, mac.dns);
    mac.dns.classList.remove('busy'); dot.remove();
    log.textContent = off ? 'Answered by B. Nobody noticed A was gone.' : `Answered by ${name.toUpperCase()}. The next one goes to ${turn.toUpperCase()}.`;
    busy = false;
  });
  cut.addEventListener('click', () => {
    off = !off;
    mac.a.classList.toggle('down', off);
    cut.setAttribute('aria-pressed', off);
    cut.textContent = off ? 'Plug A back in' : 'Unplug A';
    log.textContent = off ? 'Backend A is off. Send a request and see.' : 'nginx shares requests between A and B.';
  });
}
