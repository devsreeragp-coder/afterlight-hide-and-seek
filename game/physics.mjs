import {mapProps,canWalkField,routeSpeed} from './field-layout.mjs';
import {indoor,rooms,stairAt,hides} from './ashwick.mjs';
import {outside,nearby,visible,doorShapes,allOpen,height,LIMIT,cabins,shelters,underBeds,perches} from './world.mjs';
export const DT=1/30,R=.29,STEP=.185;
const local=nearby;
export function overlap(s,x,z,r){return s.r?(x-s.x)**2+(z-s.z)**2<(r+s.r)**2:Math.max(Math.abs(x-s.x)-s.w/2,0)**2+Math.max(Math.abs(z-s.z)-s.d/2,0)**2<r*r}
const climb=s=>['crate','pile','barrel','rock'].includes(s.type);
function ceiling(x,z){if(indoor(x))return Math.abs(z)>15?4.4:3.65;for(let c of cabins){if(Math.abs(x-c.x)<=c.w/2+.11&&Math.abs(z-c.z)<=c.d/2+.12){const f=c.z+c.d/2;if(Math.abs(z-f)<.24&&Math.abs(x-c.x)<1.02)return 2.23;return c.h+.95*(1-Math.abs(z-c.z)/(c.d/2))}}return 35}
export function solid(x,z,y,h,mask=allOpen,r=R,allowStep=true){if(!Number.isFinite(x+z+y+h)||outside(x,z,r)||height(x,z)>y+(allowStep?STEP:.015))return true;
for(let ls of [local(x,z),doorShapes(mask,x)])for(let s of ls){let top=s.base+s.h;if(s.base>=y+h-.012||top<=y+.012||climb(s)&&allowStep&&top<=y+STEP)continue;if(overlap(s,x,z,r))return true}return false}
function support(x,z,y){let g=height(x,z);for(let s of local(x,z))if(climb(s)&&s.base+s.h<=y+STEP&&overlap(s,x,z,R*.65))g=Math.max(g,s.base+s.h);return g}
export const resetMotion=(x,z)=>({y:height(x,z),vy:0,vx:0,vz:0,ground:true,ack:0,sim:0,face:0});
export function motion(p,cmd,mask=allOpen,round=0){if(!Number.isFinite(p.y))Object.assign(p,resetMotion(p.x,p.z));let [,ix,iz,flags]=cmd;ix=Math.max(-100,Math.min(100,ix||0))/100;iz=Math.max(-100,Math.min(100,iz||0))/100;let norm=Math.max(1,Math.hypot(ix,iz));ix/=norm;iz/=norm;
const low=!!(flags&1)||p.crouch&&ceiling(p.x,p.z)-p.y<1.70;p.crouch=!!low;
const speed=(low?1.28:flags&2?6.55:2.15)*(round?routeSpeed(p):1),acc=(p.ground?36:17)*DT,tx=ix*speed,tz=iz*speed,dx=tx-(p.vx||0),dz=tz-(p.vz||0),sc=Math.min(1,acc/(Math.hypot(dx,dz)||1));p.vx=(p.vx||0)+dx*sc;p.vz=(p.vz||0)+dz*sc;
if((flags&4)&&p.ground&&!low&&ceiling(p.x,p.z)-p.y>1.83){const vault=local(p.x,p.z).some(s=>climb(s)&&s.h<=1.55&&overlap(s,p.x+ix*.8,p.z+iz*.8,R))&&Math.hypot(ix,iz)>.1;
 p.vault=vault;p.vy=vault?7.27:5.72;p.ground=false}
let n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vz)*DT/.13)),sx=p.vx*DT/n,sz=p.vz*DT/n,h=low?1.04:1.73;
function tryPos(x,z){if(round&&!canWalkField(x,z,p,round,{slide:true}))return false;if(solid(x,z,p.y,h,mask,R,!!p.ground))return false;if(ceiling(x,z)<p.y+h-.025)return false;p.x=x;p.z=z;if(p.ground){const s=support(x,z,p.y);if(s>p.y-STEP&&s<=p.y+STEP)p.y=s;else if(s<p.y-STEP)p.ground=false}return true}
for(let j=0;j<n;j++){if(tryPos(p.x+sx,p.z+sz))continue;const fx=()=>{if(!tryPos(p.x+sx,p.z))p.vx=0},fz=()=>{if(!tryPos(p.x,p.z+sz))p.vz=0};if(Math.abs(sx)>=Math.abs(sz)){fx();fz()}else{fz();fx()}}
const floor=support(p.x,p.z,p.y);if(!p.ground||floor<p.y-STEP){p.ground=false;p.vy=(p.vy||0)-15.1*DT;p.y+=p.vy*DT;if(p.y+h>ceiling(p.x,p.z)&&p.vy>0){p.y=ceiling(p.x,p.z)-h;p.vy=0}if(p.y<=floor+.015&&p.vy<=0){p.y=floor;p.vy=0;p.ground=true}}else p.y=floor;
if(p.ground)p.vault=false;
if(Math.hypot(p.vx,p.vz)>.19)p.face=Math.atan2(-p.vx,-p.vz);p.ack=cmd[0];return p}
export function movementState(p){return {vault:!!p.vault,y:p.y||0,vy:p.vy||0,vx:p.vx||0,vz:p.vz||0,ground:p.ground!==false,ack:p.ack||0,sim:p.sim||0,face:p.face||0}}
export function style(raw){let v=raw||{};if(typeof v==='string'){try{v=JSON.parse(v)}catch{v={}}}const c=(a,n)=>Number.isInteger(a)?Math.max(0,Math.min(n,a)):0;return{skin:c(v.skin,4),hair:c(v.hair,3),jacket:c(v.jacket,6),model:c(v.model,2),boots:c(v.boots,3)}}
export function actions(p,mask=allOpen,round=0){let out=[];if(p.slot)return [{kind:'exit',id:p.slot,label:'Leave hiding place',d:0}];
const stair=stairAt(p);
if(stair)return [stair];
const movable=round&&!indoor(p.x)?mapProps('forest',round).filter(o=>o.movable):[];
if(indoor(p.x)&&p.ground!==false)for(const b of underBeds){
 const dz=b.z-b.d*.5-p.z,dx=b.x-p.x;
 if(dz>-.02&&dz<1.56&&Math.abs(dx)<1.55&&visible(p,{x:b.x,z:b.z-b.d*.5-.1,y:0,crouch:true},mask))out.push({kind:'shelter',id:b.id,label:b.name,d:Math.hypot(dx,dz)})
}
for(let t of indoor(p.x)?hides:[...shelters,...movable,...perches]){
 if(Math.abs(t.x-p.x)>5||Math.abs(t.z-p.z)>5||p.ground===false)continue;
 if(t.round){
 const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz),r=t.w/2;
 if(d>=r&&d-r<=1.95&&Math.abs(p.y||0)<.65&&visible(p,{x:t.x+dx*(r+.05)/d,z:t.z+dz*(r+.05)/d,y:0,crouch:true},mask))out.push({kind:'shelter',id:t.id,label:t.name,d:d-r});
 continue
 }
 let dz=p.z-(t.z+t.d/2),dx=p.x-t.x,d=Math.hypot(dx,dz);if(Math.abs(dx)<Math.min(2.25,t.w/2+.85)&&dz>-.18&&dz<2.3&&d<2.7&&Math.abs((p.y||0)-height(t.x,t.z))<1.2&&visible(p,{x:t.x,z:t.z+t.d/2+.04,y:0,crouch:true},mask))out.push({kind:'shelter',id:t.id,label:t.name,d})}
if(indoor(p.x)){
 for(let r of rooms){
  const d=Math.hypot(p.x-r.doorX,p.z-r.z);
  if(d<2.1&&Math.abs(p.z-r.z)<1.46)out.push({kind:'door',id:String(r.i),label:(mask&(1<<r.i)?'Close':'Open')+' room '+r.num,d});
 }
}else for(let i=0;i<cabins.length;i++){let c=cabins[i],dist=Math.hypot(c.x-p.x,c.z+c.d/2-p.z);if(dist<2.55&&(p.y||0)<1.5)out.push({kind:'door',id:String(i),label:(mask&(1<<i)?'Close':'Open')+' cabin door',d:dist})}if(p.crouch)for(const a of out)if(a.id.startsWith('alt-'))a.d-=.18;
return out.sort((a,b)=>a.d-b.d)}
export function exitSpot(t,mask=allOpen){if(t.reverse)return {x:t.x,z:t.z-t.d/2-.66};for(let dz of [.60,.90,1.22,1.55])for(let dx of [0,.39,-.39,.75,-.75]){let x=t.x+dx,z=t.z+t.d/2+dz;if(!solid(x,z,height(x,z),1.7,mask))return{x,z}}return {x:t.x,z:t.z+t.d/2+.82}}
export function nearestFor(p,id,mask,round=0){return actions(p,mask,round).find(a=>a.id===String(id))}
export function safeCamera(p,mask=allOpen,props=[]){let pitch=p.pitch||0,eye=(p.y??height(p.x,p.z))+(p.crouch?.88:1.43);let ox=p.x,oz=p.z,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),cp=Math.cos(pitch),dist=p.crouch?2.56:3.15;const shoulder=Number.isFinite(p.shoulder)?Math.max(-.65,Math.min(.65,p.shoulder)):.2;
let dx=sy*cp*dist+shoulder*cy,dz=cy*cp*dist-shoulder*sy,dy=.34-Math.sin(pitch)*dist;
function blocked(f){
 const x=ox+dx*f,z=oz+dz*f,y=eye+dy*f;
 for(const obj of props){
  if(!obj.movable)continue;
  const bottom=obj.y||0;
  if(y+.09>bottom&&y-.09<bottom+obj.h&&overlap(obj,x,z,.14))return true
 }
 return y<height(x,z)+.095||y>ceiling(x,z)-.09||solid(x,z,y-.085,.17,mask,.13,false)
}
let k=0;
for(let n=1;n<=24;n++){
 let f=n/24;
 if(blocked(f)){
  for(let j=0;j<4;j++){const mid=(k+f)/2;if(blocked(mid))f=mid;else k=mid}
  break
 }
 k=f
}
return{x:ox+dx*k,y:eye+dy*k,z:oz+dz*k,range:k,eye,show:k>.33}}
