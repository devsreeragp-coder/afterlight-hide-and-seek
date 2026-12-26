import {communications} from '../server/comms.mjs';import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync,readdirSync} from 'node:fs';import {roomService} from '../server/rooms.mjs';import {visible,taggable,move,height,blocked,spots,LIMIT} from '../game/world.mjs';import {solo} from '../game/practice.mjs';
function setup(){let db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');for(let f of readdirSync('drizzle').filter(s=>s.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class St{constructor(s){this.q=db.prepare(s)}bind(...v){this.v=v;return this}first(){return this.q.get(...this.v)}all(){return{results:this.q.all(...this.v)}}run(){return {meta:{changes:Number(this.q.run(...this.v).changes)}}}}
let d1={prepare:s=>new St(s),batch:async a=>{db.exec('BEGIN');try{let out=a.map(s=>s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}};
let t=1000000;return{db,add:n=>t+=n,async comm(params){let r=await communications(new Request('https://game.test/api/comms',{method:'POST',body:JSON.stringify(params)}),d1,++t);return{...await r.json(),http:r.status}},async api(action,params={}){let r=await roomService(new Request('https://game.test/api/room',{method:'POST',body:JSON.stringify({action,...params})}),d1,++t);return{...await r.json(),http:r.status}}}}
const key=a=>({code:a.code,...a.identity});
test('solid cover, proximity, viewing direction, map edge and climbable lookout',()=>{assert.equal(visible({x:0,z:-12},{x:0,z:-14}),false);assert.equal(taggable({x:0,z:13,yaw:0},{x:0,z:11}),true);assert.equal(taggable({x:0,z:13,yaw:Math.PI},{x:0,z:11}),false);assert.equal(taggable({x:0,z:13,yaw:0},{x:0,z:5}),false);let p={x:0,z:-11};move(p,0,-4);assert.ok(p.z>-12.5);p={x:18,z:-5.9};move(p,0,-11);assert.ok(height(p.x,p.z)>4.25);p={x:LIMIT-1,z:0};move(p,30,0);assert.ok(p.x<LIMIT);assert.ok(spots.length>=6)});
test('two real room identities, host permission, hidden countdown, shared win, host pass and next seeker',async()=>{let g=setup(),a=await g.api('create',{name:'Oak'}),A=key(a);assert.equal(a.http,200);assert.match(a.code,/^[A-Z2-9]{6}$/);assert.equal((await g.api('start',A)).http,409);let b=await g.api('join',{code:a.code,name:'Ash'}),B=key(b);assert.equal(b.people.length,2);assert.equal((await g.api('resume',{...A,token:'incorrect'})).http,401);assert.equal((await g.api('start',B)).http,403);
let start=await g.api('start',A);assert.equal(start.phase,'hide');assert.equal(start.seeker,A.id);assert.equal(start.people.find(v=>v.id===B.id).x,undefined);assert.equal((await g.api('join',{code:a.code,name:'Extra'})).http,409);let locked=await g.api('tick',{...A,round:1,pos:{x:10,z:3,yaw:1}});assert.equal(locked.people.find(v=>v.id===A.id).x,0);assert.equal((await g.api('tag',{...A,round:1})).http,409);
g.add(25000);assert.equal((await g.api('tick',B)).phase,'seek');g.db.prepare('UPDATE players SET x=0,z=-12 WHERE id=?').run(A.id);g.db.prepare('UPDATE players SET x=0,z=-14 WHERE id=?').run(B.id);let wall=await g.api('tag',{...A,round:1});assert.equal(wall.tagged,null);assert.equal(wall.people.find(p=>p.id===B.id).z,undefined);
g.db.prepare('UPDATE players SET x=0,z=13 WHERE id=?').run(A.id);g.db.prepare('UPDATE players SET x=0,z=11 WHERE id=?').run(B.id);let win=await g.api('tag',{...A,round:1});assert.equal(win.tagged,'Ash');assert.equal(win.result,'found');assert.equal((await g.api('tick',B)).phase,'ended');let next=await g.api('start',A);assert.equal(next.seeker,B.id);assert.equal(next.round,2);assert.ok(next.people.every(p=>!p.found));await g.api('leave',A);assert.equal((await g.api('tick',B)).host,B.id);g.db.close()});
test('20 online players, 21st rejected, invite reusable and timer awards hiders',async()=>{let g=setup(),a=await g.api('create',{name:'Host'}),arr=[a];for(let i=1;i<20;i++)arr.push(await g.api('join',{code:a.code,name:'Hiker '+i}));assert.equal(arr.at(-1).people.length,20);assert.ok(!JSON.stringify(arr.at(-1).people).includes('token'));assert.equal((await g.api('join',{code:a.code,name:'Extra'})).http,409);await g.api('start',key(a));for(let n=0;n<6;n++){g.add(35000);for(let m of arr)await g.api('tick',key(m))}assert.equal((await g.api('resume',key(a))).result,'time');await g.api('leave',key(arr[19]));assert.equal((await g.api('join',{code:a.code,name:'New arrival'})).people.length,20);g.add(92000);assert.equal((await g.api('resume',key(a))).http,401);g.db.close()});
test('solo seeker tags all hiders; solo seeker bot navigates the map',()=>{let game=solo('seek');game.begin();assert.equal(game.s.phase,'seek');assert.equal(game.s.people.filter(p=>p.slot).length,1);for(let b of game.s.people.slice(1)){if(b.slot){assert.equal(game.tag({x:b.x,z:b.z,yaw:0}),null);continue}assert.ok(!blocked(b.x,b.z));assert.ok(game.tag({x:b.x,z:b.z,yaw:0}))}assert.equal(game.s.people.filter(p=>p.found).length,2);let h=solo('hide');assert.equal(h.s.seeker,'b0');let start={...h.s.people[1]};h.begin();for(let i=0;i<85;i++)h.advance(.05,{x:-17,z:-10,yaw:0});assert.ok(Math.hypot(start.x-h.s.people[1].x,start.z-h.s.people[1].z)>.4)});
import {DT,motion,resetMotion,movementState,actions,exitSpot,safeCamera,solid} from '../game/physics.mjs';
import {shelters,allOpen} from '../game/world.mjs';
import {encode,decode,SAMPLES} from '../game/codec.mjs';
test('physical input updates are frame-rate independent; jump, landing, crouch, acceleration, swept door and camera collision',()=>{const make=(x,z)=>({x,z,yaw:0,...resetMotion(x,z)});let a=make(0,13),b=make(0,13),peak=0;for(let i=1;i<=90;i++){motion(a,[i,0,-100,i===2?4:0]);if(i===2)assert.equal(a.ground,false);peak=Math.max(peak,a.y)}assert.ok(peak>.88&&peak<1.2);assert.equal(a.ground,true);assert.equal(a.y,0);let sequence=Array.from({length:90},(_,j)=>[j+1,0,-100,j===1?4:0]);for(let j=0;j<sequence.length;j+=11)sequence.slice(j,j+11).forEach(v=>motion(b,v));assert.deepEqual(a,b);let low=make(0,13);for(let i=0;i<30;i++)motion(low,[i+1,0,-100,1]);assert.equal(low.crouch,true);assert.ok(Math.abs(low.vz)<2.0);
let closed=make(4,-10.65),open=make(4,-10.65);for(let i=0;i<50;i++){motion(closed,[i+1,0,-100,0],allOpen&~1);motion(open,[i+1,0,-100,0],allOpen)}assert.ok(closed.z>-12.4);assert.ok(open.z<-13.2);let front=make(1,-13.1);const c=safeCamera({...front,yaw:0},allOpen);assert.ok(c.z< -12.45);assert.equal(solid(c.x,c.z,c.y-.06,.12,allOpen,.075,false),false);let stair=make(18,-5.9);for(let i=1;i<159;i++)motion(stair,[i,0,-100,0]);assert.ok(stair.y>4.2)});
test('claimed hiding places, ownership, host lighting, outfit sync, searching, spectator privacy',async()=>{let g=setup();const a=await g.api('create',{name:'Host',light:'day',appearance:{skin:3,hair:2,jacket:4}}),A=key(a),b=await g.api('join',{name:'Guest',code:a.code}),B=key(b),c=await g.api('join',{name:'Third',code:a.code}),C=key(c);
assert.equal(a.light,'day');assert.equal(b.people.find(p=>p.id===A.id).appearance.skin,3);assert.equal((await g.api('light',{...B,light:'night'})).http,403);assert.equal((await g.api('light',{...A,light:'night'})).light,'night');assert.equal((await g.api('appearance',{...B,appearance:{skin:4,hair:3,jacket:5}})).people.find(p=>p.id===B.id).appearance.jacket,5);
await g.api('start',A);let obj=shelters.find(p=>p.kind==='car'),e=exitSpot(obj);const place=(K,x,z)=>g.db.prepare('UPDATE players SET x=?,z=?,motion=? WHERE id=?').run(x,z,JSON.stringify(resetMotion(x,z)),K.id);for(let k of [B,C])place(k,e.x,e.z);
let hid=await g.api('use',{...B,round:1,target:obj.id});assert.equal(hid.http,200);assert.equal(hid.people.find(v=>v.id===B.id).slot,obj.id);assert.equal((await g.api('use',{...C,round:1,target:obj.id})).http,409);let peek=await g.api('tick',A);assert.equal(peek.people.find(v=>v.id===B.id).x,undefined);
let exited=await g.api('use',{...B,round:1,target:obj.id});assert.equal(exited.people.find(v=>v.id===B.id).slot,'');await g.api('use',{...B,round:1,target:obj.id});g.add(25500);place(A,e.x,e.z);place(C,42,31);let miss=await g.api('tag',{...A,round:1});assert.notEqual(miss.tagged,'Guest');let hit=await g.api('use',{...A,round:1,target:obj.id});assert.equal(hit.tagged,'Guest');let spectator=await g.api('tick',B);assert.ok(spectator.people.find(v=>v.id===B.id).found);assert.equal((await g.api('use',{...B,round:1,target:obj.id})).http,409);
let spec=await g.comm({...B,text:'Watching'});assert.equal(spec.messages.at(-1).body,'Watching');assert.ok((await g.comm({...A})).messages.every(m=>m.body!=='Watching'));g.db.close()});
test('server movement acknowledgment deduplicates replayed inputs and syncs doors',async()=>{let g=setup(),a=await g.api('create',{name:'A'}),A=key(a),b=await g.api('join',{code:a.code,name:'B'}),B=key(b);await g.api('start',A);
const initial=(await g.api('resume',B)).people.find(v=>v.id===B.id),inputs=Array.from({length:10},(_,i)=>[i+1,14,-80,i===2?4:0]);g.add(345);let v=await g.api('tick',{...B,round:1,inputs,pos:{yaw:0}}),p=v.people.find(p=>p.id===B.id);assert.equal(p.ack,10);let pred={...initial,...resetMotion(initial.x,initial.z)};inputs.forEach(a=>motion(pred,a));assert.ok(Math.abs(pred.x-p.x)<1e-7&&Math.abs(pred.y-p.y)<1e-7);let repeat=await g.api('tick',{...B,round:1,inputs,pos:{yaw:0}});assert.equal(repeat.people.find(v=>v.id===B.id).z,p.z);
g.db.prepare('UPDATE players SET x=4,z=-11.5,motion=? WHERE id=?').run(JSON.stringify(resetMotion(4,-11.5)),B.id);let door=await g.api('use',{...B,round:1,target:'0'});assert.equal(door.http,200);assert.equal(door.doors&1,0);assert.equal((await g.api('tick',A)).doors,door.doors);g.db.close()});
test('room chat delivery, private room isolation and distance-limited live microphone packets',async()=>{let g=setup(),a=await g.api('create',{name:'Sender'}),A=key(a),b=await g.api('join',{name:'Close',code:a.code}),B=key(b),c=await g.api('join',{name:'Far',code:a.code}),C=key(c),other=await g.api('create',{name:'Other room'}),D=key(other);
let chat=await g.comm({...A,text:'Meet at the lookout'});assert.equal(chat.http,200);assert.equal((await g.comm({...B})).messages[0].body,'Meet at the lookout');assert.equal((await g.comm({...D})).messages.length,0);assert.equal((await g.comm({...A,code:other.code})).http,401);assert.equal((await g.comm({...A,text:'spam'})).http,429);
let samples=Float32Array.from({length:SAMPLES},(_,i)=>.43*Math.sin(2*Math.PI*220*i/16000)),packet=encode(samples);assert.equal(packet.length,2140);let recovered=decode(packet),err=recovered.reduce((n,v,i)=>n+(v-samples[i])**2,0)/SAMPLES;assert.ok(err<.005);g.db.prepare('UPDATE players SET x=44,z=40 WHERE id=?').run(C.id);await g.comm({...A,frames:[packet]});let close=await g.comm({...B,listen:true}),far=await g.comm({...C,listen:true});assert.equal(close.voice.length,1);assert.ok(close.voice[0].gain>.97);assert.equal(far.voice.length,0);assert.equal((await g.comm({...D,listen:true})).voice.length,0);assert.equal((await g.comm({...B,listen:true,voiceAfter:close.voice[0].n})).voice.length,0);await g.comm({...A,disarm:true});assert.equal((await g.comm({...B,listen:true})).voice.length,0);await g.comm({...A,frames:[packet]});g.add(6000);assert.equal((await g.comm({...B,listen:true})).voice.length,0);assert.equal(g.db.prepare('SELECT count(*) AS n FROM voices').get().n,0);g.db.close()});
test('all 50 places have an accessible entrance and an unobstructed exit',()=>{assert.equal(shelters.length,50);assert.equal(new Set(shelters.map(t=>t.id)).size,50);for(let t of shelters){let e=exitSpot(t,allOpen);assert.equal(solid(e.x,e.z,0,1.73,allOpen),false,t.id);assert.ok(actions({...e,y:0},allOpen).some(a=>a.id===t.id),t.id)}});

test('a long joystick hold survives slow delivery, an idle lobby and duplicate packets',async()=>{
 const g=setup(),a=await g.api('create',{name:'Cedar'}),b=await g.api('join',{code:a.code,name:'Moss'}),B=key(b);
 const start=await g.api('start',key(a)),initial=start.people.find(v=>v.id===B.id);
 g.add(7500);
 const tick=async inputs=>(await g.api('tick',{...B,round:1,inputs})).people.find(v=>v.id===B.id);
 const first=await tick([]);assert.ok(first.ack===0);
 g.add(2750);
 const batch=Array.from({length:81},(_,i)=>[i+1,0,-100,2]);
 const moved=await tick(batch);assert.equal(moved.ack,81);assert.ok(first.z-moved.z>10);
 const repeated=await tick(batch);assert.equal(moved.z,repeated.z);
 const next=await tick(Array.from({length:150},(_,i)=>[i+82,100,0,2]));
 assert.ok(next.ack<95);
});
test('independent voice uplink preserves a batch and a nearby receiver can fetch it in order',async()=>{
 const g=setup(),a=await g.api('create',{name:'Talker'}),b=await g.api('join',{name:'Listener',code:a.code});
 const frames=Array.from({length:6},(_,i)=>encode(new Float32Array(SAMPLES).fill(.03*(i+1))));
 const u=await g.comm({...key(a),frames,uploadOnly:true});assert.equal(u.accepted,6);
 const r=await g.comm({...key(b),listen:true});assert.deepEqual(r.voice.map(q=>q.payload),frames);
 g.db.close()
});

test('trunks block direct catches, tree searches work from the side and stale taps cannot eject a hider',async()=>{
 const g=setup(),A=key(await g.api('create',{name:'Host'})),B=key(await g.api('join',{code:A.code,name:'Fern'}));
 await g.api('join',{code:A.code,name:'Oak'});
 await g.api('start',A);g.add(25100);
 const pine=shelters.find(t=>t.kind==='pine'),target=pine.id;
 const place=(K,x,z)=>g.db.prepare('UPDATE players SET x=?,z=?,yaw=?,motion=? WHERE id=?').run(x,z,-Math.PI/2,JSON.stringify(resetMotion(x,z)),K.id);
 place(A,pine.x-1.27,pine.z);place(B,pine.x+1.27,pine.z);
 assert.equal((await g.api('tag',{...A,round:1})).tagged||'', '');
 const enter=()=>g.api('use',{...B,round:1,target,expectedSlot:''});
 const res=await Promise.all([enter(),enter()]);
 assert.deepEqual(res.map(v=>v.http).sort(),[200,409]);
 assert.equal((await enter()).http,409);
 const remote=(await g.api('tick',A)).people.find(t=>t.id===B.id);
 assert.equal(remote.x,undefined);assert.equal(remote.slot,undefined);
 const found=await g.api('use',{...A,round:1,target,expectedSlot:''});
 assert.equal(found.tagged,'Fern');
 assert.equal((await g.api('use',{...B,round:1,target,expectedSlot:target})).http,409);
 const player=(await g.api('tick',B)).people.find(t=>t.id===B.id);
 assert.equal(player.found,true);assert.equal(player.slot,'');assert.equal(solid(player.x,player.z,0,1.7),false);
 g.db.close();
});

test('simultaneous inspection and exit keep a single consistent outcome',async()=>{
 const g=setup(),A=key(await g.api('create',{name:'Host'})),B=key(await g.api('join',{code:A.code,name:'Fern'}));
 await g.api('start',A);g.add(25200);
 const pine=shelters.find(t=>t.kind==='pine'),target=pine.id,{x,z}=exitSpot(pine);
 for(const k of [A,B])g.db.prepare('UPDATE players SET x=?,z=?,motion=? WHERE id=?').run(x,z,JSON.stringify(resetMotion(x,z)),k.id);
 assert.equal((await g.api('use',{...B,round:1,target,expectedSlot:''})).http,200);
 const [check,leave]=await Promise.all([g.api('use',{...A,target,round:1,expectedSlot:''}),g.api('use',{...B,target,round:1,expectedSlot:target})]);
 const after=g.db.prepare('SELECT slot,found FROM players WHERE id=?').get(B.id);
 assert.equal(after.slot,'');assert.equal(!!after.found,check.tagged==='Fern');assert.equal(leave.http===200,!after.found);
 g.db.close();
});

test('all marked pines are usable from four sides, but never during a jump',()=>{
 const pines=shelters.filter(t=>t.kind==='pine');assert.equal(pines.length,18);
 for(const t of pines)for(const [x,z] of [[0,1],[1,0],[0,-1],[-1,0]]){
  const p={x:t.x+x*1.12,z:t.z+z*1.12};
  assert.ok(!solid(p.x,p.z,0,1.7),t.id);
  assert.ok(actions(p).some(a=>a.id===t.id),t.id);
  assert.ok(!actions({...p,ground:false}).some(a=>a.id===t.id));
 }
});
import {HOUSE,rooms as flats,hides,houseOpen,center,level,flatSpawn,stairs,landing,houseDoors} from '../game/ashwick.mjs';
import {flatPath} from '../game/flat-path.mjs';
import {interiors} from '../game/ashwick-art.mjs';
import {shelterView} from '../game/fieldkit.mjs';
test('Ashwick has 24 accessible rooms with 48 distinct hiding places and safe exits',()=>{
 assert.equal(new Set(flats.map(r=>r.num)).size,24);
 assert.equal(new Set(hides.map(r=>r.id)).size,48);
 for(let i=0;i<20;i++){
  const p=flatSpawn(i,false);assert.ok(!solid(p.x,p.z,0,1.73,houseOpen));
 }
 for(const r of flats){
  const start={x:center(r.f),z:r.z},target={x:r.x,z:r.z};
  assert.equal(visible(start,target,houseOpen),true,r.num);
  assert.equal(visible(start,target,houseOpen^(1<<r.i)),false,r.num);
  assert.equal(solid(r.doorX,r.z,0,1.73,houseOpen^(1<<r.i)),true);
  const inRoom=hides.filter(a=>a.room===r.num);assert.equal(inRoom.length,2);
  for(const a of inRoom){
   const exit=exitSpot(a,houseOpen);
   assert.ok(!solid(exit.x,exit.z,0,1.73,houseOpen),a.id);
   assert.equal(actions(exit,houseOpen)[0].id,a.id);
   assert.ok(flatPath(start,exit).length>0);
   const cam=shelterView({slot:a.id});assert.ok(cam&&level(cam.x)===r.f);
  }
 }
 for(let f=0;f<3;f++)for(let b of interiors(f,houseOpen))assert.ok([b.w,b.d,b.h].every(k=>k>0)&&[b.x,b.z,b.b].every(Number.isFinite));
});
test('all stair links work both ways by running, turning and using the landing',()=>{
 let p={...flatSpawn(0,false),...resetMotion(200,5)};
 for(let to of [1,2,1,0]){
  const stair=stairs.find(s=>s.f===level(p.x)&&s.to===to);
  for(let i=1;i<=180&&!actions(p,houseOpen).some(a=>a.id===stair.id);i++)motion(p,[i,0,100*stair.sign,2],houseOpen);
  assert.equal(actions(p,houseOpen)[0]?.id,stair.id);
  const l=landing(stair);p={...l,...resetMotion(l.x,l.z)};
  assert.equal(level(p.x),to);assert.ok(!actions(p,houseOpen).some(a=>a.kind==='stairs'));
 }
});
test('private map stays in sync, validates stairs, hides players across floors and accepts an upstairs search',async()=>{
 const g=setup(),a=await g.api('create',{name:'Host',map:HOUSE}),A=key(a),b=await g.api('join',{code:A.code,name:'Ivy',map:'forest'}),B=key(b);
 assert.equal(a.map,HOUSE);assert.equal(b.map,HOUSE);
 const round=await g.api('start',A);assert.equal(round.doors,houseOpen);
 const use=(k,target)=>g.api('use',{...k,round:1,target,expectedSlot:''});
 const place=(k,x,z)=>g.db.prepare('UPDATE players SET x=?,z=?,motion=? WHERE id=?').run(x,z,JSON.stringify(resetMotion(x,z)),k.id);
 const up=stairs[0];
 assert.equal((await use(B,up.id)).http,409);
 place(B,up.x,up.z);
 const left=await use(B,up.id);assert.equal(left.http,200,left.error);
 assert.equal(level(left.people.find(p=>p.id===B.id).x),1);
 assert.equal((await use(B,up.id)).http,409);
 g.add(25300);
 assert.equal((await g.api('tick',A)).people.find(p=>p.id===B.id).x,undefined);
 assert.equal((await g.api('tick',B)).people.find(p=>p.id===A.id).x,undefined);
 const dest=hides.find(h=>h.room===201),exit=exitSpot(dest,houseOpen);
 place(B,exit.x,exit.z);let res=await use(B,dest.id);assert.equal(res.people.find(p=>p.id===B.id).slot,dest.id);
 assert.equal((await use(A,dest.id)).http,409);
 place(A,up.x,up.z);assert.equal((await use(A,up.id)).http,200);
 place(A,exit.x,exit.z);assert.equal((await use(A,dest.id)).tagged,'Ivy');
 const again=await g.api('start',A);assert.equal(again.map,HOUSE);assert.ok(again.people.filter(p=>p.x!==undefined).every(p=>level(p.x)===0));
 g.db.close()
});
test('practice hiders are spread across three floors, with a stair route to each',()=>{
 let a=solo('seek',1,HOUSE);a.begin();
 const bots=a.s.people.slice(1);assert.deepEqual(bots.map(b=>level(b.x)),[0,1,2]);
 assert.ok(bots[2].slot);
 for(let i of [0,1,2])for(let j of [0,1,2])if(i!==j){
  const route=flatPath({x:center(i),z:0},{x:center(j),z:0});
  assert.equal(level(route.at(-1).landing.x),i+Math.sign(j-i));
 }
});
import {plan} from '../game/ashwick-menu.mjs';
test('each floor plan displays four complete rows and rooms never activate stairs',()=>{
 for(let f of [0,1,2]){
  const html=plan({x:center(f),z:0},f);
  const rows=[...html.matchAll(/y="([0-9]+)" width="117" height="70"/g)].map(m=>+m[1]);
  assert.deepEqual(rows,[37,110,183,256,37,110,183,256]);
  for(let side of [-1,1])for(let end of [-1,1]){
   const p={x:center(f)+side*7,z:end*15.1};
   assert.ok(!actions(p,houseOpen).some(a=>a.kind==='stairs'));
  }
 }
});

import {throwPath,flightMs,flyingDecoy,hearsDecoy} from '../game/decoy.mjs';

test('throws leave cover from the opening, stop at closed doors and bounce twice',()=>{
 const start={x:4,z:-11.4,y:0},open=throwPath(start,0,allOpen),closed=throwPath(start,0,allOpen&~1);
 assert.ok(open.z<closed.z-1);assert.ok(closed.z>-12.6);
 const closet=hides[0],event={...throwPath({...closet,slot:closet.id},Math.PI,houseOpen),at:1000};
 assert.ok(event.start.z>closet.z+closet.d/2);assert.ok(event.z>event.start.z+2);
 const at=ms=>flyingDecoy(event,event.start,event.at+ms);
 assert.ok(Math.abs(at(-flightMs).z-event.start.z)<1e-8);assert.ok(at(75).y>at(0).y);assert.ok(at(240).y>at(185).y);
 assert.equal(at(1000),undefined);assert.equal(flyingDecoy(event,null,900),undefined);
 assert.ok(!hearsDecoy({...event,x:event.x+64},event));
});

test('solo seeker investigates a throw from cover, then resumes searching',()=>{
 const game=solo('hide',1,'haunted'),closet=hides[0],p={...closet,slot:closet.id,yaw:Math.PI},bot=game.s.people[1];
 assert.ok(game.toss(p,Math.PI));assert.equal(game.toss(p,Math.PI),undefined);
 const [event]=game.s.decoys;Object.assign(bot,{x:200,z:-12,yaw:0});
 game.begin();let closest=Infinity,turned=false;
 for(let i=0;i<200;i++){
  game.advance(.05,p);
  closest=Math.min(closest,Math.hypot(bot.x-event.x,bot.z-event.z));
  if(closest<1.35&&bot.vx===0&&bot.vz===0){turned=true;break}
 }
 assert.ok(closest<1.35);assert.ok(turned);
 const entrance=exitSpot(closet,houseOpen);
 for(let i=0;i<280&&!game.s.people[0].found;i++){Object.assign(bot,entrance);game.advance(.05,p)}
 assert.equal(game.s.result,'found');
 assert.equal(solo('seek').toss(flatSpawn(0,true),0),undefined);
});

test('online round grants one decoy, sends only its impact nearby and refills next round',async()=>{
 const g=setup(),A=key(await g.api('create',{name:'Seeker'})),B=key(await g.api('join',{code:A.code,name:'Hider'})),C=key(await g.api('join',{code:A.code,name:'Distant'}));
 await g.api('start',A);
 const toss=(player,round=1)=>g.api('decoy',{...player,round,aim:0,inputs:[]});
 assert.equal((await toss(A)).http,409);
 g.db.prepare('UPDATE players SET x=60,z=60 WHERE id=?').run(C.id);
 const replies=await Promise.all([toss(B),toss(B)]);
 assert.deepEqual(replies.map(r=>r.http).sort(),[200,409]);
 const own=replies.find(r=>r.http===200);assert.ok(own.decoyUsed&&own.decoys[0].start);
 const near=await g.api('tick',A);assert.equal(near.decoys[0].id,own.decoys[0].id);assert.deepEqual(Object.keys(near.decoys[0]).sort(),['at','id','x','z']);
 assert.deepEqual((await g.api('tick',C)).decoys,[]);
 g.add(2100);assert.deepEqual((await g.api('resume',B)).decoys,[]);assert.equal((await g.api('resume',B)).decoyUsed,true);
 g.db.prepare("UPDATE rooms SET phase='ended' WHERE code=?").run(A.code);assert.equal((await toss(C)).http,409);
 const round2=await g.api('start',A);assert.equal(round2.decoyUsed,false);assert.deepEqual(round2.decoys,[]);
 assert.equal((await toss(C,1)).http,409);assert.equal((await toss(C,2)).http,200);
 g.db.close()
});

import {fieldActions,initialField,observe,operate,sharedField,fieldVisuals,outages} from '../game/field-rules.mjs';
import {mapProps,windAt,routeSpeed,canWalkField} from '../game/field-layout.mjs';
const fieldRound=(map='haunted')=>({map,round:1,phase:'seek',seeker:'host',doors:houseOpen});
test('Ashwick interactions share the delayed lift, power, chair, curtain, static, spills and hatch view',()=>{
 const game=fieldRound(),t=100000,state=initialField(game.map,1,'classic',[],'host',t-30000);
 const item=k=>mapProps(game.map,1).find(o=>o.id===k+'0');
 const near=(k,offset=.4)=>({...item(k),id:'hiker',z:item(k).z+offset,ground:true,yaw:0,appearance:{jacket:1}});
 const use=(k,intent,at=t)=>operate(game,state,near(k),intent,k+'0',at,[]);
 use('lift','call');assert.throws(()=>use('lift','ride',t+400));assert.ok(use('lift','ride',t+1600).travel.x>250);
 use('chair','still');assert.equal(fieldVisuals(game,state,near('chair'),[],t).list.find(o=>o.id==='chair0').active,false);
 use('tv','switch');assert.ok(outages(game,state,0,t));use('generator','restart');assert.ok(!outages(game,state,0,t));assert.ok(fieldVisuals(game,state,near('tv'),[],t).tv>.8);
 use('curtain','window');assert.ok(state.items.curtain0.open);
 const runner={...near('shelf'),vx:4};observe(game,state,runner,{...runner,x:runner.x-.2},t,[]);assert.ok(state.events.some(e=>e.kind==='shelf'));
 const glint={...near('glass',.4),lamp:true,yaw:0};observe(game,state,glint,null,t,[]);assert.ok(state.items.glass0.until>t);
 const me=near('hatch'),other={...me,id:'other',z:me.z-1};const peek=operate(game,state,me,'peek','hatch0',t,[me,other]);assert.ok(peek.photo);assert.equal(peek.photo.id,undefined)
});
test('Blackpine terrain, trace camera, moving cover, signals, team meeting and tarp',()=>{
 const game=fieldRound('forest'),me={id:'a',x:2,z:7,crouch:true,appearance:{jacket:2}},b={...me,id:'b'},host={id:'host',x:70,z:70},people=[me,b,host],t=200000;
 const state=initialField(game.map,1,'classic',people,'host',t-10000);
 observe(game,state,me,{...me,z:8},t,people);
 assert.ok(operate(game,state,me,'read','camera',t,people).photo);assert.ok(state.met);
 assert.ok(sharedField(state,me,people,t,true).bonus);assert.equal(sharedField(state,host,people,t).meet,null);
 operate(game,state,me,'tarp','',t,people);operate(game,state,me,'wave','',t,people);
 const fx=fieldVisuals(game,state,me,people,t);assert.ok(fx.list.some(o=>o.kind==='tarp')&&fx.list.some(o=>o.kind==='signal'));
 assert.ok(windAt('forest',11000)>.8);assert.equal(windAt('haunted',11000),0);
 assert.ok(routeSpeed({x:-30.4,z:27})<routeSpeed({x:-28,z:27}));
 const slide=operate(game,state,{...me,x:-34,z:26},'slide','slide',t,people);assert.ok(slide.travel.z>30);assert.equal(canWalkField(-34,27.9,{z:28},1,{slide:true}),false);
 assert.ok(operate(game,state,{...me,x:18,z:-19,y:4.3},'ring','bell',t,people).message);
 const bridge={...me,x:-25.8,z:27};observe(game,state,bridge,{...bridge,z:28},t,people);assert.ok(state.items.bridge.until>t);
 assert.notEqual(mapProps('forest',1).find(o=>o.movable).kind,mapProps('forest',2).find(o=>o.movable).kind)
});
test('three online players can use Copycat, Rescue and server-authorized field controls',async()=>{
 for(const mode of ['copycat','rescue']){
  const g=setup(),a=key(await g.api('create',{name:'Host',mode})),b=key(await g.api('join',{code:a.code,name:'B'})),c=key(await g.api('join',{code:a.code,name:'C'}));
  const started=await g.api('start',a);assert.equal(started.field.mode,mode);g.add(25500);
  const place=(key,x,z)=>g.db.prepare('UPDATE players SET x=?,z=?,yaw=0,motion=? WHERE id=?').run(x,z,JSON.stringify(resetMotion(x,z)),key.id);
  place(a,0,13);place(b,0,11);place(c,3,-10);
  const tag=await g.api('tag',{...a,round:1});assert.equal(tag.tagged,'B');assert.equal(tag.phase,'seek');
  if(mode==='copycat'){
   assert.equal(tag.people.find(p=>p.id===b.id).hunter,true);
   place(c,0,9);assert.equal((await g.api('tag',{...b,round:1})).result,'found')
  }else{
   const interact=intent=>g.api('field',{...c,round:1,intent,target:'station'});
   assert.ok((await interact('hold')).message);assert.equal((await interact('release')).http,409);g.add(2200);
   const result=await interact('release');assert.equal(result.http,200);assert.equal(result.people.find(v=>v.id===b.id).found,false)
  }g.db.close()
 }
});

import {venues,landmarks,rainAt,startFloor} from '../game/venues.mjs';
import {underBeds,perches} from '../game/world.mjs';
import {career,rankings} from '../game/career.mjs';
test('all venue routes lead to walkable ground in every freight rotation',()=>{
 for(const k in venues){
  let s=solo('hide',1,k).s;
  assert.equal(s.field.venue,k);
  if(s.map===HOUSE)assert.equal(level(s.people[0].x),startFloor(k));
  for(const o of landmarks(k).filter(o=>o.travel)){
   const {x,z}=o.travel;
   assert.equal(solid(x,z,height(x,z),1.74,s.doors),false,k+' '+o.id);
   for(let i=1;i<=3;i++)assert.ok(canWalkField(x,z,{},i));
   const me={...s.people[0],x:o.x+(k==='kerala'?0:1),z:o.z+(k==='kerala'?1:0)};
   assert.deepEqual(operate(s,s.field,me,'route',o.id,s.now,s.people).travel,o.travel)
  }
 }
 assert.ok(rainAt('kerala',5000)>.5);
 assert.equal(rainAt('mall',5000),0)
});
test('bed, wagon and branch exits are safe and allow re-entry',()=>{
 assert.equal(underBeds.length+perches.length,36);
 for(const t of [...underBeds,...perches]){
  const mask=t.reverse?houseOpen:allOpen,spot=exitSpot(t,mask);
  assert.ok(!solid(spot.x,spot.z,0,1.74,mask),t.id);
  assert.ok(actions({...spot,crouch:true},mask).some(a=>a.id===t.id),t.id)
 }
});
test('duo starts with two blind seekers, awards ranking points and rotates',async()=>{
 const g=setup(),a=await g.api('create',{name:'A',mode:'duo',map:'school'}),A=key(a);
 const B=key(await g.api('join',{name:'B',code:a.code}));
 assert.equal((await g.api('start',A)).http,409);
 const C=key(await g.api('join',{name:'C',code:a.code}));
 let s=await g.api('start',A);assert.equal(s.field.venue,'school');assert.equal(s.seeker,A.id);
 assert.ok(s.people.find(p=>p.id===B.id).hunter);
 assert.equal((await g.api('tick',{...B,round:1})).people.find(p=>p.id===C.id).x,undefined);
 assert.equal((await g.api('tag',{...B,round:1})).http,409);
 g.add(25100);
 const place=(id,z)=>g.db.prepare('UPDATE players SET x=?,z=?,motion=? WHERE id=?').run(center(1),z,JSON.stringify(resetMotion(center(1),z)),id);
 place(B.id,3);place(C.id,2);
 s=await g.api('tag',{...B,round:1});
 assert.equal(s.result,'found');assert.deepEqual(s.field.scores,{[A.id]:3,[B.id]:3,[C.id]:1});
 assert.match(rankings(s),/3 pts/);
 const next=await g.api('start',A);assert.equal(next.seeker,B.id);assert.deepEqual(next.field.scores,s.field.scores);
 g.db.close()
});
test('a pine has one occupant regardless of entry and can be inspected from below',async()=>{
 const g=setup(),A=key(await g.api('create',{name:'Seeker'}));
 const [B,C]=await Promise.all(['Bee','Cee'].map(async name=>key(await g.api('join',{name,code:A.code}))));
 await g.api('start',A);
 const obj=perches.find(p=>p.kind==='branch'),{x,z}=exitSpot(obj);
 for(const k of [A,B,C])g.db.prepare('UPDATE players SET x=?,z=?,motion=? WHERE id=?').run(x,z,JSON.stringify(resetMotion(x,z)),k.id);
 const enter=(k,target)=>g.api('use',{...k,round:1,target});
 assert.equal((await enter(B,obj.id)).http,200);
 assert.equal((await enter(C,obj.id.slice(4))).http,409);
 g.add(26000);assert.equal((await enter(A,obj.id.slice(4))).tagged,'Bee');g.db.close()
});
test('journal deduplicates rewards, renews daily missions and escapes saved names',()=>{
 let raw,day=1;const c=career(()=>raw,(_,v)=>raw=v,()=>day);
 const s={result:'time',round:1,field:{since:10},decoyUsed:true};
 assert.equal(c.award(s,false),140);assert.equal(c.level(),2);
 assert.equal(c.award(s,false),0);s.round++;assert.equal(c.award(s,true),40);
 day++;s.round++;assert.equal(c.award(s,true),90);assert.equal(c.level(),3);
 c.add('<test>');assert.ok(c.html().includes('&lt;test&gt;'));c.remove(0);assert.equal(c.friend(0),undefined)
});
test('noisy crates leave debris and false trails have a cooldown',()=>{
 const {s}=solo('hide'),me={...s.people[0],x:-2,z:8,yaw:0};
 operate(s,s.field,me,'break','case',s.now,s.people);
 assert.ok(fieldVisuals(s,s.field,me,s.people,s.now).list.some(o=>o.kind==='shards'));
 operate(s,s.field,me,'fake','',s.now,s.people);
 assert.ok(s.field.events.some(e=>e.kind==='fake'));
 assert.throws(()=>operate(s,s.field,me,'fake','',s.now+200,s.people),/recharge/)
});
test('joining after timeout scores the previous roster exactly once',async()=>{
 const g=setup(),A=key(await g.api('create',{name:'Host'}));
 const B=key(await g.api('join',{name:'Guest',code:A.code}));
 await g.api('start',A);
 g.db.prepare('UPDATE rooms SET end_at=1 WHERE code=?').run(A.code);
 const v=await g.api('join',{name:'New arrival',code:A.code});
 assert.equal(v.phase,'ended');
 assert.deepEqual(v.field.scores,{[A.id]:1,[B.id]:3});
 assert.deepEqual((await g.api('tick',B)).field.scores,v.field.scores);g.db.close()
});
test('indoor mirrors persist after the breakable window shatters',()=>{
 const {s}=solo('hide',1,'hospital');
 const me={...s.people[0],x:center(0)-10,z:-4.5};
 operate(s,s.field,me,'break','glass0',s.now,s.people);
 const props=fieldVisuals(s,s.field,me,s.people,s.now).list;
 assert.ok(props.some(v=>v.kind==='mirror'));assert.ok(props.some(v=>v.id==='glass0'&&v.kind==='shards'))
});

import {destination,openExit,timedResult,guidance} from '../game/last-light.mjs';

test('Last Light has a timed exit on all seven maps, with floor guidance and no win while hidden',()=>{
 for(const venue of Object.keys(venues)){
  const {s,begin}=solo('hide',1,venue,'lastlight');
  assert.equal(openExit(s,s.endAt-1000),null);
  begin();
  const t=s.endAt-30000,goal=destination(s),p={id:'you',...goal};
  assert.equal(openExit(s,t-1),null);
  assert.deepEqual(openExit(s,t),goal);
  assert.equal(timedResult(s,[p],t),'escaped');
  assert.equal(timedResult(s,[p],s.endAt),'sealed');
  for(const patch of [{found:true},{slot:'pine'},{hunter:true},{id:s.seeker},{z:p.z+2}]){
   assert.equal(timedResult(s,[{...p,...patch}],t),'')
  }
  const beacon=(v,at)=>fieldVisuals(s,s.field,v,[],at).list.some(o=>o.kind==='beacon');
  assert.ok(beacon(p,t));assert.ok(!beacon(p,t-1));
  if(s.map===HOUSE){
   const other={...p,x:center((level(p.x)+1)%3)};
   assert.ok(!beacon(other,t));
   assert.match(guidance(other,p,0,'Escape').label,/Stairs/);
   assert.equal(timedResult(s,[other],t),'')
  }
 }
});

test('Last Light solo runners can reach every exit without a tag',()=>{
 for(const venue of ['haunted','forest']){
  for(let round=1;round<=(venue==='forest'?8:6);round++){
   const {s,begin,advance}=solo('seek',round,venue,'lastlight');
   s.field.since=0;begin();s.endAt=Date.now()+25000;
   const goal=destination(s);
   assert.equal(blocked(goal.x,goal.z,.34),false);
   assert.ok(canWalkField(goal.x,goal.z,{},round));
   s.people[2].found=s.people[3].found=true;
   for(let i=0;i<540&&s.phase==='seek';i++)advance(.05,s.people[0]);
   assert.equal(s.result,'escaped',JSON.stringify(goal))
  }
 }
});

async function lightRoom(map){
 const g=setup(),a=key(await g.api('create',{name:'Oak',mode:'lastlight',map}));
 const b=key(await g.api('join',{name:'Fir',code:a.code}));
 const start=await g.api('start',a);
 assert.equal(start.endAt-start.hideUntil,60000);assert.equal(start.seeker,a.id);
 return {g,a,b,start}
}
test('two-player escape uses server positions and credits the hider once',async()=>{
 const {g,a,b,start}=await lightRoom('school');
 const {x,z}=destination(start);
 g.db.prepare('UPDATE players SET x=?,z=?,motion=? WHERE id=?').run(x,z,JSON.stringify(resetMotion(x,z)),b.id);
 g.add(54000);
 assert.equal((await g.api('tick',{...b,round:1})).phase,'seek');
 g.add(1200);
 const end=await g.api('tick',{...b,round:1});
 assert.equal(end.result,'escaped');assert.equal(end.field.scores[b.id],3);
 const again=await g.api('tick',{...a,round:1});
 assert.deepEqual(again.field.scores,end.field.scores);assert.equal(again.field.scores[a.id],1)
});
test('Last Light deadline awards seeker even when a late join closes the round',async()=>{
 for(const late of [true,false]){
  const {g,a,b}=await lightRoom('kerala');
  g.add(85001);
  const end=late?await g.api('join',{name:'Cedar',code:a.code}):await g.api('tick',{...b,round:1});
  assert.equal(end.result,'sealed');assert.equal(end.field.scores[a.id],3);
  assert.equal(end.field.scores[b.id],1)
 }
});
