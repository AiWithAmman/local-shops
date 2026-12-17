/* A gold band with a diamond ring standing inside it. Everything is made here in code: no models, no photos. */
import * as THREE from 'three';

const canvas = document.getElementById('ring'), input = document.getElementById('name'), PI = Math.PI, TAU = PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z);
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { document.body.classList.add('plain'); }
if (renderer) start();

function start() {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 30), all = new THREE.Group(); scene.add(all);

  /* ---------- jeweler's light box: the gold reflects this room ---------- */
  const lamps = [[[0.2, 1, 0.35], 0.42, 5], [[-1, 0.55, 0.5], 0.3, 7], [[1, 0.35, 0.65], 0.2, 8], [[0.75, 0.8, -0.6], 0.26, 6], [[-0.5, 0.25, 1], 0.1, 9], [[-0.6, 0.7, -0.8], 0.22, 6], [[0.35, 0.5, 1], 0.07, 14]];
  {
    const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(vec3(.035,.075,.06),vec3(.42,.4,.36),smoothstep(-.25,.75,y)),1.);}' })));
    lamps.forEach(([d, size, power]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 0.97, power * 0.92), side: THREE.DoubleSide })); m.position.copy(V(...d).setLength(6)); m.scale.set(12 * size, 9 * size, 1); m.lookAt(0, 0, 0); room.add(m); });
    /* white cards low in front, so the side of the band catches light too */
    [[-0.75, -0.3, 0.8, 4.6, 6, 2.1], [0.25, -0.3, 1, 2.2, 6, 1.1], [0.95, -0.25, 0.6, 1.5, 7, 4.5], [-1, -0.1, -0.1, 1, 7, 4]].forEach(([x, y, z, w, h, p]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p, p * 0.96, p * 0.9), side: THREE.DoubleSide })); m.position.copy(V(x, y, z).setLength(6.5)); m.lookAt(0, 0, 0); room.add(m); });
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.025).texture; pm.dispose();
  }
  const key = new THREE.DirectionalLight(0xfff2dc, 1.1); key.position.set(2.2, 6, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 12 }); scene.add(key);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.3, color: 0x00140f })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){float r=length(p),o=exp(-max(r-1.1,0.)*3.4)*smoothstep(2.4,1.5,r);gl_FragColor=vec4(0.,.05,.04,.55*(r>1.1?o:.8));}' }));
  soft.rotation.x = -PI / 2; soft.position.y = 0.002; scene.add(soft);

  const goldColor = 0xffc766, gold = new THREE.MeshStandardMaterial({ color: goldColor, metalness: 1, roughness: 0.13, side: THREE.DoubleSide });
  const solid = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

  /* ---------- the band, with the name cut into it ---------- */
  const band = new THREE.Group(), H = 0.56, R = 1.12; all.add(band);
  const pen = document.createElement('canvas'), cut = document.createElement('canvas'); pen.width = cut.width = innerWidth < 900 ? 2048 : 4096; pen.height = cut.height = pen.width / 4096 * 336;
  const g = pen.getContext('2d'), c2 = cut.getContext('2d'), deepTex = new THREE.CanvasTexture(pen), toneTex = new THREE.CanvasTexture(cut); toneTex.colorSpace = THREE.SRGBColorSpace;
  deepTex.anisotropy = toneTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const engrave = text => {
    const w = pen.width, h = pen.height, k = w / 4096;
    for (const [c, back, ink] of [[g, '#fff', '#000'], [c2, '#fff', '#7a4a12']]) {
      c.fillStyle = back; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      let size = 178 * k; c.font = size + 'px Marcellus, Georgia, serif'; const wide = c.measureText(text).width; if (wide > 1500 * k) size *= 1500 * k / wide;
      c.font = size + 'px Marcellus, Georgia, serif'; if (c === g) c.filter = 'blur(' + 3 * k + 'px)'; c.fillText(text, w / 2, h * 0.53); c.filter = 'none';
      for (const y of [0.075, 0.925]) { c.lineWidth = 4 * k; if (c === g) continue; c.strokeStyle = '#a8752c'; c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
    }
    deepTex.needsUpdate = toneTex.needsUpdate = true; wake();
  };
  const face = [], rest = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; face.push(new THREE.Vector2(R + 0.028 * (1 - Math.pow(2 * t - 1, 2)), 0.035 + (H - 0.07) * t)); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; rest.push(new THREE.Vector2(R - 0.035 + Math.cos(a) * 0.035, H - 0.035 + Math.sin(a) * 0.035)); }
  for (let i = 0; i <= 10; i++) { const t = i / 10; rest.push(new THREE.Vector2(1.025 - 0.02 * (1 - Math.pow(2 * t - 1, 2)), H - 0.02 - (H - 0.04) * t)); }
  for (let i = 0; i <= 6; i++) { const a = -PI / 2 + i / 6 * PI / 2; rest.push(new THREE.Vector2(R - 0.035 + Math.cos(a) * 0.035, 0.035 + Math.sin(a) * 0.035)); }
  const bandGold = new THREE.MeshStandardMaterial({ color: goldColor, map: toneTex, metalness: 1, roughness: 0.17, bumpMap: deepTex, bumpScale: 6, side: THREE.DoubleSide });
  solid(new THREE.LatheGeometry(face, 200, -PI, TAU), bandGold, band); solid(new THREE.LatheGeometry(rest, 200), gold, band);

  /* ---------- the diamond ring ---------- */
  const ring = new THREE.Group(); all.add(ring);
  {
    const A = 180, B = 28, pos = [], idx = [], cy = 1.045;
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const a = i / A * TAU, b = j / B * TAU, top = Math.pow((1 + Math.cos(a)) / 2, 2), w = 0.125 - 0.05 * top, t = 0.052 + 0.012 * top;
      const c = Math.cos(b), s = Math.sin(b), q = Math.pow(Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(s), 2.6), -1 / 2.6), r = 0.982 + c * q * t;
      pos.push(Math.sin(a) * r, cy + Math.cos(a) * r, s * q * w);
      if (i < A && j < B) { const p = i * (B + 1) + j, n = p + B + 1; idx.push(p, n, p + 1, n, n + 1, p + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); solid(geo, gold, ring);
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) / 6 * TAU, p = (r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
      const curve = new THREE.CatmullRomCurve3([p(0.07, 2.04), p(0.17, 2.14), p(0.31, 2.3), p(0.418, 2.45), p(0.4, 2.525), p(0.345, 2.552)]);
      solid(new THREE.TubeGeometry(curve, 36, 0.024, 12), gold, ring); solid(new THREE.SphereGeometry(0.027, 16, 12), gold, ring).position.copy(p(0.345, 2.552));
    }
    const basket = solid(new THREE.TorusGeometry(0.262, 0.017, 12, 64), gold, ring); basket.rotation.x = PI / 2; basket.position.y = 2.25;
  }

  /* ---------- round brilliant cut: the real facet angles, with light traced inside the stone ---------- */
  const planes = [], rad = PI / 180, up = 0.012, facet = (tilt, turn, r, y, sign) => { const t = tilt * rad, n = V(Math.sin(t) * Math.cos(turn), sign * Math.cos(t), Math.sin(t) * Math.sin(turn)); planes.push(new THREE.Vector4(n.x, n.y, n.z, Math.sin(t) * r + sign * Math.cos(t) * y)); };
  const tableY = up + 0.43 * Math.tan(34.5 * rad); planes.push(new THREE.Vector4(0, 1, 0, tableY));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; facet(34.5, a, 1, up, 1); facet(21.5, a + PI / 8, 0.57 * Math.cos(PI / 8), tableY, 1); facet(40.75, a, 1, -up, -1); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; facet(41.5, a, 0.995, up, 1); facet(42.1, a, 0.995, -up, -1); facet(90, a, 0.985, 0, 1); }
  const gemGeo = (() => {
    const pos = [], nor = [], N = planes.map(p => V(p.x, p.y, p.z));
    planes.forEach((p, i) => {
      const u = new THREE.Vector3().crossVectors(N[i], Math.abs(N[i].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).normalize(), v = new THREE.Vector3().crossVectors(N[i], u), mid = N[i].clone().multiplyScalar(p.w);
      let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(q => mid.clone().addScaledVector(u, q[0]).addScaledVector(v, q[1]));
      planes.forEach((o, j) => { if (j === i || !poly.length) return; const out = []; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], da = N[j].dot(a) - o.w, db = N[j].dot(b) - o.w; if (da <= 1e-7) out.push(a); if (da * db < 0) out.push(a.clone().lerp(b, da / (da - db))); }); poly = out; });
      for (let k = 1; k < poly.length - 1; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) { pos.push(q.x, q.y, q.z); nor.push(N[i].x, N[i].y, N[i].z); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return geo;
  })();
  const gemMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { P: { value: planes }, eye: { value: V(0, 0, 1) }, turn: { value: new THREE.Matrix3() } },
    vertexShader: 'varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `#define N ${planes.length}
uniform vec4 P[N];uniform vec3 eye;uniform mat3 turn;varying vec3 p,n;
float lamp(vec3 d,vec3 l,float a,float b){return smoothstep(a,b,dot(d,normalize(l)));}
vec3 room(vec3 d){d=turn*d;
 vec3 c=mix(vec3(.02,.03,.035),vec3(.95,1.,1.08),smoothstep(.1,.85,d.y));
 c+=vec3(1.,.98,.95)*(5.*lamp(d,vec3(.2,1.,.35),.955,.975)+7.*lamp(d,vec3(-1.,.55,.5),.972,.985)+8.*lamp(d,vec3(1.,.35,.65),.985,.993)+6.*lamp(d,vec3(.75,.8,-.6),.975,.986)+9.*lamp(d,vec3(-.5,.25,1.),.993,.997)+6.*lamp(d,vec3(-.6,.7,-.8),.98,.99)+14.*lamp(d,vec3(.35,.5,1.),.995,.998));
 c=mix(c,vec3(.5,.3,.09)*(.35+.65*abs(d.x)),smoothstep(-.3,-.75,d.y));return c*1.35;}
float fres(float c){float f=.1724;return f+(1.-f)*pow(1.-clamp(c,0.,1.),5.);}
void main(){
 vec3 d=normalize(p-eye),m=n;if(dot(d,m)>0.)discard;
 float f=fres(-dot(d,m));vec3 col=f*room(reflect(d,m)),o=p,keep=vec3(1.-f);d=refract(d,m,1./2.42);
 for(int b=0;b<6;b++){
  float t=1e3;vec3 q=m;
  for(int i=0;i<N;i++){float a=dot(P[i].xyz,d);if(a>1e-4){float s=(P[i].w-dot(P[i].xyz,o))/a;if(s<t&&s>-1e-3){t=s;q=P[i].xyz;}}}
  o+=d*max(t,0.);vec3 g=refract(d,-q,2.42);
  if(dot(g,g)>.5){float k=fres(dot(g,q));vec3 r=refract(d,-q,2.395),v=refract(d,-q,2.452);if(dot(r,r)<.5)r=g;if(dot(v,v)<.5)v=g;
   col+=keep*(1.-k)*vec3(room(r).r,room(g).g,room(v).b);keep*=k;}
  d=reflect(d,q);
 }
 col+=keep*room(d)*.5;gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
  });
  const gem = new THREE.Mesh(gemGeo, gemMat); gem.scale.setScalar(0.405); gem.position.y = 2.455; gem.castShadow = true; ring.add(gem);

  /* ---------- size, drag, scroll ---------- */
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; const far = Math.max(8.3, 7 / Math.min(1.1, camera.aspect)); camera.position.set(0, 1.2 + far * 0.27, far * 0.96); camera.lookAt(0, 1.13, 0); camera.updateProjectionMatrix(); wake();
  };
  let yaw = calm ? 0.5 : -2.6, speed = 0, sway = 0, held = null, seen = true, running = false, ready = false, last = 0, T = 0, intro = calm ? 1 : 0;
  canvas.addEventListener('pointerdown', e => { held = e.clientX; canvas.setPointerCapture(e.pointerId); wake(); });
  canvas.addEventListener('pointermove', e => { if (held === null) return; const dx = (e.clientX - held) / canvas.clientWidth * 4.5; held = e.clientX; yaw += dx; speed = dx * 30; sway += dx * 0.35; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => held = null);
  const inv = new THREE.Matrix4();
  function frame(now) {
    if (!seen || document.hidden) { running = false; return; }
    const dt = Math.min((now - last) / 1000, 0.05); last = now; T += dt; intro = Math.min(1, intro + dt / 1.6);
    if (held === null) { speed *= Math.exp(-dt * 2.5); if (!calm) yaw += (speed + 0.28 + 3.2 * Math.pow(1 - intro, 2)) * dt; else yaw += speed * dt; sway *= Math.exp(-dt * 2.2); }
    ring.rotation.y = yaw + (calm ? 0 : scrollY * 0.0035); band.rotation.y = sway + (calm ? 0 : Math.sin(T * 0.5) * 0.16 + scrollY * 0.0012);
    scene.updateMatrixWorld(); inv.copy(gem.matrixWorld).invert(); gemMat.uniforms.eye.value.copy(camera.position).applyMatrix4(inv); gemMat.uniforms.turn.value.setFromMatrix4(new THREE.Matrix4().extractRotation(gem.matrixWorld));
    renderer.render(scene, camera); canvas.classList.add('on');
    if (calm && Math.abs(speed) < 0.01 && held === null) { running = false; return; } requestAnimationFrame(frame);
  }
  function wake() { if (ready && !running && seen) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake); new ResizeObserver(size).observe(canvas);

  const show = () => engrave(input.value.trim() || "Cindy's"); input.addEventListener('input', show); document.getElementById('try').addEventListener('submit', e => { e.preventDefault(); input.blur(); });
  size(); show(); document.fonts && document.fonts.load('40px Marcellus').then(show);
  /* get the graphics card ready in the background, so the page never freezes */
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { ready = true; wake(); });
}
