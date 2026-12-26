import {bootSurface,stride} from './realism.mjs';
import {cabins,height,visible} from './world.mjs';
import {fieldRange,makeFieldClip,makeFieldBed} from './field-audio.mjs';
import {level} from './ashwick.mjs';
let ac,master,on=false,mode='night',amb,gen=0,cache=new Map(),last=0,flip=0,remote=new Map();
export function timber(x,z){return x>150||height(x,z)>.05||cabins.some(c=>Math.abs(x-c.x)<c.w/2&&Math.abs(z-c.z)<c.d/2)}
async function buffer(k){if(!cache.has(k))cache.set(k,fetch('/audio/'+k+'.ogg').then(r=>{if(!r.ok)throw Error('Missing sound');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).catch(()=>{cache.delete(k);return null}));return cache.get(k)}
async function snd(k,vol=1,pan=0,loop=false,profile=null){if(!on||!ac)return null;let b=await buffer(k);if(!b||!on)return null;const o=ac.createBufferSource(),g=ac.createGain();o.buffer=b;o.loop=loop;o.playbackRate.value=loop?1:.96+Math.random()*.08;g.gain.value=vol;if(profile){
 const filter=ac.createBiquadFilter();
 filter.type='lowpass';filter.frequency.value=profile.cutoff;
 o.playbackRate.value*=profile.pitch;o.connect(filter);filter.connect(g);
 if(profile.echo){
  const tap=ac.createDelay(.15),gain=ac.createGain();
  tap.delayTime.value=profile.echo;gain.gain.value=.16;
  filter.connect(tap);tap.connect(gain);gain.connect(g)
 }
}else o.connect(g);if(ac.createStereoPanner){let p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);p.connect(master)}else g.connect(master);o.start();return o}
async function ambient(){let n=++gen;try{amb?.stop()}catch{}amb=null;if(!on)return;if(mode==='house'){
 const room=ac.createGain(),sources=[];room.gain.value=.046;room.connect(master);
 for(let hz of [56,56.38,84.15,112.4,167.6]){
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=hz;g.gain.value=56/hz;o.connect(g);g.connect(room);o.start();sources.push(o)
 }
 amb={stop(){room.disconnect();for(let o of sources)o.stop()}};return
}
const a=await snd(mode,.44,0,true);if(!a)return;if(n===gen)amb=a;else a.stop()}
export function skySound(v){v=v==='house'?'house':v==='day'?'day':'night';if(v!==mode){mode=v;ambient()}}
export function noise(enable){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination)}on=enable;master.gain.setTargetAtTime(on?.75:0,ac.currentTime,.06);if(on)ac.resume().catch(()=>{});updateBeds();ambient();return on}catch{return false}}
let surfaceVenue='forest',surfaceWet=false,surfaceDoors;
export function bootProfile(x,z,venue,wet,muffled=false){
 const surface=bootSurface(x,z,venue,wet);
 const [cutoff,pitch,gain,echo]={
  tile:[9500,1.2,.94,.078],carpet:[880,.88,.49,0],mud:[2400,.82,.82,0],
  soil:[7200,1,1,0],wood:[5800,1,.94,.046]
 }[surface];
 return {surface,cutoff:muffled?660:cutoff,pitch,gain:gain*(muffled?.43:1),echo}
}
function foot(x,z,volume,pan,muffled=false,landing=false){
 const profile=bootProfile(x,z,surfaceVenue,surfaceWet,muffled);
 const clip=profile.surface==='mud'||profile.surface==='soil'?'soil':'wood';
 snd(landing?'land':clip+(1+flip++%2),volume*profile.gain*footstepGain,pan,false,profile);
 if(profile.surface==='mud')snd('soil'+(1+flip%2),volume*.28*footstepGain,pan,false,{...profile,cutoff:4900,pitch:1.55})
}
export function step(v,low,x=0,z=0){
 if(!on||v<.5||performance.now()<last)return;
 last=performance.now()+500/stride(v,low);
 foot(x,z,low?.32:v>5?.85:.72,flip%2?.07:-.07)
}
export function land(x=0,z=0){if(on){foot(x,z,.78,0,false,true);last=performance.now()+155}}
export function doorSound(open,x,z,p){const d=Math.hypot(x-p.x,z-p.z);if(d<25)snd(open?'door-open':'door-close',.80*Math.max(.03,1-d/25),Math.sin(Math.atan2(x-p.x,-(z-p.z))+(p.yaw||0))*.7)}
export function otherSteps(others,p){
 if(!on)return;
 const now=performance.now();
 for(const v of others){
  const speed=Math.hypot(v.vx||0,v.vz||0),d=Math.hypot(v.x-p.x,v.z-p.z);
  if(v.found||v.slot||!Number.isFinite(d)||level(p.x)!==level(v.x)||v.ground===false||speed<.7||d>14||(remote.get(v.id)||0)>now)continue;
  remote.set(v.id,now+500/stride(speed,v.crouch));
  const pan=Math.sin(Math.atan2(v.x-p.x,-(v.z-p.z))+(p.yaw||0))*.8;
  foot(v.x,v.z,(v.crouch?.23:.65)*(1-d/14),pan,!visible(p,v,surfaceDoors))
 }
}
export function bell(){if(!on||!ac)return;for(let [offset,f] of [[0,440],[.11,659]]){let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+offset;o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.11,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g);g.connect(master);o.start(t);o.stop(t+.25)}}

export function decoySound(kind,event,listener,delay=0){
 if(!on||!ac)return;
 const dx=event.x-listener.x,dz=event.z-listener.z,d=Math.hypot(dx,dz);
 const gain=Math.max(0,1-d/26),yaw=listener.yaw||0;
 const pan=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(d||1);
 for(const [offset,strength] of [[0,1],[.185,.53],[.32,.28]]){
  if(delay+offset<-.12)continue;
  const t=ac.currentTime+Math.max(0,delay+offset),coin=kind==='coin';
  for(const [hz,volume] of coin?[[1810,.14],[2980,.08],[4210,.036]]:[[147,.28],[259,.14],[630,.06]]){
   const note=ac.createOscillator(),env=ac.createGain(),end=t+(coin?.19:.105);
   note.type=coin?'sine':'triangle';note.frequency.setValueAtTime(hz*(1+offset*.17),t);
   if(!coin)note.frequency.exponentialRampToValueAtTime(hz*.42,end);
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*gain*strength),t+.004);env.gain.exponentialRampToValueAtTime(.0001,end);
   const stereo=ac.createStereoPanner?.();note.connect(env);
   if(stereo){stereo.pan.value=Math.max(-1,Math.min(1,pan));env.connect(stereo);stereo.connect(master)}else env.connect(master);
   note.start(t);note.stop(end+.01);note.onended=()=>{note.disconnect();env.disconnect();stereo?.disconnect()}
  }
 }
}

const fieldBuffers=new Map(),beds=new Map(),levels={wind:0,tv:0};
let footstepGain=1;
function fieldBuffer(kind,loop=false){
 const key=(loop?'bed:':'cue:')+kind;
 if(!fieldBuffers.has(key))fieldBuffers.set(key,loop?makeFieldBed(ac,kind):makeFieldClip(ac,kind));
 return fieldBuffers.get(key)
}
export function fieldSound(kind,point,listener){
 if((kind==='fake'||kind==='shatter')&&level(point.x)===level(listener.x)){
  const x=point.x-listener.x,z=point.z-listener.z,d=Math.hypot(x,z),pan=Math.sin(Math.atan2(x,-z)+(listener.yaw||0))*.84;
  if(d<18){if(kind==='fake')snd((timber(point.x,point.z)?'wood':'soil')+(1+flip++%2),.86*(1-d/18),pan);else ambientCue('shatter',1-d/18,pan)}
  return
 }
 if(!on||!ac||!point||!listener||!Object.hasOwn(fieldRange,kind))return;
 if(level(point.x)!==level(listener.x))return;
 const dx=point.x-listener.x,dz=point.z-listener.z,distance=Math.hypot(dx,dz);
 const reach=fieldRange[kind];
 if(!Number.isFinite(distance)||distance>=reach)return;
 const voice=ac.createBufferSource(),gain=ac.createGain(),stereo=ac.createStereoPanner?.();
 voice.buffer=fieldBuffer(kind);
 const proximity=1-distance/reach;
 gain.gain.value=.87*proximity*(.62+.38*proximity);
 voice.connect(gain);
 if(stereo){
  const yaw=listener.yaw||0;
  stereo.pan.value=.86*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(distance||1);
  gain.connect(stereo);stereo.connect(master)
 }else gain.connect(master);
 voice.onended=()=>{voice.disconnect();gain.disconnect();stereo?.disconnect()};
 voice.start()
}
function updateBeds(){
 if(!ac)return;
 for(const kind of ['wind','tv']){
  const target=on?levels[kind]:0;
  let bed=beds.get(kind);
  if(target<.01){
   if(bed){bed.gain.gain.setTargetAtTime(0,ac.currentTime,.045);bed.voice.stop(ac.currentTime+.22);beds.delete(kind)}
   continue
  }
  if(!bed){
   const voice=ac.createBufferSource(),gain=ac.createGain();
   voice.buffer=fieldBuffer(kind,true);voice.loop=true;
   voice.connect(gain);gain.gain.value=0;gain.connect(master);
   voice.onended=()=>{voice.disconnect();gain.disconnect()};voice.start();
   bed={voice,gain,value:-1};beds.set(kind,bed)
  }
  if(Math.abs(target-bed.value)<.018)continue;
  bed.value=target;bed.gain.gain.setTargetAtTime(target*(kind==='wind'?.88:.60),ac.currentTime,.12)
 }
}
export function fieldAmbience({wind=0,tv=0,wetness=0}={},listener,venue='forest',doors){
 surfaceVenue=venue;surfaceWet=wetness>.21;surfaceDoors=doors;
 const w=Math.min(1,Math.max(0,Number(wind)||0)),v=Math.min(1,Math.max(0,Number(tv)||0));
 if(w===levels.wind&&v===levels.tv)return;
 levels.wind=w;levels.tv=v;footstepGain=1-.79*Math.max(w,v);
 updateBeds()
}

// Non-verbal cues use the same master mute and spatial pan as footsteps.
const noises=new Map();
export function ambientCue(kind,vol=1,pan=0){
 if(!on||!ac)return;
 const stereo=ac.createStereoPanner?.(),bus=stereo||master;
 if(stereo){stereo.pan.value=pan;stereo.connect(master)}
 const now=ac.currentTime;
 function sound(at,duration,freq,gain,bw=0){
  const source=bw?ac.createBufferSource():ac.createOscillator(),g=ac.createGain(),t=now+at;
  if(bw){
   if(!noises.has(kind)){
    const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),out=buffer.getChannelData(0);
    for(let i=0;i<out.length;i++)out[i]=Math.random()*2-1;
    noises.set(kind,buffer)
   }
   source.buffer=noises.get(kind);
   const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=bw;
   source.connect(filter);filter.connect(g)
  }else{source.frequency.value=freq;source.frequency.exponentialRampToValueAtTime(freq*.58,t+duration);source.connect(g)}
  g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(vol*gain,t+duration*(kind==='heart'?.08:.28));
  g.gain.exponentialRampToValueAtTime(.00001,t+duration);
  g.connect(bus);source.start(t);source.stop(t+duration)
 }
 if(kind==='heart'){sound(0,.17,102,.23);sound(.147,.155,73,.18)}
 if(kind==='breath'){sound(0,.46,590,.39,1.54);sound(.36,.46,940,.25,1.16)}
 if(kind==='rain')sound(0,2.45,3400,.21,.44);
 if(kind==='thunder'){sound(0,2.98,94,1.2,.57);sound(.25,1.26,162,.61,.48)}
 if(kind==='whisper')for(const [t,hz] of [[0,2800],[.15,855],[.45,2150],[.63,1130],[.91,3580]]){sound(t,.42,hz,.37,3.9);sound(t,.39,hz*.43,.18,2)}
 if(kind==='shatter')for(let i=0;i<9;i++)sound(i*.035,.45,750+i*432,.37,7);
 if(stereo)setTimeout(()=>stereo.disconnect(),3650)
}
