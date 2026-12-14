'use strict';

const staffCount=9;
const deskX=i=>-5.2+(i<4?i+.5:i-4)*2.7;
const door=[12.27,0];
const routeCache=new Map();

// Walk along the centre aisle, entering each seat from its open side.
function routeFor(id,place,slot){
 const key=[id,place,slot].join('/');
 if(routeCache.has(key))return routeCache.get(key);
 const x=deskX(id),z=id<4?-1.22:1.22;
 const points=[[x,z],[x+.67,z],[x+.67,0]];
 let angle=0;
 if(place==='door')points.push(door);
 if(place==='coffee'){
  const counter=7.63+slot*1.04;
  points.push([counter,0],[counter,1.48]);
  angle=slot===0?1.15:-1.15;
 }
 if(place==='board'){
  const boardX=8.02+slot*1.02;
  points.push([boardX,0],[boardX,slot===0?-2.42:-1.23]);
  angle=slot===0?.98:Math.PI+.32;
 }
 if(place==='meeting'){
  const near=slot>=2;
  const seat=slot%2===0?-9.78:-8.22;
  const aisle=near?2.61:-1.48;
  const seatZ=near?1.76:-.56;
  points.push([-7.05,0],[-7.05,aisle],[seat+.64,aisle],[seat+.64,seatZ],[seat,seatZ]);
  angle=near?Math.PI:0;
 }
 const lengths=points.slice(1).map(([u,v],i)=>Math.hypot(u-points[i][0],v-points[i][1]));
 const length=lengths.reduce((sum,d)=>sum+d,0);
 const route={points,lengths,length,angle};
 routeCache.set(key,route);
 return route;
}

function shift(id,day){
 const rank=(id*4+day*7)%staffCount;
 const arrival=510+rank*5;
 const late=day%3===0&&id===day%staffCount;
 const finish=late?1130:990+(rank*7%staffCount)*5;
 return {arrival,finish};
}
function staffPose(id,day,minute){
 const {arrival,finish}=shift(id,day);
 if(minute<arrival||minute>=finish)return null;
 const desk={x:deskX(id),z:id<4?-1.22:1.22,angle:id<4?Math.PI:0,activity:'work'};
 const order=(id+day)%staffCount;
 const group=Math.floor(order/3);
 const meeting=706+group*57;
 const coffee=575+Math.floor(order/2)*39+order%2*4;
 const boardSlot=(id+day*3)%staffCount;
 const events=[
  ['door',0,arrival,arrival+18],
  ['coffee',order%2,coffee,coffee+39],
  ['meeting',order%3,meeting+order%3*3,meeting+55-order%3*3],
  ['door',0,finish-18,finish]
 ];
 if(boardSlot<4)events.push(['board',boardSlot,910+boardSlot*4,971-boardSlot*4]);
 for(const [place,slot,start,end] of events){
  if(minute<start||minute>end)continue;
  const route=routeFor(id,place,slot);
  const returning=place==='door'?start===arrival:minute>(start+end)/2;
  const travel=Math.min(16,route.length*.92+1);
  if(place==='door'&&(returning?minute-start:end-minute)>=travel)return desk;
  const progress=place==='door'
   ?1-(returning?minute-start:end-minute)/travel
   :(returning?end-minute:minute-start)/travel;
  if(progress>=1){
   const [x,z]=route.points.at(-1);
   return {x,z,angle:route.angle,activity:place,slot};
  }
  let distance=route.length*progress;
  for(let i=0;i<route.lengths.length;i++){
   const length=route.lengths[i];
   if(distance>length){distance-=length;continue}
   const [x,z]=route.points[i], [u,v]=route.points[i+1];
   // Keep opposing traffic on separate sides of the long centre aisle.
   const lane=z===0&&v===0 ? Math.sign(u-x)*(returning?-1:1)*.39 : 0;
   const offset=lane*Math.min(1,distance,length-distance);
   return {x:x+(u-x)*distance/length,z:z+(v-z)*distance/length+offset,
    angle:Math.atan2(u-x,v-z)+(returning?Math.PI:0),activity:'walk',stride:route.length*progress};
  }
 }
 return desk;
}

function person(id,pose,time){
 const {x,z,angle,activity,slot}=pose;
 const walk=activity==='walk', seated=activity==='work'||activity==='meeting';
 const sip=activity==='coffee'?(1+Math.sin(time*2.8+id))*.5:0;
 const typing=activity==='work';
 const coat=[0xb65332,0x28766b,0xd09436,0x536493,0x925b55][id%5];
 const skin=[0xe7ab79,0x9a583c,0xf1ba88,0xc78358][id%4];
 const hair=[0x3d2921,0x241c1b,0x9c4b2e,0x503c32][id%4];
 const step=walk?Math.sin(pose.stride*4.9):0;
 const rise=seated?0:.34+Math.abs(step)*.045;
 origin(x,8.2,z,angle);
 sphere(0,.015,0,.87,.024,.58,0x71472d);
 sphere(0,1.08+rise,0,.72,1.07,.52,coat);
 cyl(0,1.58+rise,0,.21,.24,skin);
 const head=1.89+rise+.024*Math.sin(time*3+id);
 sphere(0,head,0,.55,.66,.56,skin);
 sphere(0,head+.19,-.05,.61,.47,.61,hair);
 sphere(0,head+.03,-.18,.57,.51,.37,hair);
 if(id%3===0)sphere(0,head+.38,-.2,.31,.31,.3,hair);
 for(const side of [-1,1]){
  sphere(side*.112,head+.03,.261,.045,.059,.04,iron);
  if(seated){
   cyl(side*.19,.68,.29,.26,.64,iron,half);
   cyl(side*.19,.41,.53,.23,.57,iron);
   sphere(side*.19,.12,.64,.25,.19,.47,0x352821);
  }else{
   cyl(side*.18,.57,side*step*.14,.24,.96,iron,-side*step*.31);
   sphere(side*.18,.11,.08+side*step*.29,.24,.19,.44,0x352821);
  }
  let handY=1.09,handZ=.62;
  if(typing)handY+=.047*Math.sin(time*11+side*1.5+id);
  if(walk){handY=.91;handZ=.1-side*step*.32}
  if(activity==='coffee'){handY=side===1?1.49+sip*.56:1;handZ=side===1?.56-sip*.17:.17}
  if(activity==='board'){handY=slot===0&&side===-1?2+.21*Math.sin(time*4):1;handZ=handY>1?.64:.15}
  if(activity==='meeting')handY+=.16*(1+Math.sin(time*3+id+side));
  const shoulder=1.38+rise;
  const dy=handY-shoulder;
  cyl(side*.33,shoulder+dy/2,handZ/2,.2,Math.hypot(dy,handZ),coat,Math.atan2(handZ,dy));
  sphere(side*.33,handY,handZ,.2,.16,.21,skin);
  if(activity==='coffee'&&side===1){
   cyl(.23,handY+.04,handZ,.24,.26,0xffe9c3);
   cyl(.23,handY+.175,handZ,.19,.01,0x492317);
  }
 }
 if((activity==='meeting'||activity==='coffee')&&Math.floor(time*1.25)%(activity==='coffee'?2:3)===slot){
  box(0,head+.72,0,.72,.32,.12,white);
  for(let j=-1;j<=1;j++)sphere(j*.17,head+.72+.04*Math.sin(time*9+j),0,.09,.09,.15,iron);
 }
 origin();
}
function drawOffice(total,time){
 const day=Math.floor(total/1440),minute=wrap(total,1440);
 const clock='Day '+(day+1)+'  '+[Math.floor(minute/60),Math.floor(minute%60)].map(n=>String(n).padStart(2,'0')).join(':');
 if(clockLabel.textContent!==clock)clockLabel.textContent=clock;
 setNight(minute>=1050||minute<480);
 let opening=0;
 for(let id=0;id<staffCount;id++){
  const {arrival,finish}=shift(id,day);
  const fromDoor=Math.min(Math.abs(minute-arrival-1),Math.abs(minute-finish+1));
  opening=Math.max(opening,1-smooth((fromDoor-1.2)/1.8));
 }
 // Glazed sliding door, recessed into the right wall when open.
 const doorZ=opening*1.85;
 box(11.71,9.71,doorZ,.15,3,1.78,oak);
 box(11.62,10.17,doorZ,.06,1.66,1.31,0x557985);
 sphere(11.54,9.47,doorZ-.62,.13,.13,.13,brass);
 for(let id=0;id<staffCount;id++){
  const pose=staffPose(id,day,minute);
  if(!pose)continue;
  person(id,pose,time);
  if(pose.activity==='work'){
   const side=id<4?1:-1;
   for(let line=0;line<6;line++){
    const width=.24+.42*wrap(time*.57+id*.39+line*.63,1);
    box(pose.x-.42+width/2,9.94-line*.08,-side*2.012,width,.022,.008,line%2?mint:white);
   }
  }
 }
 const marks=Math.max(0,Math.min(12,Math.floor((minute-928)/2),Math.ceil((958-minute)*2)));
 for(let j=0;j<marks;j++){
  const x=8.52+j%4*.68,y=10.99-Math.floor(j/4)*.55;
  box(x,y,-2.98,.46,.23,.035,[0xffb450,0x75baaa,0xe78571][j%3]);
  box(x,y-.19,-2.98,.4,.034,.04,iron);
 }
}
