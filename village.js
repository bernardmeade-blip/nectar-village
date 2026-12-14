'use strict';
const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,180);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
const canvas=renderer.domElement;
document.body.prepend(canvas);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.setPixelRatio(Math.min(devicePixelRatio,2));

// Group stationary parts by shape and finish so thousands of bricks share one draw call.
const cube=new T.BoxGeometry(), drum=new T.CylinderGeometry(.5,.5,1,20);
const ball=new T.SphereGeometry(.5,14,10), leaf=new T.IcosahedronGeometry(.5,0);
const batches=new Map(), pose=new T.Object3D();
const frontDesks=new T.Group();
scene.add(frontDesks);
let rolling=false;
const moving=new Map();
let dynamic=false;
const parentMatrix=new T.Matrix4();
const pivot=new T.Object3D();
function origin(x=0,y=0,z=0,angle=0){
 pivot.position.set(x,y,z);
 pivot.rotation.y=angle;
 pivot.updateMatrix();
 parentMatrix.copy(pivot.matrix);
}
const iron=0x25343b, steel=0x869294, brass=0xe8a045, copper=0xb6673b, oak=0x99552e;
const mint='mint',warm='warm', white='white';
const glow={mint:0x66ffd6,warm:0xffcd78,white:0xfff3c8};
function part(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
 const key=shape.id+'-'+(glow[color]?'lit':'matte')+(rolling?'-desk':'');
 if(!dynamic&&!batches.has(key))batches.set(key,{shape,lit:!!glow[color],items:[],rolling});
 pose.position.set(x,y,z);
 pose.rotation.set(rx,ry,rz);
 pose.scale.set(w,h,d);
 pose.updateMatrix();
 if(dynamic){
  const batch=moving.get(key);
  pose.matrix.premultiply(parentMatrix);
  batch.setMatrixAt(batch.count,pose.matrix);
  batch.setColorAt(batch.count++,tint.set(glow[color]||color));
  return;
 }
 batches.get(key).items.push([pose.matrix.clone(),new T.Color(glow[color]||color)]);
}
const box=(...args)=>part(cube,...args);
const cyl=(x,y,z,d,h,color,rx=0,rz=0)=>part(drum,x,y,z,d,h,d,color,rx,0,rz);
const sphere=(x,y,z,w,h,d,color)=>part(ball,x,y,z,w,h,d,color);
const half=Math.PI/2;
let seed=42;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function sign(text,x,y,z,w,h,bg='#14292d',fg='#bcffe1'){
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=112;
 const ctx=sheet.getContext('2d');
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);
 ctx.fillStyle=fg;ctx.font='bold 66px monospace';ctx.textAlign='center';
 ctx.fillText(text,256,79,484);
 const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}));
 mesh.position.set(x,y,z);scene.add(mesh);
}
function lightAt(x,y,z,color,power,range){
 const lamp=new T.PointLight(color,power,range);
 lamp.position.set(x,y,z);scene.add(lamp);
 return lamp;
}
function plant(x,y,z,size){
 cyl(x,y+.24*size,z,.65*size,.48*size,0xb76239);
 cyl(x,y+.45*size,z,.72*size,.1*size,0xe49760);
 for(let j=0;j<17;j++){
  const a=j*2.4,spread=random()*.54;
  part(leaf,x+Math.sin(a)*size*spread,y+size*(1.27-spread),z+Math.cos(a)*size*spread,
   .29*size,size*.94,.36*size,[0x477341,0x709444,0x3c6641][j%3],spread*2,a);
 }
}
function brickWall(x,y,z,width,height,side=false){
 box(x,y+height/2,z,side?.22:width,height,side?width:.22,0x684538);
 for(let j=0;j<Math.floor(height/.24);j++){
  for(let k=0;k<width;k+=.62){
   const len=Math.min(width-k,j%2&&k===0?.31:.62);
   const u=k+len/2-width/2;
   box(x+(side?0:u),y+.12+j*.24,z+(side?u:0),side?.27:len-.016,.226,side?len-.016:.27,
    [0x9f5033,0x803d2d,0xab6044,0x91472f][Math.floor(random()*4)]);
   if(j%2&&k===0)k-=.31;
  }
 }
}
// Soft halos are confined to light sources so the surrounding details stay sharp.
const haloCanvas=document.createElement('canvas');
haloCanvas.width=haloCanvas.height=128;
const haloContext=haloCanvas.getContext('2d');
const fade=haloContext.createRadialGradient(64,64,0,64,64,64);
fade.addColorStop(0,'rgba(255,255,255,.65)');
fade.addColorStop(.32,'rgba(255,255,255,.15)');
fade.addColorStop(1,'rgba(255,255,255,0)');
haloContext.fillStyle=fade;
haloContext.fillRect(0,0,128,128);
const haloMap=new T.CanvasTexture(haloCanvas);
function halo(x,y,z,color,size){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:haloMap,color,blending:T.AdditiveBlending,depthWrite:false}));
 sprite.position.set(x,y,z);sprite.scale.set(size,size,1);scene.add(sprite);
 return sprite;
}
const pendants=[];
function lamp(x,z){
 const aura=halo(x,11.42,z+.32,0xff9b32,2.9);
 cyl(x,12.36,z,.04,1.1,iron);
 cyl(x,11.87,z,.26,.26,copper);
 sphere(x,11.65,z,.95,.52,.95,copper);
 cyl(x,11.51,z,.88,.08,white);
 pendants.push({aura,light:lightAt(x,11.35,z,0xffab51,24,6)});
}
box(0,-.26,0,24.4,.55,7.5,0x222833);
for(let j=0;j<5;j++)for(let k=0;k<65;k++){
 const x=-12+k*.375;
 part(leaf,x,-.31+random()*.1,3.54-j*1.72,.75,.7,.67,j%2?0x57433c:0x453739,random(),random());
}
for(const y of [0,4,8]){
 if(y===0)box(0,y,0,24,.28,7.2,0x444447);
 else{
  box(-1.32,y,0,21.36,.28,7.2,0x444447);
  box(10.68,y,-1.8,2.64,.28,3.6,0x444447);
 }
 box(0,y,3.62,24,.26,.12,iron);
 box(0,y+.11,3.69,24,.036,.04,steel);
 for(let x=-11.8;x<12;x+=.66)cyl(x,y,3.7,.054,.04,steel,half);
}
for(const side of [-1,1]){
 box(side*11.89,4,0,.25,8,7.2,0x3b3938);
 for(let j=0;j<21;j++)for(let k=0;k<13;k++)
  part(leaf,side*11.98,.1+j*.38,-3.35+k*.55,.47,.62,.84,[0x57483e,0x473d39,0x695343][k%3],random(),random());
 if(side<0)brickWall(-11.87,8.1,-.2,6.7,4.8,true);
 else{
  brickWall(11.87,8.1,-2.22,2.66,4.8,true);
  brickWall(11.87,8.1,2.02,2.26,4.8,true);
  brickWall(11.87,11.2,0,1.78,1.7,true);
  box(12.21,8.08,0,.78,.24,1.82,steel);
 }
}
// A narrow pavement continues around the exposed brick end of the office.
box(-12.99,8,0,2.12,.31,7.2,0x595350);
for(let i=0;i<8;i++)box(-12.99,8.18,-3.13+i*.897,2.11,.07,.88,0x897c69);
for(let j=0;j<20;j++)part(leaf,-12.9,7.76,-3.3+j*.34,2.1,.61,.84,0x584337,random());
cyl(-13,9.72,-.8,.21,3.1,oak);
for(let j=0;j<165;j++){
 const a=random()*6.28,dist=random()*1.05;
 part(leaf,-13+Math.cos(a)*dist,11.08+random()*1.62-dist,-.8+Math.sin(a)*dist,.53,.66,.59,[0x526b32,0x677d42,0x8a9644][j%3],random(),random());
}
cyl(-13,9.57,2.48,.09,2.77,iron);
cyl(-13,8.45,2.48,.25,.48,iron);
const lantern=new T.Mesh(cube,new T.MeshStandardMaterial({color:0xd3e1dd}));
lantern.position.set(-13,11.1,2.48);
lantern.scale.set(.32,.53,.32);
scene.add(lantern);
for(const s of [-1,1])box(-13+s*.17,11.1,2.66,.035,.56,.035,iron);
cyl(-13,11.4,2.48,.62,.09,iron);
sphere(-13,11.47,2.48,.47,.32,.47,iron);
const streetGlow=halo(-13,11.1,2.73,0xffac41,2.6);
const streetLight=lightAt(-13,10.95,2.85,0xffae55,6,4);
// Loft office with an open front, timber trusses and individual window panes.
for(let i=0;i<23;i++)box(i<11?0:-1.24,8.16,-3.34+i*.305,i<11?23.65:21.17,.065,.298,[0xca8954,0xb47246,0xd39560][i%3]);
brickWall(0,8.1,-3.51,23.8,4.8);
// One panorama across all five frames, with the same rooftops after sunset.
function cityTexture(night){
 const sheet=document.createElement('canvas');
 sheet.width=1600;sheet.height=334;
 const ctx=sheet.getContext('2d');
 const skyFill=ctx.createLinearGradient(0,0,0,285);
 skyFill.addColorStop(0,night?'#101b40':'#60b8ed');
 skyFill.addColorStop(.75,night?'#555689':'#ffe3b5');
 skyFill.addColorStop(1,night?'#d88b84':'#fff4db');
 ctx.fillStyle=skyFill;ctx.fillRect(0,0,1600,334);
 function disc(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
 }
 if(night){
  for(let i=0;i<132;i++)disc(i*137%1600,i*i*13%151,1+i%2,'#e9f4ff');
  disc(1124,51,21,'#fff5d4');
  disc(1134,45,19,'#20294f');
 }else{
  disc(463,47,26,'#fff8cf');
  for(let i=0;i<10;i++){
   const x=i*183-54,y=38+i*71%99;
   for(let j=0;j<5;j++)disc(x+j*19,y-j%3*6,14+j%3*5,'#fff8e9');
  }
 }
 const colors=night?['#454975','#292f56','#172644']:['#a3bbce','#7797af','#476882'];
 for(let layer=0;layer<3;layer++){
  for(let i=0,x=-24;x<1600;i++){
   const w=40+(i*23+layer*9)%47;
   const y=138+layer*51+(i*53+layer*19)%78-(layer===1&&i%5===2?112:0);
   ctx.fillStyle=colors[layer];
   ctx.fillRect(x,y,w,334-y);
   ctx.fillRect(x+w*.21,y-9,w*.52,10);
   if(i%3===2)ctx.fillRect(x+w*.45,y-36,3,30);
   ctx.fillStyle=night?'#0c153755':'#fff7d445';
   ctx.fillRect(x,y,w*.26,334-y);
   if(layer)for(let a=6;a<w-5;a+=12)for(let b=y+9;b<334;b+=16){
    const lit=(a*17+b*7+i)%13<5;
    ctx.fillStyle=night?(lit?'#ffd696':'#364165'):(lit?'#ffe4ac':'#bad9ec');
    ctx.fillRect(x+a,b,6,8);
   }
   x+=w+3;
  }
 }
 const texture=new T.CanvasTexture(sheet);
 texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
const skyline=new T.MeshBasicMaterial({map:cityTexture(false)});
const nightSkyline=new T.MeshBasicMaterial({map:cityTexture(true),transparent:true,depthWrite:false});
for(let x=-6.5;x<=7;x+=3.25){
 box(x,10.52,-3.3,2.98,3.66,.18,iron);
 const pane=new T.PlaneGeometry(2.79,3.34);
 const uv=pane.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,(x+8+(uv.getX(i)-.5)*2.79)/16);
 const windowView=new T.Mesh(pane,skyline);
 windowView.position.set(x,10.515,-3.2);
 scene.add(windowView);
 const nightView=new T.Mesh(pane,nightSkyline);
 nightView.position.set(x,10.515,-3.199);
 scene.add(nightView);
 for(const dx of [-.475,.475])box(x+dx,10.515,-3.16,.06,3.36,.07,iron);
 for(const dy of [-.85,0,.85])box(x,10.515+dy,-3.16,2.81,.06,.07,iron);
}
box(0,13,-.24,24.2,.25,6.98,0x3f3938);
box(0,13.16,-.24,24.4,.11,7.14,iron);
for(let x=-11.7;x<12;x+=3.9){
 box(x,12.7,0,.22,.34,6.6,oak);
 if(Math.abs(x)>10)box(x,10.52,2.96,.25,4.8,.25,oak);
}
box(0,12.73,3.15,24,.32,.26,oak);
for(let x of [-9,-4,1,6,10])lamp(x,.65);
const shaft=new T.CylinderGeometry(.15,1,1,24,1,true);
const up=new T.Vector3(0,1,0),beamVector=new T.Vector3();
for(const lamp of pendants){
 lamp.beam=new T.Mesh(shaft,new T.MeshBasicMaterial({
  transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false
 }));
 lamp.pool=new T.Mesh(new T.PlaneGeometry(3,2),new T.MeshBasicMaterial({
  map:haloMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }));
 lamp.pool.rotation.x=-half;
 scene.add(lamp.beam,lamp.pool);
}
function updateDanceFloor(minute,time){
 const open=smooth(Math.min(minute-partyStart,lastTrip-minute)/18);
 const shift=-1.38*open;
 if(frontDesks.position.z!==shift){
  frontDesks.position.z=shift;
  if(open===0||open===1)renderer.shadowMap.needsUpdate=true;
 }
 const energy=smooth(Math.min(minute-danceStart+6,sweepStart-minute)/6);
 pendants.forEach(({light,aura,beam,pool},i)=>{
  beam.visible=pool.visible=energy>0;
  if(!energy){
   light.color.set(0xffab51);light.intensity=24;
   aura.material.color.set(0xff9b32);
   return;
  }
  const phase=time*1.55+i*2;
  const color=beam.material.color.setHSL(wrap(time*.12+i*.31,1),1,.55);
  light.color.set(0xffab51).lerp(color,energy);
  light.intensity=24+energy*(20+12*Math.sin(phase*3));
  aura.material.color.copy(light.color);
  beam.material.opacity=.14*energy;
  pool.material.opacity=energy;
  pool.material.color.copy(color);
  pool.position.set((i-2)*2.68+Math.sin(phase)*1.24,8.21,2.39+.6*Math.cos(phase));
  beamVector.subVectors(light.position,pool.position);
  beam.position.lerpVectors(light.position,pool.position,.5);
  beam.scale.y=beamVector.length();
  beam.quaternion.setFromUnitVectors(up,beamVector.normalize());
 });
}
for(let x of [-10,-9.2,7.8,8.6]){
 cyl(x,13.52,-1,.52,.76,iron);cyl(x,13.91,-1,.65,.1,steel);
}
for(let j=0;j<82;j++){
 const x=6+random()*5.7;
 part(leaf,x,12.98-random()*(x-5)*.24,3.39,.35,.44,.32,0x527837,random(),random());
}

function table(x,z,w,d){
 box(x,9.16,z,w,.14,d,0xc68a50);
 for(const dx of [-1,1])for(const dz of [-1,1])box(x+dx*(w/2-.13),8.66,z+dz*(d/2-.1),.09,1,.09,oak);
}
function chair(x,z,side){
 cyl(x,8.46,z,.1,.52,iron);
 box(x,8.77,z,.72,.15,.68,0x425e56);
 box(x,9.19,z+side*.31,.71,.79,.12,0x41675d);
 for(let a=0;a<3;a++)box(x,8.26,z,.81,.08,.07,iron,0,a*1.047);
}
for(let i=0;i<staffCount;i++){
 rolling=i>=4;
 const side=i<4?1:-1;
 const x=deskX(i),z=-side*2.08;
 table(x,z,2.46,1.02);chair(x,z+side*.86,side);

 box(x,9.43,z,.1,.4,.1,iron);
 box(x,9.74,z,1.23,.76,.09,iron);
 box(x,9.74,z+side*.05,1.12,.65,.025,0x356477);

 box(x,9.25,z+side*.34,.78,.05,.21,iron);
 cyl(x+.87,9.36,z,.21,.26,0xffe4bf);cyl(x+.87,9.495,z,.17,.01,0x482514);
 if(i%2===0)plant(x-.94,9.23,z,.43);
}
rolling=false;
box(-9,8.21,.75,4.5,.025,4.2,0xa54e34);
box(-9,8.23,.75,4.22,.02,3.95,0xdb9761);
table(-9,.6,2.65,1.36);
for(const x of [-9.78,-8.22])for(const s of [-1,1])chair(x,.6+s*1.16,s);
for(let j=0;j<4;j++){
 box(-9,8.85+j*.91,-2.77,4.53,.11,.88,oak);
 for(let k=0;k<16;k++){
  const h=.38+random()*.38;
  box(-11+k*.26,8.91+j*.91+h/2,-2.76,.23,h,.51,[0xd09a61,0x60857c,0x904330,0xe2bda0][k%4]);
 }
}
box(9.56,10.4,-3.16,3.4,2.33,.17,oak);
box(9.56,10.4,-3.05,3.26,2.2,.1,0xfff6dd);
for(let x of [-11])plant(x,8.2,2.46,1.12);
plant(-9,9.23,.6,.52);
// Staff entrance and espresso counter along the right wall.
box(8.2,8.69,2.72,2.13,1,.92,oak);
box(8.2,9.23,2.72,2.21,.12,1.03,0xd3b487);
box(8.68,9.72,2.72,.79,.9,.58,iron);
box(8.68,10,3.02,.69,.08,.03,warm);
for(let j=0;j<3;j++)cyl(7.36+j*.29,9.42,2.77,.21,.27,0xffeada);

const services=['Glance','Octavia','Magnum','RabbitMQ','MariaDB','Prometheus','Keystone','Nova','Neutron','Cinder','Swift','Barbican'];
function machine(x,y,i){
 const green=[0x477b6b,0x50877a,0x356762,0x517365][i%4];
 box(x,y+1.44,-.69,2.76,2.61,1.77,iron);
 box(x,y+1.51,-.58,2.61,2.54,1.78,green);
 box(x,y+2.81,-.58,2.7,.13,1.83,0x77a692);
 box(x,y+1.62,.35,1.54,1.23,.15,iron);
 sign(services[i],x,y+2.47,.352,1.96,.43);
 for(let j=0;j<8;j++){
  box(x-.99,y+1.05+j*.144,.37,.31,.076,.14,iron);
  box(x+.99,y+1.05+j*.144,.37,.31,.06,.12,j%3?steel:mint);
 }
 for(let j=0;j<3;j++){
  box(x-.66+j*.66,y+.58,.37,.58,.37,.14,iron);
  box(x-.67+j*.66,y+.65,.45,.39,.04,.03,j===1?warm:mint);
 }
 for(const s of [-1,1]){
  cyl(x+s*1.17,y+2.5,.35,.08,.12,brass,half);
  cyl(x+s*.91,y+3.19,-1,.17,.74,copper);
 }
 // Receiving shelf sits immediately below the instrument panel.
 box(x+.72,y+.59,.84,1.02,.13,.86,steel);
 box(x+.72,y+.59,1.28,.99,.08,.04,brass);
 if(i%3===1){
  cyl(x,y+1.62,.45,1.04,.13,steel,half);
  cyl(x,y+1.62,.53,.91,.08,iron,half);
  cyl(x,y+1.62,.65,.23,.12,mint,half);
 }
}
for(let row=0;row<2;row++){
 const y=row*4;
 box(0,y+2,-3.46,24,4,.25,0x16333a);
 for(let j=0;j<3;j++)cyl(-1,y+3.24+j*.2,-1.08,.15,21,copper,0,half);
 for(let j=0;j<6;j++){
  const x=-9.76+j*3.46;
  machine(x,y,row*6+j);
  box(x,y+3.64,.6,1.8,.16,.4,iron);
  box(x,y+3.54,.6,1.59,.07,.33,white);
  halo(x,y+3.48,.79,0xffc272,1.85);
  if(j%2===0)lightAt(x+1,y+3.21,1.68,0x83dfff,19,7);
  cyl(x-1.56,y+1.93,-.43,.16,3.58,copper);
  for(let k=0;k<5;k++)cyl(x-1.56,y+.51+k*.71,-.43,.22,.09,brass);

 }
 for(let j=0;j<91;j++)cyl(-11.27+j*.223,y+.56,2.85,.19,.97,steel,half);
 for(const z of [2.33,3.37])box(-1.2,y+.48,z,20.62,.22,.1,iron);
 for(let j=0;j<14;j++){
  const x=-11.16+j*1.5;
  box(x,y+.3,3.28,.13,.37,.14,brass);
 }
}
// Open landings to the left, glass on the front of the moving car.
for(const x of [9.48,11.57])for(const z of [.09,3.31])box(x,4,z,.12,8,.12,steel);
const glass=new T.Mesh(new T.BoxGeometry(2,2.29,.04),new T.MeshStandardMaterial({color:0x86d7e5,transparent:true,opacity:.24}));
scene.add(glass);
for(const {shape,lit,items,rolling} of batches.values()){
 const material=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.72,metalness:.12});
 const mesh=new T.InstancedMesh(shape,material,items.length);
 items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
 mesh.castShadow=mesh.receiveShadow=!lit;
 (rolling?frontDesks:scene).add(mesh);
}
batches.clear();
// Reuse instance buffers for moving parts. Only the static model casts cached shadows.
const tint=new T.Color();
for(const shape of [cube,drum,ball])for(const lit of [false,true]){
 const material=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.62,metalness:.14});
 const mesh=new T.InstancedMesh(shape,material,1024);
 mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 moving.set(shape.id+'-'+(lit?'lit':'matte'),mesh);
 scene.add(mesh);
}
dynamic=true;
const beltStart=-11.36, beltEnd=8.9, pitch=1.15;
const stationX=j=>-9.76+j*3.46;
const pickupX=j=>stationX(j)-.55;
const wrap=(v,period)=>v-Math.floor(v/period)*period;
const smooth=v=>T.MathUtils.smoothstep(v,0,1);

// Each second a new slot enters. Six incoming slots are paired with empty
// slots seven seconds behind them. Four more travel the full length untouched.
function beltParcel(slot,x){
 const index=wrap(slot,16);
 if(index%2===0 && index<12)return x<pickupX(index/2)-1e-8?slot:null;
 const incoming=wrap(index-7,16);
 if(incoming<12 && incoming%2===0)return x>=pickupX(incoming/2)-1e-8?slot-7:null;
 return slot;
}
function parcel(id,width=.68){
 const cardboard=[0xd09456,0xbf7845,0xe2af71][wrap(id,3)];
 box(0,0,0,width,.56,.58,cardboard);
 box(0,0,0,width*.18,.57,.59,0xffdd99);
 for(const side of [-1,1])box(-width*.26,-.02,.3*side,width*.25,.13,.015,0xffebbf);
}
function instruments(x,y,i,time,processing){
 const speed=processing?6:2;
 if(i%3===0){
  for(let j=0;j<5;j++){
   const height=.55+.37*Math.sin(time*speed+i+j*1.4);
   box(x-.49+j*.25,y+1.13+height/2,.46,.11,height,.07,mint);
  }
 }else if(i%3===1){
  for(let j=0;j<4;j++)box(x,y+1.62,.6,.07,.88,.06,steel,0,0,j*Math.PI/4+time*2);
 }else{
  for(let j=0;j<3;j++){
   const length=.18+wrap(time*speed*.25+j*.33,1);
   box(x-.58+length/2,y+1.32+j*.31,.47,length,.14,.09,mint);
  }
 }
 const led=Math.floor(time*speed+i)%8;
 box(x+.99,y+1.05+led*.144,.45,.31,.066,.04,processing?warm:mint);
 box(x+.72,y+.59,1.31,.44,.065,.025,processing?mint:iron);
}
// Neighbours finish their transfers about five seconds apart. Use only the
// overlap between their idle periods, including time to retract the grippers.
const pickupTime=j=>(pickupX(j)-beltStart)/pitch+j*2;
function stationVisits(clock,row){
 const visits=new Map();
 for(let guest=1;guest<6;guest++){
  const host=guest-1;
  const start=pickupTime(guest)+7.55;
  const cycle=Math.floor((clock-start)/16);
  if(wrap(cycle+guest+row,2)!==0)continue;
  const age=clock-start-cycle*16;
  const deadline=pickupTime(host)+15.45+cycle*16;
  const goodbye=deadline-(start+cycle*16)-.46;
  const duration=goodbye+1.06;
  if(age<0||age>=duration)continue;
  const meetingStart=(clock-row*3.5-age)*5;
  if(!available(row,guest,meetingStart,duration*5)||!available(row,host,meetingStart,duration*5))continue;
  const progress=smooth(Math.min(age,duration-age)/1.06);
  const facing=smooth(Math.min(age,duration-age)/.46);
  const distance=pickupX(guest)-pickupX(host)-1.68;
  const talking=age>=1.06&&age<goodbye;
  const beat=2*(age-1.06)/(goodbye-1.06);
  const guestSpeaks=Math.floor(beat)%2===0;
  const nod=talking?.07*Math.sin(beat*Math.PI*4):0;
  visits.set(guest,{offset:-distance*progress,angle:-1.03*facing,nod:guestSpeaks?nod:0});
  // The host turns back to the belt while the visitor drives home.
  if(age<goodbye+.46){
   const hostFacing=Math.min(facing,smooth((goodbye+.46-age)/.46));
   visits.set(host,{offset:0,angle:1.03*hostFacing,nod:guestSpeaks?0:nod});
  }
  if(talking)exchange(pickupX(host),row*4,beat,guestSpeaks);
 }
 return visits;
}
function exchange(left,y,beat,guestSpeaks){
 const speaker=left+(guestSpeaks?1.68:0);
 const pulse=wrap(beat,1);
 // The forked discharge changes shape several times during each reply.
 const flicker=Math.floor(beat*15);
 let last=0;
 for(let k=1;k<=12;k++){
  const height=k===12?0:.13*Math.sin(k*2.7+flicker)+.11*Math.sin(k*4.7-flicker);
  const span=Math.hypot(.14,height-last);
  const slope=Math.atan2(height-last,.14);
  const x=left+(k-.5)*.14;
  const mid=y+2.03+(height+last)/2;
  box(x,mid,1.65,span+.035,.074,.05,mint,0,0,slope);
  box(x,mid,1.687,span+.023,.03,.025,white,0,0,slope);
  if(k===6)box(x,mid+.1,1.65,.32,.035,.03,mint,0,0,.8);
  last=height;
 }
 const top=y+2.65+.04*Math.sin(beat*Math.PI*2);
 box(speaker,top,1.68,.84,.36,.064,white);
 box(speaker-.13,top-.21,1.68,.13,.12,.06,white);
 for(let i=0;i<3;i++){
  const hop=Math.max(0,Math.sin(pulse*Math.PI*2-i*.98))*.067;
  sphere(speaker+(i-1)*.2,top+hop,1.725,.094,.094,.094,iron);
 }
}
function worker(j,y,time,visit){
 const home=stationX(j);
 const arrival=time-(pickupX(j)-beltStart)/pitch;
 const phase=wrap(arrival-j*2+1e-8/pitch,16);
 const id=Math.round(arrival-phase);
 if(!available(y/4,j,(time-phase-y/4*3.5)*5,35)){
  instruments(home,y,j+(y?6:0),time,false);
  robotBody(pickupX(j),y,1.65,0,time,j);
  return;
 }
 const inbound=phase<2.4, processing=phase>=2.4&&phase<4.6;
 const carrying=inbound||(phase>=4.6&&phase<7);
 // Turn towards the dock with the parcel raised, then lower it onto the shelf.
 const travel=Math.min(phase,7-phase);
 const turn=smooth((travel-.38)/1.64);
 const lift=smooth(travel/.38)*smooth((2.4-travel)/.38);
 const angle=visit?visit.angle:turn*Math.PI;
 const x=pickupX(j)+1.27*turn+(visit?.offset??0);
 const reach=1.2-.39*turn;
 const gripY=.935+.36*lift;
 const approach=smooth((phase-15.55)/.45);
 const release=smooth((phase-7)/.45);
 const folded=phase>=7?release*(1-approach):processing?smooth(Math.min(phase-2.4,4.6-phase)/.32):0;
 const extension=reach-(reach-.53)*folded;
 instruments(home,y,j+(y?6:0),time,processing);
 if(processing){
  origin(home+.72,y+.935,.84);
  parcel(id);
 }
 robotBody(x,y,1.65,angle,time,j,folded,gripY,extension,carrying,visit?.nod??0);
 if(carrying){
  origin(x+Math.sin(angle)*reach,y+gripY,1.65+Math.cos(angle)*reach,angle);
  parcel(id);
  origin();
 }
}
function robotBody(x,y,z,angle,time,j,folded=1,gripY=.935,extension=.53,carrying=false,nod=0){
 origin(x,y,z,angle);
 for(const side of [-1,1]){
  box(side*.32,.34,0,.24,.35,.83,iron);
  for(let k=0;k<3;k++)cyl(side*.32,.33,-.32+k*.32,.24,.27,steel,0,half);
  const gap=side*(.414+.1*folded);
  cyl(gap,.83,0,.22,.35,brass);
  const rise=gripY-.83;
  box(gap,.83+rise/2,extension/2,.114,.13,Math.hypot(extension,rise),steel,-Math.atan2(rise,extension));
  box(gap,gripY,extension,.14,.22,.29,iron);
  box(gap,gripY+.12,extension,.14,.035,.21,brass);
 }
 box(0,.75,0,.78,.56,.64,0xffa922);
 box(0,.80,.33,.43,.21,.04,iron);
 box(0,.80,.36,.29,.05,.02,mint);
 const head=1.34+.024*Math.sin(time*3+j)+nod;
 sphere(0,head,0,1.01,.84,.88,0xffb22a);
 sphere(0,head+.01,.27,.86,.62,.48,0x0e1c23);
 for(const side of [-1,1])sphere(side*.17,head+.02,.5,.092,wrap(time+j,4)<.12?.025:.16,.06,mint);
 cyl(0,head+.52,0,.03,.29,steel);
 sphere(0,head+.69,0,.12,.12,.12,carrying?mint:warm);
 origin();
}
function workshop(total){
 const time=total/5;
 const minute=partyMinute(total);
 const height=liftPosition(minute);
 for(const mesh of moving.values())mesh.count=0;
 drawLift(minute,height);
 updateDanceFloor(minute,time);
 partyDecor(minute,time);
 for(let row=0;row<2;row++){
  const y=row*4, clock=time+row*3.5;
  const visits=stationVisits(clock,row);
  for(let j=0;j<6;j++){
   if(partyRobot(row,j,minute,height,time))instruments(stationX(j),y,j+row*6,clock,false);
   else worker(j,y,clock,visits.get(j));
  }
  // Painted stripes on the rollers rotate at the surface speed of the belt.
  for(let j=0;j<91;j++){
   const angle=clock*pitch/.095+j*.6;
   if(Math.cos(angle)>0)cyl(-11.27+j*.223+.092*Math.sin(angle),y+.56+.092*Math.cos(angle),2.85,.021,.95,iron,half);
  }
  for(let slot=Math.floor(clock)+1;slot>=clock-(beltEnd-beltStart+.34)/pitch;slot--){
   const x=beltStart+(clock-slot)*pitch;
   let id=beltParcel(slot,x);
   const index=wrap(slot,16);
   const input=index%2===0?index:wrap(index-7,16);
   if(input<12){
    const incomingSlot=index%2===0?slot:slot-7;
    const pickup=(incomingSlot+(pickupX(input/2)-beltStart)/pitch-row*3.5)*5;
    if(!available(row,input/2,pickup,35))id=index%2===0?slot:null;
   }
   if(id===null)continue;
   const left=Math.max(beltStart,x-.34),right=Math.min(beltEnd,x+.34);
   if(right<=left)continue;
   origin((left+right)/2,y+.935,2.85);
   parcel(id,right-left);
  }
  origin();
 }
 for(const mesh of moving.values()){
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
}
let elapsed=0,previous=0,paused=false,speed=1,officeStart=505;
const speedButton=document.querySelector('#speed');
speedButton.onclick=()=>{
 speed=speed===1?3:speed===3?8:1;
 speedButton.textContent=speed+'x';
};
const clockLabel=document.querySelector('#clock');
const playButton=document.querySelector('#play');
playButton.onclick=()=>{
 paused=!paused;
 playButton.textContent=paused?'Play':'Pause';
 previous=0;
 requestDraw();
};
const sky=new T.HemisphereLight(0xfff1dd,0x97aabd,1.32);
const sun=new T.DirectionalLight(0xffd1a0,2.1);
sun.position.set(-15,26,19);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-21,right:21,top:22,bottom:-15,near:1,far:70});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;
scene.add(sky,sun);
renderer.shadowMap.needsUpdate=true;
const views=[
 [-.85,6.4,0,-.42,.245,36],
 [-.4,10.14,0,-.19,.14,11],
 [-4.6,5.84,.95,-.18,.09,9],
 [2.4,1.84,.95,.2,.09,9]
];
let current=0,goal,actual;
const buttons=[...document.querySelectorAll('nav button')];
function select(i){
 current=i;
 goal=views[i].slice();
 goal[5]=Math.max(goal[5],(i===0?56:13)/camera.aspect);
 buttons.forEach((btn,n)=>btn.setAttribute('aria-pressed',String(i===n)));
 requestDraw();
}
buttons.forEach((btn,i)=>btn.onclick=()=>select(i));
let scheduled=false;
function requestDraw(){
 if(!scheduled){scheduled=true;requestAnimationFrame(draw)}
}
function draw(now){
 if(!paused&&previous)elapsed+=speed*Math.min(.2,(now-previous)/1000);
 previous=now;
 updateDaylight(wrap(officeStart+elapsed*6,1440),now);
 workshop(officeStart+elapsed*6);
 drawOffice(officeStart+elapsed*6,elapsed);
 scheduled=false;
 if(!actual)actual=goal.slice();
 actual=actual.map((v,i)=>Math.abs(v-goal[i])<.0005?goal[i]:v+(goal[i]-v)*.16);
 const [x,y,z,a,b,d]=actual;
 camera.position.set(x+d*Math.sin(a)*Math.cos(b),y+d*Math.sin(b),z+d*Math.cos(a)*Math.cos(b));
 camera.lookAt(x,y,z);
 renderer.render(scene,camera);
 if(!paused||lightFade||actual.some((v,i)=>v!==goal[i]))requestDraw();
}
function resize(){
 camera.aspect=innerWidth/innerHeight;
 camera.far=Math.max(180,90/camera.aspect);
 camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);select(current);
}
window.addEventListener('resize',resize);resize();
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function zoom(factor){goal[5]=clamp(goal[5]*factor,5,Math.max(65,65/camera.aspect));requestDraw()}
const controls=document.querySelectorAll('#zoom button');
controls[0].onclick=()=>zoom(1.22);
controls[1].onclick=()=>zoom(.82);
controls[2].onclick=()=>select(current);
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.0015))};
const touches=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)};
canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointermove=e=>{
 const old=touches.get(e.pointerId);
 if(!old)return;
 touches.set(e.pointerId,e);
 const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
 if(touches.size===2){
  const other=[...touches.values()].find(p=>p.pointerId!==e.pointerId);
  const distance=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
  zoom(distance(old)/Math.max(1,distance(e)));
 }else if(e.shiftKey||e.buttons===2){
  goal[0]=clamp(goal[0]-dx*goal[5]*.58/innerHeight,-11,11);
  goal[1]=clamp(goal[1]+dy*goal[5]*.58/innerHeight,0,13);
 }else{
  goal[3]=clamp(goal[3]-dx*.006,-1.26,1.26);
  goal[4]=clamp(goal[4]+dy*.005,-.12,.86);
 }
 requestDraw();
};
const lightButton=document.querySelector('#light');
let daylight=null,lightFade=null;
const daytimeSky=new T.Color(0xfff8ed),daytimeSun=new T.Color(0xffe3bb);
const amber=new T.Color(0xff8445),rose=new T.Color(0xffac95);
// Dawn runs from 06:00 to 08:00 and dusk from 17:00 to 19:00.
function daylightAt(minute){
 return smooth((minute-360)/120)*smooth((1140-minute)/120);
}
function updateDaylight(minute,now){
 const target=daylightAt(minute);
 const label=target<.5?'Morning':'Night';
 if(lightButton.textContent!==label)lightButton.textContent=label;
 let level=target;
 if(lightFade){
  const t=smooth((now-lightFade.start)/3000);
  level=lightFade.from+(target-lightFade.from)*t;
  if(t===1)lightFade=null;
 }
 if(level===daylight)return;
 daylight=level;
 const twilight=4*level*(1-level);
 document.body.style.setProperty('--daylight',level);
 document.body.style.setProperty('--twilight',twilight*twilight*.87);
 document.body.classList.toggle('day',level>.64);
 nightSkyline.opacity=1-level;
 skyline.color.set(0xffffff).lerp(rose,twilight*.86);
 sky.intensity=.36+1.49*level;
 sky.color.set(0x80aaff).lerp(daytimeSky,level);
 sun.intensity=.42+2.23*level;
 sun.color.set(0x789deb).lerp(daytimeSun,level).lerp(amber,twilight*.88);
 const lamp=smooth((.55-level)/.46);
 streetGlow.material.opacity=lamp;
 streetLight.intensity=6*lamp;
 lantern.material.emissive.set(0xffbd58).multiplyScalar(lamp);
}
lightButton.onclick=()=>{
 const minute=wrap(officeStart+elapsed*6,1440);
 lightFade={from:daylight??daylightAt(minute),start:performance.now()};
 officeStart+=wrap((daylightAt(minute)<.5?505:1155)-minute,1440);
 requestDraw();
};
const fullButton=document.querySelector('#full');
fullButton.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
window.onkeydown=e=>{
 if(/^[1-4]$/.test(e.key))select(Number(e.key)-1);
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();playButton.click()}
 if(e.key==='r')select(current);
 if(e.key==='f')fullButton.click();
};

