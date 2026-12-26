// Local rolling buffer. Never capture a chat panel, microphone or spectator view.
export function replayBuffer(){
 let frames=[],last=-Infinity,frozen=false;
 function reset(){frames=[];last=-Infinity;frozen=false}
 function capture(t,canvas,fx){
  if(frozen||t-last<125||!canvas.width||!canvas.height)return;
  const scale=Math.min(1,384/Math.max(canvas.width,canvas.height));
  const frame=frames.length>=40?frames.shift().frame:document.createElement('canvas');
  const w=Math.max(1,Math.round(canvas.width*scale)),h=Math.max(1,Math.round(canvas.height*scale));
  if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
  const g=frame.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!g)return;
  g.drawImage(canvas,0,0,w,h);
  if(fx.width&&fx.height)g.drawImage(fx,0,0,w,h);
  frames.push({frame,t});last=t;
  while(frames.length>1&&frames[0].t<t-5000)frames.shift()
 }
 function play(c){
  if(!frames.length)return;
  const start=performance.now(),clip=frames.slice(),first=clip[0];
  c.width=first.frame.width;c.height=first.frame.height;
  const g=c.getContext('2d');
  function tick(t){
   if(!c.isConnected||!frozen)return;
   const at=first.t+(t-start)%(clip.at(-1).t-first.t+660);
   const f=clip.findLast(v=>v.t<=at)||first;
   g.drawImage(f.frame,0,0,c.width,c.height);
   requestAnimationFrame(tick)
  }
  tick(start)
 }
 return {reset,capture,play,freeze:()=>{frozen=true},get frozen(){return frozen},get ready(){return frozen&&frames.length>1}}
}
