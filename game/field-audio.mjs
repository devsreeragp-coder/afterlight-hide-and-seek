// Mono, deterministic sound effects. A cached clip needs just one source per
// playback, even when several props are triggered in a busy multiplayer room.
const rate=22050, tau=Math.PI*2;

function clip(seconds,seed){
 const data=new Float32Array(Math.ceil(seconds*rate));
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function strike(at,seconds,hz,to,gain,partials=[1]){
  const start=Math.round(at*rate),n=Math.min(Math.round(seconds*rate),data.length-start);
  const attack=Math.min(.009,seconds*.08),speed=(to-hz)/seconds;
  for(let i=0;i<n;i++){
   const t=i/rate,phase=tau*(hz*t+.5*speed*t*t);
   let value=0;
   for(let j=0;j<partials.length;j++)value+=partials[j]*Math.sin((j+1)*phase);
   data[start+i]+=gain*value*Math.min(1,t/attack)*Math.exp(-5*t/seconds)
  }
 }
 // Difference between two low-pass filters yields a soft band of noise.
 function brush(at,seconds,low,high,gain,attack=.035){
  const start=Math.round(at*rate),n=Math.min(Math.round(seconds*rate),data.length-start);
  const a=1-Math.exp(-tau*low/rate),b=1-Math.exp(-tau*high/rate);
  let lo=0,hi=0;
  for(let i=0;i<n;i++){
   const t=i/rate,w=random();lo+=a*(w-lo);hi+=b*(w-hi);
   data[start+i]+=gain*(hi-lo)*Math.min(1,t/attack)*Math.exp(-4.3*t/seconds)
  }
 }
 return {data,strike,brush}
}
const cues={
 lift(c){c.strike(0,.18,91,53,.33);c.brush(0,.32,140,1600,.38);c.strike(.14,.82,755,754,.48);c.strike(.14,.42,1198,1195,.17)},
 chair(c){c.strike(0,.34,231,144,.17,[1,.31,.14]);c.brush(.02,.29,480,2300,.52);c.strike(.32,.17,131,82,.28)},
 tv(c){c.brush(0,.12,650,6200,.8,.002);c.strike(.008,.08,185,80,.31)},
 curtain(c){c.brush(0,.51,460,4200,.53,.065);c.brush(.23,.33,800,6000,.36,.045)},
 hatch(c){c.strike(0,.14,410,242,.35,[1,.2]);c.brush(.065,.32,100,2100,.5);c.strike(.30,.17,128,70,.39)},
 shelf(c){for(const [t,a] of [[0,1],[.16,.67],[.28,.41],[.36,.27]]){c.strike(t,.32,963,951,.35*a);c.strike(t,.2,1635,1621,.17*a);c.brush(t,.09,300,4200,.56*a,.002)}},
 generator(c){for(let i=0;i<13;i++)c.strike(i*.071,.09,92+i,47+i,.38,[1,.42,.15]);c.brush(0,.83,110,1700,.64,.06);c.strike(.92,.40,71,72,.25,[1,.26,.17])},
 creek(c){c.brush(0,.48,190,6000,1,.012);c.brush(.11,.42,900,6900,.67,.041);c.strike(.04,.13,295,130,.15)},
 log(c){c.strike(0,.24,139,82,.42,[1,.21]);c.brush(.015,.24,310,2050,.38,.004)},
 bridge(c){c.strike(0,.41,167,126,.33,[1,.39,.23]);c.brush(0,.41,650,2300,.48,.02);c.strike(.18,.34,211,181,.15,[1,.3])},
 wind(c){c.brush(0,1.55,90,970,1.65,.28);c.brush(.25,1.11,470,2600,.55,.22)},
 slide(c){c.brush(0,1.07,120,1700,1.04,.12);c.brush(.16,.66,650,3500,.62,.08);c.strike(.87,.18,107,54,.4)},
 bell(c){for(const [f,a] of [[386,.44],[501,.22],[876,.19],[1193,.11]])c.strike(.016,1.95,f,f-2,a);c.brush(0,.07,190,3000,.57,.002)},
 station(c){for(const t of [0,.34])c.strike(t,.30,161,161,.26,[1,.8,.56,.33,.17]);c.strike(.68,.12,106,96,.18)},
 van(c){for(let i=0;i<13;i++)c.strike(i*.058,.09,74+i*2,44+i,.28,[1,.55,.32]);c.brush(.03,.93,160,1750,.77,.1);c.strike(1.03,.2,99,55,.8);c.brush(1.03,.24,380,3600,.63,.002)}
};
const durations={lift:1.05,chair:.53,tv:.14,curtain:.59,hatch:.49,shelf:.71,generator:1.35,creek:.57,log:.28,bridge:.55,wind:1.61,slide:1.13,bell:2,station:.82,van:1.3};
export const fieldRange={lift:29,chair:12,tv:17,curtain:9,hatch:16,shelf:24,generator:36,creek:21,log:12,bridge:22,wind:52,slide:26,bell:115,station:70,van:54};
export function makeFieldClip(context,kind){
 if(!Object.hasOwn(cues,kind))return null;
 const c=clip(durations[kind],kind.charCodeAt(0)*9211+kind.length);
 cues[kind](c);
 const buffer=context.createBuffer(1,c.data.length,rate);buffer.copyToChannel(c.data,0);return buffer
}
export function makeFieldBed(context,kind){
 const seconds=kind==='wind'?3.9:2.2,n=Math.round(seconds*rate),buf=context.createBuffer(1,n,rate),out=buf.getChannelData(0);
 let seed=kind==='wind'?76:83,slow=0,fast=0,hiss=0;
 for(let i=0;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const w=seed/2147483648-1,phase=tau*i/n;
  slow+=.012*(w-slow);fast+=.15*(w-fast);hiss+=.56*(w-hiss);
  const gust=.64+.21*Math.sin(phase)+.15*Math.cos(phase*3);
  out[i]=kind==='wind'?(slow*3+(fast-slow)*.6)*gust:(hiss-fast*.75)*.61+.039*Math.sin(phase*132)
 }
 // Blend the first few milliseconds across the loop boundary.
 for(let i=0;i<128;i++){const f=i/128;out[i]=out[n-1]*(1-f)+out[i]*f}
 return buf
}
