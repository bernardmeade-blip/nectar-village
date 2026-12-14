const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = {assert};
vm.runInNewContext(fs.readFileSync(require.resolve('../office.js'),'utf8') + `
for(let day=0;day<10;day++){
 const board=new Set();
 for(let id=0;id<staffCount;id++){
  const activities=new Set();
  let previous=null;
  for(let tick=5000;tick<11500;tick++){
   const pose=staffPose(id,day,tick/10);
   if(!pose){
    if(previous)assert.ok(previous.x>11,'Departure at staff door');
    previous=null;
    continue;
   }
   const {x,z,activity,angle}=pose;
   if(!previous)assert.ok(x>11,'Arrival at staff door');
   else assert.ok(Math.hypot(x-previous.x,z-previous.z)<.2,'Continuous path '+[day,id,tick]);
   if(activity==='work'){
    assert.equal(x,deskX(id));
    assert.ok(z*Math.cos(angle)>0,'Face the monitor');
   }
   if(activity==='walk'){
    assert.ok(!(x>-6.7&&x<6.9&&Math.abs(z)>1.36),'Clear of desks');
    assert.ok(!(x>-10.6&&x<-7.42&&z>-.33&&z<1.53),'Clear of meeting table');
   }
   if(activity==='board')board.add(id);
   activities.add(activity);
   previous=pose;
  }
  for(const name of ['work','walk','meeting','coffee'])assert.ok(activities.has(name),name);
 }
 assert.equal(board.size,4);
}
`,context);
console.log('PASS: ten workdays, seat orientation, continuous routes, door arrivals and departures, coffee and meetings.');
