/* The stack of project sheets, and the working thing inside each one. */
stretchy([$('.huge .word')], .38);

/* ---------- The stack ----------
   A sheet taller than the screen scrolls to its end before it sticks, and shrinks back a little while the next one slides over it. */
{
  const stack = $('.stack'), cards = $$('.card');
  const settle = () => cards.forEach(card => card.style.setProperty('--stick', Math.min(0, innerHeight - card.offsetHeight) - 44 + 'px'));
  if (!still) {
    const sizes = new ResizeObserver(settle);
    cards.forEach(card => sizes.observe(card));
    addEventListener('resize', settle);
    settle();
    scene(stack, () => {
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        const covered = soft(part(innerHeight - next.getBoundingClientRect().top, 0, innerHeight));
        const scale = covered > 0 && covered < 1 ? (1 - covered * .07).toFixed(4) : '';
        if (card.at !== scale) { card.at = scale; card.style.scale = scale; card.style.transformOrigin = `50% ${Math.max(0, card.offsetHeight - innerHeight * .5)}px`; }
      });
    });
    // Tabbing into a sheet that is covered brings it back out.
    stack.addEventListener('focusin', e => {
      const card = e.target.closest('.card'), next = card && card.nextElementSibling;
      if (!next || next.getBoundingClientRect().top > e.target.getBoundingClientRect().bottom + 90) return;
      let top = stack.getBoundingClientRect().top + scrollY;
      for (let c = card.previousElementSibling; c; c = c.previousElementSibling) top += c.offsetHeight;
      const y = top + e.target.getBoundingClientRect().top - card.getBoundingClientRect().top - innerHeight * .4;
      scrollTo({ top: Math.min(y, top + Math.max(0, card.offsetHeight - innerHeight) + 44), behavior: 'instant' });
    });
  }
}

/* ---------- DocGuard in miniature: code on one side, claims about it on the other ---------- */
{
  const plush = $('#plush'), hop = () => {
    if (!still) plush.animate([{ translate: '0 0' }, { translate: '0 -26px' }, { translate: '0 0' }, { translate: '0 -9px' }, { translate: '0 0' }], { duration: 620, easing: 'ease-out' });
  };
  const code = { timeout: 45, retries: 3, cache: true }, docs = { timeout: 30, retries: 3, cache: true };
  const lines = $$('.prose li');
  const notes = ['Names the setting. Caught by rule.', 'A paraphrase. The local model decides.', 'Names the setting. Caught by rule.', 'Names the setting. Caught by rule.'];
  const word = { timeout: v => v, retries: v => v, cache: v => (v ? 'cached' : 'not cached') };
  const fields = { timeout: $('#d-timeout'), retries: $('#d-retries') };
  let had = 2;
  const render = fixed => {
    let wrong = 0;
    lines.forEach((li, i) => {
      const key = li.dataset.key, stale = code[key] !== docs[key], mended = !!fixed && fixed.includes(key);
      wrong += stale;
      li.classList.toggle('stale', stale);
      li.classList.toggle('fixed', mended);
      $('b', li).textContent = word[key](docs[key]);
      $('small', li).textContent = stale ? notes[i] : mended ? 'Fixed.' : '';
    });
    $('#d-cache').textContent = code.cache ? 'True' : 'False';
    $('#d-verdict').textContent = wrong ? `${wrong} ${wrong === 1 ? 'sentence is' : 'sentences are'} now wrong.` : 'The docs match the code.';
    $('#d-fix').hidden = !wrong;
    if (wrong > had || fixed) hop();
    had = wrong;
  };
  for (const [key, field] of Object.entries(fields)) {
    field.addEventListener('input', () => { const v = parseInt(field.value, 10); if (v > 0) { code[key] = v; render(); } });
    field.addEventListener('change', () => { field.value = code[key]; });
    field.parentElement.addEventListener('click', e => {
      const step = +e.target.dataset.step;
      if (!step) return;
      field.value = code[key] = clamp(code[key] + step, +field.min, +field.max);
      render();
    });
  }
  $('#d-cache').addEventListener('click', () => { code.cache = !code.cache; render(); });
  $('#d-fix').addEventListener('click', () => {
    const changed = Object.keys(code).filter(key => code[key] !== docs[key]);
    Object.assign(docs, code);
    $$('.set small').forEach((note, i) => { note.textContent = '# was ' + [docs.timeout, docs.retries, docs.cache ? 'True' : 'False'][i]; });
    render(changed);
    fields.timeout.focus({ preventScroll: true });
  });
  render();

  // New pupils over the old ones, so the toys can look at you. Centre x, centre y, radius x, radius y, in picture pixels.
  const eyes = [[177, 300, 43, 41], [312, 272, 45, 43], [576, 200, 48, 40, 1], [716.5, 228.5, 46, 40, 1], [917.5, 155, 52, 48], [1050, 127.5, 48.5, 46], [1297, 259, 49, 44], [1452.5, 264, 48, 44], [1695, 174, 35.5, 33.5], [1784, 197, 37, 33]].map(([x, y, rx, ry, lens]) => {
    const eye = plush.appendChild(document.createElement('span'));
    if (lens) eye.className = 'lens';
    Object.assign(eye.style, { left: (x - rx) / 19.52 + '%', top: (y - ry) / 4.16 + '%', width: rx * 2 / 19.52 + '%', height: ry * 2 / 4.16 + '%' });
    return { eye, x: x / 1952, y: y / 416, ex: .42, ey: 0 };
  });
  scene(plush, dt => {
    const box = plush.getBoundingClientRect();
    let moving = false;
    for (const e of eyes) {
      const dx = mouse.x - box.left - e.x * box.width, dy = mouse.y - box.top - e.y * box.height, far = Math.hypot(dx, dy) || 1, much = Math.min(1, far / 130);
      const gx = mouse.seen ? dx / far * much * .46 : .42, gy = mouse.seen ? dy / far * much * .3 : 0;
      const nx = still ? gx : chase(e.ex, gx, 12, dt), ny = still ? gy : chase(e.ey, gy, 12, dt);
      if (Math.abs(nx - e.ex) + Math.abs(ny - e.ey) > .0008) moving = true;
      e.ex = nx; e.ey = ny;
      e.eye.style.setProperty('--ex', (nx * 100).toFixed(1) + '%');
      e.eye.style.setProperty('--ey', (ny * 100).toFixed(1) + '%');
    }
    return moving;
  });
}

/* ---------- Terminal: sample output from the two write-ups, streamed like a local model ---------- */
{
  const screen = $('#screen'), outputs = {};
  for (const pre of [...screen.children, ...$('#more').content.children]) outputs[pre.dataset.out] = pre.cloneNode(true);
  const toEnd = () => { screen.scrollTop = screen.scrollHeight; };
  let finish = () => {};
  const run = name => {
    finish();
    const block = outputs[name].cloneNode(true), walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT), parts = [];
    while (walker.nextNode()) parts.push([walker.currentNode, [...walker.currentNode.data]]);
    screen.append(block);
    while (screen.children.length > 8) screen.firstElementChild.remove();
    if (still) return toEnd();

    // The command shows at once; its answer arrives a few characters at a time.
    screen.setAttribute('aria-busy', 'true');
    parts.shift();
    parts.forEach(([node]) => { node.data = ''; });
    toEnd();
    let at = 0, now = 0;
    const timer = setInterval(() => {
      for (let budget = 9; budget > 0 && now < parts.length;) {
        const [node, chars] = parts[now], take = Math.min(budget, chars.length - at);
        at += take; budget -= take;
        node.data = chars.slice(0, at).join('');
        if (at === chars.length) { now++; at = 0; }
      }
      toEnd();
      if (now === parts.length) finish();
    }, 24);
    finish = () => {
      clearInterval(timer);
      parts.forEach(([node, chars]) => { node.data = chars.join(''); });
      screen.removeAttribute('aria-busy');
      toEnd();
      finish = () => {};
    };
  };
  $$('[data-run]').forEach(button => button.addEventListener('click', () => {
    run(button.dataset.run);
    boo();
    // On a phone the monitor sits below the buttons, so bring it into view.
    if (screen.getBoundingClientRect().top > innerHeight - 160) screen.scrollIntoView({ block: 'center' });
  }));
  toEnd();
  if (document.fonts) document.fonts.ready.then(toEnd);

  // The ghost keeps its distance, but not much.
  const card = $('.haunted'), ghost = $('#spook'), at = { x: 0, y: 0, lean: 0, set: false };
  const boo = () => { if (!still) ghost.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-34px) rotate(-14deg) scale(1.25)' }, { transform: 'rotate(10deg)' }, { transform: 'none' }], { duration: 700, easing: 'ease-out' }); };
  scene(card, (dt, now) => {
    const box = card.getBoundingClientRect(), monitor = $('.crt').getBoundingClientRect(), size = ghost.offsetWidth;
    const home = { x: monitor.right - box.left - size * 1.25, y: monitor.top - box.top - size * .72 };
    const near = mouse.seen && mouse.y > Math.max(box.top, 0) && mouse.y < box.bottom && !still;
    const to = near ? { x: mouse.x - box.left + size * .35, y: mouse.y - box.top - size * 1.2 } : home;
    if (!at.set) { Object.assign(at, home); at.set = true; }
    const x = still ? home.x : chase(at.x, clamp(to.x, 4, box.width - size - 4), 2.6, dt), y = still ? home.y : chase(at.y, clamp(to.y, 4, box.height - size - 4), 2.6, dt);
    at.lean = chase(at.lean, clamp((x - at.x) / dt / 22, -24, 24), 6, dt);
    at.x = x; at.y = y;
    const bob = still ? 0 : Math.sin(now * 2.1) * 7;
    ghost.style.transform = `translate(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px) rotate(${at.lean.toFixed(1)}deg)`;
    return !still;
  });
}

/* ---------- InfraBay: the house draws itself as the sheet comes up ---------- */
{
  const house = $('#house'), layers = [['plan', 0, .34], ['walls', .22, .66], ['roof', .58, .84], ['crane', .72, 1]].map(([name, from, to]) => ({ name, from, to, el: $('.' + name, house), again: 0 }));
  const buttons = $$('[data-part]');
  let progress = 1, now = 0;
  if (!still) {
    scene(house, (dt, time) => {
      now = time;
      const box = house.getBoundingClientRect();
      progress = part(innerHeight - box.top, innerHeight * .1, innerHeight * .8);
      let busy = false;
      for (const layer of layers) {
        let p = part(progress, layer.from, layer.to);
        if (layer.again) {
          const t = (time - layer.again) / 1.3;
          if (t < 1) { p = Math.min(p, soft(clamp(t))); busy = true; }
          else { layer.again = 0; layer.el.classList.remove('on'); buttons.forEach(b => b.dataset.part === layer.name && b.classList.remove('on')); }
        }
        const value = p.toFixed(3);
        if (layer.shown !== value) { layer.shown = value; layer.el.style.setProperty('--p', value); }
      }
      return busy;
    });
    buttons.forEach(button => button.addEventListener('click', () => {
      layers.find(layer => layer.name === button.dataset.part).again = performance.now() / 1000;
      button.classList.add('on');
      if (house.getBoundingClientRect().top > innerHeight - 160) house.scrollIntoView({ block: 'center' });
      wake();
    }));
  }
}

/* ---------- Crop yield: rain makes the cartoon field grow, up to a point ---------- */
{
  const farm = $('#farm'), rain = $('#rain'), rows = $$('.row', farm);
  const water = () => {
    const wet = rain.value / 100, grow = wet < .6 ? .4 + wet : Math.max(.55, 1 - (wet - .6) * 1.15);
    farm.style.setProperty('--wet', wet < .12 ? 0 : (wet * .9).toFixed(2));
    rain.style.setProperty('--level', rain.value + '%');
    rows.forEach((row, i) => { row.firstElementChild.style.transitionDelay = i * 45 + 'ms'; row.firstElementChild.style.setProperty('--grow', grow.toFixed(2)); });
  };
  rain.addEventListener('input', water);
  water();
  onScreen($('.crop'));
}

/* ---------- EduTrack: a quiz that marks itself ---------- */
{
  const quiz = $('#quiz'), mark = $('#mark'), sets = $$('fieldset', quiz);
  const tick = '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M8 32L28 52L72 8"/></svg>', cross = '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M20 10L60 52M60 8L18 54"/></svg>';
  quiz.addEventListener('submit', e => e.preventDefault());
  quiz.addEventListener('change', e => {
    const set = e.target.closest('fieldset'), good = e.target.value === set.dataset.answer;
    const old = $('svg', set);
    if (old) old.remove();
    set.insertAdjacentHTML('beforeend', good ? tick : cross);
    set.dataset.good = good;
    $$('label', set).forEach(label => label.classList.toggle('right', $('input', label).value === set.dataset.answer && good));
    const done = sets.filter(s => s.dataset.good).length, score = sets.filter(s => s.dataset.good === 'true').length;
    mark.textContent = done < sets.length ? (good ? 'Right.' : 'Not quite. Try another.') : score === sets.length ? '3 out of 3. You were.' : `${score} out of 3. The answers are all on this page.`;
  });
}
