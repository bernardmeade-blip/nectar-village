const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

vm.runInNewContext(fs.readFileSync(require.resolve('../party.js'),'utf8') + `
const half=Math.PI/2, pickupX=j=>-10.31+j*3.46;
const wrap=(x,n)=>x-Math.floor(x/n)*n;
function smooth(v){
 const t=Math.min(1,Math.max(0,v));
 return t*t*(3-2*t);
}
const brass=1,oak=2,mint=3,warm=4,white=5;
let pose,parts;
function robotBody(x,y,z){pose={x,y,z};}
function box(){parts++;}
const previous=[],attendees=new Set(),riders=new Set();
const ranges=Array.from({length:12},()=>({left:Infinity,right:-Infinity}));
let lastHeight=0;
for(let tick=11700;tick<=18000;tick++){
 const total=tick/10,m=partyMinute(total),height=liftPosition(m);
 assert.equal(partyMinute(total+1440),-1);
 assert.ok(Math.abs(partyMinute(total+5*1440)-m)<1e-8);
 assert.ok(Math.abs(height-lastHeight)<.11);
 lastHeight=height;
 let aboard=0;
 parts=0;
 for(let row=0;row<2;row++)for(let j=0;j<6;j++){
  const id=row*6+j;
  pose={x:pickupX(j),y:4*row,z:1.65};
  const away=partyRobot(row,j,m,height,total/5);
  assert.equal(away,!available(row,j,total,0));
  if(m>=danceStart&&m<returnStart){
   assert.ok(away&&pose.y>=8&&pose.x<9);
   assert.ok(pose.z>=1.7&&pose.z<=3.1,'Stay in front of the desks');
   ranges[id].left=Math.min(ranges[id].left,pose.x);
   ranges[id].right=Math.max(ranges[id].right,pose.x);
   attendees.add(id);
  }
  if(pose.y>row*4&&pose.y<8){
   assert.equal(pose.y,height);
   assert.equal(pose.x,10.54);
   riders.add(id);
   aboard++;
  }
  const p=previous[id];
  if(p)assert.ok(Math.hypot(p.x-pose.x,p.y-pose.y,p.z-pose.z)<.32,'Continuous ride '+[id,m]);
  previous[id]=pose;
  if(m>lastTrip)assert.ok(!away);
 }
 assert.ok(aboard===0||aboard===3);
 if(m>=sweepStart&&m<returnStart)assert.equal(parts,24);
 parts=0;
 partyDecor(m,total/5);
 if(m===1440)assert.equal(parts,110);
 if(m===1530)assert.equal(parts,55);
 if(m>=returnStart)assert.equal(parts,0);
}
assert.equal(attendees.size,12);
assert.equal(riders.size,12);
for(const {left,right} of ranges)assert.ok(left<-6&&right>6,'Visit both ends of the dance floor');
assert.equal(lastHeight,0);
`,{assert});
console.log('PASS: lift rides, midnight party, cleanup, return to stations and five-day cycle.');
