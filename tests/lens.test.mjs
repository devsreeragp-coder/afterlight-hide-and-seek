import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tiltInput,projector,scanLens,trimToRoom} from '../game/lens.mjs';
import {cameraRig} from '../game/frame.mjs';
import {mapProps} from '../game/field-layout.mjs';
import {houseOpen} from '../game/ashwick.mjs';
import {safeCamera} from '../game/physics.mjs';

function close(a,b){assert.ok(Math.abs(a-b)<1e-6)}
test('software scene and reflections match the Three.js camera in both orientations',()=>{
 for(const [w,h] of [[390,844],[1440,900]])for(const fov of [23,68,71.5])for(const pitch of [-.67,-.09,0,.4,.68]){
  const c={x:7,y:2,z:-3,pitch,yaw:-.86,fov},t=new T.PerspectiveCamera(fov,w/h,.055,100);
  t.position.set(c.x,c.y,c.z);t.rotation.set(pitch,c.yaw,0,'YXZ');t.updateMatrixWorld();
  const project=projector(c,w,h),lens=scanLens(w,h,pitch,fov);
  for(let y=0;y<=h;y+=h/8)for(const x of [0,w*.5,w]){
   const world=new T.Vector3(2*x/w-1,1-2*y/h,.9).unproject(t);
   const pt=project(...world.toArray());close(pt[0],x);close(pt[1],y);
   const row=lens.row(y),dx=world.x-c.x,dz=world.z-c.z;
   const d=-Math.sin(c.yaw)*dx-Math.cos(c.yaw)*dz;
   close(row.y,lens.mid-lens.fl*(world.y-c.y)/d);
   close(w*.5+(x/w-.5)*row.width,w*.5+lens.fl*(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))/d);
   assert.ok(row.width<=w+.0001&&row.y>=-.0001&&row.y<=h+.0001)
  }
 }
});
test('the camera can slide along the wall without losing the hiker',()=>{
 const p={id:5,x:202.35,z:0,y:0,yaw:0,shoulder:.63},rig=cameraRig();
 assert.ok(safeCamera(p,houseOpen).range<.5);
 const view=rig(p,houseOpen,1/60);
 assert.ok(view.show&&view.x<202.61);close(view.z,3.15);
 p.x=201.4;
 const first=rig(p,houseOpen,1/60);
 assert.ok(first.x<p.x+.63);
 for(let i=0;i<60;i++)rig(p,houseOpen,1/60);
 close(rig(p,houseOpen,1/60).x,p.x+.63)
});
test('moving wardrobes and cars obstruct the arm while a low box clears it',()=>{
 for(const obj of mapProps('forest',1).filter(o=>o.movable)){
  const p={x:obj.x,y:0,z:obj.z-obj.d/2-.75,yaw:0,shoulder:0};
  const view=cameraRig()(p,undefined,1/60,[obj]);
  if(obj.kind==='crate')close(view.z,p.z+3.15);
  else assert.ok(view.z<obj.z-obj.d/2&&!view.show)
 }
});
test('a doorway clips only the blocked parts of a character',()=>{
 const runs=[],depth=new Float32Array([1,1,4,4,1,4,4,1]);
 const ctx={beginPath(){},save(){},clip(){},rect(...xy){runs.push(xy)}};
 assert.ok(trimToRoom(ctx,depth,4,2,3,-1,0,5,2));
 assert.deepEqual(runs,[[2,0,2,1],[1,1,2,1]]);
 assert.equal(trimToRoom(ctx,depth,4,2,5,0,0,4,2),false)
});
test('reverse tilt responds immediately at the software view limits and after zoom',()=>{
 for(const side of [-1,1]){
  const edge=tiltInput(0,side*2,true,true,false);
  const zoom=tiltInput(0,side*2,true,true,true);
  assert.ok(Math.abs(zoom)>Math.abs(edge));
  close(tiltInput(zoom,-side*.02,true,true,false),edge-side*.02);
  close(tiltInput(edge,-side*.02,true,true,false),edge-side*.02)
 }
 close(tiltInput(0,1.16,false,true,false),1.16)
});
