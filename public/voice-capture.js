// Preserve short utterances and the end of every push-to-talk transmission.
class ForestCapture extends AudioWorkletProcessor {
 constructor(){
  super();this.active=false;this.block=new Float32Array(3200);this.n=this.phase=this.sum=this.count=0;
  this.port.onmessage=e=>{
   if(!e.data&&this.active&&this.n>0)this.flush();
   this.active=!!e.data;this.n=this.phase=this.sum=this.count=0;
  };
 }
 flush(){
  const chunk=this.block;
  this.port.postMessage(chunk,[chunk.buffer]);
  this.block=new Float32Array(3200);this.n=0;
 }
 process(inputs,outputs){
  const input=inputs[0]?.[0];
  if(this.active&&input)for(let i=0;i<input.length;i++){
    this.sum+=input[i];this.count++;this.phase+=16000;
    if(this.phase>=sampleRate){
      this.phase-=sampleRate;this.block[this.n++]=this.sum/this.count;this.sum=this.count=0;
      if(this.n===3200)this.flush();
    }
  }
  for(const out of outputs)for(const ch of out)ch.fill(0);
  return true;
 }
}
registerProcessor('forest-capture',ForestCapture);
