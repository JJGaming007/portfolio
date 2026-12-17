/* Witnesses: original jelly characters, one per game section, who pop up beside the key art and
   tell short, made-up bug stories. Their bodies are soft: a ring of springs you can poke, drag and squish. */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* cast: original designs that only borrow each game's colours and mood */
const CAST = {
  sarge: {
    name: 'Sarge', role: 'squad jelly, battle royale division',
    c: ['#ffb36b', '#ff7a2f', '#c2410c'], rx: 66, ry: 56,
    top: `<path d="M44 74 Q100 10 156 74 L150 82 Q100 58 50 82 Z" fill="#3b3f2a"/><rect x="58" y="72" width="84" height="9" rx="4" fill="#5c6340"/><circle cx="132" cy="50" r="4" fill="#ff7a2f"/>`,
    lines: [
      'My parachute opened after I landed. He filed it, the devs fixed it. Now I float first, then land. Like a normal jelly.',
      'I spent a whole match stuck inside a rock. He reproduced it five times, wrote the steps, and got me out. I still miss the rock.',
      'My victory dance played at the START of the match. Confident, sure. He caught it before release.',
      'Every footstep of mine sounded like a door opening. He noticed. Nobody else noticed. Spooky guy.',
    ],
  },
  hatch: {
    name: 'Hatch', role: 'egg jelly, merge puzzle department',
    c: ['#e3c8ff', '#b07aff', '#6d3fd1'], rx: 56, ry: 64, egg: true,
    top: `<path d="M48 78 L60 62 L70 74 L82 52 L94 70 L104 48 L116 68 L128 54 L138 72 L152 64 L150 80 Q100 70 48 80 Z" fill="#f7f1e6" stroke="#d9cfbf" stroke-width="2"/>`,
    lines: [
      'I merged five eggs and got four eggs. He counted. Twice. Then the devs counted. Now five is five.',
      'The event timer said I would hatch in minus two days. He caught it before anyone time-travelled.',
      'The same offer popped up twice in a row. I bought nothing, twice. He made sure it only shows once now.',
      'I got merged into a rock. Not a dragon. A rock. He wrote it up with a video. I am an egg again, thank you.',
    ],
  },
  bounce: {
    name: 'Bounce', role: 'party jelly, knockout league',
    c: ['#9be6ff', '#36c5ff', '#0b7fb3'], rx: 62, ry: 58, feet: true,
    top: `<path d="M44 84 Q100 62 156 84 L156 96 Q100 74 44 96 Z" fill="#ff4d6d"/><path d="M150 86 l16 -10 l-2 16 Z" fill="#ff4d6d"/>`,
    lines: [
      'My hand fell through the floor at the finish line. He found it, wrote the steps, and the devs glued it back on.',
      'I fell off the map and kept falling. Forever. He found the floor that was not there.',
      'My crown loaded as a tiny grey cube. He reported it with a screenshot. Crown is back. Very shiny.',
      'Every time I jumped, the music stopped. He jumped 200 times to prove it. Legend.',
    ],
  },
  sunny: {
    name: 'Sunny', role: 'sun jelly, daily puzzle shift',
    c: ['#fff0a8', '#ffcf4a', '#e09b00'], rx: 58, ry: 58, rays: true,
    top: '',
    lines: [
      'I set at noon once. He tested on a pile of phones until I learned to tell time.',
      'Tomorrow\'s puzzle showed up today. Spoilers! He shut that down fast.',
      'On one small phone my buttons hid behind the screen edge. He found that phone. He always finds that phone.',
    ],
  },
};

const N = 18;
function blob(el) {
  const k = el.dataset.w, C = CAST[k]; if (!C) return;
  const id = 'w' + Math.random().toString(36).slice(2, 7);
  const cx = 100, cy = 120;
  el.innerHTML = `
    <div class="w-bubble" role="status" aria-live="polite"><b>${C.name}</b><span class="w-role">${C.role}</span><p class="w-text"></p><span class="w-hint">Tap ${C.name} for another story</span></div>
    <button class="w-char" type="button" aria-label="${C.name}, an original jelly character. Tell another story">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <radialGradient id="${id}g" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${C.c[0]}"/><stop offset=".55" stop-color="${C.c[1]}"/><stop offset="1" stop-color="${C.c[2]}"/></radialGradient>
          <radialGradient id="${id}s" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        </defs>
        <ellipse class="w-shadow" cx="100" cy="184" rx="62" ry="9" fill="url(#${id}s)"/>
        <g class="w-rays"></g>
        <g class="w-feet"></g>
        <path class="w-body" fill="url(#${id}g)" fill-opacity=".94"/>
        <path class="w-rim" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
        <g class="w-face">
          <ellipse class="w-gloss" cx="74" cy="92" rx="16" ry="9" fill="#fff" opacity=".55" transform="rotate(-25 74 92)"/>
          <g class="w-eyes">
            <g class="w-eye" transform="translate(82 116)"><ellipse rx="11" ry="13" fill="#fff"/><circle class="w-pupil" r="6" fill="#16121c"/><circle class="w-glint" r="2.2" cx="-2" cy="-3" fill="#fff"/></g>
            <g class="w-eye" transform="translate(118 116)"><ellipse rx="11" ry="13" fill="#fff"/><circle class="w-pupil" r="6" fill="#16121c"/><circle class="w-glint" r="2.2" cx="-2" cy="-3" fill="#fff"/></g>
          </g>
          <ellipse cx="68" cy="134" rx="8" ry="4.5" fill="#ff5e8a" opacity=".35"/><ellipse cx="132" cy="134" rx="8" ry="4.5" fill="#ff5e8a" opacity=".35"/>
          <path class="w-mouth" fill="#3a1020"/>
          <g class="w-top">${C.top}</g>
        </g>
      </svg>
    </button>`;
  const btn = el.querySelector('.w-char'), svg = btn.querySelector('svg');
  const body = svg.querySelector('.w-body'), rim = svg.querySelector('.w-rim'), face = svg.querySelector('.w-face');
  const mouth = svg.querySelector('.w-mouth'), pupils = [...svg.querySelectorAll('.w-pupil')], eyes = [...svg.querySelectorAll('.w-eye ellipse')];
  const raysG = svg.querySelector('.w-rays'), feetG = svg.querySelector('.w-feet'), shadow = svg.querySelector('.w-shadow');
  const text = el.querySelector('.w-text'), bubble = el.querySelector('.w-bubble');
  if (C.rays) for (let i = 0; i < 12; i++) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M-7 0 L0 -18 L7 0 Z'); p.setAttribute('fill', C.c[1]); raysG.appendChild(p); }
  if (C.feet) for (const s of [-1, 1]) { const f = document.createElementNS(NS, 'ellipse'); f.setAttribute('rx', 17); f.setAttribute('ry', 8); f.setAttribute('fill', '#f1ede4'); f.dataset.s = s; feetG.appendChild(f); }

  /* soft body: radius per point, with springs */
  const r = new Float32Array(N).fill(1), v = new Float32Array(N);
  const st = { x: 0, y: 160, vx: 0, vy: 0, sx: 1, sy: 1, vs: 0, look: [0, 0], talk: 0, blink: 0, in: false, drag: null, t: 0 };
  const base = a => { const ry = C.egg && Math.sin(a) < 0 ? C.ry * 1.08 : C.ry; return [Math.cos(a) * C.rx, Math.sin(a) * ry]; };

  function path() {
    const pts = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 - Math.PI / 2;
      let [px, py] = base(a);
      px *= r[i] * st.sx; py *= r[i] * st.sy;
      if (py > C.ry * .78 * st.sy) py = C.ry * .78 * st.sy + (py - C.ry * .78 * st.sy) * .35; // flat-ish bottom: it sits
      pts.push([cx + st.x + px, cy + st.y + py - (st.sy - 1) * C.ry * .6]);
    }
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < N; i++) {
      const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }
  const kick = (amt, at = null) => {
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 - Math.PI / 2;
      const w = at == null ? 1 : Math.max(0, Math.cos(a - at)) ** 3;
      v[i] += (at == null ? (Math.random() - .5) * amt : -amt * w);
    }
  };

  /* pointer: eyes follow, pokes dent the body, drags stretch it */
  const local = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 200, (e.clientY - b.top) / b.height * 200]; };
  addEventListener('pointermove', e => {
    const [x, y] = local(e);
    st.look = [clamp((x - 100) / 120, -1, 1), clamp((y - 116) / 120, -1, 1)];
    if (st.drag) { st.x = clamp(x - st.drag[0], -40, 40) * .6; st.y = clamp(y - st.drag[1], -40, 30) * .6; st.sx = 1 + Math.abs(st.x) / 90; st.sy = 1 + Math.max(-st.y, 0) / 70 - Math.max(st.y, 0) / 120; }
  }, { passive: true });
  btn.addEventListener('pointerenter', e => { const [x, y] = local(e); kick(.12, Math.atan2(y - cy, x - cx)); });
  btn.addEventListener('pointerdown', e => { const [x, y] = local(e); st.drag = [x, y]; st.downAt = performance.now(); btn.setPointerCapture?.(e.pointerId); });
  const release = () => { if (!st.drag) return; st.drag = null; st.vs = (st.sy - 1) * -18; kick(.25); };
  btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
  btn.addEventListener('click', () => { st.vs -= 5; kick(.3); next(); window.jellyKick && window.jellyKick(.15); });

  /* stories: typed out, the mouth moves while text appears */
  let line = Math.floor(Math.random() * C.lines.length), typing = 0;
  function say(s) {
    clearInterval(typing);
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
    if (reduce) { text.textContent = s; return; }
    let i = 0; text.textContent = '';
    typing = setInterval(() => {
      i += 1 + (s[i] === ' ' ? 1 : 0); text.textContent = s.slice(0, i); st.talk = 1;
      if (i >= s.length) { clearInterval(typing); st.talk = 0; }
    }, 28);
  }
  function next() { line = (line + 1) % C.lines.length; say(C.lines[line]); }

  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !st.in) { st.in = true; el.classList.add('in'); st.vy = -10; kick(.4); setTimeout(() => say(C.lines[line]), reduce ? 0 : 500); }
  }), { threshold: .35 }).observe(el);

  /* loop: only while on screen */
  let on = false, raf = 0, last = performance.now();
  new IntersectionObserver(es => { on = es[0].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(el);
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now; st.t += dt;
    for (let i = 0; i < N; i++) {
      const l = r[(i - 1 + N) % N], rr = r[(i + 1) % N];
      v[i] += ((1 - r[i]) * 140 + (l + rr - 2 * r[i]) * 60) * dt;
      v[i] *= Math.exp(-5 * dt); r[i] += v[i] * dt;
    }
    if (!st.drag) {
      const ty = st.in ? 0 : 160;
      st.vx += -st.x * 120 * dt; st.vy += (ty - st.y) * 120 * dt;
      st.vx *= Math.exp(-9 * dt); st.vy *= Math.exp(-9 * dt);
      st.x += st.vx * dt * 10; st.y += st.vy * dt * 10;
      const breathe = reduce ? 0 : Math.sin(st.t * 2.4) * .025 + (st.talk ? Math.sin(st.t * 22) * .03 : 0);
      st.vs += ((1 + breathe) - st.sy) * 160 * dt; st.vs *= Math.exp(-6 * dt); st.sy += st.vs * dt;
      st.sx = 1 - (st.sy - 1) * .7;
      if (!reduce && Math.random() < dt * .25) kick(.06);
    }
    body.setAttribute('d', path()); rim.setAttribute('d', body.getAttribute('d'));
    const fy = st.y - (st.sy - 1) * C.ry * .9;
    face.setAttribute('transform', `translate(${st.x * 1.05} ${fy}) translate(100 120) scale(${st.sx} ${st.sy}) translate(-100 -120)`);
    pupils.forEach(p => p.setAttribute('transform', `translate(${st.look[0] * 4.5} ${st.look[1] * 5})`));
    st.blink = (st.t % 4.1) < .12 ? .1 : 1;
    eyes.forEach(e => e.setAttribute('ry', 13 * st.blink));
    const open = st.talk ? 3 + Math.abs(Math.sin(st.t * 18)) * 8 : 2;
    mouth.setAttribute('d', `M88 ${140} Q100 ${146 + open} 112 140 Q100 ${144} 88 140 Z`);
    shadow.setAttribute('rx', 62 * st.sx * (1 - Math.min(Math.abs(st.y) / 200, .5)));
    if (C.rays) [...raysG.children].forEach((p, i) => { const a = i / 12 * Math.PI * 2 + st.t * .4, R = C.rx * st.sx + 14 + Math.sin(st.t * 3 + i) * 3; p.setAttribute('transform', `translate(${cx + st.x + Math.cos(a) * R} ${cy + fy + Math.sin(a) * R}) rotate(${a * 180 / Math.PI + 90})`); });
    if (C.feet) [...feetG.children].forEach(f => { const s = +f.dataset.s; f.setAttribute('cx', cx + st.x * .5 + s * 30); f.setAttribute('cy', cy + C.ry * .8 + Math.max(st.y, 0) * .3 + (st.talk ? Math.abs(Math.sin(st.t * 9 + s)) * -4 : 0)); });
    raf = on ? requestAnimationFrame(frame) : 0;
  }
  body.setAttribute('d', path()); rim.setAttribute('d', body.getAttribute('d'));
}
document.querySelectorAll('.witness[data-w]').forEach(blob);
}
