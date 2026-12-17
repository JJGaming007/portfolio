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
  document.documentElement.classList.add('js');
  $$('.split').forEach(splitChars);
  $$('h2 .split-lines').forEach(el=>{const w=document.createElement('span');w.className='line';el.parentNode.insertBefore(w,el);w.appendChild(el);splitChars(el)});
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
  if(lenis)lenis.scrollTo(id==='#top'?0:t,{duration:1.6});else (id==='#top'?scrollTo({top:0,behavior:'smooth'}):t.scrollIntoView({behavior:'smooth'}));
}));
$('#yr').textContent=new Date().getFullYear();

/* nav background after the hero */
const navEl=$('.nav');const navSolid=()=>navEl.classList.toggle('solid',scrollY>innerHeight*.8);addEventListener('scroll',navSolid,{passive:true});navSolid();

/* hero key art: slow crossfade (kept with reduced motion: a fade, no zoom) */
const arts=$$('.hero-art img');let ai=0;if(arts.length){arts[0].classList.add('on');
setInterval(()=>{arts[ai].classList.remove('on');ai=(ai+1)%arts.length;arts[ai].classList.add('on')},6000);}

/* nav: the pill under the link of the section you are in */
const navLinks=$$('.links a'),ind=$('.links .ind');
const navTargets=navLinks.map(a=>$(a.getAttribute('href')));
let navOn=null;
function navState(){
  const mid=innerHeight*.5;let on=null;
  navTargets.forEach((t,i)=>{if(!t)return;const r=t.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)on=navLinks[i]});
  if(on===navOn)return;navOn=on;
  navLinks.forEach(a=>a.toggleAttribute('aria-current',a===on));
  if(!ind)return;
  if(on){ind.style.left=on.offsetLeft+'px';ind.style.width=on.offsetWidth+'px';ind.style.opacity='1'}else ind.style.opacity='0';
}
addEventListener('scroll',navState,{passive:true});addEventListener('resize',()=>{navOn=null;navState()});navState();

/* bubbles pop in when they come into view (and every time after) */
if(anim&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{e.target.classList.toggle('in',e.isIntersecting);if(e.isIntersecting&&window.jellyKick)window.jellyKick(.08)}),{rootMargin:'-8% 0px -8% 0px'});
  $$('.bubble').forEach(b=>io.observe(b));
}

if(anim){
  /* intro */
  G.timeline({delay:.1})
    .from('.title .ch',{yPercent:115,duration:1.2,stagger:.05,ease:'expo.out'})
    .from('.role,.hero-lede,.jform,.jplan,.hero-btns,.nav',{opacity:0,y:20,duration:.9,stagger:.07,ease:'power3.out'},'-=.8')
    .from('.hero-art',{scale:1.12,duration:2.4,ease:'power2.out'},0);
  G.to('.hero-in',{y:-100,opacity:0,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom 25%',scrub:true}});
  G.to('.hero-art',{yPercent:18,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});

  G.to('.reveal-words .w',{opacity:1,stagger:.1,ease:'none',scrollTrigger:{trigger:'.reveal-words',start:'top 80%',end:'bottom 45%',scrub:true}});
  $$('.count').forEach(c=>{const o={v:0};c.textContent='0';ST.create({trigger:c,start:'top 90%',once:true,onEnter:()=>G.to(o,{v:+c.dataset.to,duration:1.6,ease:'power3.out',onUpdate:()=>c.textContent=Math.round(o.v)})})});
  $$('h2 .split-lines').forEach(h=>G.from($$('.ch',h),{yPercent:110,duration:1,stagger:.03,ease:'expo.out',scrollTrigger:{trigger:h,start:'top 88%'}}));

  /* each block of a scene springs up as it comes in */
  $$('.copy').forEach(c=>{const kids=[...c.children].filter(k=>!k.matches('h2,.bubble'));
    G.from(kids,{y:50,opacity:0,duration:.9,stagger:.07,ease:'back.out(1.4)',clearProps:'transform,opacity',scrollTrigger:{trigger:c,start:'top 80%'}})});
  $$('.tool,.stats div,.tkc').forEach(t=>G.from(t,{y:60,opacity:0,duration:1,ease:'power3.out',clearProps:'transform,opacity',scrollTrigger:{trigger:t,start:'top 90%'}}));
  $$('.contact .c-lede,.contact .c-row,.contact .c-links').forEach(t=>G.from(t,{y:40,opacity:0,duration:.9,ease:'back.out(1.6)',scrollTrigger:{trigger:t,start:'top 92%'}}));

  const mqs=$$('.marquee').map(m=>{const inner=$('.mq',m);inner.innerHTML+=inner.innerHTML;const dir=+m.dataset.dir;
    return G.fromTo(inner,{xPercent:dir<0?0:-50},{xPercent:dir<0?-50:0,duration:40,ease:'none',repeat:-1})});
  /* scroll speeds up the bands; ignore bad readings (iOS can report the same timestamp twice, giving NaN) so they never freeze */
  let vel=0;ST.create({onUpdate:s=>{const v=s.getVelocity()/300;if(Number.isFinite(v))vel=G.utils.clamp(-5,5,v)}});
  /* hovering a band slows it right down so a pill can be read */
  const hov=mqs.map(()=>({v:1}));
  $$('.marquee').forEach((m,i)=>{m.addEventListener('pointerenter',()=>G.to(hov[i],{v:.12,duration:.4}));m.addEventListener('pointerleave',()=>G.to(hov[i],{v:1,duration:.6}))});
  G.ticker.add(()=>{vel*=.92;if(!Number.isFinite(vel))vel=0;const k=1+Math.abs(vel);mqs.forEach((t,i)=>t.timeScale(k*hov[i].v))});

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
const lt=$('#lTable'),lTabs=$('#lTabs'),lShow=$('#lShow'),lStatus=$('#lStatus');
const LIMIT=300;
const TYPES={missing:'Missing translation',placeholder:'Placeholder problems',markup:'Markup problems',untranslated:'Possibly untranslated',length:'Too long for the UI',spacing:'Spacing',linebreak:'Line breaks',punctuation:'Ending punctuation'};
let show='all';
const worst=r=>r.some(x=>x[0]==='bad')?'bad':r.some(x=>x[0]==='warn')?'warn':'good';
const TOK=/\{[\w.]*\}|%(?:\d+\$)?[sdif@]|<\/?[a-z][\w-]*[^>]*>|\[\/?[a-z]+(?:=[^\]]*)?\]/gi;
const toks=s=>s.match(TOK)||[];
/* source: tokens in blue */
const markSrc=s=>{let o='',i=0;for(const m of s.matchAll(TOK)){o+=esc(s.slice(i,m.index))+`<span class="tk">${esc(m[0])}</span>`;i=m.index+m[0].length}return o+esc(s.slice(i))};
/* translation: tokens the source doesn't have in red, visible stray spaces */
function markTr(src,tr){
  if(!tr)return '<span class="empty">empty</span>';
  const pool=toks(src).slice();let o='',i=0;
  const text=t=>esc(t).replace(/ {2,}/g,m=>' '+'<span class="ws">'+'·'.repeat(m.length-1)+'</span>');
  for(const m of tr.matchAll(TOK)){const k=pool.indexOf(m[0]);if(k>-1)pool.splice(k,1);
    o+=text(tr.slice(i,m.index))+`<span class="tk${k>-1?'':' x'}">${esc(m[0])}</span>`;i=m.index+m[0].length}
  o+=text(tr.slice(i));
  const lead=tr.match(/^\s+/),trail=tr.match(/\s+$/);
  if(lead)o='<span class="ws">'+'␣'.repeat(lead[0].length)+'</span>'+o.replace(/^\s+/,'');
  if(trail)o=o.replace(/\s+$/,'')+'<span class="ws">'+'␣'.repeat(trail[0].length)+'</span>';
  return o;
}
/* safe automatic fixes; anything that needs a translator is left alone */
function suggest(src,tr){
  if(!tr||!tr.trim())return null;
  let t=tr.replace(/^\s+|\s+$/g,'').replace(/ {2,}/g,' ');
  const a=ph(src),b=ph(t),miss=a.slice(),extra=[];
  b.forEach(x=>{const k=miss.indexOf(x);if(k>-1)miss.splice(k,1);else extra.push(x)});
  if(miss.length===1&&extra.length===1)t=t.replace(extra[0],miss[0]);
  else if(!miss.length&&extra.length)extra.forEach(x=>{const k=t.lastIndexOf(x);t=t.slice(0,k)+t.slice(k+x.length)});
  (src.match(/<\/([a-z][\w-]*)>/gi)||[]).forEach(c=>{const n=c.slice(2,-1);if(new RegExp('<'+n+'[\\s>]','i').test(t)&&!t.toLowerCase().includes(c.toLowerCase()))t+=c});
  const se=src.trim().match(/[.!?…:。！？]$/),te=/[.!?…:。！？]$/.test(t);
  if(se&&!te)t+=se[0];
  t=t.replace(/ {2,}/g,' ');
  if(t===tr)return null;
  const before=check(src,tr).filter(x=>x[0]!=='good').length,after=check(src,t).filter(x=>x[0]!=='good').length;
  return after<before?t:null;
}
const issuesHTML=(res,fix)=>res[0][0]==='good'?'<span class="ok">No issues</span>':res.map(([k,m])=>`<span class="is ${k}">${esc(m)}</span>`).join('')+(fix!=null?`<button type="button" class="fix" data-fix title="${esc('Change to: '+fix)}">Fix</button>`:'');
function counts(l){
  const c={bad:0,warn:0,good:0,types:{},fixable:0};
  data.rows.forEach(r=>{const t=r.tr[l]??'',res=check(r.src,t);c[worst(res)]++;res.forEach(x=>{if(x[2]!=='pass')c.types[x[2]]=(c.types[x[2]]||0)+1});if(suggest(r.src,t)!=null)c.fixable++});
  return c;
}
const edited=()=>data.rows.some(r=>data.langs.some(l=>(r.tr[l]??'')!==(r.orig[l]??'')));
function renderChrome(){
  const c=counts(lang),n=data.rows.length;
  lTabs.innerHTML=data.langs.map(l=>{const k=counts(l),bad=k.bad+k.warn;return `<button role="tab" type="button" data-l="${esc(l)}" aria-selected="${l===lang}">${esc(langName(l))}<span>${bad?bad:'✓'}</span></button>`}).join('');
  const opt=(v,t,k)=>`<option value="${v}"${show===v?' selected':''}>${t} (${k})</option>`;
  lShow.innerHTML=opt('all','All strings',n)+opt('bad','Errors',c.bad)+opt('warn','Warnings only',c.warn)+opt('good','No issues',c.good)
    +(Object.keys(c.types).length?`<optgroup label="By check">${Object.keys(TYPES).filter(t=>c.types[t]).map(t=>opt(t,TYPES[t],c.types[t])).join('')}</optgroup>`:'');
  lStatus.innerHTML=`<span>${esc(langName(lang))}</span><span>${n} strings</span><span class="bad">${c.bad} with errors</span><span class="warn">${c.warn} with warnings</span><span class="good">${c.good} clean</span><span class="lx-local">Checked in your browser, nothing uploaded</span>`;
  $('#lFixAll').disabled=!c.fixable;$('#lFixAll').textContent=c.fixable?`Fix safe issues (${c.fixable})`:'Fix safe issues';
  $('#lRevert').disabled=!edited();
}
function rowHTML(r,i){
  const t=r.tr[lang]??'',res=check(r.src,t),fix=suggest(r.src,t),long=res.some(x=>x[2]==='length');
  return `<div class="lrow s-${worst(res)}" role="row" data-i="${i}"><span class="n">${i+1}</span><div class="src"><code class="key">${esc(r.key)}</code><span class="stext">${markSrc(r.src)}</span></div><div class="tr" tabindex="0" role="textbox" aria-label="${esc(r.key)} translation, click to edit" spellcheck="false">${markTr(r.src,t)}</div><span class="len${long?' over':''}">${t.length}<i>/${r.src.length}</i></span><div class="res">${issuesHTML(res,fix)}</div></div>`;
}
function renderL(){
  renderChrome();
  let rows=data.rows.map((r,i)=>({r,i,res:check(r.src,r.tr[lang]??'')}));
  if(['bad','warn','good'].includes(show))rows=rows.filter(x=>worst(x.res)===show);
  else if(show!=='all')rows=rows.filter(x=>x.res.some(y=>y[2]===show));
  const all=rows.length;
  lt.innerHTML=(all?rows.slice(0,LIMIT).map(x=>rowHTML(x.r,x.i)).join(''):'<p class="lempty">Nothing to show for this filter.</p>')+(all>LIMIT?`<p class="lempty">Showing ${LIMIT} of ${all}. Export covers all of them.</p>`:'');
}
function refreshRow(row){const i=+row.dataset.i,r=data.rows[i],t=r.tr[lang]??'',res=check(r.src,t);
  row.className=`lrow s-${worst(res)}`;row.querySelector('.res').innerHTML=issuesHTML(res,suggest(r.src,t));
  const len=row.querySelector('.len');len.className='len'+(res.some(x=>x[2]==='length')?' over':'');len.innerHTML=`${t.length}<i>/${r.src.length}</i>`;renderChrome()}
/* click a translation to edit the raw text; highlights come back on blur */
lt.addEventListener('focusin',e=>{const d=e.target.closest('.tr');if(!d||d.isContentEditable)return;const r=data.rows[+d.closest('.lrow').dataset.i];
  d.textContent=r.tr[lang]??'';d.contentEditable='plaintext-only';if(d.contentEditable!=='plaintext-only')d.contentEditable='true';
  const s=getSelection(),rg=document.createRange();rg.selectNodeContents(d);rg.collapse(false);s.removeAllRanges();s.addRange(rg)});
lt.addEventListener('focusout',e=>{const d=e.target.closest('.tr');if(!d)return;const r=data.rows[+d.closest('.lrow').dataset.i];d.contentEditable='false';d.innerHTML=markTr(r.src,r.tr[lang]??'')});
lt.addEventListener('input',e=>{const d=e.target.closest('.tr');if(!d)return;const row=d.closest('.lrow');data.rows[+row.dataset.i].tr[lang]=d.textContent;refreshRow(row)});
lt.addEventListener('keydown',e=>{const d=e.target.closest('.tr');if(!d)return;if(e.key==='Escape'||(e.key==='Enter'&&!e.shiftKey)){e.preventDefault();d.blur()}});
lt.addEventListener('click',e=>{const b=e.target.closest('[data-fix]');if(!b)return;const row=b.closest('.lrow'),r=data.rows[+row.dataset.i],f=suggest(r.src,r.tr[lang]??'');if(f==null)return;
  r.tr[lang]=f;row.querySelector('.tr').innerHTML=markTr(r.src,f);refreshRow(row);row.classList.add('flash');setTimeout(()=>row.classList.remove('flash'),700)});
$('#lFixAll').onclick=()=>{let n=0;data.rows.forEach(r=>{const f=suggest(r.src,r.tr[lang]??'');if(f!=null){r.tr[lang]=f;n++}});renderL();toast(`Fixed ${n} ${n===1?'string':'strings'}. What is left needs a translator.`)};
$('#lRevert').onclick=()=>{data.rows.forEach(r=>{r.tr={...r.orig}});renderL();toast('Back to the original translations')};
lShow.onchange=()=>{show=lShow.value;renderL()};
function fillLangs(){lang=data.langs[0];show='all';data.rows.forEach(r=>{r.orig={...r.tr}});$('#lName').textContent=data.name==='sample'?'sample-strings.csv':data.name}
lTabs.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;lang=b.dataset.l;show='all';renderL();lTabs.querySelector(`[data-l="${CSS.escape(lang)}"]`)?.focus()});
lTabs.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;const bs=$$('[data-l]',lTabs);const i=bs.findIndex(b=>b.dataset.l===lang);bs[(i+d+bs.length)%bs.length].click()});
async function loadFile(file){
  if(!file)return;
  if(file.size>5e6){toast('That file is over 5 MB. Try a smaller export.');return}
  try{
    const text=await file.text();
    const d=/\.json$/i.test(file.name)||/^\s*[\[{]/.test(text)?fromJSON(text):fromCSV(text);
    data={name:file.name,...d};fillLangs();renderL();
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

/* email: the link opens the visitor's mail app; the address is copied too, for anyone without one */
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
