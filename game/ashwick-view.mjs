import {polishedFloor,faceBatches} from './surface-light.mjs';
import {hingePose,actorShadow,groundShade} from './realism.mjs';
import {building} from './district.mjs';
import {fieldMeshes,fieldStamp,nearFaces,detailedProps} from './v19-art.mjs';
import {drawDecoy,decoyMeshes} from './decoy-view.mjs';
import {motes,drift2D} from './air.mjs';
import {hallLight,lightShader,fixtures,lampBloom} from './ashwick-light.mjs';
import * as T from 'three';
import {visible as canSee} from './world.mjs';
import {center,level,stairs,rooms,houseDoors} from './ashwick.mjs';
import {interiors,paintTile} from './ashwick-art.mjs';
import {orbitPitch,viewFov,scanLens,presentScene,trimToRoom} from './lens.mjs';
import {cameraRig,resolution} from './frame.mjs';
import {shelterView} from './fieldkit.mjs';
import {createAvatar} from './avatar.mjs';
import {softwareHiker} from './software-hiker.mjs';

export function houseRenderer(host,atlas=null,venue="haunted",surfaces=null,lite=false){
 const canvas=document.createElement('canvas');host.replaceChildren(canvas);
 let gl;try{if(!lite)gl=canvas.getContext('webgl2',{antialias:false,alpha:false})}catch{}
 const tiles=new Map(),tile=k=>{if(!tiles.has(k))tiles.set(k,paintTile(k,atlas,!!gl,venue,surfaces));return tiles.get(k)};
 const view=gl?hardware(canvas,gl,tile,venue):software(canvas,tile,venue);
 const rig=cameraRig();let floor,mask,boxes;
 return {engine:gl?'WebGL':'Software',canvas,dispose(){view.dispose();tiles.clear();canvas.remove()},draw(p,others,dt,opt={}){
  let f=level(p.x);if(f<0||f>2)return;
  if(f!==floor){
   mask=opt.doors;boxes=interiors(f,mask,venue);view.build(boxes,f);floor=f;rig(null);
  }else if(mask!==opt.doors){
   const previous=mask;mask=opt.doors;
   for(const door of houseDoors(mask))if(door.room.f===f&&((previous^mask)&(1<<door.id)))view.door(door);
  }
  let cam={x:p.x,z:p.z,y:(p.y||0)+(p.crouch?.91:1.62),yaw:p.yaw||0,pitch:p.pitch||0};
  if(p.slot||!opt.third||opt.zoom)rig(null);
  if(p.slot)cam=shelterView(p)||cam;
  else if(opt.third&&!opt.zoom){
   if(!gl)cam.pitch=orbitPitch(cam.pitch);
   Object.assign(cam,rig({...p,pitch:cam.pitch},mask,dt,opt.fieldProps));
   cam.pitch-=.09
  }
  let people=others.filter(v=>Number.isFinite(v.x)&&!v.slot&&!v.found&&level(v.x)===f&&canSee({...cam,y:cam.y-1.62},v,mask));
  if(cam.show)people.push(p);
  cam.pitch+=opt.sway?.pitch||0;cam.fov=viewFov(opt);opt.camera=cam;
  if(host.clientWidth&&host.clientHeight)view.draw(cam,people,p,host.clientWidth,host.clientHeight,dt,opt)
 }};
}
function hardware(canvas,gl,tile,venue){
 const r=new T.WebGLRenderer({canvas,context:gl}),scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.052,52);
 const features19=fieldMeshes(T,scene);
 const dust=motes(T,scene,true),thrown=decoyMeshes(T,scene,true);
 const mats=new Map(),models=new Map(),geometry=new T.BoxGeometry(),facet=new T.PlaneGeometry(),group=new T.Group();
 scene.background=new T.Color(0x211825);scene.fog=new T.FogExp2(0x16101f,.039);
 const light=new T.HemisphereLight(0xffeade,0xb9bbdf,2.1),glow=new T.DirectionalLight(0xffd6aa,.83),lamp=new T.SpotLight(0xffedce,0,20,.50,.7);
 glow.position.set(-5,8,3);
 scene.add(group,light,glow,lamp,lamp.target);
 const halo=new T.SpriteMaterial({map:new T.CanvasTexture(lampBloom(venue)),transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const bulbs=[0,1].map(()=>new T.PointLight(building(venue).light,0,5.8,2));
 scene.add(...bulbs);
 let sources=[];
 const lighting={value:null},origin={value:0};
 const footprint=document.createElement('canvas');footprint.width=footprint.height=64;
 const ctx=footprint.getContext('2d'),shade=ctx.createRadialGradient(32,32,0,32,32,32);
 shade.addColorStop(0,'#05010aec');shade.addColorStop(.55,'#08051065');shade.addColorStop(1,'#10081600');
 ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(footprint),transparent:true,depthWrite:false});
 const shadowGeo=new T.PlaneGeometry(1.26,.94);
 let W,H;const scale=resolution(),leaves=new Map();
 function mat(k){
  if(mats.has(k))return mats.get(k);
  const tex=new T.CanvasTexture(tile(k).canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const lit=/^(number|light|glass|stair|lantern|sconce|strip|guide|fascia)/.test(k);
  const m=new T.MeshStandardMaterial({map:tex,roughness:k==='planks'||k==='carpet'?venue==='mall'?.28:.6:.88,bumpMap:/^(wall|art|number|carpet|planks|cupboard|sofa|wood|books|door)/.test(k)?tex:null,bumpScale:.011,emissive:lit?0xffe4b3:0x000000,emissiveMap:lit?tex:null,emissiveIntensity:k==="lantern"||k==="sconce"?1.65:.41});
  const polished=k==='planks'||k==='carpet'&&['railway','hospital','mall'].includes(venue);
  m.customProgramCacheKey=()=>polished?'polished-'+venue:'interior';
  m.onBeforeCompile=shader=>{lightShader(shader,lighting,origin);if(polished)polishedFloor(shader,venue)};
  mats.set(k,m);return m
 }
 function clear(){for(let a of group.children)a.dispose?.();group.clear();leaves.clear()}
 function positionLeaf(a){
  const pose=hingePose(a.room,a.angle);
  a.node.position.set(pose.x,1.265,pose.z);a.node.rotation.y=pose.yaw
 }
 function door({w,d,room}){
  const a=leaves.get(room.num);
  a.target=w>d?1:0
 }
 function build(items,f){
  clear();let c=center(f),sets=new Map();
  origin.value=c;lighting.value?.dispose();
  sources=fixtures(items,c);
  for(const l of sources){
   const sprite=new T.Sprite(halo);
   sprite.scale.set(l.w,l.w,1);sprite.position.set(l.x,l.y,l.z);group.add(sprite);
   l.sprite=sprite
  }
  lighting.value=new T.CanvasTexture(hallLight(items,c,venue).canvas);
  function put(x,y,z,w,h,d,keys){
   const id=keys.join('|');if(!sets.has(id))sets.set(id,{keys,items:[]});
   sets.get(id).items.push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  for(let {x,z,w,d,b,h,t,edge,top} of items){
   if(t.startsWith('door:')){
    const num=Number(t.slice(5)),leaf=new T.Mesh(geometry,mat(t));
    const node=new T.Group(),room=rooms.find(v=>v.num===num);
    leaf.scale.set(2.2,h,.13);node.add(leaf);
    function hardware(m,u,y,v,W,H,D){
     const part=new T.Mesh(geometry,mat(m));
     part.position.set(u,y-1.265,v);part.scale.set(W,H,D);node.add(part)
    }
    for(const side of [-1,1]){
     hardware('brass',room.side*.89,1.05,side*.078,.085,.24,.03);
     hardware('metal',room.side*.89,1.09,side*.116,.047,.048,.082);
     hardware('brass',room.side*.805,1.09,side*.157,.21,.042,.044)
    }
    const a={room,node,angle:w>d?1:0,target:w>d?1:0};
    leaves.set(num,a);group.add(node);positionLeaf(a);continue
   }
   const a=w>d?edge:t,l=w>d?t:edge;
   put(x,b+h/2,z,w,h,d,[a,a,top,'wood',l,l])
  }
  for(let j=-5;j<=4;j++)for(let k=-3;k<=2;k++){
   put(c+(k+.5)*3.8,-.052,(j+.5)*3.2,3.8,.1,3.2,['planks']);
   put(c+(k+.5)*3.8,3.75,(j+.5)*3.2,3.8,.2,3.2,['ceiling']);
  }
  for(let j=-5;j<5;j++)put(c,.003,(j+.5)*3.2,2.25,.01,3.2,['carpet']);
  for(let sign of [-1,1]){
   put(c,3.75,sign*17.75,5.6,.2,3.5,['ceiling']);
   if(!stairs.some(a=>a.f===f&&a.sign===sign))put(c,-.05,sign*17.75,5.6,.1,3.5,['planks']);
   else{put(c,-1.22,sign*19.45,5.6,2.44,.14,['wood']);for(let s of [-1,1])put(c+s*2.8,-.6,sign*17.75,.2,1.2,3.5,['wood'])}
  }
  for(const [key,items] of faceBatches(T,sets.values())){
   const a=new T.InstancedMesh(facet,mat(key),items.length);
   items.forEach((m,i)=>a.setMatrixAt(i,m));group.add(a)
  }
 }
 function draw(cam,people,p,w,h,dt,opt){
  for(const a of leaves.values()){
   if(a.angle===a.target)continue;
   a.angle+=(a.target-a.angle)*(1-Math.exp(-dt*14));
   if(Math.abs(a.target-a.angle)<.006)a.angle=a.target;
   positionLeaf(a)
  }
  const ratio=scale(w,h,dt,opt.quality,devicePixelRatio);
  if(w!==W||h!==H||ratio!==r.getPixelRatio()){W=w;H=h;r.setPixelRatio(ratio);r.setSize(w,h,false);camera.aspect=w/h}
  camera.position.set(cam.x,cam.y,cam.z);camera.rotation.set(cam.pitch,cam.yaw,0,'YXZ');
  camera.fov=cam.fov;camera.updateProjectionMatrix();
  light.intensity=opt.light==='day'?2.94:2.16;glow.intensity=.79+Math.sin(performance.now()*.004)*.034;
  // Two local lamps move the warm rim across the hiker's clothing.
  // Fade each light before leaving its room, even if the other lamp is nearer.
  halo.opacity=opt.light==='day'?.41:.72;
  for(const l of sources){
   const dx=cam.x-l.x,dz=cam.z-l.z,dy=cam.y-l.y;
   const dist=Math.hypot(dx,dy,dz),offset=.29/Math.max(.3,dist);
   l.sprite.position.set(l.x+dx*offset,l.y+dy*offset,l.z+dz*offset);
   l.sprite.visible=dist<19;
   l.dist=Math.hypot(l.x-p.x,l.z-p.z);
  }
  sources.sort((a,b)=>a.dist-b.dist);
  bulbs.forEach((bulb,i)=>{
   const l=sources[i];
   bulb.position.set(l.x,l.y-.21,l.z);
   bulb.intensity=(l.w>2?6.8:3.2)*Math.min(1,Math.max(0,(4.8-l.dist)*.58))
  });
  lamp.position.copy(camera.position);lamp.intensity=opt.lamp?77:0;
  camera.getWorldDirection(lamp.target.position);lamp.target.position.add(camera.position);
  for(let m of models.values()){m.root.visible=m.shade.visible=false;if(m.cast)m.cast.mesh.visible=false}
  for(let v of people){
   let m=models.get(v.id);if(!m){m=createAvatar(T,v.appearance||{});models.set(v.id,m);m.shade=new T.Mesh(shadowGeo,shadow);m.shade.rotation.x=-Math.PI/2;scene.add(m.root,m.shade);m.root.rotation.y=v.face??v.yaw??0}
   m.shade.visible=v.ground!==false;
   m.shade.position.set(v.x,(v.y||0)+.017,v.z);
   m.root.visible=true;m.setAppearance(v.appearance||{});m.root.position.set(v.x,v.y||0,v.z);
   let a=(v.face??v.yaw??0)-m.root.rotation.y;m.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*14));
   m.update({glance:v.id===p.id?cam.yaw-m.root.rotation.y:0,turn:Math.atan2(Math.sin(a),Math.cos(a)),climb:v.climb,crawl:v.crawl,vault:v.vy>5.8||v.vault,emote:v.emote,pitch:v.pitch,speed:Math.hypot(v.vx||0,v.vz||0),crouch:v.crouch,air:v.ground===false,dt,time:performance.now()/1000});
   if(v.id===p.id||opt.quality!=='smooth'&&Math.hypot(v.x-p.x,v.z-p.z)<10){
    m.cast??=actorShadow(T,scene,m);
    const lamp=sources.reduce((best,l)=>Math.hypot(l.x-v.x,l.z-v.z)<Math.hypot(best.x-v.x,best.z-v.z)?l:best);
    m.cast.update(v,opt,lamp,v.id===p.id)
   }
  }
  features19.draw(opt.fieldProps);thrown.draw(opt.decoys);dust.update(cam,opt);
  r.render(scene,camera)
 }
 return {draw,build,door,dispose(){features19.dispose();thrown.dispose();dust.dispose();clear();for(let m of models.values()){m.cast?.dispose();m.dispose()}for(let m of mats.values()){m.map.dispose();m.dispose()}geometry.dispose();facet.dispose();halo.map.dispose();halo.dispose();lighting.value?.dispose();shadowGeo.dispose();shadow.map.dispose();shadow.dispose();r.dispose()}}
}

// Perspective-correct textured walls with a depth buffer for browsers
// without WebGL. Clip against the near plane before projecting each edge.
function software(screen,tile,venue){
 const canvas=document.createElement('canvas'),display=screen.getContext('2d',{alpha:false});
 const dust=drift2D(true);
 const g=canvas.getContext('2d',{alpha:false}),models=new Map();
 const budget=resolution(true);
 const halo=lampBloom(venue);
 let sources,field,img,depth,blocks,c,f,lower,cacheKey='';
 let moving=[];
 function door({w,d,room}){
  const block=moving.find(b=>b.room===room);
  block.target=w>d?1:0;cacheKey=''
 }
 function build(items,level){
  cacheKey='';f=level;c=center(f);lower=stairs.find(s=>s.f===f&&s.to<f)?.sign;
  sources=fixtures(items,c);field=hallLight(items,c,venue).data;
  blocks=items.map(b=>({...b,side:tile(b.edge).data,front:tile(b.t).data,cap:tile(b.top).data}));
  moving=blocks.filter(b=>b.t.startsWith('door:'));
  for(const a of moving){
   a.room=rooms.find(r=>r.num===Number(a.t.slice(5)));a.angle=a.target=a.w>a.d?1:0
  }
 }
 function draw(cam,people,p,W,H,dt,opt){
  let scale=budget(W,H,dt,opt.quality),w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale));
  if(!img||canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h;img=g.createImageData(w,h);img.data.fill(255);depth=new Float32Array(w*h)
  }
  const lens=scanLens(w,h,cam.pitch-(Math.abs(opt.sway?.pitch||0)<.001?(opt.sway?.pitch||0):0),cam.fov);
  cam.pitch=lens.pitch;
  let dst=img.data,{fl,mid}=lens,co=Math.cos(cam.yaw),si=Math.sin(cam.yaw),eye=cam.y;
  let tim=performance.now(),base=(opt.light==='day'?1.29:1.075)+.018*Math.sin(tim*.006);
  let planks=tile('planks').data,carpet=tile('carpet').data,ceil=tile('ceiling').data;
  function cell(x,z){
   return ((192+x*16|0)+(320+z*16|0)*384)*4
  }
  function pixel(i,tex,j,k,l,ambient=.35){
   let n=4*i;
   dst[n]=tex[j]*k*(ambient+(field[l]||80)*.0059)+4;
   dst[n+1]=tex[j+1]*k*(ambient+(field[l+1]||86)*.0059)+4;
   dst[n+2]=tex[j+2]*k*(ambient+(field[l+2]||110)*.0059)+7;
  }
  // The walls and depth buffer are independent of animated hikers.
  for(const a of moving)if(a.angle!==a.target){
   a.angle+=(a.target-a.angle)*(1-Math.exp(-dt*14));
   if(Math.abs(a.target-a.angle)<.006)a.angle=a.target;
   const pos=hingePose(a.room,a.angle);
   a.x=pos.x;a.z=pos.z;a.w=a.target?2.2:.13;a.d=a.target?.13:2.2;cacheKey=''
  }
  const key=[cam.x,cam.z,eye,Math.round(mid*2),fl,cam.yaw,w,h,opt.light].join('/');
  if(cacheKey!==key){
  cacheKey=key;
  for(let y=0;y<h;y++){
   let top=y<mid,d=(top?3.65-eye:Math.max(.05,eye))*fl/Math.max(.01,Math.abs(y-mid)),step=d/fl,dx=co*step,dz=-si*step;
   let x0=cam.x-c-si*d-w*.5*dx,z0=cam.z-co*d-w*.5*dz,k=base/(1+.059*d);
   const gloss=venue==='mall'||venue==='hospital'||venue==='railway';
   const fall=3.08/Math.max(.35,eye);
   for(let x=0;x<w;x++,x0+=dx,z0+=dz){
    const i=y*w+x,rug=!top&&Math.abs(x0)<1.13;
    depth[i]=!top&&lower*z0>16&&Math.abs(x0)<2.8?1e4:d;
    pixel(i,top?ceil:rug?carpet:planks,4*((Math.floor(rug?128+x0*113:x0*72)&255)+256*(Math.floor(z0*80)&255)),k,cell(x0,z0),top?.39:.17);
    if(!top&&d<22&&(!rug||gloss)){
     const a=x0+(x0+c-cam.x)*fall,b=z0+(z0-cam.z)*fall;
     const rx=a-Math.min(1,Math.max(-1,Math.round(a/7)))*7;
     const rz=b-Math.min(12,Math.max(-12,Math.floor(b/8)*8+4));
     const spec=(gloss?76:41)/(1+rx*rx*8+rz*rz*1.46);
     dst[i*4]+=spec;dst[i*4+1]+=spec*(gloss?.98:.71);dst[i*4+2]+=spec*(gloss?1.15:.42)
    }
   }
  }
  function strip(ax,az,bx,bz,b,t,tex){
   let X=ax*co-az*si,Z=-ax*si-az*co,U=bx*co-bz*si,V=-bx*si-bz*co,left=0,right=1;
   if(Z<.055&&V<.055)return;
   if(Z<.055){left=(.055-Z)/(V-Z);X+=(U-X)*left;Z=.055}
   if(V<.055){right=(Z-.055)/(Z-V);U=X+(U-X)*right;V=.055}
   let start=w*.5+fl*X/Z,end=w*.5+fl*U/V;
   if(end<=start||start>w||end<0)return;
   for(let x=Math.max(0,Math.ceil(start-.5)),stop=Math.min(w,end-.5);x<stop;x++){
    let a=(x+.5-start)/(end-start),d=1/((1-a)/Z+a/V),u=left+(right-left)*a*d/V;
    let high=mid-(t-eye)*fl/d,low=mid-(b-eye)*fl/d,delta=256/(low-high),j=4*((256*u)|0),k=base/(1+.041*d),l=cell(cam.x-c+ax+(bx-ax)*u,cam.z+az+(bz-az)*u);
    for(let y=Math.max(0,Math.ceil(high-.5)),limit=Math.min(h,low-.5);y<limit;y++){
     let i=y*w+x;if(d>=depth[i])continue;
     depth[i]=d;pixel(i,tex,j+1024*((y+.5-high)*delta|0),k,l,.47)
    }
   }
  }
  function surface(x1,x2,z1,z2,top,tex){
   let near=1e4,far=-1;
   for(let x of [x1,x2])for(let z of [z1,z2]){const d=-si*x-co*z;near=Math.min(near,d);far=Math.max(far,d)}
   if(far<.055)return;
   let y1=mid+(eye-top)*fl/far,y2=mid+(eye-top)*fl/Math.max(.055,near);
   for(let y=Math.max(0,Math.floor(Math.min(y1,y2)));y<Math.min(h,Math.ceil(Math.max(y1,y2)));y++){
    let d=(eye-top)*fl/(y+.5-mid);if(d<.055||d>far)continue;
    let dx=co*d/fl,dz=-si*d/fl,x0=-si*d-dx*w/2,z0=-co*d-dz*w/2;
    let lo=0,hi=w;
    if(Math.abs(dx)<1e-7){if(x0<x1||x0>x2)continue}else{let a=(x1-x0)/dx,b=(x2-x0)/dx;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
    if(Math.abs(dz)<1e-7){if(z0<z1||z0>z2)continue}else{let a=(z1-z0)/dz,b=(z2-z0)/dz;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
    for(let x=Math.ceil(lo);x<hi;x++){
     const i=y*w+x;if(d>=depth[i])continue;
     depth[i]=d;pixel(i,tex,4*((Math.floor((x0+x*dx)*128)&255)+256*(Math.floor((z0+x*dz)*128)&255)),base/(1+d*.05),cell(cam.x-c+x0+x*dx,cam.z+z0+x*dz),.47)
    }
   }
  }
  for(let a of blocks){
   let x=a.x-cam.x,z=a.z-cam.z,sz=(a.w+a.d)*.5;
   if(-x*si-z*co+sz<.05||Math.abs(x*co-z*si)>sz+(-x*si-z*co+sz)*w/(2*fl))continue;
   if(a.room&&a.angle!==a.target){
    const u=x-a.room.doorX+cam.x,v=z-a.room.z-1.1+cam.z;
    const X=v*.059,Z=-u*.059;
    const corners=[[x+u+X,z+v+Z],[x-u+X,z-v+Z],[x-u-X,z-v-Z],[x+u-X,z+v-Z]];
    for(let j=0;j<4;j++)strip(...corners[j],...corners[(j+1)%4],0,a.h,j%2?a.side:a.front);
    continue
   }
   let x1=x-a.w/2,x2=x+a.w/2,z1=z-a.d/2,z2=z+a.d/2,b=a.b,t=a.b+a.h;
   let side=a.w>a.d?a.side:a.front,front=a.w>a.d?a.front:a.side;
   if(x2<0)strip(x2,z2,x2,z1,b,t,side);
   if(x1>0)strip(x1,z1,x1,z2,b,t,side);
   if(z2<0)strip(x1,z2,x2,z2,b,t,front);
   if(z1>0)strip(x2,z1,x1,z1,b,t,front);
   if(eye>t)surface(x1,x2,z1,z2,t,a.cap);
   if(eye<b)surface(x1,x2,z1,z2,b,a.cap);
  }
  }
  g.putImageData(img,0,0);
  g.save();g.globalCompositeOperation='lighter';
  for(const l of sources){
   const dx=l.x-cam.x,dz=l.z-cam.z,d=-si*dx-co*dz;
   if(d<.4||d>19)continue;
   const x=w/2+(dx*co-dz*si)*fl/d,y=mid+(eye-l.y)*fl/d,r=l.w*.5*fl/d;
   if(x<0||y<0||x>=w||y>=h||depth[(y|0)*w+(x|0)]<d-.27)continue;
   g.globalAlpha=(opt.light==='day'?.42:.73)*Math.min(1,(19-d)/5);
   g.drawImage(halo,x-r,y-r,r*2,r*2)
  }
  g.restore();
  const visible=[];
  function queue(obj,person){
   const dx=obj.x-cam.x,dz=obj.z-cam.z,d=-si*dx-co*dz;
   if(d<.2||(!person&&d>28))return;
   const k=fl/d,x=w/2+(dx*co-dz*si)*k,y=mid+(eye-(obj.y||0))*k;
   if(x<-2*k||x>w+2*k)return;
   if(!person&&detailedProps.has(obj.kind)&&d<(opt.quality==='smooth'?4:7)){
    visible.push(...nearFaces(obj,cam,eye,fl,mid,w,opt.light==='day'));
   }else visible.push({d,x,y,k,v:person?obj:null,stamp:person?null:fieldStamp(obj,cam.yaw)})
  }
  for(const obj of opt.fieldProps||[])queue(obj,false);
  for(const person of people)queue(person,true);
  for(const {d,x,y,k,v,stamp,pts,col} of visible.sort((a,b)=>b.d-a.d)){
   if(pts){
    let l=w,t=h,r=0,b=0;
    for(const [u,q] of pts){l=Math.min(l,u);t=Math.min(t,q);r=Math.max(r,u);b=Math.max(b,q)}
    if(!trimToRoom(g,depth,w,h,d-.16,l,t,r,b))continue;
    g.beginPath();for(const [u,q] of pts)g.lineTo(u,q);
    g.closePath();g.fillStyle=col;g.fill();g.restore();continue
   }
   if(stamp){
    const l=x+k*stamp.left,t=y+k*stamp.top;
    if(!trimToRoom(g,depth,w,h,d-.35,l,t,l+k*stamp.w,t+k*stamp.h))continue;
    g.drawImage(stamp.c,l,t,k*stamp.w,k*stamp.h);g.restore();continue
   }
   const size=1.94*k;
   if(!trimToRoom(g,depth,w,h,d-.21,x-size*.56,y-size*1.16,x+size*.56,y+size*.11))continue;
   const sizeHint=opt.quality==='smooth'?(v===p?278:128):(v===p?400:180);
   let m=models.get(v.id);if(m?.size!==sizeHint){m?.avatar.dispose();m={avatar:softwareHiker(v.appearance,sizeHint,true),size:sizeHint,last:-1000};models.set(v.id,m)}
   if(tim-m.last>(v===p?28:80)){m.avatar.setAppearance(v.appearance);const angle=v.face??v.yaw??0,delta=angle-(m.face??angle),turn=Math.atan2(Math.sin(delta),Math.cos(delta));
   m.face=(m.face??angle)+turn*(1-Math.exp(-.015*(tim-m.last)));
   const at=cell(v.x-c,v.z),warmth=Math.min(1,Math.max(0,(field[at]-field[at+2])/119));
   m.avatar.paint(m.face-cam.yaw,{distance:d,eye:eye-(v.y||0),offset:(x-w*.5)/fl*d,glance:v.id===p.id?cam.yaw-m.face:0,turn,warmth,climb:v.climb,crawl:v.crawl,vault:v.vy>5.8||v.vault,emote:v.emote,pitch:v.pitch,speed:Math.hypot(v.vx||0,v.vz||0),crouch:v.crouch,air:v.ground===false,dt:(tim-m.last)/1000},opt.light==='day');m.last=tim}
   if(v.id===p.id||opt.quality!=='smooth')groundShade(g,m.avatar.bones,v,m.face,cam,fl,mid,w,opt,sources);
   if(v.ground!==false){
    g.save();g.translate(x,y);g.scale(1,.21);
    const r=size*.29,shade=g.createRadialGradient(0,0,0,0,0,r);
    shade.addColorStop(0,'#080511eb');shade.addColorStop(.44,'#0b081992');shade.addColorStop(1,'#10081600');
    g.fillStyle=shade;g.fillRect(-r,-r,2*r,2*r);g.restore()
   }
   g.drawImage(m.avatar.canvas,x-size*.56,y-size*1.16,size*1.12,size*1.19);g.restore()
  }
  for(const v of opt.decoys||[]){
   const dx=v.x-cam.x,dz=v.z-cam.z,d=-si*dx-co*dz;
   if(d<.12)continue;
   const x=w/2+(dx*co-dz*si)*fl/d,y=mid+(eye-v.y)*fl/d;
   if(x>=0&&x<w&&y>=0&&y<h&&d<depth[(y|0)*w+(x|0)]+.04)drawDecoy(g,x,y,Math.max(1.5,.09*fl/d),v.spin,true)
  }
  dust(g,w,h,cam,eye,fl,mid,opt,depth);
  presentScene(display,canvas,lens);
  {
  const g=display;
  let vignette=g.createRadialGradient(w*.5,h*.49,5,w*.5,h*.49,Math.max(h,w)*.7);
  vignette.addColorStop(0,opt.lamp?'#fff3bb66':'#ffd37409');vignette.addColorStop(.54,'#110a2208');vignette.addColorStop(1,'#050716bb');g.fillStyle=vignette;g.fillRect(0,0,w,h)
  }
 }
 return {build,draw,door,dispose(){for(let m of models.values())m.avatar.dispose()}}
}
