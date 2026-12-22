// Customer login and account page. Same accounts as before: a one-tap link by email, no password.
import {PRODUCTS} from './data.js';
import {SB,KEY,SKIN,inr,wa,readCart,saveCart} from './order.js';
const $=s=>document.querySelector(s),panel=$('#panel'),acct=$('#acct');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NEXT={cart:'/cart',tickdost:'/tickdost'}; // where to go after logging in, from /login?next=cart
const keep={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};
const q=new URLSearchParams(location.search).get('next');if(Object.hasOwn(NEXT,q??''))keep.set('ysd-next',q);
const oldLink=/error_description=|error=/.test(location.hash+location.search);
let sb=null,user,email='',scene=null,wait=0;
try{sb=window.supabase.createClient(SB,KEY)}catch{}

const pose=p=>scene?.setPose(p);
function askEmail(msg=''){document.querySelectorAll('[data-acct]').forEach(a=>a.textContent='Log in');document.body.classList.remove('in-acct');acct.hidden=true;pose(null);
  panel.innerHTML=`<h1>andar aao, dost.</h1><p>See your packages, what they cost and how long they run.</p>
  <form id="f"><div><label for="em">Email address</label><input id="em" type="email" required autocomplete="email" placeholder="you@business.com" value="${esc(email)}"></div>
  ${msg?`<p class="msg" role="alert">${esc(msg)}</p>`:''}<button class="btn" id="go" type="submit">Email me a login link</button></form>
  <p class="note">No password needed. New here? This makes your account.</p>`;
  const i=$('#em');i.onfocus=()=>pose('text');i.onblur=()=>pose(null);
  $('#f').onsubmit=async e=>{e.preventDefault();email=i.value.trim();const b=$('#go');b.disabled=true;b.textContent='Sending…';const er=await send();er?askEmail(er):sent()}}
async function send(){try{const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:location.origin+'/'}});
  return !error?'':/rate|limit|seconds/i.test(error.message||'')?'Too many emails in a short time. Wait a minute, then try again.':'We couldn’t send the link. Check the email address and try again.'}catch{return 'We couldn’t reach the login service. Check your internet and try again.'}}
function sent(){pose('cheer');panel.innerHTML=`<h1>check your email.</h1><p>We sent a login link to <b>${esc(email)}</b>. Open it on this device and you’re in. Not there? Look in spam.</p>
  <div class="row"><button class="btn" id="again" type="button"></button><button class="btn line" id="other" type="button">Use a different email</button></div><p class="note" id="m" role="status"></p>`;
  $('#other').onclick=()=>{clearInterval(wait);askEmail()};const b=$('#again');
  const count=()=>{let n=60;clearInterval(wait);b.disabled=true;const t=()=>{b.textContent=n>0?`Send again in ${n}s`:'Send the link again';if(n--<=0){clearInterval(wait);b.disabled=false}};t();wait=setInterval(t,1000)};count();
  b.onclick=async()=>{b.disabled=true;b.textContent='Sending…';const er=await send();$('#m').textContent=er||'Sent again.';count()}}

/* ---------- packages ---------- */
const DAY=864e5,date=d=>new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}),days=n=>`${n} day${n===1?'':'s'}`;
const APP={tickdost:['/tickdost','Open TickDost']}; // apps that open from this page
// one package from my_packages(): what state it is in and how much time is left
function read(p){const end=p.ends_at?+new Date(p.ends_at):0,now=Date.now(),n=end?Math.max(0,Math.ceil((end-now)/DAY)):0,run=p.status==='active',
    state=p.status==='stopped'?'stopped':p.status==='delivered'?'delivered':end&&end<=now?'ended':p.kind==='project'?'working':end?(n<=7?'soon':'running'):'open';
  let full=p.starts_at?end-new Date(p.starts_at):0;if(!(full>0)||full<end-now)full=Math.max(end-now,30*DAY);
  const mo=+(/^(\d+) month/.exec(p.plan||'')||[])[1]||0;
  return {...p,n,state,live:['running','soon','open','working'].includes(state),pct:end?Math.max(3,Math.min(100,(end-now)/full*100)):100,
    left:{running:`${days(n)} left`,soon:n===1?'ends today':`${days(n)} left`,open:'running',working:'in progress',delivered:'delivered',ended:'ended',stopped:'stopped'}[state],
    cost:p.price==null?'As agreed on WhatsApp':p.kind==='project'?`${inr(p.price)}, one time`:mo?`${inr(p.price)} for ${p.plan}`:inr(p.price),
    till:state==='stopped'?'Stopped':state==='delivered'?'Done':p.kind==='project'?'Until it’s delivered':end?date(end):'No end date'}}
function card(p){const x=PRODUCTS.find(q=>q.id===p.product_id),[bg,on]=SKIN[x?.cat]||(p.product_id==='pingdost'?SKIN['WhatsApp and DMs']:SKIN.Digital),img=x?x.id:p.product_id==='pingdost'?'igdm':'';
  const again=['soon','ended'].includes(p.state)||(p.state==='running'&&p.n<=14),plan=x&&!x.early?x.plans.findIndex(q=>q[0]===p.plan):-1,app=p.live&&APP[p.product_id];
  const btn=again?(plan>=0?`<button class="btn sm" type="button" data-again="${esc(x.id)}|${plan}">Renew</button>`:`<a class="btn sm" href="${wa(`Hi Your Social Dost! I'd like to renew ${p.name}${p.plan?` (${p.plan})`:''}. My login email is ${user.email}.`)}">Renew on WhatsApp</a>`):'';
  return `<article class="pk ${p.state==='soon'?'soon':p.live||p.state==='delivered'?'':'over'}"><div class="art" style="--bg:${bg};--on:${on}">${img?`<img src="/3d/img/box/${img}.webp" width="660" height="660" alt="">`:`<b>${esc(p.name[0])}</b>`}</div>
    <div class="bd"><h3>${esc(p.name)}</h3><div class="left">${p.left}</div>${p.ends_at&&p.live?`<div class="bar" role="img" aria-label="${p.left}"><i style="width:${p.pct.toFixed(1)}%"></i></div>`:''}
    <dl><div><dt>Plan</dt><dd>${esc(p.plan||'Custom')}</dd></div><div><dt>Price</dt><dd>${esc(p.cost)}</dd></div><div><dt>${p.state==='ended'?'Ended on':'Valid till'}</dt><dd>${esc(p.till)}</dd></div></dl>
    ${btn||app?`<div class="row">${btn}${app?`<a class="btn sm ${btn?'line':''}" href="${app[0]}">${app[1]}</a>`:''}</div>`:''}</div></article>`}
function packages(rows,failed){const list=rows.map(read).sort((a,b)=>(a.ends_at?+new Date(a.ends_at):9e15)-(b.ends_at?+new Date(b.ends_at):9e15)),live=list.filter(p=>p.live),old=list.filter(p=>!p.live).reverse(),box=$('#packs');
  box.innerHTML=failed?'<p class="msg">We couldn’t load your packages. Refresh the page to try again.</p>':
    (live.length?`<div class="packs">${live.map(card).join('')}</div>`:`<div class="empty"><p><b>No package is running right now.</b> When you buy one, its price and end date show up here. Paid already? Message us with the email you logged in with, and we’ll add it.</p><div class="row"><a class="btn sm" href="/#packages">See the packages</a><a class="btn sm line" href="${wa(`Hi Your Social Dost! Please add my package to my account. My login email is ${user.email}.`)}">Message us</a></div></div>`)
    +(old.length?`<details class="old"><summary>Finished packages (${old.length})</summary><div class="packs">${old.map(card).join('')}</div></details>`:'');
  $('#run').hidden=!live.length;$('#run').innerHTML=live.map(p=>`<div><dt>${esc(p.name)}</dt><dd>${esc(p.left)}</dd><dd>${esc(p.cost)}. ${p.kind==='project'?'Runs until it’s delivered':p.ends_at?`Valid till ${esc(p.till)}`:'No end date'}.</dd></div>`).join('');
  const first=live.find(p=>p.ends_at);return failed?'':!live.length?'Nothing running right now. Your orders are below.':`${live.length===1?'One package is':`${live.length} packages are`} running.${first?` ${first.name} ends ${live.filter(p=>p.ends_at).length>1?'first, ':''}on ${first.till}.`:''}`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-again]');if(!b)return;const c=readCart();c[b.dataset.again]=c[b.dataset.again]||1;saveCart(c);location.href='/cart'});

/* ---------- account ---------- */
const tone=s=>/deliver|done|complete|paid/i.test(s)?'done':/progress|work|start/i.test(s)?'prog':'';
async function account(){clearInterval(wait);
  const next=keep.get('ysd-next');if(NEXT[next]){keep.del('ysd-next');location.replace(NEXT[next]);return}
  if(/access_token=/.test(location.hash))history.replaceState(null,'',location.pathname);
  document.body.classList.add('in-acct');document.title='My account | Your Social Dost';document.querySelectorAll('[data-acct]').forEach(a=>a.textContent='My account');acct.hidden=false;pose('wave');dispatchEvent(new Event('resize'));
  const hello=(n,line='')=>{panel.innerHTML=`<h1>${n?`hi, ${esc(n)}.`:'hi, dost.'}</h1><p>${esc(line||user.email||'')}</p><div class="row"><button class="btn line sm" id="out" type="button">Log out</button></div>`;$('#out').onclick=async()=>{await sb.auth.signOut()}};hello('');
  $('#packs').innerHTML='<p>Loading your packages…</p>';$('#orders').innerHTML='<p>Loading your orders…</p>';
  // user_id is checked here too, because the owner's login is allowed to read everyone's orders
  const [pr,or,pk]=await Promise.all([sb.from('profiles').select('name,phone,business').eq('id',user.id).maybeSingle(),sb.from('orders').select('id,items,total,status,created_at,pay_order_id').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30),sb.rpc('my_packages')]).catch(()=>[{},{error:1},{error:1}]);
  if(!user)return;const p=pr.data||{};$('#pName').value=p.name||'';$('#pPhone').value=p.phone||'';$('#pBiz').value=p.business||'';
  hello((p.name||'').split(' ')[0],packages(pk.data||[],!!pk.error));
  $('#orders').innerHTML=or.error?'<p class="msg">We couldn’t load your orders. Refresh the page to try again.</p>':!or.data.length?'<div class="ord"><p>No orders yet. Orders you send from the site while logged in show up here.</p></div>':
    or.data.map(o=>`<article class="ord"><header><div><b>Order #${esc(o.id)}</b> <time>${esc(date(o.created_at))}</time></div><em class="${tone(o.status||'')}">${esc(o.status||'Sent')}</em></header>
      <ul>${(Array.isArray(o.items)?o.items:[]).map(i=>`<li>${esc(i.name)}, ${esc(i.plan)}${i.qty>1?` × ${esc(i.qty)}`:''}</li>`).join('')}</ul><div><b>${inr(o.total)}</b>${o.pay_order_id?`<a href="/receipt?o=${encodeURIComponent(o.pay_order_id)}">Receipt</a>`:''}</div></article>`).join('')}
$('#prof').onsubmit=async e=>{e.preventDefault();const m=$('#saved');m.textContent='Saving…';
  try{const {error}=await sb.from('profiles').upsert({id:user.id,name:$('#pName').value.trim(),phone:$('#pPhone').value.trim(),business:$('#pBiz').value.trim(),updated_at:new Date().toISOString()});m.textContent=error?'Couldn’t save. Try again.':'Saved.'}catch{m.textContent='Couldn’t save. Try again.'}};

if(!sb)panel.innerHTML='<h1>andar aao, dost.</h1><p>Login couldn’t load just now. Refresh the page, or message us on WhatsApp.</p><div class="row"><a class="btn" href="https://wa.me/919767242478">Message on WhatsApp</a></div>';
else{const show=s=>{const u=s?.user||null;if(user!==undefined&&u?.id===user?.id)return;const was=user;user=u;setTimeout(()=>u?account():askEmail(was===undefined&&oldLink?'That login link has expired or was already used. Get a new one here.':''),0)};
  sb.auth.onAuthStateChange((_,s)=>{if(s||user!==undefined)show(s)});sb.auth.getSession().then(({data})=>show(data.session)).catch(()=>show(null))}

/* Bolu keeps you company: he checks his phone while you type and cheers when the link is sent */
(async()=>{try{const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,m=await import('./scene.js');scene=await m.createScene($('#c'),{reduced,mobile:Math.min(innerWidth,innerHeight)<620});
  let last=performance.now();const f=now=>{const dt=Math.min(Math.max((now-last)/1000,0),.25);last=now;const r=$('#c').getBoundingClientRect();if(!document.hidden&&r.bottom>0)scene.render(5,dt);requestAnimationFrame(f)};
  if(window.__hold)window.__draw=()=>{for(let i=0;i<8;i++)scene.render(5,.2)};else requestAnimationFrame(f);$('#c').classList.add('on')}catch(e){console.warn('3D is not available here',e);$('#c').replaceWith(Object.assign(new Image(),{id:'still',alt:'',src:'/3d/img/bolu-wave.webp'}))}window.__ready=1})();
