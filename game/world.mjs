import {movingHides,bankHeight} from './field-layout.mjs';
import {indoor,level,houseDoors,locationName,isInside,stairHeight,walls,furniture,hides} from './ashwick.mjs';
export const LIMIT=84,CAP=20,HIDE=25e3,SEEK=180e3,RANGE=3.4;
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const cabins=[{x:4,z:-16,w:9.6,d:7,h:3.1},{x:-17,z:-9,w:6.4,d:5.2,h:2.6},{x:45,z:-37,w:13.5,d:9.6,h:3.5},{x:-47,z:39,w:10.8,d:8.4,h:3.2},{x:51,z:43,w:9.4,d:7.2,h:3.0},{x:-43,z:-44,w:11.2,d:8,h:3.15}],crates=[[-8,1,1.6,1.6,1.35],[-9.7,.8,1.5,1.5,1.18],[-8.2,-.65,1.55,1.55,2.48],[-18,-4.3,1.35,1.3,1.35],[9,-9,1.75,1.5,1.4],[10.6,-9.2,1.5,1.45,1.28],[24,7,1.6,1.5,1.35],[24.2,5.45,1.5,1.4,2.3],[-26,13,1.6,1.4,1.25]],piles=[[-15,12,5,1.9,1.6],[14,12,4.2,1.8,1.5],[2,-25,4.4,1.7,1.5]],rocks=[[-4,9,1.6,1.35],[-22,2,2,2.3],[-12,20,2.6,2.4],[11,3,1.8,1.74],[24,-2,2.4,2.15],[-7,-19,2.2,2.35],[4,24,2,1.9],[21,19,2.5,2.2],[-24,-22,2.2,1.9],[9,-28,1.75,2.0],[-2,-5,1.36,1.35]],barrels=[[-11.4,1.1],[-19.7,-4.8],[7.8,-11.6],[23.4,9.2],[-24.5,12.6]],trees=[],far=[],solids=[];
rocks.push([-51,24,2.5,1.95],[-34,42,1.9,1.7],[37,51,2.2,2.35],[64,37,2.7,1.9],[32,-38,2.2,2.1],[57,-47,2.6,2.25],[-55,-49,2.4,1.85],[-35,-57,1.9,2.1],[64,-7,2.6,2.1],[-65,2,2.4,2.1],[4,62,2.4,1.7],[22,-65,2.1,2]);piles.push([39,-29,4.7,1.8,1.55],[-41,48,4.4,1.8,1.5],[-49,-35,4.4,1.8,1.5],[61,49,5,1.8,1.55]);crates.push([39,-41,1.6,1.5,1.4],[37.4,-41.4,1.55,1.45,2.05],[-43,46,1.7,1.5,1.3],[-52,-39,1.7,1.5,1.4],[57,37,1.7,1.5,1.45]);
const box=(x,z,w,d,h,type,base=0)=>solids.push({x,z,w,d,h,type,base}),circ=(x,z,r,h,type)=>solids.push({x,z,r,h,type,base:0});
for(const {x,z,w,d,h} of cabins){let f=z+d/2;box(x,z-d/2,w,.22,h,'wall');for(let s of [-1,1]){box(x+s*w/2,z,.24,d,h,'wall');box(x+s*(w/4+.5),f,w/2-1,.24,h,'wall')}}
for(const v of crates)box(...v,'crate');for(const v of piles)box(...v,'pile');for(const [x,z,r,h] of rocks)circ(x,z,r*.9,h,'rock');for(const [x,z] of barrels)circ(x,z,.47,1.1,'barrel');
for(let s of [-1,1]){for(let t of [-1,1])box(18+s*2.82,-19+t*2.82,.34,.34,4.3,'post');box(18+s*2.65,-19,.2,5.5,2.5,'upper',4.3);box(18+s*1.9,-16.35,1.5,.2,2.5,'upper',4.3)}box(18,-21.65,5.5,.2,2.5,'upper',4.3);
export const shelters=[
 ['lookout-cupboard','cupboard','Ranger cupboard',6.6,-18.35,1.7,.98,2.1],['tool-locker','locker','Tool locker',-11.7,5.3,1.44,1.15,2.05],
 ['supply-box','box','Supply box',10.5,-3.3,2.18,1.55,1.58],['tool-desk','desk','Workshop desk',-18.5,-10.45,2.02,1.02,1.19],
 ['trail-car','car','Trailhead wagon',-8.8,22.7,2.15,4.65,1.77],['fern-tent','tent','Fern tent',25.2,19.9,3.28,2.8,1.83],
 ['depot-car','car','Depot wagon',40.2,-24.5,2.2,4.8,1.85],['depot-box','box','Freight box',48,-26,2.4,1.9,1.66],
 ['depot-cupboard','cupboard','Depot cupboard',48.7,-40.1,1.7,.98,2.09],['creek-tent','tent','Creekside tent',-39.5,31.5,3.45,2.9,1.93],
 ['west-desk','desk','Field desk',-49.6,37.0,2.36,1.12,1.22],['south-car','car','Camp wagon',48.5,52.2,2.18,4.63,1.79],
 ['south-box','box','Camp box',57.5,47.4,2.25,1.72,1.65],['ridge-locker','locker','Ridge locker',-41,-45.7,1.5,1.12,2.1],
 ['ridge-tent','tent','Ridge bivouac',-53,-36.5,3.22,2.7,1.83]
].map(([id,kind,name,x,z,w,d,h])=>({id,kind,name,x,z,w,d,h}));
for(const a of shelters)box(a.x,a.z,a.w,a.d,a.h,'shelter');
export const districts=[{name:'Blackpine Lookout',x:6,z:-7},{name:'Ranger Depot',x:44,z:-32},{name:'Creek Camp',x:-45,z:35},{name:'South Trailhead',x:51,z:46},{name:'North Ridge',x:-45,z:-42}];
export const districtAt=(x,z)=>indoor(x)?locationName(x,z):districts.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b).name;
export const allOpen=(1<<cabins.length)-1;
const doorSets=new Map();
export function doorShapes(mask=allOpen,x=0){if(indoor(x))return houseDoors(mask);if(!doorSets.has(mask))doorSets.set(mask,cabins.map((c,i)=>{let f=c.z+c.d/2,o=(mask>>i)&1;return {id:i,x:c.x+(o?1:0),z:f-(o?1:0),w:o?.13:2,d:o?2:.13,h:2.18,base:0,type:'door'}}));return doorSets.get(mask)}
const rand=rng(19121);for(let i=0;i<9000&&trees.length<540;i++){let inner=trees.length<68,x=inner?rand()*66-33:rand()*162-81,z=inner?rand()*66-33:rand()*162-81;if(Math.hypot(x,z-13)<5||Math.abs(x)<2.6&&z>-12&&z<22||x>13&&x<23&&z>-23&&z<-3||cabins.some(c=>Math.abs(x-c.x)<c.w/2+2&&Math.abs(z-c.z)<c.d/2+2)||shelters.some(s=>Math.abs(x-s.x)<s.w/2+2&&z>s.z&&z<s.z+s.d/2+3)||solids.some(s=>s.r?Math.hypot(x-s.x,z-s.z)<s.r+2.8:Math.abs(x-s.x)<s.w/2+2&&Math.abs(z-s.z)<s.d/2+2))continue;let h=8+rand()*8,r=.25+rand()*.26;trees.push({x,z,h,r,seed:rand()*1003});circ(x,z,r,h,'tree')}
for(let i=0;i<350;i++){let a=rand()*6.283,d=(87+rand()*31)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));far.push({x:Math.cos(a)*d,z:Math.sin(a)*d,h:9+rand()*14,r:.35,seed:rand()*1001})}
// Keep the established trails and spawn area. Convert selected adult pines
// into wider, marked hollow trunks with a clear spot in front for exits.
const anchors=[[8,8],[-3,0],[-9,13],[11,27],[-25,-18],[25,-19],[-38,34],[45,-26],[-40,-49],[55,52],[7,61],[-65,11],[18,-62],[62,5],[-55,65],[-61,-59],[66,-63],[67,66]];
const treeSolids=solids.filter(s=>s.type==='tree');
for(const [ax,az] of anchors){
 let best,dist=Infinity;
 for(let i=0;i<trees.length;i++){const t=trees[i],d=(t.x-ax)**2+(t.z-az)**2;
 if(t.hollow||d>=dist||shelters.some(o=>Math.hypot(o.x-t.x,o.z-t.z)<4))continue;
 best=i;dist=d}
 if(best===undefined)continue;
 const t=trees[best];t.hollow=true;t.r=.78;treeSolids[best].r=t.r;
 shelters.push({id:'pine-'+best,kind:'pine',name:'Hollow pine',x:t.x,z:t.z,w:1.56,d:1.56,h:2.38,round:true});
}
const groupAnchors=[[-12,0],[24,11],[-41,42],[44,-31],[50,43],[-44,-40]];
const types=[['cask','Oak barrel',1.34,1.34,1.6],['logs','Log stack',3.5,1.8,1.74],['brush','Fern thicket',2.6,2.35,1.63]];
const spread=rng(28171);
for(let j=0;j<types.length;j++)for(let i=0;i<(j===2?5:6);i++){
 let [kind,name,w,d,h]=types[j],[cx,cz]=groupAnchors[i];
 for(let n=0;n<1600;n++){
  let angle=spread()*Math.PI*2,rad=4+spread()*(n<300?10:26),x=cx+Math.cos(angle)*rad,z=cz+Math.sin(angle)*rad;
  if(Math.abs(x)>80||Math.abs(z)>80||Math.hypot(x,z-12)<9||Math.abs(x)<4&&Math.abs(z)<24||Math.abs(x-18)<5&&z<0&&z>-25)continue;
  if(cabins.some(c=>Math.abs(c.x-x)<c.w/2+3&&Math.abs(c.z-z)<c.d/2+4))continue;
  if(solids.some(s=>Math.abs(s.x-x)<(s.r||s.w/2)+w/2+(n<300?1.55:1.15)&&Math.abs(s.z-z)<(s.r||s.d/2)+d/2+(n<300?2.7:1.85)))continue;
  const round=kind==='cask';shelters.push({id:kind+'-'+i,kind,name,x,z,w,d,h,round});
  if(round)circ(x,z,w/2,h,'shelter');else box(x,z,w,d,h,'shelter');break;
 }
}
// Broad phase for movement, line of sight and practice navigation.
export const underBeds=furniture.filter(a=>a.type==='sofa'&&(a.room.theme.includes('room')||a.room.theme==='Nursery')).map(a=>({...a,id:'under-'+a.room.num,kind:'bed',name:'Space under bed',reverse:true}));
export const perches=shelters.filter(t=>t.kind==='pine'||t.kind==='car').map(t=>({...t,id:'alt-'+t.id,kind:t.kind==='pine'?'branch':'chassis',name:t.kind==='pine'?'Pine branches':'Under wagon'}));
export const hidingPlaces=[...shelters,...hides,...underBeds,...perches];
export const hidingAt=id=>hidingPlaces.find(v=>v.id===id)||movingHides.find(v=>v.id===id);
export const outside=(x,z,r)=>indoor(x)?!isInside(x,z,r):Math.abs(x)>LIMIT-r||Math.abs(z)>LIMIT-r;
const grid=new Map(),cell=8;
const key=(i,j)=>(i+30)*100+j+30;
for(const s of [...solids,...walls,...furniture,...hides]){
 const w=(s.r||s.w/2)+.62,d=(s.r||s.d/2)+.62;
 for(let i=Math.floor((s.x-w)/cell);i<=Math.floor((s.x+w)/cell);i++)
 for(let j=Math.floor((s.z-d)/cell);j<=Math.floor((s.z+d)/cell);j++){
  const k=key(i,j);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s)
 }
}
const empty=[];
export const nearby=(x,z)=>grid.get(key(Math.floor(x/cell),Math.floor(z/cell)))||empty;
export const height=(x,z)=>indoor(x)?stairHeight(x,z):Math.abs(x-18)<=3.2&&Math.abs(z+19)<=3.2?4.3:Math.abs(x-18)<=1.43&&z>=-15.8&&z<=-6.4?4.3*(-6.4-z)/9.4:bankHeight(x,z);
export function blocked(x,z,r=.31,from=height(x,z)){if(outside(x,z,r)||height(x,z)>from+.30)return true;let h=height(x,z);return (r<=.62?nearby(x,z):solids).some(s=>{if(s.base>h+1.65||s.base+s.h<h+.12)return false;if(s.r)return (x-s.x)**2+(z-s.z)**2<(r+s.r)**2;return Math.max(Math.abs(x-s.x)-s.w/2,0)**2+Math.max(Math.abs(z-s.z)-s.d/2,0)**2<r*r})}
export function move(p,dx,dz){let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));for(let i=0;i<n;i++){if(!blocked(p.x+dx/n,p.z,.30,height(p.x,p.z)))p.x+=dx/n;if(!blocked(p.x,p.z+dz/n,.30,height(p.x,p.z)))p.z+=dz/n}return p}
export function visible(a,b,mask=allOpen){if(level(a.x)!==level(b.x))return false;let dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz;if(L<.001)return true;const ya=(a.y??height(a.x,a.z))+(a.crouch?.91:1.62),yb=(b.y??height(b.x,b.z))+(b.crouch?.77:1.36);
const x0=Math.floor(Math.min(a.x,b.x)/cell),x1=Math.floor(Math.max(a.x,b.x)/cell),z0=Math.floor(Math.min(a.z,b.z)/cell),z1=Math.floor(Math.max(a.z,b.z)/cell);
function blockedRay(items){for(const s of items){let t;if(s.r){t=Math.max(0,Math.min(1,((s.x-a.x)*dx+(s.z-a.z)*dz)/L));if((a.x+dx*t-s.x)**2+(a.z+dz*t-s.z)**2>s.r*s.r)continue}else{let lo=0,hi=1;for(const [o,v,c,w] of [[a.x,dx,s.x,s.w],[a.z,dz,s.z,s.d]]){if(Math.abs(v)<1e-7){if(Math.abs(c-o)>w/2){lo=2;break}}else{let u=(c-w/2-o)/v,k=(c+w/2-o)/v;lo=Math.max(lo,Math.min(u,k));hi=Math.min(hi,Math.max(u,k))}}if(lo>hi)continue;t=lo}let y=ya+(yb-ya)*t;if(y>s.base-.03&&y<s.base+s.h+.03)return true}return false}
if(blockedRay(doorShapes(mask,a.x)))return false;
if(!indoor(a.x)&&(x1-x0+1)*(z1-z0+1)>48)return !blockedRay(solids);
for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)if(blockedRay(grid.get(key(i,j))||empty))return false;
return true}
export function taggable(a,b,mask=allOpen){if(a.slot||b.slot||a.found||b.found||!Number.isFinite(a.x+a.z+b.x+b.z))return false;let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);return d<=RANGE&&Math.abs((a.y??height(a.x,a.z))-(b.y??height(b.x,b.z)))<1.7&&(d<.85||(-Math.sin(a.yaw)*dx-Math.cos(a.yaw)*dz)/d>.46)&&visible(a,b,mask)}
export function spawn(i,seeker=false){if(seeker)return {x:0,z:13,yaw:0};let a=(i%10)*Math.PI/5+(i>=10?.31:0),rr=i>=10?4.1:2.6,x=Math.sin(a)*rr,z=12-Math.cos(a)*rr;return blocked(x,z)?{x:.2,z:11,yaw:0}:{x,z,yaw:0}}
export const spots=[[-17,-10],[4,-18],[-10,-1.6],[-6,-20.4],[-13.4,22.9],[20,22.3],[24,3.7],[12,13.5],[18,-19],[6,-26.2],[-24,3.7],[8.8,-10.5],[-16,14.1]].map(([x,z])=>({x,z})).filter(p=>!blocked(p.x,p.z));
