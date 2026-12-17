/* A gold band, a diamond ring, a cross and a bracelet that stay in the middle of the screen and turn as you scroll.
   Everything is made here in code: no models, no photos. */
import * as THREE from 'three';

const canvas = document.getElementById('ring'), PI = Math.PI, TAU = PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z);
const phone = innerWidth < 820;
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
      fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(vec3(.06,.062,.045),vec3(.42,.4,.36),smoothstep(-.25,.75,y)),1.);}' })));
    lamps.forEach(([d, size, power]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 0.97, power * 0.92), side: THREE.DoubleSide })); m.position.copy(V(...d).setLength(6)); m.scale.set(12 * size, 9 * size, 1); m.lookAt(0, 0, 0); room.add(m); });
    /* white cards low in front, so the side of the band catches light too */
    [[-0.75, -0.3, 0.8, 4.6, 6, 2.1], [0.25, -0.3, 1, 2.2, 6, 1.1], [0.95, -0.25, 0.6, 1.5, 7, 4.5], [-1, -0.1, -0.1, 1, 7, 4]].forEach(([x, y, z, w, h, p]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p, p * 0.96, p * 0.9), side: THREE.DoubleSide })); m.position.copy(V(x, y, z).setLength(6.5)); m.lookAt(0, 0, 0); room.add(m); });
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.025).texture; pm.dispose();
  }
  const key = new THREE.DirectionalLight(0xfff2dc, 1.1); key.position.set(2.2, 6, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 12 }); scene.add(key);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.3, color: 0x00140f })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', uniforms: { k: { value: 0.55 } }, fragmentShader: 'varying vec2 p;uniform float k;void main(){float r=length(p),o=exp(-max(r-1.1,0.)*3.4)*smoothstep(2.4,1.5,r);gl_FragColor=vec4(0.,.05,.04,k*(r>1.1?o:.8));}' }));
  soft.rotation.x = -PI / 2; soft.position.y = 0.002; scene.add(soft);

  const goldColor = 0xffc766, gold = new THREE.MeshStandardMaterial({ color: goldColor, metalness: 1, roughness: 0.13, side: THREE.DoubleSide });

  /* ---------- wear: scratched and dull above a line, polished below it. The line climbs as you scroll ---------- */
  const worn = { amount: { value: 0 }, line: { value: -1 }, glint: { value: 0 }, marks: { value: null } }, metal = { value: new THREE.Color(goldColor) };
  {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; x.fillStyle = '#777'; x.fillRect(0, 0, 512, 512);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) { const a = rnd() * TAU, l = 20 + rnd() * 150, px = rnd() * 512, py = rnd() * 512, v = rnd() > 0.45 ? 255 : 0; x.strokeStyle = 'rgba(' + [v, v, v, 0.15 + rnd() * 0.6] + ')'; x.lineWidth = 0.9 + rnd() * 1.8;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); } }
    const t = worn.marks.value = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  }
  const wears = m => { m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { wAmount: worn.amount, wLine: worn.line, wGlint: worn.glint, wMarks: worn.marks });
    sh.vertexShader = 'varying vec3 wP,wN;varying float wY;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      wP=wq.xyz;wN=objectNormal;wY=(modelMatrix*wq).y;`);
    sh.fragmentShader = 'uniform float wAmount,wLine,wGlint;uniform sampler2D wMarks;varying vec3 wP,wN;varying float wY;\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float wear=wAmount*smoothstep(wLine-.1,wLine+.1,wY),mark=.5;
      if(wear>.003){vec3 k=abs(normalize(wN));k/=k.x+k.y+k.z;mark=texture2D(wMarks,wP.xy*.8).r*k.z+texture2D(wMarks,wP.zy*.8).r*k.x+texture2D(wMarks,wP.xz*.8).r*k.y;
       roughnessFactor=mix(roughnessFactor,clamp(.58-(mark-.47)*.9,.25,.9),wear);diffuseColor.rgb*=mix(vec3(1.),vec3(.36,.4,.56)*clamp(1.+(mark-.47)*3.2,.35,2.1),wear);}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(wear>.003)normal=normalize(normal+vec3(mark-.47,.47-mark,0.)*.5*wear);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuse*wGlint*exp(-pow((wY-wLine)/.06,2.));');
  }; return m; };
  wears(gold);
  const solid = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

  /* ---------- the band, with the name cut into it ---------- */
  const tip = new THREE.Group(), band = new THREE.Group(), H = 0.56, R = 1.12; tip.position.y = H / 2; band.position.y = -H / 2; tip.add(band); all.add(tip);
  const pen = document.createElement('canvas'), cut = document.createElement('canvas'); pen.width = cut.width = innerWidth < 900 ? 2048 : 4096; pen.height = cut.height = pen.width / 4096 * 336;
  const g = pen.getContext('2d'), c2 = cut.getContext('2d'), deepTex = new THREE.CanvasTexture(pen), toneTex = new THREE.CanvasTexture(cut); toneTex.colorSpace = THREE.SRGBColorSpace;
  deepTex.wrapS = toneTex.wrapS = THREE.RepeatWrapping; deepTex.anisotropy = toneTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const engrave = () => {
    const w = pen.width, h = pen.height, k = w / 4096, text = "Cindy's Fine Jewelry";
    for (const [c, back, ink] of [[g, '#fff', '#000'], [c2, '#fff', '#505050']]) {
      c.fillStyle = back; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 144 * k + 'px Marcellus, Georgia, serif';
      /* soft edges come from the shadow of text drawn off to the side, which every browser supports */
      for (const x of [0, w / 2, w]) { if (c === g) { c.shadowColor = ink; c.shadowBlur = 7 * k; c.shadowOffsetX = w * 2; c.fillText(text, x - w * 2, h * 0.53); c.shadowColor = 'transparent'; } else c.fillText(text, x, h * 0.53); }
      if (c === c2) { c.fillStyle = '#858585'; c.fillRect(0, h * 0.07, w, 4 * k); c.fillRect(0, h * 0.92, w, 4 * k); }
    }
    deepTex.needsUpdate = toneTex.needsUpdate = true;
  };
  const face = [], rest = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; face.push(new THREE.Vector2(R + 0.028 * (1 - Math.pow(2 * t - 1, 2)), 0.035 + (H - 0.07) * t)); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; rest.push(new THREE.Vector2(R - 0.035 + Math.cos(a) * 0.035, H - 0.035 + Math.sin(a) * 0.035)); }
  for (let i = 0; i <= 10; i++) { const t = i / 10; rest.push(new THREE.Vector2(1.025 - 0.02 * (1 - Math.pow(2 * t - 1, 2)), H - 0.02 - (H - 0.04) * t)); }
  for (let i = 0; i <= 6; i++) { const a = -PI / 2 + i / 6 * PI / 2; rest.push(new THREE.Vector2(R - 0.035 + Math.cos(a) * 0.035, 0.035 + Math.sin(a) * 0.035)); }
  const bandGold = wears(new THREE.MeshStandardMaterial({ color: goldColor, map: toneTex, metalness: 1, roughness: 0.17, bumpMap: deepTex, bumpScale: 7, side: THREE.DoubleSide }));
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
    side: THREE.DoubleSide, uniforms: { P: { value: planes }, eye: { value: V(0, 0, 1) }, turn: { value: new THREE.Matrix3() }, metal, wAmount: worn.amount, wLine: worn.line },
    vertexShader: 'varying vec3 p,n;varying float wY;void main(){p=position;n=normal;wY=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `#define N ${planes.length}
#define B ${phone ? 4 : 6}
uniform vec4 P[N];uniform vec3 eye;uniform mat3 turn;uniform vec3 metal;uniform float wAmount,wLine;varying vec3 p,n;varying float wY;
float lamp(vec3 d,vec3 l,float a,float b){return smoothstep(a,b,dot(d,normalize(l)));}
vec3 room(vec3 d){d=turn*d;
 vec3 c=mix(vec3(.02,.03,.035),vec3(.95,1.,1.08),smoothstep(.1,.85,d.y));
 c+=vec3(1.,.98,.95)*(5.*lamp(d,vec3(.2,1.,.35),.955,.975)+7.*lamp(d,vec3(-1.,.55,.5),.972,.985)+8.*lamp(d,vec3(1.,.35,.65),.985,.993)+6.*lamp(d,vec3(.75,.8,-.6),.975,.986)+9.*lamp(d,vec3(-.5,.25,1.),.993,.997)+6.*lamp(d,vec3(-.6,.7,-.8),.98,.99)+14.*lamp(d,vec3(.35,.5,1.),.995,.998));
 c=mix(c,metal*.5*(.35+.65*abs(d.x)),smoothstep(-.3,-.75,d.y));return c*1.35;}
float fres(float c){float f=.1724;return f+(1.-f)*pow(1.-clamp(c,0.,1.),5.);}
void main(){
 vec3 d=normalize(p-eye),m=n;if(dot(d,m)>0.)discard;
 float f=fres(-dot(d,m));vec3 col=f*room(reflect(d,m)),o=p,keep=vec3(1.-f);d=refract(d,m,1./2.42);
 for(int b=0;b<B;b++){
  float t=1e3;vec3 q=m;
  for(int i=0;i<N;i++){float a=dot(P[i].xyz,d);if(a>1e-4){float s=(P[i].w-dot(P[i].xyz,o))/a;if(s<t&&s>-1e-3){t=s;q=P[i].xyz;}}}
  o+=d*max(t,0.);vec3 g=refract(d,-q,2.42);
  if(dot(g,g)>.5){float k=fres(dot(g,q));vec3 r=refract(d,-q,2.395),v=refract(d,-q,2.452);if(dot(r,r)<.5)r=g;if(dot(v,v)<.5)v=g;
   col+=keep*(1.-k)*vec3(room(r).r,room(g).g,room(v).b);keep*=k;}
  d=reflect(d,q);
 }
 col+=keep*room(d)*.5;
 float wear=wAmount*smoothstep(wLine-.1,wLine+.1,wY);col=mix(col,vec3(.16,.16,.14)+min(dot(col,vec3(.3,.6,.1)),1.)*vec3(.3,.29,.25),wear*.85);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
  });
  const gem = new THREE.Mesh(gemGeo, gemMat); gem.scale.setScalar(0.405); gem.position.y = 2.455; gem.castShadow = true; ring.add(gem);

  /* small stones down each side of the ring */
  {
    const small = new THREE.InstancedMesh(gemGeo, wears(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.02 })), 18), o = new THREE.Object3D(); ring.add(small);
    for (let i = 0; i < 18; i++) { const side = i < 9 ? 1 : -1, a = side * (0.2 + (i % 9) * 0.098), r = 1.04; o.position.set(Math.sin(a) * r, 1.045 + Math.cos(a) * r, 0); o.rotation.set(0, (i % 9) * 0.3, 0); o.rotation.z = -a; o.scale.setScalar(0.05 - (i % 9) * 0.0008); o.updateMatrix(); small.setMatrixAt(i, o.matrix); }
  }

  /* ---------- a cross on a chain, and an ID bracelet ---------- */
  const pieces = new THREE.Group(), necklace = new THREE.Group(), bracelet = new THREE.Group(), TOP = 2.82; let stone; scene.add(pieces); pieces.add(necklace, bracelet); necklace.position.y = TOP;
  const chainGold = new THREE.MeshStandardMaterial({ color: goldColor, metalness: 1, roughness: 0.14, side: THREE.DoubleSide }), plateGold = chainGold.clone(), crossGold = chainGold.clone(); crossGold.roughness = 0.34; crossGold.envMapIntensity = 1.35;
  {
    const hang = new THREE.Group(); hang.position.y = -TOP; necklace.add(hang);
    /* one oval link, repeated along a line */
    const link = (long, wide, wire, around) => { const c = new THREE.Curve(); c.getPoint = (t, o = V(0, 0, 0)) => { const a = t * TAU, q = Math.cos(a), f = (long - wide) / 2; return o.set(Math.sign(q) * f * Math.min(1, Math.abs(q) * 3) + q * wide / 2, Math.sin(a) * wide / 2, 0); }; return new THREE.TubeGeometry(c, 22, wire, around, true); };
    const string = (geo, n, at, parent) => { const m = new THREE.InstancedMesh(geo, chainGold, n), M4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const [p, x, y] = at(i), z = new THREE.Vector3().crossVectors(x, y); M4.makeBasis(x, y, z).setPosition(p); m.setMatrixAt(i, M4); } m.castShadow = true; m.frustumCulled = false; parent.add(m); };
    const twist = (y, axis, a) => y.clone().applyAxisAngle(axis, a);

    const half = [[0.03, 1.55], [0.3, 1.8], [0.58, 2.12], [0.74, 2.44], [0.55, 2.72]], loop = new THREE.CatmullRomCurve3([...half.map(q => V(q[0], q[1], 0)), V(0, TOP, 0), ...half.slice().reverse().map(q => V(-q[0], q[1], 0))]), L = 62;
    string(link(0.098, 0.064, 0.0125, 6), L, i => { const t = (i + 0.5) / L, x = loop.getTangentAt(t).normalize(); return [loop.getPointAt(t), x, twist(new THREE.Vector3().crossVectors(V(0, 0, 1), x), x, i % 2 ? PI / 2 : 0)]; }, hang);

    /* the cross: every arm has a ridge down the middle, so it flashes as it turns */
    const a = 0.115, up = 0.36, side = 0.38, low = 0.8, e = 0.035, r = 0.1, pos = [], tri = (...q) => q.forEach(v => pos.push(...v)), quad = (p, q, u, v) => tri(p, q, u, p, u, v);
    const arms = [[0, 1, up], [1, 0, side], [0, -1, low], [-1, 0, side]];
    for (const f of [1, -1]) for (const [dx, dy, l] of arms) {
      const P = (along, over, z) => [dx * along + dy * over, dy * along - dx * over, z * f], w = a + 0.02;
      const c0 = P(0, 0, r), c1 = P(l - a, 0, r), iL = P(a, -a, e), iR = P(a, a, e), oL = P(l, -w, e), oR = P(l, w, e);
      quad(iL, oL, c1, c0); quad(c0, c1, oR, iR); tri(oL, oR, c1);
      if (f === 1) { const q = (along, over) => [P(along, over, e), P(along, over, -e)]; for (const [m, n] of [[q(a, -a), q(l, -w)], [q(l, -w), q(l, w)], [q(l, w), q(a, a)]]) quad(m[0], n[0], n[1], m[1]); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const cross = solid(geo, crossGold, hang); cross.position.y = 1.08; cross.rotation.x = -0.12;
    stone = new THREE.Mesh(gemGeo, gemMat.clone()); stone.material.uniforms.wAmount.value = 0; stone.scale.setScalar(0.09); stone.rotation.x = PI / 2; stone.position.z = 0.1; cross.add(stone);
    const seat = solid(new THREE.TorusGeometry(0.088, 0.014, 10, 32), chainGold, cross); seat.position.z = 0.1;
    const bail = solid(new THREE.TorusGeometry(0.062, 0.02, 10, 28), chainGold, hang); bail.position.y = 1.5; bail.rotation.y = PI / 2; bail.scale.y = 1.35;

    /* the bracelet: a heavy chain with a name plate in front */
    const BR = 1.08, mid = 0.2, open = 0.62, n = 27;
    string(link(0.33, 0.27, 0.042, 9), n, i => { const t = open + (TAU - 2 * open) * i / (n - 1), x = V(Math.cos(t), 0, -Math.sin(t)); return [V(Math.sin(t) * BR, mid, Math.cos(t) * BR), x, twist(V(0, 1, 0), x, 0.6)]; }, bracelet);
    const plate = new THREE.BoxGeometry(1.26, 0.35, 0.06, 48, 8, 1), v = plate.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), k = Math.max(0, Math.abs(x) - 0.5) / 0.13, y = v.getY(i) * (0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - k * k))), t = x / BR, q = BR + v.getZ(i) + 0.012; v.setXYZ(i, Math.sin(t) * q, y + mid, Math.cos(t) * q); }
    plate.computeVertexNormals();
    const word = (back, ink) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 284; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.draw = () => { x.fillStyle = back; x.fillRect(0, 0, 1024, 284); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '168px Marcellus, Georgia, serif'; x.fillText('Cindy', 512, 150); t.needsUpdate = true; }; t.draw(); return t; };
    plateGold.map = word('#fff', '#4a4a4a'); plateGold.map.colorSpace = THREE.SRGBColorSpace; plateGold.bumpMap = word('#fff', '#000'); plateGold.bumpScale = 4; plateGold.roughness = 0.2;
    solid(plate, [chainGold, chainGold, chainGold, chainGold, plateGold, chainGold], bracelet);
  }

  /* ---------- one view per section ---------- */
  /* y: height looked at. w, h: how much must fit. tip: how far the band leans. lift: how high the diamond ring floats */
  const views = [
    { y: 1.21, h: 3.05, w: 2.5, pitch: 0.27, lift: 0, tip: 0, rise: 0, bg: 0x0c4a3e },
    { y: 1.72, h: 4.0, w: 2.7, pitch: 0.16, lift: 1.0, tip: 0.62, rise: 0.35, bg: 0x0d3f4b },
    { y: 2.42, h: 1.15, w: 1.12, pitch: 0.6, lift: 0, tip: 0, rise: 0, bg: 0x07302a },
    { y: 1.37, h: 3.2, w: 2.6, pitch: 0.24, lift: 0, tip: 0, rise: 0, bg: 0x0d3f4b },
    { y: 0.28, h: 1.5, w: 2.45, pitch: 0.2, lift: 5, tip: 0.1, rise: 0, bg: 0x0c4a3e },
    { y: 0.95, h: 3.1, w: 2.7, pitch: 0.92, lift: 0, tip: 0, rise: 0, bg: 0x0d3f4b },
    { y: 1.21, h: 3.05, w: 2.5, pitch: 0.3, lift: 0, tip: 0, rise: 0, bg: 0x0c4a3e }
  ].map((v, i) => Object.assign(v, { bg: new THREE.Color(v.bg), mid: 0.5, room: 0.5, veil: i === 2 ? 1 : 0 }));
  const sections = [...document.querySelectorAll('section')], panels = sections.map(s => s.firstElementChild), bar = document.getElementById('bar'), veil = document.getElementById('veil'), now = { bg: new THREE.Color() };
  const ticks = sections.map(() => bar.appendChild(document.createElement('i'))), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
  let W = 0, H2 = 0, shown = 0, tops = [], ratio = Math.min(devicePixelRatio, 2);
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; tops = sections.map(s => s.offsetTop); if (!w) return;
    /* the free space between the header and each section's words, so the rings never sit on top of text */
    const roof = document.querySelector('.head').offsetHeight, wide = w >= 820, calls = document.querySelector('.calls').offsetTop;
    views.forEach((v, i) => {
      const p = panels[i], top = i || wide ? roof : p.offsetTop + p.firstElementChild.offsetHeight, end = wide ? calls : i ? p.offsetTop : p.offsetTop + p.lastElementChild.offsetTop;
      v.mid = (top + end) / 2 / h; v.room = Math.max(0.2, (end - top - (wide ? 50 : 40)) / h);
    });
    veil.style.top = (wide ? calls - 110 : panels[2].offsetTop - 70) + 'px';
    W = w; H2 = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); wake();
  };
  /* where we are: whole numbers are sections. Each view holds for a moment, then moves on to the next. A taller section holds longer */
  const MOVE = 0.83, part = y => { let i = 0; while (i < tops.length - 2 && y >= tops[i + 1]) i++; return i; }, holds = i => tops[i + 1] - tops[i] - innerHeight * MOVE;
  const place = y => { const i = part(y); return i + ease(clamp((y - tops[i] - holds(i)) / (innerHeight * MOVE))); };
  /* the repair link stops where the polishing is done */
  const stop = n => tops[n] + (n === 1 ? holds(1) * 0.92 : 0);

  /* ---------- yellow, white or rose gold ---------- */
  const golds = { yellow: goldColor, white: 0xeeedea, rose: 0xf7bda6 }, aim = new THREE.Color(goldColor), picks = [...document.querySelectorAll('[data-gold]')];
  picks.forEach(b => b.addEventListener('click', () => { aim.set(golds[b.dataset.gold]); picks.forEach(o => o.setAttribute('aria-pressed', o === b)); wake(); }));

  let y = scrollY, vel = 0, yaw = 0, speed = 0, held = null, running = false, ready = false, last = 0, T = 0, intro = calm ? 1 : 0, slow = 16, count = 0, sway = 0;
  canvas.addEventListener('pointerdown', e => { held = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (held === null) return; const dx = (e.clientX - held) / Math.min(W, 700) * 4; held = e.clientX; yaw += dx; speed = dx * 30; wake(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => held = null);

  const inv = new THREE.Matrix4(), spinOnly = new THREE.Matrix4();
  function frame(t) {
    if (document.hidden) { running = false; return; }
    const raw = t - last, dt = Math.min(raw / 1000, 0.05); last = t; T += dt; intro = Math.min(1, intro + dt / 1.8);
    if (calm) y = scrollY; else for (let n = 0; n < 4; n++) { vel += ((scrollY - y) * 60 - vel * 15.5) * dt / 4; y += vel * dt / 4; }
    if (held === null) { speed *= Math.exp(-dt * 2.2); yaw += speed * dt; }
    const s = clamp(place(y), 0, views.length - 1), i = Math.min(Math.floor(s), views.length - 2), k = s - i, a = views[i], b = views[i + 1], wide = W >= 820;
    for (const n of ['y', 'h', 'w', 'pitch', 'lift', 'tip', 'rise', 'mid', 'room', 'veil']) now[n] = a[n] + (b[n] - a[n]) * k;
    const tone = '#' + now.bg.lerpColors(a.bg, b.bg, k).getHexString(); document.documentElement.style.background = veil.style.color = tone; veil.style.opacity = now.veil;

    /* dull on the way into the repair section, then polished from the bottom up */
    const shine = clamp((y - tops[1] - innerHeight * 0.06) / (holds(1) * 0.8));
    worn.amount.value = s > 1 || shine >= 1 ? 0 : ease(clamp((s - 0.3) / 0.6)); worn.line.value = -0.4 + shine * 4.6; worn.glint.value = Math.min(1, shine * 8, (1 - shine) * 8) * 1.6;
    metal.value.lerp(aim, calm ? 1 : 1 - Math.exp(-dt * 7)); gold.color.copy(metal.value); for (const m of [bandGold, chainGold, plateGold, crossGold]) m.color.copy(metal.value);

    /* turn with the scroll */
    const at = part(y), turn = at + (y - tops[at]) / ((tops[at + 1] - tops[at]) || 1), open = calm ? 0 : Math.pow(1 - intro, 3);
    ring.rotation.y = yaw + 0.5 + turn * 3.3 + (calm ? 0 : T * 0.16) - open * 5; ring.position.y = now.lift + open * 0.8;
    band.rotation.y = yaw * 0.6 - turn * PI + open * 2.4 + (calm ? 0 : Math.sin(T * 0.45) * 0.1);
    tip.rotation.x = now.tip; tip.rotation.z = now.tip * 0.45; tip.position.y = H / 2 + now.rise;
    soft.material.uniforms.k.value = 0.55 * (1 - clamp(now.tip * 1.1)); floor.material.opacity = 0.3 * (1 - clamp(now.tip)) * (1 - clamp(now.lift - 1));

    /* the rings slide out to the left while the cross and bracelet slide in from the right */
    const swap = clamp(1 - Math.abs(s - 3)), face = (turn - 3.14) * 2.6;
    pieces.visible = swap > 0; all.visible = swap < 1;

    /* frame the rings in the space the words leave free */
    const seeH = now.room, seeW = wide ? 0.36 : 0.88, tan = Math.tan(12 * PI / 180) * 2, far = Math.max(now.h / seeH / tan, now.w / seeW / tan / (W / H2));
    camera.aspect = W / H2; camera.near = Math.max(0.5, far - 6); camera.far = far + 9;
    camera.position.set(0, now.y + Math.sin(now.pitch) * far, Math.cos(now.pitch) * far); camera.lookAt(0, now.y, 0);
    camera.setViewOffset(W, H2, 0, (0.5 - now.mid) * H2, W, H2);
    const off = far * tan / 2 * (W / H2) + 1.7, slid = pieces.position.x; all.position.x = -swap * off; pieces.position.x = (1 - swap) * off; soft.position.x = swap < 0.5 ? all.position.x : pieces.position.x;
    const still = Math.abs(1 - 2 * swap); soft.material.uniforms.k.value *= still; floor.material.opacity *= still;
    if (!calm && dt > 0) { sway += (clamp((pieces.position.x - slid) / dt * 0.05, -0.4, 0.4) * (swap > 0 ? 1 : 0) - sway) * (1 - Math.exp(-dt * 5)); }
    necklace.rotation.set(0, yaw + face + (calm ? 0 : Math.sin(T * 0.8) * 0.16), -sway); bracelet.rotation.y = yaw * 0.6 + face * 0.55;
    scene.updateMatrixWorld(); camera.updateMatrixWorld(); for (const d of [gem, stone]) { const u = d.material.uniforms; inv.copy(d.matrixWorld).invert(); u.eye.value.copy(camera.position).applyMatrix4(inv); u.turn.value.setFromMatrix4(spinOnly.extractRotation(d.matrixWorld)); }

    panels.forEach((p, n) => { const o = clamp(1.5 - Math.abs(s - n) * 4.2); p.style.opacity = o; p.style.transform = calm ? '' : 'translateY(' + clamp(n - s, -1, 1) * 46 + 'px)'; p.classList.toggle('on', o > 0.5); });
    ticks.forEach((e, n) => e.style.setProperty('--f', n === 0 ? 1 : clamp(s - n + 1)));
    renderer.render(scene, camera); if (!shown++) canvas.classList.add('on');

    /* a slower phone gets a slightly softer picture instead of a stutter */
    if (raw < 200) { slow += (raw - slow) * 0.06; if (++count > 50 && slow > 23 && ratio > 1.1) { ratio = Math.max(1.1, ratio * 0.82); count = 0; slow = 16; size(); } }
    if (calm && Math.abs(speed) < 0.01 && held === null) { running = false; return; } requestAnimationFrame(frame);
  }
  function wake() { if (ready && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true }); new ResizeObserver(size).observe(canvas); addEventListener('load', size);
  /* tabbing to a link brings its section into view */
  panels.forEach((p, n) => p.addEventListener('focusin', () => { if (!p.classList.contains('on')) scrollTo(0, stop(n)); }));
  document.querySelectorAll('a[href^="#"]').forEach(l => l.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: stop(sections.indexOf(document.querySelector(l.hash))), behavior: calm ? 'auto' : 'smooth' }); }));

  size(); engrave(); document.fonts && document.fonts.load('40px Marcellus').then(() => { engrave(); plateGold.map.draw(); plateGold.bumpMap.draw(); size(); });
  /* get the graphics card ready in the background, so the page never freezes */
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { ready = true; wake(); });
}
