import {DT,solid,safeCamera} from './physics.mjs';

// Interpolate the last completed physics step. Never feed display positions
// back to collisions, the network queue, or interaction distance checks.
export function displayPose(p,previous,remainder,doors){
 if(!previous||p.slot||p.found||p.ack!==previous.ack+1||previous.crouch!==p.crouch)return p;
 const dx=previous.x-p.x,dz=previous.z-p.z,dy=previous.y-p.y;
 if(dx*dx+dz*dz>.26**2||Math.abs(dy)>.36||!(dx||dz||dy))return p;
 const t=1-Math.min(1,Math.max(0,remainder/DT));
 const x=p.x+t*dx,z=p.z+t*dz,y=p.y+t*dy;
 if(solid(x,z,y,p.crouch?1.04:1.73,doors))return p;
 return {...p,x,z,y};
}

// A few webviews update the display clock much less often than timers.
// While the round is visible, keep movement and rendering on the same clock.
// A normal display tick immediately retires the fallback.
export function renderClock(draw){
 let sync=-Infinity,last=-Infinity;
 return (now,display,active)=>{
  if(display)sync=now;
  if(!active||now-last<5||(!display&&(now-sync<145||now-last<32)))return false;
  last=now;draw(now);return true
 }
}
export function cameraRig(){
 let last=null;
 return (p,doors,dt,props)=>{
  if(!p){last=null;return null}
  if(last&&(last.id!==p.id||Math.hypot(last.x-p.x,last.z-p.z)>=1.4))last=null;
  const goal=p.shoulder??.2;
  let side=goal;
  if(last&&Math.abs(goal-last.side)>.002)side=last.side+(goal-last.side)*(1-Math.exp(-dt*9));
  const trace=shoulder=>safeCamera({...p,shoulder},doors,props);
  let cam=trace(side);
  // Find the widest clear shoulder angle before pulling in toward the head.
  if(cam.range<.98&&Math.abs(side)>.015){
   const center=trace(0);
   if(center.range>cam.range+.055){
    let lo=0,hi=side;
    cam=center;
    for(let i=0;i<5;i++){
     const mid=(lo+hi)*.5,test=trace(mid);
     if(test.range>=center.range-.004){lo=mid;cam=test}else hi=mid
    }
    side=lo
   }
  }
  // Ease out only on the newly tested ray. A corner can never be cut.
  let range=cam.range;
  if(last){
   if(range>last.range)range=last.range+(range-last.range)*(1-Math.exp(-dt*8.5));
   if(cam.range-range<.002)range=cam.range;
  }
  const t=cam.range?range/cam.range:0;
  const depth=range*(p.crouch?2.56:3.15)*Math.cos(p.pitch||0);
  const show=depth>(last?.show ? .88 : 1.08);
  last={id:p.id,x:p.x,z:p.z,range,show,side};
  return {x:p.x+(cam.x-p.x)*t,z:p.z+(cam.z-p.z)*t,y:cam.eye+(cam.y-cam.eye)*t,show};
 };
}

export const qualityName=(v,touch)=>['smooth','auto','detail','lite'].includes(v)?v:touch?'smooth':'auto';
// Budget total pixels as well as device pixel ratio. Fast and slow samples
// use different thresholds so one dropped frame cannot resize the screen.
export function resolution(software=false){
 let key='',ratio=1,frames=0,elapsed=0,fast=0;
 return (w,h,dt,mode='auto',dpr=1)=>{
  const smooth=mode==='smooth',detail=mode==='detail';
  const pixels=software?(smooth?262000:detail?1120000:700000):(smooth?680000:detail?3100000:1650000);
  const cap=Math.min(software?1:dpr,smooth?.94:detail?1.7:1.28,Math.sqrt(pixels/Math.max(1,w*h)));
  const k=w+'x'+h+mode+dpr;
  if(key!==k){key=k;ratio=cap;frames=elapsed=fast=0}
  if(dt>0&&dt<.25){frames++;elapsed+=dt}
  if(elapsed>=1.7||frames>=6&&elapsed/frames>.075){
   const fps=frames/elapsed;fast=fps>54?fast+1:0;
   if(fps<(smooth?44:32))ratio=Math.max(cap*(detail?(software?.71:.82):.62),ratio*(fps<15?.71:.84));
   if(fast>=2){ratio=Math.min(cap,ratio*1.08);fast=0}
   frames=elapsed=0;
  }
  return ratio;
 };
}
