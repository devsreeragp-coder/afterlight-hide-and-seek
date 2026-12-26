/* A proportioned adult hiker, drawn in one skinned mesh per player.
   Facial topology adapted from MediaPipe. Attribution in /avatars/CREDITS.txt. */
import {stride} from './realism.mjs';
import {projection,portrait,fabricUV} from './portrait.mjs';
import {points as FP,indices as FI,faceUV as FU} from './avatar-face.mjs';
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
export const SKIN_COLORS=['#edc6aa','#d6a282','#b88361','#965f43','#694333'];
export const HAIR_COLORS=['#322722','#694533','#322a27','#8d8276'];
export const JACKET_COLORS=['#bd6f46','#466c56','#546f87','#a78747','#793f4f','#627270','#dcbb70'];
const fixed={waxed:'#b06836',cord:'#d3b485',patch:'#233a36',stitch:'#f7d493',jute:'#786448',rib:'#293835',leather:'#664632',pants:'#444c47',knee:'#525851',boots:'#70604b',sole:'#353a35',lace:'#bda98a',pack:'#5a6049',canvas:'#8e8564',webbing:'#373831',flask:'#618697',brass:'#ca9959',cork:'#a2703b',strap:'#3a4138',edge:'#404434',metal:'#908a77',zip:'#a39985',ivory:'#e4dfc8',iris:'#6b6652',ink:'#3b302d',lip:'#aa725f',ear:'#be8e76'};
const app=a=>({skin:clamp(Math.trunc(Number(a?.skin)||0),0,4),hair:clamp(Math.trunc(Number(a?.hair)||0),0,3),jacket:clamp(Math.trunc(Number(a?.jacket)||0),0,6),model:clamp(a?.model||0,0,2),boots:clamp(a?.boots||0,0,3),wet:!!a?.wet});
const rest=[['pelvis',-1,0,.94,0],['spine',0,0,1.09,0],['chest',1,0,1.30,0],['neck',2,0,1.493,-.004],['head',3,0,1.548,-.007]];
for(let s of [-1,1]){let n=rest.length;rest.push(['upperArm',2,s*.202,1.436,0],['forearm',n,s*.260,1.163,.003],['hand',n+1,s*.273,.946,-.023],['thigh',0,s*.102,.93,.002],['shin',n+3,s*.11,.519,-.005],['foot',n+4,s*.115,.11,.006])}
const cache=new WeakMap(),materialCache=new WeakMap();
function build(T,style){
let section="",coords=[],pos=[],uv=[],idx=[],si=[],sw=[],tags=[],mult=[],tone=[];
const wr=(id)=>typeof id==='number'?[[id,1]]:id;
function vertex(x,y,z,tag,bones,m=1,u=0,v=0,tint=0){let i=pos.length/3;coords.push(...(tag==='face'?projection(x,y,z):section?fabricUV(section,x,y,z,u*TAU):[0,0,0,0]));
pos.push(x,y,z);uv.push(u,v);tags.push(tag);mult.push(m);tone.push(tint);let w=wr(bones);for(let j=0;j<4;j++){si.push(w[j]?.[0]??0);sw.push(w[j]?.[1]??0)}return i}
const tri=(a,b,c)=>idx.push(a,b,c);
function weight(y,a,b,center,wide){let t=clamp((y-center+wide)/(2*wide));return [[a,1-t],[b,t]]}
function bodyW(y){return y<1.19?weight(y,0,1,1.03,.095):weight(y,1,2,1.245,.10)}
function ring(rows,tag,bone,n=20,channel=null){let line=[];for(let j=0;j<rows.length;j++){let [y,cx,cz,rx,rz,shape=1]=rows[j],cur=[];for(let k=0;k<=n;k++){let a=k/n*TAU,ss=Math.sin(a),cc=Math.cos(a);let x=cx+rx*Math.sign(ss)*Math.abs(ss)**shape,z=cz-rz*Math.sign(cc)*Math.abs(cc)**shape;let meta=channel?.(a,y,k,j)||{};
if(tag==='coat'||tag==='pants'){
 // Bias folds around joints and the waistband, using the rest pose.
 const crease=(tag==='coat'?.005:.0038)*Math.sin(y*91+2.2*Math.cos(a*3.0)+.46*Math.sin(a*5));
 x+=ss*crease;z-=cc*crease;meta.m=(meta.m??1)*(1+crease*22)
}let shade=(meta.m??1)*(1+.012*Math.sin(j*7.31+k*2.04));cur.push(vertex(x,y,z,meta.tag||tag,typeof bone==='function'?bone(y):bone,shade,k/n,y,meta.tint||0))}
if(j)for(let k=0;k<n;k++){tri(line[k],cur[k],line[k+1]);tri(line[k+1],cur[k],cur[k+1])}line=cur}}
function ell(x,y,z,rx,ry,rz,tag,bone,m=1,n=14,k=9){let rows=[];for(let j=0;j<=k;j++){let t=j/k*Math.PI-Math.PI/2,co=Math.max(.009,Math.cos(t));rows.push([y+ry*Math.sin(t),x,z,rx*co,rz*co])}ring(rows,tag,bone,n,()=>({m}))}
const vec=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{let d=Math.hypot(...v)||1;return v.map(x=>x/d)};
function tube(points,rad,tag,b,n=5,m=1){let prev;for(let j=0;j<points.length;j++){let p=points[j],axis=unit(vec(points[Math.min(j+1,points.length-1)],points[Math.max(j-1,0)])),A=unit(cross(axis,Math.abs(axis[2])>.93?[0,1,0]:[0,0,1])),B=cross(axis,A),rr=typeof rad==='number'?rad:rad[j],cur=[];for(let k=0;k<=n;k++){let t=k/n*TAU,off=A.map((v,i)=>rr*(v*Math.cos(t)+B[i]*Math.sin(t)));cur.push(vertex(p[0]+off[0],p[1]+off[1],p[2]+off[2],tag,typeof b==='function'?b(p[1]):b,m,k/n,j/Math.max(1,points.length-1)))}if(j)for(let k=0;k<n;k++){tri(prev[k],prev[k+1],cur[k]);tri(prev[k+1],cur[k+1],cur[k])}prev=cur}}
const torso=[[.888,0,.004,.139,.091],[.905,0,.004,.158,.102],[.919,0,.004,.16,.103],[.937,0,.004,.157,.102],[.972,0,.005,.164,.105],[1.015,0,.005,.162,.107],[1.064,0,.004,.155,.105],[1.107,0,.003,.154,.101],[1.162,0,.002,.162,.108],[1.221,0,0,.175,.116],[1.294,0,-.003,.186,.123],[1.351,0,-.006,.199,.123],[1.389,0,-.004,.205,.116],[1.425,0,0,.202,.103],[1.451,0,.002,.183,.088],[1.464,0,0,.125,.068],[1.482,0,-.003,.074,.059]];
section="jacket";ring(torso,'coat',bodyW,32,(a,y)=>({m:y<.926?.66:Math.abs(Math.sin(a))>.86?.72:y>1.375?.79:1}));
section="";
// Add a continuous shoulder yoke over the sleeve seams. The sleeve heads
// share weight with the chest, so running does not open a gap in the coat.
for(const side of [-1,1]){
 const arm=side<0?5:11;
 const shoulder=y=>weight(y,arm,2,1.434,.068);
 section='sleeve';ell(.157*side,1.414,.002,.102,.067,.092,'coat',shoulder,.89,18,10);section='';
 ring([[1.325,.238*side,0,.064,.071],[1.329,.237*side,0,.066,.072],[1.339,.234*side,0,.065,.071],[1.345,.232*side,0,.064,.071]],'rib',arm,22);
 ring([[1.084,.267*side,-.006,.051,.053],[1.109,.266*side,.003,.057,.054],[1.165,.26*side,.009,.055,.059],[1.196,.256*side,.006,.05,.052]],'leather',y=>weight(y,arm+1,arm,1.16,.055),19,(a,y)=>({tag:Math.cos(a)<-.21?'leather':'coat',m:.78}));
 ring([[.946,.272*side,-.026,.038,.038],[.952,.272*side,-.026,.045,.042],[.981,.272*side,-.024,.048,.046],[.99,.272*side,-.022,.045,.042]],'rib',arm+1,22);
 for(let j=0;j<2;j++)tube([[side*.194,1.359+j*.009,.064],[side*.229,1.367+j*.009,.074],[side*.261,1.373+j*.009,.061]],.0023,'lace',arm,4,.76);
}
ell(0,.886,0,.17,.109,.10,'pants',0,.84,24,10);
section="jacket";ring([[.833,0,.002,.192,.131,.63],[.85,0,.002,.197,.133,.68],[.893,0,.002,.189,.128,.68],[.937,0,.004,.178,.118,.8],[.982,0,.004,.166,.106]],'coat',bodyW,30,(a,y)=>({m:y<.882?.42:.82}));
section="";
// Wind flap, chest zipper, hand-warmer pockets and backpack straps.
tube(torso.slice(1).map(([y,x,z,rx,rz])=>[.004,y,z-rz-.002]),.0028,'edge',bodyW);tube([[.006,1.29,-.133],[.013,1.27,-.137],[.014,1.255,-.137]],.0038,'metal',2);
for(let s of [-1,1]){tube([[s*.113,1.195,-.088],[s*.121,1.155,-.081],[s*.124,1.11,-.075],[s*.122,1.075,-.07]],.0035,'edge',bodyW);tube([[s*.134,1.36,-.105],[s*.162,1.346,-.085],[s*.185,1.328,-.058]],.0021,'coat',2,5,.61);
let strap=[[s*.13,1.121,.083],[s*.168,1.173,.040],[s*.173,1.245,-.049],[s*.149,1.315,-.109],[s*.117,1.401,-.105],[s*.129,1.463,-.041],[s*.139,1.446,.057],[s*.135,1.383,.11]];tube(strap,[.012,.012,.014,.015,.018,.019,.018,.017],'strap',bodyW,7);tube([[s*.145,1.318,-.123],[s*.145,1.332,-.124]],.008,'metal',2,5)}
ring([[1.455,0,.0,.07,.059],[1.464,0,.001,.08,.066],[1.492,0,.008,.078,.057],[1.506,0,.011,.069,.05]],'coat',2,25,()=>({m:.8}));
ring([[1.47,0,.122,.076,.044],[1.451,0,.133,.103,.049]].sort((a,b)=>a[0]-b[0]),'pack',2,22);
ring([[.985,0,.12,.076,.038],[1.025,0,.135,.125,.063],[1.07,0,.142,.139,.071],[1.16,0,.151,.139,.074],[1.28,0,.15,.137,.074],[1.37,0,.13,.134,.068],[1.425,0,.12,.116,.05],[1.443,0,.114,.08,.04],[1.446,0,.11,.036,.024]],'pack',bodyW,24,(a,y)=>({m:y>1.363?.83:Math.abs(Math.sin(a))>.86?.69:1}));
for(let s of [-1,1]){tube([[s*.111,1.061,.173],[s*.124,1.128,.185],[s*.125,1.25,.181],[s*.114,1.345,.182],[s*.079,1.397,.164]],.0045,'edge',bodyW);tube([[s*.118,1.177,.185],[s*.119,1.198,.185]],.0046,'metal',bodyW);ell(s*.13,1.16,.118,.038,.073,.044,'pack',bodyW,.72,12,7)}
tube([[-.078,1.287,.215],[0,1.276,.231],[.078,1.287,.215]],.003,'zip',2);tube([[-.026,1.32,.223],[0,1.35,.225],[.027,1.32,.223]],.0028,'ivory',2);
// Gathered hood and its folded edge resting on the shoulder straps.
section="hood";ring([[1.392,0,.097,.078,.058],[1.428,0,.082,.12,.094],[1.476,0,.055,.143,.108],[1.511,0,.04,.128,.095],[1.528,0,.033,.104,.084],[1.516,0,.028,.07,.066]],'coat',2,24,(a,y)=>({m:y<1.43?.58:y<1.48?.81:.94}));
for(const side of [-1,1]){
 tube([[side*.109,1.492,-.019],[side*.126,1.471,.077],[side*.085,1.444,.149],[0,1.433,.174]],.0048,'coat',2,5,.56)
}
section="";
// One gusseted outer pocket carries the zip pulls and ladder-lock buckles.
section="pack";
ring([[.99,0,.137,.093,.06,.51],[1.018,0,.155,.14,.093,.48],[1.068,0,.164,.147,.096,.55],[1.16,0,.168,.145,.093,.48],[1.183,0,.161,.144,.093,.46],[1.194,0,.156,.144,.091,.49],[1.22,0,.162,.145,.091,.46],[1.328,0,.152,.143,.088,.49],[1.385,0,.145,.12,.074,.54],[1.427,0,.13,.078,.056,.57]],'pack',bodyW,28);
section="";
for(const s of [-1,1]){
 for(const y of [1.09,1.28])tube([[s*.153,y,.102],[s*.157,y,.161],[s*.142,y,.225],[s*.127,y,.244]],.008,'webbing',bodyW,6);
 tube([[s*.08,1.364,.198],[s*.065,1.447,.158],[0,1.47,.15],[-s*.065,1.447,.158]],.008,'webbing',2,6)
}
ring([[1.113,.149,.152,.03,.03],[1.121,.149,.152,.036,.035],[1.25,.149,.152,.036,.035],[1.276,.149,.152,.022,.022],[1.288,.149,.152,.02,.02]],'flask',bodyW,12);
ring([[1.281,.149,.152,.024,.024],[1.302,.149,.152,.024,.024],[1.303,.149,.152,.001,.001]],'webbing',bodyW,12);
for(let y of [1.141,1.185])ring([[y,.15,.152,.038,.037],[y+.017,.15,.152,.038,.037]],'webbing',bodyW,12);
tube([[-.133,1.064,.143],[-.151,1.082,.154],[-.151,1.254,.154],[-.15,1.266,.149]],[.025,.035,.034,.028],'cork',bodyW,12);
for(let y of [1.11,1.207])tube([[-.151,y,.154],[-.151,y+.022,.154]],.036,'strap',bodyW,10);
section="jacket";ring([[1.41,0,-.003,.192,.094],[1.443,0,-.002,.171,.085],[1.478,0,-.003,.096,.069],[1.496,0,-.003,.07,.06]],'coat',2,26,()=>({m:.78}));
section="";ring([[1.493,0,0,.068,.064],[1.507,0,0,.074,.07],[1.516,0,-.004,.064,.058],[1.534,0,-.005,.062,.054],[1.544,0,-.006,.057,.053]],'rib',3,20,(a,y)=>({m:y<1.514?.71:1.14}));
// A roll of waxed canvas lashed across the pack. End seams, belts,
 // buckles and the trail patch deform with the torso's weighted joints.
const rollY=1.331,rollZ=.263;
tube([[-.19,rollY,rollZ],[-.181,rollY,rollZ],[-.118,rollY,rollZ],[-.092,rollY,rollZ],[0,rollY,rollZ],[.092,rollY,rollZ],[.118,rollY,rollZ],[.181,rollY,rollZ],[.19,rollY,rollZ]],
 [.052,.068,.062,.067,.07,.067,.062,.068,.052],'waxed',2,20);
for(const side of [-1,1]){
 const spiral=[];
 for(let j=0;j<=40;j++){
  const r=.004+.00123*j;
  spiral.push([side*.19,rollY+r*Math.cos(j*.47),rollZ+r*Math.sin(j*.47)])
 }
 tube(spiral,.0045,'leather',2,5);
 tube([[side*.192,rollY,rollZ],[side*.19,rollY,rollZ]],[.001,.055],'waxed',2,18);
 const x=side*.114;
 tube([[x-.012,rollY,rollZ],[x+.012,rollY,rollZ]],.0665,'strap',2,20);
 tube([[x,1.405,.148],[x,1.411,.202],[x,1.394,.258]],.012,'webbing',2,7);
 const loop=[[x-.016,1.319,.331],[x+.016,1.319,.331],[x+.016,1.35,.331],[x-.016,1.35,.331],[x-.016,1.319,.331]];
 tube(loop,.0035,'brass',2,5);
 tube([[side*.123,1.215,.212],[side*.118,1.176,.221],[side*.106,1.135,.23]],.008,'webbing',bodyW,6)
}
ell(0,1.123,.257,.048,.047,.005,'patch',bodyW,1,16,5);
const rim=[];
for(let i=0;i<=20;i++)rim.push([Math.sin(i*TAU/20)*.041,1.123+Math.cos(i*TAU/20)*.041,.261]);
tube(rim,.0028,'stitch',bodyW,4);
tube([[-.029,1.111,.263],[-.009,1.14,.263],[.012,1.11,.263]],.003,'stitch',bodyW,5);
tube([[.005,1.12,.263],[.015,1.133,.263],[.03,1.111,.263]],.0026,'stitch',bodyW,5);
// Raised wind collar and the folded zipper tape, fitted around the neck.
section='hood';
ring([[1.399,0,.003,.144,.114],[1.423,0,.003,.132,.118],[1.456,0,.003,.109,.097],[1.492,0,.006,.091,.083],[1.51,0,.006,.086,.079],[1.511,0,.006,.074,.067]],'coat',2,32,(a,y)=>({m:y>1.5?.72:.96}));
section='';
tube([[0,1.395,-.119],[0,1.423,-.117],[0,1.46,-.095],[0,1.5,-.076]],.005,'webbing',2,8);
tube([[0,1.46,-.1],[.004,1.436,-.122]],.004,'metal',2,6);
for(const s of [-1,1]){
 tube([[s*.143,1.24,-.095],[s*.16,1.3,-.092],[s*.139,1.408,-.096],[s*.119,1.469,-.053],[s*.127,1.469,.018],[s*.132,1.427,.102]],.019,'pack',2,8);
 tube([[s*.149,1.33,-.11],[s*.152,1.352,-.112]],.018,'webbing',2,7)
}
// Neck and full canonical facial surface.
ring([[1.46,0,-.003,.052,.046],[1.49,0,-.005,.048,.045],[1.525,0,-.009,.047,.044],[1.555,0,-.007,.052,.055],[1.582,0,.001,.057,.062],[1.607,0,.003,.058,.062],[1.645,0,.006,.054,.054]],'skin',3,21);
const face=(i,front=0)=>[FP[3*i]*.01025,1.634+FP[3*i+1]*.0105,-.031-FP[3*i+2]*.0104-front];let headMap=[];
for(let i=0;i<FP.length/3;i++){let [x,y,z]=face(i);headMap.push(vertex(x,y,z,'face',4,1,FU[2*i],FU[2*i+1],0))}
for(let k=0;k<FI.length;k+=3)tri(headMap[FI[k]],headMap[FI[k+2]],headMap[FI[k+1]]);
// Complete the cranium using the contour of the face instead of overlapping a sphere.
let outline=[356,389,251,284,332,297,338,10,109,67,103,54,21,162,127,234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454],last=outline.map(i=>vertex(...face(i),"skin",4,.85));
for(let j=1;j<=7;j++){let t=j/7,co=Math.cos(t*Math.PI/2),sn=Math.sin(t*Math.PI/2);let cur=outline.map(i=>{let [x,y,z]=face(i);return vertex(x*co,1.642+(y-1.642)*co+.027*Math.sin(t*Math.PI),z*co+.084*sn,'skin',4,.97)});for(let i=0;i<last.length;i++){let k=(i+1)%last.length;tri(last[i],cur[i],last[k]);tri(last[k],cur[i],cur[k])}last=cur}
for(let s of [-1,1]){ell(s*.077,1.626,.001,.013,.027,.016,'skin',4,.98,14,9);ell(s*.084,1.627,-.008,.007,.016,.007,'skin',4,.74,11,7)}
const eyeL=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],eyeR=[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249];
// Cover the landmark openings with gently convex corneas and closed lips.
// UVs for the rims and their interiors use the same surface projection.
function patch(ids,depth){
 const pts=ids.map(i=>face(i)),center=pts[0].map((_,j)=>pts.reduce((n,p)=>n+p[j],0)/pts.length);
 center[2]-=depth;
 const mid=vertex(...center,'face',4);
 for(let i=0;i<ids.length;i++){
  const j=(i+1)%ids.length;
  const A=vec(pts[i],center),B=vec(pts[j],center);
  if(cross(A,B)[2]>0)tri(mid,headMap[ids[j]],headMap[ids[i]]);
  else tri(mid,headMap[ids[i]],headMap[ids[j]])
 }
}
patch(eyeL,.003);patch(eyeR,.003);
patch([78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95],.001);
// Skin under the jaw and a small antihelix fold on each ear.
for(const s of [-1,1]){
 tube([[s*.084,1.607,-.006],[s*.088,1.627,-.011],[s*.086,1.644,-.008],[s*.079,1.649,.001]],[.002,.003,.0035,.002],'skin',4,6,.93)
}
// Skull-fitted hair. Separate the crown from the tapered sides and sweep
// the raised locks along the surface, with each style following its own part.
const curly=style===2,swept=style===1,ash=style===3;
const hairPt=(a,t,rise=0)=>{
 const c=Math.cos(a),s=Math.sin(a),front=Math.max(0,c),back=Math.max(0,-c);
 const sideburn=Math.exp(-(((Math.abs(s)-.937)/.047)**2))*front;
 const lo=1.647+.071*front**.64-.063*back**.85-.103*sideburn
  +.002*Math.sin(19*a)+.0025*Math.sin(11*a)+.003*Math.sin(7*a);
 const maxY=1.777+(curly?.017:swept?.011:ash?.003:0);
 const pitch=Math.asin(clamp((lo-1.666)/.112,-.99,.95));
 const f=pitch+(Math.PI/2-pitch)*t;
 const part=(swept?.45:ash?-.26:.21)*Math.sin(t*2.5);
 const ang=a+part*(.22+.78*front);
 const grain=Math.sin(18*a+5*t)+.54*Math.sin(a*33-t*7);
 const lift=(curly?.0046:swept?.0027:.0019)*grain;
 const taper=1-(.085*back+.048)*(1-t)**4;
 const radius=(.086+(curly?.007:.001)+lift+rise)*Math.cos(f)*taper;
 const y=mix(lo,maxY,(Math.sin(f)-Math.sin(pitch))/(1-Math.sin(pitch)))+(rise+lift)*Math.sin(f)*Math.sin(Math.PI*t);
 return [radius*Math.sin(ang)+(swept?.01:ash?-.006:0)*t,y,.001-radius*1.16*Math.cos(ang)+.003*t]
};
section='hair';
let prev;
for(let j=0;j<=13;j++){
 const t=j/13,cur=[];
 for(let k=0;k<=64;k++){
  const a=k/64*TAU,[x,y,z]=hairPt(a,t);
  cur.push(vertex(x,y,z,'hair',4,(.76+.19*Math.sin(a*19+t*6))*(.68+.32*satHair(t)),k/64,t))
 }
 if(j)for(let k=0;k<64;k++){tri(prev[k],cur[k],prev[k+1]);tri(prev[k+1],cur[k],cur[k+1])}
 prev=cur
}
function satHair(t){return Math.min(1,t*5)}
// Curved tufts have an arched cross-section and fine tapered tips.
for(let i=0;i<(curly?138:110);i++){
 const root=i*2.39996,start=i<52?-.028:(i%9)*.067,span=curly?.236:.31+.21*Math.sin(i*2.73)**2;
 const width=(curly?.14:.083)+.036*Math.cos(i*3.4);
 const sway=curly?.13:swept?.38:ash?-.29:.23;
 const high=(curly?.008:.005)*(.73+.27*Math.sin(i*5.1));
 let last;
 for(let j=0;j<=5;j++){
  const t=j/5,h=Math.min(.989,start+span*t);
  const a=root+sway*t+.063*Math.sin(t*4+i*7)*(curly?2:1),row=[];
  for(const k of [-1,0,1]){
   const b=a+k*width*(.035+Math.sin(Math.PI*t)**.65);
   const [x,y,z]=hairPt(b,h,high*(.1+Math.sin(Math.PI*t))*(k?.28:1));
   row.push(vertex(x,y,z,'hair',4,(k?.82:1.13)+.1*Math.cos(i*13+t),0,h))
  }
  if(last)for(let k=0;k<2;k++){tri(last[k],row[k],last[k+1]);tri(last[k+1],row[k],row[k+1])}
  last=row
 }
}
section="";

for(let side of [-1,1]){let n=side<0?5:11,S=side,arm=y=>y>1.35?weight(y,n,2,1.446,.040):y<.978?weight(y,n+2,n+1,.950,.023):weight(y,n+1,n,1.163,.056),leg=y=>y>.84?weight(y,n+3,0,.928,.067):y<.147?weight(y,n+5,n+4,.118,.031):weight(y,n+4,n+3,.520,.065);const armPts=[[.944,.271,-.024,.04,.035],[.955,.271,-.023,.046,.039],[.971,.271,-.022,.047,.040],[.988,.271,-.02,.04,.039],[1.036,.27,-.012,.051,.049],[1.084,.268,-.006,.053,.052],[1.125,.265,0,.046,.048],[1.149,.262,.008,.047,.049],[1.165,.260,.01,.052,.053],[1.188,.258,.004,.050,.051],[1.223,.253,.001,.05,.054],[1.276,.244,.002,.059,.063],[1.334,.235,.001,.062,.068],[1.390,.22,0,.068,.071],[1.428,.202,-.001,.074,.074],[1.454,.192,-.001,.061,.063],[1.472,.184,0,.038,.045]].map(([y,x,z,rx,rz])=>[y,S*x,z,rx,rz]);section='sleeve';ring(armPts,'coat',arm,19,(a,y)=>({m:y<.972?.63:y>1.385?.79:Math.cos(a)<-.3?.85:.99}));section="";tube(armPts.filter(v=>v[0]>=1.06&&v[0]<=1.38).map(([y,x,z,rx,rz])=>[x+S*rx*.67,y,z+rz*.7]),.0018,'coat',arm,4,.70);
let legPts=[[.119,.114,.003,.046,.044],[.154,.114,.004,.059,.058],[.173,.114,.003,.056,.056],[.191,.114,.005,.062,.062],[.218,.114,.003,.058,.062],[.265,.113,.002,.061,.069],[.333,.111,.008,.071,.075],[.396,.11,.013,.073,.078],[.445,.11,.004,.063,.067],[.478,.11,-.002,.062,.064],[.516,.11,-.009,.067,.073],[.548,.109,-.006,.067,.070],[.584,.108,-.001,.066,.069],[.649,.107,0,.078,.080],[.73,.106,0,.087,.092],[.821,.088,.003,.085,.09],[.883,.075,.004,.072,.074],[.928,.063,.004,.064,.065],[.958,.059,.006,.048,.056]].map(([y,x,z,rx,rz])=>[y,S*x,z,rx,rz]);section='trousers';ring(legPts,'pants',leg,21,(a,y)=>({tag:y>.461&&y<.575&&Math.cos(a)>.23?'knee':'pants',m:y<.185?.79:Math.abs(Math.sin(a))>.92?.84:1}));section="";tube(legPts.filter(v=>v[0]>.19&&v[0]<.92).map(([y,x,z,rx])=>[x+S*rx*1.004,y,z]),.0021,'knee',leg,4,.87);tube([[S*.175,.79,-.049],[S*.185,.75,-.041],[S*.184,.714,-.037]],.0032,'edge',n+3);
const B=n+5;ring([[.004,S*.115,-.033,.055,.121,.63],[.014,S*.115,-.039,.059,.129,.64],[.032,S*.115,-.039,.06,.129,.67],[.040,S*.115,-.038,.057,.125,.69]],'sole',B,20);section='boots';ring([[.032,S*.115,-.039,.057,.125,.68],[.050,S*.115,-.04,.057,.125,.72],[.068,S*.115,-.034,.057,.116,.77],[.083,S*.115,-.018,.055,.094,.83],[.107,S*.115,-.002,.050,.074,.88],[.143,S*.115,.001,.049,.062,.9],[.17,S*.115,.004,.051,.058,.91],[.181,S*.115,.006,.048,.053,.91]],'boots',B,21,(a,y)=>({m:y>.166?.72:y<.055?.73:1}));
section="";for(let j=0;j<4;j++){let Y=.080+j*.0185,Z=-.105+j*.0145;for(let q of [-1,1]){tube([[S*.115+q*.028,Y,Z],[S*.115-q*.026,Y+.015,Z+.01]],.0024,'lace',B,5);ell(S*.115+q*.029,Y,Z,.004,.0037,.003,'metal',B,.89,7,4)}}
// Palms angle toward each thigh. Fingers close progressively towards
// the little finger, with a bent thumb opposing the first knuckle.
// Cuff seam and the watch on the left wrist.
tube([[S*.271,.959,-.022],[S*.271,.966,-.022]],.047,'rib',n+1,16);
if(S<0){
 tube([[S*.271,.934,-.024],[S*.271,.957,-.024]],.035,'leather',n+1,14);
 ell(-.305,.946,-.024,.009,.021,.021,'metal',n+1,1,12,6);
 ell(-.312,.946,-.024,.004,.017,.017,'patch',n+1,1,12,6);
 tube([[-.317,.958,-.026],[-.317,.946,-.024],[-.317,.941,-.032]],.0017,'ivory',n+1)
}
const hand=n+2;
ring([[.851,S*.272,-.026,.014,.027],[.867,S*.272,-.027,.021,.039],[.888,S*.273,-.025,.023,.042],[.917,S*.274,-.026,.021,.033],[.948,S*.274,-.025,.022,.026],[.958,S*.273,-.024,.024,.024]],'skin',hand,16);
for(let j=0;j<4;j++){
 const z=-.056+j*.019,len=[.074,.082,.075,.059][j],y=.869-j*.003;
 const curl=.017+j*.004;
 tube([[S*.274,y,z],[S*.276,y-.019,z],[S*.272,y-len*.55,z-.003],[S*(.278-curl),y-len*.88,z-.008],[S*(.272-curl),y-len,z-.012],[S*(.269-curl),y-len-.002,z-.013]],
 [.0101,.0096,.0092,.008,.006,.001],'skin',hand,8,.92+.02*j)
}
tube([[S*.269,.915,-.044],[S*.258,.9,-.056],[S*.249,.883,-.069],[S*.246,.861,-.075],[S*.246,.858,-.075]],[.016,.014,.011,.008,.001],'skin',hand,9);
}
// Fine cloth detail is locked to the rest pose and follows the skeleton.
let base=new T.BufferGeometry();
const woven=new Set(['coat','pants','pack','canvas','webbing','rib','knee']);
const facial=new Float32Array(coords);
base.setAttribute('portraitUV',new T.BufferAttribute(facial,4));
base.setAttribute('fabric',new T.Float32BufferAttribute(tags.map(t=>woven.has(t)?1:0),1));base.setAttribute('position',new T.Float32BufferAttribute(pos,3));base.setAttribute('uv',new T.Float32BufferAttribute(uv,2));base.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));base.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));base.setIndex(idx);base.computeVertexNormals();return{base,tags,mult,tone}}
function template(T,h){let m=cache.get(T);if(!m){m=new Map();cache.set(T,m)}if(!m.has(h))m.set(h,build(T,h));return m.get(h)}
function mat(T){let m=materialCache.get(T);if(m)return m;m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.84,metalness:0,side:T.DoubleSide});m.onBeforeCompile=shader=>{
 shader.uniforms.hikerSkin={value:portrait(T).texture};
 shader.vertexShader='attribute vec4 portraitUV;varying vec4 portraitCoord;attribute float fabric;varying float cloth;varying vec3 restPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  portraitCoord=portraitUV;cloth=fabric;restPos=position;`);
 shader.fragmentShader='uniform sampler2D hikerSkin;varying vec4 portraitCoord;varying float cloth;varying vec3 restPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(portraitCoord.z>0. && textureSize(hikerSkin,0).x>1){
   vec3 texel=texture2D(hikerSkin,portraitCoord.xy).rgb;
   float kind=portraitCoord.w;
   vec3 detail=kind<1.5?texel/vec3(.82,.604,.482):kind<2.5?vec3(texel.r/.68):kind<3.5?vec3(texel.r/.27):kind<4.5?texel/vec3(.35,.36,.29):vec3(texel.r/.195);
   diffuseColor.rgb*=mix(vec3(1.),pow(clamp(detail,vec3(.095),vec3(2.05)),vec3(1.96)),portraitCoord.z);
  }
  vec2 sewn=vec2(restPos.x+restPos.z*.55,restPos.y);
  float thread=sin(sewn.x*508.)*sin(sewn.y*611.);
  float ripples=sin(sewn.y*157.+2.1*sin(sewn.x*54.+sewn.y*29.));
  float seam=sin(sewn.y*72.+sewn.x*20.);
  float fine=1.-smoothstep(.001,.005,length(fwidth(sewn)));
  diffuseColor.rgb*=1.+cloth*(fine*thread*.13+ripples*.061+seam*.04);`);
 };
 materialCache.set(T,m);return m}
function colored(T,A){let b=template(T,A.hair),g=new T.BufferGeometry();for(let [k,a] of Object.entries(b.base.attributes))g.setAttribute(k,a);g.setIndex(b.base.index);
 const pos=b.base.attributes.position.clone(),uv=b.base.attributes.portraitUV.clone();
 const features=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i);
  if(A.model===1){
   const taper=clamp((y-.92)*4)*clamp((1.55-y)*14);
   pos.setX(i,x*(1-.105*taper-.045*clamp((y-1.54)*14)));
   if(y>1.54&&Math.abs(x)<.079)pos.setZ(i,pos.getZ(i)*.935)
  }
  if(uv.getW(i)!==1)continue;
  const u=uv.getX(i),v=uv.getY(i)*2;
  if(A.model){
   const center=A.model===1?.505:.51;
   const vertical=(A.model===1?.448:.43)+(v-.472)*(v<.472?1.19:1.24);
   uv.setXY(i,.5+.5*(center+(u-.498)*1.18),.25*(A.model-1+clamp(vertical,.01,.987)))
  }else uv.setX(i,u*.5);
  const dx=Math.abs(x),eye=y-1.6616;
  if(dx<.054&&dx>.014&&Math.abs(eye)<.011)features.push([i,y,-eye*clamp((.011-Math.abs(eye))/.006),0]);
  else if(y>1.578&&y<1.603&&dx<.037)features.push([i,y,0,.004*clamp(dx/.024)*clamp(1-Math.abs(y-1.589)/.014)])
 }
 g.setAttribute('position',pos);g.setAttribute('portraitUV',uv);g.userData.features=features;
 let paint={...fixed,boots:['#70604b','#292f33','#895036','#789180'][A.boots],skin:SKIN_COLORS[A.skin],face:SKIN_COLORS[A.skin],coat:JACKET_COLORS[A.jacket],hair:HAIR_COLORS[A.hair]};let colors=Object.fromEntries(Object.entries(paint).map(([k,v])=>[k,new T.Color(v)]));colors.lip=colors.skin.clone().lerp(new T.Color('#984f45'),.51);let c=new Float32Array(b.tags.length*3);
for(let i=0;i<b.tags.length;i++){let col=colors[b.tags[i]]||colors.skin,m=b.mult[i]*(A.wet&&b.base.attributes.fabric.getX(i)?(.51+.09*Math.cos(pos.getY(i)*22)):1),f=b.tone[i];c[3*i]=col.r*m*(1+.035*f);c[3*i+1]=col.g*m*(1-.17*f);c[3*i+2]=col.b*m*(1-.09*f)}g.setAttribute('color',new T.BufferAttribute(c,3));return g}
let sequence=0;
export function createAvatar(T,appearance={}){
let A=app(appearance),root=new T.Group(),bones=rest.map(([name])=>{let b=new T.Bone();b.name=name;return b});for(let i=0;i<rest.length;i++){let [,parent,x,y,z]=rest[i];if(parent>=0){let pr=rest[parent];bones[i].position.set(x-pr[2],y-pr[3],z-pr[4]);bones[parent].add(bones[i])}else bones[i].position.set(x,y,z)}
const mesh=new T.SkinnedMesh(colored(T,A),mat(T));mesh.name='Blackpine hiker';mesh.add(bones[0]);root.add(mesh);root.updateMatrixWorld(true);let skel=new T.Skeleton(bones);mesh.bind(skel);mesh.frustumCulled=false;root.name='Hiker';let phase=(sequence++*.406)%1,elapsed=0,v=0,low=0,jump=0,wave=0,halt=0,point=0,look=0,turn=0,impact=0,falling=false,exertion=0,dead=false;
function setAppearance(next={}){let b=app({...A,...next});if(b.skin===A.skin&&b.hair===A.hair&&b.jacket===A.jacket&&b.model===A.model&&b.boots===A.boots&&b.wet===A.wet)return;A=b;const prev=mesh.geometry;mesh.geometry=colored(T,A);prev.dispose()}
function update(state={}){if(dead)return;let dt=clamp(Number(state.dt)||1/60,.0001,.12),target=Math.max(0,Number(state.speed)||0),air=typeof state.air==='number'?state.air>.035:!!state.air;tune();function tune(){const k=1-Math.exp(-dt*12);v=mix(v,clamp(target,0,8),k);low=mix(low,state.crouch?1:0,1-Math.exp(-dt*15));jump=mix(jump,air?1:0,1-Math.exp(-dt*(air?13:18)));wave=mix(wave,state.emote===true||state.emote==='wave'?1:0,k);halt=mix(halt,state.emote==='wait'?1:0,k);point=mix(point,state.emote==='left'?1:0,k)}
// Let the head lead a change in bearing and the shoulders follow.
const goal=Number.isFinite(state.turn)?state.turn:0;
 const glance=Number.isFinite(state.glance)?clamp(Math.atan2(Math.sin(state.glance),Math.cos(state.glance)),-.78,.78):0;
turn=mix(turn,clamp(goal+glance*.76,-.8,.8),1-Math.exp(-dt*11));
look=mix(look,clamp(state.pitch||0,-.55,.55),1-Math.exp(-dt*8));
if(falling&&!air)impact=1;
 falling=air;impact*=Math.exp(-dt*9);
 exertion=mix(exertion,clamp((v-2.6)/3.8),1-Math.exp(-dt*(v>3?1.2:.44)));
 elapsed+=dt;
 const blink=clamp(1-Math.abs((elapsed%3.73)-2.52)/.113),expression=wave+halt*.2-runFace();
 function runFace(){return Math.min(.48,target*.065)}
 const attr=mesh.geometry.attributes.position;
 if(blink||Math.abs(expression)>.001||mesh.userData.expression){
  for(const [i,y,eye,lip] of mesh.geometry.userData.features)attr.setY(i,y+blink*eye+expression*lip);
  attr.needsUpdate=true
 }
 mesh.userData.expression=blink>0||Math.abs(expression)>.001;
 let walk=clamp(v/.85),run=clamp((v-2.35)/2.6),freq=stride(v,low>.5);phase=(phase+dt*freq*walk)%1;
let a=phase*TAU,br=Math.sin(elapsed*2.05+exertion*.42),drop=.014+impact*.113+walk*(.046+.023*run+(.026+.027*run)*Math.cos(2*a-.42))+.298*low+.026*jump;
// Transfer weight between resting feet and counterbalance the shoulders.
const restShift=(1-walk)*(1-jump)*(1-low)*Math.sin(elapsed*.93+.37);
bones[0].position.set(.018*restShift-Math.sin(a)*walk*(.032-.017*run),.94-drop+br*(.0038+.006*exertion)*(1-walk),low*.052+jump*.012);
bones[0].rotation.set(-low*.055,Math.cos(a)*walk*.115,Math.sin(a)*walk*.042);
bones[1].rotation.set(-.038-low*.31-run*.16-impact*.165+br*(.009+.024*exertion),-.092*Math.cos(a)*walk+.035*restShift,.031*restShift);
bones[2].rotation.set(-.018-low*.12-run*.062+br*.007,-.145*Math.cos(a)*walk+turn*.23+point*.14-.09*wave,-Math.sin(a)*walk*.033+turn*.135*run+point*.045-wave*.032);
bones[3].rotation.set(.016+low*.11+run*.03,-.028*Math.sin(a)*walk,0);
bones[4].rotation.set(.01+low*.27+run*.08+impact*.085+br*.012+look*.75, turn*.7+.105*Math.cos(a)*walk+.075*Math.sin(elapsed*.70)*(1-walk)+point*.41,.014*Math.sin(elapsed*.8)-.022*walk*Math.sin(a)-.04*wave);
for(let j=0;j<2;j++){let s=j?1:-1,n=j?11:5,t=(phase+(j?.5:0))%1,stance=.45-.194*run,u=clamp((t-stance)/(1-stance)),lift=Math.sin(Math.PI*u);
 // Plant the boot on the ground, roll through the toes, then recover heel first.
 let amp=Math.min(.369+.052*run,v*stance/(2*freq))*(1-.24*low),fore=t<stance?amp*(1-2*t/stance):amp*(2*u*u*(3-2*u)-1);
 fore-=.045*low+run*.095*lift*(1-u);
 let footLift=lift*(.105+.24*run)*walk*(1-.28*low)*(1.34-.68*u);let vertical=.82-drop-footLift;
fore=mix(fore,j?.07:.16,jump);vertical=mix(vertical,j?.68:.57,jump);let L1=.411,L2=.409,dis=clamp(Math.hypot(fore,vertical),.22,L1+L2-.0001),bend=Math.acos(clamp((dis*dis-L1*L1-L2*L2)/(2*L1*L2),-1,1)),hip=Math.atan2(fore,vertical)+Math.atan2(L2*Math.sin(bend),L1+L2*Math.cos(bend));
bones[n+3].rotation.set(hip,0,s*(.007+low*.068)-.022*restShift);bones[n+4].rotation.set(-bend,0,0);let toe=walk*(1-low)*(.17*Math.max(0,1-t/.12)-(.28+.45*run)*lift*(1-u));bones[n+5].rotation.set(-hip+bend+toe+.15*jump+.055*low,0,0);
let swing=-Math.cos(t*TAU-.13)*(.34+.34*run)*walk+.037*Math.sin(elapsed*2.05+s*.35)*(1-walk),shoulder=swing-.19+s*.052*restShift+impact*.28-run*.37-low*.21+jump*(j?.32:-.18),elbow=.348+.072*walk+1.03*run+.32*low+.39*jump+.09*walk*Math.sin(t*TAU);
bones[n].rotation.set(shoulder,s*.055,s*(-.034+.086*walk+.13*jump+.012*br));bones[n+1].rotation.set(elbow,s*.056,-s*.038);bones[n+2].rotation.set(.04+.035*Math.sin(a)*walk,0,s*.02);
// Blend from the current locomotion pose, keeping the other arm free.
function pose(i,w,x,y,z){
 const r=bones[n+i].rotation;
 r.set(mix(r.x,x,w),mix(r.y,y,w),mix(r.z,z,w))
}
if(state.vault){pose(0,jump,.99,0,s*.34);pose(1,jump,.08,0,0)}
 if(state.climb||state.crawl){
  const reach=s*Math.sin(elapsed*12);
  if(state.climb){
   pose(0,1,2.16+.56*reach,0,s*.21);pose(1,1,.62-.33*reach,0,0);
   pose(3,1,1.05-.62*reach,0,s*.15);pose(4,1,-1.23+.66*reach,0,0)
  }else{
   bones[0].position.y=.35;bones[1].rotation.x=-1.12;bones[4].rotation.x=.65;
   pose(0,1,.64+reach*.37,0,s*.24);pose(1,1,.75,0,0);
   pose(3,1,.36-.46*reach,0,s*.27);pose(4,1,-1.74+.36*reach,0,0)
  }
 }
 if(state.emote==='cheer'){
  pose(0,1,.18,.05,s*2.6);pose(1,1,.21,0,s*.24*Math.cos(elapsed*11))
 }
 if(j){
 const beat=elapsed*8.9;
 pose(0,wave,.31,.10,1.51+.09*Math.sin(beat-.65));
 pose(1,wave,.22,-.24,1.27+.35*Math.sin(beat));
 pose(2,wave,.09,.28,.24*Math.sin(beat+.53));
 pose(0,halt,.99,-.12,.35);pose(1,halt,1.32,-.1,.15);pose(2,halt,.58,.2,0)
}else{
 pose(0,point,.28,-.18,-1.54);pose(1,point,.13,.08,-.07);pose(2,point,.06,-.18,.04)
}}
}
function dispose(){if(dead)return;dead=true;root.removeFromParent();skel.dispose();mesh.geometry.dispose()}
update({dt:1/60});return {root,update,setAppearance,dispose}}
