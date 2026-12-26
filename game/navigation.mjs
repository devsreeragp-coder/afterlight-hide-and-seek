import {level,center,stairs,rooms,walls,furniture,hides} from './ashwick.mjs';
import {LIMIT,cabins,solids,shelters,doorShapes,height} from './world.mjs';
import {canWalkField,mapProps} from './field-layout.mjs';
import {solid} from './physics.mjs';
import {landmarks} from './venues.mjs';

const tau=2*Math.PI,green='#75ffc8',gold='#ffd05c',cyan='#6bdcff';
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ports=(venue,f)=>landmarks(venue).filter(a=>a.travel&&level(a.x)===f);
export function nextStop(p,goal){
 if(!goal)return null;
 const f=level(p.x),to=level(goal.x);
 return f===to?goal:stairs.find(s=>s.f===f&&s.to===f+Math.sign(to-f))
}
export function mapPoint(p){
 const f=level(p.x);
 return f<0?[150+p.x*138/LIMIT,150+p.z*138/LIMIT]:[170+(p.x-center(f))*13.4,182+p.z*9.12]
}
// The plan has SVG letterboxing, so callers convert screen positions to SVG units first.
export function dropPin(u,v,f,doors,round){
 if(!Number.isFinite(u+v))return null;
 const x=f<0?(u-150)*LIMIT/138:center(f)+(u-170)/13.4;
 const z=f<0?(v-150)*LIMIT/138:(v-182)/9.12;
 if(f<0?Math.max(Math.abs(x),Math.abs(z))>LIMIT:Math.abs(x-center(f))>11.6||Math.abs(z)>19.6||(Math.abs(z)>16&&Math.abs(x-center(f))>3))return null;
 // Snap taps on a wall or cabinet to nearby standing space.
 for(let i=0;i<=9;i++)for(let j=0;j<(i?20:1);j++){
  const a=x+i*.25*Math.cos(j*tau/20),b=z+i*.25*Math.sin(j*tau/20);
  if(level(a)===f&&!solid(a,b,height(a,b),1.73,doors)&&canWalkField(a,b,{},round))return {x:a,z:b}
 }
 return null
}
export function chartMarks(p,f,venue,pin,exit){
 const at=(a,shape)=>'<g transform="translate('+mapPoint(a).join(' ')+')">'+shape+'</g>';
 let marks=ports(venue,f).map(a=>at(a,'<rect x="-4" y="-4" width="8" height="8" rx="2" fill="'+green+'" stroke="#122826"/>')).join('');
 for(const [target,col] of [[pin,cyan],[exit,gold]])if(target&&level(target.x)===f){
  marks+=at(target,'<path d="M0 -8L7 0 0 8 -7 0Z" fill="'+col+'" stroke="#142123" stroke-width="1.6"/><circle r="2.5" fill="#142123"/>')
 }
 if(level(p.x)===f)marks+=at(p,'<g transform="rotate('+(-(p.yaw||0)*180/Math.PI)+')"><circle r="10" fill="#162624" opacity=".87"/><path d="M0 -9L6 6 0 3 -6 6Z" fill="#fff5db" stroke="#182626"/></g>');
 return marks
}
export function track(path,p){
 const last=path.at(-1),indoor=level(p.x)>=0;
 if(last&&(p.id!==last.id||level(p.x)!==level(last.x)||range(p,last)>6))path.length=0;
 if(path.length&&range(p,last)<(indoor?.58:1.15))return;
 path.push({x:p.x,z:p.z,id:p.id});
 if(path.length>18)path.shift()
}

function dot(ctx,x,y,r,col){
 ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
}
function poly(ctx,col,...points){
 ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
 ctx.closePath();ctx.fillStyle=col;ctx.fill()
}
function box(ctx,o,col,min=.32){
 ctx.fillStyle=col;
 const w=Math.max(min,o.w),d=Math.max(min,o.d);
 ctx.fillRect(o.x-w/2,o.z-d/2,w,d)
}
// Cache just one floor. Rotation and player motion only require a small crop.
function terrain(f,venue,round){
 const inside=f>=0,k=inside?14:6,mid=inside?center(f):0,half=inside?21:LIMIT+1;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=2*half*k;
 const c=canvas.getContext('2d');
 c.scale(k,k);c.translate(half-mid,half);
 if(inside){
  c.fillStyle='#466268';c.fillRect(mid-2.8,-19.5,5.6,39);
  for(const r of rooms)if(r.f===f)box(c,{...r,w:8.4,d:8},'#30454b');
  for(const o of [...walls,...furniture,...hides])if(level(o.x)===f&&!o.base)box(c,o,o.type==='wall'?'#b7c7be':o.type==='shelter'?'#ae835d':'#1b3137',.30);
  for(const a of stairs)if(a.f===f){
   c.fillStyle=green;
   for(let i=0;i<4;i++)c.fillRect(mid-1.75,a.z-.88+i*.53,3.5,.24)
  }
 }else{
  c.fillStyle=venue==='kerala'?'#21433e':'#2a4035';c.fillRect(-LIMIT,-LIMIT,LIMIT*2,LIMIT*2);
  c.fillStyle='#ffffff0d';
  for(let i=-80;i<=80;i+=10){c.fillRect(i,-LIMIT,.16,LIMIT*2);c.fillRect(-LIMIT,i,LIMIT*2,.16)}
  c.strokeStyle='#acbc98';c.lineWidth=.65;c.strokeRect(-LIMIT,-LIMIT,LIMIT*2,LIMIT*2);
  for(const b of cabins)box(c,b,'#77654f');
  box(c,{x:18,z:-19,w:6.4,d:6.4},'#99866c');
  box(c,{x:18,z:-11,w:2.8,d:9.4},'#82715a');
  for(const a of solids){
   if(a.type==='tree'){
    dot(c,a.x,a.z,1.25,'#162e26');dot(c,a.x,a.z,Math.max(a.r,.61),'#688865')
   }else if(a.r)dot(c,a.x,a.z,a.r,'#81918a');
   else box(c,a,a.type==='wall'?'#edd2a4':a.type==='shelter'?'#d79f6b':'#90917d',.5)
  }
  for(const a of mapProps('forest',round))if(a.movable)box(c,a,'#d79f6b');
  for(const a of shelters)if(a.kind==='pine')poly(c,'#ffc277',[a.x,a.z-1.55],[a.x+1.35,a.z+1],[a.x-1.35,a.z+1]);
 }
 for(const a of ports(venue,f))box(c,{...a,w:inside?1.2:2.3,d:inside?1.2:2.3},green);
 return {canvas,k,mid,half}
}
function diamond(c,p,target,scale,col){
 if(!target)return;
 let x=(target.x-p.x)*scale,y=(target.z-p.z)*scale;
 // Keep distant bearings clear of the north badge and nearby pins off the player.
 const r=Math.hypot(x,y);
 if(r<.01)return;
 const k=Math.min(49,Math.max(19,r))/r;
 x*=k;y*=k;
 c.save();c.translate(x,y);dot(c,0,0,8,'#0f2427');
 if(r>49||r<19){c.rotate(Math.atan2(y,x)+Math.PI/2);poly(c,col,[0,-9],[6,5],[0,2],[-6,5])}
 else {poly(c,col,[0,-7],[6,0],[0,7],[-6,0]);dot(c,0,0,2,'#0e2629')}
 c.restore()
}

export function drawRadar(c,atlas,p,doors,yaw,path,pin,exit){
 const f=level(p.x),scale=f<0?3.3:6.5;
 const {canvas,k,mid,half}=atlas;
 c.setTransform(2,0,0,2,160,160);
 c.fillStyle='#102126';c.fillRect(-80,-80,160,160);
 const size=160*k/scale;
 c.drawImage(canvas,(p.x-mid+half)*k-size/2,(p.z+half)*k-size/2,size,size,-80,-80,160,160);
 c.save();c.scale(scale,scale);c.translate(-p.x,-p.z);
 for(const d of doorShapes(doors,p.x))if(level(d.x)===f)box(c,d,doors&(1<<d.id)?'#84bba4':'#ff8459',.42);
 c.restore();
 for(let i=0;i<path.length;i++){
  const a=path[i];c.globalAlpha=.18+.78*i/path.length;
  dot(c,(a.x-p.x)*scale,(a.z-p.z)*scale,1.55,'#e4f4e6')
 }
 c.globalAlpha=1;
 c.save();c.rotate(-yaw);
 const fan=c.createLinearGradient(0,0,0,-51);
 fan.addColorStop(0,'#83ffd3aa');fan.addColorStop(1,'#83ffd300');
 poly(c,fan,[0,0],[-32,-50],[32,-50]);
 dot(c,0,0,11,'#102a2bce');
 poly(c,'#fff9e5',[0,-11],[7.5,8],[0,4],[-7.5,8]);
 c.restore();
 diamond(c,p,nextStop(p,pin),scale,cyan);
 diamond(c,p,nextStop(p,exit),scale,gold);
 for(let i=0;i<32;i++){
  c.save();c.rotate(i*tau/32);c.fillStyle=i%8?'#e1e9cd77':'#ffe5bc';
  c.fillRect(-.8,-77,1.6,i%8?3:6);c.restore()
 }
 dot(c,0,-69,9,'#122629');c.fillStyle='#ffcf94';c.font='bold 13px sans-serif';c.textAlign='center';c.fillText('N',0,-64.5)
}
export function navigatorMap(){
 let atlas,key,previous,canvas,pin=null;
 const path=[];
 return {
  reset(){pin=null;previous=null;path.length=0},
  get pin(){return pin},
  set pin(value){pin=value;previous=null},
  draw(element,p,yaw,game,exit){
   const f=level(p.x),venue=game.field?.venue||game.map;
   const id=[f,venue,game.round].join('/');
   if(id!==key){key=id;atlas=terrain(f,venue,game.round);path.length=0;previous=null}
   const stop=nextStop(p,pin);
   if(pin&&stop===pin&&range(p,pin)<1.4){pin=null;previous=null}
   const state=[p.id,Math.round(p.x*40),Math.round(p.z*40),Math.round(yaw*120),game.doors,exit?.x,exit?.z].join('/');
   if(canvas===element&&previous===state)return;
   canvas=element;previous=state;
   track(path,p);
   drawRadar(canvas.getContext('2d'),atlas,p,game.doors,yaw,path,pin,exit);
   const tag=canvas.nextElementSibling;
   tag.textContent=(f>=0?'F'+(f+1):'')+(pin?(f>=0?' · ':'')+(stop!==pin?'Stairs ': '')+Math.ceil(range(p,stop))+' m':'');
   tag.hidden=!tag.textContent
  }
 }
}
