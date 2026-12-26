import {openExit} from './last-light.mjs';
import {landmarks,rainAt} from './venues.mjs';
import {HOUSE,level,center,roomAt} from './ashwick.mjs';
import {mapProps,modeName,distance,onFloor,windAt} from './field-layout.mjs';
import {visible} from './world.mjs';
export function initialField(map,round,mode,players=[],seeker='',now=Date.now()){
 const ids=players.filter(p=>p.id!==seeker).map(p=>p.id);
 const targets=map===HOUSE?['chair0','lift0','generator0']:['camera','station','bell'];
 return {mode:modeName(mode),since:now,items:{},members:{},events:[],serial:0,pair:ids.length>=2?ids.slice(0,2):[],meet:targets[(Math.max(1,round)-1)%targets.length],met:false}
}
export const isHunter=(game,p)=>p?.id===game.seeker||!!p?.hunter;
const seconds=(t,ms)=>Math.max(0,(t-ms)/1000);
const getProps=(g,state)=>[...mapProps(g.map,g.round),...landmarks(state.venue).filter(o=>o.travel),...(g.map===HOUSE?[0,1,2].map(f=>({id:'case'+f,kind:'fragile',x:center(f)+2.34,z:-6.9,y:0,angle:0})):[{id:'case',kind:'fragile',x:-2,z:7,y:0,angle:0}])];
export function outages(game,state,f,now){
 return game.map===HOUSE&&f===(game.round-1)%3&&now-state.since>=29000&&!state.items['generator'+f]?.fixed
}
export function fieldActions(game,state,me,now){
 if(me.slot||me.found)return [];
 const result=[];
 for(const o of getProps(game,state)){
  if(!onFloor(me,o))continue;
  const d=distance(me,o);
  if(d>3.3)continue;
  const f=level(me.x),it=state.items[o.id]||{},member=state.members[me.id]||{};
  const add=(action,label)=>result.push({kind:'field',id:o.id,action,label,d});
  if(o.movable){
   if(Math.abs(me.x-o.x)<o.w/2+.78&&me.z>o.z+o.d/2-.02&&me.z<o.z+o.d/2+1.9)add('cover',(isHunter(game,me)?'Inspect ':'Hide in ')+o.name);
   continue
  }
  if(d>2.45||Math.abs((me.y||0)-o.y)>2.2)continue;
  if(o.kind!=='hatch'&&!visible(me,{...o,y:o.y},game.doors)&&d>1.2)continue;
  if(o.travel)add('route',o.name+' · take shortcut');
  if(['glass','fragile'].includes(o.kind)&&!it.broken)add('break',o.kind==='glass'?'Break window':'Break crate');
  if(o.kind==='lift'){add('call','Call elevator');if(it.arrives<=now&&now<it.arrives+9000)add('ride','Ride to floor '+((f+1)%3+1))}
  if(o.kind==='chair')add('still',it.until>now?'Set chair rocking':'Still rocking chair');
  if(o.kind==='tv')add('switch',it.on?'Switch TV off':'Switch TV on');
  if(o.kind==='curtain')add('window',it.open?'Close window':'Open window');
  if(o.kind==='hatch')add('peek','Look through service hatch');
  if(o.kind==='generator'&&outages(game,state,f,now))add('restart','Restart floor generator');
  if(o.kind==='bell')add('ring','Ring watchtower bell');
  if(o.kind==='camera')add('read','Check trail camera');
  if(o.kind==='slide'&&me.z<o.z-.8)add('slide','Slide down bank');
  if(o.kind==='station'&&state.mode==='rescue'&&!isHunter(game,me))add(member.hold&&now-member.hold<5500?'release':'hold',member.hold&&now-member.hold<5500?'Finish rescue':'Start rescue buzzer')
 }
 return result.sort((a,b)=>a.d-b.d)
}
function event(state,kind,o,t,extra={}){
 state.events=state.events.filter(e=>t-e.at<10000).slice(-36);
 state.events.push({n:++state.serial,kind,x:o.x,z:o.z,at:t,...extra})
}
const picture=(p,t)=>({appearance:p.appearance,direction:p.yaw||0,crouch:!!p.crouch,at:t});
export function operate(game,state,p,what,target,t,people){
 if(!['hide','seek'].includes(game.phase)||p.found||isHunter(game,p)&&game.phase==='hide')throw Error('Wait until you can move.');
 const m=state.members[p.id]||={};
 if(what==='fake'){
  if(isHunter(game,p)||p.slot)throw Error('Only hiders out of cover can use this.');
  if(m.fake&&t-m.fake<20000)throw Error('Footsteps recharge in 20 seconds.');
  m.fake=t;
  for(let j=1;j<=6;j++){
   const o={x:p.x-Math.sin(p.yaw||0)*j*1.28,z:p.z-Math.cos(p.yaw||0)*j*1.28};
   if(!onFloor(o,p)||!visible(p,o,game.doors))break;
   event(state,'fake',o,t+j*285)
  }
  return {message:'False trail sent.'}
 }
 if(what==='tarp'){
  if(game.map===HOUSE||p.slot||!p.crouch||isHunter(game,p))throw Error('Crouch outdoors to use the tarp.');
  m.tarp=!m.tarp;return {message:m.tarp?'Tarp pulled over your jacket.':'Tarp packed.'}
 }
 if(['left','wait','wave','cheer'].includes(what)){
  if(p.slot||t-(m.signalAt||0)<1200)throw Error('Wait a moment before signaling.');
  m.signalAt=t;m.signal=what;return {message:'Signaled '+what+'.'}
 }
 const act=fieldActions(game,state,p,t).find(a=>a.id===target&&a.action===what);
 if(!act)throw Error('Move closer to use this.');
 const o=getProps(game,state).find(o=>o.id===target),it=state.items[o.id]||={};
 if(what==='read')return {view:'camera',photo:state.photo||null};
 if(what==='peek'){
  const side=Math.sign(o.z-p.z)||1;
  const other=people.filter(q=>q.id!==p.id&&!q.found&&!q.slot&&onFloor(q,p)&&Math.sign(q.z-o.z)===side&&Math.abs(q.x-o.x)<3.9&&Math.abs(q.z-o.z)<6).sort((a,b)=>distance(a,o)-distance(b,o))[0];
  m.peek=t;return {view:'hatch',side,photo:other?picture(other,t):null}
 }
 if(what==='cover')return {cover:o};
 if(t-(it.at||0)<450)throw Error('Give it a moment.');
 it.at=t;
 switch(what){
  case 'route':event(state,'lift',o,t);return {travel:o.travel,message:o.name};
  case 'break':it.broken=true;event(state,'shatter',o,t);return {message:'Broken. Nearby players can hear the crash.'};
  case 'call':it.arrives=t+1350;event(state,'lift',o,it.arrives);return {message:'Lift called. The bell will ring here.'};
  case 'ride':{const next=(level(p.x)+1)%3;event(state,'lift',{x:center(next)+2.48,z:6},t+250);return {travel:{x:center(next)+1.2,z:6,yaw:-Math.PI/2},message:'Floor '+(next+1)}}
  case 'still':it.until=it.until>t?0:t+12000;break;
  case 'switch':it.on=!it.on;break;
  case 'window':it.open=!it.open;it.until=t+4000;break;
  case 'restart':it.fixed=true;break;
  case 'slide':event(state,'slide',o,t);return {travel:{x:o.x,z:o.z+3.8,yaw:Math.PI},message:'You slid down the bank.'};
  case 'hold':if(!people.some(q=>q.found))throw Error('No teammate needs rescue.');m.hold=t;event(state,'station',o,t);return {message:'Stay by the buzzer for two seconds, then finish the rescue.'};
  case 'release':{if(t-m.hold<1800)throw Error('Keep holding the buzzer.');const q=people.find(v=>v.found);if(!q)throw Error('No teammate needs rescue.');m.hold=0;event(state,'station',o,t);return {revive:q.id,message:q.name+' is back in the round.'}}
 }
 event(state,o.kind,o,t);return {message:({restart:'Power restored.',still:it.until?'The rocking chair is still.':'The chair is rocking again.',switch:it.on?'TV static on.':'TV switched off.',window:it.open?'Window opened.':'Window closed.',ring:'The watchtower bell rings.'})[what]}
}
export function observe(game,state,p,previous,t,people){
 if(!p||p.found||p.slot)return false;
 const moved=previous&&distance(previous,p)>.025;
 const speed=Math.hypot(p.vx||0,p.vz||0);
 let dirty=false;
 const m=state.members[p.id]||{};
 if(moved&&speed>1.65&&rainAt(state.venue||game.map,t-state.since)>.05&&(!m.print||t-m.print>800)){
  (state.members[p.id]||={}).print=t;
  state.tracks=[...(state.tracks||[]).filter(q=>t-q.at<11000).slice(-59),{x:p.x,z:p.z,angle:p.face||0,at:t}];dirty=true
 }
 if(m.tarp&&!p.crouch){m.tarp=false;dirty=true}
 if(m.hold&&!getProps(game,state).some(o=>o.kind==='station'&&distance(p,o)<2.45)){m.hold=0;dirty=true}
 for(const o of getProps(game,state)){
  if(!onFloor(p,o)||distance(p,o)>4.2)continue;
  const d=distance(p,o),it=state.items[o.id]||{};
  if(o.kind==='camera'&&moved&&d<3.7&&(!state.photo||t-state.photo.at>3400)&&!isHunter(game,p)){
   state.photo=picture(p,t);dirty=true
  }
  const trigger=o.kind==='curtain'&&d<1.1||o.kind==='shelf'&&speed>3.4&&d<1.45||o.kind==='bridge'&&Math.abs(p.x-o.x)<.76&&Math.abs(p.z-o.z)<3||o.kind==='creek'&&Math.abs(p.z-o.z)<1.6&&Math.abs(p.x-o.x)<4&&Math.abs(p.x+30.4)>.5&&Math.abs(p.x+25.8)>.75;
  const shine=o.kind==='glass'&&!it.broken&&p.lamp&&d<4&&(-Math.sin(p.yaw)*(o.x-p.x)-Math.cos(p.yaw)*(o.z-p.z))/(d||1)>.45;
  if((moved&&trigger||shine)&&t-(it.trigger||0)>(shine?650:1400)){
   state.items[o.id]={...it,trigger:t,until:t+(shine?950:4000)};
   if(!shine)event(state,o.kind,o,t);
   dirty=true
  }
 }
 if(state.pair.includes(p.id)&&!state.met&&game.phase==='seek'){
  const place=getProps(game,state).find(o=>o.id===state.meet);
  const partners=state.pair.map(id=>people.find(q=>q.id===id&&!q.found&&!q.slot));
  if(place&&partners.every(q=>q&&distance(q,place)<3)&&!people.some(q=>isHunter(game,q)&&partners.some(v=>distance(q,v)<14&&visible(q,v,game.doors)))){
   state.met=true;dirty=true
  }
 }
 return dirty
}
export function sharedField(state,me,people,now,ended=false){
 const circle=state.pair.includes(me?.id);
 const known={};for(const o of people){const m=state.members[o.id];if(m&&(o.id===me?.id||Number.isFinite(o.x)&&distance(me,o)<15&&!o.slot&&visible(me,o)))known[o.id]={tarp:!!m.tarp,signal:m.signal,signalAt:m.signalAt,hold:o.id===me.id?m.hold:undefined}}
 return {venue:state.venue,scores:state.scores||{},tracks:(state.tracks||[]).filter(q=>now-q.at>1250&&now-q.at<11000&&distance(q,me)<14&&visible(me,q)),mode:state.mode,since:state.since,items:state.items,events:state.events.filter(e=>now-e.at<9000),members:known,serial:state.serial,pair:circle?state.pair:[],meet:circle?state.meet:null,met:circle&&state.met,bonus:circle&&ended&&state.met&&state.pair.every(id=>people.some(q=>q.id===id&&!q.found&&!q.hunter))}
}
export function fieldVisuals(game,state,p,people,t){
 const props=getProps(game,state).filter(o=>onFloor(p,o)&&distance(p,o)<58);
 const wind=windAt(game.map,t-state.since);let tv=0;
 if(game.map===HOUSE){
  const f=level(p.x);
  for(const z of [-12,4,12])props.push({id:'mirror'+f+'-'+z,kind:'mirror',angle:Math.PI/2,x:center(f)-10.92,z,y:0})
 }
 const list=props.map(o=>{
  const it=state.items[o.id]||{},active=o.kind==='tv'?!!it.on&&!outages(game,state,level(o.x),t):o.kind==='curtain'?it.open||it.until>t:o.kind==='chair'?!(it.until>t):o.kind==='lift'?Math.abs(t-it.arrives)<1800:o.kind==='generator'?!outages(game,state,level(o.x),t):it.until>t||t-it.at<1750;
  if(o.kind==='tv'&&active)tv=Math.max(tv,Math.max(0,1-distance(o,p)/12));
  return {...o,kind:it.broken?'shards':o.kind,active,phase:seconds(t,state.since)}
 });
 const goal=openExit(game,t);
 if(goal&&onFloor(p,goal))list.push({...goal,id:'last-light',kind:'beacon',angle:0,y:0,active:true,phase:seconds(t,state.since)});
 for(const o of landmarks(state.venue))if(!o.travel&&onFloor(p,o)&&distance(p,o)<42)list.push(o);
 for(const q of state.tracks||[])if(t-q.at>1250&&t-q.at<11000&&distance(p,q)<14)list.push({...q,id:'print'+q.at,kind:t-q.at>7000?'faint':'print',y:.026});
 for(const v of people){
  if(v.found||v.slot||!Number.isFinite(v.x)||!onFloor(v,p))continue;
  const m=state.members[v.id]||{};
  if(m.tarp&&v.crouch)list.push({id:'tarp'+v.id,kind:'tarp',x:v.x,z:v.z,y:v.y||0,angle:v.yaw,active:true});
  if(m.signal&&t-m.signalAt<2600)list.push({id:'signal'+v.id,kind:'signal',x:v.x+.34,z:v.z,y:(v.y||0)+(v.crouch?.89:1.54),active:true,angle:['left','wait','wave','cheer'].indexOf(m.signal),phase:(t-m.signalAt)/1000})
 }
 return {list,tv,wind,dark:outages(game,state,level(p.x),t)}
}
