import {PRODUCTS,FAQ,SITE,WHATSAPP} from './data.js';
import {LOGO} from './logos.js';

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t);
const inr=n=>'₹'+n.toLocaleString('en-IN'),P=id=>PRODUCTS.find(p=>p.id===id);
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const wa=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

/* ---------- package boxes ---------- */
const DRAW={ticks:'<path d="M2 13l4.5 4.5L15 8M10 16l1.5 1.5L21 8"/>'};
// box colours: [band and sides, text on the band, panel behind the mockup]
const SKIN={Ads:['#CCFF00','#0D0D0B','#FFFFFF'],'WhatsApp and DMs':['#FF3D9A','#0D0D0B','#FFFFFF'],Design:['#0D0D0B','#F5F2EA','#FFFFFF'],Video:['#CCFF00','#0D0D0B','#FFFFFF'],Websites:['#FF3D9A','#0D0D0B','#FFFFFF'],Digital:['#0D0D0B','#CCFF00','#FFFFFF']};
const from=p=>p.early?'Price on WhatsApp':(p.plans.length>1?'from ':'')+inr(Math.min(...p.plans.map(x=>x[1])));
const boxHTML=(p,tag='button')=>{const [bg,on,art]=SKIN[p.cat];return `<${tag} class="box" ${tag==='button'?`type="button" data-open="${p.id}" aria-label="${p.name}, ${from(p)}. See what’s inside"`:'aria-hidden="true"'} style="--bg:${bg};--on:${on};--art:${art}"><span class="f"><img src="/3d/img/box/${p.id}-s.webp" alt="" loading="lazy"><strong>${p.name}</strong></span><span class="b"><strong>Inside</strong>${tag==='div'?`<ul>${p.pts.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}</span><span class="l"></span><span class="r"></span><span class="t"></span><span class="o"><img src="/3d/img/box/${p.id}.webp" width="660" height="660" alt="" loading="lazy"></span></${tag}>`};
$('#shelf').innerHTML=PRODUCTS.map(p=>`<div class="cell" data-cat="${p.cat}">${boxHTML(p)}<div class="board"></div><div class="price">${from(p)}</div></div>`).join('');
const cats=['All',...new Set(PRODUCTS.map(p=>p.cat))];
$('#chips').innerHTML=cats.map((c,i)=>`<button type="button" aria-pressed="${!i}">${c}</button>`).join('');
$('#chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));const c=b.textContent;
  $$('.cell').forEach(x=>x.hidden=false);const cells=$$('.cell'),hit=cells.filter(x=>c==='All'||x.dataset.cat===c);
  cells.forEach(x=>{x.style.display=hit.includes(x)?'':'none'})};

/* ---------- package dialog with a box you can turn ---------- */
const pack=$('#pack'),spin=$('#spin'),info=$('#info');let rx=-8,ry=24,vy=0,drag=null,raf=0;
function turn(){cancelAnimationFrame(raf);const step=()=>{if(!pack.open)return;if(!drag){ry+=vy;vy*=.95;if(Math.abs(vy)<.05&&!reduced)ry+=.12}const b=$('.box',spin);b?.style.setProperty('--ry',ry+'deg');b?.style.setProperty('--rx',rx+'deg');raf=requestAnimationFrame(step)};step()}
spin.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};spin.setPointerCapture(e.pointerId)};
spin.onpointermove=e=>{if(!drag)return;vy=(e.clientX-drag.x)*.45;ry+=vy;rx=clamp(rx-(e.clientY-drag.y)*.3,-32,24);drag={x:e.clientX,y:e.clientY}};
spin.onpointerup=spin.onpointercancel=()=>drag=null;
function openPack(id){const p=P(id);ry=24;rx=-8;vy=reduced?0:14;spin.style.background={Ads:'#0D0D0B',Websites:'#0D0D0B',Video:'#CCFF00',Digital:'#FF3D9A',Design:'#FF3D9A'}[p.cat]||'#0D0D0B';spin.innerHTML=boxHTML(p,'div');
  info.innerHTML=`<h3 id="pkName">${p.name}</h3><p>${p.desc}</p><ul>${p.pts.map(x=>`<li>${x}</li>`).join('')}</ul>`+(p.early?`<p><b>Early access.</b> We share the price on WhatsApp.</p><a class="btn" href="${wa(`Hi Your Social Dost! I'd like early access to TickDost. Please share the price.`)}">Ask on WhatsApp</a>`
    :`<div class="plans" role="radiogroup" aria-label="Plan">${p.plans.map((x,i)=>`<label><input type="radio" name="plan" id="pl${i}" value="${i}" ${i?'':'checked'}><span>${x[0]}</span><span>${inr(x[1])}</span></label>`).join('')}</div><button class="btn" type="button" id="add" data-id="${p.id}">Add to my list</button>`);
  if(!pack.open)pack.showModal();pack.scrollTop=0;turn()}
document.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o)openPack(o.dataset.open);if(e.target.closest('[data-close]')||e.target.nodeName==='DIALOG')e.target.closest('dialog').close();
  if(e.target.id==='add'){const k=e.target.dataset.id+'|'+$('[name=plan]:checked').value;cart[k]=1;drawList();pack.close();openList()}});

/* ---------- list, sent on WhatsApp (same saved format as the current store's cart) ---------- */
let cart=read('ysd-cart2',{});if(typeof cart!=='object'||Array.isArray(cart)||!cart)cart={};
const list=$('#list'),note=$('#note');$('#wai').innerHTML=`<path d="${LOGO.whatsapp}"/>`;
const rows=()=>Object.keys(cart).map(k=>{const [id,i]=k.split('|'),p=P(id),pl=p?.plans[+i];return pl&&pl[1]!=null?{k,p,pl,q:cart[k]}:null}).filter(Boolean);
function drawList(){save('ysd-cart2',cart);const r=rows(),tot=r.reduce((a,x)=>a+x.pl[1]*x.q,0);$('#count').textContent=r.length;
  $('#items').innerHTML=r.length?r.map(x=>`<div class="it"><div><b>${x.p.name}</b><small>${x.pl[0]}${x.q>1?` × ${x.q}`:''}</small></div><b>${inr(x.pl[1]*x.q)}</b><button type="button" data-rm="${x.k}" aria-label="Remove ${x.p.name}">Remove</button></div>`).join(''):'<p>Nothing here yet. Open any box on the shelf and add it.</p>';
  $('#sum').innerHTML=`<span>Total</span><span>${inr(tot)}</span>`;['#full','#sum','#send','#payOn'].forEach(s=>$(s).style.display=r.length?'':'none');$('#lsF').textContent=r.length?'We confirm the scope and price with you before you pay anything.':'';link()}
const link=()=>{const r=rows();$('#send').href=wa(`Hi Your Social Dost! I'd like to order:\n\n${r.map(x=>`• ${x.p.name} (${x.pl[0]})${x.q>1?` × ${x.q}`:''}: ${inr(x.pl[1]*x.q)}`).join('\n')}\n\nTotal: ${inr(r.reduce((a,x)=>a+x.pl[1]*x.q,0))}${note.value.trim()?`\n\nNote: ${note.value.trim()}`:''}`)};
note.oninput=link;$('#items').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){delete cart[b.dataset.rm];drawList()}};
const openList=()=>{if(!list.open)list.showModal()};$('#openList').onclick=openList;drawList();
$('#waEnd').href=wa('Hi Niraj! I want to grow my business. Can we talk?');

const menu=$('#menu'),nav=$('#nav'),tog=o=>{nav.classList.toggle('open',o);menu.setAttribute('aria-expanded',o)};menu.onclick=()=>tog(!nav.classList.contains('open'));nav.onclick=()=>tog(false);addEventListener('keydown',e=>e.key==='Escape'&&tog(false));

/* ---------- budget crowd: one figure is one lead ---------- */
const cv=$('#crowd'),g=cv.getContext('2d'),eb=$('#eb'),ed=$('#ed');let shown=0,goal=0,cr=0;
const HUE=['#0D0D0B','#F5F2EA','#CCFF00','#F5F2EA','#0D0D0B'],TONE=['#8d5a3b','#a86f49','#6f4329','#bb8359'];
function crowd(){const W=cv.clientWidth,H=W*5/7,d=Math.min(devicePixelRatio||1,2);if(!W)return;if(cv.width!==Math.round(W*d)){cv.width=W*d;cv.height=H*d}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
  const n=Math.min(Math.round(shown),420),cols=clamp(Math.ceil(Math.sqrt(n*1.35)),6,30),rowsN=Math.ceil(n/cols),s=Math.min(W/(cols+1.5),H/(rowsN*.62+2.2)),x0=(W-(cols-.5)*s)/2,y0=H-(rowsN-1)*s*.62-s*.35;
  for(let i=0;i<n;i++){const r=Math.floor(i/cols),c=i%cols,x=x0+(c+(r%2)*.5)*s,y=y0+r*s*.62,k=s*.4,col=HUE[(i*7+r*3)%5];
    g.fillStyle='rgba(13,13,11,.2)';g.beginPath();g.ellipse(x+k*.35,y+k*.05,k*.95,k*.32,0,0,7);g.fill();
    g.fillStyle=col;g.beginPath();g.moveTo(x-k*.78,y-k*.08);g.quadraticCurveTo(x-k*.5,y-k*1.1,x-k*.3,y-k*2);g.lineTo(x+k*.3,y-k*2);g.quadraticCurveTo(x+k*.5,y-k*1.1,x+k*.78,y-k*.08);g.quadraticCurveTo(x,y+k*.32,x-k*.78,y-k*.08);g.fill();
    g.fillStyle=col==='#0D0D0B'?'rgba(255,255,255,.1)':'rgba(13,13,11,.12)';g.beginPath();g.moveTo(x+k*.12,y-k*2);g.lineTo(x+k*.3,y-k*2);g.quadraticCurveTo(x+k*.5,y-k*1.1,x+k*.78,y-k*.08);g.quadraticCurveTo(x+k*.6,y+k*.06,x+k*.3,y+k*.1);g.fill();
    g.fillStyle=TONE[i%4];g.beginPath();g.arc(x,y-k*2.42,k*.54,0,7);g.fill();g.fillStyle='#171411';g.beginPath();g.arc(x,y-k*2.46,k*.57,Math.PI*.98,Math.PI*2.02);g.fill()}}
function grow(){cancelAnimationFrame(cr);const f=()=>{shown+=(goal-shown)*(reduced?1:.14);if(Math.abs(goal-shown)<.5)shown=goal;crowd();if(shown!==goal)cr=requestAnimationFrame(f)};f()}
function est(){const b=+eb.value,d=+ed.value,c=+$('[name=mk]:checked').value,sp=b*d,mid=sp/c,lo=Math.round(mid*.7),hi=Math.round(mid*1.3);
  $('#ebV').textContent=inr(b);$('#edV').textContent=d+' days';[eb,ed].forEach(e=>e.style.setProperty('--p',(e.value-e.min)/(e.max-e.min)*100+'%'));
  $('#leads').textContent=`${lo.toLocaleString('en-IN')} to ${hi.toLocaleString('en-IN')}`;$('#spend').textContent=`leads from ${inr(sp)} of ad spend, at about ${inr(c)} each.${mid>420?' The crowd stops at 420.':' Each figure is one lead.'}`;goal=mid;grow()}
$('#est').oninput=est;$('#est').onsubmit=e=>e.preventDefault();est();new ResizeObserver(crowd).observe(cv);

/* ---------- small lists ---------- */
$('#tdl').innerHTML=['Team inbox with a live 24-hour reply timer','Broadcasts to customers who opted in, with the cost shown first','Leads from click-to-WhatsApp ads tagged for you','Chrome side panel for WhatsApp Web'].map(x=>`<li><svg viewBox="0 0 24 24" aria-hidden="true">${DRAW.ticks}</svg>${x}</li>`).join('');
$('#faq').innerHTML=FAQ.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');

/* ---------- portrait card: tap for the next brand colour pair [card, edge]. The first is the default ---------- */
const TINT=[['pink','lime'],['lime','pink'],['ink','pink'],['ink','lime'],['pink','ink'],['lime','ink']];let ti=0;
$('#tint').onclick=()=>{const [a,b]=TINT[ti=(ti+1)%TINT.length],c=$('#pic');c.style.setProperty('--card',`var(--${a})`);c.style.setProperty('--edge',`var(--${b})`)};

/* ---------- say "My account" to people who are already logged in ---------- */
try{if(Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k)))$$('[data-acct]').forEach(a=>a.textContent='My account')}catch{}

/* ---------- old links: /#catalog, /#p-meta and so on still work ---------- */
const OLD={catalog:'packages',estimator:'budget',bolu:'top',work:'about',how:'packages',faq:'questions'};
const oldLink=()=>{const h=location.hash.slice(1),id=h.startsWith('p-')&&h.slice(2);if(id&&P(id)){$('#packages').scrollIntoView();openPack(id)}else if(OLD[h])document.getElementById(OLD[h]).scrollIntoView()};
addEventListener('hashchange',oldLink);oldLink();

/* ---------- the day: scroll drives the 3D stage ---------- */
const stops=$$('.stop'),texts=stops.map(s=>s.firstElementChild),skies=$$('#stage i'),end=$('#end'),stage=$('#stage'),clock=$('#clock'),say=$('#say'),shelf=$('#shelf');
clock.innerHTML=['9 am','12:30','6:30','11:40','9 am'].map((t,i)=>`<button type="button" aria-label="${['Morning, 9 am','Midday, 12:30 pm','Evening, 6:30 pm','Night, 11:40 pm','Next morning, 9 am'][i]}">${t}</button>`).join('');
let tops=[],vh=1,endTop=0,dayEnd=0;
const measure=()=>{vh=innerHeight;tops=stops.map(s=>s.getBoundingClientRect().top+scrollY);endTop=end.getBoundingClientRect().top+scrollY;dayEnd=$('#packages').getBoundingClientRect().top+scrollY};
measure();addEventListener('resize',measure);addEventListener('load',measure);new ResizeObserver(measure).observe(document.body);
$$('button',clock).forEach((b,i)=>b.onclick=()=>scrollTo({top:tops[i]+(i?stops[i].offsetHeight-vh:0)*.45,behavior:reduced?'auto':'smooth'}));
const target=()=>{const y=scrollY;if(y>dayEnd+vh*.2)return 5;let f=0;for(let i=1;i<tops.length;i++)f+=clamp((y-(tops[i]-vh*.98))/(vh*.96));return f};
let f=target(),scene=null,last=performance.now(),mx=0,my=0,sayT=0,li=0;
const LINES=['Boost mat karo, bhai. Funnel banao.','Free audit. Zero gyaan.','DM karo GROW. Baaki main dekh lunga.','Likes se zyada, leads.'];
addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5)*2;my=(e.clientY/innerHeight-.5)*2},{passive:true});
function paint(now){
  const dt=clamp((now-last)/1000,0,.25);last=now;const y=scrollY,live=y<dayEnd||y+vh>endTop,tg=target();
  if(tg===5||Math.abs(tg-f)>1.6&&f>4)f=tg;else f+=(tg-f)*(reduced?1:1-Math.exp(-dt*7));if(Math.abs(tg-f)<.0004)f=tg;
  if(live){
    skies.forEach((s,i)=>{const k=clamp((f-(i+.28))/.42);s.style.clipPath=k<=0?'circle(0 at 72% 34%)':k>=1?'none':`circle(${(ease(k)*118).toFixed(2)}% at 72% 34%)`});
    if(f<4.5)texts.forEach((t,i)=>{const o=clamp(1.9-Math.abs(f-i)*5.4);t.style.opacity=o;t.style.visibility=o<.02?'hidden':''});
    if(scene&&!document.hidden)scene.render(f,dt)}
  const at=Math.min(4,Math.round(f));$$('button',clock).forEach((b,i)=>b.setAttribute('aria-current',i===at&&f<4.5));clock.classList.toggle('off',y>dayEnd-vh*.7);
  if(sayT>now&&live&&scene){const a=scene.anchor(),w=say.offsetWidth;say.style.transform=`translate(${clamp(a.x-20,12,innerWidth-w-12)}px,${Math.max(84,a.y-74)}px)`;say.classList.remove('off')}else say.classList.add('off');
  const sr=shelf.getBoundingClientRect();if(sr.bottom>0&&sr.top<vh)shelf.style.perspectiveOrigin=`${50+(reduced?0:mx*16)}% ${((vh*.5-sr.top)/sr.height*100).toFixed(1)}%`;
  if(!reduced)for(const id of ['#app','#pic']){const e=$(id),r=e.getBoundingClientRect();if(r.bottom>0&&r.top<vh){e.style.setProperty('--tx',mx.toFixed(3));e.style.setProperty('--ty',((r.top+r.height/2-vh/2)/vh*1.4).toFixed(3))}}
  requestAnimationFrame(paint)}
if(!window.__hold)requestAnimationFrame(paint);else window.__paint=paint;
addEventListener('click',e=>{if(!scene||e.target.closest('a,button,dialog,.band,footer,input'))return;if(scene.hitBolu(e.clientX,e.clientY)){scene.hop();say.textContent=LINES[li++%LINES.length];sayT=performance.now()+3200}});
(async()=>{try{const m=await import('./scene.js');scene=await m.createScene($('#c'),{reduced,mobile:Math.min(innerWidth,innerHeight)<620});window.__scene=scene;scene.render(f,.016);stage.classList.add('on')}catch(err){console.warn('3D is not available here',err);stage.classList.add('flat')}window.__ready=1})();
