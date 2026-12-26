import {chartMarks} from './navigation.mjs';
import {roomName} from './district.mjs';
import {houseName,HOUSE,rooms,stairs,level,roomAt,center,floors} from './ashwick.mjs';
import {venues,venue} from './venues.mjs';
export const nameOf=k=>venues[venue(k)][0];
export function mapChoices(v){
 return '<div class="prefs"><label for="map-choice">Game map</label><select id="map-choice">'+Object.entries(venues).map(([k,[label]])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+label+'</option>').join('')+'</select></div><small id="map-note">'+venues[venue(v)][2]+'</small>';
}
export function plan(p,f,venue,marks=chartMarks(p,f,venue)){
 let here=level(p.x),r=roomAt(p.x,p.z);
 const floorRooms=rooms.filter(a=>a.f===f);
 const stop=sign=>{let a=stairs.find(a=>a.sign===sign&&a.f===f);return a?(a.to>f?'▲  UP TO ':'▼  DOWN TO ')+(a.to+1):'END OF HALL'};
 let html='<div class="storeys">'+floors.map((name,i)=>'<button data-a="floor" data-level="'+i+'" aria-pressed="'+(f===i)+'">Floor '+(i+1)+(i===here?' •':'')+'</button>').join('')+'</div>';
 html+='<svg class="floorplan" role="img" aria-label="Floor '+(f+1)+' room layout" viewBox="0 0 340 366"><rect width="340" height="366" rx="7" fill="#121c22"/><g text-anchor="middle" fill="#ecc697" font-family="monospace" font-size="12"><text x="170" y="23">N  ·  '+stop(-1)+'</text><text x="170" y="351">S  ·  '+stop(1)+'</text></g><rect x="134" y="36" width="72" height="292" fill="#354248"/>';
 for(let a of floorRooms){
  let x=a.side<0?14:209,y=37+(a.z+12)/8*73;
  html+='<rect x="'+x+'" y="'+y+'" width="117" height="70" fill="'+(r===a?'#6f4934':'#25343b')+'" stroke="#778380"/><rect x="'+(a.side<0?129:205)+'" y="'+(y+25)+'" width="7" height="20" fill="#354248"/><g text-anchor="middle" fill="#f9e4bc"><text font-size="17" x="'+(x+59)+'" y="'+(y+30)+'">'+a.num+'</text><text font-size="11" fill="#cbd3d2" x="'+(x+59)+'" y="'+(y+49)+'">'+roomName(venue,a)+'</text></g>';
 }
 return html+marks+'</svg><p class="muted">You’re on floor '+(here+1)+(r?', room '+r.num:'')+'. Each room has at least two hiding places. Go to the marked end of the hall and use the stair prompt.</p>'
}
