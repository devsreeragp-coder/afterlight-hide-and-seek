import {query,json,fail,STALE} from './rooms.mjs';
export const HEARING=20;
function lane(p,r,t){if(r.phase!=='round'||t>=r.end_at)return 'lobby';if(p.found)return 'spec'+r.round;if(t<r.hide_until)return (p.id===r.seeker||p.hunter?'count':'hide')+r.round;return 'play'+r.round}
const cursor=v=>Number.isSafeInteger(v)&&v>=0?v:0;
export async function communications(req,env,t=Date.now()){try{
if(req.method!=='POST')fail('Use the room controls.',405);let raw=await req.text();if(raw.length>15500)fail('Packet too large.',413);let q;try{q=JSON.parse(raw)}catch{fail('Invalid packet.')};if(!q||typeof q!=='object')fail('Invalid packet.');if(!env)fail('Room communication unavailable.',503);const {db,S,get,all}=query(env),code=String(q.code||'');
const p=await get('SELECT id,name,x,z,found,hunter FROM players WHERE id=? AND token=? AND room=? AND seen>=?',String(q.id||''),String(q.token||''),code,t-STALE);if(!p)fail('Join this room to communicate.',401);let r=await get('SELECT phase,round,seeker,hide_until,end_at FROM rooms WHERE code=?',code);if(!r)fail('Room closed.',404);
const group=lane(p,r,t),spec=group.startsWith('spec'),textGroup=spec?'spectators'+r.round:'all';
if(q.disarm){await S('DELETE FROM voices WHERE room=? AND sender=?',code,p.id).run();return json({ok:true})}
if(q.text!==undefined){let body=String(q.text).trim().replace(/[\u0000-\u001f\u007f]+/g,' ');if(!body||body.length>240)fail('Messages must be 1–240 characters.');let a=await S("INSERT INTO messages(room,sender,name,body,scope,created) SELECT ?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM messages WHERE room=? AND sender=? AND created>?)",code,p.id,p.name,body,textGroup,t,code,p.id,t-650).run();if(!a.meta.changes)fail('Wait a moment before sending another message.',429);await S('DELETE FROM messages WHERE room=? AND n < COALESCE((SELECT n FROM messages WHERE room=? ORDER BY n DESC LIMIT 1 OFFSET 79),0)',code,code).run()}
let input=Array.isArray(q.frames)?q.frames.slice(0,6):[],ops=[];for(let payload of input){if(typeof payload!=='string'||payload.length!==2140||!/^[A-Za-z0-9+/]+={0,2}$/.test(payload))fail('Invalid voice packet.');ops.push(S('INSERT INTO voices(room,sender,name,scope,x,z,payload,created) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM voices WHERE room=? AND sender=? AND created>?)<12',code,p.id,p.name,group,p.x,p.z,payload,t,code,p.id,t-1000))}
if(ops.length||q.listen)ops.push(S('DELETE FROM voices WHERE created<?',t-5000));
const writes=ops.length?await db.batch(ops):[];
if(q.uploadOnly)return json({accepted:writes.slice(0,input.length).reduce((n,w)=>n+Number(w.meta.changes),0),now:t});
const after=cursor(q.after),vafter=cursor(q.voiceAfter);let messages=after?await all('SELECT n,sender,name,body,scope,created FROM messages WHERE room=? AND n>? AND (scope=? OR scope=?) ORDER BY n LIMIT 55',code,after,'all',textGroup):(await all('SELECT n,sender,name,body,scope,created FROM messages WHERE room=? AND (scope=? OR scope=?) ORDER BY n DESC LIMIT 35',code,'all',textGroup)).reverse();
let voice=[];if(q.listen){const clips=await all('SELECT n,sender,name,x,z,payload,created FROM voices WHERE room=? AND scope=? AND sender!=? AND n>? AND created>=? AND (x-?)*(x-?)+(z-?)*(z-?)<? ORDER BY n LIMIT 55',code,group,p.id,vafter,t-1500,p.x,p.x,p.z,p.z,HEARING**2);
voice=clips.map(v=>{let dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz);return{n:v.n,sender:v.sender,name:v.name,payload:v.payload,created:v.created,gain:Math.max(.01,(1-d/HEARING)**1.15),bearing:Math.atan2(dx,-dz)}})}
return json({messages,voice,lane:group,now:t});
}catch(e){if(!e.status)console.error('Comms error',String(e.message));return json({error:e.status?e.message:'Room communication temporarily unavailable.'},e.status||503)}}
