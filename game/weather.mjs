import {projector} from './lens.mjs';
import {rainAt} from './venues.mjs';
import {level,center} from './ashwick.mjs';
import {cabins,visible} from './world.mjs';
import {isHunter} from './field-rules.mjs';
import {ambientCue} from './audio.mjs';
const near=(p,v)=>Math.hypot(v.x-p.x,v.z-p.z);
const indoors=p=>level(p.x)>=0||cabins.some(b=>Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2);
export function atmosphere(c){
 const g=c.getContext('2d'),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let stamp=0,beat=0,pant=0,breath=0,rumble=-1,ghost=-1,wind=0,drip=0;
 return (s,p,others,fx,t,dt)=>{
  const age=t-s.field.since,a=age*.001,inside=indoors(p),house=level(p.x)>=0;
  const rain=inside?0:rainAt(s.field.venue||s.map,age);
  if(stamp!==s.field.since){stamp=s.field.since;ghost=rumble=-1;breath=0}
  const speed=Math.hypot(p.vx||0,p.vz||0);
  breath=Math.max(0,Math.min(5,breath+dt*(speed>4?1.8:-.85)));
  if(breath>1.2&&t>pant){ambientCue('breath',breath*.16);pant=t+1140-breath*84}
  const danger=s.phase==='seek'&&!isHunter(s,p)?Math.min(16,...others.filter(o=>isHunter(s,o)&&Number.isFinite(o.x)&&level(o.x)===level(p.x)).map(o=>near(p,o))):16;
  if(danger<14&&t>beat){ambientCue('heart',1-danger/17);beat=t+360+danger*43}
  const W=Math.min(860,c.clientWidth),H=Math.round(W*c.clientHeight/Math.max(1,c.clientWidth));
  if(!W||!H)return;
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  g.clearRect(0,0,W,H);
  const phase=(a+8)%27;
  if(rain>.4){
   if(phase<1&&!quiet){g.fillStyle='rgba(212,235,255,'+(.38*Math.exp(-phase*5))+')';g.fillRect(0,0,W,H)}
   if(phase>1&&phase<2&&rumble!==Math.floor((a+8)/27)){rumble=Math.floor((a+8)/27);ambientCue('thunder',.8)}
   if(t>drip){ambientCue('rain',.27*rain);drip=t+1150}
  }
  if(!inside){
   const f=fx.wind+.56*rain;
   if(rain>.02){
    g.fillStyle='rgba(45,72,93,'+.18*rain+')';g.fillRect(0,0,W,H);
    g.strokeStyle='rgba(202,226,243,'+.4*rain+')';g.lineWidth=.88;g.beginPath();
    for(let i=0;i<Math.floor(W*.32*rain);i++){
     const x=((i*337.35+a*(51+6*(i%8))+p.yaw*75)%W+W)%W,y=(i*143.476+a*(552+(i%6)*98))%H;
     g.moveTo(x,y);g.lineTo(x+f*2.1,y+8+i%13)
    }g.stroke()
   }
   for(let i=0;i<19;i++){
    const x=W*((a*.02+i*.57334+Math.cos(a*.4+i)*.063)%1),y=(a*(31+3*i)+i*165.75)%H;
    if(i<7){g.fillStyle=i%2?'#a47f3b99':'#697938a6';g.beginPath();g.ellipse(x,y,1+Math.abs(Math.sin(a+i)),4+i%3,a*3+i,0,6.29);g.fill()}
    else if(s.light!=='day'){
     g.fillStyle='rgba(222,235,115,'+(.48+.42*Math.sin(2.5*a+i))+')';g.beginPath();g.arc(x,H*.63+H*.24*Math.sin(a*.34+i),1.6,0,6.29);g.fill()
    }
   }
   for(let j=0;j<3;j++)fx.list.push({kind:'crow',id:'crow'+j,x:Math.sin(.143*a)*16+j*2,z:6+Math.cos(.143*a)*15+j,y:6+j*.51+Math.sin(a+j),angle:-a*.143+1.57,phase:a+j,active:true});
   fx.list.push({kind:'hare',id:'hare',x:2+3*Math.sin(a*.4),z:5+2*Math.sin(a*.14),angle:a*.45,y:Math.max(0,Math.sin(a*6))*.27})
  }
  if(house){
   const cycle=Math.floor(a/17),elapsed=a%17,seed=Math.abs(Math.sin((s.round+cycle)*327.234));
   if(elapsed>4&&elapsed<7&&seed>.16){
    const dir=p.z>0?-1:1;
    const z=Math.abs(p.z)>15?p.z+dir*6:Math.max(-14,Math.min(14,p.z+dir*5));
    const o={id:'veil',kind:seed>.53?'spirit':'shadow',x:center(level(p.x))+(elapsed-5.5)*1.36,z,angle:dir<0?0:Math.PI,y:.06+.08*Math.sin(a*3)};
    if(o.kind==='shadow'){
     const yaw=p.yaw||0,side=(elapsed-5.5)*1.23;
     o.x=p.x+Math.sin(yaw)*1.58+Math.cos(yaw)*side;
     o.z=p.z+Math.cos(yaw)*1.58-Math.sin(yaw)*side;
     o.angle=yaw
    }
    if(visible(p,o,s.doors))fx.list.push(o)
   }
   if(elapsed>=9&&ghost!==cycle){
    ghost=cycle;const side=seed>.5?1:-1;
    if(!others.some(q=>Math.sign(q.x-center(level(p.x)))===side&&near(q,p)<6))ambientCue('whisper',.59,side*.8)
   }
  }
  fx.wind=Math.max(fx.wind,rain*.55);fx.wet=rain>.12;fx.wetness=rainAt(s.field.venue||s.map,age);
  if(quiet)g.clearRect(0,0,W,H)
 }
}

// The camera callback runs before the color buffer is presented. Reflect
// only the projected pool or pane, never the controls or private room UI.
export function reflections(canvas,cam,p,options,renderer){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 if(!W||!H||p.slot)return;
 const project=projector(cam,W,H);
 for(const prop of options.fieldProps){
  if(prop.kind==='creek'&&near(prop,p)<14){
   const points=[[-4,-1.24],[4,-1.24],[4,1.24],[-4,1.24]].map(([x,z])=>project(prop.x+x,.054,prop.z+z));
   if(points.some(q=>!q))continue;
   g.save();g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.clip();g.globalAlpha=.31;
   const line=Math.min(...points.map(q=>q[1]));
   for(let y=Math.max(0,line);y<Math.min(H,line*2,Math.max(...points.map(q=>q[1])));y+=3){
    const sy=(2*line-y)*renderer.height/H;
    g.drawImage(renderer,0,sy,renderer.width,3*renderer.height/H,Math.sin(y*.38+performance.now()*.004)*3,y,W,3.1)
   }g.restore()
  }
  const mirror=prop.kind==='mirror';
  if(!mirror&&prop.kind!=='glass'||near(p,prop)>3.7||Math.abs(cam.x-prop.x)<.1||!options.reflection)continue;
  const bottom=mirror?.25:1.04;
  const pts=[[-.59,bottom],[.59,bottom],[.59,2.01],[-.59,2.01]].map(([z,y])=>project(prop.x+.09,y,prop.z+z));
  if(pts.some(v=>!v)||!visible(p,prop,options.doors))continue;
  const bot=project(2*prop.x-p.x,p.y||0,p.z),top=project(2*prop.x-p.x,(p.y||0)+1.94,p.z);
  if(!bot||!top)continue;
  const size=bot[1]-top[1];
  if(size<=0||pts.every(([x])=>x<0)||pts.every(([x])=>x>W))continue;
  g.save();g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.clip();g.globalAlpha=.66;
  const model=options.reflection(p,cam);
  g.translate(bot[0],bot[1]);g.scale(-1,1);g.drawImage(model,-size*.32,-size*.97,size*.64,size);g.restore()
 }
}
