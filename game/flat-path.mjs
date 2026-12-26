import {level,center,stairs,landing} from './ashwick.mjs';
import {blocked,height} from './world.mjs';
// Half-metre cells fit the doorways. The bot follows the same stairs as players.
const width=45,total=width*79,grid=new Map();
export function flatPath(from,goal){
 const f=level(from.x),to=level(goal.x),c=center(f);
 const stair=f===to?null:stairs.find(s=>s.f===f&&s.to===f+Math.sign(to-f));
 const target=stair||goal;
 const point=i=>({x:c+(i%width-22)/2,z:(Math.floor(i/width)-39)/2});
 if(!grid.has(f))grid.set(f,Array.from({length:total},(_,i)=>{const {x,z}=point(i);return !blocked(x,z,.34,height(x,z))}));
 const open=grid.get(f);
 function nearest(p){
  let n=0,best=Infinity;
  for(let i=0;i<total;i++)if(open[i]){
   const a=point(i),d=(a.x-p.x)**2+(a.z-p.z)**2;
   if(d<best){best=d;n=i}
  }
  return n;
 }
 let begin=nearest(from),end=nearest(target),parent=new Int16Array(total).fill(-1),q=[begin];parent[begin]=begin;
 for(let j=0;j<q.length&&parent[end]===-1;j++){
  let u=q[j];for(let k of [u-1,u+1,u-width,u+width])if(open[k]&&parent[k]===-1){parent[k]=u;q.push(k)}
 }
 if(parent[end]===-1)return [];
 let path=[];for(let i=end;i!==begin;i=parent[i])path.push(point(i));
 path.reverse();if(stair)path.push({landing:landing(stair)});
 return path;
}
