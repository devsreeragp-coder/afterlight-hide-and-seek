import {scored,seekerWon} from './last-light.mjs';
import {esc} from './menu.mjs';
const tasks={finish:'Finish a round',win:'Win with your team',decoy:'Throw a decoy',online:'Finish a private match'};
const row=(a,b)=>'<div class="journal-row"><span>'+a+'</span>'+b+'</div>';
const action=(a,name,i='')=>'<button class="smallbtn" data-a="'+a+'" data-index="'+i+'">'+name+'</button>';
export function career(read,save,day=()=>new Date().toDateString()){
 const key='afterlight-journal';
 function load(){
  let d;
  try{d=JSON.parse(read(key))}catch{}
  if(!d||!Number.isSafeInteger(d.xp)||!Array.isArray(d.friends)||!Array.isArray(d.rounds))d={xp:0,friends:[],rounds:[],wins:0,played:0};
  if(d.day!==day()||!d.done){d.day=day();d.done={}}
  return d
 }
 const write=d=>save(key,JSON.stringify(d)),level=()=>1+Math.floor(load().xp/100);
 function award(s,hunter){
  if(!scored(s.result))return 0;
  const d=load(),id=[s.code,s.round,s.field.since].join('/');
  if(d.rounds.includes(id))return 0;
  const win=hunter===seekerWon(s.result);
  d.played++;if(win)d.wins++;
  let points=win?65:40;
  for(const [k,v] of Object.entries({finish:true,win,decoy:s.decoyUsed,online:s.code})){
   if(v&&!d.done[k]){d.done[k]=true;points+=25}
  }
  d.rounds=[id,...d.rounds.slice(0,39)];d.xp+=points;write(d);return points
 }
 function add(name){
  name=name?.trim().slice(0,24);
  const d=load();
  if(!name||d.friends.includes(name))return;
  d.friends.push(name);write(d)
 }
 function remove(i){const d=load();d.friends.splice(i,1);write(d)}
 function html(s,self){
  const d=load(),l=level(),online=!!s?.code;
  const present=online?s.people.map((q,i)=>q.id!==self&&!d.friends.includes(q.name)?row(esc(q.name),action('add-room','Add friend',i)):'').join(''):'';
  return '<div class="roompin"><strong>Level '+l+'</strong><b>'+d.xp+' XP</b></div><progress class="xp" max="100" value="'+d.xp%100+'"></progress><p>'+ (100-d.xp%100)+' XP to next level · '+d.wins+' wins in '+d.played+' rounds</p><div class="kicker">DAILY MISSIONS · +25 XP EACH</div>'+
   Object.entries(tasks).map(([k,v])=>row(v,d.done[k]?'<b>Done ✓</b>':'<span>+25</span>')).join('')+
   '<p class="muted">Finish for 40 XP or win for 65 XP. Daily bonuses refresh at local midnight.</p><div class="kicker">REWARDS</div>'+
   row('Sunrise jacket · My hiker',l>=2?'Unlocked':'Level 2')+row('Victory cheer · Field gear',l>=3?'Unlocked':'Level 3')+
   '<p class="muted">Progress and friend names stay in this browser.</p><div class="kicker">FRIENDS</div>'+present+
   row('<input id="friend-name" maxlength="24" placeholder="Friend’s name" aria-label="Friend’s name">',action('add-friend','Add'))+
   d.friends.map((n,i)=>row(esc(n),(online?action('invite-friend','Invite',i):'')+action('remove-friend','Remove',i))).join('')+
   '<p class="muted">'+(online?'Choose Invite to share a private room link. Friends can join between rounds.':'Create or join a private room to invite friends.')+'</p>'
 }
 return {level,award,add,remove,html,friend:i=>load().friends[i]}
}
export function rankings(s){
 const scores=s.field?.scores;
 if(!s.code||!Object.keys(scores||{}).length)return '';
 const pts=p=>scores[p.id]||0;
 return '<details class="rankings"><summary>Room rankings</summary><p class="muted">Each win earns 3 points. Each loss earns 1.</p>'+
  [...s.people].sort((a,b)=>pts(b)-pts(a)).map(p=>row((1+s.people.filter(q=>pts(q)>pts(p)).length)+' · '+esc(p.name),'<b>'+pts(p)+' pts</b>')).join('')+'</details>'
}
