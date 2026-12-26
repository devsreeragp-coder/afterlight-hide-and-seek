import {rng} from './world.mjs';

// Local volumes wrap in world coordinates. Camera movement causes parallax,
// and the alpha goes to zero before a particle reaches the wrap boundary.
export function drift(indoor){
 const rand=rng(indoor?1938:2026),span=indoor?11:23,half=span/2;
 const seeds=Array.from({length:indoor?165:245},()=>[rand()*span,rand()*span,rand(),rand()*Math.PI*2]);
 const wrap=v=>v-span*Math.floor(v/span+.5);
 return function sample(cam,time,quality,emit){
  const count=quality==='smooth'?Math.floor(seeds.length*.38):seeds.length;
  for(let i=0;i<count;i++){
   const [x,z,phase,a]=seeds[i],speed=indoor?.035:.20;
   const dx=wrap(x-cam.x+time*speed+.26*Math.sin(a+time*.62)),dz=wrap(z-cam.z+.25*Math.cos(a+time*.73));
   const d2=dx*dx+dz*dz;
   if(d2>=half*half||d2<.34)continue;
   const y=phase-time*(indoor?.011:.027)*(.74+phase*.56),f=y-Math.floor(y);
   const h=(indoor?3.46:5.9)*f;
   const alpha=Math.max(0,Math.min(1,f*7,(1-f)*6,2-d2*2/(half*half)))*(.67+.32*Math.cos(a+time*.98));
   if(alpha>.02)emit(dx,h,dz,alpha)
  }
 }
}

export function motes(T,scene,inside){
 const advance=drift(inside),geo=new T.BufferGeometry();
 const positions=new T.BufferAttribute(new Float32Array(3*256),3),colors=new T.BufferAttribute(new Float32Array(3*256),3);
 geo.setAttribute('position',positions);geo.setAttribute('color',colors);
 const mat=new T.PointsMaterial({size:inside?.015:.024,transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending});
 const dust=new T.Points(geo,mat);dust.frustumCulled=false;scene.add(dust);
 return {update(cam,opt){
  let n=0;
  dust.visible=!opt.zoom;
  if(!dust.visible)return;
  mat.opacity=inside?.46:opt.light==='day'?.42:.26;
  advance(cam,performance.now()*.001,opt.quality,(x,y,z,a)=>{
   positions.setXYZ(n,x+cam.x,y,z+cam.z);colors.setXYZ(n++,a,a*.82,a*.48)
  });
  geo.setDrawRange(0,n);positions.needsUpdate=colors.needsUpdate=true
 },dispose(){dust.removeFromParent();mat.dispose();geo.dispose()}}
}
export function drift2D(indoor){
 const advance=drift(indoor);
 return function paint(g,w,h,p,eye,fl,mid,opt,depth){
  if(opt.zoom)return;
  const co=Math.cos(p.yaw),si=Math.sin(p.yaw);
  g.fillStyle=indoor?'#ffdea7':'#ffe2a0';
  advance(p,performance.now()*.001,opt.quality,(x,y,z,a)=>{
   const d=-x*si-z*co;if(d<.7)return;
   const X=w/2+(x*co-z*si)*fl/d,Y=mid+(eye-y)*fl/d;
   if(X<0||X>=w||Y<0||Y>=h||depth&&depth[(Y|0)*w+(X|0)]<d)return;
   const r=Math.min(2.7,fl*.015/d);
   g.globalAlpha=a*(indoor?.46:.35);g.fillRect(X,Y,r,r)
  });
  g.globalAlpha=1
 }
}

// Bend the outer branch tips, leaving the roots of the meshes fixed.
export function wind(material,uniform,strength,branch=false){
 material.customProgramCacheKey=()=>('wind'+strength+branch);
 material.onBeforeCompile=shader=>{
  shader.uniforms.airTime=uniform;shader.uniforms.gustStrength=uniform.gust||{value:1};
  shader.vertexShader='uniform float airTime; uniform float gustStrength;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #ifdef USE_INSTANCING
    vec3 basePoint=instanceMatrix[3].xyz;
    float phase=airTime*1.21+basePoint.x*.43+basePoint.z*.28;
    float exposed=${branch?'position.z':'uv.y'};
    transformed.x+=${strength.toFixed(4)}*exposed*exposed*gustStrength*(sin(phase)+.38*sin(phase*2.77));
   #endif
   #include <project_vertex>`)
 }
}
