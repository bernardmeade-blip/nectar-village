'use strict';

// Count each night from noon so a party continues across midnight.
const partyStart=1200, danceStart=1432, sweepStart=1510, returnStart=1550;
const tripLength=58, lastTrip=returnStart+danceStart-partyStart;
const tripFloor=trip=>trip<2?0:4;
const tripFor=(row,j)=>row*2+(j<3?1:0);
function partyMinute(total){
 const day=Math.floor((total-720)/1440);
 return day%5===0?total-day*1440:-1;
}
function awayWindow(row,j){
 const start=partyStart+tripLength*tripFor(row,j);
 return [start,partyStart+lastTrip-start];
}
// Stop assigning work early enough to finish both legs of a parcel transfer.
function available(row,j,total,duration){
 const minute=partyMinute(total);
 const [start,end]=awayWindow(row,j);
 return minute+duration<start||minute>end;
}
function liftPosition(minute){
 if(minute<partyStart||minute>lastTrip)return 0;
 const journey=Math.min(minute,partyStart+lastTrip-minute);
 if(journey>=danceStart)return 8;
 const trip=Math.floor((journey-partyStart)/tripLength);
 const age=journey-partyStart-trip*tripLength;
 const floor=tripFloor(trip);
 if(age<46||trip===3)return floor+(8-floor)*smooth((age-20)/12);
 return 8+(tripFloor(trip+1)-8)*smooth((age-46)/12);
}
function drawLift(minute,height){
 const open=minute>=partyStart&&minute<=lastTrip;
 if(!open){
  box(10.68,8,1.8,2.64,.28,3.6,iron);
  box(10.61,8.16,1.8,2.49,.065,3.6,0xb47246);
 }
 for(const x of [9.5,11.57])for(const z of [.09,3.31]){
  if(open)box(x,9.53,z,.11,3.06,.11,steel);
  box(x,height+1.41,z,.15,2.68,.15,brass);
 }
 for(const level of [0,2.64])box(10.54,height+level,1.7,2.13,.26,3.31,brass);
 glass.position.set(10.54,height+1.36,3.34);
 box(10.54,height+2.46,3.35,1.82,.07,.05,warm);
 box(10.54,height+.27,3.35,1.82,.06,.05,mint);
 for(let i=0;i<3;i++)box(11.72,1+4*i,3.42,.11,.34,.04,Math.abs(height-4*i)<.05?mint:iron);
}
function partyRobot(row,j,minute,height,time){
 const [start,end]=awayWindow(row,j);
 if(minute<start||minute>end)return false;
 const trip=tripFor(row,j), passenger=2-j%3, id=trip*3+passenger;
 const age=Math.min(minute-start,end-minute);
 const seat=.64+passenger*1.04;
 const target=-6.36+id*1.32;
 let x=10.54,y=height,z=seat,angle=0;
 if(age<20){
  const u=smooth((age-passenger*2)/15);
  x=pickupX(j)+(10.54-pickupX(j))*u;
  // Keep the convoy in the aisle until it clears the last parcel shelf.
  z=1.65+(seat-1.65)*smooth((x-8.65)/1.75);
  angle=half*Math.sin(u*Math.PI);
 }else if(age>32){
  const u=smooth((age-32-passenger*2)/24);
  x=10.54+(target-10.54)*u;
  z=seat*smooth((x-8.25)/2.29);
  angle=-half*Math.sin(u*Math.PI);
  y=8;
 }
 if(minute>=danceStart&&minute<sweepStart){
  const beat=time*6+id;
  const energy=smooth(Math.min(minute-danceStart,sweepStart-minute)/3);
  y+=.52*energy*Math.max(0,Math.sin(beat));
  angle=.55*energy*Math.sin(beat*.5);
  x+=.1*energy*Math.sin(beat);
 }
 if(minute>=sweepStart&&minute<returnStart){
  const stroke=Math.sin(time*6+id)*smooth(Math.min(minute-sweepStart,returnStart-minute)/3);
  x+=.21*stroke;
  box(x+.51,9.05,.53,.055,1.55,.055,oak,-.16);
  box(x+.51,8.28,.65,.55,.15,.16,brass);
 }
 robotBody(x,y,z,angle,time,id);
 return true;
}
function partyDecor(minute,time){
 if(minute<danceStart||minute>=returnStart)return;
 const colors=[warm,mint,white,0xfe5982,0x899cff];
 const dancing=minute<sweepStart;
 const remaining=(returnStart-minute)/(returnStart-sweepStart);
 for(let i=0;i<110;i++){
  if(!dancing&&(i+1)/110>remaining)continue;
  const x=-6.7+wrap(i*4.29,15.3);
  const h=dancing?wrap(i*.67-time*1.7,3.9):0;
  box(x,8.21+h,wrap(i*.37,1.4)-.7,.086,.026,.11,colors[i%5],h,i,h);
 }
}
