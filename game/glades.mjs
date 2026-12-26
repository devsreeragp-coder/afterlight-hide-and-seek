import {trees,cabins,rocks,rng} from './world.mjs';

// Coordinates match the ground light texture, including its 12 m border.
// Bake diffuse contact and longer north-west sun shadows once on low end GPUs.
export function castShade(g){
 const unit=1024/192;
 g.save();g.setTransform(unit,0,0,unit,512,512);
 function shade(x,z,w,d,a){
  g.save();g.translate(x,z);g.rotate(-.615);g.scale(w,d);
  const p=g.createRadialGradient(0,0,0,0,0,1);
  p.addColorStop(0,'rgba(14,22,31,'+a+')');p.addColorStop(.55,'rgba(21,32,42,'+a*.61+')');p.addColorStop(1,'#192e3700');
  g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(const {x,z,h,r} of trees){
  shade(x,z,r*3.5,r*4.3,.63);
  shade(x+h*.31,z+h*.44,r*2.9,h*.75,.38);
  shade(x+h*.67,z+h*.96,h*.18,h*.72,.38)
 }
 for(const [x,z,r] of rocks)shade(x+r*.26,z+r*.48,r*1.46,r*1.94,.76);
 for(const {x,z,w,d} of cabins){
  shade(x+1,z+1,w*.8,d*.91,.56);
  for(const sign of [-1,1]){
   const X=x+sign*(w/4+.5),Z=z+d*.5+.18;
   const p=g.createRadialGradient(X,Z,0,X,Z,3.1);
   p.addColorStop(0,'#ffbd639a');p.addColorStop(1,'#ffad3b00');
   g.fillStyle=p;g.fillRect(X-3.1,Z,6.2,3.1)
  }
 }
 g.restore()
}

// Feathered shafts over clearings. The base stays fixed while the projected
// angle changes with the view. Occlusion comes from scene depth or painter order.
export const openings=[[-4,4,6],[6,-5,4],[-13,-12,5],[14,11,5],[-9,19,7],[3,-25,6]];
const rand=rng(886);
for(let i=0;i<92;i++){
 const x=rand()*152-76,z=rand()*152-76;
 if(Math.hypot(x,z)<24||cabins.some(b=>Math.abs(b.x-x)<11&&Math.abs(b.z-z)<10))continue;
 openings.push([x,z,4+rand()*5])
}
export function scatter(){
 const c=document.createElement('canvas');c.width=256;c.height=384;
 const g=c.getContext('2d');
 for(const [x,w,a] of [[128,127,.35],[99,33,.31],[151,63,.42],[184,16,.21],[54,9,.16]]){
  const beam=g.createLinearGradient(x-w,0,x+w,0);
  beam.addColorStop(0,'#ffffff00');beam.addColorStop(.5,'rgba(255,255,255,'+a+')');beam.addColorStop(1,'#ffffff00');
  g.fillStyle=beam;g.fillRect(x-w,0,2*w,384)
 }
 g.globalCompositeOperation='destination-in';
 const f=g.createLinearGradient(0,0,0,384);
 for(const [t,a] of [[0,0],[.22,.78],[.64,1],[.9,.6],[1,0]])f.addColorStop(t,'rgba(255,255,255,'+a+')');
 g.fillStyle=f;g.fillRect(0,0,256,384);g.globalCompositeOperation='source-over';
 return c
}
export function shaftLight(yaw,day){
 return (day?.29:.115)*(.33+.67*Math.max(0,Math.cos(yaw-.615))**2)
}
export function lightWells(T,scene){
 const geo=new T.PlaneGeometry(1,1),material=new T.MeshBasicMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,map:new T.CanvasTexture(scatter()),side:T.DoubleSide,toneMapped:false,fog:false
 });
 const mesh=new T.InstancedMesh(geo,material,openings.length),m=new T.Matrix4();
 mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
 return (pos,yaw,day,small)=>{
  const co=Math.cos(yaw),si=Math.sin(yaw);
  let n=0;
  for(const [x,z,h] of openings){
   const d=-(x-pos.x)*si-(z-pos.z)*co;
   if(d<2||d>(small?26:42)||Math.abs((x-pos.x)*co-(z-pos.z)*si)>d*2+10)continue;
   const w=h*.92;
   m.set(co*w,-h*.86,si,x-h*.43, 0,h,0,h*.5, -si*w,-h*1.22,co,z-h*.61, 0,0,0,1);
   mesh.setMatrixAt(n++,m)
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  material.color.setHex(day?0xffe0ab:0x94bff4);material.opacity=shaftLight(yaw,day)
 }
}
