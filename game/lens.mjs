// Match the vertical field of view used by the perspective cameras.
export const viewFov=opt=>opt.zoom?23:68+Math.round((opt.sway?.fov||0)*50)/50;
export const focal=(h,fov)=>.5*h/Math.tan(fov*Math.PI/360);

// Convert world coordinates to pixels, including the pitch rotation in YXZ order.
export function projector(cam,w,h){
 const co=Math.cos(cam.yaw),si=Math.sin(cam.yaw),c=Math.cos(cam.pitch),s=Math.sin(cam.pitch);
 const f=focal(h,cam.fov??68);
 return (x,y,z)=>{
  x-=cam.x;y-=cam.y;z-=cam.z;
  const d=-si*x-co*z,depth=d*c+y*s;
  return depth>.055?[w/2+f*(co*x-si*z)/depth,h/2-f*(y*c-d*s)/depth]:null
 }
}

// The software rasterizers draw horizontal floor spans and vertical wall strips.
// Each row in a pitched pinhole camera samples a different width of that plane.
// Fit the entire target frustum inside one bounded buffer, including at zoom.
// Keep the camera orbit and its vertical aim together in the software view.
export function orbitPitch(pitch=0){
 return Math.max(-.60,Math.min(.77,pitch))
}
export function tiltInput(current,delta,software,chase,zoom){
 const limit=software?(zoom?1.12:.70):null;
 const bound=software&&chase&&!zoom?orbitPitch:
  angle=>Math.max(-(limit??1.18),Math.min(limit??1.2,angle));
 return bound(bound(current)+delta)
}
export function scanLens(w,h,pitch,fov){
 const f=focal(h,fov),half=h/(2*f);
 // Rays parallel to the projection plane have no finite intersection.
 const limit=Math.min(1.22,Math.PI/2-Math.atan(half)-.24);
 pitch=Math.max(-limit,Math.min(limit,pitch));
 const c=Math.cos(pitch),s=Math.sin(pitch);
 const top=c-half*s,bottom=c+half*s;
 const fl=f*Math.min(top,bottom,top*bottom);
 const mid=h*.5+fl*.5*((s+half*c)/top+(s-half*c)/bottom);
 function row(y){
  const q=(h*.5-y)/f,den=c-q*s;
  return {width:w*fl/(f*den),y:mid-fl*(s+q*c)/den}
 }
 return {w,h,pitch,fov,fl,mid,row}
}

export function presentScene(ctx,src,lens){
 const {w,h,pitch,row}=lens;
 if(ctx.canvas.width!==w||ctx.canvas.height!==h){ctx.canvas.width=w;ctx.canvas.height=h}
 if(Math.abs(pitch)<.0001){ctx.drawImage(src,0,0);return}
 // Use integral destination boundaries so adjacent rows never leave cracks.
 const step=Math.abs(pitch)<.11?7:Math.abs(pitch)<.14?4:Math.abs(pitch)<.37?2:1;
 let a=row(0);
 for(let y=0;y<h;y+=step){
  const end=Math.min(h,y+step),b=row(end),span=(a.width+b.width)*.5;
  ctx.drawImage(src,(w-span)*.5,Math.max(0,a.y),span,Math.min(h,b.y)-Math.max(0,a.y),0,y,w,end-y);
  a=b
 }
}

// Build only the visible runs of a dynamic object's screen rectangle.
// A doorway can occlude one arm while the rest of the body remains visible.
export function trimToRoom(ctx,depth,w,h,d,left,top,right,bottom){
 const l=Math.max(0,Math.floor(left)),r=Math.min(w,Math.ceil(right));
 const t=Math.max(0,Math.floor(top)),b=Math.min(h,Math.ceil(bottom));
 if(l>=r||t>=b)return false;
 let count=0;
 ctx.beginPath();
 for(let y=t;y<b;y++){
  const i=y*w;
  for(let x=l;x<r;){
   while(x<r&&!(depth[i+x]>=d))x++;
   const first=x;
   while(x<r&&depth[i+x]>=d)x++;
   if(x>first){ctx.rect(first,y,x-first,1);count+=x-first}
  }
 }
 if(!count)return false;
 ctx.save();
 if(count<(b-t)*(r-l))ctx.clip();
 return true
}
