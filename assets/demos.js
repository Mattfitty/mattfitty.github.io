// The two 3D demos: a simplified robotic wrist, and the rover's electronics floor.
import * as T from './three.js';
import { parts } from './rover-parts.js';

const byId = i => document.getElementById(i);

function viewer(stage, { target, dist, az, el }) {
  const canvas = stage.querySelector('canvas');
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.toneMapping = T.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 100);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const sun = new T.DirectionalLight(0xffffff, 2.6); sun.position.set(-4, 8, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.radius = 5; sun.shadow.normalBias = .02;
  scene.add(sun);
  const v = { gl, scene, cam, canvas, sun, target, dist, az, el, anim: new Set(), moved: 0 };
  let queued = false;
  v.draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  const frame = t => {
    queued = false;
    for (const f of v.anim) if (f(t)) v.anim.delete(f);
    const dist = v.dist; cam.position.set(target.x + dist * Math.cos(v.el) * Math.sin(v.az), target.y + dist * Math.sin(v.el), target.z + dist * Math.cos(v.el) * Math.cos(v.az));
    cam.lookAt(target); gl.render(scene, cam);
    if (v.anim.size) v.draw();
  };
  const size = () => { const w = stage.clientWidth, h = stage.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); v.draw(); };
  const ro = new ResizeObserver(size); ro.observe(stage);
  let last = null;
  const turn = (dx, dy) => { v.az -= dx * .008; v.el = Math.max(.05, Math.min(1.45, v.el + dy * .008)); v.draw(); };
  canvas.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; v.moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!last) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; v.moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY]; turn(dx, dy); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { last = null; });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, 14], ArrowDown: [0, -14] }[e.key]; if (k) { e.preventDefault(); turn(...k); } });
  return v;
}

const mat = (color, metalness = .1, roughness = .55) => new T.MeshStandardMaterial({ color, metalness, roughness });
const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const cyl = (r, h, s = 48) => new T.CylinderGeometry(r, r, h, s);
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

function wrist(still) {
  const v = viewer(byId('wrist'), { target: new T.Vector3(.5, 1.75, 0), dist: 9.2, az: .55, el: .28 });
  const alu = mat('#c9d1dc', .85, .32), dark = mat('#1b2a4a', .3, .45), hot = mat('#f0501a', .1, .45), steel = mat('#7f8da3', .9, .28);
  const shade = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .16 })); shade.rotation.x = -Math.PI / 2; shade.receiveShadow = true; v.scene.add(shade);
  const arm = new T.Group(); arm.position.set(-2.2, 1.9, 0); v.scene.add(arm);
  // stand and forearm
  mesh(cyl(.62, .14), dark, arm, -.35, -1.83, 0); mesh(cyl(.17, 1.7), alu, arm, -.35, -.95, 0);
  mesh(new T.BoxGeometry(.62, .7, .7), dark, arm, -.35, 0, 0);
  mesh(cyl(.27, 1.5), alu, arm, .7, 0, 0).rotation.z = Math.PI / 2;
  mesh(cyl(.31, .16), hot, arm, 1.38, 0, 0).rotation.z = Math.PI / 2;
  for (const z of [-.36, .36]) mesh(new T.BoxGeometry(.72, .5, .1), alu, arm, 1.72, 0, z);
  mesh(new T.BoxGeometry(.12, .5, .82), alu, arm, 1.44, 0, 0);
  // pitch
  const pitch = new T.Group(); pitch.position.set(1.9, 0, 0); arm.add(pitch);
  mesh(cyl(.21, 1.02), steel, pitch).rotation.x = Math.PI / 2;
  mesh(cyl(.27, .22), hot, pitch, 0, 0, .56).rotation.x = Math.PI / 2;
  mesh(new T.BoxGeometry(.72, .36, .48), dark, pitch, .28, 0, 0);
  for (const y of [-.26, .26]) mesh(new T.BoxGeometry(.6, .09, .46), alu, pitch, .72, y, 0);
  // yaw
  const yaw = new T.Group(); yaw.position.set(.86, 0, 0); pitch.add(yaw);
  mesh(cyl(.16, .74), steel, yaw); mesh(cyl(.21, .16), hot, yaw, 0, .4, 0);
  mesh(new T.BoxGeometry(.5, .34, .4), dark, yaw, .26, 0, 0);
  mesh(cyl(.3, .34), alu, yaw, .62, 0, 0).rotation.z = Math.PI / 2;
  // roll
  const roll = new T.Group(); roll.position.set(.86, 0, 0); yaw.add(roll);
  mesh(cyl(.36, .13), hot, roll).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; mesh(cyl(.035, .05, 12), steel, roll, .08, Math.cos(a) * .27, Math.sin(a) * .27).rotation.z = Math.PI / 2; }
  mesh(new T.BoxGeometry(.3, .34, 1.02), dark, roll, .22, 0, 0);
  const jaw = s => { const g = new T.Group(); roll.add(g); mesh(new T.BoxGeometry(.2, .3, .16), alu, g, .46, 0, 0); mesh(new T.BoxGeometry(.62, .24, .1), alu, g, .8, 0, s * .03); mesh(new T.BoxGeometry(.4, .26, .06), hot, g, .9, 0, -s * .05); return g; };
  const jaws = [jaw(1), jaw(-1)];
  const now = {}, ids = { p: 'wp', y: 'wy', r: 'wr', g: 'wg' }, rad = Math.PI / 180;
  const pose = () => { pitch.rotation.z = now.p * rad; yaw.rotation.y = -now.y * rad; roll.rotation.x = now.r * rad; jaws[0].position.z = .13 + now.g / 100 * .3; jaws[1].position.z = -jaws[0].position.z; };
  const want = k => +byId(ids[k]).value;
  for (const k in ids) now[k] = want(k);
  // The motors take a moment to catch up with the sliders
  const chase = () => { let done = true; for (const k in ids) { const d = want(k) - now[k]; now[k] += still ? d : d * .16; if (Math.abs(d) > .2) done = false; } pose(); return done; };
  for (const k in ids) byId(ids[k]).addEventListener('input', () => { v.anim.add(chase); v.draw(); });
  pose(); v.draw();
}

// The rest of the rover, greyed out. A rough model, with proportions from the team's assembly and a photo of the finished rover.
// x runs towards the arm, y is up, and one unit is 100 mm
function body(scene) {
  const skin = mat('#b9c3d0', .05, .75), dark = mat('#97a3b4', .05, .8), V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const g = new T.Group(); scene.add(g);
  const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, g, x, y, z);
  // A beam between two points: w across, h deep
  const beam = (a, b, w, h, m = skin) => { const o = mesh(new T.BoxGeometry(w, h, a.distanceTo(b)), m, g); o.position.copy(a).lerp(b, .5); o.lookAt(b); return o; };
  const rod = (a, b, r, m = skin, r2 = r) => { const o = mesh(new T.CylinderGeometry(r2, r, a.distanceTo(b), 20), m, g); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); return o; };
  const slab = (pts, h, y, m) => { const geo = new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); return mesh(geo, m, g, 0, y, 0); };
  // Hull, with the lid left off so the floor shows
  const hull = [[-2.99, -1.27], [-1.9, -3.15], [3.04, -3.15], [5.6, -1.9], [5.6, -1.27], [2.98, -1.27], [2.98, 1.27], [5.6, 1.27], [5.6, 1.9], [3.04, 3.15], [-1.9, 3.15], [-2.99, 1.27]];
  slab(hull, .05, -.47, skin);
  hull.forEach(([x, z], i) => { const [a, b] = hull[(i + 1) % hull.length]; beam(V(x, .1, z), V(a, .1, b), .07, 1.1); });
  for (const s of [-1, 1]) {
    slab([[2.98, 1.24 * s], [5.63, 1.24 * s], [5.63, 1.93 * s], [3.05, 3.18 * s], [2.98, 3.18 * s]], .06, .64, skin);
    slab([[3.2, 1.5 * s], [5.1, 1.5 * s], [5.1, 1.62 * s], [3.2, 2.7 * s]], .03, .7, dark);
    box(.22, .34, .5, dark, 5.75, .2, 1.62 * s);                                  // lights
    // Rocker: a flat top section with a leg down to each wheel
    const z = 3.5 * s, W = 4.62 * s, A = V(-1.2, .1, z), B = V(2, .1, z), C = V(-3.9, -1.9, z), D = V(4.7, -1.9, z);
    beam(A, B, .3, .5); beam(A, C, .3, .44); beam(B, D, .3, .44);
    rod(V(.4, .1, 3.1 * s), V(.4, .1, 3.75 * s), .16, dark);
    rod(V(-1.2, .1, z), V(-3.05, .25, 2.2 * s), .05, dark);
    for (const P of [C, D]) {
      rod(V(P.x, P.y, 3.2 * s), V(P.x, P.y, 4.2 * s), .3, dark);
      const wheel = new T.Group(); wheel.position.set(P.x, P.y, W); wheel.rotation.x = Math.PI / 2; g.add(wheel);
const ring = new T.Shape().absarc(0, 0, 1.5, 0, 2 * Math.PI); ring.holes.push(new T.Shape().absarc(0, 0, 1.2, 0, 2 * Math.PI, true));
      const tyre = new T.ExtrudeGeometry(ring, { depth: .7, bevelEnabled: true, bevelThickness: .28, bevelSize: .15, bevelSegments: 4, curveSegments: 40 }); tyre.translate(0, 0, -.35); tyre.rotateX(-Math.PI / 2);
      mesh(tyre, dark, wheel); mesh(cyl(1.1, .08, 40), skin, wheel, 0, -.18 * s, 0); mesh(cyl(.36, .5, 24), dark, wheel);
      const lug = new T.InstancedMesh(new T.BoxGeometry(.09, 1.16, .09), dark, 26), m = new T.Matrix4();
      for (let i = 0; i < 26; i++) { const a = i * Math.PI / 13; lug.setMatrixAt(i, m.makeRotationY(-a).setPosition(1.65 * Math.cos(a), 0, 1.65 * Math.sin(a))); }
      lug.castShadow = true; wheel.add(lug);
    }
  }
  beam(V(-3.2, .25, -2.2), V(-3.2, .25, 2.2), .14, .2, dark);                     // differential bar
  // Mast, cross tube and antennas, which cast no shadow so the floor stays clear
  const before = g.children.length;
  beam(V(-2.8, .1, 0), V(-2.8, 5.2, 0), .2, .34); rod(V(-2.8, 3.1, -2.4), V(-2.8, 3.1, 2.4), .08, dark); box(.4, .5, .5, dark, -2.8, 3.1, 0);
  for (const s of [-1, 1]) rod(V(-2.8, 3.1, 2.1 * s), V(-2.8, 3.8, 2.1 * s), .2, skin, .15);
  for (const o of g.children.slice(before)) o.castShadow = false;
  // Arm in the front slot: base box, two linkages, wrist and gripper
  box(2.5, 1.06, 2.4, skin, 4.28, .11, 0); box(1.1, .1, 1.5, dark, 4, .7, 0);
  const S = V(3.9, 1.05, 0), E = V(6, 2.75, 0), H = V(8.3, 1.75, 0), at = (p, z) => V(p.x, p.y, z);
  rod(at(S, -.62), at(S, .62), .2, dark); rod(V(3.7, 1.15, 0), V(2.5, 1.6, 0), .2, dark);
  for (const s of [-1, 1]) {
    beam(at(S, .46 * s), at(E, .46 * s), .14, .36);
    beam(at(E, .3 * s), at(H, .3 * s), .14, .34);
  }
  rod(at(E, -.62), at(E, .62), .16, dark); rod(V(4.6, 1.25, 0), V(5.75, 3.15, 0), .07, dark); beam(E, V(5.75, 3.2, 0), .4, .14);
  rod(at(H, -.85), at(H, .85), .24, dark); mesh(cyl(.42, .12), skin, g, 8.3, 1.75, .62).rotation.x = Math.PI / 2; mesh(cyl(.42, .12), skin, g, 8.3, 1.75, -.62).rotation.x = Math.PI / 2;
  const dir = V(.62, -.785, 0), out = d => H.clone().addScaledVector(dir, d);
  beam(out(.1), out(1.05), .95, .36);
  for (const s of [-1, 1]) { const a = out(.95), b = out(1.6), c = out(2.4); a.z = .38 * s; b.z = .62 * s; c.z = .3 * s; beam(a, b, .14, .22); beam(b, c, .2, .26, dark); }
}

function rover(still) {
  const v = viewer(byId('rover'), { target: new T.Vector3(1.75, -.55, 0), dist: 28.5, az: .56, el: .62 });
  Object.assign(v.sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 60 }); v.sun.position.set(-8, 18, 9); v.sun.shadow.mapSize.set(2048, 2048); v.sun.shadow.normalBias = .04;
  body(v.scene);
  // Coordinates are read from the SolidWorks layout drawing: 257 drawing units = 100 mm = 1 unit here
  const S = 1 / 257, CX = 1001.5, CY = 810, P = 51.45;
  const top = [
    [[595, 129], [1067, 129], [1067, 394], [442, 394]],
    [[1073, 129], [1417, 129], [1570, 394], [1073, 394]],
    [[440, 399], [1067, 399], [1067, 702], [370, 702], [370, 519]],
    [[1073, 399], [1573, 399], [1633, 503], [1633, 702], [1073, 702]],
  ];
  const mid = [[370, 791], [797, 1205], [1211, 1633]].map(([a, b]) => [[a, 721], [b, 721], [b, 899], [a, 899]]);
  const tiles = [...top, ...mid, ...top.map(t => t.map(([x, y]) => [x, 1620 - y]))];
  const petg = mat('#c3ccda', 0, .7), brass = mat('#8a6a1f', .4, .4), caseM = mat('#f0501a', 0, .5), frame = mat('#1b2a4a', .2, .5);
  const shade = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ opacity: .16 })); shade.rotation.x = -Math.PI / 2; shade.position.y = -3.66; shade.receiveShadow = true; v.scene.add(shade);
  const deep = (poly, x, y) => { let inside = false, d = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, e] = poly[j]; if ((b > y) !== (e > y) && x < (c - a) * (y - b) / (e - b) + a) inside = !inside; const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(x - a - t * (c - a), y - b - t * (e - b))); } return inside ? d : -d; };
  const insert = new T.CylinderGeometry(.03, .03, .02, 14), m4 = new T.Matrix4();
  const slabs = tiles.map((poly, i) => {
    const g = new T.Group(); v.scene.add(g);
    const shape = new T.Shape(poly.map(([x, y]) => new T.Vector2((x - CX) * S, -(y - CY) * S)));
    const geo = new T.ExtrudeGeometry(shape, { depth: .1, bevelEnabled: true, bevelThickness: .012, bevelSize: .008, bevelOffset: -.014, bevelSegments: 1 }); geo.rotateX(-Math.PI / 2);
    mesh(geo, petg, g);
    const spots = [], y0 = i < 4 ? 165 : i < 7 ? 758.6 : 1455 - 10 * P;
    for (let r = 0; r < 11; r++) for (let c = -2; c < 26; c++) { const x = 427 + c * P, y = y0 + r * P; if (deep(poly, x, y) > 17) spots.push([x, y]); }
    const im = new T.InstancedMesh(insert, brass, spots.length);
    spots.forEach(([x, y], k) => im.setMatrixAt(k, m4.makeTranslation((x - CX) * S, .117, (y - CY) * S))); g.add(im);
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    return { g, dx: (cx - CX) * S, dz: (cy - CY) * S, lift: .1 + (i % 4) * .09 };
  });
  // Chassis rim around the tiles
  const oct = k => [[583, 118], [1430, 118], [1645, 497], [1645, 1123], [1430, 1502], [583, 1502], [358, 1110], [358, 510]].map(([x, y]) => new T.Vector2((x - CX) * S * k, -(y - CY) * S * k));
  const rimS = new T.Shape(oct(1.07)); rimS.holes.push(new T.Shape(oct(1)));
  const rim = new T.ExtrudeGeometry(rimS, { depth: .62, bevelEnabled: false }); rim.rotateX(-Math.PI / 2); mesh(rim, frame, v.scene, 0, -.4, 0);

  // Cases, straight from the print files
  const load = (name, thin) => {
    const raw = atob(parts[name]), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(b.buffer), n => n / 1e4), 3));
    if (thin === 'z') geo.rotateX(-Math.PI / 2);
    if (name === 'battery' || name === 'jetson') geo.rotateX(Math.PI); // exported base-up, so turn them open side up
    geo.computeBoundingBox(); geo.translate(0, .131 - .16 - geo.boundingBox.min.y, 0); // sit on top of the threaded inserts
    geo.computeVertexNormals(); return geo;
  };
  const slot = [[600, 552], [925, 552], [1250, 552], [600, 1068], [925, 1068], [1250, 1068], [810, 258], [1180, 1362]].map(([x, y]) => [(x - CX) * S, (y - CY) * S]);
  const holds = [['battery', 'z', 0], ['jetson', 'y', 2], ['motor', 'y', 4], ['pi', 'z', 6]].map(([n, t, s]) => {
    const g = new T.Group(); g.position.set(slot[s][0], .16, slot[s][1]); v.scene.add(g); const o = mesh(load(n, t), caseM, g); o.userData.k = g; g.userData.slot = s; g.userData.small = n === 'pi'; return g;
  });

  const tween = (ms, step) => { let t0; v.anim.add(t => { t0 ??= t; const k = still ? 1 : Math.min(1, (t - t0) / ms); step(ease(k)); return k === 1; }); v.draw(); };
  const ray = new T.Raycaster(), pt = new T.Vector2(); let apart = 0;
  v.canvas.addEventListener('pointerup', e => {
    if (v.moved > 8) return;
    const r = v.canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(pt, v.cam); const hit = ray.intersectObjects(holds, true)[0]; if (hit) hop(hit.object.userData.k);
  });
  v.canvas.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hop(holds[turnN++ % holds.length]); } });
  let turnN = 0;
  const hop = g => {
    if (g.userData.busy) return;
    const used = holds.map(h => h.userData.slot), free = slot.map((_, i) => i).filter(i => !used.includes(i) && (i < 6 || g.userData.small));
    const to = free[Math.floor(Math.random() * free.length)], [x0, z0] = [g.position.x, g.position.z], [x1, z1] = slot[to];
    g.userData.slot = to; g.userData.busy = true;
    tween(900, k => { g.position.x = x0 + (x1 - x0) * k; g.position.z = z0 + (z1 - z0) * k; g.position.y = .16 + apart * 1.5 + Math.sin(k * Math.PI) * .9; if (k === 1) g.userData.busy = false; });
  };
  const spread = a => { apart = a; for (const s of slabs) s.g.position.set(s.dx * .2 * a, s.lift * 1.7 * a, s.dz * .2 * a); for (const h of holds) h.position.y = .16 + 1.5 * a; };
  const btn = byId('explode'); let open = false;
  const zoom = byId('zoom'), full = v.target.clone(), near = new T.Vector3(0, -.05, 0); let close = false;
  const look = to => { if (to === close) return; close = to; zoom.textContent = close ? 'See the whole rover' : 'Look closer at the floor'; const d0 = v.dist, d1 = close ? 12.6 : 28.5, p0 = v.target.clone(), p1 = close ? near : full, e0 = v.el, e1 = close ? .86 : .62; tween(1000, k => { v.dist = d0 + (d1 - d0) * k; v.target.lerpVectors(p0, p1, k); v.el = e0 + (e1 - e0) * k; }); };
  zoom.addEventListener('click', () => look(!close));
  btn.addEventListener('click', () => { open = !open; if (open) look(true); btn.textContent = open ? 'Put it together' : 'Take it apart'; const a0 = apart, a1 = +open; tween(1100, k => spread(a0 + (a1 - a0) * k)); });
  v.draw();
}

export function start(still) { wrist(still); rover(still); }
