{
/* Sundial trailer: a 38-second scripted sequence drawn with DOM + SVG on a 1280x720 stage,
   scrubbable, with a Web Audio soundtrack scheduled against the timeline. */
const $=s=>document.querySelector(s);
const stage=$('#stage'),tv=$('#tv');
const DUR=38;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const k=(t,a,b)=>cl((t-a)/(b-a));
const eo=x=>1-(1-x)**3;
const back=x=>{const c=1.6;return x<=0?0:1+(c+1)*(x-1)**3+c*(x-1)**2};
const SC=[
  {n:'Sunrise',a:0,b:5,bg:'linear-gradient(#140c34,#3b1d86 60%,#8a4fd8)'},
  {n:'Three a day',a:5,b:10,bg:'#7444d4'},
  {n:'Crowns',a:10,b:16,bg:'#8a5ce6'},
  {n:'Sun & Moon',a:16,b:21,bg:'#ff9600'},
  {n:'Thread',a:21,b:26,bg:'#1cb0f6'},
  {n:'Worlds',a:26,b:32,bg:'#8cc95a'},
  {n:'Get it',a:32,b:DUR,bg:'#7444d4'},
];
const sun=(cx,cy,r,col='#ffc21a')=>{let p='';for(let i=0;i<12;i++){const a=i*Math.PI/6,q=(R,d)=>`${(cx+Math.cos(a+d)*R).toFixed(1)},${(cy+Math.sin(a+d)*R).toFixed(1)}`;p+=`<polygon points="${q(r*1.25,-.13)} ${q(r*1.75,0)} ${q(r*1.25,.13)}" fill="#ffd65a"/>`}return`<g class="rot">${p}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/><ellipse cx="${cx-r*.35}" cy="${cy-r*.45}" rx="${r*.3}" ry="${r*.13}" fill="#fff" opacity=".5"/>`};

/* --- puzzle data --- */
const Q=[1,3,5,0,2,4,6];// crown column per row: valid, no two touching
const RC=['#ffb98a','#9fe39a','#c9b6ff','#ffd27a','#8fd3ff','#ff9fa8','#efe27a'];
const region=(r,c)=>{let bi=0,bd=99;Q.forEach((qc,qr)=>{const d=Math.abs(qr-r)+Math.abs(qc-c);if(d<bd){bd=d;bi=qr}});return bi};
const SM=['001101','110010','010110','101001','100110','011001'];// balanced, no three alike
const GIVEN=new Set([0,7,14,20,23,27,31,35]);
let order=[...Array(36).keys()].filter(i=>!GIVEN.has(i));
{let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]]}}
const TP=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)TP.push([r,r%2?4-c:c]);

/* --- build scenes --- */
const cell=(x,y,w,h,inner,cls='')=>`<div class="${cls}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">${inner}</div>`;
const H=(txt,x,y,size,extra='')=>`<div style="position:absolute;left:${x}px;top:${y}px;font:800 ${size}px/1 'Baloo 2',sans-serif;${extra}">${txt}</div>`;
let html='';
// 0 sunrise
html+=`<div class="sc" style="background:${SC[0].bg}">
<svg viewBox="0 0 1280 720" style="position:absolute;inset:0" data-r="stars">${Array.from({length:50},(_,i)=>`<circle cx="${(i*263)%1280}" cy="${(i*97)%380}" r="${1+(i%3)*.6}" fill="#fff" opacity=".7"/>`).join('')}</svg>
<svg viewBox="-200 -200 400 400" style="position:absolute;left:440px;top:60px;width:400px;height:400px;overflow:visible" data-r="sun">${sun(0,0,92)}</svg>
<svg viewBox="0 0 1280 720" style="position:absolute;inset:0"><path d="M0 560 C 260 500 420 540 640 560 S 1040 500 1280 540 V720 H0Z" fill="#2a1a5e"/><path d="M0 620 C 300 580 520 610 700 640 S 1080 590 1280 610 V720 H0Z" fill="#1d1246"/></svg>
${H('Sundial',0,430,150,'width:1280px;text-align:center;letter-spacing:-2px;text-shadow:0 8px 0 #2a1259')}
${H('Make a little room for logic.',0,600,40,'width:1280px;text-align:center;color:#ffe7a0')}
</div>`;
// 1 three a day
const EM=[['Crowns','#CE82FF','♛'],['Sun & Moon','#FF9600','☀'],['Thread','#1CB0F6','↝']];
html+=`<div class="sc" style="background:${SC[1].bg}">
${H('Three fresh puzzles.',0,90,88,'width:1280px;text-align:center')}${H('Every day.',0,190,88,'width:1280px;text-align:center;color:#ffc21a')}
${EM.map((e,i)=>cell(190+i*320,330,260,290,`<div style="width:100%;height:100%;background:#fff;border-radius:34px;box-shadow:0 12px 0 #3d1d8a;display:grid;justify-items:center;align-content:center;gap:20px"><div style="width:140px;height:140px;border-radius:36px;background:${e[1]};display:grid;place-items:center;font:90px/1 sans-serif;color:#16384b">${e[2]}</div><div style="font:800 40px/1 'Baloo 2';color:#16384b">${e[0].replace('&','&amp;')}</div></div>`,'em')).join('')}
</div>`;
// 2 crowns
let cg='';for(let r=0;r<7;r++)for(let c=0;c<7;c++)cg+=`<div class="cc" data-d="${r+c}" style="position:absolute;left:${c*60}px;top:${r*60}px;width:56px;height:56px;border-radius:10px;background:${RC[region(r,c)]}"></div>`;
Q.forEach((c,r)=>cg+=`<div class="cr" style="position:absolute;left:${c*60}px;top:${r*60-2}px;width:56px;height:56px;display:grid;place-items:center;font:44px/1 sans-serif;color:#16384b">♛</div>`);
html+=`<div class="sc" style="background:${SC[2].bg}">
${cell(130,130,456,456,`<div style="position:absolute;inset:0;background:#1d1a2e;border-radius:28px;border:8px solid #fff;box-shadow:0 12px 0 #4b2596"></div><div style="position:absolute;left:20px;top:20px">${cg}</div>`,'board')}
${H('Crowns',690,190,120,'')}
${H('A crown in every colour.<br>One per row and column.<br>No two touching.',694,340,40,'line-height:1.25;font-weight:700;color:#f3eaff')}
${cell(240,300,240,110,`<div style="width:100%;height:100%;border-radius:26px;background:#ffc21a;color:#16384b;display:grid;place-items:center;font:800 54px 'Baloo 2';box-shadow:0 8px 0 #d98c00">Solved!</div>`,'solved')}
</div>`;
// 3 sun & moon
let sg='';for(let i=0;i<36;i++){const r=Math.floor(i/6),c=i%6,v=SM[r][c]==='1';sg+=`<div style="position:absolute;left:${c*70}px;top:${r*70}px;width:64px;height:64px;border-radius:12px;background:${GIVEN.has(i)?'#ffe9c7':'#fff7ea'}"></div><div class="sm" data-i="${i}" style="position:absolute;left:${c*70}px;top:${r*70}px;width:64px;height:64px;display:grid;place-items:center">${v?`<svg viewBox="-20 -20 40 40" width="46" height="46">${sun(0,0,9).replace('class="rot"','')}</svg>`:`<svg viewBox="0 0 40 40" width="42" height="42"><path d="M24 5 A15 15 0 1 0 35 26 A12 12 0 0 1 24 5Z" fill="#5b6cff"/></svg>`}</div>`}
html+=`<div class="sc" style="background:${SC[3].bg}">
${H('Sun &amp; Moon',100,200,92,'color:#fff')}
${H('Balance the grid.<br>Three of each in every line.<br>Never three in a row.',114,340,40,'line-height:1.25;font-weight:700;color:#fff4e0')}
${cell(700,118,452,452,`<div style="position:absolute;inset:0;background:#7a3d00;border-radius:28px;border:8px solid #fff;box-shadow:0 12px 0 #b86400"></div><div style="position:absolute;left:20px;top:20px">${sg}</div>`)}
</div>`;
// 4 thread
const cx=(c)=>c*84+42+24,cy=(r)=>r*84+42+24;
let tg='';for(let r=0;r<5;r++)for(let c=0;c<5;c++)tg+=`<rect x="${c*84+28}" y="${r*84+28}" width="76" height="76" rx="12" fill="#e9f7ff"/>`;
const tpath=TP.map(([r,c],i)=>`${i?'L':'M'}${cx(c)} ${cy(r)}`).join(' ');
const nums=[0,6,12,18,24].map((p,i)=>`<g class="tn" data-p="${p}"><circle cx="${cx(TP[p][1])}" cy="${cy(TP[p][0])}" r="26" fill="#16384b"/><text x="${cx(TP[p][1])}" y="${cy(TP[p][0])+11}" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="32" fill="#fff">${i+1}</text></g>`).join('');
html+=`<div class="sc" style="background:${SC[4].bg}">
<svg viewBox="0 0 456 456" style="position:absolute;left:140px;top:130px;width:456px;height:456px;overflow:visible"><rect x="0" y="0" width="456" height="456" rx="28" fill="#0b5f8a" stroke="#fff" stroke-width="8"/><rect x="4" y="460" width="448" height="8" rx="4" fill="#0a6fa3"/>${tg}<path id="tline" d="${tpath}" fill="none" stroke="#ff9600" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>${nums}</svg>
${H('Thread',700,200,120)}
${H('Join the numbers in order.<br>One line through<br>every square.',704,350,40,'line-height:1.25;font-weight:700;color:#eaf8ff')}
</div>`;
// 5 worlds
const PH=[['map','Bright worlds to travel'],['league','A weekly league'],['hint','Hints that explain the move']];
html+=`<div class="sc" style="background:${SC[5].bg}">
${H('Endless levels, and a reason to come back.',0,48,54,'width:1280px;text-align:center;color:#16384b')}
${PH.map((p,i)=>cell(170+i*330,140,280,560,`<div style="width:206px;height:424px;margin:0 auto;border-radius:30px;border:8px solid #16384b;overflow:hidden;background:#000;box-shadow:0 10px 0 #4e8a2c"><img src="assets/sundial/${p[0]}.webp" alt="" style="width:100%;height:100%;object-fit:cover"></div><div style="margin-top:16px;text-align:center;font:800 26px/1.1 'Baloo 2';color:#16384b">${p[1]}</div>`,'ph')).join('')}
</div>`;
// 6 end card
html+=`<div class="sc" style="background:${SC[6].bg}">
<svg viewBox="0 0 1280 720" style="position:absolute;inset:0;opacity:.12">${Array.from({length:40},(_,i)=>`<text x="${(i%8)*170+30}" y="${Math.floor(i/8)*160+90}" font-size="60" fill="#fff">♛</text>`).join('')}</svg>
<img src="assets/sundial/sunny.png" alt="" data-r="sunny" style="position:absolute;left:520px;top:40px;width:240px;height:240px">
${H('Sundial',0,290,150,'width:1280px;text-align:center;text-shadow:0 8px 0 #3d1d8a')}
${H('Three fresh logic puzzles every day',0,450,42,'width:1280px;text-align:center;color:#f3eaff')}
${cell(440,512,400,90,`<div style="width:100%;height:100%;border-radius:24px;background:#ffc21a;color:#16384b;display:grid;place-items:center;font:800 36px 'Baloo 2';box-shadow:0 8px 0 #d98c00">Free on Google Play</div>`,'cta')}
${H('Built and tested by Jibin Jose',0,660,26,'width:1280px;text-align:center;color:#d9c8ff;font-weight:700')}
</div>`;
stage.innerHTML=html;

const scs=[...stage.querySelectorAll('.sc')];
scs.forEach(s=>{s.style.cssText+=';position:absolute;inset:0;overflow:hidden'});
const q=(i,s)=>scs[i].querySelector(s),qa=(i,s)=>[...scs[i].querySelectorAll(s)];
const S0={sun:q(0,'[data-r=sun]'),rot:q(0,'.rot'),stars:q(0,'[data-r=stars]'),title:scs[0].children[3],tag:scs[0].children[4]};
const S1={h1:scs[1].children[0],h2:scs[1].children[1],em:qa(1,'.em')};
const S2={board:q(2,'.board'),cells:qa(2,'.cc'),crowns:qa(2,'.cr'),solved:q(2,'.solved'),h:scs[2].children[1],p:scs[2].children[2]};
const S3={sm:qa(3,'.sm'),h:scs[3].children[0],p:scs[3].children[1]};
const tline=q(4,'#tline');const TL=tline.getTotalLength();tline.style.strokeDasharray=TL;
const S4={line:tline,nums:qa(4,'.tn'),h:scs[4].children[1],p:scs[4].children[2]};
const S5={h:scs[5].children[0],ph:qa(5,'.ph')};
const S6={sunny:q(6,'[data-r=sunny]'),title:scs[6].children[2],tag:scs[6].children[3],cta:q(6,'.cta'),by:scs[6].children[5]};
const tf=(e,o,x=0,y=0,s=1,r=0)=>{e.style.opacity=o;e.style.transform=`translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`};
const pop=(e,t,a,d=.45)=>{const p=k(t,a,a+d);tf(e,cl(p*3),0,0,back(p))};
const rise=(e,t,a,d=.6,dy=40)=>{const p=eo(k(t,a,a+d));tf(e,p,0,(1-p)*dy)};

function render(t){
  scs.forEach((s,i)=>{const c=SC[i];const vis=t>=c.a-(i?0:1)&&t<c.b+.5;s.style.display=vis?'block':'none';if(vis)s.style.opacity=i?eo(k(t,c.a,c.a+.5)):1});
  // 0
  const sp=eo(k(t,.2,2.6));S0.sun.style.transform=`translateY(${(1-sp)*420}px)`;S0.rot.setAttribute('transform',`rotate(${t*18})`);
  S0.stars.style.opacity=1-sp*.7;
  const tp=k(t,2.1,2.8);tf(S0.title,cl(tp*3),0,0,back(tp));rise(S0.tag,t,3.1);
  // 1
  rise(S1.h1,t,5.3,.6,30);rise(S1.h2,t,5.9,.6,30);S1.em.forEach((e,i)=>pop(e,t,6.5+i*.4,.5));
  // 2
  pop(S2.board,t,10.1,.5);rise(S2.h,t,10.4);rise(S2.p,t,10.8);
  S2.cells.forEach(c=>{const p=k(t,10.4+c.dataset.d*.07,10.7+c.dataset.d*.07);c.style.opacity=p;c.style.transform=`scale(${.4+.6*back(p)})`});
  S2.crowns.forEach((c,i)=>pop(c,t,11.8+i*.42,.35));
  {const p=k(t,14.9,15.3);tf(S2.solved,cl(p*3),0,0,back(p),-6)}
  // 3
  rise(S3.h,t,16.3);rise(S3.p,t,16.7);
  S3.sm.forEach(e=>{const i=+e.dataset.i;if(GIVEN.has(i)){e.style.opacity=1;e.style.transform='none';return}const p=k(t,16.9+order.indexOf(i)*.1,17.15+order.indexOf(i)*.1);tf(e,cl(p*3),0,0,back(p))});
  // 4
  rise(S4.h,t,21.3);rise(S4.p,t,21.7);
  const lp=k(t,21.8,25.2);S4.line.style.strokeDashoffset=TL*(1-lp);
  S4.nums.forEach(n=>{const at=21.8+(n.dataset.p/24)*3.4;const p=k(t,at-.25,at+.1);n.style.opacity=.55+.45*p});
  // 5
  rise(S5.h,t,26.2);S5.ph.forEach((e,i)=>{const p=eo(k(t,26.5+i*.35,27.3+i*.35));tf(e,p,0,(1-p)*260,1,(i-1)*(1-p)*8);e.style.transform+=` translateY(${Math.sin(t*1.6+i)*6}px)`});
  // 6
  {const p=k(t,32.2,32.9);tf(S6.sunny,cl(p*3),0,(1-back(p))*-120+Math.sin(t*2.4)*8,back(p),Math.sin(t*1.7)*5)}
  pop(S6.title,t,32.7,.5);rise(S6.tag,t,33.2);pop(S6.cta,t,33.7,.5);rise(S6.by,t,34.3);
}

/* --- chapters + controls --- */
const chap=$('#chapters');
chap.innerHTML=SC.map((s,i)=>`<li><button data-i="${i}">${s.n.replace('&','&amp;')}</button></li>`).join('');
const cbtn=[...chap.querySelectorAll('button')];
const seekEl=$('#tSeek'),timeEl=$('#tTime'),icon=$('#tIcon'),big=$('#bigPlay'),chip=$('#soundChip');
const fmt=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
let T=3.6,playing=false,t0=0,p0=0,raf=0,muted=false;
function ui(){
  seekEl.value=T;seekEl.style.setProperty('--p',T/DUR*100+'%');timeEl.textContent=`${fmt(T)} / ${fmt(DUR)}`;
  const ci=SC.findIndex(s=>T>=s.a&&T<s.b);cbtn.forEach((b,i)=>b.classList.toggle('on',i===(ci<0?SC.length-1:ci)));
  icon.setAttribute('d',playing?'M5 3h4v14H5zM11 3h4v14h-4z':'M6 3.5l11 6.5-11 6.5z');
  $('#tPlay').setAttribute('aria-label',playing?'Pause':'Play');
  $('#tWave').style.display=muted?'none':'';$('#tMute').setAttribute('aria-label',muted?'Sound off':'Sound on');
}
function frame(now){
  T=p0+(now-t0)/1000;
  if(T>=DUR){T=DUR;render(T);pause();big.querySelector('span').textContent='Replay';big.hidden=false;return}
  render(T);ui();audio.pump(T);raf=requestAnimationFrame(frame);
}
function play(){if(playing)return;if(T>=DUR-.05)T=0;playing=true;big.hidden=true;p0=T;t0=performance.now();audio.start(T);raf=requestAnimationFrame(frame);ui()}
function pause(){playing=false;cancelAnimationFrame(raf);audio.stop();ui()}
function seek(x){const was=playing;if(was)pause();T=cl(x,0,DUR);render(T);ui();if(was)play()}
big.onclick=e=>{e.stopPropagation();muted=false;chip.hidden=true;audio.unlock();play()};
$('#tPlay').onclick=()=>playing?pause():(audio.unlock(),play());
tv.onclick=e=>{if(e.target.closest('button'))return;playing?pause():(audio.unlock(),play())};
seekEl.oninput=()=>seek(+seekEl.value);
cbtn.forEach(b=>b.onclick=()=>{seek(SC[b.dataset.i].a+.01);if(!playing){audio.unlock();play()}});
$('#tMute').onclick=()=>{muted=!muted;if(!muted)audio.unlock();chip.hidden=true;audio.mute(muted);ui()};
chip.onclick=e=>{e.stopPropagation();muted=false;chip.hidden=true;audio.unlock();audio.mute(false);ui()};
$('#tFull').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await tv.requestFullscreen()}catch(e){}};
tv.addEventListener('keydown',e=>{if(e.key===' '||e.key==='k'){e.preventDefault();playing?pause():(audio.unlock(),play())}if(e.key==='ArrowRight'){e.preventDefault();seek(T+5)}if(e.key==='ArrowLeft'){e.preventDefault();seek(T-5)}});
const scaleRO=new ResizeObserver(()=>{stage.style.transform=`scale(${tv.clientWidth/1280})`});scaleRO.observe(tv);

/* --- soundtrack --- */
const audio=(()=>{
  let ctx=null,master=null,bus=null,next=0,EV=[];
  const f=n=>440*2**((n-69)/12);
  const CH=[[53,57,60,64],[55,59,62,67],[52,55,59,62],[57,60,64,69]];
  // build event list
  for(let bar=0;bar*2.4<34.4;bar++){const t=bar*2.4,c=CH[bar%4];EV.push({t,k:'pad',c,d:2.6});EV.push({t,k:'bass',n:c[0]-12,d:1.1});EV.push({t:t+1.2,k:'bass',n:c[0]-12,d:1.1});
    if(t>=2.4)for(let s=0;s<8;s++){const n=c[[0,1,2,3,2,1,3,2][s]]+12;EV.push({t:t+s*.3,k:'pluck',n,v:s%2?.06:.09})}
    if(t>=4.8)for(let s=0;s<8;s++)EV.push({t:t+s*.3+.15,k:'hat'})}
  [0,1,2,3,4,5,6].forEach(i=>EV.push({t:11.8+i*.42,k:'bell',n:[76,79,81,84,86,88,91][i]}));
  EV.push({t:14.9,k:'chord',c:[72,76,79,84]});
  order.forEach((i,j)=>{if(j%3===0)EV.push({t:16.9+j*.1,k:'tick'})});
  [0,6,12,18,24].forEach((p,i)=>EV.push({t:21.8+p/24*3.4,k:'bell',n:[72,74,76,79,81][i]}));
  [5,10,16,21,26,32].forEach(t=>EV.push({t:t-.35,k:'whoosh'}));
  EV.push({t:34.4,k:'pad',c:[48,55,60,64,67],d:3.4});EV.push({t:34.4,k:'chord',c:[72,76,79,84,88]});
  EV.sort((a,b)=>a.t-b.t);
  function voice(e,at){
    const o=(type,freq,g,a,d,dest=bus)=>{const os=ctx.createOscillator(),gn=ctx.createGain();os.type=type;os.frequency.value=freq;gn.gain.setValueAtTime(0,at);gn.gain.linearRampToValueAtTime(g,at+a);gn.gain.exponentialRampToValueAtTime(.0001,at+a+d);os.connect(gn).connect(dest);os.start(at);os.stop(at+a+d+.05)};
    if(e.k==='pad'){const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.connect(bus);e.c.forEach(n=>{o('triangle',f(n),.035,.5,e.d,lp);o('sawtooth',f(n)*1.004,.008,.6,e.d,lp)})}
    else if(e.k==='bass')o('sine',f(e.n),.18,.02,e.d);
    else if(e.k==='pluck')o('triangle',f(e.n),e.v,.005,.32);
    else if(e.k==='bell'){o('sine',f(e.n),.12,.005,.9);o('sine',f(e.n)*2.01,.04,.005,.5)}
    else if(e.k==='chord')e.c.forEach((n,i)=>{o('sine',f(n),.07,.01+i*.04,1.6);o('triangle',f(n)*2,.02,.01+i*.04,.9)});
    else if(e.k==='tick')o('square',1800+Math.random()*400,.015,.002,.05);
    else if(e.k==='hat'||e.k==='whoosh'){const len=e.k==='hat'?.05:.5;const b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ctx.createBufferSource();s.buffer=b;const fl=ctx.createBiquadFilter(),g=ctx.createGain();fl.type=e.k==='hat'?'highpass':'bandpass';fl.frequency.setValueAtTime(e.k==='hat'?8000:400,at);if(e.k==='whoosh')fl.frequency.exponentialRampToValueAtTime(3000,at+len);g.gain.setValueAtTime(e.k==='hat'?.025:0,at);if(e.k==='whoosh'){g.gain.linearRampToValueAtTime(.09,at+len*.8);g.gain.linearRampToValueAtTime(0,at+len)}else g.gain.exponentialRampToValueAtTime(.0001,at+len);s.connect(fl).connect(g).connect(bus);s.start(at)}
  }
  return{
    unlock(){if(muted)return;try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.8;master.connect(ctx.destination)}ctx.resume()}catch(e){ctx=null}},
    start(T){if(!ctx||muted)return;bus=ctx.createGain();bus.connect(master);next=EV.findIndex(e=>e.t>=T);if(next<0)next=EV.length;
      // catch a pad already sounding
      const prev=[...EV].reverse().find(e=>e.k==='pad'&&e.t<T&&e.t+e.d>T);if(prev)voice({...prev,d:prev.t+prev.d-T},ctx.currentTime)},
    pump(T){if(!ctx||!bus)return;while(next<EV.length&&EV[next].t<T+.15){const e=EV[next++];voice(e,ctx.currentTime+Math.max(0,e.t-T))}},
    stop(){if(!bus)return;const b=bus;bus=null;try{b.gain.setTargetAtTime(0,ctx.currentTime,.05);setTimeout(()=>b.disconnect(),400)}catch(e){}},
    mute(m){if(m)this.stop();else if(playing&&ctx&&!bus)this.start(T)}
  };
})();

render(T);ui();
window.sundialTrailer={start(){muted=false;chip.hidden=true;audio.unlock();T=0;render(T);ui();play()},stop(){if(playing)pause()}};
}
