/* EngageIQ: a face made of circles and squares that acts out each pull request. Then the magazine covers. */
{
  const face = $('#face'), steps = $$('.tour li'), pupils = $('.pupils', face), lines = $$('.gaze path', face), svg = $('svg', face);
  let now = null, x = 0, y = 0;
  const show = step => {
    if (step === now) return;
    now = step;
    steps.forEach(li => li.classList.toggle('on', li === step));
    face.dataset.state = step.dataset.state;
  };
  // The step nearest to the middle of the free part of the screen is the one being acted out.
  scene($('.tour'), dt => {
    const middle = innerHeight * (innerWidth <= 700 ? .68 : .5);
    let best = steps[0], gap = Infinity;
    for (const li of steps) {
      const box = li.getBoundingClientRect(), d = Math.abs(box.top + box.height / 2 - middle);
      if (d < gap) { gap = d; best = li; }
    }
    show(best);
    const box = svg.getBoundingClientRect(), k = 600 / box.width;
    let dx = (mouse.x - box.left - box.width / 2) * k, dy = (mouse.y - box.top - box.height * .53) * k;
    if (!mouse.seen || still) { dx = 220; dy = 60; }                 // looking at the text beside it
    const far = Math.hypot(dx, dy) || 1, gx = dx / far * Math.min(22, far / 9), gy = dy / far * Math.min(20, far / 9);
    const nx = still ? gx : chase(x, gx, 14, dt), ny = still ? gy : chase(y, gy, 14, dt), moving = Math.abs(nx - x) + Math.abs(ny - y) > .05;
    x = nx; y = ny;
    pupils.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    lines.forEach((line, i) => { const ex = i ? 372 : 228; line.setAttribute('d', `M${ex + x} ${316 + y}L${ex + x * 26} ${316 + y * 26}`); });
    return moving;
  });
  steps.forEach(li => li.addEventListener('focusin', () => show(li)));
  onScreen(face);
}

/* ---------- Writing: the year in the quote runs forward as you scroll, and the covers tilt ---------- */
if (!still) {
  const year = $('#year'), quote = $('.writing blockquote');
  scene(quote, () => {
    const box = quote.getBoundingClientRect();
    const t = part(innerHeight - box.top, innerHeight * .28, innerHeight * .38 + box.height * .75);
    const text = String(Math.round(mix(2026, 2046, t)));
    if (year.textContent !== text) year.textContent = text;
  });
  $$('.cover').forEach(cover => {
    const tilt = (x, y) => { cover.style.setProperty('--tx', x.toFixed(1) + 'deg'); cover.style.setProperty('--ty', y.toFixed(1) + 'deg'); };
    cover.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const box = cover.parentElement.getBoundingClientRect();
      tilt(mix(7, -7, clamp((e.clientY - box.top) / cover.offsetHeight)), mix(-9, 9, clamp((e.clientX - box.left) / box.width)));
    });
    cover.addEventListener('pointerleave', () => tilt(0, 0));
  });
}
