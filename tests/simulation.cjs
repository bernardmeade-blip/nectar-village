const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname, '../classic.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
let depth = 0;
const context = new Proxy({
  createRadialGradient() { return { addColorStop() {} }; },
  save() { depth++; },
  restore() { assert.ok(--depth >= 0, 'Canvas restore must have a matching save'); }
}, {
  get(target, key) { return key in target ? target[key] : (...args) => {
    assert.ok(args.every(value => typeof value !== 'number' || Number.isFinite(value)), `Finite ${key} coordinates`);
  }; },
  set(target, key, value) { target[key] = value; return true; }
});
const button = () => ({ style: {}, click() { this.onclick(); } });
const sandbox = { Math, Set, Map, assert, p: button(), s: button(), n: button(), f: button(),
  document: { querySelector(selector) { return selector === 'canvas' ? { getContext() { return context; } } : { style: {} }; },
    body: { style: {} }, documentElement: { requestFullscreen() {} }, exitFullscreen() {} },
  requestAnimationFrame() {}, setTimeout() {}, clearTimeout() {}
};
vm.createContext(sandbox);
vm.runInContext(source, sandbox);
vm.runInContext(`
// Sample every service minute across six days, including staggered departures.
for (let day = 0; day < 6; day++) for (let minute = 420; minute < 1860; minute++) {
  for (const person of office(day, minute)) {
    assert.ok(clearFloor(person[0], person[1]), 'Worker footprint must avoid furniture: '+[day,minute,person]);
    if (person[6]) {
      assert.equal(person[0], desks[person[2] % 5]);
      assert.equal(person[1], person[2] < 5 ? 198 : 250);
    }
  }
}
// Exercise the actual crowd-adjusted commutes, not just route-planner outputs.
for(let day=0;day<3;day++)for(let id=0;id<10;id++){
 const rank=(id*3+day*7)%10,arrival=510+rank*5;
 const late=day%3===0&&id===day%5,finish=late?1130+(day%4)*12:990+((rank*7)%10)*5;
 for(const start of [arrival,finish-18]){
  let previous=null;
  for(let step=0;step<90;step++){
   const person=office(day,start+step*.2).find(a=>a[2]===id);assert.ok(person);
   const P=[person[0],person[1]];
   // Include the desk legs and width of a person's feet in this independent footprint.
   assert.ok(!(P[0]>=201&&P[0]<=775&&P[1]>=140&&P[1]<=196),'Commute intersects back desks or legs');
   assert.ok(!(P[0]>=201&&P[0]<=775&&P[1]>=251&&P[1]<=269),'Commute intersects front desks');
   if(previous)assert.ok(clearSegment(previous,P),'Crowd adjustment cuts through furniture between frames');
   if(person[3])assert.ok(P[0]>=899.99||Math.abs(P[1]-216)<.001||Math.abs(P[0]-desks[id%5])<.001,'Commute stays in the corridor, aisle or assigned seat approach');
   previous=P;
  }
 }
}
// Every cached walking segment must stay on the walkable floor, including between frames.
for (const path of routeCache.values()) for (let i = 1; i < path.length; i++) {
  assert.ok(clearSegment(path[i-1], path[i]), 'Route segment intersects furniture');
  for (let u = 0; u <= 1; u += .05) assert.ok(clearFloor(mix(path[i-1][0],path[i][0],u),mix(path[i-1][1],path[i][1],u)));
}
assert.equal(whiteboardState(914).marks, 0);
assert.equal(whiteboardState(928).marks, 0);
assert.ok(whiteboardState(940).marks > whiteboardState(930).marks);
assert.equal(whiteboardState(955).marks, 12);
assert.equal(whiteboardState(960).erasing, true);
assert.ok(whiteboardState(964).marks < whiteboardState(959).marks);
assert.equal(whiteboardState(966).marks, 0);
assert.equal(whiteboardState(1100).marks, 0);
for (let day = 0; day < 6; day++) {
  const attendees = office(day, 940).filter(a => a[2]%3 === day%3);
  assert.equal(attendees.length, day%3===0?4:3);
  assert.ok(attendees.every(a => !a[6] && a[0]>=790 && a[0]<=880 && a[1]===178));
}
// Follow real parcel ownership through inbound and outbound robot transfers.
const cargoTest=createFreight();
for(let step=0;step<6000;step++){
 freightStep(cargoTest,1/30);
 for(const b of cargoTest.bots)assert.ok(b.y<=354+b.row*121+31+1e-8,'Robot wheels stay off the belt');
 for(const chat of cargoTest.chats)if(chat.until){
  assert.ok(!chat.a.cargo&&!chat.b.cargo&&!chat.a.task&&!chat.b.task,'Finish package work before talking');
  assert.ok(Math.abs(chat.a.x-chat.b.x)>=28&&Math.abs(chat.a.x-chat.b.x)<=45,'Visitors gather within chatting distance');
  assert.ok(Math.abs(chat.a.x-(97+153*(chat.a.station%6)+13))>80,'Visitor moves away from its own station');
 }
 assert.equal(cargoTest.packages.length,cargoTest.nextId-cargoTest.events.passed,'No parcel duplication or loss');
 assert.equal(new Set(cargoTest.packages.map(p=>p.id)).size,cargoTest.packages.length);
 for(const p of cargoTest.packages){
  const carriers=cargoTest.bots.filter(b=>b.cargo===p);
  assert.equal(carriers.length,p.location==='carried'?1:0,'Exactly one owner for carried parcels');
  if(p.reserved!==null)assert.ok(cargoTest.bots.some(b=>b.id===p.reserved&&b.task?.parcel===p));
 }
}
assert.ok(cargoTest.events.chats>=8,'Recurring chats must actually begin');
assert.ok(cargoTest.events.visits>=8,'Robots must complete station visits');
for(const event of ['picked','delivered','collected','deposited','passed'])assert.ok(cargoTest.events[event]>12,'Expected sustained '+event);
assert.ok(cargoTest.packages.filter(p=>p.location==='belt').length>14,'Busy conveyor belts');
const parkingTest=createFreight();parkingTest.packages=[];parkingTest.nextSpawn=Infinity;
for(const b of parkingTest.bots)b.y=354+b.row*121+31;
for(let i=0;i<30;i++)freightStep(parkingTest,1/30);
for(const b of parkingTest.bots){assert.equal(b.y,354+b.row*121+20);assert.equal(b.cargo,null)}
const position=cargoTest.bots[0].x,held=cargoTest.bots[0].cargo;
freightStep(cargoTest,1/30,new Set([cargoTest.bots[0].id]));
assert.equal(cargoTest.bots[0].x,position);assert.equal(cargoTest.bots[0].cargo,null);assert.equal(cargoTest.bots[0].task,null);
if(held){assert.equal(held.location,'station');assert.equal(held.reserved,null)}
// Sustained work on an ordinary night: each 20-second window must complete transfers.
const nightShift=createFreight(320);let completed=0;
for(let step=0;step<3000;step++){
 const clock=calendar(nightShift.time);const visitors=visitingRobots(clock.day,clock.minute,0);
 assert.equal(visitors.size,0,'Ordinary night keeps every robot at work');
 freightStep(nightShift,1/30,visitors);
 if((step+1)%600===0){const next=nightShift.events.delivered+nightShift.events.deposited;assert.ok(next>completed,'Night freight must keep moving');completed=next}
}
// A busy fleet must all be eligible for the party, with no parcels stranded on robots.
const partyFleet=createFreight(120);
for(let step=0;step<90;step++)freightStep(partyFleet,1/30);
const partyVisitors=visitingRobots(0,1380,0);assert.equal(partyVisitors.size,14);
freightStep(partyFleet,1/30,partyVisitors);
for(const b of partyFleet.bots){assert.equal(b.task,null);assert.equal(b.cargo,null);assert.ok(partyVisitors.has(b.id))}
assert.ok(partyFleet.packages.every(p=>p.reserved===null&&p.location!=='carried'));
assert.equal(partyFleet.packages.length,partyFleet.nextId-partyFleet.events.passed);
assert.equal(visitingRobots(0,1540,0).size,0,'Everyone returns after the party');
for(let step=0;step<600;step++)freightStep(partyFleet,1/30);
assert.ok(partyFleet.events.delivered+partyFleet.events.deposited>0,'Work resumes after returning');
t=0;frame();for(let time=0;time<25;time+=.1){t=time;frame()}
for (let time = 0; time < 1440; time += 3) { t = time; frame(); }
p.click(); assert.equal(paused, true); p.click(); assert.equal(paused, false);
s.click(); s.click(); s.click(); assert.equal(speed, 1);
t=0; n.click(); assert.ok(calendar(t).minute>=1050); n.click(); assert.ok(calendar(t).minute<1050);
`, sandbox);
assert.equal(depth, 0, 'Canvas state must balance');
console.log('PASS: recurring station visits and chats without interrupting parcel ownership; sustained night shifts, all 14 party attendees, safe parcel parking and resumed work; parcel conservation, exclusive ownership, sustained inbound/outbound transfers and uncollected belt traffic; six days of furniture avoidance, all cached route segments, assigned seats, whiteboard meeting/write/erase lifecycle, 480 rendered frames and main controls.');
