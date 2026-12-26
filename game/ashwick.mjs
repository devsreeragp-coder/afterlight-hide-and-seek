// Each storey has a separate coordinate space. This also isolates proximity
// audio, camera rays and movement prediction without shared mutable map state.
export const HOUSE='haunted', houseName='Ashwick Flats', houseOpen=(1<<24)-1;
export const indoor=x=>x>150, center=f=>200+64*f, level=x=>indoor(x)?Math.floor((x-168)/64):-1;
export const rooms=[],stairs=[],hides=[],walls=[],furniture=[],floors=['The Lobby','The Portraits','The Attic'];
export const isInside=(x,z,r)=>Math.abs(x-center(level(x)))<=11.2-r&&Math.abs(z)<=19.5-r;
export const floorName=x=>'Floor '+(level(x)+1);
const themes=['Lounge','Study','Bedroom','Dining room','Nursery','Library','Music room','Guest room'];
function wall(x,z,w,d,h=3.65,base=0){walls.push({x,z,w,d,h,base,type:'wall'})}
for(let f=0;f<3;f++){
 const c=center(f);
 for(let side of [-1,1]){
  wall(c+side*11.2,0,.22,32.2);
  for(let z=-16;z<=16;z+=8)wall(c+side*7,z,8.4,.21);
  wall(c+side*2.8,side*17.75,.21,3.6);
  wall(c-side*2.8,side*17.75,.21,3.6);
  wall(c,side*19.5,5.8,.2);
  for(let row=0;row<4;row++){
   const z=-12+8*row,x=c+side*7,i=rooms.length,num=(f+1)*100+2*row+(side===-1?1:2);
   const room={x,z,side,f,i,num,theme:themes[(i+f*3)%8],doorX:c+side*2.8};
   rooms.push(room);
   for(let j of [-1,1])wall(room.doorX,z+j*2.55,.2,2.9);
   wall(room.doorX,z,.2,2.2,1.12,2.53);
   const material=(i+f)%3;
   for(let j=0;j<2;j++){
    let kind=j?['desk','box','locker'][material]:'cupboard';
    const [w,d,h,name]={desk:[1.83,.95,1.05,'Writing desk'],box:[1.64,1.08,1.27,'Steamer trunk'],locker:[1.38,.93,2.1,'Tall cabinet'],cupboard:[1.76,1.06,2.29,'Wardrobe']}[kind];
    hides.push({id:'flat-'+num+'-'+j,room:num,kind,name,x:x+(j?1:-1)*side*1.99,z:z-3.18,w,d,h,base:0,type:'shelter'});
   }
   // Keep a clear line from both hiding places to the door and central aisle.
   furniture.push({x:x+side*1.92,z:z+2.56,w:3.3,d:1.9,h:1.06,type:'sofa',base:0,room});
   furniture.push({x:x-side*1.68,z:z+3.3,w:1.75,d:.85,h:1.86,type:'shelves',base:0,room});
  }
 }
 for(const dir of [-1,1])if(f+dir>=0&&f+dir<3){
  const sign=dir===1?(f===0?-1:1):(f===1?-1:1);
  stairs.push({kind:'stairs',id:'stairs-'+f+'-'+dir,x:c,z:sign*17,f,sign,to:f+dir,label:(dir>0?'Up':'Down')+' to floor '+(f+dir+1)});
 }
}
export const roomAt=(x,z)=>rooms.find(r=>Math.abs(x-r.x)<4.2&&Math.abs(z-r.z)<4);
export function locationName(x,z){const r=roomAt(x,z);return floorName(x)+' · '+(r?'Room '+r.num:Math.abs(z)>15?'Stair hall':floors[level(x)])}
export const flatSpawn=(i,seeker)=>({x:center(0)+(seeker?0:((i+2)%5-2)*.95),z:seeker?13.7:5+Math.floor(i/5)*1.28,yaw:0});
export function stairAt(p){
 if(!indoor(p.x)||Math.abs(p.x-center(level(p.x)))>2.8||p.ground===false||p.slot||Math.abs(p.z)<14.55)return;
 let a=stairs.find(v=>v.f===level(p.x)&&Math.sign(p.z)===v.sign);
 if(a)return {...a,d:.2};
}
export function landing(a){return {x:center(a.to),z:a.sign*13.95,yaw:a.sign<0?Math.PI:0}}
export function stairHeight(x,z){
 if(Math.abs(z)<16||!indoor(x))return 0;
 const a=stairs.find(s=>s.f===level(x)&&Math.sign(z)===s.sign);
 return a?(Math.min(3.1,Math.abs(z)-16)*.36*Math.sign(a.to-a.f)):0;
}
let cached,doors;
export function houseDoors(mask){
 if(cached!==mask){
  cached=mask;
  doors=rooms.map(r=>{
   const open=mask&(1<<r.i);
   return {id:r.i,x:r.doorX+(open?r.side*1.1:0),z:r.z+(open?1.1:0),w:open?2.2:.13,d:open?.13:2.2,h:2.53,base:0,type:'door',room:r};
  });
 }
 return doors;
}
