(function(){
const $=id=>document.getElementById(id);
if(typeof THREE==='undefined'){$('ovText').textContent='3D library failed to load. Check your connection and reload.';$('go').style.display='none';return}
const wrap=$('wrap');
let best=0;try{best=+localStorage.getItem('temple3d-best')||0}catch(e){}
$('best').textContent=best;

const FOG=0xcfd9a6,LW=3,SEG=20,NSEG=8;
const scene=new THREE.Scene();
scene.background=new THREE.Color(FOG);
scene.fog=new THREE.FogExp2(FOG,0.026);
const cam=new THREE.PerspectiveCamera(62,3/4,0.1,300);
const ren=new THREE.WebGLRenderer({antialias:true});
ren.setPixelRatio(Math.min(devicePixelRatio||1,2));
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
wrap.insertBefore(ren.domElement,wrap.firstChild);
function resize(){const w=wrap.clientWidth,h=wrap.clientHeight;ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// lights
const hemi=new THREE.HemisphereLight(0xfff3d6,0x2c4a2c,0.85);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe2a8,1.25);
sun.position.set(8,16,6);sun.target.position.set(0,0,-6);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-14,near:1,far:50});
sun.shadow.bias=-0.0005;
scene.add(sun,sun.target);
const orb=new THREE.Mesh(new THREE.SphereGeometry(12,24,16),new THREE.MeshBasicMaterial({color:0xfff4b8,fog:false}));
orb.position.set(-40,30,-200);scene.add(orb);

// textures
function stoneTex(w,h,cols,rows,base,rx,ry,moss){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,w,h);
  const tw=w/cols,th=h/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const s=(Math.random()*40-20)|0;g.fillStyle='rgba('+(s>0?'255,240,200':'0,0,0')+','+Math.abs(s)/160+')';
    g.fillRect(i*tw,j*th,tw,th);
  }
  g.strokeStyle='rgba(20,15,5,.55)';g.lineWidth=3;
  for(let i=0;i<=cols;i++){g.beginPath();g.moveTo(i*tw,0);g.lineTo(i*tw,h);g.stroke()}
  for(let j=0;j<=rows;j++){g.beginPath();g.moveTo(0,j*th);g.lineTo(w,j*th);g.stroke()}
  for(let n=0;n<w*h/60;n++){g.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+',.07)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
  if(moss)for(let n=0;n<40;n++){g.fillStyle='rgba(70,120,50,'+(.15+Math.random()*.25)+')';g.beginPath();g.arc(Math.random()*w,Math.random()*h,6+Math.random()*22,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;
}
const mat=(t,col)=>new THREE.MeshStandardMaterial({map:t,color:col||0xffffff,roughness:.95,metalness:0});
const floorM=mat(stoneTex(256,512,3,6,'#8d7b55',1,1,true));
const wallM=mat(stoneTex(256,128,6,2,'#6f6a52',4,1,true));
const pillM=mat(stoneTex(128,256,2,5,'#a69470',1,1,false));
const blockM=mat(stoneTex(256,256,3,3,'#7f8a6c',1,1,true));
const lowM=mat(stoneTex(256,128,4,2,'#a07651',1,1,false));
const beamM=mat(stoneTex(128,128,2,2,'#9b7a55',1,1,false));
const goldM=new THREE.MeshStandardMaterial({color:0xffc928,emissive:0x7a5200,roughness:.3,metalness:.8});
const trunkM=new THREE.MeshStandardMaterial({color:0x5a4128,roughness:1});
const leafM=[0x2f5c32,0x3a6b36,0x264d2c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));

// ground
const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,400),new THREE.MeshStandardMaterial({color:0x2d4a2a,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.set(0,-0.08,-120);ground.receiveShadow=true;scene.add(ground);

// segments
const segs=[];
function addMesh(parent,geo,m,x,y,z,cast){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!!cast;o.receiveShadow=true;parent.add(o);return o}
function makeSeg(i){
  const g=new THREE.Group();
  const f=addMesh(g,new THREE.PlaneGeometry(LW*3,SEG),floorM,0,0,0);f.rotation.x=-Math.PI/2;
  for(const sd of[-1,1]){
    addMesh(g,new THREE.BoxGeometry(1,1.5,SEG),wallM,sd*5.2,.75,0,true);
    addMesh(g,new THREE.BoxGeometry(1.2,.3,SEG),pillM,sd*5.2,1.65,0,false);
    for(const pz of[-SEG/2+1,SEG/2-1]){
      addMesh(g,new THREE.BoxGeometry(1.1,3.6,1.1),pillM,sd*5.2,1.8,pz,true);
      addMesh(g,new THREE.BoxGeometry(1.5,.4,1.5),pillM,sd*5.2,3.8,pz,true);
    }
  }
  for(let k=0;k<5;k++){
    const sd=Math.random()<.5?-1:1,x=sd*(7+Math.random()*9),z=(Math.random()-.5)*SEG,s=.8+Math.random()*.9;
    const tr=addMesh(g,new THREE.CylinderGeometry(.35*s,.55*s,4*s,6),trunkM,x,2*s,z,true);
    for(let l=0;l<2;l++){const lf=addMesh(g,new THREE.ConeGeometry((2.6-l*.8)*s,4.2*s,7),leafM[(Math.random()*3)|0],x,(4+l*2)*s,z,true)}
  }
  g.position.z=-i*SEG+SEG;scene.add(g);segs.push(g);
}
for(let i=0;i<NSEG;i++)makeSeg(i);

// player
const me=new THREE.Group();scene.add(me);
const body=new THREE.Group();me.add(body);
const skin=new THREE.MeshStandardMaterial({color:0xe6b48a,roughness:.8}),red=new THREE.MeshStandardMaterial({color:0xb5472a,roughness:.8}),dark=new THREE.MeshStandardMaterial({color:0x2a2418,roughness:.9}),hat=new THREE.MeshStandardMaterial({color:0x6b4a2a,roughness:.9});
function part(par,geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o}
part(body,new THREE.BoxGeometry(.75,.95,.4),red,0,1.15,0);
part(body,new THREE.SphereGeometry(.27,14,10),skin,0,1.88,0);
part(body,new THREE.CylinderGeometry(.38,.38,.08,12),hat,0,2.08,0);
part(body,new THREE.CylinderGeometry(.2,.26,.2,12),hat,0,2.18,0);
part(body,new THREE.BoxGeometry(.8,.18,.45),dark,0,.68,0);
const limbs={};
[['aL',-.48,1.5,.2,.7,red],['aR',.48,1.5,.2,.7,red],['lL',-.2,.68,.26,.7,dark],['lR',.2,.68,.26,.7,dark]].forEach(([k,x,y,w,h,m])=>{
  const gr=new THREE.Group();gr.position.set(x,y,0);body.add(gr);part(gr,new THREE.BoxGeometry(w,h,w),m,0,-h/2,0);limbs[k]=gr;
});

// state
let shield=0,magnetT=0,dashT=0,wallet=0,inv={shield:0,magnet:0,dash:0},sel={ch:0,map:0};let running=false,t=0,dist=0,speed=0,coins=0,lane=1,tx=0,py=0,vy=0,slideT=0,obs=[],cns=[],nextSp=0,shake=0;
const clock=new THREE.Clock();
function clearList(l){l.forEach(o=>scene.remove(o.m));l.length=0}
function reset(){
  clearList(obs);clearList(cns);
  lane=1;tx=0;me.position.set(0,0,0);py=0;vy=0;slideT=0;dist=0;coins=0;t=0;speed=18;nextSp=30;shake=0;
  $('score').textContent=0;$('coins').textContent=0;
}
function poseCam(){
  cam.position.set(me.position.x*.6,4.1+py*.3,7.2);
  cam.lookAt(me.position.x*.35,1.6,-9);
}

function spawn(){
  const z=-80,types=['block','low','beam'],ty=types[(Math.random()*3)|0];
  const n=Math.random()<.35?2:1,bl=[];
  while(bl.length<n){const l=(Math.random()*3)|0;if(!bl.includes(l))bl.push(l)}
  bl.forEach(l=>{
    const x=(l-1)*LW,g=new THREE.Group();let d;
    if(ty==='block'){addMesh(g,new THREE.BoxGeometry(2.6,3.2,2.2),blockM,0,1.6,0,true);d=2.2}
    else if(ty==='low'){addMesh(g,new THREE.BoxGeometry(2.7,.9,1),lowM,0,.45,0,true);d=1}
    else{addMesh(g,new THREE.BoxGeometry(.45,2.2,.6),beamM,-1.2,1.1,0,true);addMesh(g,new THREE.BoxGeometry(.45,2.2,.6),beamM,1.2,1.1,0,true);addMesh(g,new THREE.BoxGeometry(3,.7,.7),beamM,0,1.65,0,true);d=.8}
    g.position.set(x,0,z);scene.add(g);obs.push({m:g,x,z,ty,d});
  });
  const free=[0,1,2].filter(l=>!bl.includes(l));
  if(Math.random()<.8){const l=free[(Math.random()*free.length)|0];for(let i=0;i<5;i++)addCoin((l-1)*LW,1.1,z-i*2.4)}
  else if(ty==='low')for(let i=0;i<3;i++)addCoin((bl[0]-1)*LW,2.5,z-1.2+i*1.2);
}
function addCoin(x,y,z){const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.12,16),goldM);m.rotation.x=Math.PI/2;m.castShadow=true;const g=new THREE.Group();g.add(m);g.position.set(x,y,z);scene.add(g);cns.push({m:g,x,y,z,c:m})}

function update(dt){
  t+=dt;speed=18+Math.min(16,dist/150);if(dashT>0){dashT-=dt;speed*=1.7}dist+=speed*dt;if(magnetT>0)magnetT-=dt;
  const dz=speed*dt;
  me.position.x+=(tx-me.position.x)*Math.min(1,dt*14);
  vy-=38*dt;py+=vy*dt;if(py<=0){py=0;vy=0}
  if(slideT>0&&py===0)slideT-=dt;if(slideT<0)slideT=0;
  me.position.y=py;
  segs.forEach(s=>{s.position.z+=dz;if(s.position.z>SEG*1.5)s.position.z-=SEG*NSEG});
  nextSp-=dz;if(nextSp<=0){spawn();nextSp=28+Math.random()*16}
  obs.forEach(o=>{o.z+=dz;o.m.position.z=o.z});
  cns.forEach(c=>{c.z+=dz;c.m.position.z=c.z;c.c.rotation.z+=dt*5});
  for(let i=obs.length-1;i>=0;i--)if(obs[i].z>10){scene.remove(obs[i].m);obs.splice(i,1)}
  for(let i=cns.length-1;i>=0;i--)if(cns[i].z>10){scene.remove(cns[i].m);cns.splice(i,1)}
  const sliding=slideT>0&&py===0,px=me.position.x;
  for(const o of obs){
    if(Math.abs(o.z)<o.d/2+.35&&Math.abs(o.x-px)<1.15){
      if(o.ty==='block'||(o.ty==='low'&&py<.85)||(o.ty==='beam'&&!sliding)){if(dashT>0){o.z=99;continue}if(shield>0){shield--;shieldM.visible=shield>0;o.z=99;continue}end();return}
    }
  }
  for(let i=cns.length-1;i>=0;i--){const c=cns[i];if(magnetT>0&&c.z>-40&&c.z<5){c.x+=(px-c.x)*Math.min(1,dt*6);c.y+=(py+1.1-c.y)*Math.min(1,dt*6);c.m.position.x=c.x;c.m.position.y=c.y}
    if(Math.abs(c.z)<.9&&Math.abs(c.x-px)<1.2&&Math.abs((c.y)-(py+1.1))<1.3){scene.remove(c.m);cns.splice(i,1);coins++;$('coins').textContent=coins}
  }
  // animate runner
  const ph=t*15,air=py>0;
  if(air){limbs.aL.rotation.x=limbs.aR.rotation.x=-2.4;limbs.lL.rotation.x=.7;limbs.lR.rotation.x=-.5}
  else{const s=Math.sin(ph);limbs.aL.rotation.x=s*1;limbs.aR.rotation.x=-s*1;limbs.lL.rotation.x=-s*1;limbs.lR.rotation.x=s*1}
  body.rotation.x=sliding?-1.25:0;body.position.y=sliding?.15:Math.abs(Math.sin(ph))*.06;
  body.rotation.z=-(tx-px)*.12;
  if(sliding){limbs.aL.rotation.x=limbs.aR.rotation.x=-1.5;limbs.lL.rotation.x=limbs.lR.rotation.x=0}
  $('score').textContent=Math.floor(dist);
}
function end(){
  running=false;wallet+=coins;save();refreshMenu();const m=Math.floor(dist),nb=m>best;
  if(nb){best=m;try{localStorage.setItem('temple3d-best',best)}catch(e){}}
  $('best').textContent=best;
  $('ovTitle').textContent='You fell';
  $('ovText').textContent='You ran '+m+' m and collected '+coins+' coins.'+(nb?' New best!':'');
  $('go').textContent='Run again';$('ov').classList.remove('hide');$('go').focus();
}
function act(a){
  if(!running)return;
  if(a==='L'&&lane>0){lane--;tx=(lane-1)*LW}
  if(a==='R'&&lane<2){lane++;tx=(lane-1)*LW}
  if(a==='U'&&py===0){vy=12.5;slideT=0}
  if(a==='D'){slideT=.7;if(py>0)vy=-20}
}
addEventListener('keydown',e=>{
  const m={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',Space:'U',ArrowDown:'D',KeyS:'D'}[e.code];
  if(m){if(e.code==='Space'&&document.activeElement===$('go'))return;e.preventDefault();act(m)}
});
let sx=0,sy=0;
ren.domElement.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});
ren.domElement.addEventListener('pointerup',e=>{
  const dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.max(Math.abs(dx),Math.abs(dy))<20){act('U');return}
  if(Math.abs(dx)>Math.abs(dy))act(dx<0?'L':'R');else act(dy<0?'U':'D');
});
function loop(){
  if(!running)return;
  const dt=Math.min(clock.getDelta(),.05);
  update(dt);poseCam();ren.render(scene,cam);
  if(running)requestAnimationFrame(loop);
}
$('go').addEventListener('click',()=>{reset();useBoosters();running=true;clock.getDelta();$('ov').classList.add('hide');requestAnimationFrame(loop)});
const shieldM=new THREE.Mesh(new THREE.SphereGeometry(1.5,20,14),new THREE.MeshBasicMaterial({color:0x66ddff,transparent:true,opacity:.28,fog:false}));shieldM.position.y=1.1;shieldM.visible=false;me.add(shieldM);
const CH=[{n:'Explorer',s:0xb5472a,p:0x2a2418,h:0x6b4a2a,k:0xe6b48a},{n:'Ninja',s:0x3a2f55,p:0x15121f,h:0x7b2fbe,k:0xe0b08a},{n:'Knight',s:0x9aa4b0,p:0x4a5058,h:0xc9a227,k:0xe8c4a0}];
const MP=[{n:'Jungle',f:0xcfd9a6,d:.026,t:0xffffff,w:0xffffff,g:0x2d4a2a,l:[0x2f5c32,0x3a6b36,0x264d2c],s:0xffe2a8,si:1.25,hs:0xfff3d6,hg:0x2c4a2c,hi:.85,o:0xfff4b8},{n:'Desert',f:0xf0cf93,d:.022,t:0xffe0a8,w:0xffd89a,g:0xc9a15c,l:[0x6b8f3a,0x7ca043,0x5c7d32],s:0xffd08a,si:1.5,hs:0xffe6b8,hg:0x9a7a42,hi:.9,o:0xffe0a0},{n:'Moonlight',f:0x1c2745,d:.03,t:0x7f8fb8,w:0x7a88b0,g:0x101a2c,l:[0x1c3a3a,0x224848,0x193232],s:0x9fb4ff,si:.9,hs:0x6070a8,hg:0x101828,hi:.7,o:0xdfe8ff}];
const SH=[{k:'shield',n:'Shield',d:'Survives one crash',p:50},{k:'magnet',n:'Coin Magnet',d:'Pulls in coins from far away for 25 s',p:80},{k:'dash',n:'Super Dash',d:'19 s of fast, unstoppable running',p:120}];
function save(){try{localStorage.setItem('temple3d-save',JSON.stringify({wallet,inv,ch:sel.ch,map:sel.map}))}catch(e){}}
try{const s=JSON.parse(localStorage.getItem('temple3d-save')||'null');if(s){wallet=s.wallet|0;Object.assign(inv,s.inv);sel.ch=Math.min(s.ch|0,CH.length-1);sel.map=Math.min(s.map|0,MP.length-1)}}catch(e){}
function applyChar(){const c=CH[sel.ch];red.color.setHex(c.s);dark.color.setHex(c.p);hat.color.setHex(c.h);skin.color.setHex(c.k)}
function applyMap(){const m=MP[sel.map];scene.background.setHex(m.f);scene.fog.color.setHex(m.f);scene.fog.density=m.d;floorM.color.setHex(m.t);pillM.color.setHex(m.t);wallM.color.setHex(m.w);ground.material.color.setHex(m.g);m.l.forEach((c,i)=>leafM[i].color.setHex(c));sun.color.setHex(m.s);sun.intensity=m.si;hemi.color.setHex(m.hs);hemi.groundColor.setHex(m.hg);hemi.intensity=m.hi;orb.material.color.setHex(m.o)}
function refreshMenu(){$('wal').textContent=wallet;$('chRow').innerHTML=CH.map((c,i)=>`<button data-a='ch' data-i='${i}' class='${i===sel.ch?'on':''}'>${c.n}</button>`).join('');$('mapRow').innerHTML=MP.map((m,i)=>`<button data-a='map' data-i='${i}' class='${i===sel.map?'on':''}'>${m.n}</button>`).join('');$('shop').innerHTML=SH.map(s=>`<div class='item'><span><b>${s.n}</b> (${inv[s.k]} owned)<small>${s.d}</small></span><button data-a='buy' data-i='${s.k}' ${wallet<s.p?'disabled':''}>Buy ${s.p}</button></div>`).join('')}
$('ov').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,i=b.dataset.i;if(a==='ch'){sel.ch=+i;applyChar()}else if(a==='map'){sel.map=+i;applyMap()}else{const s=SH.find(x=>x.k===i);if(wallet>=s.p){wallet-=s.p;inv[i]++}}save();refreshMenu();if(!running)ren.render(scene,cam)});
function useBoosters(){shield=0;magnetT=0;dashT=0;if(inv.shield>0){inv.shield--;shield=1}if(inv.magnet>0){inv.magnet--;magnetT=25}if(inv.dash>0){inv.dash--;dashT=19}shieldM.visible=shield>0;save();refreshMenu()}
applyChar();applyMap();refreshMenu();
reset();poseCam();ren.render(scene,cam);
})();
