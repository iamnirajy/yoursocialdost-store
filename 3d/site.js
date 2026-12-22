// Runs on every page that uses site.css: phone menu, list count, "My account" label, and boxes that lean towards the pointer.
(()=>{const $=s=>document.querySelector(s),m=$('#menu'),n=$('#nav');
const tog=o=>{n.classList.toggle('open',o);m.setAttribute('aria-expanded',o)};
if(m){m.onclick=()=>tog(!n.classList.contains('open'));addEventListener('keydown',e=>{if(e.key==='Escape')tog(false)});addEventListener('click',e=>{if(!e.target.closest('.nav'))tog(false)})}
window.ysdCount=()=>{let c=0;try{c=Object.keys(JSON.parse(localStorage.getItem('ysd-cart2'))||{}).length}catch{}const b=$('#count');if(b)b.textContent=c};ysdCount();
try{if(Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k)))document.querySelectorAll('[data-acct]').forEach(a=>a.textContent='My account')}catch{}
const st=document.querySelectorAll('.stand');if(st.length&&!matchMedia('(prefers-reduced-motion:reduce)').matches)addEventListener('pointermove',e=>st.forEach(s=>{s.style.setProperty('--tx',(e.clientX/innerWidth*2-1).toFixed(2));s.style.setProperty('--ty',(e.clientY/innerHeight*2-1).toFixed(2))}),{passive:true})})();
