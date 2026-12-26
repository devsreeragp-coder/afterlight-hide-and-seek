import {minPlayers} from './last-light.mjs';
import {landmarks} from './venues.mjs';
import {mapProps,distance,onFloor,modes} from './field-layout.mjs';
import {fieldActions} from './field-rules.mjs';
import {esc} from './menu.mjs';
const hints={lift:'Call the lift as a distraction or ride after the bell.',chair:'Stop the chair and leave a clue behind.',tv:'Switch on static to cover nearby footsteps.',curtain:'Brush the curtain or open its window.',hatch:'Look through from either room.',shelf:'Run past to knock a cup loose.',glass:'A headlamp aimed at glass gives away a glint.',generator:'Restore the lights after a floor loses power.',station:'In Rescue, buzz for a caught teammate.',creek:'Wade through for a noisy shortcut.',log:'Balance on the log for a quiet crossing.',bridge:'Crossing leaves the bridge swaying.',camera:'Check the most recent crossing at the fork.',slide:'Approach the uphill end to slide down.',bell:'Ring the bell at the top of the lookout.',van:'Three freight hiding spots rotate each round.'};
export function modePicker(practice=false,selected='classic'){
 const options=Object.entries(modes).filter(([k])=>!practice||minPlayers(k)===2)
  .map(([k,v])=>'<option value="'+k+'"'+(k===selected?' selected':'')+'>'+v+(minPlayers(k)===2?'':' · 3+ players')+'</option>').join('');
 return '<label for="field-mode">Round mode</label><select id="field-mode">'+options+'</select><p class="muted">In Last Light, one hider must reach the gold ring in the final 30 seconds to win for the team.'+(practice?'':' Rescue lets hiders free a teammate. In Copycat, the first hider caught joins the seeker. Two seekers start together in Duo.')+'</p>'
}
export function fieldMenu(game,me,t,level=1){
 const state=game.field,items=mapProps(game.map,game.round).filter(o=>onFloor(o,me)),point=items.find(o=>o.id===state.meet)||mapProps(game.map,game.round).find(o=>o.id===state.meet);
 let out='';
 const gate=landmarks(state.venue).find(o=>o.travel&&onFloor(o,me));
 if(gate)out+='<p><b>'+gate.name+'</b> · '+Math.round(distance(me,gate))+' m away. Find the '+(state.venue==='kerala'?'boat by the trail':'mint-green arch in the hall')+' for a shortcut.</p>';
 if(point&&state.pair.includes(me.id))out+='<p><b>Secret meeting</b> · '+(state.met?'Rendezvous complete. Both partners must survive.':'Meet at '+esc(point.name)+' unseen during seeking. Both partners must survive for the bonus.')+'</p>';
 const choices=fieldActions(game,state,me,t).filter(a=>a.action!=='cover');
 const button=(action,label,id='')=>'<button class="smallbtn" data-a="field-do" data-intent="'+action+'" data-target="'+id+'">'+esc(label)+'</button>';
 if(choices.length)out+='<div class="field-line">'+choices.map(a=>button(a.action,a.label,a.id)).join('')+'</div>';
 if(!me.slot){
  if(me.id!==game.seeker&&!me.hunter)out+='<div class="field-line">'+button('fake','Send fake footsteps')+'</div>';
  out+='<p class="muted">Break striped crates and glass panels to make noise. Jump at low cover to vault. Crouch by a wagon or bed to crawl under it. At marked pines, crouch to climb into the branches.</p>';
  out+='<div class="field-line">'+[['left','Point left'],['wait','Signal wait'],['wave','Wave over'],...(level>=3?[['cheer','Victory cheer']]:[])].map(([key,label])=>button(key,label)).join('')+'</div>';
  if(game.map!=='haunted'&&me.id!==game.seeker&&!me.hunter)out+='<div class="field-line">'+button('tarp',state.members[me.id]?.tarp?'Pack tarp':'Crouch under tarp')+'</div>'
 }
 out+='<h3>Nearby landmarks</h3><div class="field-list">';
 const dirs=['N','NE','E','SE','S','SW','W','NW'];
 for(const o of items.filter(o=>hints[o.kind]).sort((a,b)=>distance(me,a)-distance(me,b))){
  const direction=dirs[(8+Math.round(Math.atan2(o.x-me.x,me.z-o.z)*4/Math.PI))%8];
  out+='<div><b>'+esc(o.name)+'</b><small>'+Math.round(distance(o,me))+' m '+direction+'</small><p>'+hints[o.kind]+'</p></div>'
 }
 return out+'</div>'
}
