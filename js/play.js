/* Play: every part of the page answers back.
   - official trailers loop (muted) inside the game cards while they are on screen
   - original bugs crawl over the content; catch them all (counter in the nav)
   - headings squeeze under the cursor, job titles glitch then resolve, bullets tick off as a test run
   - cards tilt, buttons pull toward the cursor, the hero art shifts in depth */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const track = (n, d) => { try { window.track && window.track(n, d); } catch (e) {} };
const kick = a => window.jellyKick && window.jellyKick(a);
const toast = (t) => { const el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200); };
const P = { x: -1e4, y: -1e4, moved: 0 };
addEventListener('pointermove', e => { P.x = e.clientX; P.y = e.clientY; P.moved = performance.now(); }, { passive: true });
const ticker = fn => window.gsap ? window.gsap.ticker.add(fn) : (function l() { fn(); requestAnimationFrame(l); })();

/* ---------- 1. official trailers playing inside the cards ---------- */
const clips = $$('button.media[data-yt]');
if (clips.length && 'IntersectionObserver' in window && !reduce && !navigator.connection?.saveData) {
  clips.forEach(m => { const tag = document.createElement('span'); tag.className = 'cliptag'; tag.textContent = 'Official trailer · click for sound'; m.appendChild(tag); });
  const io = new IntersectionObserver(es => es.forEach(e => {
    const m = e.target, id = m.dataset.yt;
    if (e.isIntersecting) {
      if (m.querySelector('iframe')) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&rel=0&playsinline=1&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
      f.title = m.dataset.title + ' (muted preview)'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
      f.allow = 'autoplay; encrypted-media'; f.className = 'clip';
      /* keep the key art showing until the player says it is really playing */
      f.onload = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id }), '*'); } catch (e) {} };
      m.insertBefore(f, m.querySelector('.playbtn'));
    } else {
      const f = m.querySelector('iframe'); if (f) { f.remove(); m.classList.remove('live'); }
    }
  }), { threshold: .35 });
  clips.forEach(m => io.observe(m));
  addEventListener('message', e => {
    if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    const st = d && d.info && d.info.playerState;
    if (st === undefined) return;
    const m = clips.find(c => { const f = c.querySelector('iframe'); return f && f.contentWindow === e.source; });
    if (m) m.classList.toggle('live', st === 1 || st === 3 && m.classList.contains('live'));
  });
}

/* ---------- 2. bugs: original crawling critters to catch ---------- */
const BUG_SVG = `<svg viewBox="0 0 44 30" aria-hidden="true"><g class="legs a"><path d="M12 20l-5 7M20 22l-1 7M28 21l4 7"/></g><g class="legs b"><path d="M14 20l-8 4M22 22l2 6M27 20l7 4"/></g><path class="ant" d="M35 10q3-7 8-7M34 10q0-6 3-9"/><ellipse class="shell" cx="20" cy="16" rx="13" ry="9"/><path class="seam" d="M20 7.5v17"/><circle class="spot" cx="14" cy="13" r="2.2"/><circle class="spot" cx="25" cy="19" r="1.8"/><circle class="head" cx="34" cy="15" r="5.5"/><circle class="eye" cx="36" cy="13.5" r="1.6"/></svg>`;
const HOSTS = [
  '#about .stats', '[data-theme=indus] .media', '[data-theme=dragons] h3', '[data-theme=stumble] .media', '[data-theme=sundial] .media',
  '[data-theme=qa] .cert', '[data-theme=team] ul', '[data-theme=college] h3', '#toolkit .tk-grid', '[data-theme=andora] .win', '[data-theme=l10n] .lx-bar', '#contact .c-links'
];
const hud = $('#hud'), hudN = $('#hudN');
const bugs = [];
let caught = 0;
HOSTS.forEach((sel, i) => {
  const host = $(sel); if (!host) return;
  const sec = host.closest('section') || host.parentElement;
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'critter'; el.innerHTML = BUG_SVG;
  el.setAttribute('aria-label', 'A bug. Catch it');
  sec.appendChild(el);
  const b = { el, host, sec, t: Math.random(), dir: Math.random() < .5 ? -1 : 1, speed: 38 + Math.random() * 30, pause: Math.random() * 2, run: 0, caught: false, n: i, flip: false };
  el.addEventListener('click', e => { e.stopPropagation(); catchBug(b); });
  bugs.push(b);
});
const total = bugs.length;
if (hudN) hudN.textContent = `0/${total}`;
if (hud) hud.addEventListener('click', () => toast(caught >= total ? 'All bugs caught. Ship it!' : `${total - caught} bugs are hiding on this page. Catch them.`));
function catchBug(b) {
  if (b.caught) return;
  b.caught = true; caught++;
  b.el.classList.add('caught'); b.el.setAttribute('aria-label', 'Caught');
  const tag = document.createElement('span'); tag.className = 'bugtag'; tag.textContent = `BUG-${200 + caught} logged`;
  b.el.appendChild(tag);
  setTimeout(() => b.el.remove(), 1600);
  if (hudN) { hudN.textContent = `${caught}/${total}`; hud.classList.remove('bump'); void hud.offsetWidth; hud.classList.add('bump'); }
  kick(.3);
  if (caught === total) { toast(`All ${total} bugs caught. Build approved, ship it!`); hud && hud.classList.add('done'); }
  else if (caught === 1) toast(`BUG-201 logged. ${total - 1} more hiding on this page.`);
  track('Bug hunt', { caught });
}
function placeBugs(dt) {
  const H = innerHeight;
  for (const b of bugs) {
    if (b.caught) continue;
    const hr = b.host.getBoundingClientRect();
    if (hr.bottom < -200 || hr.top > H + 200) continue;
    const sr = b.sec.getBoundingClientRect();
    const w = Math.max(hr.width - 44, 10);
    let x = hr.left - sr.left + b.t * w, y = hr.top - sr.top - 26;
    // the cursor scares it: run away along the edge
    const bx = hr.left + b.t * w + 22, by = hr.top - 12;
    const d = Math.hypot(P.x - bx, P.y - by);
    if (!reduce) {
      if (d < 130 && performance.now() - P.moved < 600) { b.dir = P.x < bx ? 1 : -1; b.run = 1; b.pause = 0; }
      b.run = Math.max(0, b.run - dt * .8);
      if (b.pause > 0) b.pause -= dt;
      else {
        b.t += b.dir * (b.speed * (1 + b.run * 5)) * dt / w;
        if (b.t > 1 || b.t < 0) { b.t = clamp(b.t, 0, 1); b.dir *= -1; if (!b.run) b.pause = .6 + Math.random() * 1.6; }
        if (Math.random() < dt * .25 && !b.run) b.pause = .4 + Math.random() * 1.5;
      }
    }
    const walking = !reduce && b.pause <= 0;
    b.el.classList.toggle('walk', walking); b.el.classList.toggle('fast', b.run > .2);
    b.el.style.transform = `translate(${x}px,${y}px) scaleX(${b.dir})`;
  }
}

/* ---------- 3. headings squeeze under the cursor ---------- */
const squeezy = () => $$('.title .ch, h2 .ch');
let chars = [];
if (fine && !reduce) {
  addEventListener('load', () => { chars = squeezy(); });
  setTimeout(() => { chars = squeezy(); }, 800);
}
function squeeze() {
  if (!chars.length || performance.now() - P.moved > 1500) return;
  for (const c of chars) {
    const r = c.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const d = Math.hypot(P.x - (r.left + r.width / 2), P.y - (r.top + r.height / 2));
    const k = clamp(1 - d / 260, 0, 1);
    if (c._base === undefined) c._base = c.closest('.title') ? 150 : 130;
    const w = c._base - k * (c._base - 62), g = 800 + k * 100;
    const v = k < .02 ? '' : `"wdth" ${w.toFixed(0)}, "wght" ${g.toFixed(0)}`;
    if (c._v !== v) { c._v = v; c.style.fontVariationSettings = v; c.style.color = k > .5 ? 'var(--jelly)' : ''; }
  }
}

/* ---------- 4. job titles glitch, then resolve ---------- */
const GLYPHS = '#%&@$!?<>/\\=+*01';
function glitch(el) {
  const node = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!node || el._g) return;
  const txt = node.textContent; el._g = true; let f = 0;
  const step = () => {
    f++;
    node.textContent = [...txt].map((c, i) => c === ' ' || i < f * 1.2 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
    if (f * 1.2 < txt.length) setTimeout(step, 28); else { node.textContent = txt; el._g = false; }
  };
  step();
}
if (!reduce) $$('.copy h3').forEach(h => { h.addEventListener('pointerenter', () => glitch(h)); });

/* ---------- 5. experience bullets: a test run that passes as you read ---------- */
$$('.job ul').forEach(ul => {
  const items = $$('li', ul); if (!items.length) return;
  const run = document.createElement('p'); run.className = 'testrun';
  run.innerHTML = `<span class="tr-bar"><i></i></span><span class="tr-txt">Test run 0/${items.length} passed</span>`;
  ul.before(run);
  const bar = $('i', run), txt = $('.tr-txt', run);
  let n = 0;
  const pass = li => { if (li.classList.contains('pass')) return; li.classList.add('pass'); n++; bar.style.width = (n / items.length * 100) + '%'; txt.textContent = `Test run ${n}/${items.length} passed`; if (n === items.length) { run.classList.add('done'); kick(.15); } };
  if (reduce || !('IntersectionObserver' in window)) { items.forEach(pass); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => pass(e.target), 120); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30% 0px' });
  items.forEach(li => io.observe(li));
});

/* ---------- 6. cards tilt, with a glare ---------- */
if (fine && !reduce) {
  $$('.media, .cert, .tkc, .stats div, .win').forEach(el => {
    el.classList.add('tilt');
    const max = el.matches('.win') ? 4 : 9;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', ((.5 - y) * max).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - .5) * max).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    });
    el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- 7. buttons pull toward the cursor ---------- */
  $$('.bigbtn, .ghostbtn, .chip, .navcta, .pausebtn, .hud').forEach(el => {
    el.classList.add('mag');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.setProperty('--tx', (dx * 12).toFixed(1) + 'px'); el.style.setProperty('--ty', (dy * 10).toFixed(1) + 'px');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--tx', '0px'); el.style.setProperty('--ty', '0px'); });
  });
}

/* ---------- 8. hero art shifts in depth with the mouse ---------- */
const art = $('.hero-art'); let ax = 0, ay = 0;
function depth() {
  if (!art || reduce || !fine) return;
  const tx = (P.x / innerWidth - .5) * -30, ty = (P.y / innerHeight - .5) * -18;
  if (P.x < -1e3) return;
  ax += (tx - ax) * .06; ay += (ty - ay) * .06;
  art.style.translate = `${ax.toFixed(1)}px ${ay.toFixed(1)}px`;
}

let last = performance.now();
ticker(() => { const now = performance.now(), dt = Math.min((now - last) / 1000, .05); last = now; placeBugs(dt); squeeze(); depth(); });
})();
