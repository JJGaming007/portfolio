/* Jelly renderer: one WebGL pass that ray-marches a glossy jelly body (signed distance fields that blend
   into each other), the drops that come off it, and their eyes. No library. Falls back to a flat 2D canvas. */
(() => {
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const FRAG = `
precision highp float;
uniform vec2 uRes;uniform float uUnit,uT,uA,uB,uMix,uMinS,uN,uStrandR,uGlow;
uniform vec4 uMain,uStrand,uEye;uniform vec3 uCol,uEyeOff;uniform mat3 uM;
uniform vec4 uDrop[12];uniform vec4 uDropC[12];

float smin(float a,float b,float k){if(k<=0.)return min(a,b);float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdStar(vec2 p,float r,float rf){
  const vec2 k1=vec2(.809016994375,-.587785252292);vec2 k2=vec2(-k1.x,k1.y);
  p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;
  vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);
  return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float extrude(float d2,float z,float h){vec2 w=vec2(d2,abs(z)-h);return min(max(w.x,w.y),0.)+length(max(w,0.));}

float shape(float id,vec3 q){
  if(id<.5){return sdEll(q,vec3(1.,1.03,.9));}
  if(id<1.5){return extrude(sdStar(q.xy,.92,.52),q.z,.16)-.2;}
  if(id<2.5){float b=sdBox(q-vec3(0,.12,0),vec3(.95,.4,.34),.32);
    float g=min(sdEll(q-vec3(-.6,-.3,0),vec3(.42,.52,.34)),sdEll(q-vec3(.6,-.3,0),vec3(.42,.52,.34)));
    float d=smin(b,g,.3);
    float k=min(length(q-vec3(-.56,.16,.3))-.11,length(q-vec3(.56,.2,.3))-.1);return smin(d,k,.08);}
  if(id<3.5){float s=1.+.17*q.y;return sdEll(vec3(q.x*s,q.y+.02,q.z*s),vec3(.76,1.02,.76));}
  if(id<4.5){vec3 a=vec3(abs(q.x),q.yz);float b=sdBox(q-vec3(0,-.42,0),vec3(.9,.32,.42),.2);
    float s=min(sdCap(a,vec3(.6,-.25,0),vec3(.8,.52,0),.16),sdCap(q,vec3(0,-.25,0),vec3(0,.74,0),.17));
    float t=min(length(a-vec3(.8,.56,0))-.2,length(q-vec3(0,.8,0))-.21);return smin(smin(b,s,.22),t,.1);}
  if(id<5.5){float c=length(q)-.7;float sec=6.2831853/8.;float an=atan(q.y,q.x)+uT*.35;an=mod(an+sec*.5,sec)-sec*.5;
    vec2 rp=length(q.xy)*vec2(cos(an),sin(an));float r=length(vec3(rp.x-clamp(rp.x,.86,1.12),rp.y,q.z))-.12;return smin(c,r,.14);}
  if(id<6.5){vec3 c=q-vec3(-.14,.14,0);float ring=length(vec2(length(c.xy)-.56,c.z))-.15;
    vec2 w=vec2(length(c.xy)-.5,abs(c.z)-.04);float lens=min(max(w.x,w.y),0.)+length(max(w,0.))-.02;
    float h=sdCap(q,vec3(.3,-.3,0),vec3(.86,-.86,0),.16);return smin(min(ring,lens),h,.12);}
  if(id<7.5){vec3 a=vec3(abs(q.x),q.yz);float b=sdEll(q-vec3(0,-.18,0),vec3(.68,.8,.55));float h=length(q-vec3(0,.7,0))-.42;
    float l=min(sdCap(a,vec3(.5,-.45,0),vec3(1.,-.78,0),.075),min(sdCap(a,vec3(.55,-.12,0),vec3(1.05,-.18,0),.075),sdCap(a,vec3(.5,.2,0),vec3(.98,.42,0),.075)));
    float n=min(sdCap(a,vec3(.16,1.,0),vec3(.36,1.34,0),.06),length(a-vec3(.38,1.38,0))-.1);
    return smin(smin(smin(b,h,.12),l,.08),n,.06);}
  if(id<8.5){float c=.7071;vec3 r=vec3(c*q.x+c*q.z,q.y,-c*q.x+c*q.z);float bd=sdBox(r-vec3(0,.36,0),vec3(.92,.06,.92),.05);
    float s=sdEll(q-vec3(0,-.14,0),vec3(.6,.52,.58));float t=min(sdCap(q,vec3(0,.44,0),vec3(.72,.44,.3),.045),sdCap(q,vec3(.72,.44,.3),vec3(.76,-.12,.32),.045));
    t=min(t,length(q-vec3(.76,-.16,.32))-.1);return smin(smin(bd,s,.12),t,.05);}
  if(id<9.5){float h=sdCap(q,vec3(-.78,-.78,0),vec3(.2,.2,0),.19);vec3 c=q-vec3(.42,.42,0);float hd=max(length(c)-.52,abs(q.z)-.26)-.02;
    vec3 j=c-vec3(.24,.24,0);float s=.7071;vec2 jr=vec2(s*j.x+s*j.y,-s*j.x+s*j.y);float jaw=max(abs(jr.x)-.36,abs(jr.y)-.17);
    return smin(max(hd,-jaw),h,.12);}
  if(id<10.5){float w=sdBox(q,vec3(1.04,.78,.18),.17);float bar=sdBox(q-vec3(0,.55,.16),vec3(.92,.11,.05),.05);return smin(w,bar,.05);}
  if(id<11.5){float s=length(q)-.8;float e=length(vec2(length(q.xz)-.84,q.y))-.06;float m=length(vec2(length(q.yz)-.84,q.x))-.05;
    return smin(s,min(e,m),.05);}
  if(id<12.5){float b=sdBox(q,vec3(1.04,.72,.2),.15);vec3 a=vec3(abs(q.x),q.yz);float f=sdCap(a,vec3(.86,.52,.2),vec3(0,-.06,.23),.06);return smin(b,f,.06);}
  return smin(sdBox(q,vec3(.6,1.06,.14),.17),length(q-vec3(0,.86,.15))-.05,.04);
}

float mainD(vec3 p){
  float r=uMain.w;if(r<1e-4)return 1e3;
  vec3 q=uM*((p-vec3(uMain.xy,0.))/r);
  float a=shape(uA,q);float d=uMix>.001?mix(a,shape(uB,q),uMix):a;
  d+=.012*sin(q.x*6.+uT*2.1)*sin(q.y*5.-uT*1.6)*sin(q.z*4.+uT);
  return d*r*uMinS;
}
float dropD(vec3 p,vec4 d){return length(p-vec3(d.xy,0.))-d.z;}
float mapD(vec3 p){
  float d=mainD(p);
  for(int i=0;i<12;i++){if(float(i)>=uN)break;vec4 dr=uDrop[i];if(dr.z>1e-4)d=smin(d,dropD(p,dr),dr.w);}
  if(uStrandR>0.)d=smin(d,sdCap(p,vec3(uStrand.xy,0.),vec3(uStrand.zw,0.),uStrandR),uStrandR*2.5);
  return d;
}
vec3 matCol(vec3 p){
  float dm=max(mainD(p),0.)+.004;if(uStrandR>0.)dm=min(dm,max(sdCap(p,vec3(uStrand.xy,0.),vec3(uStrand.zw,0.),uStrandR),0.)+.004);
  float w=1./(dm*dm);vec3 c=uCol*w;float ws=w;
  for(int i=0;i<12;i++){if(float(i)>=uN)break;vec4 dr=uDrop[i];if(dr.z<1e-4)continue;float d=max(dropD(p,dr),0.)+.004;float wi=1./(d*d);c+=uDropC[i].rgb*wi;ws+=wi;}
  return c/ws;
}
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1);float h=.0015;
  return normalize(k.xyy*mapD(p+k.xyy*h)+k.yyx*mapD(p+k.yyx*h)+k.yxy*mapD(p+k.yxy*h)+k.xxx*mapD(p+k.xxx*h));}

vec3 shade(vec3 n,vec3 base){
  /* molten glass on a dark stage: deep body, light through the middle, a hot rim and a sharp studio highlight */
  vec3 L=normalize(vec3(-.45,.65,.6));float dif=clamp(dot(n,L),0.,1.);float fre=pow(1.-clamp(n.z,0.,1.),2.2);
  vec3 c=base*(.32+.5*dif);
  c+=base*.55*pow(clamp(n.z,0.,1.),3.)*smoothstep(.6,-.4,n.y);
  vec3 hot=mix(base,vec3(1.,.95,.85),.45);
  c=mix(c,hot,pow(fre,2.)*.75);
  vec3 r=reflect(vec3(0,0,-1),n);c+=vec3(1.)*smoothstep(.15,.9,r.y)*fre*.25;
  float sp=pow(clamp(dot(n,normalize(L+vec3(0,0,1))),0.,1.),90.);c+=sp*1.1;
  float band=smoothstep(.965,.99,dot(n,normalize(vec3(-.32,.72,.62))));c=mix(c,vec3(1),band*.7);
  return c;
}
float eyesMask(vec2 q,float px,out float hi){
  hi=0.;float m=0.;float open=uEye.z;
  for(int s=0;s<2;s++){
    vec2 e=q-vec2(s==0?-.36:.36,0.)-uEye.xy*vec2(.08,.07);
    float d;
    if(uEye.w>.5){d=abs(length(e-vec2(0.,-.12))-.17)-.045;d=max(d,-(e.y+.07));}
    else if(open<.18){d=length(vec2(e.x-clamp(e.x,-.13,.13),e.y))-.04;}
    else{vec2 rr=vec2(.155,.21*open);d=(length(e/rr)-1.)*min(rr.x,rr.y);
      vec2 h=e-vec2(-.05,.07*open);hi=max(hi,1.-smoothstep(.052-px,.052+px,length(h)));}
    m=max(m,1.-smoothstep(-px,px,d));
  }
  return m;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uUnit;
  float b=uMain.w>1e-4?length(p-uMain.xy)-uMain.w*1.7:1e3;
  for(int i=0;i<12;i++){if(float(i)>=uN)break;vec4 dr=uDrop[i];if(dr.z>1e-4)b=min(b,length(p-dr.xy)-dr.z*1.4);}
  if(uStrandR>0.)b=min(b,sdCap(vec3(p,0.),vec3(uStrand.xy,0.),vec3(uStrand.zw,0.),uStrandR));
  if(b>.42){gl_FragColor=vec4(0.);return;}
  float px=1./uUnit;
  float zs=uMain.w*1.6+.1;float t=0.,md=1e3,tm=0.;
  for(int i=0;i<64;i++){vec3 pos=vec3(p,zs-t);float d=mapD(pos);if(d<md){md=d;tm=t;}if(d<.0006)break;t+=d*.9;if(t>zs*2.)break;}
  float d0=mapD(vec3(p,0.));
  vec4 o=vec4(0.);
  if(d0>0.){vec3 gc=matCol(vec3(p,0.));float ga=uGlow*.34*exp(-d0*8.)*smoothstep(.42,.12,b);o=vec4(gc*ga,ga);}
  float cover=1.-smoothstep(0.,px*1.3,md);
  if(cover>0.){
    vec3 pos=vec3(p,zs-tm);vec3 n=nrm(pos);vec3 base=matCol(pos);vec3 c=shade(n,base);
    float dm=mainD(pos);float best=dm;vec2 ec=uMain.xy+uEyeOff.xy;float es=uEyeOff.z;float ok=1.;
    for(int i=0;i<12;i++){if(float(i)>=uN)break;vec4 dr=uDrop[i];if(dr.z<1e-4)continue;float d=dropD(pos,dr);
      if(d<best){best=d;ec=dr.xy+vec2(0.,dr.z*.08);es=dr.z*.62;ok=uDropC[i].a;}}
    if(ok>.5&&n.z>.15&&es>0.){float hi;float m=eyesMask((p-ec)/es,px/es*1.2,hi);c=mix(c,vec3(.09,.02,.06),m);c=mix(c,vec3(1.),hi*m);}
    o=mix(o,vec4(c,1.),cover);
  }
  gl_FragColor=o;
}`;

function gl(canvas) {
  const g = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!g) return null;
  const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(s)); return null; } return s; };
  const vs = sh(g.VERTEX_SHADER, VERT), fs = sh(g.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const pr = g.createProgram(); g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
  g.useProgram(pr);
  const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const al = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(al); g.vertexAttribPointer(al, 2, g.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uUnit', 'uT', 'uA', 'uB', 'uMix', 'uMinS', 'uN', 'uStrandR', 'uGlow', 'uMain', 'uStrand', 'uEye', 'uCol', 'uEyeOff', 'uM', 'uDrop', 'uDropC'].forEach(n => U[n] = g.getUniformLocation(pr, n));
  g.clearColor(0, 0, 0, 0);
  const drops = new Float32Array(48), dropsC = new Float32Array(48);
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  return {
    kind: 'gl',
    get lost() { return lost; },
    draw(s, W, H) {
      const bw = canvas.width, bh = canvas.height, unit = bh / 2;
      const wx = x => (x - W / 2) / (H / 2), wy = y => -(y - H / 2) / (H / 2), wl = l => l / (H / 2);
      g.viewport(0, 0, bw, bh); g.clear(g.COLOR_BUFFER_BIT);
      g.uniform2f(U.uRes, bw, bh); g.uniform1f(U.uUnit, unit); g.uniform1f(U.uT, s.t);
      g.uniform1f(U.uA, s.a); g.uniform1f(U.uB, s.b); g.uniform1f(U.uMix, s.mix); g.uniform1f(U.uMinS, s.minS);
      g.uniform4f(U.uMain, wx(s.x), wy(s.y), 0, wl(s.r)); g.uniform3fv(U.uCol, s.col); g.uniformMatrix3fv(U.uM, false, s.M);
      g.uniform3f(U.uEyeOff, wl(s.eyeOff[0]), -wl(s.eyeOff[1]), wl(s.eyeOff[2]));
      g.uniform4fv(U.uEye, s.eye); g.uniform1f(U.uGlow, s.glow);
      const n = Math.min(12, s.drops.length);
      drops.fill(0); dropsC.fill(0);
      for (let i = 0; i < n; i++) { const d = s.drops[i]; drops.set([wx(d.x), wy(d.y), wl(d.r), wl(d.k)], i * 4); dropsC.set([d.col[0], d.col[1], d.col[2], d.eyes ? 1 : 0], i * 4); }
      g.uniform4fv(U.uDrop, drops); g.uniform4fv(U.uDropC, dropsC); g.uniform1f(U.uN, n);
      const st = s.strand; g.uniform4f(U.uStrand, wx(st.ax), wy(st.ay), wx(st.bx), wy(st.by)); g.uniform1f(U.uStrandR, wl(st.r));
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
  };
}

/* fallback: flat circles with a highlight and eyes */
function flat(canvas) {
  const c = canvas.getContext('2d'); if (!c) return null;
  const rgb = a => `rgb(${a.map(v => Math.round(Math.min(1, v) * 255)).join(',')})`;
  const ball = (x, y, r, col, eyes, eye, k) => {
    const g = c.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, rgb(col.map(v => v * 1.25))); g.addColorStop(1, rgb(col.map(v => v * .75)));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - r * .3, y - r * .55, r * .3, r * .1, -.3, 0, 7); c.fill();
    if (!eyes) return;
    c.fillStyle = '#17040e';
    for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(x + sx * r * .21 * k + eye[0] * r * .05, y - eye[1] * r * .05, r * .075 * k, Math.max(r * .1 * eye[2] * k, 1.5), 0, 0, 7); c.fill(); }
  };
  return {
    kind: '2d', lost: false,
    draw(s, W, H) {
      const sc = canvas.width / W; c.setTransform(sc, 0, 0, sc, 0, 0); c.clearRect(0, 0, W, H);
      for (const d of s.drops) if (d.r > .5) ball(d.x, d.y, d.r, d.col, d.eyes, s.eye, 1);
      if (s.strand.r > .5) { c.strokeStyle = rgb(s.col); c.lineWidth = s.strand.r * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.strand.ax, s.strand.ay); c.lineTo(s.strand.bx, s.strand.by); c.stroke(); }
      if (s.r > .5) ball(s.x, s.y, s.r, s.col, true, s.eye, 1.6);
    }
  };
}

window.JellyRenderer = canvas => {
  let r = null;
  try { r = gl(canvas); } catch (e) { r = null; }
  if (r) return r;
  /* a canvas keeps the first context type it was asked for, so the 2D fallback gets a fresh one */
  const c2 = canvas.cloneNode(false); canvas.replaceWith(c2);
  const f = flat(c2); if (f) f.canvas = c2;
  return f;
};
})();
