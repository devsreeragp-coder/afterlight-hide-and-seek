import {orbitPitch,viewFov,scanLens,presentScene} from './lens.mjs';
import {scatter,openings,shaftLight,castShade} from './glades.mjs';
import {drift2D} from './air.mjs';
import {groundShade} from './realism.mjs';
import {understory} from './landscape.mjs';
import {fieldStamp,nearFaces,detailedProps} from './v19-art.mjs';
import {drawDecoy} from './decoy-view.mjs';
import {softwareHiker} from './software-hiker.mjs';
import {trees,far,cabins,rocks,crates,piles,barrels,solids,height,rng,doorShapes,shelters,allOpen,LIMIT} from './world.mjs';
import {shelterView} from './fieldkit.mjs';
import {cameraRig,resolution} from './frame.mjs';
export function soft(host,venue='forest'){const tropical=venue==='kerala';let c=document.createElement('canvas');const screen=document.createElement('canvas'),display=screen.getContext('2d',{alpha:false});
host.replaceChildren(screen);const g=c.getContext('2d',{alpha:false,willReadFrequently:true}),r=rng(323),images=[0,1,2].map(k=>load((tropical?'grove23-':'evergreen')+k)),faces=[],dots=Array.from({length:2100},()=>[(r()-.5)*78,(r()-.5)*78,r()*.14+.025,r()]);
const wood=['#6c604b','#504e42','#7b6d55'],trim=['#4e5148','#41473e','#616158'],glass=['#d29d62','#bd8b5a','#e1aa6a'];
// Hold decoded pixels locally. Re-sampling a compressed panorama or a bark
// texture for each thin polygon is very expensive on software canvases.
function load(k){
 const im=new Image(),surface=document.createElement('canvas');surface.width=0;
 im.onload=()=>{
  version++;
  surface.width=im.naturalWidth;surface.height=im.naturalHeight;
  surface.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0);
  if(/^(grove23|evergreen|fern)/.test(k)){
   let source=surface;
   while(source.height>64){
    const next=document.createElement('canvas');
    next.width=Math.ceil(source.width/2);next.height=Math.ceil(source.height/2);
    next.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0,next.width,next.height);
    source.smaller=next;source=next
   }
  }
 };
 im.src='/surfaces/'+k+'.webp';return surface
}
const skies={day:load('sky-day'),night:load('sky-night')},ferns=[load('fern0'),load('fern1')],plants=understory();
const plaster=tropical?load('lime23'):null,tiles=tropical?load('tile23'):null;
const bark=load('bark17'),lumber=load('wood17'),stone=load('stone17');
let canopy;
const rays=scatter(),rayContext=rays.getContext('2d');
rayContext.globalCompositeOperation='source-in';rayContext.fillStyle='#ffe4b8';rayContext.fillRect(0,0,256,384);
const shadeMap=new Image();
shadeMap.onload=()=>{
 let tex=document.createElement('canvas');tex.width=tex.height=1024;
 const ctx=tex.getContext('2d');ctx.drawImage(shadeMap,0,0,1024,1024);
 castShade(ctx);version++;canopy=ctx.getImageData(0,0,1024,1024).data
};shadeMap.src='/surfaces/canopy.webp';
function face(pts,col,surface=null,cull=null){faces.push({pts,col,surface,cull})}
function box(x,z,w,d,b,h,cl){let v=[];for(let y of [b,b+h])for(let [a,s] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push([x+a*w/2,y,z+s*d/2]);[[[0,1,5,4],cl[0]],[[1,2,6,5],cl[1]],[[2,3,7,6],cl[0]],[[3,0,4,7],cl[1]],[[4,5,6,7],cl[2]]].forEach(([ids,color],k)=>face(ids.map(i=>v[i]),color,null,[
 [0,-1,-z+d/2],[1,0,x+w/2],[0,1,z+d/2],[-1,0,-x+w/2],[0,0,b+h]
][k]))}
for(let v of solids){if(v.type==='wall'){
 if(tropical){
  const start=faces.length;box(v.x,v.z,v.w,v.d,0,v.h,['#cec8b3','#b3aa91','#746953']);
  for(let i=start;i<faces.length;i++)faces[i].surface=plaster;
  box(v.x,v.z,v.w+.04,v.d+.04,0,.24,trim);continue
 }
 const rows=Math.ceil(v.h/.28),step=v.h/rows;
 for(let j=0;j<rows;j++)box(v.x,v.z,v.w,v.d,j*step,step+.006,j%3?wood:[wood[1],trim[0],wood[2]]);
 box(v.x,v.z,v.w+.04,v.d+.04,0,.16,trim)}else if(['upper','post'].includes(v.type))box(v.x,v.z,v.w,v.d,v.base,v.h,v.type==='upper'?glass:wood)}
for(let {x,z,w,d,h} of cabins){let L=x-w/2,R=x+w/2,F=z+d/2;
 box(x,F,w+.72,.31,h-.12,.19,trim);box(x,F,2.12,.24,2.18,h-2.18,wood);
 const label=document.createElement('canvas');label.width=450;label.height=90;
 const ctx=label.getContext('2d');ctx.fillStyle=tropical?'#392019':'#142f27';ctx.fillRect(0,0,450,90);
 ctx.strokeStyle='#d7bc89';ctx.lineWidth=3;ctx.strokeRect(6,6,438,78);ctx.fillStyle='#ffe6ae';ctx.font='bold 43px Georgia,serif';ctx.textAlign='center';
 ctx.fillText(tropical?'MONSOON VILLAGE':'BLACKPINE',225,61,400);
 const low=Math.min(h-.40,2.48),Z=F+.2;
 face([[x-1.03,low,Z],[x+1.03,low,Z],[x+1.03,low+.39,Z],[x-1.03,low+.39,Z]],'#352819',label);
 for(let s of [-1,1]){
  box(x+s*w*.48,F+.13,.13,.13,0,h,trim);
  for(const y of [h-.35,h-.25,h-.15])box(x+s*w*.48,F+.13,.18,.18,y,.062,wood)
 }
 for(let s of [-1,1]){
 for(let k of [-1,1])box(x+s*w/2,z+k*d/2,.31,.33,0,h+.05,trim);
 box(x+s*1.02,F+.067,.152,.32,0,2.25,trim);
 let xx=x+s*(w/4+.5);box(xx,F+.25,1.95,.32,.98,.09,trim);box(xx,F+.15,1.65,.085,1.05,1,glass);for(let q of [-1,0,1])box(xx+q*.81,F+.2,.07,.05,1.03,1.04,trim);box(xx,F+.20,1.68,.06,1.51,.075,trim);face([[L-.48,h,z+s*(d/2+.45)],[R+.48,h,z+s*(d/2+.45)],[R+.48,h+1.35,z],[L-.48,h+1.35,z]],s>0?'#5a6564':'#4b5b59',tiles);let bx=x+s*w/2;face([[bx,h,z-d/2],[bx,h,z+d/2],[bx,h+1.35,z]],'#615a48')}}
for(let i=0;i<24;i++)box(18,-6.4-(i+.5)*9.4/24,2.84,.42,4.3*(i+1)/24-.14,.14,wood);box(18,-19,6.42,6.42,4.08,.22,wood);box(18,-19,6.42,6.42,6.82,.2,trim);for(let k of [-1,1])for(let j=-2;j<=2;j++)box(18+k*2.7,-19+j,.12,.12,5.31,1.48,trim);for(let s of [-1,1])face([[14.6,7,-19+s*3.4],[21.4,7,-19+s*3.4],[18,8.2,-19]],'#556161');
for(let [x,z,w,d,h] of [...crates,...piles]){
 box(x,z,w,d,0,h,wood);
 for(const s of [-1,1]){
  const Z=z+s*(d/2+.018);
  for(const X of [x-w*.44,x+w*.44])box(X,Z,.105,.055,0,h,trim);
  for(const y of [.035,h-.14])box(x,Z,w,.065,y,.11,trim);
  face([[x-w*.4,.14,Z+s*.045],[x-w*.4,.27,Z+s*.045],[x+w*.4,h-.14,Z+s*.045],[x+w*.4,h-.27,Z+s*.045]],trim[1],lumber)
 }
}for(let [x,z] of barrels)box(x,z,.89,.89,0,1.1,trim);
for(let [x,z,rr,h] of rocks){let vv=Array.from({length:8},(_,i)=>[x+rr*Math.sin(i*Math.PI/4),h*(.42+r()*.19),z+rr*Math.cos(i*Math.PI/4)]);for(let j=0;j<8;j++){let a=vv[j],b=vv[(j+1)%8];face([[a[0],0,a[2]],[b[0],0,b[2]],b,a],j%2?'#6b766c':'#758075');face([a,b,[x-.23,h,z]],j%3?'#839182':'#76867a')}}
for(let s of shelters){
 const {x,z,w,d,h,kind}=s;
 if(kind==='pine'){
  const trunk=(y,a,r)=>[x+r*Math.sin(a),y,z+r*Math.cos(a)];
  for(let j=0;j<16;j++){
   let a=(j-.5)*Math.PI/8,b=a+Math.PI/8;
   const col=['#4b3927','#5a4732','#6e5c45','#504134','#72664e'][j%5];
   for(let [y,r,H,R] of [[0,.85,.56,.74],[.56,.74,2.8,.666],[2.8,.666,4.1,.49],[4.1,.49,5.24,.31],[5.24,.31,6.8,.126]]){
    face([trunk(y,a,r),trunk(y,b,r),trunk(H,b,R),trunk(H,a,R)],col,bark)
   }
   for(let y of [1.67,1.84])face([trunk(y,a,.735),trunk(y,b,.735),trunk(y+.075,b,.735),trunk(y+.075,a,.735)],j%2?'#e89b40':'#e4a250');
   if(j%2&&Math.cos(a)<.8)face([trunk(0,a,1.28),trunk(0,b,1.2),trunk(1,b,.736),trunk(1.28,a,.739)],'#4b4131',bark);
  }
  for(let [w,H,Z,col] of [[.45,1.49,.84,'#46301d'],[.39,1.39,.86,'#251a12'],[.315,1.28,.875,'#110f0a']]){
   const pts=[[x-w,.01,z+Z],[x+w,.01,z+Z]];
   for(let j=0;j<=9;j++){let a=j*Math.PI/9;pts.push([x+w*Math.cos(a),H-.47+.47*Math.sin(a),z+Z])}
   face(pts,col)
  }
  continue;
 }
 if(kind==='cask'){
  box(x,z,w*.9,d*.9,0,h,wood);
  for(let y of [.15,1.31])box(x,z,w*.94,d*.94,y,.105,['#38403f','#444c4a','#6a716d']);continue;
 }
 if(kind==='logs'){
  for(let j=0;j<4;j++)box(x,z,w-.07*j,d-j*.42,j*.43,.42,wood);
  for(let i of [-1,1])face([[x-.96,.27,z+i*.92],[x+.96,.27,z+i*.92],[x+.96,h,z],[x-.96,h,z]],'#50644c');continue;
 }
 if(kind==='brush'){
  for(let i=0;i<22;i++){
   let a=i*2.4,dx=Math.cos(a),dz=Math.sin(a);
   face([[x,0,z],[x+.7*dx-.31*dz,1.36,z+.7*dz+.31*dx],[x+w*.45*dx,h*(.58+.19*(i%3)),z+d*.45*dz],[x+.7*dx+.31*dz,1.36,z+.7*dz-.31*dx]],['#556f36','#455c35','#34472c'][i%3]);
  }continue;
 }
 let cl=s.kind==='car'?['#66746b','#45584e','#84938a']:s.kind==='locker'?['#566a5b','#404f42','#718471']:wood;if(s.kind==='car'){box(s.x,s.z,s.w,s.d,.29,.60,cl);box(s.x,s.z-.2,s.w*.86,s.d*.64,.89,.70,['#526b70','#3b535a','#778679']);for(let i of [-1,1])for(let j of [-1,1])box(s.x+i*s.w*.44,s.z+j*s.d*.30,.24,.64,.03,.64,['#313431','#353731','#474840'])}else if(s.kind==='tent'){for(let sign of [-1,1])face([[s.x+sign*s.w/2,.04,s.z-s.d/2],[s.x+sign*s.w/2,.04,s.z+s.d/2],[s.x,s.h,s.z+s.d/2],[s.x,s.h,s.z-s.d/2]],sign>0?'#727652':'#888662');face([[s.x-s.w/2,0,s.z+s.d/2],[s.x+s.w/2,0,s.z+s.d/2],[s.x,s.h,s.z+s.d/2]],'#686b51')}else if(s.kind==='desk'){box(s.x,s.z,s.w,s.d,s.h-.11,.11,wood);for(let i of [-1,1])box(s.x+i*s.w*.39,s.z,s.w*.20,s.d,0,s.h-.1,wood)}else box(s.x,s.z,s.w,s.d,0,s.h,cl)}
const contact=document.createElement('canvas');contact.width=contact.height=64;
const shadowCtx=contact.getContext('2d'),shadowTone=shadowCtx.createRadialGradient(32,32,1,32,32,32);
shadowTone.addColorStop(0,'#061014c9');shadowTone.addColorStop(.42,'#0b100f67');shadowTone.addColorStop(1,'#10170e00');
shadowCtx.fillStyle=shadowTone;shadowCtx.fillRect(0,0,64,64);
const contacts=[...trees.map(t=>({x:t.x,z:t.z,r:t.r*3.8})),...shelters.map(t=>({x:t.x,z:t.z,r:Math.max(t.w,t.d)*.92})),{x:2,z:7,r:.76},{x:-2,z:7,r:.95}];
const fixed=faces.length,models=new Map(),budget=resolution(true),rig=cameraRig();
const bins=new Map();
for(const a of faces){
 const i=Math.floor(a.pts[0][0]/12),j=Math.floor(a.pts[0][2]/12),id=i*100+j;
 const pt=a.pts[0];
 a.radius=0;
 for(const [x,y,z] of a.pts)a.radius=Math.max(a.radius,Math.hypot(x-pt[0],y-pt[1],z-pt[2]));
 if(!bins.has(id))bins.set(id,{x:i*12+6,z:j*12+6,r:0,faces:[]});
 const bin=bins.get(id);bin.faces.push(a);
 for(const [x,,z] of a.pts)bin.r=Math.max(bin.r,Math.hypot(x-bin.x,z-bin.z))
}
let lastDoors;

const levels=[],soil=new Image(),texture=document.createElement('canvas');soil.onload=()=>{texture.width=texture.height=256;let ctx=texture.getContext('2d');ctx.drawImage(soil,0,0,256,256);version++;ground=ctx.getImageData(0,0,256,256).data;
 // Filter finer ground texture as perspective compresses each row.
 levels.push(ground);
 for(const n of [128,64,32,16]){
  ctx.drawImage(texture,0,0,n*2,n*2,0,0,n,n);
  levels.push(ctx.getImageData(0,0,n,n).data)
 }};let ground=null;soil.src=tropical?'/surfaces/laterite23.webp':'/surfaces/litter23.webp';
const pollen=drift2D(false);
let fogTime=0;

const forest=[...far,...trees],noise=Float32Array.from({length:1024},(_,i)=>.9+.1*Math.cos(i*Math.PI/512));
let floorPixels,backgroundKey='',previousKey='',front=[],cachedDepth=0;
const backdrop=document.createElement('canvas');
const backing=backdrop.getContext('2d',{alpha:false,willReadFrequently:true});
let version=0;
const paints=new Map(),uv=new DOMMatrix();
function surfacePaint(tex,x,y,w,h){
 if(!paints.has(tex))paints.set(tex,g.createPattern(tex,'repeat'));
 const mat=paints.get(tex);
 uv.a=w/tex.width;uv.d=h/tex.height;uv.e=x;uv.f=y;
 mat.setTransform(uv);return mat;
}
return {engine:'Software',canvas:screen,dispose(){for(let a of models.values())a.model.dispose();models.clear();screen.remove()},draw(player,people,dt,opt={}){const mask=opt.doors??allOpen,inside=player.slot&&shelterView(player);let p={...player};
const chase=opt.third!==false&&!opt.zoom&&!inside;
if(chase)p.pitch=orbitPitch(p.pitch);
let cp=rig(chase?p:null,mask,dt,opt.fieldProps);if(inside){cp=shelterView(player);p.yaw=cp.yaw;p.pitch=cp.pitch}if(cp){if(cp.show)people=[...people,player];if(!inside)p.pitch=(p.pitch||0)-.09;p.x=cp.x;p.z=cp.z}if(lastDoors!==mask){lastDoors=mask;faces.length=fixed;for(let d of doorShapes(mask))box(d.x,d.z,d.w,d.d,0,d.h,wood)}let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;let scale=budget(w,h,dt,opt.quality);w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));if(c.width!==w||c.height!==h){c.width=w;c.height=h}const sway=opt.sway||{};
p.pitch=(p.pitch||0)+(Math.abs(sway.pitch||0)>.001?sway.pitch:0);
const lens=scanLens(w,h,p.pitch,viewFov(opt));
p.pitch=lens.pitch;p.fov=lens.fov;
let {fl,mid}=lens,co=Math.cos(p.yaw),si=Math.sin(p.yaw),eye=cp?cp.y:(p.y??height(p.x,p.z))+(p.crouch?.91:1.62)+(p.bob||0);
opt.camera={...p,y:eye};function cam(x,y,z){x-=p.x;z-=p.z;return [x*co-z*si,y-eye,-x*si-z*co]}const proj=v=>[w/2+fl*v[0]/v[2],mid-fl*v[1]/v[2]];
// Retain the scenery behind the most distant dynamic sprite. Keep the
// foreground in the depth sort so a passing hiker stays behind cover.
const treeLimit=opt.quality==='smooth'&&!opt.zoom?62:113;
const rain=Math.round((opt.wetness||0)*8)/8;
const frameKey=[rain,version,w,h,p.x,p.z,eye,p.yaw,mid,fl,cp?.show,opt.light,opt.quality,mask].join('/');
let out=[];
for(const obj of opt.fieldProps||[]){
 const a=cam(obj.x,obj.y||0,obj.z);if(a[2]<.24||a[2]>37||Math.abs(a[0])>a[2]*w/fl*.56+4)continue;
 if(detailedProps.has(obj.kind)&&a[2]<(opt.quality==='smooth'?6:10)){
  out.push(...nearFaces(obj,p,eye,fl,mid,w,opt.light==='day'));continue
 }
 const [x,y]=proj(a);out.push({d:a[2],x,y,k:fl/a[2],obj})
}
for(const v of opt.decoys||[]){const a=cam(v.x,v.y,v.z);if(a[2]>.12){const [x,y]=proj(a);out.push({d:a[2],x,y,H:Math.max(1.5,.138*fl/a[2]),decoy:v})}}
for(let t of people){if(t.found||t.tarp||t.slot||!Number.isFinite(t.x))continue;let a=cam(t.x,t.y??height(t.x,t.z),t.z);if(a[2]<.2)continue;let [x,y]=proj(a);out.push({d:a[2],x,y,H:fl*1.94/a[2],person:t})}

const actors=out;
const depth=actors.reduce((n,o)=>Math.max(n,o.d),12);
if(backgroundKey===frameKey&&depth<=cachedDepth){
 g.drawImage(backdrop,0,0);
 out=front.slice()
}else{
out=[];
backgroundKey='';
let sky=skies[opt.light]||skies.night;
g.fillStyle=opt.light==='day'?'#9ab5c4':'#3c566e';g.fillRect(0,0,w,h);
if(sky.width){
 // Draw narrow perspective strips to keep the ridges fixed during a pan.
 const W=sky.width,H=sky.height,step=opt.zoom?54:30;
 for(let x=0;x<w;x+=step){
  let k=(x-w*.5)/fl,q=(x+step-w*.5)/fl,
      u=((.5+(Math.atan(k)-p.yaw)/(2*Math.PI))%1+1)%1*W,
      du=(Math.atan(q)-Math.atan(k))/(2*Math.PI)*W,scale=fl*Math.sqrt(1+k*k),
      th=scale*(Math.PI/2+.25),ty=mid-scale*Math.PI/2;
  g.drawImage(sky,u,0,du,H,x,ty,step+.7,th);
  if(u+du>W)g.drawImage(sky,0,0,du,H,x+(W-u)*step/du,ty,step+.7,th)
 }
}
let floor=g.createLinearGradient(0,mid,0,Math.max(mid+.1,h));floor.addColorStop(0,'#7b8a7b');floor.addColorStop(.18,'#64735e');floor.addColorStop(1,'#464d3b');g.fillStyle=floor;g.fillRect(0,mid,w,h);
if(ground&&mid+fl*eye/100<h){
if(!floorPixels||floorPixels.width!==w||floorPixels.height!==h){floorPixels=g.createImageData(w,h);floorPixels.data.fill(255)}
let y0=Math.max(0,Math.floor(mid+fl*eye/100)),im=floorPixels,dest=im.data;
for(let yy=y0;yy<h;yy++){let d=eye*fl/Math.max(.01,yy-mid),step=d/fl,k=Math.min(.92,Math.max(0,(d-9)/60)),a=co*step,b=-si*step,wx=p.x-si*d-a*w/2,wz=p.z-co*d-b*w/2;
const mip=Math.max(0,Math.min(4,Math.floor(Math.log2(Math.max(1,step*74*Math.sqrt(1+d/eye))))));
const tex=levels[mip],n=256>>mip,rate=74/(1<<mip);
// The filtered texture at distance changes slowly across a screen row.
const skip=d>(opt.quality==='detail'?8:5)?2:1;
for(let xx=0;xx<w;xx+=skip,wx+=a*skip,wz+=b*skip){let i=4*((yy-y0)*w+xx),j=4*((Math.floor(wx*rate)&(n-1))+n*(Math.floor(wz*rate)&(n-1))),q=4*((Math.floor(wx*6)&255)+256*(Math.floor(wz*6)&255));
let light=(.77+ground[q+1]/364)*noise[((wx*.84+wz*.27)*162.975)&1023]*(1-k);
if(canopy){
 const l=4*(Math.min(1023,Math.max(0,(wx+96)*5.333333|0))+1024*Math.min(1023,Math.max(0,(wz+96)*5.333333|0)));
 const trail=canopy[l]-canopy[l+1],tone=tex[j]*.38+tex[j+1]*.62;
 dest[i]=(tropical?(tex[j]*.99+11):tone*.82+21)*light*(canopy[l]||132)*.0063+133*k;
 dest[i+1]=(tropical?tex[j+1]*.98+14:tone*.82+23-trail*.17)*light*(canopy[l+1]||148)*.0068+151*k;
 dest[i+2]=(tropical?tex[j+2]*.93+16:tone*.56+32)*light*(canopy[l+2]||120)*.0063+147*k
}else{dest[i]=ground[j]*light+105*k;dest[i+1]=ground[j+1]*light+119*k;dest[i+2]=ground[j+2]*light+109*k}
if(rain>.05&&d<34){
 const area=4*((Math.floor(wx*12)&255)+256*(Math.floor(wz*12)&255));
 const puddle=Math.min(1,Math.max(0,((tropical?64:38)+rain*28-ground[area]*.45-ground[q]*.55)*.039));
 const fresnel=rain*puddle*puddle*Math.min(.36,d*.042);
 const dark=1-rain*.16-fresnel;
 dest[i]=dest[i]*dark+132*fresnel;
 dest[i+1]=dest[i+1]*dark+159*fresnel;
 dest[i+2]=dest[i+2]*dark+177*fresnel
}
if(skip===2&&xx+1<w){dest[i+4]=dest[i];dest[i+5]=dest[i+1];dest[i+6]=dest[i+2]}
}}
g.putImageData(im,0,y0,0,0,w,h-y0)}
// Anchor trees and small props to the soil with a perspective contact patch.
for(const o of contacts){
 const dx=o.x-p.x,dz=o.z-p.z;
 if(Math.abs(dx)>30||Math.abs(dz)>30)continue;
 const a=cam(o.x,0,o.z);
 if(a[2]<.6)continue;
 const [x,y]=proj(a),r=o.r*fl/a[2];
 if(x<-r||x>w+r||y>h+r)continue;
 g.drawImage(contact,x-r,y-r*Math.min(.66,eye/a[2]),r*2,r*2*Math.min(.66,eye/a[2]))
}
if(opt.quality!=='smooth')for(let [x,z,l,v] of dots){let a=cam(x,0,z);if(a[2]<.35||a[2]>38)continue;let [xx,yy]=proj(a),sz=l*.43*fl/a[2];if(xx<-8||xx>w+8||yy>h)continue;g.fillStyle=v>.5?'#4e503e':'#8a9175';g.fillRect(xx,yy,Math.max(1,sz),Math.max(1,sz*.4))}
let drawFaces=faces.slice(fixed);
for(let cell of bins.values()){
 const dx=cell.x-p.x,dz=cell.z-p.z,dist=-dx*si-dz*co+cell.r;
 if(dist>.1&&dist-cell.r*2<treeLimit&&Math.abs(dx*co-dz*si)<dist*w/fl*.57+cell.r)drawFaces.push(...cell.faces)
}
for(let f of drawFaces){
 const n=f.cull;
 if(n&&(n[0]||n[1]?n[0]*p.x+n[1]*p.z:eye)<n[2])continue;
 const [fx,fy,fz]=f.pts[0],dx=fx-p.x,dz=fz-p.z;
 if(Math.abs(dx)>81||Math.abs(dz)>81)continue;
 if(f.radius!==undefined){
  const dist=-dx*si-dz*co,far=dist+f.radius;
  if(far<.11||Math.abs(dx*co-dz*si)>far*w/(2*fl)+f.radius||dist>0&&f.radius*fl/dist<.56)continue;
  if(fy-eye-f.radius>Math.max((dist-f.radius)*mid,far*mid)/fl||
     fy-eye+f.radius<Math.min((dist-f.radius)*(mid-h),far*(mid-h))/fl)continue
 }
 let vv=f.pts.map(a=>cam(...a));if(vv.every(a=>a[2]<.1)||vv.every(a=>a[0]>a[2]*w/fl*.56)||vv.every(a=>a[0]<-a[2]*w/fl*.56))continue;let pts=[];for(let i=0;i<vv.length;i++){let a=vv[i],b=vv[(i+1)%vv.length];if(a[2]>=.11)pts.push(a);if((a[2]>=.11)!==(b[2]>=.11)){let t=(.11-a[2])/(b[2]-a[2]);pts.push(a.map((n,k)=>n+t*(b[k]-n)))}}if(pts.length>=3)out.push({d:pts.reduce((a,b)=>a+b[2],0)/pts.length,col:f.col,tex:f.surface||(wood.includes(f.col)||trim.includes(f.col)?lumber:['#6b766c','#758075','#839182','#76867a'].includes(f.col)?stone:null),pts:pts.map(proj)})}
for(let t of forest){let base=t.hollow?2.21:0,a=cam(t.x,base,t.z);if(a[2]>treeLimit||a[2]<.26||Math.abs(a[0])>a[2]*w/fl*.55+t.h*.4)continue;let [x,y]=proj(a);
 const treeH=fl*(t.h-base)/a[2];
 if(y<0||y-treeH>h||x<-.31*treeH||x>w+.31*treeH)continue;
 out.push({d:a[2],x,y,H:treeH,im:images[t.hollow?1:tropical&&a[2]<36?1+(t.seed|0)%2:(t.seed|0)%3],grove:tropical});
 if(!tropical&&t.hollow&&a[2]>1&&a[2]<39){
  const front=cam(t.x,2.65,t.z);front[2]+=.16;
  const [u,v]=proj(front);
  out.push({d:front[2],x:u,y:v,H:fl*(t.h-2.65)/front[2],im:images[2]})
 }
}
for(let t of plants){
 if(Math.abs(t.x-p.x)>23||Math.abs(t.z-p.z)>23)continue;
 const a=cam(t.x,0,t.z);if(a[2]<.25||a[2]>23||Math.abs(a[0])>a[2]*w/fl*.53+1)continue;
 const [x,y]=proj(a);if(y<0||y-t.h*fl/a[2]>h)continue;
 out.push({d:a[2],x,y,H:t.h*fl/a[2],im:ferns[t.k],leaf:true})
}
for(const [x,z,H] of openings){
 const a=cam(x,0,z);if(a[2]<2||a[2]>38||Math.abs(a[0])>a[2]*w/fl*.55+12)continue;
 const b=cam(x-.86*H,H,z-1.22*H);if(b[2]<1)continue;
 out.push({d:a[2],glade:true,foot:proj(a),tip:proj(b),width:fl*H*.89/a[2]})
}

if(previousKey===frameKey){
 cachedDepth=Math.ceil(depth/4)*4;
 front=out.filter(v=>v.d<=cachedDepth);
 paint(out.filter(v=>v.d>cachedDepth));
 if(backdrop.width!==w||backdrop.height!==h){backdrop.width=w;backdrop.height=h}
 backing.drawImage(c,0,0);backgroundKey=frameKey;
 out=front.slice()
}
previousKey=frameKey
}
out.push(...actors);
paint(out);
function paint(out){
out.sort((a,b)=>b.d-a.d);for(let v of out){
 if(v.glade){
  const [x,y]=v.foot,[u,t]=v.tip;
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha=shaftLight(p.yaw,opt.light==='day')*Math.min(1,(v.d-2)/4,(38-v.d)*.14);
  g.transform(v.width/256,0,(x-u)/384,(y-t)/384,u-v.width/2,t);
  g.drawImage(rays,0,0);g.restore();continue
 }
 if(v.obj){const r=fieldStamp(v.obj,p.yaw);g.drawImage(r.c,v.x+r.left*v.k,v.y+r.top*v.k,r.w*v.k,r.h*v.k);continue}if(v.pts){g.fillStyle=v.col;g.beginPath();v.pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
if(v.d<(v.tex===bark?16:39)&&(v.tex?.width||glass.includes(v.col))){
 let l=w,r=0,t=h,b=0;
 for(const [x,y] of v.pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 if(r-l>3&&b-t>2&&l<w&&r>0&&t<h&&b>0){
  if(v.tex){
   if(r-l>5&&b-t>4){
    g.globalAlpha=v.tex===lumber?.75:v.tex===stone?.55:.95;
    g.fillStyle=surfacePaint(v.tex,l,t,Math.max(r-l,v.tex===bark?(b-t)*.55:0),b-t);g.fill();g.globalAlpha=1;
    if(v.tex===bark||v.tex===stone){
     g.fillStyle=v.tex===bark?'#241c14a3':'#26313150';g.fill()
    }
    if(v.tex===lumber){
     const lip=g.createLinearGradient(0,t,0,b);
     lip.addColorStop(0,'#070b105e');lip.addColorStop(.19,'#18171a08');lip.addColorStop(1,'#f3c78320');
     g.fillStyle=lip;g.fill();
    }
   }
  }else{
   const radius=Math.max(r-l,b-t)*1.07,shine=g.createRadialGradient((r+l)*.5,(b+t)*.5,0,(r+l)*.5,(b+t)*.5,radius);
   shine.addColorStop(0,'#fff0acdf');shine.addColorStop(.37,'#ffbf5666');shine.addColorStop(1,'#ffac3400');
   g.fillStyle=shine;g.fillRect(l-radius,t-radius,radius*3,b-t+radius*2)
  }
 }
}
}else if(v.decoy){drawDecoy(g,v.x,v.y,v.H,v.decoy.spin,false)}else if(v.im){if(v.im.width){g.globalAlpha=v.leaf?Math.min(1,(23-v.d)*.26):Math.max(0,1-Math.max(0,v.d-12)/(treeLimit-12));
const span=v.H*(v.leaf?1.34:v.grove?.615:.53);if(opt.wind>.05&&!v.leaf&&v.d<12){g.save();g.translate(v.x,v.y);g.transform(1,0,.017*opt.wind*Math.sin(performance.now()*.004+v.x),1,0,0);g.translate(-v.x,-v.y)}let image=v.im;
while(image.smaller&&image.smaller.height>=v.H)image=image.smaller;
g.drawImage(image,v.x-span/2,v.y-v.H,span,v.H);if(opt.wind>.05&&!v.leaf&&v.d<12)g.restore();g.globalAlpha=1}}else if(v.person){
let {H,x,y,person:t}=v;if(x<-H||x>w+H)continue;
let local=t.id===player.id,rec=models.get(t.id);
const size=opt.quality==='smooth'?(local?296:108):(local?468:164);
if(rec?.size!==size){rec?.model.dispose();rec={size,model:softwareHiker(t.appearance,size,true),last:-1000,face:t.face||0};models.set(t.id,rec)}
let now=performance.now(),speed=Math.hypot(t.vx||0,t.vz||0),angle=t.face??t.yaw??0,view=angle-p.yaw;
if(now-rec.last>(local?speed>.1||!t.ground||t.climb||t.crawl||t.emote?36:115:105)||Math.abs(view-rec.view)>.12||rec.low!==t.crouch){
rec.model.setAppearance(t.appearance);rec.face+=Math.atan2(Math.sin(angle-rec.face),Math.cos(angle-rec.face))*Math.min(1,(now-rec.last)*.014);
rec.model.paint(rec.face-p.yaw,{distance:v.d,eye:eye-(t.y||0),offset:(x-w*.5)/fl*v.d,glance:local?p.yaw-rec.face:0,turn:Math.atan2(Math.sin(angle-rec.face),Math.cos(angle-rec.face)),climb:t.climb,crawl:t.crawl,vault:t.vy>5.8||t.vault,emote:t.emote,pitch:t.pitch,speed,crouch:t.crouch,air:t.ground===false,dt:(now-rec.last)/1000},opt.light==='day');rec.low=t.crouch;rec.last=now;rec.view=view}
if(local||opt.quality!=='smooth')groundShade(g,rec.model.bones,t,rec.face,opt.camera,fl,mid,w,opt);
if(t.ground!==false){g.save();g.translate(x,y);g.scale(1,.21);
let shade=g.createRadialGradient(0,0,0,0,0,H*.245);shade.addColorStop(0,'#070b0bdf');shade.addColorStop(.45,'#10161296');shade.addColorStop(1,'#10161200');g.fillStyle=shade;g.fillRect(-H*.25,-H*.25,H*.5,H*.5);g.restore()}
g.drawImage(rec.model.canvas,x-H*.56,y-H*1.16,H*1.12,H*1.19);
}}
}
if(!inside)pollen(g,w,h,p,eye,fl,mid,opt);
presentScene(display,c,lens);
{
const g=display;
if(opt.light!=='day'){g.fillStyle='#00123375';g.fillRect(0,0,w,h)}
if(opt.lamp){let b=g.createRadialGradient(w/2,h*.52,2,w/2,h*.52,h*.45);b.addColorStop(0,'#ffeec775');b.addColorStop(.62,'#ffd99938');b.addColorStop(1,'#ffdc8b00');g.globalCompositeOperation='screen';g.fillStyle=b;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}
let shade=g.createRadialGradient(w*.5,h*.45,h*.22,w*.5,h*.45,Math.max(w,h)*.67);shade.addColorStop(0,'#07151000');shade.addColorStop(1,'#07151065');g.fillStyle=shade;g.fillRect(0,0,w,h);
}
if((fogTime+=dt)>3){fogTime=0;for(let [id,rec] of models)if(!people.some(t=>t.id===id)){rec.model.dispose();models.delete(id)}}
}}}
