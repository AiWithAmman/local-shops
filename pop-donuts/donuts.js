/* The O in POP is a donut. Scroll and it lands on a stack, then a cronut gets torched, and a box fills up.
   Everything is made here in code: no models, no photos. */
import * as THREE from 'three';

const canvas = document.getElementById('scene'), PI = Math.PI, TAU = PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z), phone = innerWidth < 820;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
let renderer, seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { document.body.classList.add('plain'); }
if (renderer) start();

function start() {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 60);

  /* ---------- light: a bright kitchen with big soft windows ---------- */
  {
    const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(vec3(.5,.36,.26),vec3(.86,.86,.88),smoothstep(-.5,.6,y)),1.);}' })));
    [[0.1, 1, 0.5, 6, 3, 5], [-1, 0.6, 0.5, 3, 4, 5], [1, 0.4, 0.5, 1.6, 4, 5], [0.3, 0.5, -1, 6, 2, 4]].forEach(([x, y, z, w, h, p]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p, p * 0.97, p * 0.92), side: THREE.DoubleSide })); m.position.copy(V(x, y, z).setLength(6)); m.lookAt(0, 0, 0); room.add(m); });
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.03).texture; scene.environmentIntensity = 0.72; pm.dispose();
  }
  const key = new THREE.DirectionalLight(0xfff0da, 1.9); key.position.set(-3, 9, 5); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 }); scene.add(key);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.ShadowMaterial({ opacity: 0.2, color: 0x3a160e })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* ---------- smooth random bumps that repeat, for dough and crust ---------- */
  const grid = new Float32Array(4096).map(rnd);
  const noise = (x, y, n) => { const w = i => ((i % n) + n) % n, X = Math.floor(x), Y = Math.floor(y), fx = ease(x - X), fy = ease(y - Y), g = (i, j) => grid[(w(i) * 57 + w(j) * 131 + n * 17) % 4096]; return mix(mix(g(X, Y), g(X + 1, Y), fx), mix(g(X, Y + 1), g(X + 1, Y + 1), fx), fy); };
  const picture = (fn, S = 256) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = S; const d = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = fn(i / S, j / S), k = (j * S + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = clamp(q) * 255; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const crust = picture((x, y) => { const a = noise(x * 8, y * 8, 8), b = noise(x * 24, y * 24, 24), c = noise(x * 70, y * 70, 70); return 0.5 + (a - 0.5) * 0.35 + (b - 0.5) * 0.3 + (c - 0.5) * 0.35; });
  const spots = picture((x, y) => 0.9 + (noise(x * 6, y * 6, 6) - 0.5) * 0.16 + (noise(x * 20, y * 20, 20) - 0.5) * 0.12 + (noise(x * 60, y * 60, 60) - 0.5) * 0.08); spots.colorSpace = THREE.SRGBColorSpace;
  for (const t of [crust, spots]) t.repeat.set(4, 2);
  const C = h => new THREE.Color(h), dough = (gloss = 0.15, haze = 0.45) => new THREE.MeshPhysicalMaterial({ vertexColors: true, map: spots, bumpMap: crust, bumpScale: 1.3, roughness: 0.6, clearcoat: gloss, clearcoatRoughness: haze, sheen: 0.35, sheenColor: C(0xffc27a), sheenRoughness: 0.6 });
  const icing = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.12, ...o });

  /* a sheet of points bent into any shape; fn gives the position, tint gives the colour */
  const sheet = (A, B, fn, tint) => {
    const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = i / A, v = j / B, p = fn(u, v); pos.push(p.x, p.y, p.z); uv.push(u, v); if (tint) { tint(u, v, p, c); col.push(c.r, c.g, c.b); } if (i < A && j < B) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    /* hide the seam where the two ends meet */
    const n = g.attributes.normal, same = (a, b) => { const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }, P = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) < 1e-5;
    for (let j = 0; j <= B; j++) if (P(j, A * (B + 1) + j)) same(j, A * (B + 1) + j); for (let i = 0; i <= A; i++) if (P(i * (B + 1), i * (B + 1) + B)) same(i * (B + 1), i * (B + 1) + B);
    return g;
  };
  const put = (geo, mat, parent, shade = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shade; m.receiveShadow = true; parent.add(m); return m; };

  /* ---------- donuts ---------- */
  const R = 1, a0 = 0.58, b0 = 0.43, pow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
  const lump = (u, f) => (noise(u * 7, 4 + Math.sin(f) * 1.3 + Math.cos(f) * 0.8, 7) - 0.5) * 0.07;
  /* a point on the donut: u goes around, f is the angle from the outside edge up over the top, out is the distance above the dough */
  const skin = (u, f, out = 0) => { const c = Math.cos(f), s = Math.sin(f), k = 1 + lump(u, f), x = a0 * k * pow(c, 0.92), y = b0 * k * pow(s, 0.92), l = Math.hypot(c / a0, s / b0), r = R + x + c / a0 / l * out, t = u * TAU; return V(Math.sin(t) * r, y + s / b0 / l * out, Math.cos(t) * r); };
  const golden = [C(0xb8621c), C(0xdb9340), C(0xf8dba6)];
  const body = (A, B) => sheet(A, B, (u, v) => skin(u, v * TAU), (u, v, p, c) => { const h = p.y / b0; c.copy(golden[0]).lerp(golden[1], clamp(0.5 + h * 0.5)).lerp(golden[2], 0.85 * Math.exp(-Math.pow((h + 0.06 + (noise(u * 9, 2, 9) - 0.5) * 0.14) / 0.17, 2))); });
  const coat = (A, B, thick = 0.06, low = 0.05, wave = 0.5, n = 9) => sheet(A, B, (u, v) => { const o = low - (noise(u * n, 5.5, n) - 0.42) * wave, i = PI - 0.25 + (noise(u * 6, 9.5, 6) - 0.5) * 0.4, e = 1 - Math.pow(Math.abs(2 * v - 1), 7); return skin(u, mix(o, i, v), thick * Math.sqrt(Math.max(0, e)) - 0.012); });
  const colors = [0xffffff, 0xffd21f, 0x37b6e6, 0xff5a36, 0x7bc943, 0x8f5bd6].map(C);
  const rods = (count, size, segs) => {
    const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.027 * size, 0.13 * size, segs, segs * 2), icing(0xffffff, { roughness: 0.4, clearcoat: 0.4 }), count), o = new THREE.Object3D(), spot = []; let i = 0, tries = 0;
    while (i < count && tries++ < 9000) { const u = rnd(), f = mix(0.35, 2.65, rnd()), p = skin(u, f, 0.066); if (spot.some(q => q.distanceToSquared(p) < 0.03 * size * size)) continue; spot.push(p); const nrm = skin(u, f, 0.2).sub(p).normalize(), t = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(nrm).normalize(); o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, colors[Math.floor(rnd() * 6)]); i++; }
    m.count = i; m.castShadow = true; m.receiveShadow = true; return m;
  };
  const stripes = (size = 1, A = 260) => { const c = new THREE.Curve(); c.getPoint = (t, o = V(0, 0, 0)) => { const w = t * 17, z = 2 * Math.abs(w - Math.floor(w + 0.5)), q = skin(t, mix(0.45, 2.55, ease(z)), 0.06); return o.copy(q); }; return new THREE.TubeGeometry(c, A * 2, 0.026 * size, 7, true); };
  const crumb = dough(), pinkIce = icing(0xff6d9e), chocIce = icing(0x3b170b, { roughness: 0.26 }), whiteIce = icing(0xfff6ea), blueIce = icing(0x58bfe8), glazed = dough(1, 0.07); glazed.roughness = 0.32; glazed.bumpScale = 0.8;
  const bigBody = body(140, 56), bigCoat = coat(220, 40);
  const hero = new THREE.Group(), stack = new THREE.Group(), under = new THREE.Group(); scene.add(stack); stack.add(hero, under);
  put(bigBody, crumb, hero); put(bigCoat, pinkIce, hero); hero.add(rods(phone ? 150 : 170, 1, 4));
  const choc = new THREE.Group(), plain = new THREE.Group(); under.add(choc, plain); choc.position.y = 0.42 + 0.8; plain.position.y = 0.42; choc.rotation.y = 1.4; plain.rotation.y = 2.6; choc.position.x = 0.05; plain.position.x = -0.04;
  put(bigBody, crumb, choc); put(bigCoat, chocIce, choc); put(stripes(), whiteIce, choc); put(bigBody, glazed, plain);
  const TOP = 0.42 + 1.62;

  /* ---------- the cronut: thin croissant layers, sugar on top that turns to caramel ---------- */
  const cronut = new THREE.Group(); scene.add(cronut);
  const torch = { value: 0 }, hot = { value: 0 };
  {
    const a = 0.6, b = 0.6, at = (u, f, out = 0) => { const c = Math.cos(f), s = Math.sin(f), x = pow(c, 0.86), y = pow(s, 0.86), side = Math.pow(Math.abs(c), 0.5), L = y * 5.2 + (noise(u * 9, 1.5, 9) - 0.5) * 1.7 + (noise(u * 26, 3.5, 26) - 0.5) * 0.5, edge = L - Math.floor(L), leaf = Math.pow(edge, 0.6) * (edge > 0.93 ? (1 - edge) / 0.07 : 1), r = R + x * a * (1 + (noise(u * 8, 4 + s * 1.4 + c * 0.9, 8) - 0.5) * 0.09) + Math.sign(c) * side * leaf * 0.085 + c * out, t = u * TAU; return { p: V(Math.sin(t) * r, y * b * (1 + (noise(u * 6, 7.5, 6) - 0.5) * 0.12) + s * out, Math.cos(t) * r), leaf, side }; };
    const pale = C(0xf0bf74), brown = C(0xa9581a), deep = C(0x7c3a10); let last;
    const g = sheet(phone ? 200 : 260, 170, (u, v) => (last = at(u, v * TAU)).p, (u, v, p, c) => { c.copy(brown).lerp(pale, last.side * (1 - last.leaf) * 0.95).lerp(deep, clamp(p.y / b - 0.6) * 0.5); });
    put(g, dough(0.35), cronut);
    const top = sheet(200, 36, (u, v) => { const o = 0.8 - (noise(u * 10, 4.5, 10) - 0.4) * 0.6, i = PI - 0.75 + (noise(u * 7, 8.5, 7) - 0.5) * 0.35, e = 1 - Math.pow(Math.abs(2 * v - 1), 8); const f = mix(o, i, v), q = at(u, f).p; q.y = q.y + 0.055 * Math.sqrt(Math.max(0, e)) - 0.01; return q; });
    const sugar = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: spots, bumpMap: crust, bumpScale: 3, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.06 });
    /* the flame goes around the ring once; behind it the sugar is caramel */
    sugar.onBeforeCompile = sh => { Object.assign(sh.uniforms, { torch, hot }); sh.fragmentShader = 'uniform float torch,hot;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float way=vMapUv.x/4.,rim=(diffuseColor.r-.8)*.3,done=1.-smoothstep(torch*1.16-.1,torch*1.16-.02,way+rim),dark=smoothstep(.8,.66,diffuseColor.r);
      vec3 candy=mix(vec3(.72,.2,.01),vec3(.2,.035,.003),dark);diffuseColor.rgb=mix(vec3(.95,.9,.82)*(.75+.25*diffuseColor.r),candy,done);roughnessFactor=mix(.85,.2,done);float burn=hot*exp(-pow((way+rim-torch*1.16+.05)/.035,2.));`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.33,.04)*burn*1.5;').replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n normal=normalize(mix(normal,clearcoatNormal,done*.6));'); };
    sugar.envMap = scene.environment; sugar.envMapIntensity = 0.34; put(top, sugar, cronut);

    /* whipped cream and berries */
    const cream = new THREE.MeshPhysicalMaterial({ color: 0xfff7ea, roughness: 0.55, sheen: 0.5, sheenColor: C(0xffffff), clearcoat: 0.15 });
    const swirl = (r, h) => sheet(96, 40, (u, v) => { const t = u * TAU, w = r * Math.pow(1 - v, 0.62) * (1 + 0.08 * Math.sin(v * 17)), k = w * (1 + 0.17 * Math.cos(8 * (t + v * 2.6))); return V(Math.sin(t) * k, h * v, Math.cos(t) * k); });
    const heap = put(swirl(0.6, 0.86), cream, cronut); heap.position.y = 0.26;
    const red = icing(0xb80f2c, { roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25 }), drop = new THREE.SphereGeometry(0.058, 10, 8), navy = icing(0x27305f, { roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const raspberry = (x, y, z, s, rx, rz) => { const rows = [[0.2, 13, 0], [0.205, 13, 0.085], [0.185, 12, 0.17], [0.145, 9, 0.245], [0.09, 6, 0.305], [0, 1, 0.335]], m = new THREE.InstancedMesh(drop, red, 54), o = new THREE.Object3D(); let i = 0; rows.forEach(([r, n, h], k) => { for (let j = 0; j < n; j++) { const t = (j + (k % 2) / 2) / n * TAU; o.position.set(Math.sin(t) * r, h, Math.cos(t) * r); o.scale.setScalar(0.94 + rnd() * 0.14); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); } }); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.setScalar(s); cronut.add(m); put(new THREE.SphereGeometry(0.19, 16, 12), red, m).position.y = 0.1; };
    raspberry(0, 0.98, 0, 1.1, 0.15, -0.1); raspberry(-0.62, 0.66, 0.62, 0.95, 0.5, 0.45); raspberry(0.8, 0.64, -0.42, 0.95, -0.3, -0.4);
    const blue = (x, y, z, rx, rz) => { const g = new THREE.Group(); put(new THREE.SphereGeometry(0.17, 24, 18), navy, g); const c = put(new THREE.TorusGeometry(0.055, 0.02, 6, 5), navy, g); c.position.y = 0.16; c.rotation.x = PI / 2; g.position.set(x, y, z); g.rotation.set(rx, 0, rz); cronut.add(g); };
    blue(0.55, 0.73, 0.68, 0.7, -0.5); blue(0.24, 0.74, 0.88, 0.9, -0.1); blue(-0.85, 0.74, -0.24, -0.2, 0.7); blue(-0.24, 0.74, -0.86, -0.8, 0.2);
  }
  const lamp = new THREE.PointLight(0xff7a1a, 0, 4, 1.6); scene.add(lamp);

  /* ---------- kolaches: sausage baked in dough ---------- */
  const kol = new THREE.Group(); scene.add(kol);
  {
    const L = 1.15, wrap = sheet(90, 130, (u, v) => { const x = mix(-L, L, v), q = x / L, t = u * TAU, r0 = 0.47 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(q), 5)), 0.35) * (1 - 0.18 * q * q), w = v * 4.6 + u, e = w - Math.floor(w), roll = 1 - 0.2 * Math.pow(Math.abs(2 * e - 1), 5), r = Math.max(0.19, r0 * roll * (1 + (noise(u * 5, v * 9, 5) - 0.5) * 0.07)); return V(x, Math.cos(t) * r * 0.94, Math.sin(t) * r); }, (u, v, p, c) => { const w = v * 4.6 + u, e = w - Math.floor(w); c.copy(golden[2]).lerp(golden[1], clamp(0.75 + p.y * 1.6)).lerp(golden[0], clamp(p.y * 2.4 - 0.1)).lerp(golden[2], 0.55 * Math.pow(Math.abs(2 * e - 1), 5)); });
    const butter = dough(0.9, 0.25), meat = icing(0x8e2c14, { roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.3, bumpMap: crust, bumpScale: 1.5 }), link = new THREE.CapsuleGeometry(0.235, 2.14, 12, 28); link.rotateZ(PI / 2);
    for (const [x, y, z, ry, rz] of [[0, 0.45, 0.5, 0.06, 0], [0, 0.45, -0.5, -0.05, 0], [0.02, 1.2, 0.02, 0.5, 0.03]]) { const k = new THREE.Group(); put(wrap, butter, k); put(link, meat, k); k.position.set(x, y, z); k.rotation.set(rz, ry, 0); kol.add(k); }
    /* jalapeño slices */
    const ring = new THREE.Shape(); ring.absarc(0, 0, 0.19, 0, TAU); for (let i = 0; i < 3; i++) { const h = new THREE.Path(), t = i / 3 * TAU; h.absellipse(Math.cos(t) * 0.085, Math.sin(t) * 0.085, 0.052, 0.06, 0, TAU, true, t); ring.holes.push(h); }
    const flesh = new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 20 }), rind = new THREE.CylinderGeometry(0.212, 0.212, 0.052, 32, 1, true); rind.rotateX(PI / 2); rind.translate(0, 0, 0.025);
    const lime = icing(0xb7d95a, { roughness: 0.4, clearcoat: 0.5 }), green = icing(0x2f7d1f, { side: THREE.DoubleSide });
    for (const [x, y, z, rx, ry] of [[-0.85, 0.02, 1.2, -PI / 2, 0], [-0.4, 0.02, 1.42, -PI / 2, 0], [0.9, 0.02, 1.16, -PI / 2, 0], [-0.62, 0.1, 1.3, -1.25, 0.3], [1.32, 0.02, 0.62, -PI / 2, 0], [-1.34, 0.02, 0.8, -PI / 2, 0], [0.1, 1.64, 0.03, -1.45, 0.1], [0.45, 1.6, -0.15, -1.5, 0.3]]) { const j = new THREE.Group(); put(flesh, lime, j); put(rind, green, j); j.position.set(x, y, z); j.rotation.set(rx, ry, x * 3); kol.add(j); }
  }

  /* ---------- a dozen in a box ---------- */
  const box = new THREE.Group(), lid = new THREE.Group(), dozen = []; scene.add(box);
  let wrap; const BW = 6.1, BD = 4.65, BH = 0.86, PINK = '#f4608f', DARK = '#e24a7c', CREAM = '#fff4e2';
  const print = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [t, c.getContext('2d'), w, h]; };
  const top = print(1024, 784), under2 = print(1024, 784), side = print(1024, 148), checks = print(256, 256);
  /* a little printed donut */
  const ringlet = (x, px, py, r, color, bits) => { x.lineCap = 'round'; x.strokeStyle = color; x.lineWidth = r * 0.72; x.beginPath(); x.arc(px, py, r * 0.64, 0, TAU); x.stroke(); if (bits) { x.strokeStyle = bits; x.lineWidth = r * 0.085; for (let k = 0; k < 13; k++) { const a = k * 2.4 + 0.3, q = r * (0.48 + (k * 0.37 % 1) * 0.36), b = k * 1.7, X = px + Math.cos(a) * q, Y = py + Math.sin(a) * q, l = r * 0.065; x.beginPath(); x.moveTo(X - Math.cos(b) * l, Y - Math.sin(b) * l); x.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); x.stroke(); } } };
  const label = () => {
    for (const [t, x, w, h] of [top, under2]) {
      const inside = t === under2[0], back = inside ? CREAM : PINK, ink = inside ? PINK : '#fff'; x.fillStyle = back; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { const X = c * 128 + (r % 2) * 64, Y = r * 128 + 8; if (Math.hypot((X - w / 2) / 435, (Y - h / 2) / 320) > 1) ringlet(x, X, Y, 30, inside ? '#fbdcc0' : DARK); }
      x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '300px "Bagel Fat One", sans-serif'; x.fillText('P', w / 2 - 208, 372); x.fillText('P', w / 2 + 208, 372); ringlet(x, w / 2, 268, 138, ink, back); x.font = '206px "Bagel Fat One", sans-serif'; x.fillText('Donuts', w / 2, 592); t.needsUpdate = true;
    }
    { const [t, x, w, h] = side; x.fillStyle = PINK; x.fillRect(0, 0, w, h); for (let c = 0; c < 9; c++) ringlet(x, c * 128, h / 2 + 4, 40, c % 2 ? '#fff' : DARK, c % 2 ? PINK : 0); t.needsUpdate = true; }
    { const [t, x] = checks; x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,196,40,.42)'; x.fillRect(0, 0, 128, 256); x.fillRect(0, 0, 256, 128); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
  };
  {
    const card = (map, color = 0xffffff) => new THREE.MeshPhysicalMaterial({ map, color, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 }), raw = new THREE.MeshStandardMaterial({ color: 0xfff1db, roughness: 0.85 }), pink = card(null, PINK), printed = card(side[0]), T = 0.07;
    /* cardboard: faces are printed, edges are bare */
    const board = (w, h, d, x, y, z, p, mats) => { const q = put(new THREE.BoxGeometry(w, h, d), mats, p); q.position.set(x, y, z); return q; };
    board(BW, T, BD, 0, T / 2, 0, box, pink);
    board(T, BH, BD, -BW / 2, BH / 2, 0, box, [raw, printed, raw, raw, raw, raw]); board(T, BH, BD, BW / 2, BH / 2, 0, box, [printed, raw, raw, raw, raw, raw]);
    board(BW + T, BH, T, 0, BH / 2, BD / 2, box, [pink, pink, raw, raw, printed, raw]); board(BW + T, BH, T, 0, BH / 2, -BD / 2, box, [pink, pink, raw, raw, raw, printed]);
    const LW = BW + 0.26, LD = BD + 0.2, F = 0.4; lid.position.set(0, BH + 0.02, -BD / 2 - 0.06); box.add(lid);
    board(LW, T, LD, 0, T / 2, LD / 2, lid, [raw, raw, card(top[0]), card(under2[0]), raw, raw]);
    board(LW - 0.02, F, T, 0, T - 0.02 - F / 2, LD - T / 2 - 0.01, lid, [pink, pink, raw, raw, pink, raw]); for (const q of [-1, 1]) board(T, F, LD - T * 2, q * (LW / 2 - T / 2 - 0.01), T - 0.02 - F / 2, LD / 2, lid, [q > 0 ? pink : raw, q > 0 ? raw : pink, raw, raw, raw, raw]);

    /* checked paper, folded up against the sides and poking out over the edge */
    const PX = BW / 2 - 0.09, PZ = BD / 2 - 0.09, up = 1.12, sheetOf = (a, m) => { const q = Math.abs(a) * (m + up), s = Math.sign(a), over = q - (m - 0.22); return over < 0 ? [a * (m + up), 0] : [s * (m - 0.22 + 0.22 * Math.sin(Math.min(over / 0.34, 1) * PI / 2)), over < 0.34 ? 0.22 * (1 - Math.cos(over / 0.34 * PI / 2)) : 0.22 + (over - 0.34)]; };
    const paper = sheet(110, 90, (u, v) => { const a = sheetOf(u * 2 - 1, PX), b = sheetOf(v * 2 - 1, PZ), h = Math.max(a[1], b[1]), w = (noise(u * 16, v * 14, 16) - 0.5), rim = clamp((h - 0.55) * 2); return V(a[0] + w * 0.05 + Math.sign(a[0]) * rim * a[1] * 0.1, 0.13 + Math.min(h, 1.02 + w * 0.2 + 0.07 * Math.sin((u + v) * 60)) + w * 0.07 * (1 - rim), b[0] + w * 0.05 + Math.sign(b[0]) * rim * b[1] * 0.1); }, (u, v, p, c) => { const d = clamp((p.y - 0.05) / 0.9); c.setRGB(1, 1, 1).lerp(C(0xc79a68), 0.42 * (1 - d) * clamp(Math.max(Math.abs(p.x) / PX, Math.abs(p.z) / PZ) * 1.3 - 0.3)); });
    const uv = paper.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 21, uv.getY(k) * 17); wrap = put(paper, new THREE.MeshStandardMaterial({ map: checks[0], vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), box);

    const b = body(60, 24), c = coat(80, 16, 0.07), st = stripes(1.5, 110), maple = icing(0xc98544, { roughness: 0.3 });
    for (let i = 0; i < 12; i++) { const d = new THREE.Group(), kind = [0, 1, 2, 3, 4, 0, 5, 1, 2, 3, 0, 4][i]; put(b, kind === 2 ? glazed : crumb, d); if (kind !== 2) put(c, [pinkIce, chocIce, 0, blueIce, whiteIce, maple][kind], d); if (kind === 0 || kind === 3 || kind === 4) d.add(rods(54, 1.5, 3)); if (kind === 1 || kind === 5) put(st, kind === 1 ? whiteIce : chocIce, d); d.scale.setScalar(0.465); d.position.set((i % 4 - 1.5) * 1.46, 0.34, (Math.floor(i / 4) - 1) * 1.47); d.userData.spin = rnd() * TAU; d.userData.lean = [(rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.14]; box.add(d); dozen.push(d); }
  }

  /* ---------- one view per section ---------- */
  /* y: height looked at. w, h: how much must fit. pitch: how far down the camera looks */
  const views = [{ y: TOP, h: 3.16, w: 1, pitch: 0, bg: 0xffcb3d }, { y: 1.28, h: 2.95, w: 3.3, pitch: 0.3, bg: 0x86d9d3 }, { y: 0.78, h: 2.75, w: 3.4, pitch: 0.5, bg: 0xcdbbff }, { y: 0.74, h: 2.7, w: 3.05, pitch: 0.42, bg: 0xbfe06c }, { y: 2.6, h: 7.3, w: 6.9, pitch: 0.74, bg: 0xa9dcff }, { y: 0.5, h: 4.7, w: 7.5, pitch: 0.82, bg: 0xffcb3d }].map(v => Object.assign(v, { bg: new THREE.Color(v.bg), mid: 0.5, room: 0.5, goal: [0.5, 0.5], side: 0 }));
  const sections = [...document.querySelectorAll('section')], panels = sections.map(s => s.firstElementChild), slot = document.getElementById('o'), now = { bg: new THREE.Color() };
  let W = 0, H = 0, shown = 0, VH = 1, tops = [], ratio = Math.min(devicePixelRatio, 2);
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; tops = sections.map(s => s.offsetTop); VH = sections[0].offsetHeight / 1.15;
    const head = document.querySelector('.head').offsetHeight, bar = document.querySelector('.concept').offsetHeight + 10, fresh = calm || !shown || w !== W, wide = w >= 820, calls = document.querySelector('.calls').offsetTop;
    views.forEach((v, i) => {
      if (!i) { const keep = panels[0].style.transform; panels[0].style.transform = 'none'; const o = slot.getBoundingClientRect(); panels[0].style.transform = keep; v.goal = [(o.top + o.height / 2) / h, o.height / h]; v.mid = v.goal[0]; v.room = v.goal[1]; return; }
      /* on a wide screen things sit a little away from the words */
      v.side = wide ? (panels[i].classList.contains('left') ? 0.1 : -0.1) : 0;
      const roof = i === 4 && !wide ? bar : head, end = wide ? calls : panels[i].offsetTop; v.goal = [(roof + end) / 2 / h, Math.max(0.2, (end - roof - (wide ? 40 : 26)) / h)]; if (fresh) { v.mid = v.goal[0]; v.room = v.goal[1]; }
    });
    if (w !== W || h !== H || renderer.getPixelRatio() !== ratio) { W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); } wake();
  };
  /* where we are: whole numbers are sections. Each view holds for a moment, then moves on. A taller section holds longer */
  const MOVE = 0.83, part = y => { let i = 0; while (i < tops.length - 2 && y >= tops[i + 1]) i++; return i; }, holds = i => tops[i + 1] - tops[i] - VH * MOVE;
  const place = y => { const i = part(y); return i + ease(clamp((y - tops[i] - holds(i)) / (VH * MOVE))); }, within = (y, i) => clamp((y - tops[i] - VH * 0.02) / (holds(i) * 0.82));
  /* links stop where the sugar is done and the box is full */
  const stop = n => tops[n] + (n === 2 || n === 4 ? holds(n) * 0.9 : 0);

  let y = scrollY, vel = 0, yaw = 0, speed = 0, held = null, running = false, ready = false, last = 0, T = 0, intro = calm ? 1 : 0, slow = 16, count = 0;
  canvas.addEventListener('pointerdown', e => { held = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (held === null) return; const dx = (e.clientX - held) / Math.min(W, 700) * 4; held = e.clientX; yaw += dx; speed = dx * 30; wake(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => held = null);
  const land = t => t < 0.6 ? Math.pow(t / 0.6, 2) : 1 - 0.09 * Math.sin((t - 0.6) / 0.4 * PI) * (1 - (t - 0.6) / 0.4), still = new THREE.Quaternion(), tipQ = new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0);

  function frame(t) {
    if (document.hidden) { running = false; return; }
    const raw = t - last, dt = Math.min(raw / 1000, 0.05); last = t; T += dt; intro = Math.min(1, intro + dt / 0.9);
    if (calm) y = scrollY; else for (let n = 0; n < 4; n++) { vel += ((scrollY - y) * 60 - vel * 15.5) * dt / 4; y += vel * dt / 4; }
    if (held === null) { speed *= Math.exp(-dt * 2.2); yaw += speed * dt; }
    const s = clamp(place(y), 0, views.length - 1), i = Math.min(Math.floor(s), views.length - 2), k = s - i, a = views[i], b = views[i + 1], wide = W >= 820, sway = calm ? 0 : 1;
    /* when the phone's browser bar hides, things glide to their new place */
    for (const v of views) { const g = 1 - Math.exp(-dt * 9); v.mid += (v.goal[0] - v.mid) * g; v.room += (v.goal[1] - v.room) * g; }
    for (const n of ['y', 'h', 'w', 'pitch', 'mid', 'room', 'side']) now[n] = mix(a[n], b[n], k);
    document.documentElement.style.background = '#' + now.bg.lerpColors(a.bg, b.bg, k).getHexString(); document.documentElement.style.setProperty('--logo', clamp(s * 3 - 1.2) * (wide ? 1 : clamp(Math.abs(s - 4) * 4 - 1)));

    /* frame things in the space the words leave free */
    const tan = Math.tan(12 * PI / 180) * 2, wideRoom = i ? (wide ? 0.39 : 0.9) : mix(9, wide ? 0.39 : 0.9, k), far = Math.max(now.h / now.room / tan, now.w / wideRoom / tan / (W / H)), off = far * tan / 2 * (W / H) * (1 + 2 * Math.abs(now.side)) + 3.4;
    camera.aspect = W / H; camera.near = Math.max(0.5, far - 12); camera.far = far + 16; camera.position.set(0, now.y + Math.sin(now.pitch) * far, Math.cos(now.pitch) * far); camera.lookAt(0, now.y, 0); camera.setViewOffset(W, H, -now.side * W, (0.5 - now.mid) * H, W, H);

    /* the O tips over and lands on the stack */
    const at = part(y), turn = at + (y - tops[at]) / ((tops[at + 1] - tops[at]) || 1), fall = clamp(s), drift = calm ? 0 : T * 0.12;
    tipQ.setFromAxisAngle(X, (1 - ease(fall)) * (PI / 2)); still.setFromAxisAngle(Y, yaw + (calm ? 0 : Math.sin(T * 0.7) * 0.12) + turn * 2.4); hero.quaternion.copy(tipQ).multiply(still);
    if (fall < 1) { const q = (1 - fall) * sway; hero.quaternion.premultiply(still.setFromAxisAngle(Y, Math.sin(T * 0.9) * 0.22 * q)); }
    hero.position.y = TOP + Math.sin(fall * PI) * 0.55; const pop = calm ? 1 : intro < 1 ? 1 + 2.4 * Math.pow(intro - 1, 3) + 1.4 * Math.pow(intro - 1, 2) : 1; hero.scale.setScalar(Math.max(0.001, pop));
    under.position.y = -(1 - ease(clamp(fall * 1.5 - 0.3))) * 7; under.rotation.y = yaw * 0.7 + turn * 0.9 + drift; under.visible = fall > 0.15;

    /* everything slides through from right to left */
    const slide = (g, n, end = n) => { const x = s < n ? (n - s) : s > end ? end - s : 0; g.visible = Math.abs(x) < 1; g.position.x = x * off; return x; };
    const sx = slide(stack, 0, 1); stack.rotation.z = -sx * 0.12; slide(cronut, 2); slide(kol, 3); slide(box, 4, 5);
    cronut.position.y = 0.6; cronut.rotation.y = yaw + turn * 2.2 + drift; kol.rotation.y = yaw + (turn - 3.15) * 1.5 + 0.35 + Math.sin(T * 0.5) * 0.1 * sway;
    const burn = within(y, 2); torch.value = s < 1.5 ? 0 : s > 2 ? 1 : burn; hot.value = burn > 0 && burn < 1 ? Math.min(1, burn * 10, (1 - burn) * 8) : 0; { const q = torch.value * 1.16 * TAU - 0.3 + cronut.rotation.y; lamp.position.set(cronut.position.x + Math.sin(q) * 1.1, 1.55, Math.cos(q) * 1.1); lamp.intensity = hot.value * 5; }
    const fill = s > 4 ? 1 : s < 3.5 ? 0 : within(y, 4); dozen.forEach((d, n) => { const q = clamp((fill * 15.2 - n) / 3.2); d.visible = q > 0; d.position.y = 0.34 + (1 - land(q)) * 6.5; d.rotation.set((1 - land(q)) * 1.4 + d.userData.lean[0], d.userData.spin, d.userData.lean[1]); });
    const shut = ease(clamp((s - 4) * 1.15)); lid.rotation.x = -(1 - shut) * 1.62; wrap.scale.y = 1 - 0.3 * shut; box.rotation.y = yaw * 0.6 + mix(-0.3, 0.22, clamp(turn - 4)) + Math.sin(T * 0.5) * 0.04 * sway;
    floor.material.opacity = 0.2 * clamp(fall * 2 - 1);

    panels.forEach((p, n) => { const o = clamp(1.5 - Math.abs(s - n) * 4.2); p.style.opacity = o; p.style.transform = calm || !n ? '' : 'translateY(' + clamp(n - s, -1, 1) * 46 + 'px)'; p.classList.toggle('on', o > 0.5); });
    renderer.render(scene, camera); if (!shown++) canvas.classList.add('on');

    /* a slower phone gets a slightly softer picture instead of a stutter */
    if (raw < 200) { slow += (raw - slow) * 0.06; if (++count > 50 && slow > 23 && ratio > 1.1) { ratio = Math.max(1.1, ratio * 0.82); count = 0; slow = 16; size(); } }
    if (calm && Math.abs(speed) < 0.01 && held === null) { running = false; return; } requestAnimationFrame(frame);
  }
  function wake() { if (ready && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true }); new ResizeObserver(size).observe(canvas); addEventListener('resize', size); addEventListener('load', size);
  /* tabbing to a link brings its section into view */
  panels.forEach((p, n) => p.addEventListener('focusin', () => { if (!p.classList.contains('on')) scrollTo(0, stop(n)); }));
  document.querySelectorAll('a[href^="#"]').forEach(l => l.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: stop(sections.indexOf(document.querySelector(l.hash))), behavior: calm ? 'auto' : 'smooth' }); }));

  size(); label(); document.fonts && document.fonts.load('40px "Bagel Fat One"').then(() => { label(); size(); });
  /* get the graphics card ready in the background, so the page never freezes */
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { ready = true; wake(); });
}
