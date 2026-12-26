import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {renderClock,cameraRig} from '../game/frame.mjs';
import {solid} from '../game/physics.mjs';
import {houseOpen} from '../game/ashwick.mjs';
import {nearFaces,detailedProps} from '../game/v19-art.mjs';
import {createAvatar} from '../game/avatar.mjs';
import {groundShade} from '../game/realism.mjs';

test('display stalls allow timed frames and display recovery suppresses duplicates',()=>{
 const times=[],tick=renderClock(t=>times.push(t));
 tick(0,true,true);tick(32,false,true);tick(155,false,true);tick(157,true,true);
 tick(174,true,true);tick(213,false,true);tick(444,false,false);tick(511,true,false);
 assert.deepEqual(times,[0,155,174]);
});

test('both shoulder positions clear the hall walls through a full orbit',()=>{
 for(const shoulder of [-.63,0,.63]){
  const rig=cameraRig(),p={id:1,x:200,z:0,y:0,yaw:0,shoulder};
  assert.ok(Math.abs(rig(p,houseOpen,.016).x-p.x-shoulder)<.001);
  for(let i=0;i<=120;i++){
   const c=rig({...p,x:202.12,yaw:i*Math.PI/60},houseOpen,.016);
   assert.ok(!solid(c.x,c.z,c.y-.075,.15,houseOpen,.105,false));
  }
 }
});

test('close props project into depth, clip at the camera and disappear behind it',()=>{
 for(const kind of detailedProps){
  const at=z=>nearFaces({kind,x:0,z:0,y:0,angle:.43},{x:0,z,yaw:0},1.6,300,200,600,true);
  assert.ok(new Set(at(6).map(f=>f.d)).size>1,kind);
  for(const f of at(.25))assert.ok(f.pts.length>=3&&f.pts.flat().every(Number.isFinite),kind);
  assert.equal(at(-25).length,0);
 }
});

test('the head follows a look across the yaw wrap without a full spin',()=>{
 const a=createAvatar(T),head=a.root.children[0].skeleton.bones[4];
 for(const sign of [-1,1]){
  for(let i=0;i<8;i++)a.update({dt:.08,glance:sign*(.76-2*Math.PI)});
  assert.ok(head.rotation.y*sign>.22&&Math.abs(head.rotation.y)<.6);
 }
 a.dispose()
});

test('shadows follow the skeleton and disappear when airborne',()=>{
 const a=createAvatar(T),bones=a.root.children[0].skeleton.bones,lines=[];
 const ctx=new Proxy({lineTo:(...xy)=>lines.push(xy)},{get:(o,k)=>o[k]||(()=>{})});
 function render(ground){
  a.update({speed:4,dt:.1});a.root.updateMatrixWorld(true);
  groundShade(ctx,bones,{x:200,z:1,y:0,ground},0,{x:200,y:2,z:4,yaw:0},300,200,600,{light:'day'},[{x:201,z:2}]);
  return lines.splice(0)
 }
 const first=render(true);
 assert.ok(first.length>4&&first.flat().every(Number.isFinite));
 assert.notDeepEqual(render(true),first);assert.deepEqual(render(false),[]);a.dispose()
});
