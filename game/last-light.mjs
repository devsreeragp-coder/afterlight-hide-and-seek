import {HOUSE,center,level,stairs} from './ashwick.mjs';
import {SEEK,visible} from './world.mjs';

export const lastMode='lastlight',windowMs=30000,radius=1.8;
export const minPlayers=mode=>mode==='classic'||mode===lastMode?2:3;
export const seekLength=mode=>mode===lastMode?60000:SEEK;
export const timeoutResult=mode=>mode===lastMode?'sealed':'time';
export const seekerWon=result=>result==='found'||result==='sealed';
export const scored=result=>seekerWon(result)||result==='time'||result==='escaped';
const clearings=[[1,-7],[11,9],[-11,15],[-11,-12],[16,-4],[0,22],[8,-6],[-15,1]];

// Both clients and the room service use the immutable start time. Pausing a
// solo round moves the deadline without changing the destination.
export function destination(g){
 const n=(Math.imul(g.field.since,2654435761)>>>8)+g.round;
 if(g.map===HOUSE)return {x:center(n%3),z:n%2?9:-9};
 const [x,z]=clearings[n%clearings.length];
 return {x,z}
}
export function openExit(g,now){
 if(g.field?.mode!==lastMode||g.phase!=='seek'||now<g.endAt-windowMs||now>=g.endAt)return null;
 return destination(g)
}
export function timedResult(g,people,now){
 if(now>=g.endAt)return timeoutResult(g.field.mode);
 const goal=openExit(g,now);
 if(!goal)return '';
 return people.some(p=>p.id!==g.seeker&&!p.hunter&&!p.slot&&!p.found&&
   level(p.x)===level(goal.x)&&Math.hypot(p.x-goal.x,p.z-goal.z)<=radius&&visible(p,goal,g.doors))?'escaped':''
}
export function guidance(p,goal,yaw,role){
 const f=level(p.x),to=level(goal.x);
 const stair=f===to?null:stairs.find(v=>v.f===f&&v.to===f+Math.sign(to-f));
 const target=stair||goal,dx=target.x-p.x,dz=target.z-p.z;
 const action=p.slot?'Leave cover':stair?(to>f?'Stairs up':'Stairs down'):role;
 return {label:action+(to>=0?' · F'+(to+1):'')+' · '+Math.ceil(Math.hypot(dx,dz))+' m',angle:Math.atan2(dx,-dz)+yaw}
}
