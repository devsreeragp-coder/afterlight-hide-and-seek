import {HOUSE,level} from './ashwick.mjs';
import {hidingAt,height} from './world.mjs';
import {solid} from './physics.mjs';
import {shelterView} from './fieldkit.mjs';

export const hearingRadius=26, flightMs=540;
export const decoyName=map=>map===HOUSE?'coin':'pinecone';

// Trace the throw in small steps so a closed door stops the object.
// From cover the throw starts just outside its opening, facing the peek direction.
export function throwPath(player,aim,doors){
 const opening=hidingAt(player.slot)&&shelterView(player);
 const from=opening||player;
 const yaw=opening?Math.PI+Math.max(-1.48,Math.min(1.48,aim-Math.PI)):aim;
 const start={x:from.x,z:from.z,y:opening?from.y:(player.y??height(from.x,from.z))+(player.crouch?.8:1.35)};
 let end={x:start.x,z:start.z};
 for(let i=1;i<=44;i++){
  const f=i/44,x=start.x-Math.sin(yaw)*8*f,z=start.z-Math.cos(yaw)*8*f;
  const ground=height(x,z),y=start.y*(1-f)+ground*f+3.2*f*(1-f)+.07;
  if(solid(x,z,y,.08,doors,.045,false)||solid(x,z,ground+.04,.16,doors,.045,false))break;
  end={x,z}
 }
 return {start,...end}
}
export function hearsDecoy(listener,event){
 return listener&&level(listener.x)===level(event.x)&&Math.hypot(listener.x-event.x,listener.z-event.z)<hearingRadius
}
export function flyingDecoy(event,start,now){
 if(!event)return;
 const age=now-event.at;
 if(age < -flightMs||age>830)return;
 const ground=height(event.x,event.z)+.065;
 if(age<0){
  if(!start)return;
  const f=1+age/flightMs;
  return {x:start.x+(event.x-start.x)*f,z:start.z+(event.z-start.z)*f,y:start.y+(ground-start.y)*f+3.2*f*(1-f),spin:f*12}
 }
 const bounce=(offset,length,amp)=>{const t=(age-offset)/length;return t>=0&&t<=1?amp*4*t*(1-t):0};
 return {x:event.x,z:event.z,y:ground+bounce(0,185,.26)+bounce(185,135,.105),spin:12+Math.min(age,320)*.014}
}
