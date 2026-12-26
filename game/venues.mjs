import {HOUSE,center,level,rooms} from './ashwick.mjs';
export const venues={
 forest:['Blackpine Lookout','forest','Hollow pines, lookout and creek'],
 haunted:['Ashwick Flats',HOUSE,'Haunted apartments on three floors'],
 hospital:['St. Mira Hospital',HOUSE,'Abandoned wards · use the emergency lift'],
 school:['Ravenswood School',HOUSE,'Haunted classrooms · take the school passage'],
 railway:['Northbank Station',HOUSE,'Abandoned platforms · take the night train'],
 kerala:['Monsoon Village','forest','Rainy Kerala · coconut groves and tiled houses'],
 mall:['Underground Galleria',HOUSE,'Underground shops · use the service escalator']
};
export const venue=k=>Object.hasOwn(venues,k)?k:'forest';
export const baseMap=k=>venues[venue(k)][1];
export const startFloor=k=>({school:1,mall:2,railway:1}[k]||0);
export const routeNames={school:'School passage',railway:'Night train',hospital:'Emergency lift',mall:'Service escalator',kerala:'River ferry'};
const layouts={};
const item=(id,kind,x,z,angle=0,y=0)=>({id,kind,x,z,angle,y});
export function landmarks(k){
 if(!routeNames[k])return [];
 if(layouts[k])return layouts[k];
 const out=[],add=(kind,x,z,angle=0,y=0)=>out.push(item('v'+(out.length+(k==='kerala'?31:0)),kind,x,z,angle,y));
 if(k==='kerala'){
  // Keep the ferry network identifiers stable between versions.
  // Vegetation and roofs now live directly on the tree and cabin geometry.

  for(const [x,z] of [[-2,11],[-30,24],[23,22]])add('ferry',x,z);
 }else{
  const gates={hospital:[-11,5,12],school:[6,-6,2],railway:[12,-10,4],mall:[4,10,-12]}[k];
  for(let f=0;f<3;f++){
   const c=center(f);
   add('gate',c-2.38,gates[f],Math.PI/2);
   if(k==='railway'){
    for(let j=-3;j<4;j++){add('rail',c,4*j);add('platform',c+2.53,4*j+1,-Math.PI/2)}
   }
   for(const r of rooms.filter(r=>r.f===f)){
    const {x,z,side}=r;
    if(k==='school')add('board',x+side*3.86,z,-side*Math.PI/2);
    if(k==='hospital')add('drip',x+side*3,z+1.7);
    if(k==='mall')add('awning',x-side*4.24,z,-side*Math.PI/2,2.58);
    if(k==='railway')add('coach',x+side*3.86,z,-side*Math.PI/2);
    if(k!=='railway')add(({school:'clock',hospital:'cross',mall:'shop'})[k],x-side*4.36,z-2.25,-side*Math.PI/2,2.16)
   }
  }
 }
 const gates=out.filter(o=>['ferry','gate'].includes(o.kind));
 gates.forEach((g,i)=>{g.name=routeNames[k];const q=gates[(i+1)%3];g.travel={x:q.x+(k==='kerala'?0:1.5),z:q.z+(k==='kerala'?1.3:0),yaw:0}});
 return layouts[k]=out
}
export function rainAt(k,age){
 if(baseMap(k)===HOUSE)return 0;
 const wave=Math.cos((age/1000-7)*Math.PI/33);
 return k==='kerala'?.75+.25*wave:Math.max(0,Math.min(1,(-wave-.15)*2))
}
export function hauntedDoor(game,state,now,people,doors,overlap){
 if(game.map!==HOUSE||game.phase!=='seek')return game.doors;
 const beat=Math.floor((now-state.since)/12500);
 if(beat<=0||beat<=state.doorBeat)return game.doors;
 state.doorBeat=beat;
 const shut=doors.filter(d=>!(game.doors&(1<<d.id))&&!people.some(p=>!p.slot&&!p.found&&overlap(d,p.x,p.z,.36)));
 return shut.length?game.doors|(1<<shut[(beat*7+game.round)%shut.length].id):game.doors
}
