/* Shared by every section: small helpers, one animation clock, letters that stretch, and the menu. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (query, from = document) => from.querySelector(query);
const $$ = (query, from = document) => [...from.querySelectorAll(query)];
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v || 0));   // never NaN, even while the window has no size
const mix = (a, b, t) => a + (b - a) * t;
const soft = t => t * t * (3 - 2 * t);                            // eases in and out
const part = (t, from, to) => clamp((t - from) / (to - from));    // how far t has got from one point to another
const chase = (now, goal, speed, dt) => goal + (now - goal) * Math.exp(-speed * dt);

/* ---------- One clock ----------
   A scene is drawn only while it is near the screen. It returns true if it wants another frame,
   and when no scene does, the clock stops until you scroll, point or resize. */
const scenes = [];
let ticking = 0, before = 0;
const wake = () => { ticking = ticking || requestAnimationFrame(tick); };
function tick(now) {
  const dt = clamp((now - before) / 1000, .004, now - before > 200 ? .016 : .05);
  before = now; ticking = 0;
  let again = false;
  for (const s of scenes) if (s.near && s.draw(dt, now / 1000)) again = true;
  if (again) wake();
}
function scene(el, draw, margin = 0) {
  const s = { draw, near: false };
  scenes.push(s);
  new IntersectionObserver(seen => {
    s.near = seen[seen.length - 1].isIntersecting;
    if (s.near) wake();
  }, { root: document, rootMargin: `${margin}px 0px` }).observe(el);
  return s;
}
/* CSS animations only run while their section is on screen. */
const onScreen = el => new IntersectionObserver(seen => el.classList.toggle('seen', seen[seen.length - 1].isIntersecting)).observe(el);

const mouse = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
for (const type of ['pointermove', 'pointerdown']) {
  addEventListener(type, e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; wake(); }, { passive: true });
}
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', wake);

/* A canvas that stays sharp and knows its size in CSS pixels. */
function sharp(canvas) {
  const pen = canvas.getContext('2d'), size = { w: 0, h: 0, pen };
  const fit = () => {
    const k = Math.min(devicePixelRatio || 1, 2);
    size.w = canvas.clientWidth; size.h = canvas.clientHeight;
    canvas.width = Math.round(size.w * k); canvas.height = Math.round(size.h * k);
    pen.setTransform(k, 0, 0, k, 0, 0);
    size.changed = true;
    wake();
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  return size;
}

/* ---------- Letters that stretch ----------
   Anybody has a width axis from 50 to 150. This table holds how wide each letter is, in ems, at 50, 100 and 150.
   With it a word can fill its line exactly, whatever width each of its letters is pulled to. */
const letterWidths = {
  A: [.38, .787, 1.195], E: [.251, .607, .962], H: [.371, .75, 1.128], I: [.187, .35, .513], K: [.383, .704, 1.025],
  L: [.254, .553, .853], M: [.605, 1.006, 1.408], N: [.48, .869, 1.258], O: [.368, .749, 1.13], R: [.376, .725, 1.073],
  S: [.375, .737, 1.1], U: [.372, .754, 1.137], W: [.609, 1.109, 1.61], Y: [.399, .77, 1.143],
};
/* The empty space beside the first and last letters, so a word lines up with the margin and not just near it. */
const before1st = { H: [.006, .038, .07], K: [.006, .038, .07], W: [.005, .015, .027], S: [.006, .027, .048] };
const afterLast = { K: [.004, .008, .012], O: [.005, .025, .043], Y: [.001, -.001, -.002] };
const along = ([narrow, middle, wide], axis) => axis < 100 ? mix(narrow, middle, (axis - 50) / 50) : mix(middle, wide, (axis - 100) / 50);
const widthOf = (letter, axis) => along(letterWidths[letter], axis);
class Stretch {
  constructor(el) {
    this.el = el;
    this.letters = [...el.textContent.trim().toUpperCase()];
    el.textContent = '';
    this.marks = this.letters.map(letter => el.appendChild(Object.assign(document.createElement('i'), { textContent: letter })));
    this.shown = [];
  }
  ems(axis) { return this.letters.reduce((sum, letter) => sum + widthOf(letter, axis), 0); }
  /* Pull some letters wider (pull is how much, per letter) and let the others give way. */
  draw(width, size, pull) {
    if (this.size !== size) this.el.style.fontSize = (this.size = size) + 'px';
    const axis = (base, i) => clamp(base + pull(i / (this.letters.length - 1)), 50, 150);
    const { letters } = this, last = letters.length - 1;
    const head = base => along(before1st[letters[0]], axis(base, 0)), tail = base => along(afterLast[letters[last]], axis(base, last));
    let low = -60, high = 210;
    for (let n = 0; n < 22; n++) {
      const base = (low + high) / 2;
      const total = letters.reduce((sum, letter, i) => sum + widthOf(letter, axis(base, i)), 0) - head(base) - tail(base);
      if (total * size > width) high = base; else low = base;
    }
    this.marks[0].style.marginLeft = (-head(low) * size).toFixed(1) + 'px';
    this.marks.forEach((mark, i) => {
      const value = axis(low, i).toFixed(1);
      if (this.shown[i] !== value) mark.style.fontStretch = (this.shown[i] = value) + '%';
    });
  }
}
/* The largest size at which all these words can fill the width, with some stretch left over in both directions. */
const sizeFor = (words, width, height) =>
  Math.floor(clamp(height / .675, Math.max(...words.map(w => width / w.ems(140))), Math.min(...words.map(w => width / w.ems(60)))));

/* A single heading that fills its line and follows the pointer. */
function stretchy(els, tall) {
  const words = els.map(el => new Stretch(el));
  let width = 0, size = 0, at = .5, pull = 0;
  const fit = () => {
    width = els[0].clientWidth;
    if (!width) return;
    size = sizeFor(words, width, Math.max(innerHeight, 560) * tall);
    draw(0);
  };
  const draw = dt => {
    if (!width) return false;
    if (still) { words.forEach(word => word.draw(width, size, () => 0)); return false; }
    const box = els[0].parentElement.getBoundingClientRect(), left = els[0].getBoundingClientRect().left;
    const over = mouse.seen && mouse.y > box.top - 60 && mouse.y < box.bottom + 60;
    // Where nothing can hover, scrolling does the pulling.
    const goal = mouse.seen ? clamp((mouse.x - left) / width) : 1 - part(box.top + box.height / 2, 0, innerHeight);
    const strength = over || !mouse.seen ? 62 : 0;
    const a = chase(at, goal, 9, dt), p = chase(pull, strength, 6, dt);
    const moving = Math.abs(a - at) > .0004 || Math.abs(p - pull) > .05;
    at = a; pull = p;
    words.forEach(word => word.draw(width, size, x => pull * Math.exp(-(((x - at) / .24) ** 2)) - pull * .2));
    return moving;
  };
  new ResizeObserver(fit).observe(els[0].parentElement);
  fit();
  scene(els[0].parentElement, draw);
}

/* ---------- The menu ---------- */
{
  const dock = $('.dock'), button = $('#menu-button'), here = $('#here'), menu = $('#menu');
  const toggle = open => {
    dock.classList.toggle('shown', open);
    button.setAttribute('aria-expanded', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  button.addEventListener('click', () => toggle(!dock.classList.contains('shown')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && dock.classList.contains('shown')) { toggle(false); button.focus(); }
  });
  dock.addEventListener('focusout', e => { if (e.relatedTarget && !dock.contains(e.relatedTarget)) toggle(false); });

  // The pill always says where you are. Cards stack, so the last one across the middle of the screen wins.
  const places = $$('[data-name]'), across = new Set();
  const watch = new IntersectionObserver(seen => {
    for (const s of seen) s.isIntersecting ? across.add(s.target) : across.delete(s.target);
    const now = places.filter(el => across.has(el)).pop();
    if (now) here.textContent = now.dataset.name;
  }, { root: document, rootMargin: '-55% 0px -44% 0px' });   // without the root, browsers ignore the margin inside another site's frame
  places.forEach(el => watch.observe(el));
}
