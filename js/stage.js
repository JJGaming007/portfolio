/* Stage: one jelly that rides the page.
   Scroll moves it between anchors ([data-jelly]) and floods each section's colour out from it.
   It changes shape per anchor, splits where an anchor says so, follows the pointer with its eyes,
   reacts to typing and clicks, and tears off bugs when pulled hard. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const track = (n, d) => { try { window.track && window.track(n, d); } catch (e) {} };

const THEMES = {
  night:   { bg: '#07070a', ink: '#f1ede4', jelly: '#ff4d2e' },
  ember:   { bg: '#150a06', ink: '#f1ede4', jelly: '#ff7a2e' },
  indus:   { bg: '#06131f', ink: '#f1ede4', jelly: '#ffb02e' },
  dragons: { bg: '#130a22', ink: '#f1ede4', jelly: '#b05cff' },
  stumble: { bg: '#1f0916', ink: '#f1ede4', jelly: '#ff3f9a' },
  sundial: { bg: '#1a1305', ink: '#f1ede4', jelly: '#ffc53d' },
  qa:      { bg: '#05121f', ink: '#f1ede4', jelly: '#2eb4ff' },
  team:    { bg: '#0d1506', ink: '#f1ede4', jelly: '#8fdc2a' },
  college: { bg: '#160a1b', ink: '#f1ede4', jelly: '#df5cff' },
  flare:   { bg: '#170807', ink: '#f1ede4', jelly: '#ff4d2e' },
  andora:  { bg: '#041715', ink: '#f1ede4', jelly: '#1fd1b5' },
  l10n:    { bg: '#0a0c20', ink: '#f1ede4', jelly: '#6f7dff' },
};
for (const k in THEMES) { const t = THEMES[k]; t.jc = hex(t.jelly); }
const SHAPES = ['blob', 'star', 'controller', 'egg', 'crown', 'sun', 'magnifier', 'bug', 'cap', 'wrench', 'window', 'globe', 'envelope', 'phone'];
const SID = Object.fromEntries(SHAPES.map((n, i) => [n, i]));
/* where the eyes sit on each shape: x, y (up), size, all relative to the radius */
const EYES = [[0, .1, .62], [0, -.02, .42], [0, .14, .42], [0, -.04, .6], [0, -.42, .42], [0, 0, .55], [-.14, .14, .44], [0, .7, .36], [0, -.2, .42], [.42, .42, .32], [0, -.12, .5], [0, 0, .55], [0, -.36, .38], [0, .08, .5]];
const FACES = false;
const TEAM = ['#ff4d6d', '#ffb020', '#2fbf71', '#1f7cf2', '#9b5cff', '#ff7a1a', '#00b3a4', '#ff5fc8'].map(hex);

const canvas = $('#jelly');
if (!canvas || !window.JellyRenderer) return;
let R = window.JellyRenderer(canvas);
if (!R) { canvas.remove(); return; }
const cv = () => R.canvas || canvas;

const root = document.documentElement;
const bgEl = $('#bg'), floodEl = $('#flood');
const sections = $$('[data-theme]');
const anchors = $$('[data-jelly]');
const handle = $('#grab');

/* ---------- sizing ---------- */
let W = innerWidth, H = innerHeight, scale = 1;
function size() {
  W = innerWidth; H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const c = cv();
  const q = R.kind === 'gl' ? (dpr < 1.5 ? .85 : .6) : 1;
  c.width = Math.max(1, Math.round(W * dpr * scale * q));
  c.height = Math.max(1, Math.round(H * dpr * scale * q));
}
addEventListener('resize', size); size();
const baseR = () => W < 700 ? Math.min(W * .22, H * .13) : Math.min(W * .11, H * .16);

/* ---------- state ---------- */
const main = { x: W / 2, y: H * .55, vx: 0, vy: 0, r: 0, rv: 0, j: 0, jv: 0 };
let T = 0, last = 0, running = true, idle = 0, introP = reduce ? 0 : 1, introStart = -1;
let pointer = { x: W / 2, y: H * .3, seen: false, t: 0 };
let look = [0, 0], blinkAt = 2, blink = 0, happy = 0, open = 1;
let curTheme = null, lastScroll = scrollY, scrollV = 0;
let team = 0;
const bugs = []; let bugCount = 0;
let neck = null;          // the piece being pulled before it tears
let dragBug = null;       // a torn bug being dragged
const kick = (amt = .12) => { main.jv += amt * 14; };
window.jellyKick = kick;

/* ---------- theme + floods ---------- */
function setTheme(name) {
  if (name === curTheme) return; curTheme = name;
  const t = THEMES[name] || THEMES.night;
  root.style.setProperty('--ink', t.ink); root.style.setProperty('--jelly', t.jelly); root.style.setProperty('--bg', t.bg);
  const m = $('meta[name=theme-color]'); m && m.setAttribute('content', t.bg);
}
function floods(cx, cy) {
  let base = 0, p = 0;
  for (let i = 1; i < sections.length; i++) {
    const top = sections[i].getBoundingClientRect().top;
    const q = clamp((H * .92 - top) / (H * .62), 0, 1);
    if (q >= 1) base = i; else if (i === base + 1) p = q;
  }
  const a = sections[base].dataset.theme, b = sections[base + 1] ? sections[base + 1].dataset.theme : a;
  bgEl.style.background = THEMES[a].bg;
  setTheme(p >= .5 ? b : a);
  if (p <= 0 || reduce) { floodEl.style.visibility = 'hidden'; if (reduce && p >= .5) bgEl.style.background = THEMES[b].bg; return; }
  floodEl.style.visibility = 'visible'; floodEl.style.background = THEMES[b].bg;
  const far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
  const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const rad = e * far * 1.22, pts = [], n = 56;
  for (let i = 0; i < n; i++) {
    const an = i / n * Math.PI * 2;
    const k = 1 + .09 * Math.sin(3 * an + T * 1.3) + .05 * Math.sin(5 * an - T * 1.9) + .03 * Math.sin(8 * an + T);
    pts.push(`${(cx + Math.cos(an) * rad * k).toFixed(1)}px ${(cy + Math.sin(an) * rad * k).toFixed(1)}px`);
  }
  floodEl.style.clipPath = `polygon(${pts.join(',')})`;
}

/* ---------- anchors ---------- */
function anchorInfo(el) {
  const r = el.getBoundingClientRect();
  const sec = el.closest('[data-theme]');
  const th = THEMES[sec ? sec.dataset.theme : 'night'];
  const col = el.dataset.color ? (THEMES[el.dataset.color] ? THEMES[el.dataset.color].jc : hex(el.dataset.color)) : th.jc;
  let split = 0;
  if (el.dataset.split && sec) {
    const sr = sec.getBoundingClientRect();
    const pr = clamp((H * .5 - sr.top) / Math.max(sr.height, 1), 0, 1);
    split = sstep(.18, .42, pr) * (1 - sstep(.66, .86, pr));
  }
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, shape: SID[el.dataset.jelly] ?? 0, size: +(el.dataset.size || 1), col, split };
}
function target() {
  const A = anchors.map(anchorInfo); const vc = H * .5;
  let i = -1; for (let k = 0; k < A.length; k++) if (A[k].y <= vc) i = k;
  let a, b, te;
  if (i < 0) { a = b = A[0]; te = 0; }
  else if (i >= A.length - 1) { a = b = A[A.length - 1]; te = 0; }
  else { a = A[i]; b = A[i + 1]; te = sstep(.28, .74, (vc - a.y) / Math.max(b.y - a.y, 1)); }
  const cy = y => clamp(y, H * .24, H * .76);
  return {
    x: lerp(a.x, b.x, te), y: lerp(cy(a.y), cy(b.y), te), size: lerp(a.size, b.size, te),
    sa: a.shape, sb: b.shape, mix: a.shape === b.shape ? 0 : te, col: mixc(a.col, b.col, te), split: lerp(a.split, b.split, te)
  };
}

/* ---------- matrices ---------- */
function mats(rx, ry, rz, dir, s, j) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  // R = Rz * Ry * Rx (row-major)
  const Rm = [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx];
  // D = stretch along dir by s, across by 1/sqrt(s), then a vertical squash j
  const ux = dir[0], uy = dir[1], p = 1 / Math.sqrt(s);
  const jy = 1 + j, jx = 1 / Math.sqrt(Math.max(jy, .2));
  const d00 = (p + (s - p) * ux * ux) * jx, d01 = ((s - p) * ux * uy) * jx, d10 = ((s - p) * ux * uy) * jy, d11 = (p + (s - p) * uy * uy) * jy;
  const det = d00 * d11 - d01 * d10;
  const i00 = d11 / det, i01 = -d01 / det, i10 = -d10 / det, i11 = d00 / det;
  // M = R^T * Dinv (world -> local)
  const Rt = [Rm[0], Rm[3], Rm[6], Rm[1], Rm[4], Rm[7], Rm[2], Rm[5], Rm[8]];
  const Di = [i00, i01, 0, i10, i11, 0, 0, 0, 1];
  const mul = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]); return o; };
  const M = mul(Rt, Di);
  const colMajor = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
  const D = [d00, d01, 0, d10, d11, 0, 0, 0, 1], F = mul(D, Rm); // local -> world
  const minS = Math.min(s, p, jy, jx, 1);
  return { M: colMajor, F, minS };
}

/* ---------- bugs ---------- */
function makeLabel(text) { const el = document.createElement('span'); el.className = 'buglbl'; el.textContent = text; document.body.appendChild(el); return el; }
function makeGrab(b) {
  const el = document.createElement('div'); el.className = 'grab bug'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); dragBug = b; b.drag = true; b.px = e.clientX; b.py = e.clientY; wake(); });
  el.addEventListener('pointermove', e => { if (dragBug === b) { pointer.x = e.clientX; pointer.y = e.clientY; b.px = e.clientX; b.py = e.clientY; } });
  const up = () => { if (dragBug !== b) return; dragBug = null; b.drag = false; dropBug(b); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  return el;
}
function dropBug(b) {
  if (Math.hypot(b.x - main.x, b.y - main.y) < main.r * 1.15) { b.state = 'merge'; return; }
  b.ox = clamp(b.x - main.x, -main.r * 3.4, main.r * 3.4); b.oy = clamp(b.y - main.y, -main.r * 2.6, main.r * 2.6);
}
function killBug(b) { b.lbl.remove(); b.grab.remove(); bugs.splice(bugs.indexOf(b), 1); }
function tear() {
  const dx = neck.x - main.x, dy = neck.y - main.y, l = Math.hypot(dx, dy) || 1;
  if (bugs.length >= 3) bugs[0].state = 'merge';
  bugCount++;
  const b = { x: neck.x, y: neck.y, vx: dx / l * 300, vy: dy / l * 300, r: neck.r, ox: dx, oy: dy, state: 'free', drag: true, px: neck.x, py: neck.y, n: bugCount };
  b.lbl = makeLabel(`BUG-${100 + bugCount}`); b.grab = makeGrab(b);
  bugs.push(b); dragBug = b; neck = null;
  main.vx -= dx / l * 700; main.vy -= dy / l * 700; kick(.25);
  hint(`BUG-${100 + bugCount} logged. Drop it back in to verify and close it.`);
  track('Jelly', { action: 'Bug torn off' });
}
const hintEl = $('#jhint');
function hint(t) { if (!hintEl) return; hintEl.textContent = t; hintEl.classList.remove('pop'); void hintEl.offsetWidth; hintEl.classList.add('pop'); }

/* pulling the main jelly */
if (handle) {
  handle.addEventListener('pointerdown', e => {
    e.preventDefault(); handle.setPointerCapture(e.pointerId); wake();
    neck = { x: e.clientX, y: e.clientY, r: main.r * .3, back: false };
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
  });
  handle.addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (dragBug && !neck) { dragBug.px = e.clientX; dragBug.py = e.clientY; }
  });
  const up = () => {
    if (neck) { neck.back = true; }
    if (dragBug) { const b = dragBug; dragBug = null; b.drag = false; dropBug(b); }
  };
  handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  handle.addEventListener('click', () => { kick(.18); happy = .6; });
}

/* ---------- input everywhere wakes it ---------- */
function wake() { if (idle > 7) kick(.3); idle = 0; }
addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; pointer.t = T; wake(); }, { passive: true });
addEventListener('pointerdown', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = T; wake(); }, { passive: true });
addEventListener('keydown', wake);
addEventListener('scroll', () => { idle = 0; }, { passive: true });
document.addEventListener('click', e => { if (e.target.closest('a,button,.chip,summary')) kick(.1); });
document.addEventListener('focusin', e => { const r = e.target.getBoundingClientRect && e.target.getBoundingClientRect(); if (r && r.width) { pointer.x = r.left + r.width / 2; pointer.y = r.top + r.height / 2; pointer.t = T; } });

/* ---------- hero: "Give me a ___ to test" ---------- */
const PLANS = [
  [/battle|royale|shoot|fps|\bbr\b|indus|prime|pubg|gun|sniper/, 'controller', 'drop-in sync, zone damage, loot tables, hit registration and a full lobby on a weak network'],
  [/merge|dragon|puzzle|match|candy|tile/, 'egg', 'merge chains, board limits, event rewards and offer pricing after every content drop'],
  [/party|stumble|knock|race|racing|kart|fall/, 'crown', 'round rotation, physics collisions, matchmaking and what happens when ten players lag at once'],
  [/logic|daily|sundial|word|brain|sudoku|chess/, 'sun', 'the daily reset, streaks, hints and every solution path on a small screen'],
  [/live\s?ops|event|season|offer|pass|store|shop|sale|reward/, 'star', 'start and end times in every time zone, reward claims, regional pricing and the config that goes live at midnight'],
  [/crash|log|perf|lag|fps drop|memory/, 'magnifier', 'Logcat and Firebase traces, GameBench numbers and the exact steps that make it happen again'],
  [/bug|glitch|issue|defect/, 'bug', 'steps to reproduce, logs and video, and a JIRA ticket that stays open until the fix is verified'],
  [/android|ios|iphone|ipad|phone|mobile|device|tablet/, 'phone', 'low-end devices, notches, interruptions, permissions and battery over a long session'],
  [/locali|l10n|translat|language|german|french|hindi/, 'globe', 'missing strings, broken placeholders and German text that does not fit the button'],
  [/tool|apk|build|windows|pc|app|patch|update/, 'window', 'installs across devices, version checks and a smoke pass before anyone else gets the build'],
  [/hire|job|role|recruit|interview|team|work/, 'envelope', 'how quickly I reply. My email is at the bottom of the page'],
  [/college|study|degree|school|course/, 'cap', 'what I learned in a BCA and four years of shipping games since'],
];
const heroAnchor = $('#hero [data-jelly]'), big = $('#bigword'), plan = $('#jplan'), form = $('#jform'), inp = $('#jword');
function setBig(el, word) {
  if (!el) return;
  const w = word.length > 14 ? word.slice(0, 13) + '…' : word;
  el.style.setProperty('--len', Math.max(w.length, 4));
  el.innerHTML = '';
  [...w].forEach((c, i) => { const s = document.createElement('span'); s.textContent = c === ' ' ? '\u00a0' : c; s.style.animationDelay = (i * .04) + 's'; el.appendChild(s); });
}
function testWord(raw) {
  const word = raw.trim().replace(/\s+/g, ' ').slice(0, 40); if (!word) return;
  const low = word.toLowerCase();
  const hit = PLANS.find(p => p[0].test(low));
  const shape = hit ? hit[1] : 'blob';
  if (heroAnchor) heroAnchor.dataset.jelly = shape;
  setBig(big, word.toUpperCase());
  const article = /^[aeiou]/i.test(word) ? 'an' : 'a';
  if (plan) plan.innerHTML = '';
  if (plan) { const b = document.createElement('b'); b.textContent = word; plan.append(`For ${article} `, b, `, I'd test ${hit ? hit[2] : 'the happy path first, then everything a player could do wrong, with a clean bug report for each'}.`); }
  kick(.35); happy = 1.1;
  track('Jelly', { action: 'Tested a word', word: word.slice(0, 30) });
}
if (form) {
  const words = ['battle royale', 'merge puzzle', 'party game', 'LiveOps event', 'Android build', 'localization update', 'daily puzzle'];
  let wi = 0;
  const rot = () => { if (document.activeElement !== inp && !inp.value) { wi = (wi + 1) % words.length; inp.placeholder = words[wi]; inp.classList.remove('roll'); void inp.offsetWidth; inp.classList.add('roll'); } };
  if (!reduce) setInterval(rot, 2600);
  form.addEventListener('submit', e => { e.preventDefault(); testWord(inp.value || inp.placeholder); inp.value = ''; inp.blur(); });
  inp.addEventListener('input', () => { kick(.06); });
  const next = $('#jnext'); next && next.addEventListener('click', () => { wi = (wi + 1) % words.length; inp.placeholder = words[wi]; testWord(words[wi]); });
}

/* ---------- pause ---------- */
const pauseBtn = $('#jpause');
if (pauseBtn) pauseBtn.addEventListener('click', () => {
  running = !running; pauseBtn.setAttribute('aria-pressed', String(!running));
  pauseBtn.setAttribute('aria-label', running ? 'Pause the jelly' : 'Play the jelly'); pauseBtn.classList.toggle('paused', !running);
});

/* ---------- frame ---------- */
let slow = 0, frames = 0;
function frame(now) {
  const t0 = performance.now();
  let dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60; last = now;
  if (document.hidden) return;
  if (running) T += dt; else dt = Math.min(dt, 1 / 60);
  idle += dt;
  const sv = (scrollY - lastScroll) / Math.max(dt, 1e-3); lastScroll = scrollY; scrollV = lerp(scrollV, sv, .2);

  const tg = target();
  const R0 = baseR() * tg.size;
  if (introStart < 0) introStart = now;
  if (introP > 0) introP = Math.max(0, 1 - (now - introStart) / 1700);
  const ip = 1 - Math.pow(1 - introP, 3);

  /* main body spring */
  let tx = tg.x, ty = tg.y;
  if (neck) { tx += (neck.x - main.x) * .16; ty += (neck.y - main.y) * .16; }
  if (reduce) { main.x = tx; main.y = ty; main.vx = main.vy = 0; }
  else {
    const k = 95, c = 11;
    main.vx += ((tx - main.x) * k - main.vx * c) * dt; main.vy += ((ty - main.y) * k - main.vy * c) * dt;
    main.x += main.vx * dt; main.y += main.vy * dt;
  }
  team = reduce ? tg.split : lerp(team, tg.split, Math.min(1, dt * 6));
  const rT = R0 * (1 - .42 * team) * (1 - .55 * ip);
  main.r = main.r ? lerp(main.r, rT, Math.min(1, dt * 7)) : rT;
  // squash spring
  main.jv += (-main.j * 160 - main.jv * 9) * dt; main.j += main.jv * dt; main.j = clamp(main.j, -.35, .45);
  if (reduce) main.j = 0;

  /* eyes */
  const fresh = pointer.seen && T - pointer.t < 4;
  const lx = fresh ? (pointer.x - main.x) / (main.r * 4) : Math.sin(T * .5) * .3;
  const ly = fresh ? -(pointer.y - main.y) / (main.r * 4) : -clamp(scrollV / 1500, -1, 1);
  const ll = Math.hypot(lx, ly), lk = ll > 1 ? 1 / ll : 1;
  look[0] = lerp(look[0], lx * lk, Math.min(1, dt * 8)); look[1] = lerp(look[1], ly * lk, Math.min(1, dt * 8));
  blinkAt -= dt; if (blinkAt < 0) { blink = .16; blinkAt = 2 + Math.random() * 3.5; }
  blink = Math.max(0, blink - dt);
  happy = Math.max(0, happy - dt);
  const sleepy = idle > 9 && !reduce;
  const openT = sleepy ? .1 : blink > 0 ? .05 : neck ? 1.25 : 1;
  open = lerp(open, openT, Math.min(1, dt * (blink > 0 ? 40 : 6)));

  /* shape + rotation */
  const sp = Math.hypot(main.vx, main.vy);
  const s = reduce ? 1 : 1 + clamp(sp / 2600, 0, .32);
  const dir = sp > 1 ? [main.vx / sp, -main.vy / sp] : [0, 1];
  const shaped = tg.sa === 0 && (tg.sb === 0 || tg.mix < .01) ? 0 : 1;
  const sway = reduce ? 0 : 1;
  const ry = sway * (.3 * Math.sin(T * .7) * (shaped ? 1 : .25) + look[0] * .6);
  const rx = sway * (.1 * Math.sin(T * .55) - look[1] * .45 + clamp(main.vy / 3000, -.2, .2));
  const rz = sway * (clamp(-main.vx / 2600, -.3, .3) + .06 * Math.sin(T * .9));
  const m = mats(rx, ry, rz, dir, s, main.j);
  const eA = EYES[tg.sa], eB = EYES[tg.sb];
  const ex = lerp(eA[0], eB[0], tg.mix), ey = lerp(eA[1], eB[1], tg.mix), es = lerp(eA[2], eB[2], tg.mix);
  const F = m.F, lz = .85;
  const wx = F[0] * ex + F[1] * ey + F[2] * lz, wy = F[3] * ex + F[4] * ey + F[5] * lz;

  /* drops: intro, team, the neck and the bugs */
  const drops = [];
  if (ip > 0) {
    for (let i = 0; i < 6; i++) {
      const an = i / 6 * Math.PI * 2 + .4, d = Math.max(W, H) * .55 * ip;
      drops.push({ x: main.x + Math.cos(an) * d, y: main.y + Math.sin(an) * d * .8, r: R0 * .3, k: R0 * .5 * (1 - ip), col: TEAM[i], eyes: FACES && (ip < .9) });
    }
  }
  if (team > .01) {
    const n = 8, g = sstep(0, .35, team);
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2 - Math.PI / 2 + T * .25;
      const d = R0 * (.5 + 1.55 * team);
      drops.push({ x: main.x + Math.cos(an) * d * 1.15, y: main.y + Math.sin(an) * d * .82, r: R0 * .33 * g, k: R0 * lerp(.9, .06, sstep(.2, .7, team)), col: mixc(tg.col, TEAM[i], g), eyes: FACES && (team > .45) });
    }
  }
  let strand = { ax: 0, ay: 0, bx: 0, by: 0, r: 0 };
  if (neck) {
    if (!neck.back) {
      neck.x = lerp(neck.x, pointer.x, Math.min(1, dt * 30)); neck.y = lerp(neck.y, pointer.y, Math.min(1, dt * 30));
    } else {
      neck.x = lerp(neck.x, main.x, Math.min(1, dt * 10)); neck.y = lerp(neck.y, main.y, Math.min(1, dt * 10));
    }
    const d = Math.hypot(neck.x - main.x, neck.y - main.y), tearAt = main.r * 2.7, f = clamp(d / tearAt, 0, 1);
    neck.r = main.r * (.3 + .14 * f) * (neck.back ? clamp(d / main.r, 0, 1) : 1);
    if (!neck.back && d > tearAt) { tear(); }
    else if (neck.back && d < main.r * .25) { neck = null; kick(.2); }
    else {
      strand = { ax: main.x, ay: main.y, bx: neck.x, by: neck.y, r: main.r * .3 * Math.pow(1 - f, .8) + 2 };
      drops.push({ x: neck.x, y: neck.y, r: neck.r, k: main.r * .7 * (1 - f) + 4, col: tg.col, eyes: false });
    }
  }
  for (const b of [...bugs]) {
    if (b.state === 'merge') {
      b.x = lerp(b.x, main.x, Math.min(1, dt * 9)); b.y = lerp(b.y, main.y, Math.min(1, dt * 9)); b.r *= Math.pow(.2, dt);
      if (Math.hypot(b.x - main.x, b.y - main.y) < main.r * .3 || b.r < 3) {
        killBug(b); kick(.32); happy = 1.4;
        hint(bugs.length ? `BUG-${100 + b.n} verified · closed. ${bugs.length} still open.` : `BUG-${100 + b.n} verified · closed. Pull again to find another.`);
        track('Jelly', { action: 'Bug closed' });
        continue;
      }
    } else if (b.drag) {
      b.vx = (b.px - b.x) / Math.max(dt, 1e-3); b.vy = (b.py - b.y) / Math.max(dt, 1e-3);
      b.x = lerp(b.x, b.px, Math.min(1, dt * 25)); b.y = lerp(b.y, b.py, Math.min(1, dt * 25));
      if (Math.hypot(b.x - main.x, b.y - main.y) < main.r * .9) b.near = true; else b.near = false;
    } else {
      const btx = main.x + b.ox + Math.sin(T * 1.3 + b.n) * 6, bty = main.y + b.oy + Math.cos(T * 1.1 + b.n * 2) * 8;
      b.vx += ((btx - b.x) * 22 - b.vx * 5) * dt; b.vy += ((bty - b.y) * 22 - b.vy * 5) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.r = lerp(b.r, main.r * .38, Math.min(1, dt * 3));
    }
    const near = Math.hypot(b.x - main.x, b.y - main.y) / main.r;
    drops.push({ x: b.x, y: b.y, r: b.r, k: near < 2 ? main.r * .35 * (2 - near) / 2 : 2, col: tg.col.map(v => v * .92), eyes: FACES && (true) });
    b.lbl.style.transform = `translate(${b.x}px,${b.y + b.r + 8}px) translateX(-50%)`;
    b.grab.style.transform = `translate(${b.x - b.r}px,${b.y - b.r}px)`; b.grab.style.width = b.grab.style.height = (b.r * 2) + 'px';
  }

  /* draw */
  if (R.lost) { R = window.JellyRenderer(canvas) || R; size(); }
  R.draw({
    x: main.x, y: main.y, r: Math.max(main.r, 0), M: m.M, minS: m.minS, a: tg.sa, b: tg.sb, mix: tg.mix, col: tg.col,
    eyeOff: [wx * main.r, -wy * main.r, FACES ? es * main.r * Math.sqrt(Math.max(m.minS, .5)) : 0], eye: [look[0], look[1], open, happy > 0 ? 1 : 0],
    t: T, glow: 1.6, drops: drops.slice(0, 12), strand
  }, W, H);

  floods(main.x, main.y);

  if (handle) { const hr = main.r * .9; handle.style.transform = `translate(${main.x - hr}px,${main.y - hr}px)`; handle.style.width = handle.style.height = (hr * 2) + 'px'; }

  /* keep it smooth: drop the resolution if frames are slow */
  if (R.kind === 'gl') {
    frames++; slow = lerp(slow, performance.now() - t0, .05);
    if (frames > 90 && frames % 30 === 0 && slow > 9 && scale > .55) { scale -= .15; size(); }
  }
}

if (window.gsap) { const G = window.gsap; G.ticker.add((t) => frame(t * 1000)); }
else { const loop = t => { frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { last = 0; });
})();
