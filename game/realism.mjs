import {center,level} from './ashwick.mjs';
import {height,cabins} from './world.mjs';

export const clamp01=v=>Math.max(0,Math.min(1,v));
export function stride(speed,low=false){
 const run=clamp01((speed-2.35)/2.6);
 return ((.66+.25*Math.min(2.2,speed))*(1-run)+1.99*run)*(low?.92:1)
}
export function hingePose(room,fraction){
 const a=clamp01(fraction)*Math.PI/2;
 return {x:room.doorX+room.side*1.1*Math.sin(a),z:room.z+1.1-1.1*Math.cos(a),yaw:room.side*(Math.PI/2-a)}
}
export function bootSurface(x,z,venue,wet){
 if(level(x)>=0){
  if(Math.abs(z)>16)return 'wood';
  if(venue==='hospital'||venue==='railway'||venue==='mall')return 'tile';
  return Math.abs(x-center(level(x)))<1.125?'carpet':'wood'
 }
 if(height(x,z)>.05||cabins.some(c=>Math.abs(x-c.x)<c.w/2&&Math.abs(z-c.z)<c.d/2))return 'wood';
 return wet||Math.abs(x+28)<4&&Math.abs(z-27)<1.24?'mud':'soil'
}
// Visual response stays independent from physics, aiming and networking.
export function shoulderMotion(){
 let last,run=0,bounce=0,air=false,drop=0;
 return (p,dt,options,reduced=false)=>{
  const speed=Math.hypot(p.vx||0,p.vz||0);
  if(last!==p.id||p.slot||options.zoom||reduced){run=bounce=drop=0;air=false;last=p.id}
  if(p.slot||options.zoom||reduced)return {pitch:0,fov:0};
  const k=1-Math.exp(-dt*6);
  run+=(clamp01((speed-3)/3.5)-run)*k;
  if(air&&p.ground)drop=.022;
  air=p.ground===false;drop*=Math.exp(-dt*11);
  bounce+=((air?0:clamp01(speed/2)*(p.crouch?.4:1))-bounce)*k;
  return {pitch:Math.cos(performance.now()*.004)*.00085+
    bounce*Math.sin((p.gait||0)*2)*(options.third?.0018:.0042)-drop,fov:3.5*run}
 }
}

// A single translucent footprint texture per nearby actor. Project each limb
// from its actual animated bone, without adding a second skinned render pass.
const limbs=[[0,2,.32],[2,3,.21],[3,4,.14],[2,5,.19],[2,11,.19],
 [5,6,.118],[6,7,.095],[11,12,.118],[12,13,.095],
 [0,8,.17],[8,9,.17],[9,10,.112],[0,14,.17],[14,15,.17],[15,16,.112]];
export function actorShadow(T,scene,model){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=144;
 const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x10111c});
 const mesh=new T.Mesh(new T.PlaneGeometry(6,6),mat);
 mesh.rotation.x=-Math.PI/2;scene.add(mesh);
 const bones=model.root.children[0].skeleton.bones;
 const pts=bones.map(()=>[0,0]);
 let stamp=-Infinity;
 function update(p,opts,source,local){
  const floor=level(p.x),inside=floor>=0,smooth=opts.quality==='smooth';
  mesh.visible=!p.slot&&(!smooth||local)&&!p.climb&&(!inside||Math.abs(p.z)<15.3);
  if(!mesh.visible)return;
  const root=model.root,pos=root.position,base=p.ground===false?height(pos.x,pos.z):pos.y;
  if(!inside&&base>.01&&base<4.29){mesh.visible=false;return}
  mesh.position.set(pos.x,base+.024,pos.z);
  const now=performance.now();
  if(now-stamp<(smooth?70:local?30:60))return;
  stamp=now;
  let dx=.91,dz=1.23,opacity=opts.light==='day'?.38:.19;
  if(inside){
   if(!source){mesh.visible=false;return}
   dx=(pos.x-source.x)*.54;dz=(pos.z-source.z)*.54;
   const k=Math.max(1,Math.hypot(dx,dz)/1.05);dx/=k;dz/=k;
   opacity=.25/k
  }else{
   opacity*=1-.7*(opts.wetness||0);
   if(cabins.some(b=>Math.abs(pos.x-b.x)<b.w/2&&Math.abs(pos.z-b.z)<b.d/2)){dx=.16;dz=.34;opacity=.16}
  }
  mat.opacity=opacity*(1-clamp01((pos.y-base)/1.6));
  root.updateMatrixWorld(true);
  g.setTransform(24,0,0,24,72,72);
  g.clearRect(-3,-3,6,6);
  g.save();
  if(inside){
   const offset=pos.x-center(floor),room=Math.abs(offset)>2.8;
   const x=room?Math.sign(offset)*7:0,w=room?8.4:5.6;
   const start=room?8*Math.floor(pos.z/8):-16;
   g.beginPath();g.rect(x-offset-w/2,start-pos.z,w,room?8:32);g.clip()
  }
  for(let i=0;i<bones.length;i++){
   const e=bones[i].matrixWorld.elements,h=e[13]-base+(i===4?.115:0);
   pts[i][0]=e[12]-pos.x+h*dx;pts[i][1]=e[14]-pos.z+h*dz
  }
  g.strokeStyle=g.fillStyle='#fff';g.lineCap='round';
  for(const [i,j,w] of limbs){
   g.beginPath();g.moveTo(...pts[i]);g.lineTo(...pts[j]);g.lineWidth=w;g.stroke()
  }
  g.beginPath();g.arc(...pts[4],.125,0,Math.PI*2);g.fill();
  g.restore();map.needsUpdate=true
 }
 return {mesh,update,dispose(){scene.remove(mesh);mesh.geometry.dispose();mat.dispose();map.dispose()}}
}

// Project bone endpoints onto the ground plane in software, using the same
// camera as the visible character. Keep a shadow inside its room.
export function groundShade(ctx,bones,actor,face,cam,fl,mid,width,options,lights){
 if(!bones||actor.ground===false||actor.climb)return;
 const floor=level(actor.x),base=actor.y||0,room=actor.x-center(floor);
 if(floor>=0&&Math.abs(actor.z)>15.4||base>.02&&base<4.27)return;
 let dx=.91,dz=1.23,alpha=(options.light==='day'?.36:.18)*(1-.76*(options.wetness||0));
 if(lights?.length){
  const lamp=lights.reduce((a,b)=>Math.hypot(actor.x-a.x,actor.z-a.z)<Math.hypot(actor.x-b.x,actor.z-b.z)?a:b);
  dx=(actor.x-lamp.x)*.54;dz=(actor.z-lamp.z)*.54;
  const k=Math.max(1,Math.hypot(dx,dz)/1.03);dx/=k;dz/=k;alpha=.27/k
 }else if(cabins.some(b=>Math.abs(actor.x-b.x)<b.w/2&&Math.abs(actor.z-b.z)<b.d/2))return;
 const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=Math.cos(face),v=Math.sin(face);
 const pts=bones.map((b,i)=>{
  const e=b.matrixWorld.elements,h=e[13]+(i===4?.11:0);
  let x=actor.x+u*e[12]+v*e[14]+h*dx,z=actor.z-v*e[12]+u*e[14]+h*dz;
  if(floor>=0){
   const edge=Math.abs(room)<2.8?2.65:4.05,m=center(floor)+(edge===2.65?0:7*Math.sign(room));
   x=Math.max(m-edge,Math.min(m+edge,x));
   if(edge>3){const lo=8*Math.floor(actor.z/8);z=Math.max(lo+.12,Math.min(lo+7.88,z))}
  }
  x-=cam.x;z-=cam.z;
  const d=-x*s-z*c;if(d<.55)return null;
  return [width*.5+fl*(x*c-z*s)/d,mid+fl*(cam.y-base)/d,fl/d]
 });
 ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.strokeStyle=ctx.fillStyle='#0a101a';
 for(const [i,j,r] of limbs){
  const a=pts[i],b=pts[j];if(!a||!b)continue;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
  ctx.lineWidth=Math.max(.8,r*(a[2]+b[2])*.42);ctx.stroke()
 }
 const head=pts[4];
 if(head){ctx.beginPath();ctx.ellipse(head[0],head[1],head[2]*.117,head[2]*.077,0,0,Math.PI*2);ctx.fill()}
 ctx.restore()
}
