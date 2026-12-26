import {lastMode,seekLength,timedResult,destination,openExit,windowMs} from './last-light.mjs';
import {baseMap,startFloor,hauntedDoor} from './venues.mjs';
import {initialField,observe,operate} from './field-rules.mjs';
import {throwPath,flightMs,hearsDecoy} from './decoy.mjs';
import {flatPath} from './flat-path.mjs';
import {HOUSE,flatSpawn,hides,houseOpen,level,locationName,stairs} from './ashwick.mjs';
import {rng,blocked,height,move,visible,taggable,spawn,spots,hidingAt,shelters,allOpen,doorShapes} from './world.mjs';
import {actions,overlap,exitSpot} from './physics.mjs';
const N=107,G=1.55,O=-(N-1)*G/2,X=i=>O+i%N*G,Z=i=>O+Math.floor(i/N)*G;
const steps=[[1,0],[-1,0],[0,1],[0,-1]];
let free;function navGrid(){if(!free)free=Array.from({length:N*N},(_,i)=>!blocked(X(i),Z(i),.35));}function nearest(p){let best=0,d=Infinity;for(let i=0;i<free.length;i++)if(free[i]){let v=(X(i)-p.x)**2+(Z(i)-p.z)**2;if(v<d){best=i;d=v}}return best}
function path(a,b){navGrid();let from=nearest(a),to=nearest(b),prev=new Int16Array(N*N).fill(-1),q=[from];prev[from]=from;for(let n=0;n<q.length;n++){let u=q[n];if(u===to)break;for(let [dx,dz] of steps){let x=u%N+dx,z=Math.floor(u/N)+dz,v=z*N+x;if(x<0||z<0||x>=N||z>=N||prev[v]>=0||!free[v]||Math.abs(height(X(u),Z(u))-height(X(v),Z(v)))>.85)continue;if(blocked((X(u)+X(v))*.5,(Z(u)+Z(v))*.5,.34))continue;prev[v]=u;q.push(v)}}if(prev[to]<0)return [];let out=[];for(let i=to;i!==from;i=prev[i])out.push({x:X(i),z:Z(i)});return out.reverse()}
export function solo(role,round=1,venue='forest',mode='classic'){
 const map=baseMap(venue);
 const house=map===HOUSE,places=house?hides:shelters,start=house?flatSpawn:spawn;
 let rng1=rng((Math.random()*2147483646)|0),targets=[...(house?[]:spots),...places.map(t=>({x:t.x,z:t.z+t.d/2+1.1}))].map(t=>[rng1(),t]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),me={id:'you',name:'You',...start(0,role==='seek'),found:false,crouch:false},bots=(role==='seek'?['Robin','Wren','Ash']:['Rowan']).map((name,i)=>({id:'b'+i,name,...start(i+1,role==='hide'),found:false,crouch:false,goal:targets[i],path:[],retry:0,patrol:0}));let now=Date.now(),s={code:'',map,round,host:'you',seeker:role==='seek'?'you':'b0',phase:'hide',hideUntil:now+(role==='seek'?8000:25000),endAt:now+seekLength(mode)+(role==='seek'?8000:25000),now,result:'',doors:house?houseOpen:allOpen,people:[me,...bots]};
s.field=initialField(map,round,mode,s.people,s.seeker,now);
s.field.venue=venue;
for(const v of s.people)v.x+=startFloor(venue)*64;
let lure=null,observed=null,readSound=0;
function fieldAction(p,what,target){
 const user={...me,...p,id:'you'};return operate(s,s.field,user,what,target,Date.now(),s.people)
}
function toss(player,aim){
 if(role!=='hide'||me.found||s.decoyUsed||!['hide','seek'].includes(s.phase))return;
 const event={id:'solo-'+s.round,at:Date.now()+flightMs,...throwPath(player,aim,s.doors)};
 s.decoyUsed=true;s.decoys=[event];
 if(hearsDecoy(bots[0],event))lure={...event,wait:flightMs/1000,remaining:9};
 return event
}
function begin(){if(s.phase!=='hide')return;s.phase='seek';s.hideUntil=s.now;s.endAt=s.now+seekLength(mode);if(role==='seek'){for(let [i,b] of bots.entries())Object.assign(b,house?targets.find(t=>level(t.x)===i):b.goal,{crouch:true,yaw:rng1()*6.28});let place=places[Math.floor(rng1()*places.length)];if(house)place=places.filter(t=>level(t.x)===2)[Math.floor(rng1()*16)];Object.assign(bots[2],{slot:place.id,x:place.x,z:place.z});
 if(mode===lastMode){
  const goal=destination(s);
  // Give the first runner a clear route from across the hall or clearing.
  Object.assign(bots[0],house?{x:goal.x,z:-goal.z}:goal.x>0?{x:-11,z:15}:{x:11,z:9})
 }
}}
function dash(dt,p,goal){
 for(const [i,b] of bots.entries()){
  if(b.found||s.endAt-s.now>windowMs-i*2400)continue;
  if(b.slot)Object.assign(b,exitSpot(hidingAt(b.slot),s.doors),{slot:''});
  b.crouch=false;
  b.retry-=dt;
  if(!b.path.length&&b.retry<=0){
   b.path=house?flatPath(b,goal):path(b,goal);
   b.retry=.35;
   if(!b.path.length&&visible(b,goal,s.doors))b.path=[goal]
  }
  walkBot(b,p,dt,3.2,true)
 }
}
function advance(dt,p){s.now=Date.now();if(house)s.doors=hauntedDoor(s,s.field,s.now,s.people,doorShapes(houseOpen,p.x),overlap);if(!observed||s.now-observed.at>150){observe(s,s.field,{...me,...p,id:'you'},observed,s.now,s.people);observed={x:p.x,z:p.z,at:s.now}}Object.assign(me,{x:p.x,z:p.z,yaw:p.yaw,crouch:p.crouch,slot:p.slot||'',y:p.y});if(s.phase==='hide'&&s.now>=s.hideUntil)begin();if(s.phase!=='seek')return;
const result=timedResult(s,s.people,s.now);
if(result){s.phase='ended';s.result=result;return}
const escape=openExit(s,s.now);
if(role!=='hide'){if(escape)dash(dt,p,escape);return}
let b=bots[0];
for(const e of s.field.events){if(e.n<=readSound||e.at>s.now)continue;readSound=e.n;if(Math.hypot(b.x-e.x,b.z-e.z)<(e.kind==='bell'?82:24))lure={...e,wait:0,remaining:8}}
const underTarp=p.crouch&&s.field.members.you?.tarp,range=underTarp?(Math.hypot(p.vx||0,p.vz||0)>.2?7:3.4):(p.crouch?9.5:15.7);
let dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),inSight=!p.slot&&d<range&&((-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz)/(d||1)>-.12||d<3.5)&&visible(b,p,s.doors);if(inSight){b.last={x:p.x,z:p.z,at:s.now};if(d<2.4){b.yaw=Math.atan2(-dx,-dz);if(taggable(b,p,s.doors)){me.found=true;s.phase='ended';s.result='found';return}}}
if(lure){
 lure.wait-=dt;
 if(inSight)lure=null;
 else if(lure.wait<=0){
  if(!lure.started){lure.started=true;b.last=null;b.retry=0;b.inspect=0}
  lure.remaining-=dt;
  if(lure.remaining<=0){lure=null;b.path=[];b.retry=0}
 }
}
const investigating=!!lure?.started;
if(!investigating&&p.slot&&d<5&&actions(b,s.doors,round).some(v=>v.kind==='shelter'&&(v.id===p.slot||'alt-'+v.id===p.slot))){
 b.yaw=Math.atan2(-dx,-dz);b.vx=b.vz=0;
 b.inspect=(b.inspect||0)+dt;
 if(b.inspect>1.3){me.found=true;s.phase='ended';s.result='found'}
 return
}
b.inspect=0;b.retry-=dt;
const hot=investigating||b.last&&s.now-b.last.at<5400;
if(investigating&&Math.hypot(b.x-lure.x,b.z-lure.z)<1.35){
 b.vx=b.vz=0;b.path=[];b.yaw+=dt*.8;b.face=b.yaw;
 lure.remaining=Math.min(lure.remaining,1.45);return
}
if(inSight&&!b.tracking)b.retry=0;
b.tracking=inSight;
if(b.retry<=0||(!b.path.length&&b.retry<.06)){
 let goal=investigating?lure:hot?b.last:escape?{x:escape.x,z:escape.z-Math.sign(escape.z)*3.5}:targets[b.patrol%targets.length];
 if(!hot&&Math.hypot(b.x-goal.x,b.z-goal.z)<(house?.58:2.3))goal=targets[(++b.patrol)%targets.length];
 b.path=hot&&inSight&&d<3.4?[{x:p.x,z:p.z}]:house?flatPath(b,goal):path(b,goal);
 b.retry=hot?.42:3;
 if(!b.path.length){if(!hot)b.patrol++;b.retry=.18}
}
walkBot(b,p,dt,inSight?5.3:2.05,hot)
}
function walkBot(b,p,dt,speed,hot){
b.vx=b.vz=0;
// Skip consumed path points in this frame, avoiding a stationary beat at
// each half-metre cell. Landings change floors without a long stride.
while(b.path.length){
 const dest=b.path[0];
 if(dest.landing){Object.assign(b,dest.landing,{y:0,face:dest.landing.yaw,retry:0});b.path=[];return}
 const dx=dest.x-b.x,dz=dest.z-b.z,d=Math.hypot(dx,dz);
 if(d<.10){b.path.shift();if(!b.path.length)b.retry=0;continue}
 b.yaw=Math.atan2(-dx,-dz);
 const step=Math.min(d,dt*speed),ox=b.x,oz=b.z;
 const doors=doorShapes(s.doors,b.x);
 for(const door of doors){
  const bit=1<<door.id;
  if((s.doors&bit)||Math.hypot(b.x-door.x,b.z-door.z)>=1.5)continue;
  const open=doorShapes(s.doors|bit,b.x)[door.id];
  if(!p.slot&&overlap(open,p.x,p.z,.32))continue;
  s.doors|=bit;
 }
 move(b,dx/d*step,dz/d*step);
 if(doorShapes(s.doors,b.x).some(v=>overlap(v,b.x,b.z,.29))){b.x=ox;b.z=oz}
 b.vx=(b.x-ox)/Math.max(.01,dt);b.vz=(b.z-oz)/Math.max(.01,dt);
 b.face=b.yaw;b.y=height(b.x,b.z);b.ground=true;
 if(Math.hypot(b.x-ox,b.z-oz)<step*.25){
  b.path=[];b.retry=.14;if(!hot)b.patrol++;
 }
 break
}
}
function tag(p){if(s.phase!=='seek'||role!=='seek')return null;let b=bots.find(b=>!b.found&&!b.slot&&taggable(p,b,s.doors));if(!b)return null;b.found=true;if(bots.every(v=>v.found)){s.phase='ended';s.result='found'}return b.name}
function hint(p){let b=bots.filter(b=>!b.found).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!b)return '';
if(house){let f=level(p.x),to=level(b.x);
if(f!==to){let a=stairs.find(v=>v.f===f&&v.to===f+Math.sign(to-f));return 'Try floor '+(to+1)+'. Take the '+(a.sign<0?'north':'south')+' stairs.'}
return locationName(b.x,b.z)+(b.slot?' · Inspect the furniture.':' · Look around.')}
let dx=b.x-p.x,dz=b.z-p.z,dir=['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8];return 'Movement '+dir+', about '+Math.max(2,Math.round(Math.hypot(dx,dz)/2)*2)+' m away.'+(b.slot?' Check the nearby hiding places.':'')}
return {s,begin,advance,tag,hint,toss,fieldAction}}
