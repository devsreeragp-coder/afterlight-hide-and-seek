// The same projectile positions drive the full 3D and software renderers.
export function decoyMeshes(T,scene,coin){
 const shape=coin?new T.CylinderGeometry(.083,.083,.018,20):new T.IcosahedronGeometry(.115,1);
 const material=new T.MeshStandardMaterial({color:coin?0xf9c868:0x996344,metalness:coin?.55:0,roughness:coin?.32:.95,flatShading:!coin});
 const pool=[];
 return {draw(points=[]){
  for(let i=0;i<Math.max(points.length,pool.length);i++){
   let mesh=pool[i],p=points[i];
   if(!mesh){mesh=new T.Mesh(shape,material);if(!coin)mesh.scale.set(.78,1.35,.78);scene.add(mesh);pool.push(mesh)}
   mesh.visible=!!p;
   if(p){mesh.position.set(p.x,p.y,p.z);mesh.rotation.set(p.spin,0,p.spin*.39)}
  }
 },dispose(){for(const mesh of pool)scene.remove(mesh);shape.dispose();material.dispose()}}
}
export function drawDecoy(g,x,y,r,spin,coin){
 g.save();g.translate(x,y);g.rotate(spin*.39);
 const width=Math.max(1,r*(coin?.35+.65*Math.abs(Math.cos(spin)):.75));
 g.beginPath();g.ellipse(0,0,width,r,0,0,Math.PI*2);g.fillStyle=coin?'#edbc5e':'#986647';g.fill();
 g.strokeStyle=coin?'#ffde96':'#533927';g.lineWidth=Math.max(.7,r*.16);g.stroke();
 g.beginPath();g.moveTo(-width*.5,0);g.lineTo(width*.5,-r*.22);g.stroke();g.restore()
}
