// Matthew Fticar's portfolio. No build step: edit these files directly.
const $ = (q, el = document) => el.querySelector(q);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const make = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  if (tag === 'path' && !attrs.fill) e.setAttribute('fill', 'none');
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.append(e);
  return e;
};

/* ---------- The line: a pipe that turns into a running route ---------- */
{
  const main = $('main'), svg = $('#line'), oval = $('#oval'), fuego = $('#fuego'), km = $('#km b'), track = $('.track'), pin = $('.pin'), lapSvg = $('.lap');
  const beats = [...document.querySelectorAll('.beats li')].map(li => ({ li, km: +li.dataset.km }));
  let fittings = [], cone = null;
  let strokes = [], keys = [], drawn = 0, goal = 0, ticking = false, loop = null, then = 0;

  // Rounded corners through a list of points
  const route = (pts, r) => {
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const la = Math.hypot(a.x - b.x, a.y - b.y), lc = Math.hypot(c.x - b.x, c.y - b.y);
      const q = Math.min(r, la / 2, lc / 2);
      if (q < 1) continue;
      d += `L${b.x + (a.x - b.x) / la * q} ${b.y + (a.y - b.y) / la * q}Q${b.x} ${b.y} ${b.x + (c.x - b.x) / lc * q} ${b.y + (c.y - b.y) / lc * q}`;
    }
    const e = pts.at(-1);
    return d + `L${e.x} ${e.y}`;
  };

  // Where the crater sits once the photo is cropped to fit
  const crater = box => {
    const cs = getComputedStyle(fuego).objectPosition.split(' ').map(parseFloat);
    const w = fuego.clientWidth, h = fuego.clientHeight, k = Math.max(w / 1536, h / 2048);
    return { k, x: box.x + 1266 * k + (w - 1536 * k) * cs[0] / 100, y: box.y + 958 * k + (h - 2048 * k) * cs[1] / 100 };
  };

  const build = () => {
    const o = main.getBoundingClientRect();
    const at = el => { const b = el.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height, el }; };
    const nodes = [...main.querySelectorAll('.n')].filter(n => n.offsetParent || getComputedStyle(n).display !== 'none').map(at);
    // Every left-hand marker shares one x, so the pipe runs dead straight whatever the scrollbar width
    const left = nodes.find(n => n.el.classList.contains('L')).x;
    for (const n of nodes) if (n.el.classList.contains('L')) n.x = left;
    const cut = nodes.findIndex(n => n.el.classList.contains('reduce'));
    const pipe = nodes.slice(0, cut + 1), rest = nodes.slice(cut);
    svg.replaceChildren();

    // Running route, first part: down to the track
    const tr = at(track), gx = left, H = pin.clientHeight;
    const before = rest.filter(n => n.y < tr.y), after = rest.filter(n => n.y > tr.y + tr.h - 1);
    const dOne = route([...before, { x: gx, y: tr.y }], 46);
    // The lap, drawn inside the held screen: in from the left gutter, once around, and back out
    const pb = pin.getBoundingClientRect(), ob = oval.getBoundingClientRect();
    const b = { x: ob.left - pb.left, y: ob.top - pb.top, w: ob.width, h: ob.height };
    const R = b.h / 2, x1 = b.x + R, x2 = b.x + b.w - R, yb = b.y + b.h, out = H - 28, far = tr.w - gx;
    const dIn = route([{ x: gx, y: 0 }, { x: gx, y: yb }, { x: x1, y: yb }], 46);
    const lap = `L${x2} ${yb}A${R} ${R} 0 0 0 ${x2} ${b.y}L${x1} ${b.y}A${R} ${R} 0 0 0 ${x1} ${yb}`;
    const dOut = route([{ x: x1, y: yb }, { x: far, y: yb }, { x: far, y: out }, { x: gx, y: out }, { x: gx, y: H }], 46).replace(/^M[^LQ]*/, '');
    const dLap = dIn + lap + dOut;
    // Last part: on past the race and up to the volcano
    const c = crater(at(fuego)), last = after.at(-1), top = Math.max(last.y + 60, c.y - 330 * c.k - 60);
    let dTwo = route([{ x: gx, y: tr.y + tr.h }, ...after, { x: last.x, y: Math.max(top - 50, last.y + 20) }], 46);
    dTwo += `C${last.x} ${top + 130 * c.k} ${c.x + 40 * c.k} ${c.y - 330 * c.k} ${c.x - 10 * c.k} ${c.y - 190 * c.k}S${c.x} ${c.y - 70 * c.k} ${c.x} ${c.y}`;
    const dPipe = route(pipe, 34);
    lapSvg.replaceChildren();

    const small = innerWidth < 861, W = small ? 12 : 20;
    make('path', { d: dPipe, stroke: 'rgba(120,130,150,.45)', 'stroke-width': 1.5, 'stroke-dasharray': '18 6 4 6' }, svg);
    const runs = [[dOne, svg], [dLap, lapSvg], [dTwo, svg]];
    for (const [d, where] of runs) make('path', { d, stroke: 'rgba(150,165,195,.45)', 'stroke-width': 1.5, 'stroke-dasharray': '6 8' }, where);
    const p = [['#b93508', W], ['#f0501a', W * .74], ['#ff9a70', W * .16]].map(([stroke, w]) => make('path', { d: dPipe, stroke, 'stroke-width': w }, svg));
    const t = runs.map(([d, where]) => make('path', { d, stroke: '#f0501a', 'stroke-width': small ? 4 : 5, 'stroke-linecap': 'butt' }, where));
    const L1 = p[0].getTotalLength(), len = t.map(e => e.getTotalLength()), start = [L1, L1 + len[0], L1 + len[0] + len[1]];
    const probe = make('path', { d: dIn }, lapSvg), a = probe.getTotalLength();
    probe.setAttribute('d', dIn + lap); const z = probe.getTotalLength(); loop = [start[1] + a, start[1] + z]; probe.remove();
    // Where the run nearly ended
    for (const k of [50, 65, 80]) {
      const q = t[1].getPointAtLength(a + (z - a) * k / 100), g = make('g', { class: 'mark', transform: `translate(${q.x} ${q.y})` }, lapSvg);
      make('circle', { r: small ? 5 : 7 }, g);
      const up = q.y < b.y + b.h * .12, east = q.x > b.x + b.w / 2 && !up, tx = make('text', { x: up ? 0 : (east !== small) ? 14 : -14, y: up ? -14 : 5, 'text-anchor': up ? 'middle' : (east !== small) ? 'start' : 'end' }, g); tx.textContent = k;
    }

    // Shading across the fittings, dark at the edges like the pipe itself
    const defs = make('defs', {}, svg);
    const shade = (id, stops) => { const g = make('linearGradient', { id }, defs); stops.forEach(([o, c]) => make('stop', { offset: o, 'stop-color': c }, g)); };
    shade('steel', [[0, '#3f4b5e'], [.22, '#8190a6'], [.5, '#e3e9f1'], [.78, '#8190a6'], [1, '#3f4b5e']]);
    shade('hub', [[0, '#4c586c'], [.3, '#94a2b6'], [.5, '#dbe2ec'], [.7, '#94a2b6'], [1, '#4c586c']]);

    // A bolted flange seen from the side: two raised faces on a gasket, tapered hubs, studs and nuts
    const flange = n => {
      const g = make('g', { transform: `translate(${n.x} ${n.y})` }, svg), f = make('g', { class: 'fit' }, g);
      const r = W * 1.12, th = W * .4, gap = W * .07, hub = W * .62, o = W / 2, hb = W * .74, bx = W * .93;
      const neck = s => make('path', { d: `M${-hb} ${s * (gap + th - 2)}V${s * (gap + th)}L${-o - .5} ${s * (gap + th + hub)}H${o + .5}L${hb} ${s * (gap + th)}V${s * (gap + th - 2)}Z`, fill: 'url(#hub)' }, f);
      neck(-1); neck(1);
      for (const s of [-1, 1]) for (const x of [-bx, bx]) make('rect', { x: x - W * .1, y: s > 0 ? gap + th : -gap - th - W * .2, width: W * .2, height: W * .2, rx: 1, fill: '#28354b' }, f);
      make('rect', { x: -r * .86, y: -gap - 1, width: r * 1.72, height: gap * 2 + 2, fill: '#1c2738' }, f);
      for (const y of [-gap - th, gap]) make('rect', { x: -r, y, width: r * 2, height: th, rx: W * .07, fill: 'url(#steel)' }, f);
      return { f, at: reach(n) };
    };
    const reach = n => {
      let best = 1e9, at = 0;
      for (let q = 0; q <= L1; q += 6) { const v = p[0].getPointAtLength(q), d = Math.hypot(v.x - n.x, v.y - n.y); if (d < best) { best = d; at = q; } }
      return Math.max(0, at - 4);
    };

    // A flanged gate valve with its handwheel turned towards the text
    const valve = n => {
      const g = make('g', { transform: `translate(${n.x} ${n.y})` }, svg), f = make('g', { class: 'fit' }, g), u = W / 20;
      const box = (x, y, w, h, fill, rx = 1.5) => make('rect', { x: x * u, y: y * u, width: w * u, height: h * u, rx: rx * u, fill }, f);
      box(8, -6, 14, 12, '#8190a6'); box(20, -10, 5, 20, '#4c586c'); const s = small ? 28 : 36; box(24, -2.5, s - 23, 5, '#b8c3d2');
      box(s, -17, 6, 34, '#b93508', 3); box(s + 1.5, -15, 2, 30, '#ff9a70', 1);
      make('path', { d: `M${-10 * u} ${-24 * u}H${10 * u}C${10 * u} ${-15 * u} ${17 * u} ${-13 * u} ${17 * u} 0C${17 * u} ${13 * u} ${10 * u} ${15 * u} ${10 * u} ${24 * u}H${-10 * u}C${-10 * u} ${15 * u} ${-17 * u} ${13 * u} ${-17 * u} 0C${-17 * u} ${-13 * u} ${-10 * u} ${-15 * u} ${-10 * u} ${-24 * u}Z`, fill: 'url(#hub)' }, f);
      box(-21, -31, 42, 7.5, 'url(#steel)'); box(-21, 23.5, 42, 7.5, 'url(#steel)');
      return { f, at: reach(n) };
    };

    // The pump that feeds the line: open casing with a turning impeller, coupling and finned motor
    const pump = (n, down) => {
      const g = make('g', { transform: `translate(${n.x} ${n.y})` }, svg), f = make('g', { class: 'fit' }, g), u = W / 20;
      const c = make('g', { transform: down ? `translate(${4 * u} ${-46 * u}) scale(${u})` : `translate(${50 * u} 0) scale(${u})` }, f);
      const box = (x, y, w, h, fill, rx = 2) => make('rect', { x, y, width: w, height: h, rx, fill }, c);
      shade('body', [[0, '#e3e9f1'], [.35, '#9aa8bc'], [1, '#3f4b5e']]); defs.lastChild.setAttribute('x2', 0); defs.lastChild.setAttribute('y2', 1);
      box(-34, 42, 176, 9, '#28354b'); box(-20, 26, 40, 18, '#4c586c'); box(66, 24, 14, 20, '#4c586c'); box(110, 24, 14, 20, '#4c586c');
      box(36, -6, 22, 12, '#b8c3d2'); box(42, -12, 9, 24, '#4c586c');
      box(56, -27, 74, 54, 'url(#body)', 6); for (let i = 0; i < 6; i++) box(65 + i * 10, -23, 3, 46, 'rgba(28,39,56,.45)', 1);
      box(128, -21, 11, 42, '#3f4b5e', 4); box(80, -37, 24, 12, '#4c586c');
      if (down) { box(-14, 26, 20, 16, '#8190a6'); box(-26, 38, 44, 8, 'url(#steel)'); }
      else { box(-46, -13, 22, 26, 'url(#body)', 1); box(-52, -23, 8, 46, 'url(#body)'); }
      make('circle', { r: 39, fill: 'url(#body)' }, c); make('circle', { r: 30, fill: '#1c2f56' }, c);
      const imp = make('g', { class: 'imp' }, c);
      for (let i = 0; i < 6; i++) make('path', { d: 'M5 0Q15 -13 26 -7', stroke: '#8cc6ff', 'stroke-width': 4.5, 'stroke-linecap': 'round', transform: `rotate(${i * 60})` }, imp);
      make('circle', { r: 7.5, fill: '#f0501a' }, imp);
      for (let i = 0; i < 8; i++) make('circle', { r: 1.9, cx: 34.5 * Math.cos(i * Math.PI / 4 + .4), cy: 34.5 * Math.sin(i * Math.PI / 4 + .4), fill: '#28354b' }, c);
      return { f, at: 0 };
    };
    fittings = pipe.flatMap(n => {
      const has = k => n.el.classList.contains(k);
      return has('flange') ? flange(n) : has('valve') ? valve(n) : has('pump') ? pump(n) : small && has('turn') ? pump(n, true) : [];
    });

    // Concentric reducer: the pipe narrows smoothly to the running line
    {
      const n = pipe.at(-1), h = Math.round(W * 3.4), thin = small ? 4 : 5;
      const clip = make('clipPath', { id: 'grow' }, defs), box = make('rect', { x: -W, y: -1, width: W * 2, height: 0 }, clip);
      const g = make('g', { transform: `translate(${n.x} ${Math.round(n.y)})`, 'clip-path': 'url(#grow)' }, svg);
      const taper = (w0, w1, fill) => make('path', { d: `M${-w0 / 2} -1C${-w0 / 2} ${h * .5} ${-w1 / 2} ${h * .45} ${-w1 / 2} ${h}H${w1 / 2}C${w1 / 2} ${h * .45} ${w0 / 2} ${h * .5} ${w0 / 2} -1Z`, fill }, g);
      taper(W, thin, '#b93508'); taper(W * .74, thin, '#f0501a'); taper(W * .16, 0, '#ff9a70');
      cone = { box, h, at: L1 };
    }

    strokes = [...p.map(e => ({ e, a: 0, L: L1 })), ...t.map((e, i) => ({ e, a: start[i], L: len[i] }))];
    // Map scroll height to length along the line. Sideways runs use up a little scroll;
    // the lap uses the whole stretch of scroll where the track is held on screen.
    keys = []; let y = -1e9;
    const step = 14, add = (py, q, gain = step * .1) => { y = Math.max(y + gain, py); keys.push([y, q]); };
    const along = (e, a, L, dy = 0) => { for (let s = 0; s < L + step; s += step) { const q = Math.min(s, L); add(e.getPointAtLength(q).y + dy, a + q); } };
    along(p[0], 0, L1); along(t[0], start[0], len[0]);
    const eye = innerHeight * .68, held = tr.h - H, inY = Math.min(eye, yb - 50);
    add(tr.y + inY, start[1] + inY, 0);
    // Pace of the run: it slows at 50 km and stalls at 65 and 80, as it did on the day
    for (const [f, k] of [[.04, 0], [.28, 50], [.36, 51], [.43, 65], [.56, 65], [.65, 80], [.77, 80], [.92, 100]]) add(tr.y + eye + held * f, loop[0] + (loop[1] - loop[0]) * k / 100, 0);
    add(tr.y + eye + held, start[1] + len[1], 0);
    along(t[2], start[2], len[2]);
    svg._all = start[2] + len[2];
    aim(); if (still) drawn = goal; paint();
  };

  const lengthAt = y => {
    let lo = 0, hi = keys.length - 1;
    if (y <= keys[0][0]) return 0;
    if (y >= keys[hi][0]) return keys[hi][1];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; keys[m][0] < y ? lo = m : hi = m; }
    const [y0, s0] = keys[lo], [y1, s1] = keys[hi];
    return s0 + (s1 - s0) * (y - y0) / (y1 - y0);
  };
  const aim = () => {
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
    // What shows on arrival never pulls back, so nudging the page near the top stays steady
    const hero = Math.min(innerHeight, $('.hero').offsetHeight) * .97;
    goal = still || end ? svg._all : Math.max(lengthAt(hero), lengthAt(scrollY + innerHeight * .68));
  };
  const paint = () => {
    for (const { e, a, L } of strokes) {
      const v = Math.max(0, Math.min(L, drawn - a));
      e.style.visibility = v > 0 ? 'visible' : 'hidden';
      e.setAttribute('stroke-dasharray', `${v} ${L + 10}`);
    }
    const f = Math.max(0, Math.min(1, (drawn - loop[0]) / (loop[1] - loop[0])));
    const now = Math.round(f * 100);
    km.textContent = now;
    let k = 0; beats.forEach((b, i) => { if (now >= b.km) k = i; });
    beats.forEach((b, i) => b.li.classList.toggle('now', i === k));
    for (const { f, at } of fittings) f.classList.toggle('on', drawn > at);
    cone?.box.setAttribute('height', Math.max(0, Math.min(cone.h + 1, drawn - cone.at + 1)));
  };
  const tick = t => {
    const dt = Math.min(200, t - then || 16); then = t;
    drawn += (goal - drawn) * (1 - Math.exp(-dt / 110));
    if (Math.abs(goal - drawn) < .6) { drawn = goal; ticking = false; }
    paint();
    if (ticking) requestAnimationFrame(tick);
  };
  const wake = () => { if (!keys.length) return; aim(); if (still) { drawn = goal; paint(); } else if (!ticking) { ticking = true; then = 0; requestAnimationFrame(tick); } };

  addEventListener('scroll', wake, { passive: true });
  let t; const again = () => { clearTimeout(t); t = setTimeout(() => { build(); wake(); }, 80); };
  const watch = new ResizeObserver(again); watch.observe(main);
  document.fonts?.ready.then(again);

  // Lane lines on the track
  const lanes = $('svg', oval);
  const drawLanes = () => {
    const w = oval.clientWidth, h = oval.clientHeight; lanes.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const g = i * (w < 500 ? 8 : 15) + (w < 500 ? 4 : 7.5);
      make('rect', { x: g, y: g, width: w - 2 * g, height: h - 2 * g, rx: h / 2 - g, fill: 'none', stroke: 'rgba(255,255,255,.28)', 'stroke-width': 1.5 }, lanes);
    }
  };
  const ro = new ResizeObserver(drawLanes); ro.observe(oval);
}

/* ---------- Header ---------- */
{
  const bar = $('.top'), links = [...document.querySelectorAll('.top nav a')];
  const secs = links.map(a => $(a.hash));
  const mark = () => {
    bar.classList.toggle('on', scrollY > 40);
    let k = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; });
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', mark, { passive: true }); mark();
}

/* ---------- Pipe flow demo ---------- */
{
  const id = i => document.getElementById(i), [D, N, L] = ['D', 'N', 'L'].map(id), flow3 = id('rp3');
  const flow = (mm, elbows, len) => {              // m3/s for a fixed pressure drop
    const d = mm / 1000, rho = 998, mu = 1.0e-3, eps = 4.5e-5, dp = 1e5;
    let v = 3;
    for (let i = 0; i < 40; i++) {
      const re = rho * v * d / mu;
      const f = .25 / Math.log10(eps / (3.7 * d) + 5.74 / re ** .9) ** 2; // Swamee-Jain
      v = Math.sqrt(2 * dp / rho / (f * len / d + .9 * elbows + 1.5));
    }
    return { q: v * Math.PI * d * d / 4, v };
  };
  const base = flow(50, 8, 12).q;
  let speed = 0, off = 0, seen = false, prev = 0;
  const set = () => {
    const d = +D.value, n = +N.value, len = +L.value, r = flow(d, n, len), g = Math.round((r.q / base - 1) * 100);
    id('oD').textContent = d + ' mm'; id('oN').textContent = n; id('oL').textContent = len + ' m';
    id('gain').textContent = (g > 0 ? '+' : g < 0 ? '−' : '+') + Math.abs(g) + '%';
    id('gnote').textContent = `${(r.q * 1000).toFixed(1)} L/s. ` + (g >= 42 ? 'You found 42% or more.' : g === 0 ? 'Now aim for +42%.' : `${42 - g} points to go.`);
    id('gbar').style.width = Math.max(1.5, Math.min(100, (g + 30) / 120 * 100)) + '%';
    const W = 380 + len * 9, x0 = (600 - W) / 2, jogs = n / 2, w = d * .52, up = 52, lo = 158;
    let pts = [[x0, lo]], y = lo;
    for (let i = 1; i <= jogs; i++) { const x = x0 + W * i / (jogs + 1); pts.push([x, y]); y = y === lo ? up : lo; pts.push([x, y]); }
    pts.push([x0 + W, y]);
    const path = 'M' + pts.map(p => p.join(' ')).join('L');
    id('rp1').setAttribute('d', path); id('rp2').setAttribute('d', path); flow3.setAttribute('d', path);
    id('rp1').setAttribute('stroke-width', w + 7); id('rp2').setAttribute('stroke-width', w);
    flow3.setAttribute('stroke-width', w * .3); flow3.setAttribute('stroke-dasharray', `${w * .5} ${w * 1.1}`);
    flow3._p = w * 1.6; speed = r.v * 42;
  };
  [D, N, L].forEach(e => e.addEventListener('input', set)); set();
  id('rig').addEventListener('submit', e => e.preventDefault());
  if (!still) {
    const run = t => { if (!seen) return; off = (off + speed * Math.min(.05, (t - prev) / 1000)) % flow3._p; prev = t; flow3.setAttribute('stroke-dashoffset', -off); requestAnimationFrame(run); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; prev = performance.now(); requestAnimationFrame(run); } else seen = e.isIntersecting; });
    io.observe(id('rig'));
  }
}

/* ---------- The race legs, to scale on a map around Toronto ---------- */
{
  const map = $('#racemap'), D = Math.PI / 180, small = matchMedia('(max-width: 860px)');
  const legs = {}, order = ['swim', 'bike', 'run'], time = { swim: 1500, bike: 5200, run: 2800 };
  for (const k of order) {
    const path = $(`.go.${k}`, map), pin = $(`.pinm[data-leg="${k}"]`, map), len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len + 20}`;
    legs[k] = { path, pin, fig: $('.fig', pin), len, btn: $(`.legs [data-leg="${k}"]`), y: +$('.fig', pin).getAttribute('transform').match(/ (-?\d+)\)/)[1] };
  }
  // Knee or elbow position between two ends, for limbs of length a and b
  const bend = (x0, y0, x1, y1, a, b, side) => {
    const dx = x1 - x0, dy = y1 - y0, d = Math.min(Math.hypot(dx, dy), a + b - .01), m = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - m * m)) * side;
    return `M${x0} ${y0}L${(x0 + dx / d * m - dy / d * h).toFixed(1)} ${(y0 + dy / d * m + dx / d * h).toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const swing = (x, y, up, low, a, b) => { const kx = x + up * Math.sin(a), ky = y + up * Math.cos(a); return `M${x} ${y}L${kx.toFixed(1)} ${ky.toFixed(1)}L${(kx + low * Math.sin(b)).toFixed(1)} ${(ky + low * Math.cos(b)).toFixed(1)}`; };
  // Figures are drawn facing left
  const move = {
    swim: (g, p) => { const a = -p * 7; $('.arm', g).setAttribute('d', `M-2 0L${(-2 + 8 * Math.sin(a)).toFixed(1)} ${(-8 * Math.cos(a)).toFixed(1)}L${(-6 + 13 * Math.sin(a - .3)).toFixed(1)} ${Math.min(6, -10 * Math.cos(a - .3)).toFixed(1)}`); $('.wave', g).setAttribute('transform', `translate(${(Math.sin(p * 5) * 1.6).toFixed(1)} 0)`); },
    bike: (g, p) => [['.l1', 0], ['.l2', Math.PI]].forEach(([c, o]) => { const a = -p * 9 + o; $(c, g).setAttribute('d', bend(5, -5, 4 * Math.cos(a), 8 + 4 * Math.sin(a), 9, 9, 1)); }),
    run: (g, p) => { const s = p * 11; [['.l1', 0], ['.l2', Math.PI]].forEach(([c, o]) => { const a = -Math.sin(s + o) * .95 - .12; $(c, g).setAttribute('d', swing(1, 2, 7.5, 7.5, a, a + .45 + .55 * Math.cos(s + o))); }); [['.a1', Math.PI], ['.a2', 0]].forEach(([c, o]) => { const a = -Math.sin(s + o) * .8; $(c, g).setAttribute('d', swing(-1, -7, 6, 6, a, a - 1.4)); }); },
  };
  const place = (k, f, sec) => {
    const l = legs[k], at = l.len * f, p = l.path.getPointAtLength(at), q = l.path.getPointAtLength(Math.max(0, at - 6)), r = l.path.getPointAtLength(Math.min(l.len, at + 6));
    l.path.style.strokeDashoffset = l.len - at; l.path.style.opacity = f ? 1 : 0;
    l.pin.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    l.fig.setAttribute('transform', `translate(0 ${l.y}) scale(${r.x - q.x > .5 ? -1 : 1} 1)`);
    move[k](l.fig, sec);
  };
  let job = 0;
  const light = k => order.forEach(n => legs[n].btn.classList.toggle('on', n === k));
  const play = list => {
    const id = ++job; order.forEach(k => { place(k, list.includes(k) ? 0 : 1, .16); legs[k].pin.style.display = list.length > 1 && k !== list[0] ? 'none' : ''; });
    const next = i => {
      if (i === list.length) return light();
      const k = list[i], ms = still ? 1 : time[k]; let t0;
      light(k); legs[k].pin.style.display = ''; map.append(legs[k].pin);
      const step = t => {
        if (id !== job) return;
        t0 ??= t; const u = Math.min(1, (t - t0) / ms);
        place(k, u * u * (3 - 2 * u), u < 1 ? (t - t0) / 1000 : .16);
        if (u < 1) requestAnimationFrame(step); else next(i + 1);
      };
      requestAnimationFrame(step);
    };
    next(0);
  };
  // Phones get a tighter crop, with lettering and pins kept at a readable size
  const fit = () => { map.setAttribute('viewBox', small.matches ? '40 -46 520 580' : '0 -36 640 566'); map.style.setProperty('--k', small.matches ? Math.min(1.5, Math.max(1, .86 * 520 / map.clientWidth)).toFixed(2) : 1); };
  fit(); new ResizeObserver(fit).observe(map.parentNode);
  for (const k of order) legs[k].btn.addEventListener('click', () => play([k]));
  if (still) order.forEach(k => place(k, 1, .16));
  else {
    order.forEach(k => { place(k, 0, .16); legs[k].pin.style.display = 'none'; });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (!job) play(order); } }, { threshold: .45 });
    io.observe(map);
  }
}

/* ---------- 3D demos load only when someone gets near them ---------- */
{
  const near = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    near.disconnect();
    import('./demos.js?v=10').then(m => m.start(still)).catch(err => { console.warn(err); document.querySelectorAll('.stage').forEach(s => s.classList.add('off')); });
  }, { rootMargin: '900px' });
  near.observe($('#wrist')); near.observe($('#rover'));
}
