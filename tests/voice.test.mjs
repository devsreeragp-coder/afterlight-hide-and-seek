import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {encode,decode,RATE} from '../game/codec.mjs';
test('capture, relay and playback preserve a short utterance while the normal poll is waiting',async()=>{
 const packets=[],audio=[],tracks=[],handlers=[],scheduled=[];
 let Proc;
 vm.runInNewContext(readFileSync('public/voice-capture.js','utf8'),{
  AudioWorkletProcessor:class {constructor(){this.port={}}},sampleRate:48000,registerProcessor:(name,cls)=>Proc=cls
 });
 class Worklet {
  constructor(){
   let proc=new Proc();this.port={postMessage:data=>proc.port.onmessage({data})};
   proc.port.postMessage=data=>queueMicrotask(()=>this.port.onmessage({data}));
   handlers.push(proc)
  }
  connect(){} disconnect(){}
 }
 const link=()=>({connect(){},disconnect(){},gain:{value:0}});
 class AC {
  constructor(){this.audioWorklet={addModule:async()=>{}};this.currentTime=1;this.destination={}}
  async resume(){} async close(){}
  createMediaStreamSource(){return link()}
  createBuffer(){return {duration:.2,copyToChannel:data=>audio.push(data)}}
  createBufferSource(){return {...link(),start(){},stop(){}}}
  createGain(){return link()}
 }
 let stillWaiting;
 const env={encode,decode,RATE,AbortController,Date,window:{AudioContext:AC,AudioWorkletNode:Worklet,addEventListener(){}},document:{hidden:false,addEventListener(){}},AudioWorkletNode:Worklet,
 navigator:{mediaDevices:{async getUserMedia(){const t={enabled:true,stop(){this.enabled=false}};tracks.push(t);return {getTracks:()=>[t],getAudioTracks:()=>[t]}}}},
 setTimeout:(fn,delay)=>{if(delay===0)scheduled.push(fn);return 1},clearTimeout(){},
 fetch:async(url,opts)=>{
  const q=JSON.parse(opts.body);let data={};
  if(q.uploadOnly){packets.push(...q.frames);data={accepted:q.frames.length}}
  else if(q.listen&&q.id==='a')await new Promise(r=>stillWaiting=r);
  else if(q.listen)data={lane:'play',voice:packets.map((payload,i)=>({n:i+1,sender:'a',gain:1,bearing:0,name:'A',payload}))};
  return {ok:true,json:async()=>data}
 }};
 vm.runInNewContext(readFileSync('game/social.mjs','utf8').replace(/^import .*?;\n/,'').replace('export function socials','function socials'),env);
 const make=id=>env.socials(()=>({id}),()=>{},()=>{}),a=make('a'),b=make('b');
 await a.arm();assert.equal(tracks[0].enabled,false);
 const outstanding=scheduled.shift()();
 a.talk(true);assert.ok(tracks[0].enabled);
 handlers[0].process([[Float32Array.from({length:4800},(_,i)=>.25*Math.sin(i*.063))]],[]);
 a.talk(false);assert.equal(tracks[0].enabled,false);
 await new Promise(setImmediate);
 assert.equal(packets.length,1);stillWaiting();await outstanding;
 await b.arm();await scheduled.shift()();
 assert.equal(audio.length,1);assert.ok(audio[0].some(x=>x>.20));
 assert.ok(Math.abs(audio[0][3100])<.002);assert.equal(tracks[1].enabled,false);
 a.stop();b.stop();
});
