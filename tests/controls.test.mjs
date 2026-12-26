import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bindStick,movementVector} from '../game/joystick.mjs';
import {spawn,allOpen} from '../game/world.mjs';
import {motion,resetMotion} from '../game/physics.mjs';
import {createAvatar} from '../game/avatar.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const send=(t,k,data)=>t.dispatchEvent(Object.assign(new Event(k,{cancelable:true}),data));
function pad(){
 const win=new EventTarget(),base=Object.assign(new EventTarget(),{
   getBoundingClientRect:()=>({left:10,top:10,width:120,height:120}),
   classList:{toggle(){},remove(){}},setPointerCapture(){throw Error('capture unavailable')}
 }),knob={style:{}};
 let x=0,y=0;
 const stick=bindStick(base,knob,(a,b)=>{x=a;y=b},win);
 return {win,base,stick,vector:(yaw=0)=>movementVector(y,x,yaw)};
}
test('the joystick moves all 20 hiker spawns and the seeker after failed capture',()=>{
 const d=pad();
 send(d.base,'pointerdown',{pointerId:9,clientX:70,clientY:70});
 send(d.win,'pointermove',{pointerId:9,clientX:70,clientY:-20});
 for(let i=-1;i<20;i++){
   const p=spawn(i,i<0);Object.assign(p,resetMotion(p.x,p.z));const z=p.z;
   for(let j=0;j<19;j++) motion(p,[j+1,...d.vector(),2],allOpen);
   assert.ok(z-p.z>1);
 }
 send(d.win,'pointerup',{pointerId:9});assert.equal(Math.hypot(...d.vector()),0);d.stick.dispose();
});
test('Android touch continues after pointer cancellation, ignores a second finger, rotates with camera and stops cleanly',()=>{
 const d=pad(),finger=(identifier,clientX,clientY)=>({identifier,clientX,clientY});
 send(d.base,'pointerdown',{pointerId:7,clientX:70,clientY:70});
 send(d.base,'touchstart',{changedTouches:[finger(12,70,70)]});
 send(d.win,'pointercancel',{pointerId:7});
 send(d.win,'touchmove',{changedTouches:[finger(12,70,19)]});
 send(d.win,'touchend',{changedTouches:[finger(15,140,220)]});
 assert.equal(d.vector()[1],-100);assert.equal(d.vector(Math.PI/2)[0],-100);
 send(d.win,'touchmove',{changedTouches:[finger(12,126,70)]});assert.equal(d.vector()[0],100);
 send(d.win,'touchend',{changedTouches:[finger(12,126,70)]});assert.equal(Math.hypot(...d.vector()),0);
 send(d.base,'touchstart',{changedTouches:[finger(8,42,42)]});assert.ok(Math.hypot(...d.vector())>80);
 send(d.win,'blur',{});assert.equal(Math.hypot(...d.vector()),0);d.stick.dispose();
});
test('hiker skeleton moves through walking, running, crouching and jumping in all four hairstyles',()=>{
 let a=createAvatar(T),m=a.root.children[0];assert.equal(m.skeleton.bones.length,17);
 const values=[];
 for(let i=0;i<4;i++){a.setAppearance({hair:i,skin:i+1,jacket:i+2});
 for(let j=0;j<14;j++)a.update({dt:1/30,speed:i===0?2:6.5,crouch:i===2,air:i===3});
 a.root.updateMatrixWorld(true);m.skeleton.update();values.push(m.skeleton.bones[8].rotation.x);
 assert.ok(m.skeleton.boneMatrices.every(Number.isFinite));assert.ok(m.geometry.attributes.position.count>6500)}
 assert.equal(new Set(values).size,4);a.dispose();
});
test('microphone worklet is silent by default, yields 200 ms frames when held, then stops',()=>{
 let Processor,blocks=[];vm.runInNewContext(readFileSync('public/voice-capture.js','utf8'),{
 AudioWorkletProcessor:class{constructor(){this.port={postMessage:a=>blocks.push(a)}}},sampleRate:48000,registerProcessor:(name,cls)=>Processor=cls});
 const unit=new Processor(),buf=new Float32Array(128).fill(.6),talk=()=>{for(let i=0;i<75;i++)unit.process([[buf]],[])};
 talk();assert.equal(blocks.length,0);unit.port.onmessage({data:true});talk();assert.equal(blocks[0].length,3200);
 unit.port.onmessage({data:false});talk();assert.equal(blocks.length,1);
});
import {shelterView,followSeeker,otherHikers} from '../game/fieldkit.mjs';
import {shelters,trees,far} from '../game/world.mjs';
test('hiders can pan, follow a passing seeker and stay hidden at all 50 openings',()=>{
 for(const h of shelters){
  let p={x:h.x,z:h.z,slot:h.id},a=shelterView(p),near={x:a.x+.25,z:a.z+1.3,y:0};
  assert.ok(followSeeker(p,near,allOpen,.16),h.id);
  assert.ok(p.peek>0);assert.equal(p.slot,h.id);assert.equal(p.x,h.x);
  assert.ok(!followSeeker(p,{x:a.x,z:a.z-2},allOpen,.2));
  assert.ok(!followSeeker(p,{x:a.x,z:a.z+34},allOpen,.2));
  assert.ok(shelterView({...p,peek:9}).yaw<Math.PI+1.5);
 }
 const q={slot:'lookout-cupboard'};
 assert.equal(followSeeker(q,{x:6.6,z:-10,y:0},0,.4),false);
});
test('walking, running and crouching have different speeds on a clear trail',()=>{
 const speeds=[0,2,1].map(flags=>{
  const p={x:0,z:13,...resetMotion(0,13)};
  for(let n=1;n<=24;n++)motion(p,[n,0,-100,flags],allOpen);
  return Math.abs(p.vz)
 });
 assert.ok(speeds[1]>speeds[0]*2&&speeds[0]>speeds[2]);assert.equal(trees.length,540);assert.equal(far.length,350);
});
test('remote motion is smoothed and disappears when the next packet conceals a hiker',()=>{
 let cache=new Map(),p={id:'person',x:1,z:6,vx:2,vz:0};otherHikers(cache,[p],.02,0);
 const [a]=otherHikers(cache,[{...p,x:2}],.02,500);assert.ok(a.x>1&&a.x<2);
 const [b]=otherHikers(cache,[{id:p.id}],.02,600);assert.equal(b.x,undefined);assert.equal(cache.size,0);
});
test('releasing the mic preserves short speech, pads only the unused tail and never captures while released',()=>{
 let Proc,blocks=[];vm.runInNewContext(readFileSync('public/voice-capture.js','utf8'),{
 AudioWorkletProcessor:class{constructor(){this.port={postMessage:a=>blocks.push(a)}}},sampleRate:48000,registerProcessor:(name,cls)=>Proc=cls});
 const mic=new Proc(),say=n=>mic.process([[new Float32Array(n).fill(.34)]],[]);
 mic.port.onmessage({data:true});say(4800);mic.port.onmessage({data:false});say(9600);
 assert.equal(blocks.length,1);assert.ok(blocks[0][1599]>.32);assert.equal(blocks[0][1600],0);
 mic.port.onmessage({data:true});say(10440);mic.port.onmessage({data:false});assert.equal(blocks.length,3);
 assert.ok(blocks[2][279]>.32);assert.equal(blocks[2][280],0);
});
