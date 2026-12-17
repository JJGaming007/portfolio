/* The world: one WebGL scene the whole page flies through.
   Scrolling moves the camera from stop to stop; the page's panels and the scene drive each other. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const rand = (a, b) => a + Math.random() * (b - a);

const canvas = $('#world');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
} catch (e) { root.classList.add('no-webgl'); throw e; }
let DPR = Math.min(devicePixelRatio, coarse ? 1.5 : 1.75);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const BG = new THREE.Color('#07070a');
scene.background = BG.clone();
scene.fog = new THREE.FogExp2(BG.clone(), 0.028);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 300);

/* ---------- loading ---------- */
const manager = new THREE.LoadingManager();
const loadBar = $('#loadBar');
manager.onProgress = (u, a, b) => { if (loadBar) loadBar.style.width = (a / b * 100) + '%'; };
let ready = false;
const finish = () => { if (ready) return; ready = true; root.classList.add('webgl-ready'); setTimeout(() => $('#loader')?.remove(), 900); };
manager.onLoad = finish;
setTimeout(finish, 5000);
const texLoader = new THREE.TextureLoader(manager);
const tex = src => { const t = texLoader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight('#c9c4ff', '#1a0f0a', 0.9));
const key = new THREE.DirectionalLight('#fff1e0', 2.2);
key.position.set(6, 10, 8);
scene.add(key, key.target);
const accentLight = new THREE.PointLight('#ff6a3d', 30, 30, 1.6);
scene.add(accentLight);

/* ---------- stations: one per page section ---------- */
const SPACING = 26;
const DEF = {
  hero:    { side: 'c', w: 12.5, col: '#ff6a3d', up: 1.2 },
  about:   { side: 'l', w: 6.5,  col: '#ffb13d' },
  indus:   { side: 'l', w: 8,    col: '#ff8a2f' },
  dragons: { side: 'r', w: 8,    col: '#b07aff' },
  stumble: { side: 'l', w: 6.8,  col: '#36c5ff' },
  sundial: { side: 'r', w: 6.2,  col: '#ffcf4a' },
  sg:      { side: 'l', w: 6.4,  col: '#ff6a3d' },
  gs:      { side: 'r', w: 7.2,  col: '#4fe3a0' },
  college: { side: 'l', w: 5,    col: '#8aa0ff' },
  skills:  { side: 'l', w: 9,    col: '#ffd166', high: 1 },
  andora:  { side: 'l', w: 8.6,   col: '#48e0c8' },
  l10n:    { side: 'c', w: 8,    col: '#7aa8ff' },
  contact: { side: 'c', w: 11,   col: '#ff5e8a', up: 1.4 },
};
const sections = $$('.st[data-st]');
const S = sections.map((el, i) => {
  const name = el.dataset.st, d = DEF[name] || { side: 'c', w: 6, col: '#ff6a3d' };
  const x = i === 0 ? 0 : Math.sin(i * 1.7) * 7;
  const g = new THREE.Group();
  g.position.set(x, 0, -i * SPACING);
  scene.add(g);
  return { i, name, el, ...d, color: new THREE.Color(d.col), pos: g.position.clone(), g };
});
const ST = Object.fromEntries(S.map(s => [s.name, s]));
const FLOOR = -2.6;

/* ---------- shared materials and helpers ---------- */
const matDark = new THREE.MeshStandardMaterial({ color: '#15141a', roughness: 0.45, metalness: 0.6 });
const matBone = new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.35, metalness: 0.15 });
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const glow = (color, size, opacity = .5) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
};
const textTex = (text, { w = 512, h = 128, font = 700, size = 64, color = '#f3eee6', bg = null } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `${font} ${size}px Inter, system-ui, sans-serif`;
  x.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};

/* things the pointer can hit */
const hittables = [];
const hit = (obj, data) => { obj.userData.hit = data; hittables.push(obj); return obj; };

/* ---------- floor: grid that glows in the current colour ---------- */
const floorMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uCol: { value: new THREE.Color('#ff6a3d') }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uCol; uniform vec3 uCam; uniform float uT; varying vec3 vW;
    float line(vec2 p, float s){ vec2 g = abs(fract(p/s - .5) - .5) / fwidth(p/s); return 1. - min(min(g.x,g.y),1.); }
    void main(){
      float d = length(vW.xz - uCam.xz);
      float fade = exp(-d*.055);
      float l = line(vW.xz, 1.) * .35 + line(vW.xz, 4.) * .55;
      float pulse = .5 + .5*sin(d*.6 - uT*1.6);
      vec3 c = uCol * (l * (.55 + .45*pulse));
      float spot = exp(-d*d*.004);
      gl_FragColor = vec4(c + uCol*spot*.05, (l*.9 + spot*.12) * fade);
    }`,
  extensions: { derivatives: true },
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 600), floorMat);
floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, -S.length * SPACING / 2);
scene.add(floor);
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR);

/* ---------- dust ---------- */
const dust = (() => {
  const n = coarse ? 900 : 1800, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = rand(-30, 30); p[i * 3 + 1] = rand(FLOOR, 14); p[i * 3 + 2] = rand(15, -S.length * SPACING - 20); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ size: .07, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd9c2', opacity: .7 });
  const pts = new THREE.Points(g, m); scene.add(pts); return pts;
})();

/* ---------- voxels: text or pixel art made of cubes that scatter, spring back and flee the cursor ---------- */
function bitmapFromText(lines, size, weight = 900) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const font = `${weight} ${size}px Anybody, Inter, sans-serif`;
  x.font = font;
  const lh = Math.round(size * 0.92);
  const w = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width))) + 4, h = lh * lines.length + 4;
  c.width = w; c.height = h; x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'top'; x.textAlign = 'center';
  lines.forEach((l, i) => x.fillText(l, w / 2, 2 + i * lh - size * 0.06));
  const d = x.getImageData(0, 0, w, h).data, rows = [];
  for (let y = 0; y < h; y++) { let r = ''; for (let xx = 0; xx < w; xx++) r += d[(y * w + xx) * 4 + 3] > 120 ? '#' : '.'; rows.push(r); }
  return rows;
}
class Voxels {
  constructor(rows, { cell = .12, depth = 2, colors = ['#ff6a3d', '#ff3d7f'], scatter = 9, palette = null } = {}) {
    const pts = [], h = rows.length, w = rows[0].length;
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && ch !== ' ') pts.push([(x - w / 2) * cell, (h / 2 - y) * cell, ch]); }));
    this.n = pts.length; this.cell = cell;
    const geo = new RoundedBoxGeometry(cell * .9, cell * .9, cell * depth * .9, 1, cell * .18);
    const mat = new THREE.MeshStandardMaterial({ roughness: .32, metalness: .25 });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.home = new Float32Array(this.n * 3); this.p = new Float32Array(this.n * 3); this.v = new Float32Array(this.n * 3); this.sc = new Float32Array(this.n * 3);
    const c = new THREE.Color(), a = new THREE.Color(colors[0]), b = new THREE.Color(colors[1]);
    pts.forEach(([x, y, ch], i) => {
      this.home.set([x, y, 0], i * 3);
      const dir = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-.2, 1)).normalize().multiplyScalar(rand(scatter * .4, scatter));
      this.sc.set([x + dir.x, y + dir.y, dir.z], i * 3);
      this.p.set([x + dir.x, y + dir.y + 4, dir.z], i * 3);
      if (palette && palette[ch]) c.set(palette[ch]);
      else c.copy(a).lerp(b, clamp((y / (h * cell) + .5) * .8 + x / (w * cell) * .4, 0, 1));
      c.offsetHSL(0, 0, rand(-.04, .04));
      this.mesh.setColorAt(i, c);
    });
    this.width = w * cell; this.height = h * cell;
    this.o = new THREE.Object3D(); this.local = new THREE.Vector3(); this.energy = 0;
    this.update(1 / 60, null, 0, 0);
  }
  /* m: cursor point in this mesh's local space, or null. a: 0 scattered, 1 assembled */
  update(dt, m, a, t, kick = 0) {
    const { home, p, v, sc, o, n } = this, k = 60, dmp = Math.exp(-7 * dt), R = 1.25, cell = this.cell;
    dt = Math.min(dt, 1 / 30);
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      const tx = lerp(sc[j], home[j], a), ty = lerp(sc[j + 1], home[j + 1], a), tz = lerp(sc[j + 2], home[j + 2], a) + (kick ? Math.sin(t * 9 + home[j] * 3) * kick : 0);
      let ax = (tx - p[j]) * k, ay = (ty - p[j + 1]) * k, az = (tz - p[j + 2]) * k;
      if (m) {
        const dx = p[j] - m.x, dy = p[j + 1] - m.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { const d = Math.sqrt(d2) + 1e-4, f = (1 - d / R) * 260; ax += dx / d * f; ay += dy / d * f; az += f * .9; }
      }
      v[j] = (v[j] + ax * dt) * dmp; v[j + 1] = (v[j + 1] + ay * dt) * dmp; v[j + 2] = (v[j + 2] + az * dt) * dmp;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      const off = Math.abs(p[j] - home[j]) + Math.abs(p[j + 1] - home[j + 1]) + Math.abs(p[j + 2] - home[j + 2]);
      o.position.set(p[j], p[j + 1], p[j + 2]);
      o.rotation.set(off * 1.3 + v[j + 1] * .05, off * 1.1 - v[j] * .05, 0);
      o.scale.setScalar(clamp(.35 + a * .65, .2, 1) * (1 + Math.min(off, 1.2) * .25));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    void cell;
  }
}

/* ---------- screens: framed key art that opens the trailer ---------- */
const screens = [];
function makeScreen(src, { w = 4.8, ratio = 16 / 9, color = '#ff6a3d', open = null } = {}) {
  const h = w / ratio, g = new THREE.Group();
  const frame = new THREE.Mesh(new RoundedBoxGeometry(w + .24, h + .24, .18, 3, .08), matDark);
  const edge = new THREE.Mesh(new RoundedBoxGeometry(w + .34, h + .34, .08, 3, .1), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  edge.position.z = -.08;
  const picMat = new THREE.MeshBasicMaterial({ map: tex(src), toneMapped: false });
  picMat.color.setScalar(.92);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), picMat);
  pic.position.z = .1;
  const halo = glow(color, w * 1.9, .28); halo.position.z = -.5;
  g.add(halo, edge, frame, pic);
  const s = { g, pic, edge, halo, picMat, hover: 0, focus: 0, seed: Math.random() * 10, open, w, h };
  hit(pic, { type: 'screen', s });
  screens.push(s);
  return s;
}

/* ---------- the guide robot (an original design) ---------- */
function makeBot(color = '#ff6a3d') {
  const g = new THREE.Group(), accent = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2, toneMapped: false });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.34, .42, 6, 16), matBone);
  body.position.y = .55;
  const belly = new THREE.Mesh(new THREE.TorusGeometry(.35, .035, 8, 32), accent); belly.rotation.x = Math.PI / 2; belly.position.y = .48;
  const head = new THREE.Group(); head.position.y = 1.32;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.42, 32, 24), matBone);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(.36, 32, 24, -Math.PI / 2 - .9, 1.8, Math.PI / 2 - .55, 1.1), new THREE.MeshStandardMaterial({ color: '#08080c', roughness: .15, metalness: .8 }));
  visor.scale.set(1.06, 1, 1.12);
  const eyeGeo = new THREE.CapsuleGeometry(.045, .07, 4, 8);
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(eyeGeo, accent); e.position.set(s * .12, .02, .37); return e; });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .32), matBone); ant.position.y = .5;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), accent); bulb.position.y = .68;
  head.add(skull, visor, ...eyes, ant, bulb);
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .42, .75, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .3, 4, 8), matBone); m.position.y = -.2; a.add(m); return a; });
  const pack = new THREE.Group(); pack.position.set(0, .62, -.34);
  const flames = [-1, 1].map(s => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .42, 12), matDark); tank.position.x = s * .14;
    const f = new THREE.Mesh(new THREE.ConeGeometry(.08, .5, 12), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, toneMapped: false }));
    f.rotation.x = Math.PI; f.position.set(s * .14, -.45, 0);
    pack.add(tank, f); return f;
  });
  const shine = glow(color, 1.6, .35); shine.position.y = .8;
  g.add(shine, body, belly, head, ...arms, pack);
  return { g, head, eyes, arms, flames, bulb, thrust: 0, wave: 0, flip: 0 };
}

/* ---------- original bugs to catch ---------- */
const BUG_NAMES = ['Collision clipping', 'Texture flicker', 'Soft lock in menu', 'Wrong reward count', 'Audio desync', 'Crash on resume', 'Event timer off by one', 'Overlapping UI text', 'Frame drop in lobby', 'Offer shown twice'];
const bugs = [];
let caught = 0;
const hudN = $('#hudN');
function makeBug(st, i) {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: .25, metalness: .5 });
  const mark = new THREE.MeshStandardMaterial({ color: st.col, emissive: st.col, emissiveIntensity: 1.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 14), shell); body.scale.set(1, .6, 1.35); body.position.y = .16;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(.03, .02, .5), mark); stripe.position.set(0, .29, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 14, 10), shell); head.position.set(0, .14, .3);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff3b3b', toneMapped: false });
  [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), eyeM); e.position.set(s * .06, .18, .39); g.add(e); });
  const legGeo = new THREE.CylinderGeometry(.012, .012, .26); const legs = [];
  for (let k = 0; k < 6; k++) { const s = k < 3 ? -1 : 1, z = ((k % 3) - 1) * .16; const l = new THREE.Group(); l.position.set(s * .16, .12, z); const m = new THREE.Mesh(legGeo, shell); m.rotation.z = s * 1.1; m.position.x = s * .1; l.add(m); g.add(l); legs.push(l); }
  [-1, 1].forEach(s => { const a = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .22), shell); a.position.set(s * .05, .26, .4); a.rotation.set(.7, 0, -s * .4); g.add(a); });
  g.add(body, stripe, head);
  const hb = new THREE.Mesh(new THREE.SphereGeometry(.55, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hb.position.y = .2; g.add(hb);
  /* each bug lives on the floor in front of its stop, on the side away from the text */
  const side = st.side === 'l' ? 1 : st.side === 'r' ? -1 : (i % 2 ? 1 : -1);
  const home = new THREE.Vector2(st.pos.x + side * rand(2, 4.2), st.pos.z + rand(1.5, 3.6));
  g.position.set(home.x, FLOOR, home.y);
  g.scale.setScalar(1.15);
  scene.add(g);
  const b = { g, legs, home, ang: rand(0, 6.28), sp: rand(.6, 1), dead: 0, id: 101 + i, name: BUG_NAMES[i], st, turn: 0, scare: 0 };
  hit(hb, { type: 'bug', b });
  bugs.push(b);
}

/* particles for catches */
const burst = (() => {
  const n = 240, p = new Float32Array(n * 3), v = new Float32Array(n * 3), life = new Float32Array(n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ size: .14, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffcf8a' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  let k = 0;
  for (let i = 0; i < n; i++) p[i * 3 + 1] = -999;
  return {
    fire(at, count = 60) { for (let c = 0; c < count; c++) { const i = k++ % n; p.set([at.x, at.y + .2, at.z], i * 3); v.set([rand(-4, 4), rand(2, 7), rand(-4, 4)], i * 3); life[i] = rand(.6, 1.2); } },
    update(dt) { for (let i = 0; i < n; i++) { if (life[i] <= 0) { p[i * 3 + 1] = -999; continue; } life[i] -= dt; v[i * 3 + 1] -= 12 * dt; p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] = Math.max(FLOOR, p[i * 3 + 1] + v[i * 3 + 1] * dt); p[i * 3 + 2] += v[i * 3 + 2] * dt; } g.attributes.position.needsUpdate = true; },
  };
})();

/* ================= BUILD EACH STOP ================= */
const parts = {};

/* hero: the name in blocks */
async function buildName() {
  try { await Promise.race([document.fonts.load('900 40px Anybody'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const wide = innerWidth / innerHeight > 1.15;
  const rows = bitmapFromText(wide ? ['JIBIN JOSE'] : ['JIBIN', 'JOSE'], wide ? 30 : 34);
  const v = new Voxels(rows, { cell: wide ? .12 : .13, colors: ['#ffb13d', '#ff3d6e'], scatter: 12 });
  v.mesh.position.set(0, wide ? 1.6 : 1.9, 0);
  ST.hero.g.add(v.mesh);
  ST.hero.w = Math.max(ST.hero.w, v.width * 1.08);
  hit(v.mesh, { type: 'voxel', v });
  parts.name = v;
  layout();
}

/* about: a gamepad that comes apart */
const PAD = [
  '....BBBBB......BBBBB....',
  '..BBBBBBBBBBBBBBBBBBBB..',
  '.BBBBBBBBBBBBBBBBBBBBBB.',
  'BBBBWWBBBBBBBBBBBBBRRBBB',
  'BBBWWWWBBBBBBBBBBBRRBBGB',
  'BBBBWWBBBBAABBAABBBBBGGB',
  'BBBBBBBBBBBBBBBBBBYYBBBB',
  'BBBBBBBBBBBBBBBBBYYBBBBB',
  'BBBBBBBBBBBBBBBBBBBBBBBB',
  'BBBBBBB..........BBBBBBB',
  '.BBBBB............BBBBB.',
  '..BBB..............BBB..',
];
function buildAbout() {
  const v = new Voxels(PAD, { cell: .26, depth: 1.6, scatter: 7, palette: { B: '#2b2833', W: '#ece6da', R: '#ff5e5e', G: '#4fe3a0', Y: '#ffd166', A: '#ffb13d' } });
  v.mesh.rotation.x = -.25;
  ST.about.g.add(v.mesh);
  hit(v.mesh, { type: 'voxel', v });
  parts.pad = v;
  const g = glow('#ffb13d', 9, .2); g.position.z = -1; ST.about.g.add(g);
}

/* games: floating screens with the official key art */
function buildGames() {
  const tr = (sel) => () => $(sel)?.click();
  const a = makeScreen('assets/games/OZAJ_zAEZZw-1280.webp', { w: 5.6, color: '#ff8a2f', open: tr('[data-st="indus"] [data-yt="OZAJ_zAEZZw"]') });
  const b = makeScreen('assets/games/SEpQK_WnWtU-1280.webp', { w: 3.4, color: '#ffcf4a', open: tr('[data-st="indus"] [data-yt="SEpQK_WnWtU"]') });
  a.g.position.set(-.6, .5, 0); b.g.position.set(2.6, -1, 1.4); b.g.rotation.y = -.35;
  a.yt = 'OZAJ_zAEZZw'; b.yt = 'SEpQK_WnWtU';
  ST.indus.g.add(a.g, b.g);
  const c = makeScreen('assets/games/wL1-ypWBDBI-1280.webp', { w: 5.4, color: '#b07aff', open: tr('[data-st="dragons"] [data-yt]') });
  const d = makeScreen('assets/games/PCM3T_C_7pQ-1280.webp', { w: 3.2, color: '#ff7ac8', open: tr('[data-st="dragons"] [data-yt]') });
  c.g.position.set(.5, .5, 0); d.g.position.set(-2.6, -1.1, 1.3); d.g.rotation.y = .35;
  c.yt = d.yt = 'wL1-ypWBDBI';
  ST.dragons.g.add(c.g, d.g);
  const e = makeScreen('assets/games/tlzbEjdZMmE-1280.webp', { w: 5.8, color: '#36c5ff', open: tr('[data-st="stumble"] [data-yt]') });
  e.g.position.set(0, .3, 0); e.yt = 'tlzbEjdZMmE';
  ST.stumble.g.add(e.g);
  /* stumble: a field of bouncy party balls nobody owns */
  const balls = [];
  const cols = ['#36c5ff', '#ffd166', '#ff5e8a', '#4fe3a0', '#b07aff'];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rand(.25, .45), 24, 16), new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: .3, metalness: .1 }));
    m.position.set(rand(-3.5, 3.5), FLOOR + 3, rand(1.5, 3.5));
    ST.stumble.g.add(m); balls.push({ m, vy: 0, vx: rand(-1, 1), vz: 0, r: m.geometry.parameters.radius });
    hit(m, { type: 'ball', o: balls[balls.length - 1] });
  }
  parts.balls = balls;

  /* sundial: three phones */
  const phones = ['home', 'league', 'map'].map((n, i) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.42, 2.95, .14, 4, .16), matDark);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.83), new THREE.MeshBasicMaterial({ map: tex(`assets/sundial/${n}.webp`), toneMapped: false }));
    scr.position.z = .075;
    const h = glow('#ffcf4a', 3.4, .22); h.position.z = -.3;
    g.add(h, body, scr);
    g.position.set((i - 1) * 1.75, .1 + (i === 1 ? .35 : 0), i === 1 ? .4 : 0);
    g.rotation.y = (1 - i) * .28;
    ST.sundial.g.add(g);
    const o = { g, hover: 0, seed: i * 2.1, base: g.position.clone(), rot: g.rotation.y };
    hit(scr, { type: 'phone', o });
    return o;
  });
  parts.phones = phones;
}

/* journey: pads, the guide robot and the team */
function pad(st, color, r = 2.2) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, .35, 6), matDark);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, .04, 8, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = .18;
  g.add(base, ring); g.position.y = FLOOR + .18; st.g.add(g);
  return g;
}
const bot = makeBot('#ff6a3d');
scene.add(bot.g);
const team = [];
function buildJourney() {
  pad(ST.sg, '#ff6a3d', 2.6);
  const sgShot = makeScreen('assets/games/N16iyirJxvk-640.webp', { w: 3.6, color: '#ff6a3d', open: () => $('[data-st="sg"] .cert-thumb')?.click() });
  sgShot.g.position.set(.6, .6, -.8); sgShot.g.rotation.y = -.2; ST.sg.g.add(sgShot.g);
  pad(ST.gs, '#4fe3a0', 3.2);
  const cert = makeScreen('assets/certificates/globalstep-senior-tester-640.webp', { w: 3.2, ratio: 640 / 359, color: '#4fe3a0', open: () => $('[data-st="gs"] .cert-thumb')?.click() });
  cert.g.position.set(0, 1.5, -1.6); ST.gs.g.add(cert.g);
  const cols = ['#4fe3a0', '#36c5ff', '#ffd166', '#b07aff', '#ff5e8a', '#ff8a2f', '#7aa8ff'];
  for (let i = 0; i < 7; i++) {
    const b = makeBot(cols[i]); const a = (i / 6 - .5) * 2.4;
    b.spot = new THREE.Vector3(Math.sin(a) * 2.5, FLOOR + .36, Math.cos(a) * 1.3 + .4);
    b.g.position.copy(b.spot); b.g.scale.setScalar(.001); b.seed = i;
    ST.gs.g.add(b.g); team.push(b);
  }
  pad(ST.college, '#8aa0ff', 2);
  const cap = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, 1.5), matDark); top.rotation.y = Math.PI / 4;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, .45, 24), matDark); crown.position.y = -.25;
  const button = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#8aa0ff', toneMapped: false })); button.position.y = .06;
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .6), new THREE.MeshBasicMaterial({ color: '#8aa0ff', toneMapped: false })); tassel.position.set(.6, -.25, 0);
  cap.add(top, crown, button, tassel); cap.position.set(0, .6, 0); ST.college.g.add(cap, (() => { const h = glow('#8aa0ff', 5, .25); h.position.y = .4; return h; })());
  parts.cap = cap;
  hit(top, { type: 'spin', o: cap });
}

/* skills: tiles you can shove */
const TOOLS = ['JIRA', 'TestRail', 'Logcat', 'Firebase', 'Charles Proxy', 'GameBench', 'Unity', 'Postman', 'ADB', 'Android Studio', 'GitHub', '3uTools', 'EOS', 'Nightswatch', 'LiveOps', 'Regression'];
const tiles = [];
function buildSkills() {
  const accent = ['#ffd166', '#ff8a2f', '#4fe3a0', '#36c5ff', '#b07aff', '#ff5e8a'];
  TOOLS.forEach((t, i) => {
    const w = clamp(.55 + t.length * .17, 1.1, 2.6), d = .95;
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, .36, d, 3, .1), new THREE.MeshStandardMaterial({ color: '#1d1b23', roughness: .4, metalness: .5 }));
    const lip = new THREE.Mesh(new RoundedBoxGeometry(w + .04, .06, d + .04, 2, .03), new THREE.MeshBasicMaterial({ color: accent[i % 6], toneMapped: false })); lip.position.y = -.17;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(w * .94, d * .7), new THREE.MeshBasicMaterial({ map: textTex(t, { w: 512, h: Math.round(512 * d * .7 / (w * .94)), size: Math.min(150, Math.round(512 / (t.length * .62 + 1))), font: 800 }), transparent: true, toneMapped: false }));
    lab.rotation.x = -Math.PI / 2; lab.position.y = .185;
    g.add(body, lip, lab);
    const col = i % 4, row = Math.floor(i / 4);
    const x = (col - 1.5) * 2.5 + rand(-.3, .3), z = (row - 1.5) * 1.6 + rand(-.2, .2);
    g.position.set(x, 9 + i * .6, z); g.rotation.y = rand(-.3, .3);
    ST.skills.g.add(g);
    const o = { g, x, z, y: 9 + i * .6, vx: 0, vz: 0, vy: 0, r: Math.max(w, d) * .5, ry: g.rotation.y, vr: 0, dropped: false };
    hit(body, { type: 'tile', o });
    tiles.push(o);
  });
}

/* andora: a monitor showing the app */
let monitor;
function buildAndora() {
  const g = new THREE.Group(), w = 6.2, h = w * 1002 / 1600;
  const shell = new THREE.Mesh(new RoundedBoxGeometry(w + .35, h + .35, .3, 3, .12), matDark);
  const mat = new THREE.MeshBasicMaterial({ map: tex('assets/andora/device-info.webp'), toneMapped: false });
  mat.color.setScalar(.95);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); scr.position.z = .16;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.6, .25), matDark); neck.position.set(0, -h / 2 - .7, -.2);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(2.6, .12, 1.4, 2, .05), matDark); foot.position.set(0, FLOOR + .06, -.1);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w + .4, .04, .04), new THREE.MeshBasicMaterial({ color: '#48e0c8', toneMapped: false })); strip.position.set(0, -h / 2 - .2, .15);
  const h2 = glow('#48e0c8', 13, .2); h2.position.z = -1;
  const icon = new THREE.Mesh(new RoundedBoxGeometry(1, 1, .2, 3, .2), new THREE.MeshStandardMaterial({ map: tex('assets/andora/app-icon.webp'), roughness: .3 }));
  icon.position.set(w / 2 + .5, h / 2 + .3, .6);
  g.add(h2, shell, scr, neck, strip, icon); g.position.y = .5;
  ST.andora.g.add(g); foot.position.y -= .5; g.add(foot);
  monitor = { g, mat, scr, swap: 0, cache: {}, icon };
  monitor.cache['device-info'] = mat.map;
  hit(scr, { type: 'monitor' });
  hit(icon, { type: 'spin', o: icon });
}

/* localization: a globe with letters from many scripts in orbit */
let globe;
function buildL10n() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(2, 48, 32), new THREE.MeshStandardMaterial({ color: '#0c1020', roughness: .6, metalness: .3 }));
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.08, 3), new THREE.MeshBasicMaterial({ color: '#7aa8ff', wireframe: true, transparent: true, opacity: .35, toneMapped: false }));
  g.add(glow('#7aa8ff', 10, .3), core, wire);
  const glyphs = 'A Ä ß É Ñ Ж Ω あ 한 中 अ ع ç ø Ł ğ ไ ế'.split(' ');
  const sprites = glyphs.map((ch, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(ch, { w: 128, h: 128, size: 92, font: 700, color: '#f3eee6' }), transparent: true, depthWrite: false }));
    s.scale.setScalar(.55);
    const o = { s, r: rand(2.6, 3.6), a: rand(0, 6.28), tilt: rand(-1, 1), sp: rand(.2, .5) * (i % 2 ? 1 : -1) };
    g.add(s); return o;
  });
  g.position.set(0, .8, -2);
  ST.l10n.g.add(g);
  globe = { g, wire, sprites, spin: 0 };
  hit(core, { type: 'globe' });
}

/* contact: HELLO */
async function buildContact() {
  try { await Promise.race([document.fonts.load('900 40px Anybody'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const v = new Voxels(bitmapFromText(['HELLO'], 30), { cell: .14, colors: ['#ff5e8a', '#ffb13d'], scatter: 10 });
  v.mesh.position.set(0, 1.8, 0);
  ST.contact.g.add(v.mesh);
  hit(v.mesh, { type: 'voxel', v });
  parts.hello = v;
  ST.contact.w = Math.max(ST.contact.w, v.width * 1.15);
  layout();
}

buildAbout(); buildGames(); buildJourney(); buildSkills(); buildAndora(); buildL10n();
buildName(); buildContact();
['hero', 'about', 'indus', 'dragons', 'stumble', 'sundial', 'sg', 'skills', 'andora', 'contact'].forEach((n, i) => ST[n] && makeBug(ST[n], i));

/* robot spots, relative to each stop */
const BOT_SPOT = {
  hero: [4.8, -1.4, 2.4], about: [-3.4, -1.6, 1.6], indus: [-3.8, -1.2, 1.2], dragons: [3.6, -1.2, 1.2], stumble: [3.6, -1.6, 1.5],
  sundial: [-2.7, -1, 1], sg: [-1.6, FLOOR + .36, .6], gs: [0, FLOOR + .36, -.2], college: [1.1, FLOOR + .36, .8], skills: [-4.6, -1.6, 0],
  andora: [-4.2, -1.2, 1.2], l10n: [3.4, -1.4, 0], contact: [4.5, -1.6, 1.5],
};

/* ================= CAMERA PATH ================= */
const view = { aspect: 1, wide: true };
const poses = [];
function layout() {
  view.aspect = innerWidth / innerHeight;
  view.wide = view.aspect > 1.05;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  poses.length = 0;
  for (const s of S) {
    const sideK = !view.wide || s.side === 'c' ? 0 : s.side === 'l' ? 1 : -1;
    let dist;
    if (sideK) dist = s.w / (tanH * view.aspect * 1.05);
    else dist = (s.w / 2) / (tanH * Math.min(view.aspect, 1.9)) * 1.12;
    dist = clamp(dist, 7, 34);
    const halfW = dist * tanH * view.aspect, halfH = dist * tanH;
    const look = s.pos.clone();
    look.x -= sideK * halfW * .5;                        // object sits in the half away from the text
    if (!view.wide) look.y -= halfH * .38;                // phones: object in the upper part
    if (s.up) look.y -= s.up * (view.wide ? .55 : .2);
    const cam = look.clone(); cam.z += dist; cam.y += 1.1;
    if (s.high) { cam.y += dist * .55; cam.z -= dist * .25; look.y -= 1.2; }
    poses.push({ cam, look });
  }
}
layout();

/* scroll → position along the path */
let anchors = [];
function measure() {
  const y = scrollY;
  anchors = sections.map(el => { const r = el.getBoundingClientRect(); return r.top + y + Math.min(r.height, innerHeight * 1.2) / 2 - innerHeight / 2; });
}
measure();
function progress() {
  const y = scrollY;
  if (y <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) if (y < anchors[i + 1]) return i + (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]);
  return anchors.length - 1;
}
const curCam = new THREE.Vector3(), curLook = new THREE.Vector3();
let fNow = progress(), fPrev = fNow, fVel = 0;
function poseAt(f, outCam, outLook) {
  const i = clamp(Math.floor(f), 0, poses.length - 1), j = Math.min(i + 1, poses.length - 1), t = smooth(clamp(f - i, 0, 1));
  outCam.lerpVectors(poses[i].cam, poses[j].cam, t);
  outLook.lerpVectors(poses[i].look, poses[j].look, t);
  const arc = Math.sin(Math.PI * t) * (i === j ? 0 : 1);
  outCam.y += arc * 2.2; outCam.z += arc * 4;
  return t;
}
poseAt(fNow, curCam, curLook);
camera.position.copy(curCam); camera.lookAt(curLook);

/* ================= POINTER ================= */
const ndc = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
let pointerIn = false, hovered = null;
addEventListener('pointermove', e => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); pointerIn = e.target === canvas; }, { passive: true });
document.addEventListener('pointerleave', () => { pointerIn = false; });
const mouseWorld = new THREE.Vector3();
const tmpV = new THREE.Vector3(), tmpPlane = new THREE.Plane();
function pointAtDepth(obj, out) {
  obj.getWorldPosition(tmpV);
  tmpPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), tmpV);
  return ray.ray.intersectPlane(tmpPlane, out);
}

const toast = (h, ms) => window.toast ? window.toast(h, ms) : null;
const QUIPS = ['Beep. Ten bugs are hiding in this world. Click them.', 'I test what I fly through. Scroll on.', 'Repro steps: scroll, click, smile.', 'Regression pass: still adorable.', 'Build validated. Proceed to the next stop.'];
let quip = 0;
function click(e) {
  if (e.target !== canvas || !hovered) return;
  const d = hovered.object.userData.hit;
  if (d.type === 'bug') catchBug(d.b);
  else if (d.type === 'screen' && d.s.open) d.s.open();
  else if (d.type === 'bot') { bot.flip = 1; toast(QUIPS[quip++ % QUIPS.length]); }
  else if (d.type === 'monitor') { const tabs = $$('[data-shot]'); const k = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'); tabs[(k + 1) % tabs.length]?.click(); }
  else if (d.type === 'voxel') { d.v.burst = 1; }
  else if (d.type === 'ball') { d.o.vy = 9; d.o.vx = rand(-3, 3); d.o.vz = rand(-1, 2); }
  else if (d.type === 'tile') { d.o.vy = 6; d.o.vr = rand(-8, 8); }
  else if (d.type === 'spin') { d.o.userData.spin = 12; }
  else if (d.type === 'phone') { d.o.pop = 1; }
  else if (d.type === 'globe') { globe.spin = 6; }
}
canvas.addEventListener('click', click);
hit(bot.g.children[1], { type: 'bot' });
hit(bot.head.children[0], { type: 'bot' });

function catchBug(b) {
  if (b.dead) return;
  b.dead = .001; caught++;
  burst.fire(b.g.position, 70);
  if (hudN) hudN.textContent = `${caught}/${bugs.length}`;
  $('#hud')?.classList.add('bump'); setTimeout(() => $('#hud')?.classList.remove('bump'), 500);
  bot.flip = 1;
  if (caught === bugs.length) toast(`<b>All ${bugs.length} bugs closed.</b> Regression pass complete. Hire the tester?`, 6000);
  else toast(`<b>BUG-${b.id}</b> ${b.name} · fixed and verified <span class="t-dim">${caught}/${bugs.length}</span>`);
}
$('#hud')?.addEventListener('click', () => toast(caught < bugs.length ? `${bugs.length - caught} bugs left. They crawl on the floor near each stop.` : 'Every bug is closed.'));

/* page → world: hovering a trailer chip lights its screen; skills list shakes the tiles */
$$('[data-yt]').forEach(b => {
  b.addEventListener('pointerenter', () => screens.forEach(s => { if (s.yt === b.dataset.yt) s.focus = 1; }));
  b.addEventListener('pointerleave', () => screens.forEach(s => { s.focus = 0; }));
});
$$('.skills dt').forEach(dt => dt.addEventListener('pointerenter', () => tiles.forEach(t => { if (t.dropped) { t.vy = rand(2.5, 4.5); t.vr = rand(-3, 3); } })));
$$('.bigbtn, .ghostbtn, .chip').forEach(b => b.addEventListener('pointerenter', () => { bot.wave = 1; }));

/* API for main.js */
window.world = {
  setShot(name) {
    if (!monitor) return;
    const t = monitor.cache[name] || (monitor.cache[name] = tex(`assets/andora/${name}.webp`));
    monitor.next = t; monitor.swap = 1;
  },
};

/* ================= POST ================= */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .55, .6, .82);
composer.addPass(bloom);
composer.addPass(new OutputPass());
let useBloom = true;

function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
  layout(); measure();
}
addEventListener('resize', resize);
new ResizeObserver(measure).observe(document.body);

/* ================= THEME (world → page) ================= */
const fill = $('#trackFill'), navLinks = $$('.links a');
const navOf = { indus: 0, dragons: 0, stumble: 0, sundial: 0, sg: 1, gs: 1, college: 1, skills: 2, andora: 3, l10n: 3 };
let lastSt = -1;
const curCol = new THREE.Color('#ff6a3d'), tmpC = new THREE.Color();
function theme(f) {
  const i = Math.round(f);
  const a = S[Math.floor(f)], b = S[Math.min(Math.floor(f) + 1, S.length - 1)];
  tmpC.copy(a.color).lerp(b.color, smooth(clamp(f % 1, 0, 1)));
  curCol.copy(tmpC);
  if (i !== lastSt) {
    lastSt = i;
    root.style.setProperty('--acc', '#' + S[i].color.getHexString());
    document.body.dataset.st = S[i].name;
    navLinks.forEach((l, k) => l.classList.toggle('on', navOf[S[i].name] === k));
  }
  if (fill) fill.style.transform = `scaleX(${f / (S.length - 1)})`;
}

/* ================= LOOP ================= */
const clock = new THREE.Clock();
let t = 0, frames = 0, slow = 0, visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) clock.getDelta(); });
const local = new THREE.Vector3();
const near = s => Math.abs(fNow - s.i) < 1.25;

function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 1 / 20);
  t += dt;
  const mx = pointerIn ? clamp(ndc.x, -1, 1) : 0, my = pointerIn ? clamp(ndc.y, -1, 1) : 0;

  /* adaptive quality: drop bloom and resolution on slow devices */
  frames++;
  if (frames > 30 && frames < 150) { if (dt > 1 / 32) slow++; if (slow > 50) { useBloom = false; DPR = 1; renderer.setPixelRatio(1); composer.setPixelRatio?.(1); slow = -999; } }

  /* camera follows the scroll */
  const target = progress();
  fNow = reduce ? target : damp(fNow, target, 5, dt);
  fVel = damp(fVel, (fNow - fPrev) / Math.max(dt, 1e-3), 6, dt); fPrev = fNow;
  const camT = new THREE.Vector3(), lookT = new THREE.Vector3();
  poseAt(fNow, camT, lookT);
  const px = mx, py = my;
  camT.x += clamp(px, -1, 1) * .5; camT.y += clamp(py, -1, 1) * .3;
  curCam.lerp(camT, reduce ? 1 : 1 - Math.exp(-8 * dt)); curLook.lerp(lookT, reduce ? 1 : 1 - Math.exp(-8 * dt));
  camera.position.copy(curCam); camera.lookAt(curLook);
  camera.rotation.z += clamp(fVel, -2, 2) * -.02;
  const fov = 42 + Math.min(Math.abs(fVel) * 3, 7);
  if (Math.abs(camera.fov - fov) > .01) { camera.fov = damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); }

  theme(fNow);
  scene.background.copy(BG).lerp(curCol, .035);
  scene.fog.color.copy(scene.background);
  floorMat.uniforms.uCol.value.copy(curCol);
  floorMat.uniforms.uCam.value.copy(camera.position);
  floorMat.uniforms.uT.value = t;
  accentLight.color.copy(curCol);
  accentLight.position.set(curLook.x, curLook.y + 3, curLook.z + 4);
  key.position.set(curLook.x + 6, 10, curLook.z + 8); key.target.position.copy(curLook);
  dust.rotation.y = Math.sin(t * .05) * .05; dust.position.y = Math.sin(t * .3) * .2;
  dust.material.color.copy(curCol).lerp(new THREE.Color('#ffffff'), .6);

  /* pointer */
  ray.setFromCamera(ndc, camera);
  const hits = pointerIn ? ray.intersectObjects(hittables, false) : [];
  hovered = hits[0] || null;
  canvas.style.cursor = hovered ? 'pointer' : '';
  pointAtDepth(bot.head, mouseWorld);

  /* voxels */
  const vox = (v, st, k = 0) => {
    if (!v || !near(st)) return;
    let m = null;
    if (pointerIn) { local.copy(ray.ray.origin); const p = pointAtDepth(v.mesh, new THREE.Vector3()); if (p) { m = v.mesh.worldToLocal(p); } }
    const d = Math.abs(fNow - st.i);
    let a = reduce ? 1 : clamp(1.15 - d * 1.2, 0, 1);
    if (st.name === 'hero') a = reduce ? 1 : clamp((t - .4) / 1.6, 0, 1) * clamp(1.1 - d * 1.1, 0, 1);
    if (v.burst) { v.burst = Math.max(0, v.burst - dt * 1.4); a *= 1 - Math.sin(v.burst * Math.PI) * .9; }
    v.update(dt, m, smooth(a), t, k + Math.min(Math.abs(fVel) * .15, .3));
  };
  vox(parts.name, ST.hero); vox(parts.pad, ST.about); vox(parts.hello, ST.contact);
  if (parts.pad) parts.pad.mesh.rotation.y = Math.sin(t * .6) * .25 + mx * .2;

  /* screens tilt toward the cursor and lean in on hover */
  for (const s of screens) {
    const h = hovered && hovered.object === s.pic ? 1 : s.focus;
    s.hover = damp(s.hover, h, 8, dt);
    s.g.position.y += Math.sin(t * .9 + s.seed) * .002;
    s.pic.parent.rotation.x = damp(s.pic.parent.rotation.x, -my * .12, 4, dt);
    const sc = 1 + s.hover * .06; s.pic.parent.scale.setScalar(sc);
    s.halo.material.opacity = .22 + s.hover * .35;
    s.picMat.color.setScalar(.88 + s.hover * .12);
  }

  /* party balls */
  if (parts.balls && near(ST.stumble)) for (const b of parts.balls) {
    b.vy -= 18 * dt; b.m.position.y += b.vy * dt; b.m.position.x += b.vx * dt; b.m.position.z += b.vz * dt;
    if (b.m.position.y < FLOOR + b.r) { b.m.position.y = FLOOR + b.r; b.vy = Math.abs(b.vy) > 1 ? -b.vy * .72 : 0; b.vx *= .96; b.vz *= .96; }
    if (Math.abs(b.m.position.x) > 4.5) b.vx = -b.vx;
    if (b.m.position.z > 4 || b.m.position.z < 0) b.vz = -b.vz;
    b.m.rotation.z -= b.vx * dt / b.r;
    if (b.vy === 0 && Math.random() < dt * .2) b.vy = rand(3, 7);
  }

  /* phones */
  if (parts.phones && near(ST.sundial)) parts.phones.forEach(o => {
    const h = hovered && hovered.object.userData.hit?.o === o ? 1 : 0;
    o.hover = damp(o.hover, h, 8, dt);
    if (o.pop) o.pop = Math.max(0, o.pop - dt * 1.5);
    o.g.position.y = o.base.y + Math.sin(t * 1.1 + o.seed) * .12 + o.hover * .4;
    o.g.position.z = o.base.z + o.hover * .6;
    o.g.rotation.y = o.rot + mx * .25 + (o.pop ? (1 - o.pop) * Math.PI * 2 : 0);
  });

  /* journey */
  if (parts.cap) { const c = parts.cap; c.userData.spin = damp(c.userData.spin || 0, 0, 2, dt); c.rotation.y += dt * (.6 + (c.userData.spin || 0)); c.position.y = .6 + Math.sin(t * 1.4) * .15; }
  const gsNear = clamp(1 - Math.abs(fNow - ST.gs.i) * 1.6, 0, 1);
  team.forEach((b, i) => {
    const s = smooth(clamp(gsNear * 1.6 - i * .08, 0, 1));
    b.g.scale.setScalar(Math.max(s * .8, .001)); b.g.visible = s > .01;
    b.g.position.y = b.spot.y + Math.abs(Math.sin(t * 3 + b.seed)) * .25 * s;
    b.arms[1].rotation.z = Math.sin(t * 8 + b.seed) * .6 + .9;
    b.head.lookAt(camera.position);
    b.flames.forEach(f => f.scale.setScalar(.001));
  });

  /* tiles */
  if (near(ST.skills)) {
    const gp = new THREE.Vector3(); let gm = null;
    if (pointerIn && ray.ray.intersectPlane(floorPlane, gp)) gm = ST.skills.g.worldToLocal(gp);
    for (const o of tiles) {
      if (!o.dropped && Math.abs(fNow - ST.skills.i) < .7) o.dropped = true;
      if (!o.dropped) continue;
      o.vy -= 22 * dt; o.y += o.vy * dt;
      const fl = FLOOR + .18;
      if (o.y < fl) { o.y = fl; o.vy = Math.abs(o.vy) > 1.5 ? -o.vy * .35 : 0; }
      if (gm) { const dx = o.x - gm.x, dz = o.z - gm.z, d = Math.hypot(dx, dz); if (d < o.r + .7) { const f = (o.r + .7 - d) * 30; o.vx += dx / (d + 1e-3) * f * dt; o.vz += dz / (d + 1e-3) * f * dt; o.vr += (dx > 0 ? 1 : -1) * f * dt * .3; } }
      o.vx *= Math.exp(-3 * dt); o.vz *= Math.exp(-3 * dt); o.vr *= Math.exp(-3 * dt);
      o.vx += -o.x * .15 * dt; o.vz += -o.z * .15 * dt;
      o.x += o.vx * dt; o.z += o.vz * dt; o.ry += o.vr * dt;
    }
    for (let a = 0; a < tiles.length; a++) for (let b = a + 1; b < tiles.length; b++) {
      const A = tiles[a], B = tiles[b]; if (!A.dropped || !B.dropped) continue;
      const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz), m = A.r + B.r;
      if (d < m && d > 1e-4) { const push = (m - d) / 2, nx = dx / d, nz = dz / d; A.x -= nx * push; A.z -= nz * push; B.x += nx * push; B.z += nz * push; const rv = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz; if (rv < 0) { A.vx += rv * nx * .5; A.vz += rv * nz * .5; B.vx -= rv * nx * .5; B.vz -= rv * nz * .5; } }
    }
    for (const o of tiles) { o.g.position.set(o.x, o.y, o.z); o.g.rotation.y = o.ry; o.g.rotation.x = clamp(o.vy * .03, -.3, .3); }
  }

  /* monitor */
  if (monitor) {
    if (monitor.swap) {
      monitor.swap = Math.max(0, monitor.swap - dt * 4);
      const k = monitor.swap; if (k < .5 && monitor.next) { monitor.mat.map = monitor.next; monitor.next = null; }
      monitor.scr.scale.y = 1 - Math.sin(k * Math.PI) * .9;
    }
    monitor.g.rotation.y = damp(monitor.g.rotation.y, mx * .18, 3, dt);
    monitor.g.rotation.x = damp(monitor.g.rotation.x, -my * .06, 3, dt);
    const ic = monitor.icon; ic.userData.spin = damp(ic.userData.spin || 0, 0, 2, dt); ic.rotation.y += dt * (ic.userData.spin || 0); ic.position.y = monitor.scr.geometry.parameters.height / 2 + .3 + Math.sin(t * 1.5) * .1;
  }

  /* globe */
  if (globe && near(ST.l10n)) {
    globe.spin = damp(globe.spin, 0, 1.5, dt);
    globe.g.rotation.y += dt * (.15 + globe.spin + mx * .3);
    globe.wire.rotation.x += dt * .05;
    globe.sprites.forEach(o => { o.a += dt * o.sp * (1 + globe.spin); o.s.position.set(Math.cos(o.a) * o.r, Math.sin(o.a) * o.tilt * 1.2, Math.sin(o.a) * o.r); });
  }

  /* the guide robot flies between stops */
  {
    const i = clamp(Math.floor(fNow), 0, S.length - 1), j = Math.min(i + 1, S.length - 1), k = smooth(clamp(fNow - i, 0, 1));
    const sa = BOT_SPOT[S[i].name] || [3, -1, 1], sb = BOT_SPOT[S[j].name] || [3, -1, 1];
    const at = new THREE.Vector3(...sa).add(S[i].pos).lerp(new THREE.Vector3(...sb).add(S[j].pos), k);
    if (view.wide === false) { at.x = lerp(at.x, curLook.x + 1.4, .6); }
    const flying = Math.min(Math.abs(fVel) * 1.5 + Math.sin(Math.PI * k) * .8, 1);
    at.y += Math.sin(Math.PI * k) * 2.5 + Math.sin(t * 2) * .12 * (1 - flying * .5);
    const prev = bot.g.position.clone();
    bot.g.position.lerp(at, reduce ? 1 : 1 - Math.exp(-6 * dt));
    const vel = bot.g.position.clone().sub(prev).divideScalar(Math.max(dt, 1e-3));
    bot.thrust = damp(bot.thrust, Math.max(flying, at.y > FLOOR + 1 ? .35 : 0), 6, dt);
    bot.flames.forEach((f, n) => { const s = .2 + bot.thrust * (1 + Math.sin(t * 40 + n) * .15); f.scale.set(1, s * 1.6, 1); f.position.y = -.2 - s * .4; f.material.opacity = .4 + bot.thrust * .5; });
    bot.g.rotation.z = damp(bot.g.rotation.z, clamp(-vel.x * .04, -.5, .5), 5, dt);
    bot.g.rotation.x = damp(bot.g.rotation.x, clamp(-vel.z * .02, -.4, .4), 5, dt);
    if (bot.flip) { bot.flip = Math.max(0, bot.flip - dt * 1.4); bot.g.rotation.x = (1 - bot.flip) * Math.PI * 2 * (bot.flip > 0 ? 1 : 0); }
    bot.g.rotation.y = damp(bot.g.rotation.y, Math.atan2(camera.position.x - bot.g.position.x, camera.position.z - bot.g.position.z) * .8, 4, dt);
    /* eyes and head follow the cursor */
    const look = pointerIn ? mouseWorld : camera.position;
    const hp = bot.head.getWorldPosition(new THREE.Vector3());
    const target = bot.head.parent.worldToLocal(look.clone());
    const dx = target.x - bot.head.position.x, dy = target.y - bot.head.position.y, dz = Math.max(target.z - bot.head.position.z, .5);
    bot.head.rotation.y = damp(bot.head.rotation.y, clamp(Math.atan2(dx, dz), -.8, .8), 10, dt);
    bot.head.rotation.x = damp(bot.head.rotation.x, clamp(-Math.atan2(dy, dz), -.5, .4), 10, dt);
    void hp;
    const blink = (t % 3.7) < .12 ? .1 : 1; bot.eyes.forEach(e => { e.scale.y = blink; });
    bot.wave = Math.max(0, bot.wave - dt * .8);
    bot.arms[1].rotation.z = damp(bot.arms[1].rotation.z, bot.wave > 0 ? 2.4 + Math.sin(t * 14) * .4 : .15 + bot.thrust * .5, 10, dt);
    bot.arms[0].rotation.z = damp(bot.arms[0].rotation.z, -.15 - bot.thrust * .5, 10, dt);
    bot.bulb.material.emissiveIntensity = 1.5 + Math.sin(t * 4) * .8;
  }

  /* bugs */
  for (const b of bugs) {
    if (Math.abs(fNow - b.st.i) > 1.5 && !b.dead) continue;
    if (b.dead) {
      b.dead += dt;
      b.g.rotation.z = Math.min(b.dead * 8, Math.PI);
      b.g.position.y = FLOOR + Math.sin(Math.min(b.dead * 3, Math.PI)) * 1.2;
      b.g.scale.setScalar(Math.max(1.15 - b.dead * .9, 0));
      if (b.dead > 1.4) b.g.visible = false;
      continue;
    }
    const isHover = hovered && hovered.object.userData.hit?.b === b;
    b.scare = damp(b.scare, isHover ? 1 : 0, 6, dt);
    b.turn += rand(-1, 1) * dt * 3; b.turn *= .98;
    b.ang += b.turn * dt * 2;
    const p = b.g.position, toHome = Math.hypot(b.home.x - p.x, b.home.y - p.z);
    if (toHome > 1.8) { const want = Math.atan2(b.home.x - p.x, b.home.y - p.z); b.ang += Math.atan2(Math.sin(want - b.ang), Math.cos(want - b.ang)) * dt * 3; }
    const sp = b.sp * (reduce ? .3 : 1) * (1 + b.scare * 1.5);
    p.x += Math.sin(b.ang) * sp * dt; p.z += Math.cos(b.ang) * sp * dt;
    b.g.rotation.y = b.ang;
    b.legs.forEach((l, k) => { l.rotation.y = Math.sin(t * 18 * sp + k * 2) * .5; l.rotation.x = Math.cos(t * 18 * sp + k * 2) * .2; });
  }
  burst.update(dt);

  if (useBloom && !reduce) composer.render(); else if (useBloom) composer.render(); else renderer.render(scene, camera);
}

root.classList.add('webgl');
window.__worldOK = true;
requestAnimationFrame(tick);
