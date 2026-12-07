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
      const img=$$('.gmedia > picture > img',card);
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
  b.onclick=()=>{const go=()=>{tabs.forEach(x=>x.setAttribute('aria-selected',x===b));aShot.src=`assets/andora/${b.dataset.shot}.webp`;aShot.alt=`Andora ${b.textContent} screen`};const n=new Image();n.src=`assets/andora/${b.dataset.shot}.webp`;n.decode().catch(()=>{}).then(()=>document.startViewTransition&&!reduce?document.startViewTransition(go):go())};
  b.onkeydown=e=>{const d=e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();const n=tabs[(i+d+tabs.length)%tabs.length];n.focus();n.click()}};
});

/* localization checker: sample strings, or the visitor's own CSV / JSON file, checked in the browser */
const LANG_NAMES={de:'German',fr:'French',es:'Spanish',pt:'Portuguese','pt-br':'Portuguese (Brazil)',it:'Italian',ru:'Russian',tr:'Turkish',ja:'Japanese',ko:'Korean',zh:'Chinese',hi:'Hindi',ar:'Arabic',id:'Indonesian',th:'Thai',vi:'Vietnamese',pl:'Polish',nl:'Dutch'};
const langName=c=>LANG_NAMES[c.toLowerCase()]||c;
const SAMPLE={name:'sample',langs:['de','fr'],rows:[
  ['btn_play','Play','Spielen','Jouer'],
  ['match_found','{0} players found. Dropping in!','{0} Spieler gefunden. Absprung!','{0} joueurs trouvés. Largage !'],
  ['coins_reward','+{0} coins','+{1} Münzen','+{0}{0} pièces'],
  ['season_end','Season ends in {0} days.','Saison endet in {0} Tagen.',''],
  ['squad_rank','Your squad placed #{0}.','Dein Trupp wurde #%d.','Votre escouade est n°{0}.'],
  ['event_title','Festival of Lights event','Lichterfest  Event ','Événement Fête des lumières'],
  ['offer_body','Limited offer: {0} gems for {1}.','Begrenztes Angebot: {0} Edelsteine für {1}','Offre limitée : {0} gemmes pour {1}.'],
  ['shop_tab','<b>Shop</b>','<b>Laden','<b>Boutique</b>'],
  ['btn_claim','Claim','Claim','Récupérer'],
  ['daily_hint','Come back tomorrow','Komm morgen wieder, um deine täglichen Belohnungen abzuholen','Reviens demain'],
].map(([key,src,de,fr])=>({key,src,tr:{de,fr}}))};
let data=SAMPLE,lang='de';
const ph=s=>(s.match(/\{[\w.]*\}|%(\d+\$)?[sdif@]/g)||[]).sort();
const tagsOf=s=>(s.match(/<\/?[a-z][\w-]*|\[\/?[a-z]+/gi)||[]).map(t=>t.toLowerCase()).sort();
function check(src,tr){
  if(!tr||!tr.trim())return[['bad','Missing translation','missing']];
  const out=[],a=ph(src),b=ph(tr);
  if(a.join()!==b.join())out.push(['bad',`Placeholder: expects ${a.join(' ')||'none'}, found ${b.join(' ')||'none'}`,'placeholder']);
  const ta=tagsOf(src),tb=tagsOf(tr);
  if(ta.join()!==tb.join())out.push(['bad','Markup tags differ from source','markup']);
  if(tr.trim()===src.trim()&&/[a-z]{3}/i.test(src))out.push(['warn','Same as source, maybe untranslated','untranslated']);
  const ls=src.length,lt=tr.length;
  if(lt>ls*1.5&&lt-ls>10)out.push(['warn',`${Math.round((lt/ls-1)*100)}% longer than source, check for UI overflow`,'length']);
  if(/^\s|\s$/.test(tr))out.push(['warn','Leading or trailing space','spacing']);
  if(/ {2,}/.test(tr))out.push(['warn','Double space','spacing']);
  if((src.match(/\n/g)||[]).length!==(tr.match(/\n/g)||[]).length)out.push(['warn','Line breaks differ','linebreak']);
  const end=s=>/[.!?…:。！？]$/.test(s.trim());if(end(src)!==end(tr))out.push(['warn','Ending punctuation differs','punctuation']);
  return out.length?out:[['good','Pass','pass']];
}
/* file parsing */
function parseCSV(text){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x!==''))rows.push(row);row=[]}
    else f+=c}
  row.push(f);if(row.some(x=>x!==''))rows.push(row);
  return rows;
}
function fromCSV(text){
  const rows=parseCSV(text.replace(/^\uFEFF/,''));if(rows.length<2)throw new Error('The CSV needs a header row and at least one string.');
  const h=rows[0].map(x=>x.trim());const langs=h.slice(2).filter(Boolean);
  if(!langs.length)throw new Error('Expected columns: key, source, then one column per language.');
  return{langs,rows:rows.slice(1).map(r=>({key:r[0]||'',src:r[1]||'',tr:Object.fromEntries(langs.map((l,i)=>[l,r[i+2]||'']))}))};
}
function fromJSON(text){
  const j=JSON.parse(text);let rows=[];const L=new Set();
  if(Array.isArray(j)){rows=j.map(o=>{const tr={};Object.keys(o).forEach(k=>{if(!['key','id','source','src','en'].includes(k)){tr[k]=String(o[k]??'');L.add(k)}});return{key:String(o.key??o.id??''),src:String(o.source??o.src??o.en??''),tr}})}
  else for(const[key,v]of Object.entries(j)){
    if(typeof v!=='object'||!v)continue;const keys=Object.keys(v);const sk=keys.find(k=>/^(en|en-us|en-gb|source|src)$/i.test(k))||keys[0];
    const tr={};keys.filter(k=>k!==sk).forEach(k=>{tr[k]=String(v[k]??'');L.add(k)});rows.push({key,src:String(v[sk]??''),tr})}
  if(!rows.length||!L.size)throw new Error('Could not find strings. Use {"key": {"en": "…", "de": "…"}}.');
  return{langs:[...L],rows};
}
const lt=$('#lTable'),lTabs=$('#lTabs'),lDash=$('#lDash');
const LIMIT=300;
const TYPES={missing:'Missing',placeholder:'Placeholders',markup:'Markup',untranslated:'Untranslated',length:'Length',spacing:'Spacing',linebreak:'Line breaks',punctuation:'Punctuation'};
const SEV={bad:'Error',warn:'Warning',good:'Pass'};
let filter={status:'all',type:null};
const tags=r=>r.map(([k,m])=>`<span class="tag ${k}">${esc(m)}</span>`).join('');
const worst=r=>r.some(x=>x[0]==='bad')?'bad':r.some(x=>x[0]==='warn')?'warn':'good';
const mark=s=>esc(s).replace(/\{[\w.]*\}|%(\d+\$)?[sdif@]|&lt;\/?[a-z][\w-]*(?:\s[^&]*?)?&gt;|\[\/?[a-z]+(?:=[^\]]*)?\]/gi,m=>`<mark>${m}</mark>`);
function stats(l){
  const s={bad:0,warn:0,good:0,types:{},total:data.rows.length};
  data.rows.forEach(r=>{const res=check(r.src,r.tr[l]??'');s[worst(res)]++;res.forEach(x=>{if(x[2]!=='pass')s.types[x[2]]=(s.types[x[2]]||0)+1})});
  return s;
}
function renderTabs(){
  lTabs.innerHTML=data.langs.map(l=>{const s=stats(l);const n=s.bad+s.warn;const st=s.bad?'bad':s.warn?'warn':'good';
    return `<button role="tab" type="button" data-l="${esc(l)}" aria-selected="${l===lang}"><span>${esc(langName(l))}</span><i class="cnt ${st}" aria-label="${n?n+' strings with issues':'no issues'}">${n||'✓'}</i></button>`}).join('');
}
function renderDash(){
  const s=stats(lang),T=s.total||1,pct=Math.round(s.good/T*100);
  const seg=(k,label)=>s[k]?`<button type="button" class="seg ${k}${filter.status===k?' on':''}" data-status="${k}" data-n="${s[k]}" title="${s[k]} ${label}"><span>${s[k]}</span></button>`:'';
  lDash.innerHTML=`<div class="lhealth"><b>${pct}<small>%</small></b><span>${s.good} of ${s.total} strings clean</span></div>
    <div class="lmeter"><div class="lbar" role="group" aria-label="Strings by result">${seg('bad','with errors')}${seg('warn','with warnings')}${seg('good','clean')}</div>
    <div class="llegend">${s.bad?`<span class="bad">${s.bad} with errors</span>`:''}${s.warn?`<span class="warn">${s.warn} with warnings</span>`:''}${s.good?`<span class="good">${s.good} clean</span>`:''}</div></div>
    <div class="lfilters" role="group" aria-label="Filter by issue"><button type="button" class="fchip${!filter.type&&filter.status==='all'?' on':''}" data-reset>All ${s.total}</button>${Object.keys(TYPES).filter(t=>s.types[t]).map(t=>`<button type="button" class="fchip${filter.type===t?' on':''}" data-type="${t}">${TYPES[t]} <b>${s.types[t]}</b></button>`).join('')}</div>`;
  $$('.seg',lDash).forEach(b=>b.style.flexGrow=b.dataset.n);
}
function renderL(){
  renderTabs();renderDash();
  let rows=data.rows.map((r,i)=>({r,i,res:check(r.src,r.tr[lang]??'')}));
  if(filter.status!=='all')rows=rows.filter(x=>worst(x.res)===filter.status);
  if(filter.type)rows=rows.filter(x=>x.res.some(y=>y[2]===filter.type));
  const all=rows.length;rows=rows.slice(0,LIMIT);
  lt.innerHTML=(rows.length?rows.map(({r,i,res})=>`<div class="lrow s-${worst(res)}" data-i="${i}"><div class="src"><span class="key">${esc(r.key)}</span><span class="stext">${mark(r.src)}</span></div><div class="tr" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="${esc(r.key)} translation">${esc(r.tr[lang]??'')}</div><div class="res">${tags(res)}</div></div>`).join('')
    :`<p class="lempty">No strings match this filter.</p>`)
    +(all>LIMIT?`<p class="small">Showing ${LIMIT} of ${all} strings. The summary and the report cover all of them.</p>`:'');
  $$('.tr',lt).forEach(d=>{if(d.contentEditable!=='plaintext-only')d.contentEditable='true';d.addEventListener('input',()=>{const row=d.closest('.lrow');const r=data.rows[+row.dataset.i];r.tr[lang]=d.textContent;const res=check(r.src,r.tr[lang]);row.className=`lrow s-${worst(res)}`;row.querySelector('.res').innerHTML=tags(res);renderTabs();renderDash()})});
}
function fillLangs(){lang=data.langs[0];filter={status:'all',type:null}}
lTabs.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;lang=b.dataset.l;filter={status:'all',type:null};renderL();lTabs.querySelector(`[data-l="${CSS.escape(lang)}"]`)?.focus()});
lTabs.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;const bs=$$('[data-l]',lTabs);const i=bs.findIndex(b=>b.dataset.l===lang);bs[(i+d+bs.length)%bs.length].click()});
lDash.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if('reset' in b.dataset)filter={status:'all',type:null};
  else if(b.dataset.status)filter={status:filter.status===b.dataset.status?'all':b.dataset.status,type:null};
  else if(b.dataset.type)filter={status:'all',type:filter.type===b.dataset.type?null:b.dataset.type};
  renderL();
});
async function loadFile(file){
  if(!file)return;
  if(file.size>5e6){toast('That file is over 5 MB. Try a smaller export.');return}
  try{
    const text=await file.text();
    const d=/\.json$/i.test(file.name)||/^\s*[\[{]/.test(text)?fromJSON(text):fromCSV(text);
    data={name:file.name,...d};fillLangs();renderL();
    $('#lSrc').textContent=`${file.name}: ${d.rows.length} strings, ${d.langs.length} ${d.langs.length===1?'language':'languages'}. Checked in your browser, not uploaded.`;
    toast(`Loaded ${d.rows.length} strings from ${esc(file.name)}`);
  }catch(err){toast(esc(err.message||'Could not read that file.'),6000)}
}
$('#lFile').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
const drop=$('#lDrop');
['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('drag')}));
['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();if(t==='dragleave'&&drop.contains(e.relatedTarget))return;drop.classList.remove('drag')}));
drop.addEventListener('drop',e=>loadFile(e.dataTransfer.files[0]));
$('#lReport').onclick=()=>{
  const q=v=>`"${String(v).replace(/"/g,'""')}"`;
  const lines=[['key','language','source','translation','severity','issue'].join(',')];
  data.rows.forEach(r=>data.langs.forEach(l=>check(r.src,r.tr[l]??'').forEach(([k,m])=>{if(k!=='good')lines.push([r.key,l,r.src,r.tr[l]??'',k==='bad'?'error':'warning',m].map(q).join(','))})));
  const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv'}));
  const a=Object.assign(document.createElement('a'),{href:url,download:`l10n-report-${(data.name||'sample').replace(/\.\w+$/,'')}.csv`});
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast(`Report saved: ${lines.length-1} ${lines.length===2?'issue':'issues'} across ${data.langs.length} ${data.langs.length===1?'language':'languages'}`);
};
fillLangs();renderL();

/* trailer modal */
const modal=$('#modal'),mVideo=$('#mVideo'),mTitle=$('#mTitle'),mYt=$('#mYt'),mImg=$('#mImg'),mImgEl=$('#mImgEl');let lastFocus=null;
function openModal(yt,title,img){
  lastFocus=document.activeElement;modal.hidden=false;lenis&&lenis.stop();document.body.style.overflow='hidden';
  mTitle.textContent=title;
  const isImg=!!img;mImg.hidden=!isImg;mVideo.hidden=isImg;
  if(isImg){mYt.href=img;mYt.textContent='Open full size';mImgEl.src=img;mImgEl.alt=title;mVideo.innerHTML=''}
  else{mYt.href=`https://www.youtube.com/watch?v=${yt}`;mYt.textContent='Open on YouTube';
    mVideo.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>`}
  if(anim)G.fromTo('.m-box',{y:40,opacity:0},{y:0,opacity:1,duration:.5,ease:'power3.out'});
  $('.m-x').focus();
}
function closeModal(){modal.hidden=true;mVideo.innerHTML='';mImgEl.removeAttribute('src');lenis&&lenis.start();document.body.style.overflow='';lastFocus&&lastFocus.focus()}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-close]')){closeModal();return}
  const t=e.target.closest('[data-yt],[data-img]');if(!t||t.closest('.modal'))return;
  e.preventDefault();openModal(t.dataset.yt,t.dataset.title,t.dataset.img);
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeModal()});
$$('.gcard[data-yt]').forEach(c=>{c.tabIndex=0;c.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===c)c.click()})});

/* copy email */
$('#copyMail').onclick=async e=>{
  const m=e.currentTarget.dataset.mail;
  try{await navigator.clipboard.writeText(m);toast('Email address copied')}catch(err){toast(`Copy is blocked here. The address is ${esc(m)}`,6000)}
};

/* warm the other Andora screens once the page is idle */
(window.requestIdleCallback||setTimeout)(()=>tabs.forEach(b=>{const i=new Image();i.src=`assets/andora/${b.dataset.shot}.webp`}));

/* offline support: only on the real site, not inside embeds */
let top_=true;try{top_=window.top===window}catch(e){top_=false}
if('serviceWorker' in navigator&&isSecureContext&&top_&&location.protocol==='https:'){
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
}
