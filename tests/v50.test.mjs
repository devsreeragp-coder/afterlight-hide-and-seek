import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {rooms,houseDoors,houseOpen} from '../game/ashwick.mjs';
import {hingePose,shoulderMotion,stride} from '../game/realism.mjs';
import {bootProfile} from '../game/audio.mjs';
import {faceBatches,polishedFloor,rainSurface} from '../game/surface-light.mjs';
import {terrain} from '../game/landscape.mjs';
import {qualityName} from '../game/frame.mjs';

test('both ends of every swinging door agree with its collision box',()=>{
 for(const r of rooms)for(const a of [0,1]){
  const p=hingePose(r,a),box=houseDoors(a?houseOpen:0)[r.i];
  assert.ok(Math.hypot(p.x-box.x,p.z-box.z)<1e-6);
  assert.ok(Math.abs(Math.cos(p.yaw)-a)<1e-6);
  for(const angle of [.22,.37,.68]){
   const mid=hingePose(r,angle);
   assert.ok(Math.abs(Math.hypot(mid.x-r.doorX,mid.z-r.z-1.1)-1.1)<1e-6)
  }
 }
});
test('shoe sound and room response depend on position, rain and obstruction',()=>{
 for(const [x,z,venue,wet,material] of [[0,12,'forest',false,'soil'],[0,12,'kerala',true,'mud'],[4,-16,'forest',true,'wood'],[200,4,'haunted',false,'carpet'],[264,1,'school',false,'carpet'],[328,1,'mall',false,'tile'],[200,1,'hospital',false,'tile'],[200,1,'railway',false,'tile']]){
  const profile=bootProfile(x,z,venue,wet),behind=bootProfile(x,z,venue,wet,true);
  assert.equal(profile.surface,material);assert.ok(profile.cutoff>behind.cutoff&&profile.gain>behind.gain)
 }
 assert.ok(stride(6.55)>stride(2.15)&&stride(2.15)>stride(1.28,true))
});
test('sprint view is bounded, preserves motion data and respects reduced motion',()=>{
 const view=shoulderMotion(),p=Object.freeze({id:'p',vx:6.55,ground:true});
 const a=view(p,.08,{});assert.ok(a.fov>0&&a.fov<=3.5);
 assert.deepEqual(view(p,.08,{},true),{pitch:0,fov:0});
 assert.deepEqual(view(p,.08,{zoom:true}),{pitch:0,fov:0});
 assert.equal(qualityName('lite',true),'lite')
});
test('surface batching preserves all six planes and world space dimensions',()=>{
 const keys=['a','b','c','d','e','f'];
 const list=faceBatches(T,[{keys,items:[new T.Matrix4().makeScale(4,6,8).setPosition(20,10,30)]}]);
 for(const [i,[key,items]] of [...list].entries()){
  const expected=[[22,10,30],[18,10,30],[20,13,30],[20,7,30],[20,10,34],[20,10,26]][i];
  assert.equal(key,keys[i]);assert.deepEqual(new T.Vector3().setFromMatrixPosition(items[0]).toArray(),expected)
 }
});
test('rain wets faster than it dries and sky reflection follows day changes',()=>{
 for(const tropical of [true,false]){
  const {material}=terrain(T,()=>new T.Texture(),tropical),sky={material:{map:1}};
  const rain=rainSurface(material,sky),shader={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);rain(1,2);
  const u=shader.uniforms,wet=u.water.value;assert.ok(wet>.8);
  sky.material.map=2;rain(0,1);assert.ok(u.water.value<wet&&u.water.value>.7);assert.equal(u.skyMap.value,2);
  assert.ok(shader.fragmentShader.includes('texture2D(aoMap, vAoMapUv)')&&shader.fragmentShader.includes('texture2D(skyMap,mirrorUV)'));
  polishedFloor(shader,'school');assert.ok(shader.fragmentShader.includes('float groove'))
 }
});
