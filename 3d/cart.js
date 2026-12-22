// /cart: the customer's list, then online payment (Cashfree, see /pay.js) or WhatsApp.
import {SB,KEY,SKIN,inr,wa,readCart,saveCart,lines,total,message,record} from './order.js';
const $=s=>document.querySelector(s),root=$('#cart');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cart=readCart(),sess=null,pay=null,f={name:'',phone:'',email:'',note:''};
const tenDigits=s=>{let d=s.replace(/\D/g,'');if(d.length===12&&d.startsWith('91'))d=d.slice(2);if(d.length===11&&d.startsWith('0'))d=d.slice(1);return /^[6-9]\d{9}$/.test(d)?d:''};

function draw(){const r=lines(cart);
  if(!r.length){$('#sub').hidden=true;root.innerHTML='<div class="none"><div><h2>nothing here yet.</h2><p>Open a box on the shelf, pick a plan and add it.</p><a class="btn" href="/#packages">See the packages</a></div><img src="/3d/img/bolu-point.webp" width="623" height="614" alt=""></div>';return}
  root.innerHTML=`<div class="co"><div>${r.map(x=>`<article class="it"><div class="art" style="--bg:${SKIN[x.p.cat][0]}"><img src="/3d/img/box/${x.p.id}.webp" width="660" height="660" alt=""></div>
      <div><h2>${esc(x.p.name)}</h2>${x.p.plans.length>1?'':`<span>${esc(x.pl[0])}</span>`}</div><div class="cost">${inr(x.pl[1]*x.q)}</div>
      <div class="do">${x.p.plans.length>1?`<select data-plan="${esc(x.k)}" aria-label="Plan for ${esc(x.p.name)}">${x.p.plans.map((p,i)=>`<option value="${i}" ${i===x.plan?'selected':''}>${esc(p[0])}, ${inr(p[1])}</option>`).join('')}</select>`:''}
        <div class="qty"><button type="button" data-q="-1" data-k="${esc(x.k)}" aria-label="One less" ${x.q<2?'disabled style="opacity:.3"':''}>−</button><span>${x.q}</span><button type="button" data-q="1" data-k="${esc(x.k)}" aria-label="One more">+</button></div>
        <button type="button" class="rm" data-rm="${esc(x.k)}">Remove</button></div></article>`).join('')}</div>
    <form class="pay" id="f" novalidate><div class="sum"><span>Total</span><b>${inr(total(r))}</b></div>
      <div class="two"><div class="fld"><label for="cn">Your name</label><input id="cn" autocomplete="name" maxlength="80"></div><div class="fld"><label for="cp">WhatsApp number</label><input id="cp" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="10-digit mobile"></div></div>
      ${sess?`<small>Logged in as <b>${esc(sess.user.email)}</b>. This order will show in your account.</small>`:`<div class="fld"><label for="ce">Email for the receipt</label><input id="ce" type="email" autocomplete="email" maxlength="100" placeholder="you@business.com"></div><small><a href="/login?next=cart">Log in</a> with this email to see your packages and receipts in one place.</small>`}
      <div class="fld"><label for="cb">Business or note <span class="o">(optional)</span></label><textarea id="cb" maxlength="500" placeholder="Sharma Sweets, Vasai"></textarea></div>
      <p class="err" id="er" role="alert"></p>
      ${pay?`<button class="btn" id="go" type="submit">Pay ${inr(total(r))}</button>`:''}<a class="btn ${pay?'line':''}" id="wa" href="#">Send on WhatsApp</a>
      <small>${pay?(pay.mode==='production'?'Secure payment by Cashfree: UPI, cards and netbanking. ':'TEST MODE: no real money moves. '):'We confirm the scope with you before you pay anything. '}Ad spend is separate. By ordering you accept the <a href="/terms">terms</a> and <a href="/refunds">refund policy</a>.</small></form></div>`;
  for(const [id,k] of [['cn','name'],['cp','phone'],['ce','email'],['cb','note']]){const i=$('#'+id);if(i){i.value=f[k];i.oninput=()=>{f[k]=i.value;link()}}}link();
  $('#wa').onclick=()=>record(lines(cart),'whatsapp',f);$('#f').onsubmit=e=>{e.preventDefault();if(pay)start()}}
const link=()=>{$('#wa').href=wa(message(lines(cart),[f.name,f.note].filter(x=>x.trim()).join(', ')))};
const say=(m,id)=>{$('#er').textContent=m;if(id)$(id)?.focus()};
async function start(){const r=lines(cart),phone=tenDigits(f.phone),email=sess?.user.email||f.email.trim();
  if(!phone)return say('Enter your 10-digit WhatsApp number to pay online.','#cp');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return say('Enter your email so we can send your receipt.','#ce');
  say('');const b=$('#go');b.disabled=true;b.textContent='Opening secure payment…';record(r,'pay',{...f,email});
  try{await window.ysdPay.start('store',{cart:r.map(x=>({id:x.p.id,plan:x.plan,qty:x.q})),name:f.name.trim(),phone,email,note:f.note.trim()},(await fresh())?.access_token)}catch(e){say(e.message||'Payment couldn’t start. Please try again.')}
  b.disabled=false;b.textContent=`Pay ${inr(total(r))}`}
root.addEventListener('click',e=>{const q=e.target.closest('[data-q]'),x=e.target.closest('[data-rm]');if(x)delete cart[x.dataset.rm];else if(q){const k=q.dataset.k;cart[k]=Math.min(99,Math.max(1,(+cart[k]||1)+ +q.dataset.q))}else return;saveCart(cart);draw()});
root.addEventListener('change',e=>{const s=e.target.closest('[data-plan]');if(!s)return;const o=s.dataset.plan,n=o.split('|')[0]+'|'+s.value,c={};for(const k in cart)if(k!==n||k===o)c[k===o?n:k]=cart[k];cart=c;saveCart(cart);draw()});

let sb=null;const fresh=async()=>{try{return sb?(await sb.auth.getSession()).data.session:null}catch{return null}};
draw();
addEventListener('DOMContentLoaded',async()=>{try{sb=window.supabase.createClient(SB,KEY)}catch{}
  sess=await fresh();if(sess){const {data}=await sb.from('profiles').select('name,phone,business').eq('id',sess.user.id).maybeSingle().then(x=>x,()=>({}));f={...f,name:f.name||data?.name||'',phone:f.phone||data?.phone||'',note:f.note||data?.business||''};draw()}});
// The Pay button shows only while Cashfree is live. /cart?paytest also shows it in test mode.
(async()=>{let h=null;try{h=JSON.parse(sessionStorage.getItem('ysd-pay'))}catch{}
  if(!h)try{h=await(await fetch(SB+'/functions/v1/pay')).json();sessionStorage.setItem('ysd-pay',JSON.stringify(h))}catch{}
  if(h?.configured&&(h.mode==='production'||/[?&]paytest\b/.test(location.search))){pay=h;$('#sub').textContent='Check it, then pay online or send it on WhatsApp.';draw()}})();
