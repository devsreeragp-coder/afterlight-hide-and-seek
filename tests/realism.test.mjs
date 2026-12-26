import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createAvatar} from '../game/avatar.mjs';
import {fixtures} from '../game/ashwick-light.mjs';
import {interiors} from '../game/ashwick-art.mjs';
import {center,houseOpen} from '../game/ashwick.mjs';
import {openings,shaftLight} from '../game/glades.mjs';
import {cabins,trees} from '../game/world.mjs';
import {understory} from '../game/landscape.mjs';

test('signals move the correct wrist and return to rest without moving the rig',()=>{
 const h=createAvatar(T),bones=h.root.children[0].skeleton.bones;
 function wrist(index,emote){
  for(let n=0;n<60;n++)h.update({dt:1/60,emote});
  return bones[index].getWorldPosition(new T.Vector3())
 }
 assert.ok(wrist(13,'wave').y>1.52);
 assert.ok(wrist(13,'wait').z<-.24);
 assert.ok(wrist(7,'left').x<-.61);
 assert.ok(wrist(7,'').y<1.06);
 assert.equal(h.root.position.length(),0);h.dispose()
});
test('lamp sources follow the three floor offsets and stay above the player',()=>{
 for(let i=0;i<3;i++){
  const x=center(i),lights=fixtures(interiors(i,houseOpen),x);
  assert.equal(lights.filter(l=>l.w>2).length,12);
  assert.ok(lights.every(l=>Math.abs(l.x-x)<12&&l.y>2.4&&l.y<3.4))
 }
});
test('glades start outside cabins and ground cover leaves tree openings clear',()=>{
 assert.ok(openings.every(([x,z])=>!cabins.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)));
 assert.ok(shaftLight(.615,true)>shaftLight(.615,false));
 const ferns=understory();
 for(const t of trees.filter(t=>t.hollow)){
  assert.ok(!ferns.some(b=>Math.abs(t.x-b.x)<.7&&b.z>t.z&&b.z<t.z+1.6))
 }
})
