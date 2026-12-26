import {trees,rng,cabins} from './world.mjs';
import {paths,road} from './trails.mjs';

// The sky and ground textures use the same bearing as the directional light.
// Use an explicit seam behind the northern starting view.
export function dome(T,tex){
 const points=[],uv=[],ids=[];
 for(let y=0;y<=24;y++){
  const f=y/24,h=f*(Math.PI/2+.25)-.25;
  for(let x=0;x<=96;x++){
   const a=(x/96-.5)*Math.PI*2,i=y*97+x;
   points.push(260*Math.sin(a)*Math.cos(h),260*Math.sin(h),-260*Math.cos(a)*Math.cos(h));
   uv.push(x/96,f);
   if(x&&y)ids.push(i-98,i-1,i,i,i-97,i-98)
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);
 const skies=['night','day'].map(name=>{const t=tex('sky-'+name);t.wrapT=T.ClampToEdgeWrapping;return t});
 const sky=new T.Mesh(geo,new T.MeshBasicMaterial({map:skies[0],side:T.DoubleSide,fog:false,toneMapped:false,depthWrite:false}));
 sky.renderOrder=-100;
 sky.setDay=d=>{sky.material.map=skies[Number(d)]};
 sky.release=()=>skies.forEach(t=>t.dispose());
 return sky;
}

// A static canopy light map is shared by both renderers. Hardware retains
// high-frequency normal and albedo detail even inches above the trail.
export function terrain(T,tex,tropical=false){
 const geo=new T.PlaneGeometry(340,340,108,108);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,uv=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),out=Math.max(Math.abs(x),Math.abs(z))-87;
  if(out>0)pos.setY(i,out*(.09+.065*Math.sin(x*.24+z*.14)));
  uv.push(Math.max(0,Math.min(1,.5+x/192)),Math.max(0,Math.min(1,.5-z/192)));
 }
 geo.setAttribute('uv1',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 const soil=tex(tropical?'laterite23':'litter23',90,90),canopy=tex('canopy');canopy.channel=1;
 canopy.wrapS=canopy.wrapT=T.ClampToEdgeWrapping;
 const mat=new T.MeshStandardMaterial({map:soil,bumpMap:soil,bumpScale:tropical?.017:.025,roughness:tropical?.46:.94,aoMap:canopy,aoMapIntensity:0});
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n diffuseColor.rgb *= vec3(1.36,1.78,1.95) * pow(max(texture2D(aoMap, vAoMapUv).rgb,vec3(.008)),vec3(.55));');
 };
 if(tropical){
  const compile=mat.onBeforeCompile;
  mat.onBeforeCompile=shader=>{
   compile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('1.36,1.78,1.95','1.58,1.65,1.41')
  }
 }
 const ground=new T.Mesh(geo,mat);ground.position.y=-.028;
 return ground;
}

export function understory(){
 const rand=rng(77),out=[];
 for(const t of trees){
  for(let j=0;j<4;j++){
   const a=rand()*6.283,r=t.r+.34+rand()*1.85,x=t.x+r*Math.cos(a),z=t.z+r*Math.sin(a);
   if(t.hollow&&z>t.z&&Math.abs(t.x-x)<1.02||road(x,z)<1.32)continue;
   if(cabins.some(c=>Math.abs(x-c.x)<c.w*.5+.32&&Math.abs(z-c.z)<c.d*.5+.32))continue;
   out.push({x,z,h:.27+rand()*.52,angle:a,k:j%2})
  }
 }
 // Loose banks of young ferns where disturbed earth meets the forest.
 for(const [[x,z],[X,Z]] of paths){
  const L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L;
  for(let a=0;a<L;a+=1.1+rand()*2.25){
   const side=rand()>.5?1:-1;
   for(let i=0;i<4;i++){
    const t=a+rand()*1.38,r=side*(1.38+rand()*1.2),px=x+t*dx+r*dz,pz=z+t*dz-r*dx;
    if(road(px,pz)<1.32||cabins.some(b=>Math.abs(px-b.x)<b.w/2+.5&&Math.abs(pz-b.z)<b.d/2+.5))continue;
    if(trees.some(b=>b.hollow&&Math.abs(px-b.x)<1.2&&Math.abs(pz-b.z)<2))continue;
    out.push({x:px,z:pz,h:.16+.29*rand(),angle:rand()*6.283,k:i%2})
   }
  }
 }
 return out
}
