// Shared place names keep the floor plan, room plaques and overhead signs in sync.
const styles={
 haunted:{wall:8,floor:5,rug:9,color:'#45242c',accent:'#d9b778',light:'#cd843b',decks:['RECEPTION','RESIDENCES','ATTIC'],rooms:[]},
 hospital:{wall:0,floor:4,color:'#123e40',accent:'#e8f5df',light:'#68a4b0',decks:['EMERGENCY','INPATIENTS','RECOVERY'],rooms:['Triage','Records','Ward A','Pharmacy','Isolation','Nurses','Ward B','Lab']},
 school:{wall:1,floor:5,color:'#193833',accent:'#efca72',light:'#c69249',decks:['MAIN OFFICE','CLASSROOMS','SCIENCE WING'],rooms:['Library','Staff room','History','Biology','Art studio','Geography','Music','Physics']},
 railway:{wall:2,floor:6,color:'#122437',accent:'#f7b238',light:'#748690',decks:['ARRIVALS','PLATFORM  02','DEPARTURES'],rooms:['Ticket hall','Waiting','Parcels','Dispatch','Lounge','Cafe','Freight','Station office']},
 mall:{wall:3,floor:7,color:'#292135',accent:'#ffdbab',light:'#b77b99',decks:['B3   PARKING','B2   STORES','B1   GALLERIA'],rooms:['Footwear','Gallery','Menswear','Travel','Jewellery','Boutique','Home','Cinema']}
};
export const building=k=>styles[k]||styles.haunted;
export const roomName=(k,r)=>building(k).rooms[(r.num-1)%8]||r.theme;

// The additional details are within wall trim or overhead, above the door lintels.
// Use the same boxes in the WebGL and software paths.
export function fittings(block,c,f,venue){
 const hall=(x,z,w,d,y,h,key,edge='metal')=>block(c+x,z,w,d,y,h,key,edge,edge);
 const signs=venue==='haunted'?[-.1,8.1]:[-9.7,-.5,8.2];
 for(const z of signs){
  const width=venue==='haunted'?2.6:3.16;
  for(const side of [-1,1])hall(side*width*.37,z,.026,.035,3.18,.47,'metal');
  hall(0,z,width,.109,2.65,.57,'guide:'+f+(z< -5?'-stairs':z>5?'-entry':''));
  hall(0,z,width+.04,.14,2.635,.024,'brass','brass')
 }
 for(const side of [-1,1]){
  const x=side*2.56;
  if(venue==='hospital'||venue==='railway'){
   for(const u of [0,.23])hall(x-side*u,0,.123,31.9,3.24+u*.36,.123,'metal');
   for(let z=-14;z<16;z+=4){
    hall(x-side*.12,z,.54,.05,3.18,.067,'brass');
    hall(x-side*.24,z,.053,.053,3.2,.46,'metal')
   }
  }
  if(venue==='mall'){
   hall(x,0,.32,31.98,3.15,.51,'metal');
   hall(x-side*.17,0,.024,31.98,3.16,.054,'strip','strip');
   for(const z of [-12,-4,4,12]){
    for(const q of [-1,1])hall(side*2.67,z+q*1.22,.17,.13,0,3.16,'brass','brass');
    hall(side*2.65,z,.17,2.55,2.65,.34,'fascia:'+((z+12)/8*2+(side>0?1:0)))
   }
  }
  if(venue==='school'){
   for(const z of [-12,-4,4,12]){
    hall(side*2.675,z,.12,2.28,2.63,.59,'transom');
    for(const u of [-.55,0,.55])hall(side*2.611,z+u,.045,.043,2.63,.6,'wood','wood')
   }
  }
 }
 for(let z=-16;z<=16;z+=8){
  if(venue==='railway'||venue==='school'||venue==='haunted'){
   const steel=venue==='railway'?'metal':'wood';
   hall(0,z,5.52,.19,3.37,.28,steel,steel);
   for(const s of [-1,1]){
    hall(s*2.6,z,.19,.27,0,3.46,steel,steel);
    hall(s*2.48,z,.45,.28,3.12,.27,steel,steel);
    hall(s*2.33,z,.74,.29,3.31,.07,steel,steel);
    if(venue==='railway')for(let j=0;j<3;j++)hall(s*2.6,z,.22,.3,.45+j*.084,.044,'brass','brass')
   }
  }else hall(0,z,1.3,.67,3.61,.026,'vent','vent')
 }
}

export function finish(g,atlas,venue,type,arg,helpers){
 const a=building(venue),{fill,line,panel,text,oval}=helpers;
 const image=(i,alpha=1)=>{
  if(!atlas?.naturalWidth)return;
  const n=atlas.naturalWidth/4;
  g.globalAlpha=alpha;
  g.drawImage(atlas,(i%4)*n+3,Math.floor(i/4)*n+3,n-6,n-6,0,0,256,256);g.globalAlpha=1
 };
 const label=(s,x,y,sz,col,max=222)=>{
  g.font='bold '+sz+'px '+(venue==='haunted'?'Georgia,serif':'Arial,sans-serif');g.fillStyle=col;g.textAlign='center';g.fillText(s,x,y,max)
 };
 if(['wall','number','art','light'].includes(type)){
  if(venue==='haunted'&&type==='art')return;
  image(a.wall);
  if(type==='number'){
   const name=a.rooms[(Number(arg)-1)%8];
   panel(66,85,124,54,a.color,a.accent);
   label(arg,128,name?113:121,26,'#fff6db');
   if(name)label(name.toUpperCase(),128,129,10,a.accent,106)
  }
  if(type==='art'&&venue!=='haunted'){
   if(venue==='mall')image(11,.83);
   if(venue==='railway'){
    panel(33,49,190,81,'#12191b','#736b5a');
    label('DEPARTURES',128,68,12,'#eeb961');
    for(const [i,msg] of ['06 10   NORTH    03','07 45   LOCAL    01','09 15   EXPRESS  02'].entries())label(msg,128,85+i*15,11,'#ebc98d')
   }
   if(venue==='school'||venue==='hospital'){
    panel(32,52,192,86,venue==='school'?'#674637':'#384b4a','#927557');
    for(let i=0;i<5;i++){
     g.save();g.translate(58+i*34,93+i%3*5);g.rotate(Math.sin(i*4)*.1);
     fill(-15,-24,31,45,['#d7ceb4','#c6d7cc','#dcb588'][i%3]);
     for(let j=0;j<7;j++)fill(-11,-16+j*4,14+((7*j+i)%9),1,'#64605d');
     oval(0,-21,1.5,1.5,'#99432d');g.restore()
    }
   }
  }
  const shade=g.createLinearGradient(0,0,0,256);
  shade.addColorStop(0,'#0c101951');shade.addColorStop(.23,'#12151c00');shade.addColorStop(.59,'#0b142200');shade.addColorStop(1,'#06071478');fill(0,0,256,256,shade)
 }
 if(type==='ceiling'){
  image(10,venue==='haunted'?.27:.59);
  if(venue==='hospital'||venue==='mall')for(let j=0;j<256;j+=64){fill(0,j,256,1,'#25263189');fill(j,0,1,256,'#25263189')}
 }
 if(type==='planks'||type==='carpet'){
  image(type==='carpet'?a.rug??a.floor:a.floor);
  if(type==='carpet'&&venue!=='haunted')for(const x of [9,241]){
   if(venue==='railway'){
    fill(x-5,0,15,256,'#d49329');
    for(let y=0;y<256;y+=8)for(const k of [-2,3])oval(x+k,y,1.55,1.9,'#664d32')
   }else{fill(x,0,3,256,a.color);fill(x+4,0,1,256,a.accent)}
  }
  if(venue==='mall')fill(0,0,256,256,'#7e7e9970')
 }
 if(type==='guide'||type==='fascia'){
  fill(0,0,256,256,a.color);fill(0,0,256,8,a.accent);fill(0,247,256,9,a.accent);
  g.save();g.scale(1,5);
  const [storey,end]=String(arg).split('-');
  const message=type==='guide'?(end==='stairs'?'NORTH HALL':end==='entry'?'SOUTH HALL':a.decks[+storey]):a.rooms[+arg].toUpperCase();
  label(message,128,36,28,a.accent,232);g.restore()
 }
 if(type==='transom'){
  fill(0,0,256,256,'#536157');
  for(let i=0;i<256;i+=3)fill(i,0,1,256,'#e9dca757');
  for(let i=0;i<256;i+=42)fill(i,0,3,256,'#1d2828')
 }
 if(type==='brass'||type==='metal'||type==='vent'){
  image(11);fill(0,0,256,256,type==='brass'?'#a0662caa':'#121c28a1');
  if(type==='vent')for(let y=10;y<255;y+=14)fill(9,y,238,9,'#15171b')
 }
 if(type==='strip')fill(0,0,256,256,'#ffe4a8');
 if(type==='lantern'&&venue==='hospital')fill(0,0,256,256,'#d9fafa');
 if(type==='door'&&venue!=='haunted'){
  if(venue==='mall')image(11);
  else if(venue==='railway')image(11,.65);
  if(venue==='hospital'||venue==='school'){
   if(venue==='hospital'){fill(0,0,256,256,'#569090bb');image(10,.15)}
   for(const x of [35,142]){
    panel(x,28,79,87,'#27373a','#b6a886');
    for(let j=0;j<69;j+=4)line(x+5+j,34,x+5+j,109,'#b9ccca38',2)
   }
   fill(0,208,256,48,'#66625bd8');fill(209,123,12,36,'#c8bca3')
  }
  panel(92,126,72,36,a.color,a.accent);label(arg,128,151,20,'#fff6de')
 }
}
