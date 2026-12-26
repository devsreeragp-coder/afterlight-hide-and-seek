import {encode,decode,RATE} from './codec.mjs';
export function socials(getIdentity,onChange,notify){let generation=0,timer,net=false,chat=[],after=0,va=0,armed=false,arming=false,talking=false,frames=[],stream,ac,node,source,sink,chan='',clocks=new Map(),sources=new Set(),talkers=new Map(),sent='',err='',yaw=0,reqs=new Set(),uploading=false,voiceId=0,level=0,quietSince=0,lastAudio=0,uploadErr='';
const config=()=>({chat,after,armed,arming,talking,level:talking?level:0,quiet:talking&&quietSince>0&&Date.now()-quietSince>1400,err:uploadErr||err,talkers:[...talkers.values()].filter(p=>p.until>Date.now()).map(p=>p.name)});
async function call(q,ident=getIdentity()){if(!ident)throw Error('Join a room first.');let ctl=new AbortController();reqs.add(ctl);let t=setTimeout(()=>ctl.abort(),8000);try{let r=await fetch('/api/comms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...ident,...q}),signal:ctl.signal,cache:'no-store'});let v=await r.json();if(!r.ok)throw Error(v.error||'Could not reach the room.');return v}finally{clearTimeout(t);reqs.delete(ctl)}}
function play(v){if(!armed||!ac)return;try{let data=decode(v.payload);if(!data)return;let now=ac.currentTime,time=clocks.get(v.sender)||0;if(time<now+.025||time>now+1.65)time=now+.115;let b=ac.createBuffer(1,data.length,RATE);b.copyToChannel(data,0);let o=ac.createBufferSource(),gain=ac.createGain();o.buffer=b;gain.gain.value=v.gain*.95;o.connect(gain);if(ac.createStereoPanner){let pan=ac.createStereoPanner();pan.pan.value=Math.sin(v.bearing+yaw)*.74;gain.connect(pan);pan.connect(ac.destination)}else gain.connect(ac.destination);o.start(time);clocks.set(v.sender,time+b.duration);sources.add(o);o.onended=()=>sources.delete(o);talkers.set(v.sender,{name:v.name,until:Date.now()+680})}catch{}}
function accept(v){if(chan&&chan!==v.lane){stopOutput();frames=[]}chan=v.lane;let changed=false;for(let m of v.messages||[]){if(m.n>after){chat.push(m);after=m.n;changed=true}}chat=chat.slice(-65);for(let clip of v.voice||[]){if(clip.n>va){va=clip.n;play(clip)}}if(changed||v.voice?.length||err){err='';onChange(config())}}
// Outgoing speech never waits for the text or listening poll to finish.
async function upload(){
 if(uploading||!armed||!frames.length||!getIdentity())return;
 let token=voiceId;uploading=true;
 const batch=frames.splice(0,6);
 try{
   let reply=await call({frames:batch,uploadOnly:true});
   if(token===voiceId){uploadErr=reply.accepted===batch.length?'':'Unstable voice connection';}
 }catch(e){if(token===voiceId)uploadErr='Voice disconnected. Check your connection.'}
 finally{if(token===voiceId){uploading=false;onChange(config());if(frames.length)upload()}}
}
function captured(samples,token){
 if(!armed||voiceId!==token||!samples?.length)return;
 let sq=0;for(let i=0;i<samples.length;i++)sq+=samples[i]*samples[i];
 let rms=Math.sqrt(sq/samples.length);
 level=Math.min(1,Math.sqrt(rms*5.4));
 if(rms>.0025)quietSince=0;else if(!quietSince)quietSince=Date.now();
 lastAudio=Date.now();
 frames.push(encode(samples));
 if(frames.length>6){frames.shift();uploadErr='Voice delayed. Check your connection.'}
 onChange(config());upload();
}
function schedule(ms){clearTimeout(timer);if(!getIdentity())return;timer=setTimeout(sync,ms)}
async function sync(){if(net||!getIdentity())return;let g=generation,token=voiceId;net=true;try{const v=await call({after,voiceAfter:va,listen:armed});if(g===generation&&token===voiceId)accept(v)}catch(e){if(g===generation&&e.name!=='AbortError'){err='Reconnecting…';onChange(config())}}finally{if(g===generation){net=false;schedule(document.hidden?2400:armed?65:1000)}}}
function stopOutput(){for(let n of sources)try{n.stop()}catch{}sources.clear();clocks.clear();talkers.clear()}
function talk(v){v=!!v&&armed&&!document.hidden;if(talking===v)return;talking=v;level=0;quietSince=v?Date.now():0;if(v){uploadErr='';lastAudio=Date.now()}for(let t of stream?.getAudioTracks()||[])t.enabled=v;node?.port.postMessage(v);onChange(config());if(v){ac?.resume().catch(()=>{uploadErr='Tap the mic to resume audio.';onChange(config())});let begun=lastAudio;setTimeout(()=>{if(talking&&lastAudio===begun){uploadErr='No audio from mic. Disable voice and enable it again.';onChange(config())}},1600)}}
function disarm(purge=true){talk(false);voiceId++;uploading=false;uploadErr='';level=0;arming=false;armed=false;for(let t of stream?.getTracks()||[])t.stop();stream=null;for(let n of [node,source,sink])try{n?.disconnect()}catch{}node=source=sink=null;stopOutput();ac?.close().catch(()=>{});ac=null;frames=[];if(purge&&getIdentity())call({disarm:true}).catch(()=>{});onChange(config())}
async function arm(){if(armed){disarm();return}if(arming)return;const g=generation,token=++voiceId;let ss;arming=true;onChange(config());try{if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode)throw Error('Voice needs an HTTPS browser with microphone support. Try Chrome on Android or PC.');
const A=window.AudioContext||window.webkitAudioContext;ac=new A({latencyHint:'interactive'});ac.resume().catch(()=>{});ss=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});if(token!==voiceId||g!==generation||!arming||document.hidden){ss.getTracks().forEach(t=>t.stop());return}stream=ss;stream.getAudioTracks().forEach(t=>{
 t.enabled=false;t.onended=()=>{if(token===voiceId){disarm();notify('Microphone disconnected. Enable voice to reconnect.')}};
 t.onmute=()=>{if(token===voiceId&&talking){uploadErr='Your device muted the microphone.';onChange(config())}};
 });if(!ac.audioWorklet)throw Error('Open the game in Chrome to use your microphone.');await ac.audioWorklet.addModule('/voice-capture.js?v=4');if(g!==generation||token!==voiceId||!arming)return;source=ac.createMediaStreamSource(stream);node=new AudioWorkletNode(ac,'forest-capture');sink=ac.createGain();sink.gain.value=0;source.connect(node);node.connect(sink);sink.connect(ac.destination);node.port.onmessage=e=>captured(e.data,token);node.onprocessorerror=()=>{if(token===voiceId){disarm();notify('Audio stopped. Enable the mic to restart.')}};armed=true;arming=false;onChange(config());notify('Voice enabled. Hold Talk or V to speak.');schedule(0)}catch(e){ss?.getTracks().forEach(t=>t.stop());if(token===voiceId&&g===generation){disarm(false);notify(e.name==='NotAllowedError'?'Microphone permission was declined. Text chat still works.':e.message||'Microphone unavailable.')}}}
async function send(text){text=text.trim();if(!text)return;let g=generation;const v=await call({text,after,voiceAfter:va,listen:false});if(g===generation)accept(v)}
function start(){generation++;uploadErr='';after=va=0;chat=[];chan=err='';net=false;schedule(0);onChange(config())}
function stop(){const old=getIdentity();generation++;clearTimeout(timer);for(let c of reqs)c.abort();reqs.clear();disarm(false);if(old)fetch('/api/comms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...old,disarm:true}),keepalive:true}).catch(()=>{});chat=[];after=va=0;net=false;chan=err='';onChange(config())}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(armed||arming))disarm()});window.addEventListener('pagehide',()=>{if(armed)disarm()});
return {start,stop,send,talk,arm,state:config,setYaw:y=>yaw=y}}
