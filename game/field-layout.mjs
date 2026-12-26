import {HOUSE,center,level} from './ashwick.mjs';
export const modes={classic:'Classic',lastlight:'Last Light',rescue:'Rescue',copycat:'Copycat',duo:'Two seekers'};
export const modeName=m=>Object.hasOwn(modes,m)?m:'classic';
const prop=(id,kind,name,x,z,angle=0,y=0)=>({id,kind,name,x,z,angle,y});
const flats=[];
for(let f=0;f<3;f++){
 const c=center(f),at=(kind,name,x,z,angle=0)=>prop(kind+f,kind,name,c+x,z,angle);
 flats.push(at('lift','Lobby lift',2.48,6,-Math.PI/2),at('chair','Rocking chair',-7.2,3.5),at('tv','Television',-10.6,4,Math.PI/2),at('curtain','Window curtain',10.98,3.25,-Math.PI/2),at('hatch','Serving hatch',7,.03),at('shelf','Loose cups',6,6.55),at('glass','Window glass',-10.98,-4.5,Math.PI/2),at('generator','Stairwell generator',1.85,-15),at('station','Rescue buzzer',-1.6,12.5));
}
const forest=[
 prop('creek','creek','Creek shallows',-28,27),prop('log','log','Fallen log',-30.4,27),prop('bridge','bridge','Rope bridge',-25.8,27),
 prop('camera','camera','Fork trail camera',2,7),prop('slide','slide','Muddy bank',-34,28),prop('bell','bell','Watchtower bell',18,-19,0,4.3),
 prop('station','station','Ranger station buzzer',3,-10),prop('van','van','Moving van',-4,32),prop('glass-car','glass','Wagon window',-7.69,22.4,Math.PI/2)];
const pads=[[-4,17],[8,23],[2,30]],sizes={crate:[1.3,1.09,1.25],wardrobe:[1.44,.83,1.95],car:[2.05,3.9,1.7]};
const names={crate:'Freight crate',wardrobe:'Moving wardrobe',car:'Parked wagon'};
export const movingHides=[];
const layouts=pads.map((_,rotation)=>{
 const moved=pads.map(([x,z],i)=>{
  const kind=Object.keys(sizes)[(i+rotation)%3],[w,d,h]=sizes[kind],o={...prop('moving-'+i+'-'+kind,kind,names[kind],x,z),w,d,h,movable:true};
  movingHides.push(o);return o
 });
 return [...forest,...moved]
});
export const mapProps=(map,round=1)=>map===HOUSE?flats:layouts[((Math.max(1,round)-1)%3+3)%3];
export const distance=(p,o)=>Math.hypot(p.x-o.x,p.z-o.z);
export const onFloor=(p,o)=>level(p.x)===level(o.x);
export function windAt(map,age){return map===HOUSE?0:Math.max(0,Math.sin((age/1000%24-8)*Math.PI/7))*(age/1000%24>=8&&age/1000%24<=15?1:0)}
export function bankHeight(x,z){return Math.max(0,1-Math.abs(x+34)/1.35)*Math.max(0,Math.min(1,(31-z)/6,(z-23.2)/1.8))*.8}
export function routeSpeed(p){
 if(Math.abs(p.z-27)<=2.1&&Math.abs(p.x+28)<4){
  if(Math.abs(p.x+30.4)<.46)return .54;
  if(Math.abs(p.x+25.8)<.65)return 1;
  return .67
 }return 1
}
export function canWalkField(x,z,p,round,opts={}){
 if(opts.slide&&Math.abs(x+34)<1&&Math.abs(z-28)<3.1&&z<p.z-.001)return false;
 const props=mapProps(x>150?HOUSE:'forest',round);
 for(const o of props){
  if(!o.movable)continue;
  if(Math.abs(x-o.x)<o.w/2+.26&&Math.abs(z-o.z)<o.d/2+.26)return false
 }return true
}
