import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {dome,terrain,understory} from '../game/landscape.mjs';
import {road} from '../game/trails.mjs';
import {interiors} from '../game/ashwick-art.mjs';
import {center,houseOpen} from '../game/ashwick.mjs';
import {houseRenderer} from '../game/ashwick-view.mjs';
import {soft} from '../game/soft.mjs';

test('forest materials have assets, seamless dome edges and aligned terrain UVs',()=>{
 const tex=name=>{
  const bytes=readFileSync('public/surfaces/'+name+'.webp');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const t=new T.Texture();t.name=name;return t
 };
 const sky=dome(T,tex),ground=terrain(T,tex);
 sky.setDay(true);assert.equal(sky.material.map.name,'sky-day');
 sky.setDay(false);assert.equal(sky.material.map.name,'sky-night');
 const pos=sky.geometry.attributes.position;
 for(let i=0;i<pos.count;i+=97)assert.ok(Math.abs(pos.getX(i)-pos.getX(i+96))<.0001);
 let {position,uv1}=ground.geometry.attributes;
 assert.equal(position.count,uv1.count);
 assert.ok(uv1.array.every(v=>v>=0&&v<=1));
 const shader={...T.ShaderLib.standard};ground.material.onBeforeCompile(shader);
 assert.ok(shader.fragmentShader.includes('texture2D(aoMap, vAoMapUv)'));
 for(let name of ['fern0','fern1'])tex(name);
 assert.ok(understory().every(t=>road(t.x,t.z)>=1.32));
});
test('all three floors have pendants, exterior windows and unobstructed doors',()=>{
 for(let f=0;f<3;f++){
  const scene=interiors(f,houseOpen);
  assert.equal(scene.filter(b=>b.t==='lantern').length,12);
  assert.ok(scene.filter(b=>b.t==='glass').length>=8);
  assert.ok(scene.filter(b=>b.t==='lantern').every(b=>b.b>2.6));
  assert.equal(scene.filter(b=>b.t.startsWith('door:')).length,8)
 }
});
test('fallback rendering supports changing doors and cached scenery without WebGL',async()=>{
 const pixels=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
 const gradient=()=>({addColorStop(){}});
 const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
  createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),createPattern:()=>({setTransform(){}})},
  {get:(obj,key)=>obj[key]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:type=>type==='2d'?ctx:null,remove(){}})};
 globalThis.Image=class{set src(v){this.naturalWidth=this.naturalHeight=32;queueMicrotask(()=>this.onload?.())}};
 globalThis.DOMMatrix=class{};
 const host={clientWidth:96,clientHeight:64,replaceChildren(){}};
 const p={id:'local',x:0,y:0,z:10,yaw:0,pitch:0,ground:true};
 const forest=soft(host);await Promise.resolve();
 for(const light of ['night','day'])for(const third of [false,true]){
  const options={light,third,quality:'smooth'};
  forest.draw(p,[],.03,options);forest.draw(p,[],.03,options);
  forest.draw(p,[{...p,z:7,id:'remote'}],.03,options)
 }
 forest.dispose();
 for(const k of ['haunted','hospital','school','railway','mall']){
  const atlas={naturalWidth:1254};
  const house=houseRenderer(host,atlas,k,atlas);
  const s=solo('hide',1,k).s;
  for(const f of [0,1,2]){
   const me={...p,x:center(f),z:5};
   const fieldProps=fieldVisuals(s,s.field,me,[],s.now).list;
   house.draw(me,[],.03,{doors:houseOpen,light:'day',third:false,fieldProps})
  }
  house.dispose()
 }
 for(const k of ['forest','kerala']){
  const woods=soft(host,k),s=solo('hide',1,k).s;
  await Promise.resolve();
  woods.draw(p,[],.03,{doors:s.doors,third:false,light:'day',fieldProps:fieldVisuals(s,s.field,p,[],s.now).list});
  woods.dispose()
 }
 const flats=houseRenderer(host);
 for(let f=0;f<3;f++)for(let mask of [houseOpen,houseOpen^(1<<(8*f)),houseOpen]){
  flats.draw({...p,x:center(f)},[],.03,{doors:mask,light:'night',third:true})
 }
 flats.dispose();
});

import {solo} from '../game/practice.mjs';
import {fieldVisuals} from '../game/field-rules.mjs';
import {building,roomName} from '../game/district.mjs';
import {rooms} from '../game/ashwick.mjs';
import {plan} from '../game/ashwick-menu.mjs';
import {landmarks} from '../game/venues.mjs';
test('map architecture stays clear of the aisles and room names match the plan',()=>{
 const materials=new Set();
 for(const k of ['haunted','hospital','school','mall','railway']){
  materials.add(building(k).wall);
  for(let f=0;f<3;f++){
   const scene=interiors(f,houseOpen,k);
   const map=plan({x:center(f),z:1},f,k);
   assert.ok(scene.some(o=>o.t==='guide:'+f));
   for(const r of rooms.filter(r=>r.f===f)){
    assert.ok(map.includes(roomName(k,r)));assert.ok(scene.some(b=>b.t==='number:'+r.num));
   }
   for(const b of scene){
    if(b.b<2.55&&b.b+b.h>.15&&Math.abs(b.z)<15.7&&Math.abs(b.x-center(f))<2.43+b.w/2){
      assert.ok(b.t.startsWith('door:'),k+' '+b.t)
    }
   }
  }
 }
 assert.equal(materials.size,5)
});
test('monsoon assets use separate foliage, soil and roofs, preserving ferry routes',()=>{
 const files=['rooms23','grove23-0','grove23-1','grove23-2','lime23','tile23','litter23','laterite23'];
 let total=0;
 for(const file of files){
  const data=readFileSync('public/surfaces/'+file+'.webp');total+=data.length;
  assert.equal(data.toString('ascii',8,12),'WEBP')
 }
 assert.ok(total<1100000);
 assert.deepEqual(landmarks('kerala').map(o=>o.id),['v31','v32','v33']);
 const tropical=terrain(T,k=>{let t=new T.Texture();t.name=k;return t},true);
 assert.equal(tropical.material.map.name,'laterite23')
})
