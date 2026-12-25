/* 9,000 colleges as 9,000 dots. They drift until you scroll, then sort themselves into two towers.
   The towers have the same footprint, so their heights compare fairly: 5,647 dots against 3,353. */
{
  const view = $('#colleges'), pin = $('.pin'), labels = [$('.shares .a'), $('.shares .b')];
  const canvas = view.insertBefore(document.createElement('canvas'), view.firstChild);
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  const total = 9000, counts = [5647, 3353], perFloor = 150, floor = .0368, spread = .53, apart = .65, ground = -.95;

  const shaders = gl && [
    [gl.VERTEX_SHADER, `
      attribute vec3 cloud, tower; attribute vec2 kind;
      uniform float sorted, time, dot, spin, push, aspect, far;
      uniform vec2 turn, shift, pointer;
      varying vec3 colour; varying float light;
      const float focal = 1.8;
      void main() {
        float go = smoothstep(0., 1., clamp(sorted * 1.8 - kind.y * .8, 0., 1.));
        float a = time * .11, c = cos(a), s = sin(a);
        vec3 from = cloud + .045 * sin(time * (.35 + kind.y) + cloud.yzx * 5.);
        from.xz = vec2(from.x * c - from.z * s, from.x * s + from.z * c);
        c = cos(spin); s = sin(spin);
        vec3 to = vec3(tower.x * c - tower.z * s + (kind.x * 2. - 1.) * ${apart.toFixed(2)}, tower.y, tower.x * s + tower.z * c);
        vec3 p = mix(from, to, go);
        float swing = sin(go * 3.1416) * (.3 + kind.y * .5);
        p.x += swing * (kind.x * 2. - 1.) * .55; p.y += swing * .5; p.z -= swing * .35;
        c = cos(turn.x); s = sin(turn.x); p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c);
        c = cos(turn.y); s = sin(turn.y); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c);
        float depth = p.z + far;
        vec2 at = p.xy * focal / depth;
        vec2 away = at + shift * vec2(aspect, 1.) - pointer * vec2(aspect, 1.);
        float near = exp(-dot2(away) * 22.) * push;
        at += normalize(away + .0001) * near * .16;
        gl_Position = vec4(at.x / aspect + shift.x, at.y + shift.y, 0., 1.);
        gl_PointSize = dot * (1. + near * .9 + kind.y * .35) / depth;
        colour = mix(mix(vec3(.93, .9, 1.), mix(vec3(1., .45, .31), vec3(.73, .68, 1.), kind.x), .25 + .75 * go), vec3(1., .84, .04), near * .8);
        light = clamp(1.55 - (depth - far) * .62, .25, 1.);
      }`.replace('void main()', 'float dot2(vec2 v) { return v.x * v.x + v.y * v.y; }\n      void main()')],
    [gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 colour; varying float light;
      void main() {
        float d = length(gl_PointCoord - .5);
        if (d > .5) discard;
        gl_FragColor = vec4(colour * light, 1.) * smoothstep(.5, .34, d);
      }`],
  ];

  const start = () => {
    const program = gl.createProgram();
    for (const [type, source] of shaders) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const dots = new Float32Array(total * 8), golden = Math.PI * (3 - Math.sqrt(5));
    const nth = [0, 0];
    for (let i = 0; i < total; i++) {
      // Shuffled, so both kinds are mixed evenly through the cloud.
      const left = [counts[0] - nth[0], counts[1] - nth[1]], kind = random() * (left[0] + left[1]) < left[0] ? 0 : 1, n = nth[kind]++;
      const y = 1 - 2 * (i + .5) / total, ring = Math.sqrt(1 - y * y), turn = i * golden, r = .9 + .16 * random() ** 3 + (random() < .07 ? random() * .8 : 0);
      const level = Math.floor(n / perFloor), place = n % perFloor, out = Math.sqrt((place + .5) / perFloor) * spread, angle = place * golden + level * .09;
      dots.set([Math.cos(turn) * ring * r, y * r, Math.sin(turn) * ring * r, Math.cos(angle) * out, ground + level * floor, Math.sin(angle) * out, kind, random()], i * 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, dots, gl.STATIC_DRAW);
    [['cloud', 3, 0], ['tower', 3, 12], ['kind', 2, 24]].forEach(([name, size, offset]) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, offset);
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(7 / 255, 5 / 255, 13 / 255, 1);
    const uniform = {};
    for (const name of ['sorted', 'time', 'dot', 'spin', 'push', 'aspect', 'far', 'turn', 'shift', 'pointer']) uniform[name] = gl.getUniformLocation(program, name);
    return uniform;
  };

  let uniform = gl && start();
  if (!uniform) {
    canvas.remove();
    view.classList.add('flat');
  } else {
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); uniform = null; });
    canvas.addEventListener('webglcontextrestored', () => { uniform = start(); wake(); });
    let w = 0, h = 0, k = 1, yaw = 0, pitch = .2, push = 0, sorted = still ? 1 : 0;
    const fit = () => {
      k = Math.min(devicePixelRatio || 1, 2);
      w = view.clientWidth; h = view.clientHeight;
      canvas.width = w * k; canvas.height = h * k;
      gl.viewport(0, 0, canvas.width, canvas.height);
      wake();
    };
    new ResizeObserver(fit).observe(view);
    fit();
    scene(view, (dt, now) => {
      if (!uniform) return false;
      const box = pin.getBoundingClientRect(), ride = box.height - innerHeight;
      const goal = still || ride < 10 ? 1 : part(-box.top / ride, .1, .78);
      sorted = still ? 1 : chase(sorted, goal, 9, dt);
      const aspect = w / h, wide = aspect > 1.15;
      const shift = [wide ? .4 : 0, wide ? -.13 : .05], far = wide ? Math.max(3, 4.7 / aspect) : Math.max(3, 1.24 * 1.8 / aspect / .95);
      const px = mouse.x / w * 2 - 1, py = 1 - (mouse.y - view.getBoundingClientRect().top) / h * 2, inside = mouse.seen && Math.abs(py) < 1 && !still;
      yaw = chase(yaw, inside ? px * .5 : 0, 4, dt);
      pitch = chase(pitch, .24 + (inside ? -py * .16 : 0), 4, dt);
      push = chase(push, inside ? 1 : 0, 6, dt);
      const time = still ? 0 : now % 3600;
      gl.uniform1f(uniform.sorted, sorted); gl.uniform1f(uniform.time, time); gl.uniform1f(uniform.spin, time * .25);
      gl.uniform1f(uniform.dot, (wide ? 9.4 : 8.6) * k * clamp(h / 900, .8, 1.5)); gl.uniform1f(uniform.push, push);
      gl.uniform1f(uniform.aspect, aspect); gl.uniform1f(uniform.far, far);
      gl.uniform2f(uniform.turn, yaw, -pitch); gl.uniform2f(uniform.shift, ...shift); gl.uniform2f(uniform.pointer, px, py);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, total);

      // The two labels sit on top of their towers.
      labels.forEach((label, i) => {
        const top = ground + counts[i] / perFloor * floor + .1, x0 = (i * 2 - 1) * apart, x = x0 * Math.cos(yaw), z0 = x0 * Math.sin(yaw);
        const y = top * Math.cos(-pitch) - z0 * Math.sin(-pitch), z = top * Math.sin(-pitch) + z0 * Math.cos(-pitch) + far;
        const sx = ((x * 1.8 / z / aspect + shift[0]) + 1) / 2 * w, sy = (1 - (y * 1.8 / z + shift[1])) / 2 * h;
        label.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
        label.style.opacity = part(sorted, .72, .95).toFixed(2);
      });
      return !still;
    });
  }
}

/* ---------- Dashboards on a curved wall ---------- */
{
  const reel = $('#reel'), cards = $$('article', reel);
  const bends = cards.map(card => { const bend = document.createElement('div'); bend.append(...card.childNodes); card.append(bend); return bend; });
  const middle = card => card.offsetLeft + card.offsetWidth / 2 - reel.clientWidth / 2;
  const nearest = () => cards.reduce((best, card, i) => (Math.abs(middle(card) - reel.scrollLeft) < Math.abs(middle(cards[best]) - reel.scrollLeft) ? i : best), 0);
  const go = step => reel.scrollTo({ left: middle(cards[clamp(nearest() + step, 0, cards.length - 1)]), behavior: still ? 'auto' : 'smooth' });
  $('#r-back').addEventListener('click', () => go(-1));
  $('#r-on').addEventListener('click', () => go(1));
  reel.addEventListener('scroll', wake, { passive: true });
  reel.addEventListener('focusin', e => {
    const card = e.target.closest('article');
    if (card && e.target.matches(':focus-visible')) reel.scrollTo({ left: middle(card), behavior: 'instant' });
  });
  // Start on the second one, so the wall curves away on both sides.
  let placed = false;
  new ResizeObserver(() => { if (!placed && reel.clientWidth) { placed = true; reel.style.scrollBehavior = 'auto'; reel.scrollLeft = middle(cards[1]); reel.style.scrollBehavior = ''; } wake(); }).observe(reel);
  if (!still) scene(reel, () => {
    const wide = reel.clientWidth;
    cards.forEach((card, i) => {
      const off = clamp((middle(card) - reel.scrollLeft) / wide, -1.4, 1.4);
      bends[i].style.setProperty('--rx', (reel.scrollLeft - middle(card)).toFixed(0) + 'px');
      bends[i].style.setProperty('--ry', (-off * 46).toFixed(1) + 'deg');
      bends[i].style.setProperty('--rz', (-(Math.abs(off) ** 1.6) * wide * .09).toFixed(0) + 'px');
    });
  });
}
