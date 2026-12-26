import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPoint,dropPin,nextStop,track,chartMarks,navigatorMap} from '../game/navigation.mjs';
import {center,level,houseOpen} from '../game/ashwick.mjs';
import {allOpen} from '../game/world.mjs';
import {venues,baseMap,startFloor} from '../game/venues.mjs';
import {movementVector} from '../game/joystick.mjs';

test('a map tap round-trips through each plan and ignores its margins',()=>{
 for(const f of [-1,0,1,2]){
  const p={x:f<0?0:center(f),z:12.3};
  const q=dropPin(...mapPoint(p),f,f<0?allOpen:houseOpen,1);
  assert.ok(q&&Math.hypot(p.x-q.x,p.z-q.z)<.001);
  assert.equal(dropPin(0,0,f,houseOpen,1),null)
 }
 assert.equal(dropPin(150,NaN,-1,allOpen,1),null)
});
test('routes switch from staircase to staircase and then to the pin',()=>{
 const a={x:center(0),z:0},b={x:center(1),z:0},c={x:center(2),z:0};
 assert.equal(nextStop(a,c).sign,-1);
 assert.equal(nextStop(b,c).sign,1);
 assert.equal(nextStop(c,a).sign,1);
 assert.equal(nextStop(b,a).sign,-1);
 assert.equal(nextStop(a,a),a);
 assert.equal(nextStop(c,null),null);
 assert.ok(!chartMarks(a,1,'school',c,null).includes('#6bdcff'));
 assert.ok(chartMarks(a,2,'school',c,null).includes('#6bdcff'))
});
test('trail length is bounded and resets for transport, floor and spectator changes',()=>{
 const list=[];
 for(let i=0;i<50;i++)track(list,{id:1,x:i*2,z:0});
 assert.equal(list.length,18);
 for(const p of [{id:1,x:2,z:0},{id:2,x:2,z:1},{id:2,x:center(1),z:1}]){
  track(list,p);assert.deepEqual(list,[p])
 }
});
test('map heading agrees with forward joystick input at every compass point',()=>{
 for(let i=0;i<8;i++){
  const yaw=i*Math.PI/4;
  const html=chartMarks({x:0,z:0,yaw},-1,'forest');
  const angle=Number(html.match(/rotate\(([^)]+)\)/)[1])*Math.PI/180;
  const [x,z]=movementVector(1,0,yaw);
  assert.equal(Math.round(100*Math.sin(angle))||0,x||0);
  assert.equal(Math.round(-100*Math.cos(angle))||0,z||0)
 }
});
test('radar caches terrain on all maps and clears a reached waypoint',t=>{
 let builds=0,frames=0;
 const ctx=new Proxy({drawImage(){frames++},createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 const el={getContext:()=>ctx,nextElementSibling:{}};
 const old=globalThis.document;
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old});
 globalThis.document={createElement(){builds++;return {getContext:()=>ctx}}};
 const nav=navigatorMap();
 for(const venue of Object.keys(venues)){
  const map=baseMap(venue),indoors=map==='haunted',s={field:{venue},map,round:1,doors:indoors?houseOpen:allOpen};
  const p={id:'a',x:indoors?center(startFloor(venue)):0,z:10};
  const n=frames;
  nav.pin={x:p.x,z:5};
  nav.draw(el,p,0,s,null);nav.draw(el,p,0,s,null);
  assert.equal(frames,n+1);
  assert.match(el.nextElementSibling.textContent,/5 m$/);
  nav.draw(el,{...p,z:5},1,s,null);
  assert.equal(nav.pin,null);
  if(indoors)assert.equal(el.nextElementSibling.textContent,'F'+(level(p.x)+1));
  else assert.equal(el.nextElementSibling.hidden,true)
 }
 assert.equal(builds,7)
});
