// One shop, one day. The live 3D street behind the scroll story.
// f (0 to 4) is where the reader is in the day; 5 is the closing call-to-action.
import * as T from './vendor/three.min.js';
import {LOGO} from './logos.js';

const LIME='#CCFF00', PINK='#FF3D9A', INK='#0D0D0B', CHALK='#F5F2EA';
const SERIF='"New York","Source Serif 4",Georgia,serif', SANS='"Inter",system-ui,sans-serif';
const {MathUtils:{lerp,clamp,smoothstep,damp}}=T;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const back=t=>{t=clamp(t,0,1);const c=1.4;return 1+(c+1)*(t-1)**3+c*(t-1)**2};

/* ---------- materials and small builders ---------- */
const mats={};
const mat=(color,rough=.55,o={})=>{const k=color+rough+JSON.stringify(o);return mats[k]??=new T.MeshStandardMaterial({color,roughness:rough,...o})};
const mesh=(g,m,x=0,y=0,z=0,shadow=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;return o};
const box=(w,h,d,m,x,y,z,r=.05)=>mesh(new T.RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01)),m,x,y,z);
const cyl=(a,b,h,m,x,y,z,s=28)=>mesh(new T.CylinderGeometry(a,b,h,s),m,x,y,z);
const ball=(r,m,x,y,z,s=28)=>mesh(new T.SphereGeometry(r,s,Math.round(s*.7)),m,x,y,z);
const group=(...c)=>{const g=new T.Group();if(c.length)g.add(...c);return g};
function roundShape(w,h,r,S=T.Shape){const s=new S(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const extrude=(s,d,b=.04)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:18});g.translate(0,0,-d/2);return g};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const rr=(g,x,y,w,h,r,fill)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()};
const text=(g,s,x,y,font,fill,align='left')=>{g.font=font;g.fillStyle=fill;g.textAlign=align;g.fillText(s,x,y)};
const face=(w,h,tex,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,transparent:true,roughness:.6,...o}));m.receiveShadow=true;return m};

/* ---------- Bolu, built to the model sheet ---------- */
class Limb{ // a tube that can be re-posed every frame
  constructor(r,m,seg=16,rad=12){this.r=r;this.seg=seg;this.rad=rad;const n=(seg+1)*(rad+1),g=this.g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));
    const ix=[];for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;ix.push(a,a+1,b,b,a+1,b+1)}g.setIndex(ix);
    this.mesh=mesh(g,m);this.mesh.frustumCulled=false;this.end=V()}
  pose(a,c,b){const P=this.g.attributes.position,N=this.g.attributes.normal,z=V(0,0,1),p=V(),t=V(),n=V(),q=V();let k=0;
    for(let i=0;i<=this.seg;i++){const u=i/this.seg,v=1-u;
      p.set(0,0,0).addScaledVector(a,v*v).addScaledVector(c,2*u*v).addScaledVector(b,u*u);
      t.set(0,0,0).addScaledVector(a,-2*v).addScaledVector(c,2*v-2*u).addScaledVector(b,2*u).normalize();
      n.crossVectors(t,z).normalize();q.crossVectors(t,n);
      for(let j=0;j<=this.rad;j++,k++){const h=j/this.rad*Math.PI*2,cx=Math.cos(h),sx=Math.sin(h);
        const nx=n.x*cx+q.x*sx,ny=n.y*cx+q.y*sx,nz=n.z*cx+q.z*sx;
        P.setXYZ(k,p.x+nx*this.r,p.y+ny*this.r,p.z+nz*this.r);N.setXYZ(k,nx,ny,nz)}}
    P.needsUpdate=N.needsUpdate=true;this.end.copy(t)}
}
function makeBolu(low){
  const K=1/158, root=group(), body=group(), D=.6;
  const pinkM=new T.MeshPhysicalMaterial({color:PINK,roughness:.32,clearcoat:low?0:.55,clearcoatRoughness:.28});
  const black=mat('#0b0b0a',.22), white=mat('#fbfaf6',.55), lime=mat(LIME,.4), pink=mat(PINK,.45);
  // outline from the logo: a round bubble with the tail at the bottom left
  const s=new T.Shape(),X=x=>(x-150)*K,Y=y=>(130-y)*K;
  s.moveTo(X(150),Y(0));s.lineTo(X(180),Y(0));s.absarc(X(180),Y(120),120*K,Math.PI/2,0,true);s.lineTo(X(300),Y(140));
  s.absarc(X(180),Y(140),120*K,0,-Math.PI/2,true);s.lineTo(X(104),Y(260));s.quadraticCurveTo(X(45),Y(262),X(-12),Y(294));
  s.quadraticCurveTo(X(4),Y(240),X(0),Y(175));s.lineTo(X(0),Y(120));s.absarc(X(120),Y(120),120*K,Math.PI,Math.PI/2,true);s.lineTo(X(150),Y(0));
  let raw=s.getPoints(26);const pts=[];{ // even spacing, tail tip kept
    const L=[0];for(let i=1;i<raw.length;i++)L.push(L[i-1]+raw[i].distanceTo(raw[i-1]));const tot=L.at(-1),n=low?110:170;let j=0;
    for(let i=0;i<n;i++){const d=i/n*tot;while(L[j+1]<d)j++;const u=(d-L[j])/((L[j+1]-L[j])||1);pts.push(raw[j].clone().lerp(raw[j+1],u))}
    const tip=new T.Vector2(X(-12),Y(294));let bi=0;pts.forEach((p,i)=>{if(p.distanceTo(tip)<pts[bi].distanceTo(tip))bi=i});pts[bi].copy(tip)}
  const M=low?34:52,n=pts.length,pos=[],ix=[],e=.72;
  // inner rings use the round bubble without its tail, so the tail grows out of the rim with no crease
  const base=pts.map(p=>{const a=Math.atan2(p.y,-p.x);let b=pts[0],d=9;for(const q of pts){if(q.x<0)continue;const w=Math.abs(Math.atan2(q.y,q.x)-a);if(w<d){d=w;b=q}}return p.x<0&&p.y<0?new T.Vector2(-b.x,b.y):p});
  for(let i=0;i<=M;i++){const a=i/M*Math.PI,k=Math.sin(a)**e,zz=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**e*D;
    for(let j=0;j<n;j++){const p=pts[j],b=base[j],u=smoothstep(k,.55,1)**1.6,tail=smoothstep(p.length(),1.02,1.45);pos.push(lerp(b.x,p.x,u)*k,lerp(b.y,p.y,u)*k,zz*lerp(1,.5,tail*u))}}
  for(let i=0;i<M;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;ix.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
  // winding check: the front pole must face the camera
  if(g.attributes.normal.getZ(n*2)<0){for(let i=0;i<ix.length;i+=3){const q=ix[i];ix[i]=ix[i+1];ix[i+1]=q}g.setIndex(ix);g.computeVertexNormals()}
  const skin=mesh(g,pinkM);body.add(skin);
  const ray=new T.Raycaster(),zAt=(x,y)=>{ray.set(V(x,y,5),V(0,0,-1));return ray.intersectObject(skin)[0]?.point.z??D};
  skin.updateMatrixWorld();
  const eyes=[-1,1].map(k=>{const x=k*.2+.0,y=.17,h=group(mesh(new T.CapsuleGeometry(.108,.24,10,22),black),ball(.042,mat('#ffffff',.2,{emissive:'#ffffff',emissiveIntensity:.5}),-.04,.14,.085,14));
    h.children[1].scale.set(1,1.35,.5);h.position.set(x,y,zAt(x,y)+.005);h.scale.z=.62;body.add(h);return h});
  body.add(ball(.105,lime,0,-.13,zAt(0,-.13)+.05));
  const smile=new T.QuadraticBezierCurve3(V(-.25,-.36),V(.01,-.6),V(.27,-.32)),sp=smile.getPoints(20).map(p=>V(p.x,p.y,zAt(p.x,p.y)+.012));
  body.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sp),30,.034,10),black),ball(.034,black,sp[0].x,sp[0].y,sp[0].z,12),ball(.034,black,sp[20].x,sp[20].y,sp[20].z,12));
  [-1,1].forEach(k=>{const c=new T.CircleGeometry(1,30),p=c.attributes.position;for(let i=0;i<p.count;i++){const x=k*.5+p.getX(i)*.15,y=-.2+p.getY(i)*.085;p.setXYZ(i,x,y,zAt(x,y)+.008)}c.computeVertexNormals();
    const m=mesh(c,new T.MeshStandardMaterial({color:'#e0186f',transparent:true,opacity:.42,roughness:.6}),0,0,0,false);body.add(m)});
  // arms and gloves
  const glove=()=>{const h=group(ball(.155,white,0,-.13,0),mesh(new T.TorusGeometry(.105,.05,12,24),white,0,.02,0));h.children[0].scale.set(1,1.1,.75);h.children[1].rotation.x=Math.PI/2;
    [-.085,0,.085].forEach((x,i)=>{const f=mesh(new T.CapsuleGeometry(.052,.1,6,12),white,x*1.1,-.285,0);f.rotation.z=x*1.6;h.add(f)});
    const th=mesh(new T.CapsuleGeometry(.05,.08,6,12),white,.15,-.12,.03);th.rotation.z=.9;h.add(th);return h};
  const arms=[-1,1].map(k=>{const l=new Limb(.072,black),h=glove();if(k>0)h.scale.x=-1;body.add(l.mesh,h);return{k,l,h,to:V(k*1.3,-.85,.1),cur:V(k*1.3,-.85,.1)}});
  // legs and sneakers
  const shoe=()=>{const g=group(),up=ball(.25,lime,0,.17,.12);up.scale.set(.82,.72,1.28);const ank=cyl(.15,.19,.24,lime,0,.27,-.06);const cuff=mesh(new T.TorusGeometry(.14,.055,12,24),lime,0,.39,-.06);cuff.rotation.x=Math.PI/2;
    const sole=mesh(new T.CapsuleGeometry(.21,.26,8,24),mat(CHALK,.6),0,.055,.1);sole.rotation.x=Math.PI/2;sole.scale.set(1.05,1.05,.3);g.add(up,ank,cuff,sole);
    [0,1].forEach(i=>{const c=new T.QuadraticBezierCurve3(V(-.13,.29-i*.045,.2+i*.09),V(0,.4-i*.05,.26+i*.09),V(.13,.29-i*.045,.2+i*.09));g.add(mesh(new T.TubeGeometry(c,12,.02,8),pink,0,0,0,false))});return g};
  const legs=[-1,1].map(k=>{const l=new Limb(.085,black),s=shoe();root.add(l.mesh,s);return{k,l,s}});
  const phone=group(box(.36,.64,.05,mat(INK,.3),0,0,0,.05),mesh(new T.PlaneGeometry(.3,.56),new T.MeshBasicMaterial({color:'#25D366'}),0,0,.028,false));phone.visible=false;body.add(phone);
  const glow=new T.PointLight('#7dffb0',0,3,2);glow.position.set(0,-.3,1.4);body.add(glow);
  root.add(body);root.scale.setScalar(.8);
  const st={x:-1.3,z:1.5,ry:0,walk:0,jump:0};
  const POSE={ // [left hand, right hand]
    wave:t=>[V(-1.28,-.85,.1),V(1.32+Math.sin(t*7)*.16,.62,.25)],
    point:t=>[V(-1.62,.38+Math.sin(t*3)*.05,.2),V(1.2,-.8,.15)],
    usher:t=>[V(-1.28,-.7,.3),V(1.62,.05+Math.sin(t*3)*.08,.45)],
    text:t=>[V(-.42,-.62+Math.sin(t*9)*.02,1.12),V(.42,-.62+Math.sin(t*11)*.025,1.12)],
    cheer:t=>[V(-1.3+Math.sin(t*9)*.08,.85,.15),V(1.3-Math.sin(t*9)*.08,.85,.15)]};
  return{root,body,eyes,st,hop(){st.jump=1},
    update(t,dt,to,pose,look){
      const dx=to.x-st.x,dz=to.z-st.z,far=Math.hypot(dx,dz);
      if(far>30){st.x=to.x;st.z=to.z}
      const k=1-Math.exp(-dt*3.2),mx=dx*k,mz=dz*k;st.x+=mx;st.z+=mz;
      const sp=clamp(Math.hypot(mx,mz)/Math.max(dt,.001),0,6),w=clamp(sp/1.6,0,1);st.walk+=dt*(5+sp*1.6)*w;
      const want=w>.25?Math.atan2(dx,dz)*.75:to.ry;st.ry=damp(st.ry,want,7,dt);
      st.jump=Math.max(0,st.jump-dt*1.7);
      const j=Math.sin(st.jump*Math.PI),cheer=pose==='cheer'?Math.abs(Math.sin(t*4.4))*.3:0,air=j*.75+cheer;
      root.position.set(st.x,air*.8,st.z);root.rotation.y=st.ry;
      const br=Math.sin(t*2.1)*.02,sq=1+(cheer?-.05+cheer*.25:0)+br*.5;
      body.position.y=1.86+br+Math.abs(Math.sin(st.walk))*.07*w;body.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
      body.rotation.z=Math.sin(st.walk)*.07*w+Math.sin(t*1.3)*.02;
      body.rotation.y=damp(body.rotation.y,look.x*.38,5,dt);body.rotation.x=damp(body.rotation.x,(pose==='text'?.12:0)-look.y*.16,5,dt);
      const bl=(t%3.7)<.13||(t%8.3)<.12?.12:1;eyes.forEach(e=>e.scale.y=damp(e.scale.y,bl,38,dt));
      const P=POSE[pose](t);
      arms.forEach((a,i)=>{const sw=Math.sin(st.walk+(i?Math.PI:0))*.4*w;a.to.copy(P[i]);a.to.z+=sw;a.cur.lerp(a.to,1-Math.exp(-dt*9));
        const sh=V(a.k*.9,-.22,.02),c=V(a.k*Math.max(1.32,Math.abs(a.cur.x)+.04),(sh.y+a.cur.y)/2-(a.cur.y>0?.42:-.12),a.cur.z*.45);
        a.l.pose(sh,c,a.cur);a.h.position.copy(a.cur);a.h.quaternion.setFromUnitVectors(V(0,-1,0),a.l.end)});
      legs.forEach((l,i)=>{const ph=st.walk+(i?Math.PI:0),z=Math.sin(ph)*.42*w,y=Math.max(0,Math.cos(ph))*.24*w-air*.0,h=V(l.k*.27,1.12,0),b=V(l.k*.33,.36+y,z-.05);
        l.l.pose(h,V(l.k*.36,.75,z*.4+.06),b);l.s.position.set(l.k*.33,y,z);l.s.rotation.set(-Math.sin(ph)*.35*w+air*.35,l.k*.28,0)});
      const tx=pose==='text';phone.visible=tx;if(tx){phone.position.set(0,-.5,1.16);phone.rotation.set(-.5,Math.PI,0)}glow.intensity=damp(glow.intensity,tx?1.1:0,5,dt);
    }};
}

/* ---------- the shop ---------- */
function makeShop(){
  const g=group(),wall=mat('#fffdf6',.8),ink=mat(INK,.5),wood=mat('#2a2925',.7),W=5.2,H=3,D=2.8;
  // shell with an open front
  g.add(box(W,H,.18,wall,0,H/2,-D+.09),box(.18,H,D,wall,-W/2+.09,H/2,-D/2),box(.18,H,D,wall,W/2-.09,H/2,-D/2),box(W+.1,.22,D+.1,wall,0,H+.1,-D/2),box(W,.14,D+.3,ink,0,.07,-D/2+.15));
  g.add(box(.6,H,.3,wall,-W/2+.3,H/2,-.05),box(.6,H,.3,wall,W/2-.3,H/2,-.05));
  // shelves with stock
  const cols=[LIME,PINK,'#ffffff',INK,PINK,LIME];let q=0;
  for(let r=0;r<3;r++){g.add(box(W-.7,.07,.5,wood,0,.95+r*.68,-D+.42));for(let i=0;i<9;i++){const h=.26+((i*7+r*5)%4)*.07,c=mat(cols[(i*2+r+q++)%6],.5);
    g.add((i+r)%3?box(.3,h,.28,c,-1.95+i*.49,.99+r*.68+h/2,-D+.42,.03):cyl(.13,.13,h,c,-1.95+i*.49,.99+r*.68+h/2,-D+.42,18))}}
  // counter with jars and two glasses of chai
  g.add(box(3.7,.95,.6,mat(PINK,.5),0,.6,-.35,.06),box(3.9,.1,.75,wall,0,1.12,-.33,.04));
  [-1.5,-1.12,-.74].forEach((x,i)=>g.add(cyl(.15,.15,.34,new T.MeshStandardMaterial({color:[LIME,'#ffffff',PINK][i],roughness:.15,transparent:true,opacity:.92}),x,1.34,-.35),cyl(.16,.16,.07,ink,x,1.55,-.35)));
  [.95,1.22].forEach(x=>g.add(cyl(.075,.055,.17,mat('#b8632a',.25),x,1.26,-.2)));
  g.add(box(.5,.32,.36,ink,1.65,1.33,-.35,.05));
  // rolling shutter
  const slats=new T.InstancedMesh(new T.BoxGeometry(W-1.15,.166,.07),mat('#d9d6cc',.45,{metalness:.25}),19);slats.castShadow=slats.receiveShadow=true;g.add(slats);
  const m4=new T.Matrix4(),shut=k=>{for(let i=0;i<19;i++){const y=.22+i*.158+(1-k)*2.95,on=y<3.02;m4.makeScale(on?1:0,on?1:0,on?1:0);m4.setPosition(0,Math.min(y,3),.06);slats.setMatrixAt(i,m4)}slats.instanceMatrix.needsUpdate=true};shut(0);
  g.add(cyl(.17,.17,W-1.1,mat('#d9d6cc',.45),0,3.02,.02));g.children.at(-1).rotation.z=Math.PI/2;
  // striped awning
  const aw=group(),N=11,sw=(W+.3)/N;for(let i=0;i<N;i++){const m=i%2?wall:mat(PINK,.55),x=-(W+.3)/2+sw*(i+.5);const p=box(sw,.06,1.35,m,x,0,.66,.02);const sc=mesh(new T.CylinderGeometry(sw/2,sw/2,.05,20,1,false,0,Math.PI),m,x,-.02,1.33);sc.rotation.set(Math.PI/2,Math.PI/2,0);sc.rotation.order='YXZ';sc.rotation.set(0,-Math.PI/2,Math.PI/2);aw.add(p,sc)}
  aw.position.set(0,3.02,.12);aw.rotation.x=.36;g.add(aw);
  // packets hanging from the awning
  const strips=[];[-1.75,-1.35,1.4,1.8].forEach((x,k)=>{const s=group();for(let i=0;i<5;i++)s.add(box(.24,.22,.04,mat([LIME,PINK,'#ffffff',INK][(i+k)%4],.35),0,-.14-i*.25,0,.03));s.position.set(x,2.76,.95);strips.push(s);g.add(s)});
  // signboard
  const lit=canvasTex(1560,270,(c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);text(c,'aapki dukaan',w/2-14,186,`800 176px ${SERIF}`,LIME,'center');const m=c.measureText('aapki dukaan').width;c.beginPath();c.arc(w/2-14+m/2+30,170,19,0,7);c.fillStyle=PINK;c.fill()});
  const signT=canvasTex(1560,270,(c,w,h)=>{c.fillStyle=INK;c.fillRect(0,0,w,h);c.drawImage(lit.image,0,0)});
  const signM=new T.MeshStandardMaterial({map:signT,emissive:'#ffffff',emissiveMap:lit,emissiveIntensity:.25,roughness:.5});
  g.add(box(W+.24,1.02,.26,ink,0,3.82,.1,.06));const sf=mesh(new T.PlaneGeometry(W,.9),signM,0,3.82,.236,false);g.add(sf);
  // roof: parapet, water tank, dish
  g.add(box(W+.1,.42,.14,wall,0,3.4,-D),box(.14,.42,D,wall,-W/2+.02,3.4,-D/2),box(.14,.42,D,wall,W/2-.02,3.4,-D/2));
  const tank=group(cyl(.6,.6,.95,ink,0,.6,0),cyl(.62,.62,.05,ink,0,.42,0),cyl(.62,.62,.05,ink,0,.78,0),cyl(.26,.6,.2,ink,0,1.17,0),cyl(.2,.2,.1,ink,0,1.3,0),box(1.2,.14,1.2,wall,0,.06,0));tank.position.set(-1.45,3.25,-1.75);g.add(tank);
  const dish=mesh(new T.SphereGeometry(.42,28,12,0,7,0,.95),new T.MeshStandardMaterial({color:'#fffdf6',side:T.DoubleSide,roughness:.5}),1.6,4.05,-1.6);dish.rotation.set(1.1,0,-.5);g.add(cyl(.04,.04,.85,ink,1.6,3.6,-1.6,10),dish);
  // wall clock on the left pillar shows the story time
  const ck=group(),rim=cyl(.25,.25,.08,ink,0,0,0,36),fc=cyl(.215,.215,.09,wall,0,0,.005,36);rim.rotation.x=fc.rotation.x=Math.PI/2;
  const hh=group(box(.03,.12,.015,ink,0,.05,0,.005)),mh=group(box(.022,.17,.015,mat(PINK,.4),0,.075,0,.005));hh.position.z=.055;mh.position.z=.065;ck.add(rim,fc,hh,mh);ck.position.set(-2.3,2.12,.14);g.add(ck);
  // plant and crate
  const pl=group(cyl(.24,.17,.4,mat('#c4552d',.8),0,.2,0));for(let i=0;i<9;i++){const l=ball(.17,mat(i%2?'#2e7d3c':'#3d9a4c',.7),Math.cos(i*2.4)*.17,.55+(i%3)*.15,Math.sin(i*2.4)*.17,12);l.scale.set(.8,1.15,.8);pl.add(l)}pl.position.set(2.55,0,.65);g.add(pl);
  const cr=group(box(.8,.32,.55,mat('#c99a5b',.85),0,.16,0,.03));for(let i=0;i<8;i++)cr.add(ball(.115,mat(i%3?LIME:PINK,.45),-.28+(i%4)*.19,.36,-.12+(i>3)*.23,14));cr.position.set(-1.85,0,.72);g.add(cr);
  return{g,shut,strips,signM,clock(h){hh.rotation.z=-(h%12)/12*Math.PI*2;mh.rotation.z=-(h%1)*Math.PI*2}};
}

/* ---------- people ---------- */
const TONE=['#8d5a3b','#a86f49','#6f4329','#bb8359'],CLOTH=['#ffffff',INK,PINK,'#ffffff','#ff9ccb',INK,PINK];
function makePeg(i){
  const cloth=mat(i%5===3?'#fff1c9':CLOTH[i%7],.6),hair=mat('#171411',.7),g=group();
  const prof=[[.001,0],[.27,0],[.29,.05],[.27,.2],[.2,.55],[.15,.7],[.09,.76],[.001,.77]].map(p=>new T.Vector2(...p));
  const b=mesh(new T.LatheGeometry(prof,26),cloth),h=ball(.2,mat(TONE[i%4],.6),0,.93,0,24),hr=mesh(new T.SphereGeometry(.212,24,14,0,7,0,1.45),hair,0,.95,-.015);hr.rotation.x=-.32;g.add(b,h,hr);
  if(i%2)g.add(ball(.1,hair,0,1.04,-.2,16));
  g.add(ball(.022,hair,-.07,.94,.187,8),ball(.022,hair,.07,.94,.187,8));
  if(i%3===0){const bag=box(.2,.24,.09,mat(i%2?LIME:PINK,.5),.29,.3,.04,.03);g.add(bag)}
  g.scale.setScalar(1.12+((i*37)%10)*.016);return g;
}

/* ---------- autorickshaw ---------- */
function makeAuto(){
  const g=group(),k=mat(INK,.35),l=mat(LIME,.4),w=mat('#fffdf6',.5),gl=mat('#cfe3e6',.12,{transparent:true,opacity:.55});
  const s=new T.Shape();s.moveTo(-1.15,.32);s.lineTo(1,.32);s.quadraticCurveTo(1.32,.36,1.3,.66);s.quadraticCurveTo(1.22,1.02,.9,1.08);s.lineTo(.62,1.08);s.lineTo(.5,.6);s.lineTo(-.05,.6);s.lineTo(-.12,1.06);s.lineTo(-1.1,1.06);s.quadraticCurveTo(-1.28,.8,-1.15,.32);
  g.add(mesh(extrude(s,.98,.05),k));
  const r=new T.Shape();r.moveTo(-1.18,1.12);r.quadraticCurveTo(-1.28,1.9,-.85,1.98);r.lineTo(.38,1.98);r.quadraticCurveTo(.72,1.95,.8,1.72);r.lineTo(.7,1.68);r.lineTo(-.55,1.68);r.lineTo(-.62,1.12);
  g.add(mesh(extrude(r,1.02,.05),l));
  const ws=box(.05,.72,.98,gl,.8,1.38,0,.02);ws.rotation.z=.24;ws.castShadow=false;g.add(ws,box(.05,.7,.05,k,.8,1.38,.52),box(.05,.7,.05,k,.8,1.38,-.52));g.children.slice(-2).forEach(o=>o.rotation.z=.24);
  g.add(box(.72,.3,.9,mat(PINK,.6),-.55,.95,0,.08));
  const wheels=[[.92,0],[-.78,.5],[-.78,-.5]].map(([x,z])=>{const h=group(mesh(new T.TorusGeometry(.2,.085,12,26),mat('#161614',.7)),cyl(.12,.12,.1,w,0,0,0,18));h.children[1].rotation.x=Math.PI/2;h.position.set(x,.28,z);g.add(h);return h});
  const lampM=new T.MeshStandardMaterial({color:'#fff6d6',emissive:'#ffe9a8',emissiveIntensity:.3});const lamp=mesh(new T.SphereGeometry(.13,20,14),lampM,1.3,.74,0,false);g.add(lamp);
  const driver=group(ball(.19,mat(TONE[0],.6),0,.4,0,20),cyl(.14,.2,.4,mat('#c9a26a',.7),0,.05,0,18),mesh(new T.SphereGeometry(.2,20,12,0,7,0,1.4),mat('#171411',.7),0,.42,0));driver.position.set(.2,1.02,0);g.add(driver);
  return{g,wheels,lampM};
}

/* ---------- ad phone, page doorway, chat bubbles, platform tiles ---------- */
function makePhone(){
  const g=group(),w=2.3,h=4.5;
  g.add(mesh(extrude(roundShape(w,h,.34),.2,.05),mat(INK,.25)));
  const tex=canvasTex(660,1300,(c,W,H)=>{
    rr(c,0,0,W,H,78,'#fffdf8');rr(c,W/2-95,26,190,46,23,INK);
    c.beginPath();c.arc(74,156,38,0,7);c.fillStyle=INK;c.fill();text(c,'a.',72,168,`800 40px ${SERIF}`,LIME,'center');
    text(c,'aapki dukaan',130,150,`700 34px ${SANS}`,INK);text(c,'Sponsored',130,188,`500 27px ${SANS}`,'#77766f');
    c.fillStyle=PINK;c.fillRect(0,226,W,640);
    c.save();c.translate(W/2,520);for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.beginPath();c.moveTo(0,0);c.lineTo(-52,-520);c.lineTo(52,-520);c.fillStyle='rgba(255,255,255,.12)';c.fill()}c.restore();
    rr(c,205,430,250,290,26,LIME);c.lineWidth=16;c.strokeStyle=INK;c.beginPath();c.arc(W/2,430,62,Math.PI,0);c.stroke();text(c,'naya',W/2,560,`800 62px ${SERIF}`,INK,'center');text(c,'stock',W/2,628,`800 62px ${SERIF}`,INK,'center');
    text(c,'10 min door, station ke paas',W/2,810,`600 36px ${SANS}`,INK,'center');
    c.fillStyle='#1fa855';c.fillRect(0,866,W,104);text(c,'Send WhatsApp message',34,930,`700 36px ${SANS}`,'#fff');text(c,'›',W-52,934,`600 56px ${SANS}`,'#fff');
    c.lineWidth=7;c.strokeStyle=INK;c.lineJoin='round';const hx=62,hy=1040;c.beginPath();c.moveTo(hx,hy+30);c.bezierCurveTo(hx-60,hy-10,hx-24,hy-52,hx,hy-18);c.bezierCurveTo(hx+24,hy-52,hx+60,hy-10,hx,hy+30);c.fillStyle=PINK;c.fill();
    c.beginPath();c.arc(150,1030,27,2.2,8);c.lineTo(132,1060);c.closePath();c.stroke();c.beginPath();c.moveTo(205,1010);c.lineTo(262,1005);c.lineTo(232,1058);c.lineTo(224,1032);c.closePath();c.stroke();
    text(c,'Aaj hi aa jao, dost.',34,1130,`500 33px ${SANS}`,INK);rr(c,W/2-110,H-44,220,12,6,INK)});
  const s=face(w-.12,h-.12,tex,{emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:.12});s.position.z=.153;g.add(s);g.position.y=h/2+.62;return{g:group(g,box(2.7,.5,.9,mat(LIME,.5),0,.25,0,.08)),s};
}
function makePage(){
  const w=3.1,h=4.7,dw=1.45,dh=1.95,g=group(),s=roundShape(w,h,.22),hole=new T.Path(),y0=-h/2+.1;
  hole.moveTo(-dw/2,y0);hole.lineTo(-dw/2,y0+dh-.5);hole.absarc(0,y0+dh-.72,dw/2,Math.PI,0,true);hole.lineTo(dw/2,y0);hole.closePath();s.holes.push(hole);
  g.add(mesh(extrude(s,.24,.04),mat('#fffdf6',.5)));
  const tex=canvasTex(930,1410,(c,W,H)=>{
    c.fillStyle=INK;c.beginPath();c.roundRect(0,0,W,120,[60,60,0,0]);c.fill();[PINK,LIME,'#fff'].forEach((q,i)=>{c.beginPath();c.arc(62+i*44,62,14,0,7);c.fillStyle=q;c.fill()});
    rr(c,220,30,W-270,62,31,'#33332e');text(c,'aapkidukaan.in',256,73,`500 34px ${SANS}`,CHALK);
    text(c,'naya stock',70,270,`800 124px ${SERIF}`,INK);text(c,'aa gaya.',70,388,`800 124px ${SERIF}`,INK);
    rr(c,70,450,W-140,92,24,'#efece3');text(c,'Apna number likho',104,510,`500 40px ${SANS}`,'#6a6963');
    rr(c,70,566,W-140,104,52,LIME);text(c,'WhatsApp par baat karo',W/2,634,`700 42px ${SANS}`,INK,'center');
    const cx=W/2,r=dw/2/w*W;c.globalCompositeOperation='destination-out';c.beginPath();const ty=H-(.1+dh-.72)/h*H;c.moveTo(cx-r,H);c.lineTo(cx-r,ty);c.arc(cx,ty,r,Math.PI,0);c.lineTo(cx+r,H);c.fill()});
  const f=face(w,h,tex);f.position.z=.165;g.add(f);
  g.add(mesh(new T.PlaneGeometry(dw+1,1.7),mat(LIME,.8),0,-h/2+.02,.9,false));g.children.at(-1).rotation.x=-Math.PI/2;
  g.position.y=h/2;return{g:group(g)};
}
function makeBubble(lines,mine,time){
  const W=mine?760:560,H=70+lines.length*62+(mine?34:20),w=W/250,h=H/250,g=group();
  const bg=mine?LIME:'#ffffff';g.add(mesh(extrude(roundShape(w,h,.2),.14,.05),mat(bg,.4,{emissive:bg,emissiveIntensity:.62})));
  const tail=mesh(new T.ConeGeometry(.17,.42,3),mat(bg,.4,{emissive:bg,emissiveIntensity:.62}),(mine?1:-1)*(w/2-.12),-h/2+.02,0);tail.rotation.set(0,0,mine?-2.5:2.5);tail.scale.z=.45;g.add(tail);
  const tex=canvasTex(W,H,(c)=>{lines.forEach((l,i)=>text(c,l,38,78+i*62,`600 46px ${SANS}`,INK));text(c,time,W-(mine?96:34),H-26,`500 28px ${SANS}`,'#55554f','right');
    if(mine){c.lineWidth=6;c.lineCap=c.lineJoin='round';c.strokeStyle='#1273c4';[0,17].forEach(x=>{c.beginPath();c.moveTo(W-80+x,H-36);c.lineTo(W-70+x,H-26);c.lineTo(W-50+x,H-50);c.stroke()})}});
  const f=face(w,h,tex,{emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:.05});f.position.z=.128;g.add(f);return g;
}
function logoTile(name){
  const g=group(mesh(extrude(roundShape(1.15,1.15,.3),.2,.05),mat('#ffffff',.35,name==='whatsapp'?{emissive:'#ffffff',emissiveIntensity:.5}:{})));
  const d=new T.SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${LOGO[name]}"/></svg>`).paths[0],shapes=d.toShapes(),k=.74/24;
  shapes.forEach((s,i)=>{const e=new T.ExtrudeGeometry(s,{depth:2,bevelEnabled:false,curveSegments:14});e.translate(-12,-12,0);e.computeBoundingBox();
    let m;if(name==='meta')m=mat('#0866FF',.4,{side:T.DoubleSide});else if(name==='whatsapp')m=mat('#25D366',.4,{side:T.DoubleSide});
    else if(name==='googleads'){const b=e.boundingBox;m=mat(b.max.x-b.min.x<8.5&&b.min.y>2?'#34A853':b.max.x>8?'#4285F4':'#FBBC04',.4,{side:T.DoubleSide})}
    else{const p=e.attributes.position,c=[],A=new T.Color('#FEDA75'),B=new T.Color('#D62976'),C=new T.Color('#4F5BD5'),q=new T.Color();for(let j=0;j<p.count;j++){const t=clamp((12-p.getY(j)+12+p.getX(j))/48,0,1);t<.5?q.lerpColors(A,B,t*2):q.lerpColors(B,C,t*2-1);c.push(q.r,q.g,q.b)}e.setAttribute('color',new T.Float32BufferAttribute(c,3));m=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,side:T.DoubleSide})}
    const o=mesh(e,m,0,0,.14,false);o.scale.set(k,-k,.03);g.add(o)});
  return g;
}

/* ---------- the day ---------- */
const SHOP=2.2;
const DAY=[ // light, clock and camera for each stop
  {h:9,   sun:2.25,sc:'#fff4dc',env:.5,sp:[-8,10,7], tg:[1.0,2.05,.2],cam:[-4.8,4.6,17],b:{x:-1.9,z:2.45,ry:-.12},pose:'wave'},
  {h:12.5,sun:2.4,sc:'#ffffff',env:.55,sp:[-4,13,7], tg:[-5.2,2.75,.4],cam:[-.4,3.4,16.2],b:{x:-3.1,z:2.5,ry:.1},pose:'point'},
  {h:18.5,sun:2.3,sc:'#ffd2a3',env:.46, sp:[-12,6,8],tg:[-1.0,2.4,.6],cam:[-8.4,4.0,13.6],b:{x:.75,z:2.5,ry:-.5},pose:'usher'},
  {h:23.67,sun:.6,sc:'#aebfff',env:.13,sp:[-6,12,9],tg:[1.5,3.35,.2],cam:[-1.8,3.4,18.4],b:{x:-1.5,z:2.1,ry:.12},pose:'text'},
  {h:33,  sun:2.25,sc:'#fff4dc',env:.5,sp:[-8,10,7], tg:[.8,2.05,.3],cam:[-4.8,5.2,17.4],b:{x:-2.1,z:2.55,ry:-.12},pose:'cheer'},
  {h:33,  sun:2.25,sc:'#fff4dc',env:.52,sp:[-5,12,7], tg:[-60,1.35,0],cam:[-61.2,2.3,8.9],b:{x:-60,z:0,ry:-.1},pose:'wave'}];

export async function createScene(canvas,{reduced=false,mobile=false}={}){
  await Promise.all([`800 40px "Source Serif 4"`,`600 40px "Inter"`].map(f=>document.fonts.load(f,'aA₹').catch(()=>{})));
  const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  let dpr=Math.min(devicePixelRatio||1,mobile?1.6:1.75);R.setPixelRatio(dpr);R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1;
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.setClearColor(0,0);
  const S=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.5,90),pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;pm.dispose();
  const sun=new T.DirectionalLight('#fff',2.6);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.0004;sun.shadow.radius=5;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:10,bottom:-8,near:1,far:44});S.add(sun,sun.target);
  // street
  const street=group();S.add(street);
  const pave=mesh(extrude(roundShape(17.6,6.6,.5),.34,.05),mat('#f3efe4',.9));pave.rotation.x=-Math.PI/2;pave.position.set(-1.6,-.23,-.35);street.add(pave);
  const road=mesh(extrude(roundShape(17.6,3.4,.5),.24,.05),mat('#2b2b28',.95));road.rotation.x=-Math.PI/2;road.position.set(-1.6,-.36,4.72);street.add(road);
  for(let i=0;i<9;i++)street.add(box(.95,.03,.13,mat(CHALK,.8),-9.4+i*1.95,-.195,4.75,.01));
  for(let i=0;i<14;i++)street.add(box(1.2,.09,.16,mat(i%2?INK:'#fffdf6',.8),-9.7+i*1.245,-.06,2.92,.02));
  const ground=mesh(new T.PlaneGeometry(260,120),new T.ShadowMaterial({opacity:.2}),-20,-.56,0,false);ground.rotation.x=-Math.PI/2;S.add(ground);
  const shop=makeShop();shop.g.position.x=SHOP;street.add(shop.g);
  // street lamp
  const lampM=new T.MeshStandardMaterial({color:'#fff3cf',emissive:'#ffdf9a',emissiveIntensity:0});
  const lp=group(cyl(.07,.1,4.6,mat(INK,.4),0,2.3,0,16),box(1.1,.08,.08,mat(INK,.4),-.5,4.55,0),mesh(new T.SphereGeometry(.2,20,12),lampM,-1,4.42,0,false));lp.position.set(-1.05,0,-2.2);street.add(lp);
  const lampL=new T.PointLight('#ffd890',0,13,1.6);lampL.position.set(-2.1,4.1,-.9);const signL=new T.PointLight('#d8ff4d',0,9,1.6);signL.position.set(SHOP,3.5,2.7);const fill=new T.PointLight('#ffe9d6',0,7,1.4);fill.position.set(-3.2,3.6,5.4);S.add(fill);const inL=new T.PointLight('#ffe2b0',3,6,1.8);inL.position.set(SHOP,2.5,-1);street.add(lampL,signL,inL);
  const phone=makePhone();phone.g.position.set(-6,0,-.5);phone.g.rotation.y=.3;street.add(phone.g);
  const page=makePage();page.g.position.set(-1.75,0,.55);page.g.rotation.y=-.72;street.add(page.g);
  const tiles=[['meta',-8,4.35,.2,.3],['instagram',-4.05,5.0,-.2,-.1],['googleads',-8.1,2.6,.5,.4]].map(([n,x,y,z,r])=>{const g=logoTile(n);g.userData={x,y,z,r};street.add(g);return g});
  const wa=logoTile('whatsapp');wa.userData={x:-1.35,y:6.15,z:.5,r:.15};street.add(wa);
  const chats=[[['Price kya hai?'],0,'11:40 pm',.35,6.75],[['Namaste! Menu yeh raha.','Delivery bhi hai.'],1,'11:40 pm',3.3,5.65],[['Kal kab khulega?'],0,'11:41 pm',-.95,4.7]].map(([l,m,t,x,y])=>{const g=makeBubble(l,m,t);g.userData={x,y,z:1.15};street.add(g);return g});
  const auto=makeAuto();street.add(auto.g);
  const pegs=Array.from({length:mobile?12:16},(_,i)=>{const g=makePeg(i);g.userData={p:V(-20,0,0),ry:0};street.add(g);return g});
  const bolu=makeBolu(mobile);S.add(bolu.root);

  /* where each person is at a given stop */
  const N=pegs.length,door=[V(-7.6,0,2.35),V(-4.9,0,2.3),V(-1.75,0,.55),V(-.45,0,.72),V(1.3,0,.75),V(4.9,0,1.2),V(6.2,0,2.4)],doorC=new T.CatmullRomCurve3(door,false,'catmullrom',.35);
  const qC=new T.CatmullRomCurve3([V(2.3,0,.55),V(2.1,0,1.0),V(1.2,0,1.4),V(-1,0,1.45),V(-4,0,1.5),V(-7.2,0,1.5),V(-9.3,0,.7),V(-9.2,0,-1)],false,'catmullrom',.4);
  const o=V(),o2=V();
  const place=(s,i,t,out)=>{ // returns facing
    if(s<=0){const dir=i%2?1:-1,sp=.62+((i*13)%7)*.06,L=17,u=(((i*L/N*1.0+t*sp*dir)%L)+L)%L;out.set(-10+u,0,i%2?.95:1.5);out.fade=smoothstep(u,0,.8)*(1-smoothstep(u,L-.8,L));return dir*Math.PI/2}
    if(s===1){const r=Math.floor(i/6),a=-1.05+((i%6)+r*.5)/5.5*1.9;const R=2.05+r*.72;out.set(-6.2+Math.sin(a+.1)*R*1.25,0,-.5+Math.cos(a+.1)*R);out.fade=i>10?0:1;return a+.3+Math.PI}
    if(s===2){const u=((i/N+t*.03)%1);doorC.getPoint(u,out);doorC.getTangent(u,o2);out.fade=smoothstep(u,0,.06)*(1-smoothstep(u,.94,1));return Math.atan2(o2.x,o2.z)}
    if(s===3){place(2,i,t,out);out.fade=0;return 0}
    const u=(i+.15)/N*.98;qC.getPointAt(u,out);qC.getTangentAt(u,o2);out.fade=1;return Math.atan2(-o2.x,-o2.z)};

  let W=0,H=0;
  const size=()=>{W=canvas.clientWidth;H=canvas.clientHeight;R.setSize(W,H,false);cam.aspect=W/H;
    const wide=W/H>1.05;cam.setViewOffset(W,H,wide?-W*.19:0,wide?-H*.075:-H*.17,W,H);cam.userData.k=wide?Math.max(1,1.5/cam.aspect):Math.max(1.12,.96/cam.aspect);cam.updateProjectionMatrix()};
  size();addEventListener('resize',size);
  const look={x:0,y:0,tx:0,ty:0};addEventListener('pointermove',e=>{look.tx=(e.clientX/innerWidth-.5)*2;look.ty=(e.clientY/innerHeight-.5)*2},{passive:true});
  const cA=new T.Color(),cB=new T.Color(),tg=V(),cp=V(),mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
  let forced=null,t=0,first=true,slow=0,cnt=0;
  function render(f,dt){
    if(!reduced)t+=dt;else t=1.2;
    const i=Math.min(Math.floor(f),DAY.length-2),fr=clamp(f-i,0,1),k=smoothstep(fr,.12,.88),a=DAY[i],b=DAY[i+1],near=DAY[Math.round(f)];
    const cut=i===4; // the last stop is its own set, reached while the page covers the stage
    const kk=cut?(fr>.5?1:0):k,L=(p)=>lerp(a[p],b[p],kk);
    look.x=damp(look.x,look.tx,4,dt);look.y=damp(look.y,look.ty,4,dt);
    // light
    sun.intensity=L('sun');sun.color.copy(cA.set(a.sc)).lerp(cB.set(b.sc),kk);S.environmentIntensity=L('env');
    const sp=mix(a.sp,b.sp,kk);tg.set(...mix(a.tg,b.tg,kk));const cx=cut&&kk?-60:-1.6;sun.target.position.set(cx,0,1);sun.position.set(sp[0]+cx+2,sp[1],sp[2]);
    const night=clamp(1-Math.abs(f-3)/.62,0,1);
    ground.material.opacity=lerp(.2,.5,night);lampM.emissiveIntensity=night*5;lampL.intensity=night*42;signL.intensity=night*15;fill.intensity=night*11;shop.signM.emissiveIntensity=lerp(.22,1.7,night);inL.intensity=lerp(3,0,night);auto.lampM.emissiveIntensity=lerp(.3,3,night);
    shop.shut(smoothstep(f,2.45,2.85)*(1-smoothstep(f,3.35,3.75)));shop.clock(L('h'));
    shop.strips.forEach((s,j)=>s.rotation.z=Math.sin(t*1.5+j)*.05);
    // props arrive for their chapter
    const show=(g,v)=>{const q=Math.max(.0001,back(v));g.visible=v>.01;return q};
    const vp=smoothstep(f,.35,.85)*(1-smoothstep(f,1.3,1.62)),vg=smoothstep(f,1.4,1.85)*(1-smoothstep(f,2.4,2.75));
    phone.g.scale.setScalar(show(phone.g,vp));page.g.scale.setScalar(show(page.g,vg));
    tiles.forEach((g,j)=>{const u=g.userData,v=smoothstep(f,.5+j*.08,.85+j*.08)*(1-smoothstep(f,1.3,1.6));g.scale.setScalar(show(g,v));g.position.set(u.x,u.y+Math.sin(t*1.4+j*2)*.12,u.z);g.rotation.set(Math.sin(t+j)*.1,u.r+Math.sin(t*.8+j)*.28+(1-v)*3,0)});
    const gone=1-smoothstep(f,3.25,3.55);
    chats.forEach((g,j)=>{const u=g.userData,v=smoothstep(f,2.62+j*.12,2.82+j*.12)*gone;g.scale.setScalar(show(g,v)*.98);g.position.set(u.x,u.y+Math.sin(t*1.2+j*1.7)*.07,u.z);g.rotation.set(0,-.12+look.x*.06,Math.sin(t+j)*.015)});
    {const u=wa.userData,v=smoothstep(f,2.6,2.85)*gone;wa.scale.setScalar(show(wa,v));wa.position.set(u.x,u.y+Math.sin(t*1.3)*.1,u.z);wa.rotation.set(0,u.r+Math.sin(t*.9)*.3,0)}
    // rickshaw
    const drive=((t*1.9+9)%26);const ax=lerp(-10.4+Math.min(drive,17),4.6,night),af=night>.5?1:smoothstep(drive,0,1)*(1-smoothstep(drive,16,17));
    auto.g.visible=af>.01&&f<4.5;auto.g.scale.setScalar(Math.max(.0001,af*.98));auto.g.position.set(ax,-.24+Math.abs(Math.sin(t*9))*.012*(1-night),4.72);auto.wheels.forEach(w=>w.rotation.z=-ax/.28);
    // people
    pegs.forEach((g,j)=>{const ra=place(i>4?4:i,j,t,o),fa=o.fade;const ax=o.x,az=o.z;const rb=place(Math.min(i+1,4),j,t,o);const st=clamp((fr*1.35-(j%5)*.07),0,1),q=st*st*(3-2*st);
      const x=lerp(ax,o.x,q),z=lerp(az,o.z,q),mv=Math.sin(q*Math.PI)*Math.min(1,Math.hypot(o.x-ax,o.z-az)/2),walking=(i===0&&q<.5)||(i===2&&q<.5)||(i===1&&q>.5)?1:0;
      let d=((lerp(0,1,q)<.5?ra:rb));if(mv>.3)d=Math.atan2(o.x-ax,o.z-az);const u=g.userData;let dr=((d-u.ry+Math.PI*3)%(Math.PI*2))-Math.PI;u.ry+=first?dr:dr*Math.min(1,dt*8);
      const hop=Math.abs(Math.sin(t*7+j*1.3))*(.07*walking+.16*mv)+(Math.round(f)===4?Math.max(0,Math.sin(t*3+j*.9))*.05:0);
      g.position.set(x,hop,z);g.rotation.set(0,u.ry,Math.sin(t*7+j*1.3)*.06*Math.max(walking,mv));const s=lerp(fa,o.fade,q),bs=1.12+((j*37)%10)*.016;g.visible=s>.02;g.scale.setScalar(Math.max(.0001,s*bs))});
    street.visible=!(cut&&kk);
    // Bolu
    const nb=cut?(kk?b:a):near;if(first||(cut&&Math.abs(bolu.st.x-nb.b.x)>20)){bolu.st.x=nb.b.x;bolu.st.z=nb.b.z;bolu.st.ry=nb.b.ry}
    bolu.update(t,first?.4:Math.min(dt,.1),nb.b,forced||nb.pose,look);
    // camera
    cp.set(...mix(a.cam,b.cam,kk));const kz=cam.userData.k*(cut&&kk&&W/H<1.05?.78:1);cp.sub(tg).multiplyScalar(kz).add(tg);
    cp.x+=look.x*.75+(k>0&&k<1&&!cut?Math.sin(k*Math.PI)*-1.1:0);cp.y+=-look.y*.35+(k>0&&k<1&&!cut?Math.sin(k*Math.PI)*.9:0);cam.position.copy(cp);cam.lookAt(tg);
    R.render(S,cam);first=false;
    // drop resolution if this device struggles
    if(dt<.2){slow+=dt;if(++cnt===45){const ms=slow/45*1000;if(ms>27&&dpr>.85){dpr=Math.max(.85,dpr*.8);R.setPixelRatio(dpr);size()}slow=cnt=0}}
  }
  const ray=new T.Raycaster(),m2=new T.Vector2(),hitBolu=(x,y)=>{m2.set(x/W*2-1,1-y/H*2);ray.setFromCamera(m2,cam);return ray.intersectObject(bolu.body,true).length>0};
  const head=V(),anchor=()=>{bolu.body.getWorldPosition(head);head.y+=.95;head.project(cam);return{x:(head.x+1)/2*W,y:(1-head.y)/2*H}};
  return{render,hitBolu,anchor,hop:()=>bolu.hop(),setPose:p=>{if(p&&p!==forced)bolu.hop();forced=p},R};
}
