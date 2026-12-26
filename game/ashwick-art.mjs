import {finish,fittings} from './district.mjs';
import {rng} from './world.mjs';
import {rooms,walls,furniture,hides,level,center,stairs,houseDoors} from './ashwick.mjs';
// Painted wall panels share a 256px tile in the mobile and WebGL renderers.
export function paintTile(key,atlas=null,hardware=false,venue="haunted",surfaces=null){
 const c=document.createElement('canvas');c.width=c.height=hardware&&atlas?416:256;
 const g=c.getContext('2d',{willReadFrequently:true}),rand=rng(45);
 const size=c.width;g.scale(size/256,size/256);
 // Keep a procedural fallback if decoding the high resolution atlas fails.
 function swatch(i,x=0,y=0,w=256,h=256,opacity=1){
  if(!atlas)return;
  const pitch=atlas.naturalWidth/3;
  g.globalAlpha=opacity;
  g.drawImage(atlas,(i%3)*pitch+4,Math.floor(i/3)*pitch+4,pitch-8,pitch-8,x,y,w,h);
  g.globalAlpha=1
 }
 const fill=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const line=(x,y,x2,y2,col,n=1)=>{g.strokeStyle=col;g.lineWidth=n;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()};
 const oval=(x,y,w,h,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()};
 const text=(t,x,y,size,col='#ffdfa4')=>{g.fillStyle=col;g.font='bold '+size+'px Georgia,serif';g.textAlign='center';g.fillText(t,x,y,235)};
 function panel(x,y,w,h,color='#422929',trim='#815c43'){
  fill(x,y,w,h,'#170f14');fill(x+2,y+2,w-4,h-4,trim);fill(x+4,y+4,w-8,h-8,color);
  line(x+5,y+h-5,x+w-5,y+h-5,'#997456',2);line(x+5,y+5,x+w-5,y+5,'#2c1c1b',3);
 }
 function glow(x,y,r,col){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,'#ff972300');fill(x-r,y-r,r*2,r*2,a)}
 function wood(base){
  fill(0,0,256,256,base);
  for(let i=0;i<540;i++)fill(rand()*256,rand()*290-55,1,rand()*85,rand()<.55?'#25171829':'#e6b87813');
 }
 function sconce(x,y){
  glow(x,y,105,'#ffb557af');glow(x,y,57,'#ffb544b5');
  oval(x,y+10,8,15,'#301d17');fill(x-3,y,6,25,'#986a32');fill(x-6,y-12,12,23,'#ffffd7');
  for(let k of [-1,1])fill(x-9,y+k*12,18,3,'#4c301a');glow(x,y,19,'#fffca1c9');
 }
 function wall(theme=0){
  fill(0,0,256,256,['#435759','#633640','#3d475a'][theme]);
  for(let x=0;x<=256;x+=16){
   fill(x,0,2,202,'#070e1824');
   for(let y=0;y<182;y+=24){let u=x+(y%48?8:0);oval(u,y,2,5,'#d5b68440');oval(u-3,y+3,2,1.7,'#d5b68442');oval(u+3,y+3,2,1.7,'#d5b68442')}
  }
  for(let i=0;i<42;i++){let x=rand()*256,y=rand()*170;for(let j=0;j<8;j++){let nx=x+rand()*9-5,ny=y+rand()*4;line(x,y,nx,ny,'#100d1c39',.8);x=nx;y=ny}}
  swatch(0,0,0,256,187,theme===0?.91:.67);
  if(theme===1)fill(0,0,256,184,'#7f30314d');
  if(theme===2)fill(0,0,256,184,'#141f4666');
  fill(0,184,256,72,'#2e1d21');
  for(let x=0;x<256;x+=64)panel(x+1,188,62,57,'#3c292a','#5e4235');
  for(let y of [1,177,248]){fill(0,y,256,8,'#211820');fill(0,y+2,256,1.5,'#ad8451')}
  fill(0,10,256,2,'#b48f64');
 }
 const [type,arg]=key.split(':');
 if(type==='lantern'||type==='sconce'){
  let gr=g.createLinearGradient(0,0,256,0);
  for(let [v,k] of [[0,'#8f4d21'],[.22,'#ffb851'],[.48,'#fffad8'],[.8,'#ffd382'],[1,'#ab652e']])gr.addColorStop(v,k);
  fill(0,0,256,256,gr);
  for(let i=0;i<=256;i+=32)fill(i,0,2,256,'#7d422c65');
  for(let y of [0,240])fill(0,y,256,16,'#422723')
 }else if(type==='planks'||type==='carpet'||type==='ceiling'){
  wood(type==='ceiling'?'#514846':'#795142');
  for(let i=0;i<16;i++){fill(i*16,0,1,256,'#301f23');fill(i*16+1,0,1,256,'#ad816345');fill(i*16,rand()*256,16,1,'#281d1d')}
  if(type==='ceiling'){for(let i=0;i<256;i+=64)panel(i,0,64,256,'#4d4544','#302a30')}
  if(type==='carpet'){
   fill(0,0,256,256,'#78293a');
   for(let x=0;x<256;x+=32)for(let y=0;y<256;y+=32){
    let u=x+(y%64?16:0);for(let j of [-1,1]){line(u,y,u+16*j,y+32,'#aa684b',1.6);oval(u+4*j,y+5,2,4,'#bf835d')}
    oval(u,y,3,6,'#4d202f')
   }
   for(let x of [6,14,241,249])fill(x,0,2,256,'#d49959');
  }
 }else if(type==='wall'||type==='light'||type==='art'||type==='glass'||type==='number'||type==='stair'){
  wall(type==='wall'||type==='light'?Number(arg):0);
  if(type==='light')sconce(128,102);
  if(type==='number'){
   panel(65,101,126,53,'#1a2021','#b9945b');text(arg,128,139,33);sconce(128,73)
  }
  if(type==='art'){
   panel(67,33,122,128,'#10141a','#b08950');
   oval(128,97,50,57,'#283138');oval(128,86,24,36,'#15161b');oval(128,85,15,21,'#ae9b7f');
   oval(128,141,37,31,'#13151a');fill(81,152,95,6,'#906436');for(let j of [-1,1]){oval(128+6*j,84,5,3,'#27201e');oval(128+6*j,84,1.5,1.5,'#fff5c3')}
   line(123,96,132,96,'#493234',1.4);
   for(let i=0;i<14;i++)line(73+i*8,38,68+i*8,152,'#ede6cf0b');
  }
  if(type==='art')swatch(6,68,31,120,136);
  if(type==='glass'){
   panel(29,17,198,213,'#476179');let a=g.createLinearGradient(0,22,0,207);a.addColorStop(0,'#243343');a.addColorStop(1,'#86a7ac');fill(36,23,184,201,a);
   oval(166,66,21,22,'#d3e4e5');for(let j=0;j<24;j++)fill(36+j*7.5,145+rand()*35,8,80,'#19222e89');
   for(let i=0;i<180;i++){let x=rand()*175+40,y=rand()*175+25;line(x,y,x-2,y+rand()*24,'#dafffe55')}
   for(let i of [93,158]){fill(i,22,5,203,'#18212b');fill(33,i,190,6,'#1c242d')}
   for(let x of [17,211])for(let j=0;j<6;j++)fill(x+j*5,14,5,225-j*3,j%2?'#552332':'#722f37');
  }
  if(type==='glass')swatch(7,15,14,226,225);
  if(type==='stair'){
   panel(57,56,142,77,'#15252a','#d5ac68');text('STAIRS',128,81,15);text(arg,128,118,30);sconce(36,102);sconce(220,102)
  }
 }else if(type==='sofa'){
  fill(0,0,256,256,'#732834');
  for(let y=0;y<256;y+=40)for(let x=0;x<270;x+=25){line(x,y,x+12,y+40,'#481828',3);line(x,y,x-12,y+40,'#a35253',2);oval(x,y,2.6,4,'#321f29')}
 }else if(type==='books'){
  wood('#372421');for(let y=4;y<250;y+=49){
   fill(7,y,241,43,'#141820');
   for(let x=10;x<239;){let h=26+rand()*15,w=6+rand()*9;
    fill(x,y+42-h,w-1,h,['#934638','#686348','#91724e','#435865','#74414f'][Math.floor(rand()*5)]);
    fill(x,y+44-h,w-1,1,'#c59a62');fill(x,y+37,w-1,1,'#d5b377');x+=w}
   fill(0,y+44,256,2,'#915f37');
  }
 }else{
  wood(type==='locker'?'#49565a':'#5c382e');
  if(['cupboard','door','locker'].includes(type)){
   for(let x of [7,132]){panel(x,8,117,152);panel(x,165,117,81)}
   fill(126,0,4,256,'#21181b');
   if(type==='door'){panel(85,49,86,41,'#1b2429','#a88958');text(arg,128,78,22)}
   for(let x of type==='door'?[229]:[110,146]){oval(x,139,7,8,'#321e17');oval(x,138,5,6,'#f0b75e')}
  }
  if(type==='box'){for(let x of [15,218])fill(x,0,22,256,'#27242b');fill(0,57,256,13,'#251e1f');panel(111,45,34,60,'#ab763d')}
  if(type==='desk')for(let x of [3,133]){panel(x,10,120,214);fill(x+39,85,42,13,'#bc8751')}
 }
 const cell={planks:1,carpet:2,books:3,cupboard:4,door:5,sofa:8}[type];
 if(cell!=null)swatch(cell);
 if(type==='door'&&atlas){panel(91,67,74,36,'#15191c','#c89c58');text(arg,128,93,21)}
 if(type==='locker')swatch(4,0,0,256,256,.51);
 if(type==='wood'||type==='ceiling')swatch(1,0,0,256,256,type==='wood'?.28:.13);
 let a=g.createLinearGradient(0,0,0,256);a.addColorStop(0,'#0807175c');a.addColorStop(.4,'#23141f00');a.addColorStop(.89,'#100c1940');a.addColorStop(1,'#0708139e');
 if(!['planks','carpet','ceiling'].includes(type))fill(0,0,256,256,a);
 const palette={
  hospital:['#93aba5','#365d5e','#d5ded6','WARD  /  07','#a13432'],
  school:['#c4a077','#473531','#a78659','CLASS  /  03','#234737'],
  railway:['#82909a','#263d51','#726252','PLATFORM  2','#ffb94d'],
  mall:['#957e9e','#37274a','#c7baba','GALLERIA   B2','#ffa777']
 }[venue];
 if(palette){
  const [upper,lower,ceramic,sign,accent]=palette;
  if(['wall','art','number','light'].includes(type)){
   fill(0,0,256,256,upper);fill(0,144,256,112,lower);fill(0,138,256,5,accent);
   for(let i=0;i<256;i+=32){fill(i,0,1,256,'#10172929');fill(0,i,256,1,'#10172929')}
   if(type==='art'||type==='number'){
    panel(24,61,208,59,lower,accent);text(type==='number'?arg:sign,128,98,type==='number'?28:18)
   }
   if(type==='light')sconce(128,102);
   for(let i=0;i<370;i++)fill(rand()*256,rand()*256,rand()*4,rand()*10,'#11171914')
  }
  if(type==='planks'||type==='carpet'){
   fill(0,0,256,256,ceramic);
   for(let x=0;x<256;x+=64)for(let y=0;y<256;y+=64){
    fill(x,y,63,63,(x+y)%128?'#0c132139':'#ffffff11');fill(x,y,63,2,'#22212a55')
   }
   if(type==='carpet')for(let x of [12,239])fill(x,0,5,256,accent)
  }
  if(type==='sofa')fill(0,0,256,256,venue==='hospital'?'#b8cfc4dc':lower+'ba')
 }
 finish(g,surfaces,venue,type,arg,{fill,line,panel,text,oval});
 if(atlas)return {canvas:c,data:hardware?null:g.getImageData(0,0,256,256).data};
 let pixels=g.getImageData(0,0,256,256),v=pixels.data;
 // Fine fabric weave, aged timber and irregular patches in the plaster.
 const timber=['planks','wood','box','cupboard','desk','door'].includes(type);
 const cloth=['sofa','carpet'].includes(type);
 const grain=Float32Array.from({length:256},()=>rand()*10-5);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  let i=(y*256+x)*4,n=(rand()-.5)*(cloth?26:13);
  if(timber)n+=grain[x]+3.7*Math.sin(x*1.52+Math.sin(.061*y+.016*x)*3)+3*Math.sin(x*.22+Math.cos(.024*y));
  else if(cloth)n+=((x+y)%2-.5)*8;
  else n+=4*Math.sin(.11*x+.15*y)*Math.cos(.075*x-.042*y);
  v[i]+=n;v[i+1]+=n;v[i+2]+=n
 }
 g.putImageData(pixels,0,0);return {canvas:c,data:v}
}

export function interiors(f,mask,venue="haunted"){
 const c=center(f),out=[];
 function block(x,z,w,d,b,h,t,edge=t,top='wood'){out.push({x,z,w,d,b,h,t,edge,top})}
 for(let a of walls.filter(a=>level(a.x)===f)){
  let {x,z,w,d,h,base}=a,n=x===c?1:Math.ceil(Math.max(w,d)/3.5);
  for(let j=0;j<n;j++){
   let u=(j+.5)/n-.5,X=x+(w>d?w*u:0),Z=z+(d>w?d*u:0),key='wall:'+f;
   if(Math.abs(x-c)>11&&[1,3,6,8].includes(j))key='glass';
   else if(x===c){let st=stairs.find(s=>s.f===f&&s.sign===Math.sign(z));key=st?'stair:'+(st.to>f?'UP ':'DOWN ')+(st.to+1):'glass'}
   else if(base>0)key='wood';
   else if(Math.abs(x-c)<3&&Math.abs(z)<16){let r=rooms.find(r=>r.f===f&&r.side===Math.sign(x-c)&&Math.abs(r.z-z)<3);if(r)key=z>r.z?'number:'+r.num:'art'}
   else if(w>d)key=j===1?'art':'light:'+f;
   else if(Math.abs(z)>16)key='light:'+f;
   let W=w>d?w/n:w,D=d>w?d/n:d;
   block(X,Z,W,D,base,h,key);
   if(key==='glass'&&Math.abs(X-c)>11){
    const front=X-Math.sign(X-c)*.148;
    block(front,Z,.34,D*.89,.32,.078,'wood');
    for(const s of [-1,1])block(front,Z+s*D*.419,.096,.075,.39,2.99,'wood');
    for(const y of [1.64,3.34])block(front,Z,.09,D*.85,y,.059,'wood')
   }
   // Raised brass fittings on the hall side. Leave the openings clear.
   if(key.startsWith('number:')){
    const edge=X-Math.sign(X-c)*.176;
    block(edge,Z,.168,.16,2.39,.39,'sconce');
    for(const y of [2.365,2.78])block(edge,Z,.207,.21,y,.043,'wood');
   }
   if(!base){
    for(let [y,ht,overhang] of [[.024,.12,.046],[1.012,.057,.042],[3.50,.135,.077]]){
     block(X,Z,W+(w>d?0:overhang),D+(d>w?0:overhang),y,ht,'wood')
    }
   }
  }
 }
 fittings(block,c,f,venue);
 function pendant(x,z){
  if(venue==='hospital'||venue==='mall'){
   block(x,z,1.56,.52,3.49,.16,'metal');
   for(const side of [-1,1])block(x,z+side*.119,1.42,.098,3.446,.049,'lantern','lantern','lantern');
   return
  }
  if(venue==='railway'){
   block(x,z,.035,.035,3.14,.5,'metal');
   block(x,z,.91,.57,3.1,.07,'metal');
   block(x,z,.71,.38,2.98,.14,'lantern','lantern','lantern');return
  }
  block(x,z,.23,.23,3.59,.058,'wood');
  block(x,z,.027,.027,3.21,.4,'wood');
  block(x,z,.36,.36,3.18,.06,'wood');
  block(x,z,.34,.34,2.97,.21,'lantern','lantern','lantern');
  block(x,z,.38,.38,2.94,.033,'wood','wood','lantern');
 }
 for(let z=-12;z<16;z+=8)pendant(c,z);
 for(let r of rooms.filter(r=>r.f===f)){
  pendant(r.x,r.z);
  for(let s of [-1,1])block(r.doorX,r.z+1.1*s,.27,.105,0,2.58,'wood');
  block(r.doorX,r.z,.27,2.43,2.49,.14,'wood');
 }
 for(let a of houseDoors(mask).filter(a=>a.room.f===f))block(a.x,a.z,a.w,a.d,0,a.h,'door:'+a.room.num,'wood');
 for(let a of hides.filter(a=>level(a.x)===f)){
  if(a.kind==='desk'){block(a.x,a.z,a.w,a.d,.69,.36,'desk','wood');for(let i of [-1,1])block(a.x+i*.78,a.z,.18,a.d,0,.7,'wood')}
  else {block(a.x,a.z,a.w,a.d,0,a.h,a.kind,'wood');block(a.x,a.z,a.w+.06,a.d+.05,a.h,.06,'wood')}
 }
 for(let a of furniture.filter(a=>a.room.f===f)){
  if(a.type==='sofa'){
   let bed=a.room.theme.includes('room')||a.room.theme==='Nursery';
   if(bed){
    for(const i of [-1,1])for(const j of [-1,1])block(a.x+i*1.49,a.z+j*.77,.15,.39,.0,.36,'wood');
    block(a.x,a.z,3.3,1.9,.34,.07,'wood')
   }else block(a.x,a.z,3.3,1.9,.07,.34,'wood');block(a.x,a.z,3.22,1.82,.41,.17,'sofa','sofa','sofa');
   block(a.x,a.z+.76,3.3,.38,.47,.59,bed?'wood':'sofa');
   for(let s of [-1,1])block(a.x+s*(bed?.71:1.46),a.z+(bed?.43:0),bed?1.2:.36,bed?.48:1.8,.55,bed?.16:.28,bed?'planks':'sofa','sofa','sofa');
  }else block(a.x,a.z,a.w,a.d,0,a.h,'books','wood');
 }
 // Thin inset rails, cupboard handles and tabletop objects stay over
 // existing furniture. No new obstacles in the aisles or hiding exits.
 for(const a of hides.filter(a=>level(a.x)===f)){
  const z=a.z+a.d*.5;
  if(a.kind==='cupboard'||a.kind==='locker'){
   for(const side of [-1,1]){
    block(a.x+side*a.w*.474,z,.049,.055,.025,a.h-.05,'wood');
    block(a.x+side*.112,z+.045,.034,.044,.88,.265,'brass','brass','brass');
    for(const h of [.91,1.12])block(a.x+side*.112,z+.021,.034,.065,h,.03,'brass')
   }
   block(a.x,z+.006,a.w*.94,.026,.14,.055,'wood')
  }
  if(a.kind==='desk'){
   const y=1.05;
   for(let j=0;j<3;j++){
    const cover=j===1?'wood':'sofa',x=a.x-.49+.035*Math.sin(a.x+j);
    block(x,a.z+.07,.47,.32,y+j*.06,.048,'planks','wood',cover);
    block(x,a.z+.07,.485,.33,y+j*.06+.048,.012,cover)
   }
   if(venue==='hospital'||venue==='railway'){
    block(a.x+.41,a.z,.39,.24,y,.03,'metal');
    block(a.x+.41,a.z,.05,.06,y+.03,.2,'metal');
    block(a.x+.41,a.z,.56,.068,y+.14,.34,'metal');
    block(a.x+.41,a.z+.039,.51,.014,y+.169,.29,'transom')
   }else{
    block(a.x+.43,a.z,.29,.29,y,.04,'brass');
    block(a.x+.43,a.z,.037,.037,y+.04,.38,'brass');
    block(a.x+.43,a.z,.36,.36,y+.36,.19,'sconce:desk','sconce:desk','wood')
   }
  }
 }
 for(let a of stairs.filter(s=>s.f===f)){
  for(let i=0;i<10;i++){
   let y=.115*(i+1)*Math.sign(a.to-f);
   const z=a.sign*(16.16+i*.32);
   block(c,z,5.57,.32,y-.13,.13,'wood','wood','planks');
   block(c,z-a.sign*.137,5.55,.037,y,.01,'brass','brass','brass');
   for(const side of [-1,1]){
    if(i%3===0)block(c+side*2.58,z,.065,.065,y,.91,'metal');
    block(c+side*2.58,z,.099,.33,y+.9,.115,'wood')
   }
  }
 }
 return out;
}
