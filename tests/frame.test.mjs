import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraRig,displayPose,qualityName,resolution} from '../game/frame.mjs';
import {DT,motion,resetMotion,safeCamera,solid} from '../game/physics.mjs';
import {houseOpen} from '../game/ashwick.mjs';
import {allOpen} from '../game/world.mjs';
const make=(x,z)=>({x,z,id:'p',crouch:false,yaw:0,...resetMotion(x,z)});
test('a fast display receives distinct intermediate positions without changing the physics pose',()=>{
 for(let [x,z,mask] of [[200,7,houseOpen],[0,10,allOpen]]){
  let p=make(x,z);
  for(let i=1;i<=15;i++)motion(p,[i,0,-100,2],mask);
  const before={...p};
  motion(p,[16,0,-100,2],mask);
  const current={...p},half=displayPose(p,before,DT/2,mask);
  assert.ok(Math.abs(half.z-(before.z+p.z)*.5)<1e-7);
  assert.deepEqual(p,current);
  assert.equal(displayPose({...p,slot:'hidden'},before,0,mask).z,p.z);
  assert.equal(displayPose({...p,x:p.x+64},before,0,mask).x,p.x+64);
 }
});
test('camera responds immediately to a wall and extends gradually into a clear hall',()=>{
 const p=make(202.12,0),rig=cameraRig();
 const clear=rig(p,houseOpen,.016);
 const side=rig({...p,yaw:Math.PI/2},houseOpen,.016);
 assert.ok(side.x<202.7&&!side.show);
 const back=rig(p,houseOpen,.016);
 assert.ok(back.z>p.z&&back.z<clear.z*.45);
 for(let i=0;i<65;i++){
  let c=rig(p,houseOpen,.016);
  assert.ok(!solid(c.x,c.z,c.y-.075,.15,houseOpen,.105,false));
 }
 assert.equal(rig(p,houseOpen,.016).z,safeCamera(p,houseOpen).z);
});
test('Smooth limits pixel work in both renderers and ignores isolated frame spikes',()=>{
 assert.equal(qualityName(null,true),'smooth');assert.equal(qualityName('auto',true),'auto');
 for(let soft of [true,false]){
  const adapt=resolution(soft),get=(dt,q)=>adapt(1600,900,dt,q,3);
  const detail=get(.016,'detail'),smooth=get(.016,'smooth');
  assert.ok(smooth<detail);assert.equal(get(.093,'smooth'),smooth);
  for(let i=0;i<45;i++)get(.05,'smooth');
  const slow=get(.05,'smooth');assert.ok(slow<smooth);
  // Allow the mixed sample to finish, then collect two full fast samples.
  for(let i=0;i<360;i++)get(.016,'smooth');
  const fast=get(.016,'smooth');assert.ok(fast>slow&&fast<=smooth)
 }
});
