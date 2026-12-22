// The customer's list and saving it: shared by the home page and /cart.
import {PRODUCTS,WHATSAPP} from './data.js';
export const SB='https://kicfxjxauadhbeqaiqpx.supabase.co',KEY='sb_publishable_ZjIxvMuRnUQVftAm0HppWw_fNaFWsXi'; // the publishable key, safe to publish
export const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
export const wa=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
export const SKIN={Ads:['#CCFF00','#0D0D0B'],'WhatsApp and DMs':['#FF3D9A','#0D0D0B'],Design:['#0D0D0B','#F5F2EA'],Video:['#CCFF00','#0D0D0B'],Websites:['#FF3D9A','#0D0D0B'],Digital:['#0D0D0B','#CCFF00']};
// saved as {"meta|0":1}: package id, plan number, how many
export const readCart=()=>{let c;try{c=JSON.parse(localStorage.getItem('ysd-cart2'))}catch{}return c&&typeof c==='object'&&!Array.isArray(c)?c:{}};
export const saveCart=c=>{try{localStorage.setItem('ysd-cart2',JSON.stringify(c))}catch{}window.ysdCount?.()};
export const lines=c=>Object.keys(c).map(k=>{const [id,i]=k.split('|'),p=PRODUCTS.find(x=>x.id===id),pl=p?.plans[+i];return pl&&pl[1]!=null?{k,p,pl,plan:+i,q:Math.min(99,Math.max(1,Math.floor(+c[k])||1))}:null}).filter(Boolean);
export const total=r=>r.reduce((a,x)=>a+x.pl[1]*x.q,0);
export const message=(r,note='')=>`Hi Your Social Dost! I'd like to order:\n\n${r.map(x=>`• ${x.p.name} (${x.pl[0]})${x.q>1?` × ${x.q}`:''}: ${inr(x.pl[1]*x.q)}`).join('\n')}\n\nTotal: ${inr(total(r))}${note.trim()?`\n\nNote: ${note.trim()}`:''}`;
export function session(){try{const k=Object.keys(localStorage).find(k=>/^sb-.+-auth-token$/.test(k)),s=JSON.parse(localStorage.getItem(k));return s?.access_token&&s.expires_at*1000>Date.now()+5000?s:null}catch{return null}}
const put=(table,row,token)=>fetch(`${SB}/rest/v1/${table}`,{method:'POST',keepalive:true,headers:{apikey:KEY,Authorization:'Bearer '+(token||KEY),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row)}).catch(()=>{});
let last='';
// So Niraj sees the enquiry in /admin, and a logged-in customer sees the order in their account.
export function record(r,channel,{name='',phone='',note='',email=''}={}){
  if(!r.length)return;const s=session(),items=r.map(x=>({id:x.p.id,name:x.p.name.replaceAll('‑','-'),plan:x.pl[0],qty:x.q,price:x.pl[1]})),t=total(r),cut=(v,n)=>v.trim().slice(0,n)||null;
  const sig=JSON.stringify([channel,items,name,phone,note]);if(sig===last)return;last=sig;
  put('enquiries',{items,total:t,currency:'INR',channel,page:location.pathname.slice(0,80),name:cut(name,80),phone:cut(phone,20),business:cut(note,500),email:cut(s?.user?.email||email,120)});
  if(s&&channel==='whatsapp')put('orders',{user_id:s.user.id,items,total:t,currency:'INR',note:note.trim().slice(0,500)},s.access_token)}
