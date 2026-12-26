import {solid} from './physics.mjs';
import {visible,hidingAt} from './world.mjs';
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function shelterView(player){
 const h=hidingAt(player.slot);
 if(!h)return null;
 if(h.kind==='bed')return {x:h.x,z:h.z-h.d/2-.04,y:.21,yaw:clamp(player.peek||0,-1.43,1.43),pitch:clamp(player.tilt||0,-.18,.65),show:false};
 if(h.kind==='branch'||h.kind==='chassis'){
  const up=h.kind==='branch',t=clamp((player.coverAge??1)/.84,0,1);
  return {x:h.x,z:h.z+h.d/2+.14,y:up?1+3.12*t:.94-.76*t,yaw:Math.PI+clamp(player.peek||0,-1.45,1.45),pitch:(up?-.37:.09)+clamp(player.tilt||0,-.6,.6),show:false}
 }
 return {x:h.x,z:h.z+h.d/2+.105,y:Math.min(1.35,h.h*.76),yaw:Math.PI+clamp(player.peek||0,-1.48,1.48),pitch:clamp(player.tilt||0,-.48,.60),show:false};
}
export function followSeeker(p,seeker,mask,dt){
 const cam=shelterView(p);
 if(!cam||!seeker||!Number.isFinite(seeker.x)||seeker.found||seeker.slot)return false;
 const x=seeker.x-cam.x,z=seeker.z-cam.z,d=Math.hypot(x,z);
 if(hidingAt(p.slot)?.reverse||d>32||z<.06||!visible({...cam,y:cam.y-1.62},seeker,mask))return false;
 const k=1-Math.exp(-dt*5.8);
 p.peek=(p.peek||0)+(clamp(Math.atan2(x,z),-1.46,1.46)-(p.peek||0))*k;
 p.tilt=(p.tilt||0)+(clamp(Math.atan2((seeker.y||0)+(seeker.crouch?.76:1.05)-cam.y,d),-.38,.48)-(p.tilt||0))*k;
 return true;
}
// Easing between room updates keeps a moving hiker walking through a packet gap.
export function otherHikers(cache,people,dt,now,mask){
 const ids=new Set();
 let output=people.map(q=>{
 if(!Number.isFinite(q.x)||q.slot||q.found)return q;
 ids.add(q.id);let a=cache.get(q.id);
 if(!a||Math.hypot(a.x-q.x,a.z-q.z)>12){
   a={x:q.x,z:q.z,y:q.y||0,packet:q,at:now};cache.set(q.id,a);
 }
 if(a.packet!==q){a.packet=q;a.at=now}
 const k=1-Math.exp(-dt*8),gap=Math.min(.20,(now-a.at)/1000);
 const vx=q.vx||0,vz=q.vz||0;
 a.x+=(q.x+gap*vx-a.x)*k;a.z+=(q.z+gap*vz-a.z)*k;a.y+=((q.y||0)-a.y)*k;
 // A packet gap must not carry a player into a wall or hollow trunk.
 if(q.ground!==false&&solid(a.x,a.z,a.y,q.crouch?1.05:1.68,mask)){
   a.x=q.x;a.z=q.z;a.y=q.y||0;
 }
 return {...q,x:a.x,z:a.z,y:a.y};
 });
 for(let id of cache.keys())if(!ids.has(id))cache.delete(id);
 return output;
}
