// Customer login and account page. Same accounts as before: a one-tap link by email, no password.
const SUPABASE_URL='https://kicfxjxauadhbeqaiqpx.supabase.co',SUPABASE_KEY='sb_publishable_ZjIxvMuRnUQVftAm0HppWw_fNaFWsXi'; // the publishable key, safe to publish
const $=s=>document.querySelector(s),panel=$('#panel'),acct=$('#acct');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NEXT={cart:'/store#cart',tickdost:'/tickdost'}; // where to go after logging in, from /login?next=cart
const keep={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};
const q=new URLSearchParams(location.search).get('next');if(Object.hasOwn(NEXT,q??''))keep.set('ysd-next',q);
const oldLink=/error_description=|error=/.test(location.hash+location.search);
let sb=null,user,email='',scene=null,wait=0;
try{sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY)}catch{}

const pose=p=>scene?.setPose(p);
function askEmail(msg=''){document.body.classList.remove('in');acct.hidden=true;pose(null);
  panel.innerHTML=`<h1>andar aao, dost.</h1><p>Track your orders, get receipts and open TickDost.</p>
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

const tone=s=>/deliver|done|complete|paid/i.test(s)?'done':/progress|work|start/i.test(s)?'prog':'';
async function account(){clearInterval(wait);
  const next=keep.get('ysd-next');if(NEXT[next]){keep.del('ysd-next');location.replace(NEXT[next]);return}
  if(/access_token=/.test(location.hash))history.replaceState(null,'',location.pathname);
  document.body.classList.add('in');acct.hidden=false;pose('wave');dispatchEvent(new Event('resize'));
  const hello=n=>{panel.innerHTML=`<h1>${n?`hi, ${esc(n)}.`:'hi, dost.'}</h1><p>${esc(user.email||'')}</p><div class="row"><button class="btn line" id="out" type="button">Log out</button></div>`;$('#out').onclick=async()=>{await sb.auth.signOut()}};hello('');
  $('#orders').innerHTML='<p>Loading your orders…</p>';
  // user_id is checked here too, because the owner's login is allowed to read everyone's orders
  const [pr,or]=await Promise.all([sb.from('profiles').select('name,phone,business').eq('id',user.id).maybeSingle(),sb.from('orders').select('id,items,total,status,created_at,pay_order_id').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30)]).catch(()=>[{},{error:1}]);
  if(!user)return;const p=pr.data||{};hello((p.name||'').split(' ')[0]);$('#pName').value=p.name||'';$('#pPhone').value=p.phone||'';$('#pBiz').value=p.business||'';
  $('#orders').innerHTML=or.error?'<p class="msg">We couldn’t load your orders. Refresh the page to try again.</p>':!or.data.length?'<div class="ord"><p style="margin-bottom:18px">No orders yet. Orders you send from the store while logged in show up here.</p><a class="btn" href="/#packages">See the packages</a></div>':
    or.data.map(o=>`<article class="ord"><header><div><b>Order #${esc(o.id)}</b> <time>${esc(new Date(o.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}))}</time></div><em class="${tone(o.status||'')}">${esc(o.status||'Sent')}</em></header>
      <ul>${(Array.isArray(o.items)?o.items:[]).map(i=>`<li>${esc(i.name)}, ${esc(i.plan)}${i.qty>1?` × ${esc(i.qty)}`:''}</li>`).join('')}</ul><footer><b>₹${esc(Number(o.total||0).toLocaleString('en-IN'))}</b>${o.pay_order_id?`<a href="/receipt?o=${encodeURIComponent(o.pay_order_id)}">Receipt</a>`:''}</footer></article>`).join('')}
$('#prof').onsubmit=async e=>{e.preventDefault();const m=$('#saved');m.textContent='Saving…';
  try{const {error}=await sb.from('profiles').upsert({id:user.id,name:$('#pName').value.trim(),phone:$('#pPhone').value.trim(),business:$('#pBiz').value.trim(),updated_at:new Date().toISOString()});m.textContent=error?'Couldn’t save. Try again.':'Saved.'}catch{m.textContent='Couldn’t save. Try again.'}};

if(!sb)panel.innerHTML='<h1>andar aao, dost.</h1><p>Login couldn’t load just now. Refresh the page, or message us on WhatsApp.</p><div class="row"><a class="btn" href="https://wa.me/919767242478">Message on WhatsApp</a></div>';
else{const show=s=>{const u=s?.user||null;if(user!==undefined&&u?.id===user?.id)return;const was=user;user=u;setTimeout(()=>u?account():askEmail(was===undefined&&oldLink?'That login link has expired or was already used. Get a new one here.':''),0)};
  sb.auth.onAuthStateChange((_,s)=>{if(s||user!==undefined)show(s)});sb.auth.getSession().then(({data})=>show(data.session)).catch(()=>show(null))}

/* Bolu keeps you company: he checks his phone while you type and cheers when the link is sent */
(async()=>{try{const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,m=await import('./scene.js');scene=await m.createScene($('#c'),{reduced,mobile:Math.min(innerWidth,innerHeight)<620});
  let last=performance.now();const f=now=>{const dt=Math.min(Math.max((now-last)/1000,0),.25);last=now;const r=$('#c').getBoundingClientRect();if(!document.hidden&&r.bottom>0)scene.render(5,dt);requestAnimationFrame(f)};
  if(window.__hold)window.__draw=()=>{for(let i=0;i<8;i++)scene.render(5,.2)};else requestAnimationFrame(f);$('#c').classList.add('on')}catch(e){console.warn('3D is not available here',e)}window.__ready=1})();
