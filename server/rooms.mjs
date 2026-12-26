import {baseMap,venue,startFloor,hauntedDoor} from '../game/venues.mjs';
import {initialField,operate,observe,sharedField,isHunter} from '../game/field-rules.mjs';
import {minPlayers,seekLength,timedResult,timeoutResult,scored,seekerWon} from '../game/last-light.mjs';
import {modeName} from '../game/field-layout.mjs';
import {throwPath,flightMs,hearsDecoy,decoyName} from '../game/decoy.mjs';
import {HOUSE,houseOpen,flatSpawn,landing,level} from '../game/ashwick.mjs';
import {hidingAt,HIDE,CAP,move,spawn,visible,taggable,allOpen,shelters,cabins,doorShapes,height} from '../game/world.mjs';
import {style,resetMotion,motion,movementState,nearestFor,exitSpot,overlap,DT} from '../game/physics.mjs';
export const STALE=90000;const alpha='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})},json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export const query=env=>{const db=env.withSession?env.withSession('first-primary'):env;const S=(sql,...p)=>db.prepare(sql).bind(...p);return{db,S,get:(...p)=>S(...p).first(),all:async(...p)=>(await S(...p).all()).results}};
function full(p){let m={};try{m=JSON.parse(p.motion||'{}')}catch{}return {...p,hunter:!!p.hunter,...resetMotion(p.x,p.z),...m,crouch:!!p.crouch,found:!!p.found,appearance:style(p.appearance)}}
const normalizeLight=v=>v==='day'?'day':'night';
export async function roomService(req,env,t=Date.now()){try{
if(req.method!=='POST')fail('Use the room controls to play.',405);let raw=await req.text();if(raw.length>12000)fail('Room request too large.',413);let q;try{q=JSON.parse(raw)}catch{fail('Invalid room request.')}if(!q||typeof q!=='object')fail('Invalid request.');if(!env)fail('Online rooms are unavailable. Solo practice is open.',503);
const {S,db,get,all}=query(env);let code=String(q.code||'').toUpperCase(),act=q.action,id=q.id,token=q.token,issued=false,me,r,tagged=null,message='';
let name=String(q.name||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,20);
const PI='INSERT INTO players(id,token,room,name,x,z,yaw,crouch,found,joined,seen,appearance)';
if(act==='create'||act==='join'){if(!name)fail('Enter a player name.');issued=true;id=crypto.randomUUID();token=crypto.randomUUID()+crypto.randomUUID();await S('DELETE FROM rooms WHERE updated<?',t-14400000).run();let skin=JSON.stringify(style(q.appearance));
if(act==='create'){for(let i=0;i<4;i++){code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>alpha[v%alpha.length]).join('');try{await db.batch([S("INSERT INTO rooms(code,host,phase,round,seeker,hide_until,end_at,result,updated,light,doors,map,field) VALUES (?,?,'lobby',0,'',0,0,'',?,?,?,?,?)",code,id,t,normalizeLight(q.light),baseMap(q.map)===HOUSE?houseOpen:allOpen,baseMap(q.map),JSON.stringify({venue:venue(q.map),mode:modeName(q.mode)})),S(PI+' VALUES (?,?,?,?,0,13,0,0,0,?,?,?)',id,token,code,name,t,t,skin)]);break}catch(e){if(i===3||!String(e).includes('UNIQUE'))throw e}}}
else{if(!/^[A-Z2-9]{6}$/.test(code))fail('Enter the six-character invitation code.');r=await get('SELECT * FROM rooms WHERE code=?',code);if(!r||r.updated<t-STALE)fail('That room has closed. Check the invitation code.',404);await S('DELETE FROM players WHERE room=? AND seen<?',code,t-STALE).run();
if(r.phase==='round'&&r.end_at<=t){
 // A join can be the first request after timeout. Score the previous roster
 // exactly once, before admitting the newcomer.
 const flags=JSON.parse(r.field||'{}'),scores={};
 for(const player of await all('SELECT id,hunter FROM players WHERE room=?',code)){
  scores[player.id]=(flags.scores?.[player.id]||0)+(isHunter(r,player)===seekerWon(timeoutResult(flags.mode))?3:1)
 }
 await S("UPDATE rooms SET phase='ended',result=?,field=? WHERE code=? AND phase='round' AND round=? AND end_at<=?",timeoutResult(flags.mode),JSON.stringify({...flags,scores}),code,r.round,t).run()
}
let a=await S(PI+" SELECT ?,?,?,?,0,13,0,0,0,?,?,? WHERE (SELECT count(*) FROM players WHERE room=?) BETWEEN 1 AND ? AND (SELECT phase FROM rooms WHERE code=?)!='round'",id,token,code,name,t,t,skin,code,CAP-1,code).run();if(!a.meta.changes)fail(r.phase==='round'&&t<r.end_at?'A round is underway. Join between rounds.':'This room is full or has closed.',409)}}
else{let v=await get('SELECT * FROM players WHERE id=? AND token=? AND room=?',String(id||''),String(token||''),code);if(!v||v.seen<t-STALE)fail('Your place expired. Join the room again.',401);me=full(v)}
r=await get('SELECT * FROM rooms WHERE code=?',code);if(!r)fail('This room has closed.',404);
const house=r.map===HOUSE;
const oldPose=me&&{...me};
let fieldRead=r.field,flags=JSON.parse(fieldRead||'{}'),responseView=null;
if(!flags.items)flags={...initialField(r.map,r.round,flags.mode,[],r.seeker,t),venue:flags.venue||r.map};
const roundGame=()=>({map:r.map,round:r.round,seeker:r.seeker,doors:r.doors,phase:r.phase==='round'?(t<r.hide_until?'hide':'seek'):r.phase});

const updatePose=async p=>S('UPDATE players SET x=?,z=?,yaw=?,crouch=?,motion=?,seen=? WHERE id=? AND room=? AND seen<=? AND found=0 AND slot=\'\' AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND round=? AND phase=\'round\')',p.x,p.z,p.yaw,p.crouch?1:0,JSON.stringify(movementState(p)),t,id,code,t,code,r.round).run();
const mayMove=r.phase==='round'&&t<r.end_at&&q.round===r.round&&!me?.found&&(!isHunter(roundGame(),me)||t>=r.hide_until);
if(act==='leave'){await db.batch([S('DELETE FROM voices WHERE room=? AND sender=?',code,id),S('DELETE FROM players WHERE id=?',id)])}
else if(['tick','tag','use','decoy','field','start','resume','appearance','light'].includes(act)){
if(['tick','tag','use','decoy','field'].includes(act)&&mayMove&&!me.slot){
me.yaw=Number.isFinite(q.pos?.yaw)?q.pos.yaw%(Math.PI*2):me.yaw;
if(Array.isArray(q.inputs)){let sim=Math.max(t-6000,me.sim||Math.max(me.seen,t-350),isHunter(roundGame(),me)?r.hide_until:0),allowed=Math.min(180,Math.max(0,Math.floor((t-sim+90)/(DT*1000)))),taken=0;
for(let a of q.inputs.slice(0,180)){if(taken>=allowed)break;if(!Array.isArray(a)||a.length!==4||!a.every(Number.isFinite)||!Number.isSafeInteger(a[0])||a[0]<=me.ack)continue;if(a[0]!==me.ack+1)break;motion(me,a,r.doors,r.round);taken++}me.sim=q.inputs.length?sim+taken*DT*1000:Math.max(sim,t-100)}
else if(!house&&Number.isFinite(q.pos?.x)&&Number.isFinite(q.pos?.z)){let dx=q.pos.x-me.x,dz=q.pos.z-me.z,pad=Math.min(2,Math.max(.04,(t-me.seen)/1000))*(q.pos.crouch?2:6.6)+.1,ratio=Math.min(1,pad/(Math.hypot(dx,dz)||1));move(me,dx*ratio,dz*ratio);me.y=height(me.x,me.z);me.crouch=!!q.pos.crouch}
await updatePose(me)}else await S('UPDATE players SET seen=? WHERE id=?',t,id).run();
if(act==='appearance')await S('UPDATE players SET appearance=? WHERE id=?',JSON.stringify(style(q.appearance)),id).run();
if(act==='light'){if(r.host!==id||r.phase==='round')fail('Only the host can change lighting between rounds.',403);r.light=normalizeLight(q.light);await S('UPDATE rooms SET light=? WHERE code=?',r.light,code).run()}}
else if(!issued)fail('Unknown room action.');
let people=(await all('SELECT id,name,x,z,yaw,crouch,found,appearance,motion,slot,decoy,hunter FROM players WHERE room=? AND seen>=? ORDER BY joined,id',code,t-STALE)).map(full);
if(!people.length){await S('DELETE FROM rooms WHERE code=?',code).run();return json({left:true})}if(!people.some(v=>v.id===r.host)){r.host=people[0].id;await S('UPDATE rooms SET host=? WHERE code=?',r.host,code).run()}
if(act==='start'){if(id!==r.host)fail('Only the host can start.',403);if(r.phase==='round')fail('The round has already started.',409);if(people.length<2)fail('Invite one more player to start.',409);
const seek=people[r.round%people.length].id,round=r.round+1;
 if(people.length<minPlayers(flags.mode))fail('This mode needs three players.',409);
 const second=flags.mode==='duo'?people[round%people.length].id:null;
 flags={...initialField(r.map,round,flags.mode,people.filter(v=>v.id!==second),seek,t),venue:flags.venue||r.map,scores:flags.scores||{}};fieldRead=JSON.stringify(flags);
 let batch=[S("UPDATE rooms SET round=?,seeker=?,phase='round',hide_until=?,end_at=?,result='',updated=?,doors=?,field=? WHERE code=? AND round=? AND phase!='round'",round,seek,t+HIDE,t+HIDE+seekLength(flags.mode),t,house?houseOpen:allOpen,fieldRead,code,r.round-0)];
people.forEach((v,i)=>{Object.assign(v,(house?flatSpawn:spawn)(i,v.id===seek||v.id===second),{crouch:false,found:false,hunter:v.id===second,slot:'',decoy:null});v.x+=64*startFloor(flags.venue);if(v.hunter)v.x+=1;Object.assign(v,resetMotion(v.x,v.z));v.sim=t;batch.push(S("UPDATE players SET x=?,z=?,yaw=0,crouch=0,found=0,hunter=?,slot='',decoy=NULL,motion=? WHERE id=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND round=? AND hide_until=?)",v.x,v.z,v.hunter?1:0,JSON.stringify(movementState(v)),v.id,code,round,t+HIDE))});await db.batch(batch);r=await get('SELECT * FROM rooms WHERE code=?',code)}
me=people.find(p=>p.id===id);
const hunter=()=>isHunter(roundGame(),me);
async function release(v,found){
 const previous=v.slot||'';
 const target=hidingAt(v.slot);if(target)Object.assign(v,exitSpot(target,r.doors));v.slot='';v.found=!!found;v.crouch=false;let ack=v.ack;Object.assign(v,resetMotion(v.x,v.z),{ack,sim:t});
 const write=await S("UPDATE players SET slot='',hunter=CASE WHEN ? AND NOT EXISTS(SELECT 1 FROM players WHERE room=? AND hunter=1) THEN 1 ELSE hunter END,found=CASE WHEN ? AND NOT EXISTS(SELECT 1 FROM players WHERE room=? AND hunter=1) THEN 0 ELSE ? END,x=?,z=?,crouch=0,motion=? WHERE id=? AND room=? AND found=0 AND slot=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND round=? AND phase='round')",+(found&&flags.mode==='copycat'),code,+(found&&flags.mode==='copycat'),code,v.found?1:0,v.x,v.z,JSON.stringify(movementState(v)),v.id,code,previous,code,r.round).run();
 if(!write.meta.changes)fail('The player moved. Try again.',409);
 if(found&&flags.mode==='copycat'){let live=await get('SELECT hunter,found FROM players WHERE id=?',v.id);v.hunter=!!live.hunter;v.found=!!live.found}
}
if(house&&mayMove&&act==='tick'&&t>=r.hide_until){
 const auto=hauntedDoor(roundGame(),flags,t,people,doorShapes(houseOpen,me.x),overlap);
 if(auto!==r.doors){
 const ok=await S("UPDATE rooms SET doors=?,field=? WHERE code=? AND doors=? AND field=? AND phase='round'",auto,JSON.stringify(flags),code,r.doors,fieldRead).run();
 if(ok.meta.changes){r.doors=auto;fieldRead=JSON.stringify(flags)}
 }
}
if(mayMove&&['tick','field'].includes(act)&&me){
 let output;
 for(let attempt=0;attempt<4;attempt++){
  const next=structuredClone(flags),before=roundGame();
  const changed=observe(before,next,{...me,lamp:q.pos?.lamp===true},oldPose,t,people);
  if(act==='field'){
   try{output=operate(before,next,me,q.intent,q.target,t,people)}catch(e){fail(e.message,409)}
  }
  if(!changed&&!output)break;
  if(output?.view)responseView={kind:output.view,photo:output.photo,side:output.side};
  const data=JSON.stringify(next);
  if(data===fieldRead){flags=next;break}
  const statements=[S("UPDATE rooms SET field=? WHERE code=? AND field=? AND phase='round' AND round=?",data,code,fieldRead,r.round)];
  if(output?.revive)statements.push(S("UPDATE players SET found=0 WHERE id=? AND room=? AND found=1 AND changes()=1",output.revive,code));
  if(output?.travel){
   const spot=output.travel,m={...resetMotion(spot.x,spot.z),ack:me.ack,sim:t,face:spot.yaw};
   statements.push(S("UPDATE players SET x=?,z=?,yaw=?,motion=? WHERE id=? AND room=? AND found=0 AND slot='' AND changes()=1",spot.x,spot.z,spot.yaw,JSON.stringify(m),id,code))
  }
  const result=await db.batch(statements);
  if(result[0].meta.changes){
   flags=next;fieldRead=data;
   if(output?.travel&&result[1].meta.changes)Object.assign(me,output.travel,resetMotion(output.travel.x,output.travel.z),{ack:me.ack});
   if(output?.revive&&result[1].meta.changes)people.find(v=>v.id===output.revive).found=false;
   break
  }
  if(attempt===3&&act==='field')fail('The room changed. Try once more.',409);
  const fresh=await get('SELECT round,phase,field FROM rooms WHERE code=?',code);
  if(fresh.round!==r.round||fresh.phase!=='round')fail('The round has ended.',409);
  fieldRead=fresh.field;flags=JSON.parse(fieldRead)
 }
 if(output?.message)message=output.message
}else if(act==='field')fail('You cannot use field gear right now.',409);
if(act==='decoy'){
 if(!mayMove||hunter()||!me||me.found)fail('Only active hiders can throw a decoy.',409);
 if(!Number.isFinite(q.aim)||Math.abs(q.aim)>8*Math.PI)fail('Choose a throw direction.');
 const event={id:crypto.randomUUID(),...throwPath(me,q.aim,r.doors),at:t+flightMs};
 const value=JSON.stringify(event);
 const used=await S("UPDATE players SET decoy=? WHERE room=? AND id=? AND decoy IS NULL AND found=0 AND slot=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND round=? AND phase='round' AND seeker!=? AND end_at>?)",value,code,id,me.slot,code,r.round,id,t).run();
 if(!used.meta.changes)fail('Your decoy is already used or the round changed.',409);
 me.decoy=value;message=decoyName(r.map)==='coin'?'Coin tossed.':'Pinecone tossed.'
}
if(act==='use'){
if(q.expectedSlot!==undefined&&q.expectedSlot!==me.slot)fail('Your hiding place changed.',409);
if(!mayMove)fail('You cannot interact right now.',409);let obj=nearestFor(me,q.target,r.doors,r.round);if(!obj)fail('Move closer to the opening.',409);
if(obj.kind==='stairs'&&house){
 const spot=landing(obj),before=me.x,ack=me.ack;
 Object.assign(me,spot,resetMotion(spot.x,spot.z),{ack,sim:t,face:spot.yaw,crouch:false});
 const travel=await S("UPDATE players SET x=?,z=?,yaw=?,motion=?,crouch=0 WHERE id=? AND room=? AND slot='' AND found=0 AND x=? AND seen=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND round=? AND phase='round')",me.x,me.z,me.yaw,JSON.stringify(movementState(me)),id,code,before,t,code,r.round).run();
 if(!travel.meta.changes)fail('Move to the stairs and try again.',409);
 message='Floor '+(obj.to+1);
}else if(obj.kind==='exit'){await release(me,false);message='You left the hiding place.'}
else if(obj.kind==='door'){let i=Number(obj.id),mask=r.doors^(1<<i),door=doorShapes(mask,me.x)[i];if(people.some(p=>!p.found&&!p.slot&&overlap(door,p.x,p.z,.32)))fail('Someone is in the doorway.',409);
let write=await S('UPDATE rooms SET doors=? WHERE code=? AND doors=?',mask,code,r.doors).run();if(write.meta.changes)r.doors=mask;else r=await get('SELECT * FROM rooms WHERE code=?',code);message=r.doors&(1<<i)?'Door opened.':'Door closed.'}
else{const target=hidingAt(obj.id);if(hunter()){let hider=people.find(v=>(v.slot===target.id||v.slot==='alt-'+target.id||'alt-'+v.slot===target.id)&&!v.found);if(hider){tagged=hider.name;await release(hider,true);message='Found '+tagged+'!'}else message='No one is hiding here.'}
else{let next={...me,x:target.x,z:target.z,y:0,vy:0,vx:0,vz:0,ground:true,sim:t};let a=await S("UPDATE players SET slot=?,x=?,z=?,crouch=1,motion=? WHERE id=? AND slot='' AND found=0 AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND round=? AND phase='round') AND NOT EXISTS(SELECT 1 FROM players WHERE room=? AND slot IN (?,?) AND found=0 AND seen>=?)",target.id,target.x,target.z,JSON.stringify(movementState(next)),id,code,r.round,code,target.id,target.id.startsWith('alt-')?target.id.slice(4):'alt-'+target.id,t-STALE).run();if(!a.meta.changes)fail('That hiding place is occupied.',409);Object.assign(me,next,{slot:target.id,crouch:true});message='Hiding in '+target.name.toLowerCase()+'.'}}}
if(act==='tag'){if(r.phase!=='round'||t<r.hide_until||t>=r.end_at||!hunter()||q.round!==r.round)fail('It is not your seeking turn.',409);let h=people.filter(p=>!isHunter(roundGame(),p)&&!p.found&&!p.slot&&taggable(me,p,r.doors)).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];if(h){tagged=h.name;await release(h,true)}}
if(r.phase==='round'){let win=!people.some(p=>p.id===r.seeker)?'seeker-left':people.length<2?'alone':people.every(p=>isHunter(roundGame(),p)||p.found)?'found':timedResult({...roundGame(),field:flags,endAt:r.end_at},people,t);if(win){r.phase='ended';r.result=win;
 const scores={};
 for(const v of people)scores[v.id]=(flags.scores?.[v.id]||0)+(scored(win)?(isHunter(roundGame(),v)===seekerWon(win)?3:1):0);
 flags.scores=scores;
 const finish=await S("UPDATE rooms SET phase='ended',result=?,updated=?,field=? WHERE code=? AND round=? AND phase='round'",win,t,JSON.stringify(flags),code,r.round).run();
 if(!finish.meta.changes){
  const final=await get('SELECT result,field FROM rooms WHERE code=? AND round=?',code,r.round);
  if(final){r.result=final.result;flags=JSON.parse(final.field)}
 }
}}
if(t-r.updated>5000)await S('UPDATE rooms SET updated=? WHERE code=?',t,code).run();if(act==='leave')return json({left:true});
let phase=r.phase==='round'?(t<r.hide_until?'hide':'seek'):r.phase;
const decoys=[];
if(me&&r.phase==='round'){
 for(const player of people){
  if(!player.decoy)continue;
  const {id:eventId,start,x,z,at}=JSON.parse(player.decoy);
  if(t-at>1200||!(player.id===id||hearsDecoy(me,{x,z})))continue;
  decoys.push({id:eventId,x,z,at,...(player.id===id?{start}:{})})
 }
}
return json({code,phase,field:sharedField(flags,me,people,t,phase==='ended'),fieldView:responseView,decoyUsed:!!me?.decoy,decoys,map:r.map,round:r.round,seeker:r.seeker,host:r.host,hideUntil:r.hide_until,endAt:r.end_at,result:r.result,now:t,light:r.light,doors:r.doors,tagged,message,people:people.map(p=>{let own=p.id===id,show=own||['lobby','ended'].includes(phase)||!p.slot&&!p.found&&(phase==='hide'?!hunter()&&!isHunter(roundGame(),p)&&(!house||level(me.x)===level(p.x)):me.found||(!house||level(me.x)===level(p.x))&&(isHunter(roundGame(),p)||!hunter()||visible(me,p,r.doors)));return{id:p.id,name:p.name,hunter:!!p.hunter,found:p.found,appearance:p.appearance,...(show?{x:p.x,z:p.z,y:p.y,vault:!!p.vault,vx:p.vx,vz:p.vz,ground:p.ground,yaw:p.yaw,face:p.face,crouch:p.crouch}:{}),...(own?{ack:p.ack,vy:p.vy,slot:p.slot}:{})}}),...(issued?{identity:{id,token}}:{})});
}catch(e){if(!e.status)console.error('Room error',String(e.message));return json({error:e.status?e.message:'The room could not sync. Please try again.'},e.status||503)}}
