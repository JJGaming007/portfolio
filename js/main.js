{
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const G=window.gsap,ST=window.ScrollTrigger;
const anim=!!(G&&ST)&&!reduce;
if(G&&ST)G.registerPlugin(ST);

/* toast */
const toastEl=$('#toast');let toastT;
const toast=(h,ms=3200)=>{toastEl.innerHTML=h;toastEl.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('show'),ms)};

/* split text into characters (only when it will be animated) */
function splitChars(el){
  const txt=el.textContent;el.setAttribute('aria-label',txt);
  el.innerHTML=txt.split(' ').map(w=>`<span class="wd" aria-hidden="true">${[...w].map(c=>`<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ');
  return $$('.ch',el);
}
if(anim){
  $$('.split').forEach(splitChars);
  $$('.split-lines').forEach(el=>{const w=document.createElement('span');w.className='line';el.parentNode.insertBefore(w,el);w.appendChild(el);splitChars(el)});
  const rw=$('.reveal-words');rw.innerHTML=rw.textContent.trim().split(/\s+/).map(w=>`<span class="w">${esc(w)}</span>`).join(' ');
}

/* smooth scroll */
let lenis=null;
if(anim&&window.Lenis){
  lenis=new Lenis({lerp:.1});window.lenis=lenis;
  lenis.on('scroll',ST.update);
  G.ticker.add(t=>lenis.raf(t*1000));G.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href');const t=id==='#top'?document.body:$(id);if(!t)return;
  e.preventDefault();
  if(lenis)lenis.scrollTo(id==='#top'?0:t,{duration:1.4});else (id==='#top'?scrollTo({top:0,behavior:'smooth'}):t.scrollIntoView({behavior:'smooth'}));
}));

/* nav background after the hero */
const navEl=$('.nav');const navState=()=>navEl.classList.toggle('solid',scrollY>innerHeight*.8);addEventListener('scroll',navState,{passive:true});navState();
$('#yr').textContent=new Date().getFullYear();

/* hero key art: slow crossfade */
const arts=$$('.hero-art img');let ai=0;arts[0].classList.add('on');
if(!reduce)setInterval(()=>{arts[ai].classList.remove('on');ai=(ai+1)%arts.length;arts[ai].classList.add('on')},6000);

if(anim){
  /* intro */
  G.timeline({delay:.15})
    .from('.title .ch',{yPercent:115,duration:1.2,stagger:.05,ease:'expo.out'})
    .from('.role,.hero-lede,.hero-btns,.nav',{opacity:0,y:20,duration:.9,stagger:.08,ease:'power3.out'},'-=.8')
    .from('.hero-art',{scale:1.12,duration:2.4,ease:'power2.out'},0);

  G.to('#progress',{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:.3}});
  G.to('.hero-in',{y:-120,opacity:0,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom 30%',scrub:true}});
  G.to('.hero-art',{yPercent:18,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});

  G.to('.reveal-words .w',{opacity:1,stagger:.1,ease:'none',scrollTrigger:{trigger:'.reveal-words',start:'top 80%',end:'bottom 50%',scrub:true}});
  $$('.count').forEach(c=>{const o={v:0};c.textContent='0';ST.create({trigger:c,start:'top 90%',once:true,onEnter:()=>G.to(o,{v:+c.dataset.to,duration:1.6,ease:'power3.out',onUpdate:()=>c.textContent=Math.round(o.v)})})});
  $$('h2 .split-lines').forEach(h=>G.from($$('.ch',h),{yPercent:110,duration:1,stagger:.03,ease:'expo.out',scrollTrigger:{trigger:h,start:'top 85%'}}));

  const mm=G.matchMedia();
  mm.add('(min-width: 901px)',()=>{
    const reel=$('#reel');const dist=()=>reel.scrollWidth-innerWidth;
    const tween=G.to(reel,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'.games',pin:true,start:'top top',end:()=>'+='+dist(),scrub:1,invalidateOnRefresh:true}});
    $$('.gcard').forEach(card=>{
      const img=$$('.gmedia > img',card);
      if(img.length)G.fromTo(img,{xPercent:-5,scale:1.15},{xPercent:5,scale:1.15,ease:'none',scrollTrigger:{trigger:card,containerAnimation:tween,start:'left right',end:'right left',scrub:true}});
    });
  });
  mm.add('(max-width: 900px)',()=>{$$('.gcard').forEach(card=>G.from(card,{y:60,opacity:0,duration:.9,ease:'power3.out',scrollTrigger:{trigger:card,start:'top 88%'}}))});

  const jy=$('#jYear'),jobs=$$('.job');
  const pickYear=()=>{let y=jobs[0].dataset.year;jobs.forEach(j=>{if(j.getBoundingClientRect().top<innerHeight*.55)y=j.dataset.year});if(jy.textContent!==y){jy.textContent=y;G.fromTo(jy,{yPercent:30,opacity:0},{yPercent:0,opacity:1,duration:.5,ease:'power3.out',overwrite:true})}};
  ST.create({trigger:'.j-list',start:'top bottom',end:'bottom top',onUpdate:pickYear,onRefresh:pickYear});
  G.to('#jFill',{height:'100%',ease:'none',scrollTrigger:{trigger:'.j-list',start:'top 55%',end:'bottom 55%',scrub:true}});

  const mqs=$$('.marquee').map(m=>{const inner=$('.mq',m);inner.innerHTML+=inner.innerHTML;const dir=+m.dataset.dir;
    return G.fromTo(inner,{xPercent:dir<0?0:-50},{xPercent:dir<0?-50:0,duration:40,ease:'none',repeat:-1})});
  let vel=0;ST.create({onUpdate:s=>{vel=G.utils.clamp(-5,5,s.getVelocity()/300)}});
  G.ticker.add(()=>{vel*=.92;mqs.forEach(t=>t.timeScale(1+Math.abs(vel)))});

  $$('.tk-grid,.bproj,.c-row').forEach(p=>G.from(p.children,{y:50,opacity:0,stagger:.1,duration:.9,ease:'power3.out',scrollTrigger:{trigger:p,start:'top 82%'}}));
  addEventListener('load',()=>ST.refresh());
}

/* andora tabs */
const tabs=$$('.win-side button'),aShot=$('#aShot');
tabs.forEach((b,i)=>{
  b.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-selected',x===b));aShot.src=`assets/andora/${b.dataset.shot}.webp`;aShot.alt=`Andora ${b.textContent} screen`};
  b.onkeydown=e=>{const d=e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();const n=tabs[(i+d+tabs.length)%tabs.length];n.focus();n.click()}};
});

/* localization checker */
const STR=[
  ['btn_play','Play','Spielen','Jouer'],
  ['match_found','{0} players found. Dropping in!','{0} Spieler gefunden. Absprung!','{0} joueurs trouvés. Largage !'],
  ['coins_reward','+{0} coins','+{1} Münzen','+{0}{0} pièces'],
  ['season_end','Season ends in {0} days.','Saison endet in {0} Tagen.',''],
  ['squad_rank','Your squad placed #{0}.','Dein Trupp wurde #%d.','Votre escouade est n°{0}.'],
  ['event_title','Festival of Lights event','Lichterfest  Event ','Événement Fête des lumières'],
  ['offer_body','Limited offer: {0} gems for {1}.','Begrenztes Angebot: {0} Edelsteine für {1}','Offre limitée : {0} gemmes pour {1}.'],
];
let lang='de';const edits={de:{},fr:{}};
const ph=s=>(s.match(/\{\d+\}|%\d*\$?[sd]/g)||[]).sort();
function check(src,tr){
  if(!tr.trim())return[['bad','Missing translation']];
  const out=[],a=ph(src),b=ph(tr);
  if(a.join()!==b.join())out.push(['bad',`Placeholder: expects ${a.join(' ')||'none'}, found ${b.join(' ')||'none'}`]);
  if(/^\s|\s$/.test(tr))out.push(['warn','Leading or trailing space']);
  if(/ {2,}/.test(tr))out.push(['warn','Double space']);
  const end=s=>/[.!?…]$/.test(s.trim());if(end(src)!==end(tr))out.push(['warn','Ending punctuation differs']);
  return out.length?out:[['good','Pass']];
}
const lt=$('#lTable');
const trText=i=>{const e=edits[lang][i];return e!==undefined?e:STR[i][lang==='de'?2:3]};
const tags=r=>r.map(([k,m])=>`<span class="tag ${k}">${esc(m)}</span>`).join('');
function renderL(){
  lt.innerHTML=STR.map((r,i)=>`<div class="lrow" data-i="${i}"><div class="src"><span class="key">${esc(r[0])}</span>${esc(r[1])}</div><div class="tr" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="${esc(r[0])} translation">${esc(trText(i))}</div><div class="res"></div></div>`).join('');
  $$('.tr',lt).forEach(d=>{if(d.contentEditable!=='plaintext-only')d.contentEditable='true';d.addEventListener('input',()=>{edits[lang][+d.closest('.lrow').dataset.i]=d.textContent;results()})});
  results();
}
function results(){
  let bad=0,warn=0,good=0;
  $$('.lrow',lt).forEach(row=>{const i=+row.dataset.i;const r=check(STR[i][1],trText(i));r.forEach(([k])=>k==='bad'?bad++:k==='warn'?warn++:good++);row.querySelector('.res').innerHTML=tags(r)});
  $('#lSum').innerHTML=`<div class="bad"><b>${bad}</b><span>${bad===1?'error':'errors'}</span></div><div class="warn"><b>${warn}</b><span>${warn===1?'warning':'warnings'}</span></div><div class="good"><b>${good}</b><span>pass</span></div>`;
}
$('#lLang').onchange=e=>{lang=e.target.value;renderL()};
renderL();

/* trailer modal */
const modal=$('#modal'),mVideo=$('#mVideo'),mTitle=$('#mTitle'),mYt=$('#mYt');let lastFocus=null;
function openModal(yt,title){
  lastFocus=document.activeElement;modal.hidden=false;lenis&&lenis.stop();document.body.style.overflow='hidden';
  mTitle.textContent=title;mYt.href=`https://www.youtube.com/watch?v=${yt}`;
  mVideo.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>`;
  if(anim)G.fromTo('.m-box',{y:40,opacity:0},{y:0,opacity:1,duration:.5,ease:'power3.out'});
  $('.m-x').focus();
}
function closeModal(){modal.hidden=true;mVideo.innerHTML='';lenis&&lenis.start();document.body.style.overflow='';lastFocus&&lastFocus.focus()}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-close]')){closeModal();return}
  const t=e.target.closest('[data-yt]');if(!t||t.closest('.modal'))return;
  e.preventDefault();openModal(t.dataset.yt,t.dataset.title);
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeModal()});
$$('.gcard[data-yt]').forEach(c=>{c.tabIndex=0;c.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===c)c.click()})});

/* copy email */
$('#copyMail').onclick=async e=>{
  const m=e.currentTarget.dataset.mail;
  try{await navigator.clipboard.writeText(m);toast('Email address copied')}catch(err){toast(`Copy is blocked here. The address is ${esc(m)}`,6000)}
};
}
