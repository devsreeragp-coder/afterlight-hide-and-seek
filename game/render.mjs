import {rainSurface} from './surface-light.mjs';
import {actorShadow} from './realism.mjs';
import {motes,wind} from './air.mjs';
import {lightWells} from './glades.mjs';
import {terrain,dome,understory} from './landscape.mjs';
import {road} from './trails.mjs';
export {houseRenderer} from './ashwick-view.mjs';
import {fieldMeshes} from './v19-art.mjs';
import {decoyMeshes} from './decoy-view.mjs';
import {softwarePreview,softwareHiker} from './software-hiker.mjs';
import * as T from 'three';
import {trees,far,cabins,crates,piles,rocks,barrels,height,rng,allOpen,shelters,districtAt,LIMIT} from './world.mjs';
import {createAvatar} from './avatar.mjs';
import {createProps} from './props.mjs';
import {shelterView} from './fieldkit.mjs';
import {viewFov} from './lens.mjs';
import {cameraRig,resolution} from './frame.mjs';
import {soft} from './soft.mjs';
const TAU=Math.PI*2;
export function renderer(host,venue='forest',lite=false){if(lite)return soft(host,venue);const tropical=venue==='kerala';const canvas=document.createElement('canvas'),mobile=matchMedia('(pointer:coarse)').matches;let r;
try{let gl=canvas.getContext('webgl2',{alpha:false,antialias:!mobile,powerPreference:'high-performance'});if(gl)r=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:!mobile})}catch{}
if(!r)return soft(host,venue);
host.replaceChildren(canvas);const rig=cameraRig(),budget=resolution();r.setClearColor(0x789192);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.1;r.shadowMap.enabled=!mobile;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
let scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.075,350);cam.rotation.order='YXZ';scene.fog=new T.FogExp2(0x748b8e,.018);
let hemi=new T.HemisphereLight(0xc0dbe9,0x71705a,1.4);scene.add(hemi);let sun=new T.DirectionalLight(0xe0e3d3,1.52);sun.position.set(-28,37,-23);sun.castShadow=!mobile;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:115});sun.shadow.normalBias=.055;sun.shadow.bias=-.00025;scene.add(sun,sun.target);
let R=rng(2733),texl=new T.TextureLoader();function tex(name,a=1,b=1){let t=texl.load('/surfaces/'+name+'.webp',()=>{r.shadowMap.needsUpdate=true});t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(a,b);t.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy());return t}
const mat=(c,m=null,o={})=>new T.MeshStandardMaterial({color:c,map:m,roughness:.91,...o}),woodT=tex('wood17'),barkT=tex('bark17',2,6),wood=mat(0xdfc9a6,woodT),old=mat(0xa5a392,woodT),trim=mat(0x9d8970,woodT),dark=mat(0x786858,woodT),bark=mat(0xb2a99a,barkT),end=mat(0xaa8964),roof=mat(0x576767,null,{metalness:.30,roughness:.63}),iron=mat(0x444e4a,null,{metalness:.32}),stone=mat(0xaeb8ac,tex('stone17',2,2)),pane=mat(0xf2ab67,null,{emissive:0xffa24d,emissiveIntensity:.88,roughness:.6});
for(const m of [wood,old,trim,dark,stone,bark]){m.bumpMap=m.map;m.bumpScale=m===bark?.035:m===stone?.028:.009}
const cube=new T.BoxGeometry(1,1,1),cy=new T.CylinderGeometry(1,1,1,10),trunk=new T.CylinderGeometry(.54,1,1,7),ball=new T.SphereGeometry(1,11,8),plane=new T.PlaneGeometry(1,1),O=new T.Object3D(),groups=new Map();
function add(g,m){let k=g.uuid+m.uuid;
 // Tile the large instanced foliage meshes so the frustum can reject
 // whole stands of trees, including ground cover behind the camera.
 if(m.userData.tiled)k+=':'+Math.floor(O.position.x/36)+':'+Math.floor(O.position.z/36);
 if(!groups.has(k))groups.set(k,{g,m,ls:[]});O.updateMatrix();groups.get(k).ls.push(O.matrix.clone())}
function part(g,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){O.position.set(x,y,z);O.scale.set(sx,sy,sz);O.rotation.set(rx,ry,rz,'YXZ');add(g,m)}
const box=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(cube,m,x,y,z,w,h,d,rx,ry,rz);
function beam(m,a,b,w=.12,depth=w){let A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);O.position.copy(A).add(B).multiplyScalar(.5);O.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());O.scale.set(w,v.length(),depth);add(cube,m)}
const sky=dome(T,tex),gnd=terrain(T,tex,tropical);scene.add(sky,gnd);const rainFilm=rainSurface(gnd.material,sky);
const ferns=[0,1].map(i=>new T.MeshLambertMaterial({map:tex('fern'+i),alphaTest:.36,side:T.DoubleSide}));
for(let m of ferns)m.userData.tiled=true;
for(let plant of understory()){
 const {x,z,h,k,angle}=plant;
 for(let i=0;i<2;i++)part(plane,ferns[k],x,h*.48,z,h*1.34,h,1,0,angle+i*Math.PI*.5)
}
function canv(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}function ct(c){let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const sc=canv(64),sh=sc.getContext('2d'),grad=sh.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#07100bb0');grad.addColorStop(.53,'#0d170d55');grad.addColorStop(1,'#0d170d00');sh.fillStyle=grad;sh.fillRect(0,0,64,64);const shadow=new T.MeshBasicMaterial({map:ct(sc),transparent:true,depthWrite:false});const ao=(x,z,w,d)=>part(plane,shadow,x,.018,z,w,d,1,-Math.PI/2);
const fronds=new T.MeshLambertMaterial({map:tex('bough'),alphaTest:.24,side:T.DoubleSide,color:0xe7edde}),bgFir=[0,1,2].map(i=>new T.MeshLambertMaterial({map:tex((tropical?'grove23-':'evergreen')+i),alphaTest:.21,side:T.DoubleSide,color:0xe9f5ed}));
const branch=new T.BufferGeometry();branch.setAttribute('position',new T.Float32BufferAttribute([-.33,0,0,.33,0,0,-.48,-.1,.45,.48,-.1,.45,-.22,-.20,.82,.22,-.20,.82,0,-.13,1],3));branch.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,.59,1,.59,.21,.2,.79,.2,.5,0],2));branch.setIndex([0,2,1,1,2,3,2,4,3,3,4,5,4,6,5]);branch.computeVertexNormals();
for(let m of [fronds,...bgFir])m.userData.tiled=true;
for(let tr of far){for(let u=0;u<2;u++)part(plane,bgFir[(tr.seed|0)%3],tr.x,tr.h/2,tr.z,tr.h*.53,tr.h,1,0,tr.seed+u*Math.PI/2)}
const amber=mat(0xffb747,null,{emissive:0xa8580c});
for(let t of trees){let rr=rng((t.seed*1000)|0),h=t.h;part(trunk,bark,t.x,h*(tropical?.29:.49),t.z,t.r,h*(tropical?.58:.98),t.r,0,rr()*TAU);ao(t.x,t.z,4,4.7);
if(t.hollow){
 for(let i=0;i<7;i++){
  const angle=(i+.65)*TAU/7;
  part(trunk,bark,t.x+Math.sin(angle)*.65,.43,t.z+Math.cos(angle)*.65,.19,1.35,.21,-.5,angle)
 }
}
if(t.hollow)for(let y of [1.67,1.84])part(cy,amber,t.x,y,t.z,.803,.075,.803);
// Crossed, cut-out crowns supply fine irregular branch tips behind
// real 3D trunks. Shorten the crown at marked hollows for a clear view.
if(tropical){
 const crown=bgFir[t.hollow?1:1+(Math.floor(t.seed)%2)];
 const base=t.hollow?2.27:0,H=(h-base)*.84;
 for(let i=0;i<2;i++)part(plane,crown,t.x,base+H*.49,t.z,H*(t.hollow?.67:.57),H,1,0,t.seed+i*Math.PI*.5);
 continue
}
if(t.hollow||trees.indexOf(t)<260){
 const lift=t.hollow?2.23:.12;
 for(let i=0;i<2;i++)part(plane,bgFir[(t.seed|0)%3],t.x,(h+lift)*.5,t.z,h*.51,h-lift,1,0,t.seed+i*Math.PI*.5)
}
if(!t.hollow&&trees.indexOf(t)>=260){for(let u=0;u<2;u++)part(plane,bgFir[(t.seed|0)%3],t.x,h*.5,t.z,h*.54,h,1,0,t.seed+u*Math.PI/2);continue}
let outer=Math.max(Math.abs(t.x),Math.abs(t.z))>42,wh=outer?(mobile?5:7):(mobile?8:10),count=outer?4:(mobile?5:6);for(let j=0;j<wh;j++){let f=j/(wh-1),y=t.hollow?3+(h-3)*f:h*(.24+.70*f),L=h*(.176*(1-f)**.68+.019);for(let k=0;k<count;k++){let l=L*(.78+rr()*.35),a=k/count*TAU+j*2.34+rr()*.48;part(branch,fronds,t.x,y+(rr()-.5)*.3,t.z,l*1.57,l*.95,l,.1*rr(),a,(rr()-.5)*.15)}}}
const windowLights=[];
function lightWash(x,y,z,width){
 const c=canv(96),ctx=c.getContext('2d'),glow=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [t,col] of [[0,'#fff8cb'],[.23,'#ffb7548f'],[.6,'#ff972318'],[1,'#ff8a1200']])glow.addColorStop(t,col);
 ctx.fillStyle=glow;ctx.fillRect(0,0,96,96);
 const mat=new T.SpriteMaterial({map:ct(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const halo=new T.Sprite(mat);halo.position.set(x,y,z);halo.scale.setScalar(width);scene.add(halo);windowLights.push(halo)
}
function window(x,y,z,w,h,angle=0){const c=Math.cos(angle),s=Math.sin(angle);box(pane,x,y,z,w,h,.07,0,angle);lightWash(x+.20*s,y,z+.20*c,w*1.92);for(let u=0;u<=4;u++){let dx=w*(u/4-.5);box(dark,x+c*dx+s*.06,y,z-s*dx+c*.06,.07,h+.08,.10,0,angle)}for(let j=-1;j<=1;j++)box(trim,x+.07*s,y+j*h/2,z+.07*c,w+.13,.075,.11,0,angle)}
function lamp(x,y,z){lightWash(x,y,z+.08,2.7);let l=new T.PointLight(0xffab63,12,10,1.6);l.position.set(x,y,z);scene.add(l);part(ball,pane,x,y,z,.12,.16,.12);box(iron,x,y+.15,z,.34,.08,.34)}
function sign(x,y,z,text,w){let c=canv(512,116),ctx=c.getContext('2d');ctx.fillStyle='#293a2a';ctx.fillRect(0,0,512,116);ctx.strokeStyle='#b6b080';ctx.lineWidth=3;ctx.strokeRect(6,6,500,104);ctx.fillStyle='#e5d7a6';ctx.font='bold 49px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,60,480);let m=new T.Mesh(new T.PlaneGeometry(w,w*116/512),new T.MeshLambertMaterial({map:ct(c)}));m.position.set(x,y,z);scene.add(m)}
const stucco=tropical?mat(0xefe9cc,tex('lime23',2,1)):wood;
if(tropical){
 roof.map=tex('tile23',3,1.3);roof.color.setHex(0xf6d9bc);roof.metalness=0;roof.bumpMap=roof.map;roof.bumpScale=.034;
 stucco.bumpMap=stucco.map;stucco.bumpScale=.02
}
for(let ci=0;ci<cabins.length;ci++){let {x,z,w,d,h}=cabins[ci],F=z+d/2,B=z-d/2,L=x-w/2,Rt=x+w/2;
if(tropical){
 box(stucco,x,h/2,B,w,h,.23);
 for(const s of [-1,1]){
  box(stucco,x+s*w/2,h/2,z,d,h,.23,0,Math.PI/2);
  box(stucco,x+s*(w/4+.5),h/2,F,w/2-1,h,.23);
  box(dark,x+s*(w/4+.5),.15,F+.13,w/2-1,.27,.04);
  for(let j=0;j<5;j++)box(dark,x+s*(w/4+.5)+.23*(j-2),h*.54,F+.22,.032,1.06,.046);
 }
 box(stucco,x,h/2+1.13,F,2,h-2.26,.23);
}else for(let j=0;j<h/.265;j++){let y=(j+.5)*.265,m=j%4?wood:old;box(m,x,y,B,w,.267,.23);for(let s of [-1,1]){box(m,x+s*w/2,y,z,d,.267,.23,0,Math.PI/2);if(y<2.26)box(m,x+s*(w/4+.5),y,F,w/2-1,.267,.23)}if(y>=2.26)box(m,x,y,F,w,.267,.23)}
box(old,x,.027,z,w-.2,.08,d-.2);for(let s of [-1,1])for(let t of [-1,1])box(trim,x+s*w/2,h*.5,z+t*d/2,.27,h+.13,.27);
let rise=ci?1.12:1.55,ang=Math.atan2(rise,d/2);for(let s of [-1,1]){box(roof,x,h+rise/2+.06,z+s*(d/4+.12),w+1,.17,(d/2+.52)/Math.cos(ang),s*ang);if(!tropical)for(let xx=L-.35;xx<Rt+.45;xx+=.72)beam(iron,[xx,h+rise+.16,z],[xx,h-.04,z+s*(d/2+.5)],.055);
for(let j=0;j<rise/.23;j++){let len=d*Math.max(0,1-(j+.5)*.23/rise);if(len)box(old,x+s*w/2,h+.1+j*.23,z,.2,.23,len)}
window(x+s*(w/4+.5),h*.54,F+.16,(w/2-1)*.58,1.06);box(trim,x+s*1.02,1.13,F+.10,.14,2.26,.31)}
window(Rt+.17,h*.55,z,d*.48,1.08,Math.PI/2);
if(ci>1)sign(x,2.79,F+.17,tropical?['','','RIVER HOUSE','FERRY OFFICE','THE GROVE','HILL HOUSE'][ci]:districtAt(x,z).toUpperCase(),2.55);if(!ci){sign(x,2.75,F+.17,tropical?'MONSOON VILLAGE':'BLACKPINE',2.05);if(!tropical)box(old,x+2.5,h+1.28,z-.7,.7,2.15,.82);lamp(x+1.38,2.22,F+.45)}ao(x,z,w+3,d+3)}
for(let s of [-1,1])for(let u of [-1,1]){box(old,18+s*2.82,2.15,-19+u*2.82,.34,4.3,.34);beam(trim,[18+s*2.7,.18,-19+u*2.8],[18-s*2.7,4.15,-19+u*2.8],.17);beam(trim,[18+s*2.8,.18,-19+u*2.7],[18+s*2.8,4.15,-19-u*2.7],.17)}
box(wood,18,4.19,-19,6.4,.22,6.4);ao(18,-19,8,8);for(let s of [-1,1]){box(old,18+s*2.65,4.84,-19,.2,1.08,5.45);window(18+s*2.68,6.08,-19,5.26,1.43,s*Math.PI/2);box(old,18+s*1.9,4.84,-16.35,1.5,1.08,.22);window(18+s*1.9,6.08,-16.24,1.53,1.43);box(trim,18+s*1.12,5.55,-16.3,.14,2.5,.21)}
box(old,18,4.85,-21.65,5.45,1.1,.2);window(18,6.08,-21.7,5.3,1.43,Math.PI);box(old,18,6.87,-19,5.9,.2,5.9);part(new T.ConeGeometry(5.02,1.3,4),roof,18,7.53,-19,1,1,1,0,Math.PI/4);box(iron,18.5,8.5,-19,.05,1.25,.05);
for(let j=0;j<24;j++){let z=-6.4-(j+.5)*9.4/24,y=4.3*(j+1)/24;box(wood,18,y-.075,z,2.85,.15,.42);if(j%4===0||j===23)for(let s of [-1,1])box(trim,18+s*1.47,y+.40,z,.105,.94,.105)}
for(let s of [-1,1]){beam(trim,[18+s*1.47,.83,-6.4],[18+s*1.47,5.14,-15.8],.135);beam(dark,[18+s*1.36,-.05,-6.4],[18+s*1.36,4.2,-15.8],.22)}lamp(19.18,6.35,-15.99);
const rockG=[];for(let j=0;j<4;j++){let g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.13*Math.sin(5*x+3*y+j)*Math.cos(3*z-4*y);p.setXYZ(i,x*f,y*f*(y>0?.91:1),z*f)}g.computeVertexNormals();rockG.push(g)}
rocks.forEach(([x,z,rr,h],i)=>{part(rockG[i%4],stone,x,h*.33,z,rr,h*.84,rr*.92,0,i);ao(x,z,rr*3,rr*2.7)});
for(let [x,z,w,d,h] of crates){box(wood,x,h/2,z,w,h,d);for(let s of [-1,1]){let zz=z+s*(d/2+.02);for(let xx of [x-w*.43,x+w*.43])box(trim,xx,h/2,zz,.1,h,.075);for(let yy of [.08,h-.08])box(trim,x,yy,zz,w,.10,.075);beam(trim,[x-w*.4,.15,zz],[x+w*.4,h-.15,zz],.105,.075)}ao(x,z,w*1.8,d*1.7)}
for(let [x,z,w,d,h] of piles){let rr=.275;for(let k=0;k<3;k++)for(let j=0;j<4-k;j++){let yy=.26+k*.455,zz=z+(j-(3-k)/2)*rr*2;part(cy,bark,x,yy,zz,rr,w,rr,0,0,Math.PI/2);for(let s of [-1,1])part(cy,end,x+s*(w/2+.018),yy,zz,rr*.87,.027,rr*.87,0,0,Math.PI/2)}ao(x,z,w*1.3,d*1.6)}
for(let [x,z] of barrels){part(cy,old,x,.55,z,.46,1.08,.46);for(let y of [.15,.53,.94])part(cy,iron,x,y,z,.477,.065,.477);ao(x,z,1.6,1.6)}
let grassC=canv(96),gc=grassC.getContext('2d');for(let j=0;j<85;j++){let x=38+R()*18,x1=8+R()*80,y1=7+R()*58;gc.strokeStyle='hsl('+(85+R()*27)+',22%,'+(30+R()*23)+'%)';gc.lineWidth=1.4+R()*1.5;gc.beginPath();gc.moveTo(x,94);gc.quadraticCurveTo(x+(x1-x)*.3,y1+6,x1,y1);gc.stroke()}let grass=new T.MeshLambertMaterial({map:ct(grassC),alphaTest:.23,side:T.DoubleSide});
grass.userData.tiled=true;
for(let j=0;j<(mobile?1050:1500);j++){let x=R()*168-84,z=R()*168-84;if(road(x,z)<1.65||height(x,z)>0||cabins.some(c=>Math.abs(x-c.x)<c.w/2+.3&&Math.abs(z-c.z)<c.d/2+.3))continue;let h=.27+R()*.61,a=R()*TAU;for(let u=0;u<2;u++)part(plane,grass,x,h*.47,z,h*1.55,h,1,0,a+u*1.57)}
for(let j=0;j<225;j++){let s=.04+R()*.13;part(rockG[j%4],stone,R()*166-83,s*.13,R()*166-83,s*1.3,s*.57,s,0,j)}
for(let s of [-1,1])for(let j=-84;j<=84;j+=6){for(let a of [0,1]){let x=a?84.5*s:j,z=a?j:84.5*s;box(old,x,.65,z,.16,1.3,.16);if(j<84)for(let y of [.43,.96])box(trim,x+(a?0:3),y,z+(a?3:0),a?.095:6,.115,a?6:.095)}}
const airTime={value:0,gust:{value:1}};
wind(fronds,airTime,.061,true);
for(const leaf of ferns)wind(leaf,airTime,.043);
for(const crown of bgFir)wind(crown,airTime,.009);
wind(grass,airTime,.069);
const glades=lightWells(T,scene);
const pollen=motes(T,scene,false);
const grassTiles=[];
for(let {g,m,ls} of groups.values()){let o=new T.InstancedMesh(g,m,ls.length);ls.forEach((v,i)=>o.setMatrixAt(i,v));o.castShadow=!mobile&&m!==shadow&&m!==grass&&!ferns.includes(m)&&!bgFir.includes(m);o.receiveShadow=m!==shadow&&!bgFir.includes(m);scene.add(o);if(m===grass)grassTiles.push(o)}
const headlamp=new T.SpotLight(0xffebc2,0,30,.47,.66,1.5);
scene.add(headlamp,headlamp.target);
const features19=fieldMeshes(T,scene);
const thrown=decoyMeshes(T,scene,false);
const props=createProps(T,scene,cabins,shelters),avatars=new Map();let mode='',W=0,H=0,lastQuality=null;
function lightMode(v){if(mode===v)return;mode=v;let d=v==='day';sky.setDay(d);for(const halo of windowLights)halo.material.opacity=d?.13:.51;pane.emissiveIntensity=d?.25:1.1;hemi.color.setHex(d?0xcfedff:0xb5cee4);hemi.groundColor.setHex(d?0x8c9172:0x626454);hemi.intensity=d?1.98:1.12;sun.color.setHex(d?0xffd49a:0xa6c1ec);sun.intensity=d?2.30:.90;sun.position.set(-29,25,-41);r.toneMappingExposure=d?1.12:1.03;scene.fog.color.setHex(d?0xb1bbba:0x455f75);scene.fog.density=tropical?(d?.022:.027):d?.014:.02;
if(tropical){sun.intensity=d?1.02:.47;hemi.intensity=d?2.24:1.21;sun.color.setHex(0xc6e6ef);scene.fog.color.setHex(d?0x819997:0x435764)}r.shadowMap.needsUpdate=true}
function avatar(v,dt,local,opt,dist=0){let a=avatars.get(v.id);if(!a){let model=createAvatar(T,v.appearance||{}),sm=new T.Mesh(plane,shadow);sm.rotation.x=-Math.PI/2;sm.scale.set(1.05,.85,1);scene.add(model.root,sm);a={model,sm,first:true,style:'',time:0};avatars.set(v.id,a)}let signature=JSON.stringify(v.appearance||{});if(signature!==a.style){a.model.setAppearance(v.appearance||{});a.style=signature}let g=a.model.root,sp=Math.hypot(v.vx||0,v.vz||0),b=local||a.first?1:1-Math.exp(-dt*10);g.visible=true;
if(a.first||Math.hypot(v.x-g.position.x,v.z-g.position.z)>10)b=1;let y=v.y??height(v.x,v.z);g.position.x+=(v.x-g.position.x)*b;g.position.z+=(v.z-g.position.z)*b;g.position.y+=(y-g.position.y)*b;let heading=Number.isFinite(v.face)?v.face:sp>.15?Math.atan2(-v.vx,-v.vz):(v.yaw||0);g.rotation.y+=Math.atan2(Math.sin(heading-g.rotation.y),Math.cos(heading-g.rotation.y))*(a.first?1:1-Math.exp(-dt*15));a.first=false;a.time+=dt;let ground=height(g.position.x,g.position.z);a.model.update({glance:local?v.yaw-g.rotation.y:0,turn:Math.atan2(Math.sin(heading-g.rotation.y),Math.cos(heading-g.rotation.y)),pitch:v.pitch,speed:sp,crouch:!!v.crouch,air:v.ground===false,time:a.time,dt,climb:v.climb,crawl:v.crawl,vault:v.vy>5.8||v.vault,emote:v.emote});if(dist<11&&(local||opt.quality!=='smooth')){
 a.cast??=actorShadow(T,scene,a.model);a.cast.update(v,opt,null,local)
}else if(a.cast)a.cast.mesh.visible=false;
a.sm.visible=true;a.sm.position.set(g.position.x,Math.min(y,Math.max(ground,v.ground!==false?y:ground))+.018,g.position.z)}
return {engine:'WebGL',canvas,draw(p,others,dt,opt={}){let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const ratio=budget(w,h,dt,opt.quality,devicePixelRatio||1);
if(r.getPixelRatio()!==ratio)r.setPixelRatio(ratio);
if(lastQuality!==opt.quality){
 lastQuality=opt.quality;
 for(let mesh of grassTiles)mesh.visible=opt.quality!=='smooth';
 r.shadowMap.enabled=!mobile&&opt.quality!=='smooth';r.shadowMap.needsUpdate=true
}
if(w!==W||h!==H){W=w;H=h;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}let mask=opt.doors??allOpen;lightMode(opt.light||'night');if(props.update(mask,dt))r.shadowMap.needsUpdate=true;
let y=(p.y??height(p.x,p.z))+(p.crouch?.91:1.62),camPos={x:p.x,y,z:p.z,show:false},yaw=p.yaw||0,pitch=p.pitch||0;const inside=p.slot&&shelterView(p);if(inside||opt.third===false||opt.zoom)rig(null);if(inside){camPos=shelterView(p);yaw=camPos.yaw;pitch=camPos.pitch}else if(opt.third!==false&&!opt.zoom){camPos=rig(p,mask,dt,opt.fieldProps);pitch-=.09}
pitch+=opt.sway?.pitch||0;opt.camera={...camPos,pitch,yaw};cam.position.set(camPos.x,camPos.y,camPos.z);sky.position.copy(cam.position);
const rain=opt.wetness||0,day=opt.light==='day';
 rainFilm(rain,dt);
 sky.material.color.setRGB(1-rain*.46,1-rain*.36,1-rain*.26);
 sun.intensity=(tropical?(day?1.02:.47):(day?2.30:.90))*(1-rain*.56);
 scene.fog.density=(tropical?(day?.022:.027):(day?.014:.02))+rain*.007;
 roof.roughness=.63-.34*rain;bark.roughness=.91-.31*rain;
 airTime.value=performance.now()*.001;airTime.gust.value=1+3*(opt.wind||0);
glades(camPos,yaw,opt.light==="day",opt.quality==="smooth");pollen.update(camPos,opt);cam.rotation.set(pitch,yaw,0,'YXZ');
let fov=opt.camera.fov=viewFov(opt);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
headlamp.intensity=opt.lamp?125:0;
if(opt.lamp){headlamp.position.set(p.x,y,p.z);headlamp.target.position.set(p.x-Math.sin(yaw)*10,y+Math.sin(pitch-.09)*10,p.z-Math.cos(yaw)*10)}
let seen=new Set();if(camPos.show&&p.id&&!inside&&!p.tarp){avatar(p,dt,true,opt);seen.add(p.id)}for(let v of others){if(!Number.isFinite(v.x)||v.tarp||v.slot||v.found||seen.has(v.id)||Math.hypot(v.x-p.x,v.z-p.z)>75)continue;avatar(v,dt,false,opt,Math.hypot(v.x-p.x,v.z-p.z));seen.add(v.id)}for(let [id,a] of avatars){if(!seen.has(id)){a.model.root.visible=false;a.sm.visible=false;if(a.cast)a.cast.mesh.visible=false}}features19.draw(opt.fieldProps);thrown.draw(opt.decoys);r.render(scene,cam)},dispose(){features19.dispose();thrown.dispose();pollen.dispose();sky.release();gnd.material.aoMap.dispose();props.dispose();for(let a of avatars.values()){a.cast?.dispose();a.model.dispose()}scene.traverse(n=>{if(n.isInstancedMesh)n.dispose();n.geometry?.dispose?.();if(n.material){for(let m of Array.isArray(n.material)?n.material:[n.material]){m.map?.dispose();m.dispose?.()}}});r.dispose();canvas.remove()}}}
function studio(host,appearance){let canvas=document.createElement('canvas'),rend;try{let gl=canvas.getContext('webgl2',{alpha:true,antialias:true});if(!gl)return softwarePreview(host,appearance);rend=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})}catch{return softwarePreview(host,appearance)}host.replaceChildren(canvas);rend.setPixelRatio(Math.min(1.5,devicePixelRatio||1));rend.outputColorSpace=T.SRGBColorSpace;rend.toneMapping=T.ACESFilmicToneMapping;rend.toneMappingExposure=1.09;let scene=new T.Scene(),cam=new T.PerspectiveCamera(31,1,.08,18);cam.position.set(0,1.00,3.65);cam.lookAt(0,.92,0);scene.add(new T.HemisphereLight(0xe4f1ff,0xa69272,2.2));let l=new T.DirectionalLight(0xffe7c7,2.2);l.position.set(-3,4,5);scene.add(l);
 const edge=new T.DirectionalLight(0xffdeb1,1.85);edge.position.set(3,3,-4);scene.add(edge);
 let mode='face';
 let a=createAvatar(T,appearance);a.root.rotation.y=Math.PI-.22;scene.add(a.root);let t=0,af=0,prev=performance.now(),angle=0;function draw(now){if(!host.isConnected)return;let dt=Math.min(.06,(now-prev)/1000);prev=now;t+=dt;let w=host.clientWidth,h=host.clientHeight;rend.setSize(w,h,false);cam.aspect=w/Math.max(1,h);
 const close=mode==='face',pack=mode==='pack',center=close?1.606:pack?1.231:.902;
 cam.position.set(0,center+(close?.017:.055),close?Math.max(.81,.54/cam.aspect):pack?Math.max(1.97,1.39/cam.aspect):Math.max(3.57,1.56/cam.aspect));
 cam.lookAt(0,center,0);cam.updateProjectionMatrix();
 a.root.rotation.y=(pack?.14:Math.PI-.11)+angle+Math.sin(t*.32)*.042;a.update({speed:0,crouch:false,air:false,dt,time:t,emote:0});rend.render(scene,cam);af=requestAnimationFrame(draw)}af=requestAnimationFrame(draw);return {setAppearance:v=>a.setAppearance(v),focus:view=>{mode=view;angle=0},turn:d=>angle+=d,dispose(){cancelAnimationFrame(af);a.dispose();rend.dispose();rend.forceContextLoss();canvas.remove()}}}

export function mirrorModel(){
 const h=softwareHiker({},196);let last=0;
 return {paint(p,c){
  if(performance.now()-last>80){h.setAppearance(p.appearance);h.paint(Math.PI*2-(p.face??p.yaw)-c.yaw,{dt:.08,crouch:p.crouch,speed:Math.hypot(p.vx||0,p.vz||0)});last=performance.now()}
  return h.canvas
 },dispose:h.dispose}
}
export function characterPreview(host,appearance){
 const api=studio(host,appearance);let drag;
 host.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  drag={x:e.clientX,id:e.pointerId};host.setPointerCapture(e.pointerId)
 };
 host.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  api.turn((e.clientX-drag.x)*4.2/host.clientWidth);drag.x=e.clientX
 };
 host.onlostpointercapture=host.onpointercancel=host.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null};
 api.focus(host.parentElement.querySelector('[data-shot][aria-pressed=true]')?.dataset.shot||'face');
 return api
}
