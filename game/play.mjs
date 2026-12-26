import {tiltInput} from './lens.mjs';
import {shoulderMotion,stride} from './realism.mjs';
import {navigatorMap,chartMarks,dropPin} from './navigation.mjs';
import {career as createCareer,rankings} from './career.mjs';
import {replayBuffer} from './replay.mjs';
import {atmosphere,reflections} from './weather.mjs';
import {venues,venue,baseMap,routeNames,rainAt} from './venues.mjs';
import {lastMode,minPlayers,seekerWon,openExit,guidance,windowMs} from './last-light.mjs';
import {modePicker,fieldMenu} from './field-menu.mjs';
import {fieldView} from './field-views.mjs';
import {fieldActions,fieldVisuals,isHunter} from './field-rules.mjs';
import {fieldAmbience,fieldSound} from './audio.mjs';
import {mapProps,modes} from './field-layout.mjs';
import {decoyName,flyingDecoy} from './decoy.mjs';
import {decoySound} from './audio.mjs';
import {displayPose,qualityName,renderClock} from './frame.mjs';
import {HOUSE,landing,level,indoor} from './ashwick.mjs';
import {mapChoices,nameOf,plan} from './ashwick-menu.mjs';
import {hidingAt} from './world.mjs';
import {followSeeker,otherHikers,shelterView} from './fieldkit.mjs';
import {bindStick,movementVector} from './joystick.mjs';
import {DT,resetMotion,style,motion,actions,exitSpot,overlap} from './physics.mjs';import {socials} from './social.mjs';import {wardrobeHTML,hikerSVG,swatches,lightingHTML,radioHTML,renderMessages,mapSVG} from './features.mjs';
import {ic,esc} from './menu.mjs';import {move,spawn,taggable,LIMIT,shelters,cabins,allOpen,districtAt,doorShapes} from './world.mjs';import {solo} from './practice.mjs';import {noise,step,bell,land,skySound,doorSound,otherSteps} from './audio.mjs';
const $=s=>document.querySelector(s),home=$('#home'),field=$('#field'),hud=$('#hud'),touchUI=$('#touch'),veil=$('#veil'),dlg=$('#dlg'),toastEl=$('#toast'),coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;if(coarse)field.classList.add('coarse');
const read=(key,tab=false)=>{try{return(tab?sessionStorage:localStorage).getItem(key)}catch{}},save=(key,v,tab=false)=>{try{let s=tab?sessionStorage:localStorage;if(v===null)s.removeItem(key);else s.setItem(key,v)}catch{}};
const nav=navigatorMap(),shoulder=shoulderMotion(),reduceView=matchMedia('(prefers-reduced-motion: reduce)');
const career=createCareer(read,save),replay=replayBuffer();
let earned=0;
let practiceMode='classic',lightCue=null;
let room='',auth=null,s=null,ai=null,choice='seek',p={...spawn(0,true),pitch:0,crouch:false,bob:0},scene,promise,sceneErr=false,modal='',prevFocus,lastPhase='',lastRound=-1,oldRoster='',hKey='',clockText='',tid,gen=0,busy=false,tagging=false,tagAt=0,gap=0,sync='',warn=0,on=false,toastT,joyX=0,joyY=0,stick=null,finger=null,hadLock=false,unlocking=false,lastFrame=performance.now(),walkTime=0,lastUi=0;
let name=read('afterlight-name')||['Cedar Fox','River Wren','Moss Finch','Blue Heron','Night Owl','Pine Marten'][Math.floor(Math.random()*6)];
let appearance=style(read('afterlight-look')||'{}'),lighting=read('afterlight-light')==='day'?'day':'night',third=read('afterlight-camera')!=='first',seq=0,queue=[],acc=0,jumpEdge=false,wantLow=false,watchId=null,preview=null,wardBack='',voiceUi=0,lastDoors=null,nearAct=null,radioOpen=false,seenMsg=0,wardReady=0;
const radio=$('#radio'),dock=$('#radio-dock');if(coarse)document.body.classList.add('touchfield');const social=socials(()=>auth&&room?{code:room,...auth}:null,refreshRadio,toast);
let shoulderSide=read('afterlight-shoulder')||'right';
let showMini=read('afterlight-minimap')!=='off';
let quality=qualityName(read('afterlight-graphics'),coarse),showFPS=read('afterlight-fps')==='on';
let drawCost=0,frameCost=0,frames=0,measureAt=0,lastRate=0,lookEvents,previousStep=null;
function videoSettings(){
 return '<div class="video-settings"><label for="quality">Graphics</label><select id="quality">'+[['smooth','Smooth'],['auto','Auto'],['detail','High detail'],['lite','Lite · simpler 3D']].map(([id,name])=>'<option value="'+id+'" '+(quality===id?'selected':'')+'>'+name+'</option>').join('')+'</select><label for="shoulder-view">Camera</label><select id="shoulder-view">'+[['right','Right shoulder'],['center','Centered'],['left','Left shoulder']].map(([key,label])=>'<option value="'+key+'" '+(shoulderSide===key?'selected':'')+'>'+label+'</option>').join('')+'</select><label class="fps-option"><input type="checkbox" id="fps-control" '+(showFPS?'checked':'')+'> Show FPS</label><label class="fps-option"><input type="checkbox" id="mini-control" '+(showMini?'checked':'')+'> Show minimap</label></div>'+(showFPS&&scene?'<p class="muted">'+scene.engine+' · '+scene.canvas.width+' × '+scene.canvas.height+' · '+Math.round(drawCost)+' ms draw · '+Math.round(frameCost)+' ms total</p>':'')
}
function frameMeter(t){
 if(!showFPS)return;
 if(!measureAt||t-measureAt>2000){measureAt=t;frames=0;return}
 frames++;
 if(t-measureAt<750)return;
 lastRate=Math.round(frames*1000/(t-measureAt));frames=0;measureAt=t;
 let meter=$('#fps');if(meter)meter.textContent=lastRate+' FPS'
}
const weatherLayer=$('#weather22'),weather=atmosphere(weatherLayer);
let mirror;
let chosen=venue(new URLSearchParams(location.search).get('map')||read('afterlight-map')),sceneMap='',sceneTicket=0;
// Warm the selected map on the title screen, before the countdown.
const surfaces=new Map();
let mansion;
function warmMansion(){
 if(mansion)return mansion;
 mansion=Promise.all(['ashwick17','rooms23'].map(async key=>{
  const im=new Image();im.decoding='async';im.src='/surfaces/'+key+'.webp';
  try{await im.decode();return im}catch{return null}
 }));
 return mansion
}
function warmForest(map){
 const tropical=map==='kerala';
 const sceneFiles=tropical?['grove23-0','grove23-1','grove23-2','laterite23','tile23','lime23']:['evergreen0','evergreen1','evergreen2','litter23'];
 for(const k of [...sceneFiles,'canopy','sky-'+lighting,'wood17','bark17','stone17','fern0','fern1']){
  if(surfaces.has(k))continue;
  const im=new Image();surfaces.set(k,im);
  im.decoding='async';im.src='/surfaces/'+k+'.webp';
  im.decode().catch(()=>surfaces.delete(k))
 }
}
function paintHome(map){
 const inside=baseMap(map)===HOUSE;
 if(inside)warmMansion();else warmForest(map);
 home.classList.toggle('ashwick',inside);
 $('#active-map').textContent=nameOf(map);
 $('.switcher').setAttribute('aria-label','Change map from '+nameOf(map)+' to '+nameOf(nextVenue(map)));
 $('.opening>p').textContent=venues[venue(map)][2];
 $('.eyebrow').textContent=inside?'INDOOR  /  '+nameOf(map).toUpperCase():'PRIVATE MULTIPLAYER';
}
function nextVenue(k){const ids=Object.keys(venues);return ids[(ids.indexOf(k)+1)%ids.length]}
function enterLabel(){return chosen===HOUSE?'Enter the flats':chosen==='forest'?'Enter the forest':'Enter '+nameOf(chosen)}
function pickMap(k){
 chosen=venue(k);if($('#map-note'))$('#map-note').textContent=venues[chosen][2];save('afterlight-map',chosen);paintHome(chosen);
 if(!auth){const u=new URL(location.href);u.searchParams.set('map',chosen);history.replaceState(null,'',u.href)}
 const play=$('[data-a="begin-solo"]');
 if(play)play.lastChild.textContent=enterLabel();
}
paintHome(chosen);
let coverSince=0,sprint=false,lamp=false,zoom=false,follow=true,cover='',remoteMotion=new Map(),lastSeen=false;
function gearButton(k,name,active,icon=k){return '<button data-a="'+k+'" aria-pressed="'+active+'" title="'+name+'" aria-label="'+name+'" class="gearbtn">'+ic(icon,19)+'<span>'+name+'</span></button>'}
let throwing=false;
const seenDecoys=new Set();
function consumeDecoys(){
 const listener=p.slot?{...p,yaw:shelterView(p).yaw}:p;
 for(const event of s.decoys||[]){
  if(seenDecoys.has(event.id))continue;
  seenDecoys.add(event.id);
  decoySound(decoyName(s.map),event,listener,(event.at-clock())/1000)
 }
}
async function toss(){
 if(!playing()||seeker()||caught()||modal||radioOpen||throwing||s.decoyUsed)return;
 advanceMovement();
 const aim=p.slot?shelterView(p).yaw:p.yaw||0;
 if(ai){
  if(ai.toss(p,aim)){consumeDecoys();toast(s.map===HOUSE?'Coin tossed.':'Pinecone tossed.');renderHud()}
  return
 }
 throwing=true;renderHud();
 try{await command('decoy',{aim})}finally{throwing=false;if(playing())renderHud()}
}
function decoyButton(){
 if(seeker())return '';
 const item=decoyName(s.map),used=!!s.decoyUsed;
 const label=used?'Decoy used':'Throw '+item;
 return '<button class="gearbtn" data-a="decoy" aria-label="'+label+'" title="'+label+' (G)" '+(used||throwing?'disabled':'')+'>'+ic(item,19)+'<span>'+label+'</span></button>'
}
function gearHTML(){
 return '<div class="kit">'+(!p.slot?gearButton('sprint','Run',sprint)+gearButton('lamp','Headlamp',lamp):gearButton('follow','Watch seeker',follow,'eye'))+gearButton('zoom','Binoculars',zoom)+decoyButton()+'<button class="gearbtn" data-a="field-kit" aria-label="Field gear">'+ic('compass',19)+'<span>Field gear</span></button></div>'+(zoom?'<div class="lenses"></div>':'')+(p.slot?'<div class="peeking" id="peeking"></div>':'');
}
function gear(k){
 if(!playing()||modal||radioOpen||caught()||seeker()&&s.phase==='hide')return;
 if(k==='lamp'&&!p.slot)lamp=!lamp;
 if(k==='zoom')zoom=!zoom;
 if(k==='sprint'&&!p.slot){sprint=!sprint;if(sprint){wantLow=false;$('#touch [data-a="crouch"]')?.setAttribute('aria-pressed','false')}}
 if(k==='follow'&&p.slot)follow=!follow;
 hKey='';renderHud()
}
const keys=new Set(),self=()=>ai?'you':auth?.id,playing=()=>s&&['hide','seek'].includes(s.phase),seeker=()=>!!s&&isHunter(s,who(self())),who=id=>s?.people.find(v=>v.id===id),caught=()=>!!who(self())?.found,clock=()=>Date.now()+(ai?0:gap);
const x=(a='close')=>'<button class="close" data-a="'+a+'" aria-label="Close">'+ic('close',18)+'</button>',title=(h,k=nameOf(s?.field?.venue||s?.map||chosen).toUpperCase())=>'<div class="kicker">'+k+'</div><h2 id="dtitle" tabindex="-1">'+h+'</h2>',btn=(label,a,i,style='primary',dis=false)=>'<button type="button" class="btn full '+style+'" data-a="'+a+'" '+(dis?'disabled':'')+'>'+(i?ic(i,18):'')+label+'</button>';
function toast(msg){if(!msg)return;clearTimeout(toastT);toastEl.textContent=msg;toastEl.classList.add('show');toastT=setTimeout(()=>toastEl.classList.remove('show'),2900)}
function cleanKeys(){lastMotion=performance.now();previousStep=null;measureAt=0;keys.clear();joyX=joyY=0;stick?.reset();finger=null;jumpEdge=false}
// Stairs change the player's coordinates, not the fingers on the controls.
function arrive(){
 previousStep=null;lastMotion=performance.now();acc=0;jumpEdge=wantLow=zoom=false;hKey=''
}
function unLock(){if(document.pointerLockElement){unlocking=true;document.exitPointerLock?.()}}
function panel(k,html,focus){if(modal==='wardrobe'&&k!=='wardrobe')dropPreview();let same=modal===k;if(!modal)prevFocus=document.activeElement;modal=k;dlg.innerHTML=html;veil.hidden=false;home.inert=field.inert=true;cleanKeys();unLock();if(!same)requestAnimationFrame(()=>{if(modal===k)(focus?dlg.querySelector(focus):$('#dtitle'))?.focus({preventScroll:true})})}
function hide(){if(modal==='wardrobe')dropPreview();modal='';veil.hidden=true;dlg.innerHTML='';home.inert=field.inert=false;cleanKeys();if(prevFocus?.isConnected&&!home.hidden)prevFocus.focus?.({preventScroll:true});prevFocus=null}
function form(k,code=''){const cr=k==='create';panel(k,x()+title(cr?'Create a room':'Join a room','MULTIPLAYER')+'<p>'+(cr?'Choose a player name to get an invite link for your friends.':'Enter the six-character code or open a friend’s invite link.')+'</p><form id="entry"><label for="name">Player name</label><input id="name" type="text" autocomplete="nickname" maxlength="20" required value="'+esc(name)+'">'+(cr?'':'<label for="pin">Room code</label><input id="pin" type="text" placeholder="ABC234" autocapitalize="characters" autocomplete="off" spellcheck="false" minlength="6" maxlength="6" required value="'+esc(code)+'">')+(cr?mapChoices(chosen)+lightingHTML(lighting)+modePicker():'')+'<p class="error" role="alert" id="error"></p><button type="submit" class="btn primary full">'+ic(cr?'plus':'join',18)+(cr?'Create room':'Join room')+'</button></form>',coarse?null:!cr&&!code?'#pin':'#name')}
function role(){
 import('/forest.js?v=100.1').catch(()=>{});
 panel('role',x()+title('Practice solo','SOLO PRACTICE')+'<p>Choose your role and map to play with computer players.</p><div class="picks">'+['seek','hide'].map(k=>'<button class="pick" data-a="pick-'+k+'" aria-pressed="'+(choice===k)+'">'+ic(k==='seek'?'eye':'pine',22)+(k==='seek'?'Seeker':'Hider')+'<small>'+(k==='seek'?'Find three hikers':'Evade the seeker')+'</small></button>').join('')+'</div>'+mapChoices(chosen)+lightingHTML(lighting)+modePicker(true,practiceMode)+btn(enterLabel(),'begin-solo','play'))}
const fieldHeard=new Set();
function myFieldPlayer(){return {...who(self()),...p,id:self()}}
function openFieldKit(){
 if(!playing()||caught()||!s.field)return;
 panel('field-kit',x('resume')+title('Field gear',nameOf(s.field?.venue||s.map))+fieldMenu(s,myFieldPlayer(),clock(),career.level())+btn('Back to round','resume','play','glass'))
}
let fieldBusy=false,viewTarget='',slideView=null,rescueTouch=null;
async function useField(what,target){
 if(!playing()||caught()||fieldBusy)return;
 const start={x:p.x,y:p.y||0,z:p.z};
 if(modal==='field-kit'||modal==='field-view')hide();
 fieldBusy=true;
 try{
  advanceMovement();
  if(what==='tarp'&&!wantLow){wantLow=true;sprint=false;const a=[++seq,0,0,1];motion(p,a,s.doors,s.round);if(!ai)queue.push(a)}
  let out;
  if(ai){
   out=ai.fieldAction(myFieldPlayer(),what,target);
   if(out.travel){arrive();Object.assign(p,out.travel,resetMotion(out.travel.x,out.travel.z));Object.assign(s.people[0],p)}
   if(out.message)toast(out.message)
  }else{
   const response=await command('field',{intent:what,target});out=response?.fieldView
  }
  if(what==='slide'&&Math.hypot(p.x-start.x,p.z-start.z)>2)slideView={...start,at:performance.now()};
  if(out?.view||out?.kind){
   const k=out.view||out.kind;viewTarget=target;
   panel('field-view',x('resume')+title(k==='camera'?'Trail camera':'Service hatch')+fieldView(k,out.photo,out.side)+(k==='hatch'?btn('Look again','field-refresh','eye','glass'):'')+btn('Back to round','resume','play','glass'))
  }
 }catch(e){toast(e.message)}finally{fieldBusy=false}
}
function soundField(viewer){
 for(const e of s.field?.events||[]){
  if(fieldHeard.has(e.n)||e.at>clock())continue;fieldHeard.add(e.n);
  if(clock()-e.at<2000)fieldSound(e.kind,e,viewer)
 }
}
function help(){let during=playing();panel(during?'round-help':'help',x(during?'pause':'close')+title('How to play','FIELD GUIDE')+[['link','Private rooms','Create a room and share the invitation code or link. Bring 2–20 players.'],['pine','Hide during the count','Hiders get 25 seconds. At Ashwick Flats, look for a wardrobe in every room. Use the stairs at the ends of the hall. At Blackpine, look for pines with two amber bands.'],['map','Live minimap','North stays at the top. The arrow follows your view and dots trace your steps. Tap the map or press M to set a blue waypoint. On another floor, follow it to the stairs. Gold marks the Last Light exit. Green squares mark travel points.'],['compass','Field gear','Open Field gear for nearby landmarks, hand signals, and special actions. Use F or the on-screen prompt beside an object.'],['coin','Throw a decoy','Each hider gets one throw per round, even from cover. Aim toward the sound you want the seeker to investigate. Throw a coin in the flats or a pinecone in the forest.'],['compass','Routes and cover','Look for a green arch in the new indoor maps or a ferry in Monsoon Village. Crouch by a marked pine or wagon, then use it to climb or crawl. Try the beds in bedrooms.'],['person','Trail journal','Finish rounds to earn XP. Unlock the Sunrise jacket at level 2 and Victory cheer at level 3. Open your journal in a room to save and invite friends.'],['clock','Last Light','The search lasts one minute. In the final 30 seconds, follow the gold arrow to the exit. It points to stairs when you need to change floors. One escape wins for all hiders. The seeker wins by catching everyone or keeping them out until time runs out.'],['target','Find and tag','In Classic the seeker has three minutes. Tag a visible hider. If none is in reach, Tag checks nearby cover. Use Inspect to search it directly. Eliminated players can spectate.']].map(([i,h,t])=>'<div class="guide">'+ic(i,21)+'<div><b>'+h+'</b><p>'+t+'</p></div></div>').join('')+(coarse?[['Move','Left joystick'],['Look','Swipe the scene'],['Run','Tap Run or push fully'],['Decoy','Tap Throw'],['Equipment','Headlamp & binoculars'],['Look from cover','Swipe or Watch seeker'],['Jump, crouch, use or tag','On-screen buttons'],['Voice','Enable mic, then hold Talk']]:[['Move','W A S D'],['Look','Mouse / ← →'],['Hold or toggle run','Shift / R'],['Crouch / jump','C / Space'],['Throw decoy','G'],['Headlamp / binoculars','L / Z'],['Watch seeker in cover','P or drag'],['Open, hide or inspect','F'],['Tag / map','E / M'],['Room chat / hold to talk','T / V'],['Camera / menu','B / Esc']]).map(([a,b])=>'<div class="keyrow">'+a+'<kbd>'+b+'</kbd></div>').join('')+btn('Got it',during?'pause':'close',null,'glass'))}
const journalButton=()=>btn('Trail journal & friends','journal','compass','glass');
function journal(){
 panel('journal',x('journal-back')+title('Trail journal','PROGRESS & FRIENDS')+career.html(s,self())+btn('Done','journal-back',null,'glass'))
}
async function shareFriend(i){
 const friend=career.friend(i);
 if(!friend||!room)return;
 if(navigator.share)try{
  await navigator.share({title:'Afterlight',text:friend+', join my Hide & Seek room '+room+'!',url:invite()});return
 }catch(e){if(e.name==='AbortError')return}
 await copy()
}
function replayButton(){return replay.ready?btn('Watch replay','replay','play','glass'):''}
function showReplay(){
 if(!replay.ready)return back();
 panel('replay',x('back')+title('Round replay','FINAL MOMENTS')+'<canvas id="clip22" aria-label="Last moments of play"></canvas><p class="muted">Your view · Silent loop · Up to five seconds</p>'+btn('Back','back',null,'glass'));
 replay.play($('#clip22'))
}
function invite(code=room){let u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',code);return u.href}
async function copy(){try{await navigator.clipboard.writeText(invite());toast('Invite link copied. Send it to your friends.')}catch{panel('copy',x('back')+title('Invite friends','ROOM '+esc(room))+'<p>Copy this link and send it to your group.</p><input type="text" readonly id="share" value="'+esc(invite())+'">'+btn('Back to game','back',null,'glass'),'#share');$('#share')?.select()}}
function roster(end=false){return '<ul class="roster">'+s.people.map(v=>'<li>'+ic(v.id===s.seeker&&end?'eye':'person',18)+'<span>'+esc(v.name)+(v.id===self()&&v.name!=='You'?' (you)':'')+'</span><em>'+(end?isHunter(s,v)?'SEEKER':v.found?'FOUND':s.result==='escaped'?'SAFE':s.result==='sealed'?'TRAPPED':'HIDDEN':v.id===s.host?'HOST':'')+'</em></li>').join('')+'</ul>'}
function lobby(){let n=s.people.length,h=s.host===self(),minimum=minPlayers(s.field?.mode);panel('lobby',x('leave-check')+title('Room lobby',nameOf(s.field?.venue||s.map).toUpperCase())+'<p>'+(modes[s.field?.mode]||'Classic')+' · '+minimum+'–20 players. Share the invitation code to play.</p><div class="roompin"><div><small>ROOM CODE</small><strong>'+esc(room)+'</strong></div><button class="smallbtn" data-a="copy">'+ic('link',16)+'Copy invite link</button></div><div class="row over"><span>PLAYERS</span><span>'+n+' / 20</span></div>'+roster()+rankings(s)+journalButton()+'<div class="lobby-tools"><button class="smallbtn" data-a="chat">'+ic('chat',16)+' Room chat</button><button class="smallbtn" data-a="wardrobe">'+ic('person',16)+' My hiker</button></div>'+(h?lightingHTML(s.light,true):'<p class="muted">Map lighting · '+esc(s.light)+'</p>')+(h?btn('Start round','start','play','primary',n<minimum):'')+'<p class="muted center">'+(n<minimum?'Waiting for '+(minimum-n)+' more player(s).':h?'The seeker changes each round.':'Waiting for the host to start.')+'</p><p class="error center" id="error" role="alert">'+esc(sync)+'</p>')}
function end(){const h=seekerWon(s.result)?(s.people.filter(v=>isHunter(s,v)).length>1?'Seekers win':'Seeker wins'):s.result==='time'||s.result==='escaped'?'Hiders win':'Round ended',n=s.people.filter(v=>!isHunter(s,v)).length,f=s.people.filter(v=>v.id!==s.seeker&&v.found).length;
panel('end',title(h,'ROUND '+String(s.round).padStart(2,'0')+' COMPLETE')+'<p>'+(s.result==='escaped'?'A hider reached the gold ring and won for the team.':s.result==='sealed'?'The exit closed before anyone escaped.':s.result==='found'?'Every hider was found before the clock ran out.':s.result==='time'?'Time is up. At least one hider stayed hidden.':s.result==='seeker-left'?'The seeker left the game.':'The room needs another player to keep playing.')+'</p><div class="roompin"><span>Hiders found</span><strong>'+f+' / '+n+'</strong></div>'+(earned?'<p class="xp-won">+'+earned+' XP · Level '+career.level()+'</p>':'')+replayButton()+(s.field?.bonus?'<p>Teamwork bonus · You both survived the secret meeting. +1 team point</p>':'')+roster(true)+rankings(s)+(ai?btn('Play again','again','play'):s.host===self()&&s.people.length>=(minPlayers(s.field.mode))?btn('Start next round','start','play'):'<p class="muted">'+(s.people.length<(minPlayers(s.field.mode))?'Invite a friend for the next round.':'Waiting for the host to start the next round.')+'</p>')+journalButton()+(!ai?btn('Room chat & voice','chat','chat','glass')+btn('Copy invite link','copy','link','glass'):'')+'<div class="center"><button class="txt" data-a="leave">Return to title</button></div>')}
function pause(){if(!playing())return;panel('pause',x('resume')+title(ai?'Game paused':'Round menu',ai?'SOLO PRACTICE':'ROOM '+esc(room))+'<p>'+(ai?'Your practice clock is paused.':'The round continues while this menu is open.')+'</p>'+btn('Resume round','resume','play')+replayButton()+videoSettings()+btn(s.map===HOUSE?'Floor plan':'Trail map','map','map','glass')+btn(touchMode?'Hide joystick':'Show joystick','joystick','person','glass')+btn(third?'Switch to first person':'Switch to third person','camera','eye','glass')+btn('How to play','help','help','glass')+journalButton()+(!ai?btn('Room chat & voice','chat','chat','glass')+btn('Copy invite link','copy','link','glass'):'')+btn(on?'Turn sound off':'Turn sound on','sound',on?'sound':'mute','glass')+'<div class="center"><button class="txt" data-a="leave-check">Leave game</button></div>')}
function leaveCheck(){panel('leave-check',title('Leave the game?')+'<p>'+(ai?'Your current practice round will end.':'You’ll give up your place in this room.')+'</p>'+btn('Stay in game','back','play')+btn('Leave game','leave','join','glass'))}
function back(){s?.phase==='lobby'?lobby():s?.phase==='ended'?end():pause()}
function toggleSound(){on=noise(!on);save('afterlight-audio',on?'on':'off');let b=$('.audio');b.innerHTML=ic(on?'sound':'mute',19)+'<span>Sound '+(on?'on':'off')+'</span>';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label','Turn sound '+(on?'off':'on'));if(modal==='pause')pause()}
let audioPref=read('afterlight-audio')!=='off';document.addEventListener('pointerdown',e=>{if(audioPref&&!e.target.closest('[data-a="sound"]'))toggleSound();audioPref=false},{once:true});
function loadScene(){
const map=s.map||'forest';
const locationKey=s.field?.venue||map,lite=quality==='lite',rendererKey=locationKey+(lite?'-lite':'');if(sceneMap!==rendererKey||sceneErr){lookEvents?.abort();hadLock=false;scene?.dispose?.();scene=null;promise=null;sceneErr=false;sceneMap=rendererKey;sceneTicket++}
const ticket=sceneTicket;
if(!promise){drawCost=frameCost=0}if(!promise)promise=import('/forest.js?v=100.1').then(async m=>{
 const [atlas,surfaces]=map===HOUSE?await warmMansion():[];
 if(ticket!==sceneTicket)return;
 mirror?.dispose();mirror=m.mirrorModel();scene=map===HOUSE?m.houseRenderer($('#view'),atlas,locationKey,surfaces,lite):m.renderer($('#view'),locationKey,lite);scene.canvas.tabIndex=0;scene.canvas.setAttribute('aria-label','3D game. Drag to look. Use the keyboard or joystick to move.');bindLook();hKey=''}).catch(e=>{sceneErr=true;hKey='';console.warn('Map could not load',e);toast('The map did not load. Leave the game and try again.')});return promise}
let touchMode=coarse||read('afterlight-touch')==='on';function controls(){stick?.dispose();stick=null;field.classList.toggle('coarse',touchMode);document.body.classList.toggle('touchfield',touchMode);if(!touchMode){touchUI.replaceChildren();return}touchUI.innerHTML='<div id="stick" role="group" aria-label="Movement joystick"><span id="knob"></span></div><div class="touchactions"><button class="touchkey" data-a="jump" aria-label="Jump">'+ic('jump',21)+'</button><button class="touchkey" data-a="crouch" aria-label="Crouch" aria-pressed="'+!!p.crouch+'">'+ic('crouch',23)+'</button>'+(seeker()?'<button class="touchkey tag" data-a="tag" aria-label="Tag nearby hider">'+ic('target',26)+'</button>':'')+'</div>';let base=$('#stick'),knob=$('#knob');
stick=bindStick(base,knob,(x,y)=>{if(x!==joyX||y!==joyY){advanceMovement();joyX=x;joyY=y}})}
function renderHud(){if(!playing())return;
if(cover!==(p.slot||'')){previousStep=null;cover=p.slot||'';coverSince=performance.now();p.peek=p.tilt=0;follow=true;zoom=lamp=sprint=false;lastSeen=false}
weatherLayer.hidden=seeker()&&s.phase==='hide';if(caught())zoom=lamp=sprint=false;let blind=seeker()&&s.phase==='hide',found=s.people.filter(v=>v.id!==s.seeker&&v.found).length,total=s.people.filter(v=>!isHunter(s,v)).length,role=caught()?'Spectating':seeker()?'Seeker':'Hider',key=[s.phase,s.round,found,total,role,sync,!!s.decoyUsed,throwing,!!scene,sceneErr,p.slot||'',radioOpen].join('|');
if(key!==hKey){hKey=key;clockText='';hud.innerHTML=(showMini&&!blind?'<button type="button" class="minimap" data-a="map" aria-label="Open navigation map" title="Open map (M)"><canvas id="radar" width="320" height="320" aria-hidden="true"></canvas><span hidden></span></button>':'')+(showFPS&&!blind?'<output id="fps">'+(lastRate?lastRate+' FPS':'FPS')+'</output>':'')+(blind?'<div class="blind">'+ic('eye',32)+'<small style="margin-top:14px;color:var(--amber)">YOU ARE THE SEEKER</small><h2>Count to '+(ai?'eight':'25')+'</h2><p>Give the hiders time to find cover.</p><b id="count"></b>'+(ai?'<button class="smallbtn" data-a="skip">Start seeking now</button>':'')+'</div>':(p.slot?'<div class="hide-vignette '+(hidingAt(p.slot)?.kind==='tent'?'':'slats')+'"></div>':'')+'<div class="cross"></div><button type="button" class="targettip" data-a="tag" id="tip" disabled>'+(!scene?(sceneErr?'Map unavailable':'Loading map…'):'')+'</button>')+(!blind&&!caught()?gearHTML():'')+'<div class="hudtop"><div class="plate"><small>'+(s.field?.mode===lastMode?'LAST LIGHT':ai?'SOLO PRACTICE':'ROOM '+esc(room))+' · '+role.toUpperCase()+'</small><b>'+(s.field?.mode===lastMode&&!blind?'<span id="escape-guide"><i hidden></i><span>Find cover</span></span>':caught()?'Spectating '+esc(watch()?.name||'seeker'):p.slot?'Inside '+esc(hidingAt(p.slot)?.name||'cover'):s.phase==='hide'?seeker()?'Hiders are moving':'Find a hiding place':seeker()?'Find the hiders':'Stay hidden')+'</b></div><div class="roll"><div class="clock">'+ic('clock',17)+'<span id="time"></span></div>'+(!ai?'<button class="iconbtn" data-a="chat" aria-label="Room chat and voice">'+ic('chat',17)+'</button>':'')+'<button class="iconbtn" data-a="pause" aria-label="Round menu">'+ic('pause',19)+'</button></div></div><div class="hudbase"><div class="plate"><span id="bearing">N</span> &nbsp;·&nbsp; '+found+' / '+total+' found'+(sync?' · Reconnecting…':'')+'</div>'+(!blind?'<div class="roll">'+(ai&&seeker()?'<button class="smallbtn" data-a="hint">'+ic('compass',15)+'Hint</button>':'')+'<div class="plate keyhint">'+(seeker()?'E tag · F inspect':'Space jump · F hide')+'</div></div>':'')+'</div>'+(!blind&&!caught()?'<button class="usebtn" id="use-now" hidden data-a="use"></button>':'')+(caught()?'<button class="usebtn" data-a="watch">Watch next player</button>':'');touchUI.hidden=blind||caught()||!!p.slot;if(touchUI.hidden)stick?.reset();else if(!touchUI.firstChild&&touchMode)controls();
$('#touch [data-a="crouch"]')?.setAttribute('aria-pressed',String(!!wantLow))}
let sec=Math.max(0,Math.ceil(((s.phase==='hide'?s.hideUntil:s.endAt)-clock())/1000)),str=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');if(str!==clockText){clockText=str;if($('#time'))$('#time').textContent=str;if($('#count'))$('#count').textContent=String(sec)}}
function update(v,force=false){s=v;if(auth&&$('#active-map').textContent!==nameOf(v.field?.venue||v.map))paintHome(v.field?.venue||v.map);
skySound(v.map===HOUSE?'house':v.light||lighting);if(lastDoors!==null&&playing()&&v.doors!==lastDoors){const soundDoors=doorShapes(v.doors,p.x);for(let i=0;i<soundDoors.length;i++)if(((v.doors^lastDoors)>>i)&1){let c=soundDoors[i];doorSound(!!(v.doors&(1<<i)),c.x,c.z,p)}}lastDoors=v.doors??allOpen;if(!s)return;let key=v.host+v.round+(v.light||'')+v.people.map(p=>p.id+(p.found?'*':'')).join(','),before=lastPhase;
if(playing()){if(force||lastRound!==v.round){lastFrame=performance.now();nav.reset();replay.reset();earned=0;let pp=who(self());if(pp&&Number.isFinite(pp.x)){p={...resetMotion(pp.x,pp.z),...pp,pitch:0,bob:0,appearance:pp.appearance||appearance};seq=pp.ack||0;queue=[];acc=0;jumpEdge=false;wantLow=!!pp.crouch;watchId=null}fieldHeard.clear();seenDecoys.clear();slideView=null;lastRound=v.round;hKey='';sprint=lamp=zoom=false;cover='';remoteMotion.clear();hide();home.hidden=true;field.hidden=false;controls();loadScene();if(!seeker())toast(routeNames[s.field?.venue]?nameOf(s.field.venue)+' · '+venues[s.field.venue][2]:s.map===HOUSE?'Hide in any room. North stairs lead to floor 2.':'Find cover before the count ends.')}else if(!ai){const pp=who(self());if(pp&&Number.isFinite(pp.x)){const changed=!!pp.hunter!==!!p.hunter||!!pp.found!==!!p.found;reconcile(pp);if(changed){controls();hKey='';if(pp.hunter)toast('Copycat! You are now the second seeker.')}}}
if(caught())replay.freeze();
else if(replay.frozen){replay.reset();if(modal==='replay')hide()}
if(before==='hide'&&s.phase==='seek'){bell();toast(seeker()?'Time to seek. Find the hiders.':'The seeker is on the move.')}consumeDecoys();renderHud()}
else if(s.phase==='lobby'){field.hidden=true;home.hidden=false;if(force||before!=='lobby'||key!==oldRoster&&modal==='lobby')lobby()}
else if(s.phase==='ended'){fieldAmbience({});if(force||before!=='ended'||key!==oldRoster&&modal==='end'){if(before!=='ended'){
 bell();replay.freeze();
 if(lastRound===s.round)earned=career.award(s,seeker())
}cleanKeys();field.hidden=true;home.hidden=false;end()}}
oldRoster=key;lastPhase=v.phase;refreshRadio()}
function showExit(viewer){
 const box=$('#escape-guide');
 if(!box)return;
 const now=clock(),goal=openExit(s,now),arrow=box.firstElementChild;
 let label=s.phase==='hide'?(p.slot?'In cover':'Find cover'):'Exit opens in '+Math.max(0,Math.ceil((s.endAt-windowMs-now)/1000))+'s';
 arrow.hidden=!goal;
 if(goal){
  if(lightCue!==s.field.since){lightCue=s.field.since;bell();toast(caught()?'Exit open':seeker()?'Defend the gold ring!':'Reach the gold ring!')}
  const hint=guidance(viewer,goal,viewer.slot?shelterView(viewer).yaw:viewer.yaw||0,caught()?'Exit':seeker()?'Defend':'Escape');
  arrow.style.transform='rotate('+hint.angle+'rad)';
  label=hint.label
 }
 if(box.lastElementChild.textContent!==label)box.lastElementChild.textContent=label
}
function startSolo(replay=false){measureAt=lastRate=frames=0;let n=replay?(ai?.s.round||0)+1:1;ai=solo(choice,n,chosen,practiceMode);ai.s.light=lighting;ai.s.people[0].appearance=appearance;const outfits=[{skin:1,hair:1,jacket:1,model:1,boots:2},{skin:3,hair:2,jacket:2,model:2,boots:3},{skin:2,hair:0,jacket:4}];ai.s.people.slice(1).forEach((v,i)=>{v.appearance=outfits[i%3];v.ground=true});gap=0;lastDoors=null;update(ai.s,true)}
function leave(local=false){cancelBuzzer();slideView=null;fieldAmbience({});field.classList.remove('power-out','gust');stick?.dispose();stick=null;if(auth)social.stop();closeRadio();queue=[];seq=0;lastDoors=null;wantLow=jumpEdge=false;watchId=null;let code=room,old=auth;gen++;clearTimeout(tid);if(code&&old&&!local)fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'leave',code,...old}),keepalive:true}).catch(()=>{});if(code)save('afterlight:'+code,null,true);
replay.reset();earned=0;room='';auth=s=ai=null;lastPhase=oldRoster=hKey=sync='';lastRound=-1;busy=tagging=interacting=travelling=false;hide();unLock();field.hidden=true;home.hidden=false;paintHome(chosen);skySound(lighting);hud.innerHTML=touchUI.innerHTML='';history.replaceState(null,'',location.pathname);if(sceneErr){promise=null;sceneErr=false}}
async function api(q){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),9000);try{const r=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),cache:'no-store',signal:ctl.signal});let v;try{v=await r.json()}catch{throw Error('The room server did not respond. Please try again.')}if(!r.ok)throw Object.assign(Error(v.error||'Could not sync this room.'),{status:r.status});return v}catch(e){if(e.name==='AbortError')throw Error('The room server took too long. Try again.');throw e}finally{clearTimeout(t)}}
function err(e){let a=$('#error');if(a)a.textContent=e.message;else toast(e.message)}
function applied(v){gap=v.now-Date.now();sync='';update(v);if(modal==='lobby'&&$('#error'))$('#error').textContent=''}
function expired(e){if(e.status===401||e.status===404){let c=room;leave(true);form('join',c);err(e);return true}return false}
const pose=()=>({lamp,x:p.x,z:p.z,yaw:p.yaw,crouch:p.crouch});
function poll(delay){clearTimeout(tid);if(!auth||ai)return;let G=gen;tid=setTimeout(async()=>{if(G!==gen||!auth)return;if(busy){poll(190);return}busy=true;try{let v=await api({action:'tick',code:room,...auth,round:s?.round,pos:pose(),inputs:queue.slice(0,180)});if(G===gen)applied(v)}catch(e){if(G===gen&&!expired(e)){sync=e.message;if(modal==='lobby')err(e);if(Date.now()-warn>1.2e4){toast('Connection interrupted. Rejoining the room…');warn=Date.now()}}}finally{if(G===gen){busy=false;poll(sync?1200:document.hidden?3300:playing()?(queue.length>15?15:165):840)}}},delay)}
async function command(a,extra={}){if(!auth)return;let G=gen,round=s.round,atTap={pos:pose(),inputs:queue.slice(0,180)};
clearTimeout(tid);while(busy&&G===gen)await new Promise(r=>setTimeout(r,25));
if(G!==gen||s?.round!==round)return;clearTimeout(tid);busy=true;
try{let v=await api({action:a,code:room,...auth,round,...atTap,...extra});if(G===gen){applied(v);if(v.message)toast(v.message);if(a==='tag')toast(v.tagged?'Found '+v.tagged+'!':'Get closer and face a visible hider.');return v}}catch(e){if(G===gen&&!expired(e))err(e)}finally{if(G===gen){busy=false;poll(360)}}}
async function submit(f){let k=modal,n=f.querySelector('#name').value.trim(),code=f.querySelector('#pin')?.value.trim().toUpperCase(),b=f.querySelector('[type=submit]'),G=gen;if(!n){err(Error('Enter a player name.'));return}b.disabled=true;b.textContent=k==='create'?'Creating…':'Joining…';try{let v=await api({action:k,name:n,code,appearance,map:chosen,mode:f.querySelector('#field-mode')?.value,light:f.querySelector('#lighting')?.value||lighting});if(gen!==G||k!==modal){api({action:'leave',code:v.code,...v.identity}).catch(()=>{});return}name=n;save('afterlight-name',n);room=v.code;auth=v.identity;save('afterlight:'+room,JSON.stringify(auth),true);history.replaceState(null,'',invite());applied(v);social.start();poll(350)}catch(e){if(k===modal){err(e);b.disabled=false;b.textContent=k==='create'?'Create room':'Join room'}}}
async function restore(code){let old;try{old=JSON.parse(read('afterlight:'+code,true)||'null')}catch{}if(!old){form('join',code);return}let G=gen;room=code;panel('restore',title('Rejoining room','ROOM '+esc(code))+'<p>Checking your room…</p>');try{let v=await api({action:'resume',code,...old});if(G!==gen)return;auth=old;applied(v);social.start();poll(350)}catch(e){if(G!==gen)return;if(!expired(e))panel('restore',title('Connection interrupted')+'<p>'+esc(e.message)+'</p>'+btn('Retry','retry','link')+btn('Join again','rejoin',null,'glass'))}}
function crouch(){if(!playing()||caught()||modal)return;if(p.slot)return;wantLow=!wantLow;if(wantLow){sprint=false;hKey=''}$('#touch [data-a="crouch"]')?.setAttribute('aria-pressed',String(wantLow))}
async function tag(){if(!playing()||!seeker()||s.phase!=='seek'||modal||radioOpen||tagging||interacting||Date.now()-tagAt<420)return;tagAt=Date.now();
advanceMovement();const cover=actions(p,s.doors,s.round).find(v=>v.kind==='shelter');
if(cover&&!s.people.some(v=>!isHunter(s,v)&&!v.found&&Number.isFinite(v.x)&&taggable(p,v,s.doors)))return interact(cover);
if(ai){let n=ai.tag(p);if(n)bell();toast(n?'Found '+n+'!':'Get closer and face a visible hider.');update(ai.s)}else{tagging=true;try{await command('tag')}finally{tagging=false}}}
function look(dx,dy,rate){if(caught())return;if(zoom)rate*=.36;
if(p.slot){if(!dx&&!dy)return;if(follow){follow=false;hKey=''}p.peek=Math.max(-1.48,Math.min(1.48,(p.peek||0)-dx*rate));p.tilt=Math.max(-.48,Math.min(.60,(p.tilt||0)-dy*rate));return}p.yaw=(p.yaw-dx*rate)%(Math.PI*2);p.pitch=tiltInput(p.pitch||0,-dy*rate,scene?.engine==='Software',third,zoom)}
function bindLook(){
 lookEvents?.abort();lookEvents=new AbortController();
 const signal=lookEvents.signal,canvas=scene.canvas;
 const listen=(type,fn)=>document.addEventListener(type,fn,{signal});
 canvas.addEventListener('pointerdown',e=>{if(!playing()||modal||radioOpen||finger||seeker()&&s.phase==='hide')return;finger={id:e.pointerId,x:e.clientX,y:e.clientY};if(!touchMode&&e.pointerType==='mouse'&&!document.pointerLockElement&&canvas.requestPointerLock){try{canvas.requestPointerLock()?.catch?.(()=>{})}catch{}}try{canvas.setPointerCapture(e.pointerId)}catch{}canvas.focus({preventScroll:true})});canvas.addEventListener('pointermove',e=>{if(!finger||finger.id!==e.pointerId||document.pointerLockElement||modal)return;look(e.clientX-finger.x,e.clientY-finger.y,coarse?.0048:.0039);finger.x=e.clientX;finger.y=e.clientY});for(let ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(finger?.id===e.pointerId)finger=null});listen('mousemove',e=>{if(document.pointerLockElement===canvas&&playing()&&!modal)look(e.movementX,e.movementY,.0024)});listen('pointerlockchange',()=>{let was=hadLock;hadLock=document.pointerLockElement===canvas;if(was&&!hadLock&&!unlocking&&!modal&&playing())pause();unlocking=false;finger=null})}
function act(a,b){switch(a){
case 'journal':journal();break;
case 'journal-back':s?back():hide();break;
case 'add-room':career.add(s.people[+b.dataset.index]?.name);journal();break;
case 'add-friend':career.add($('#friend-name').value);journal();break;
case 'remove-friend':career.remove(+b.dataset.index);journal();break;
case 'invite-friend':shareFriend(+b.dataset.index);break;
case 'replay':showReplay();break;
case 'field-kit':openFieldKit();break;case 'field-refresh':useField('peek',viewTarget);break;case 'field-do':useField(b.dataset.intent,b.dataset.target);break;case 'decoy':toss();break;case 'switch-map':pickMap(nextVenue(chosen));break;case 'floor':showMap(Number(b.dataset.level));break;case 'zoom':case 'lamp':case 'follow':case 'sprint':gear(a);break;case 'joystick':touchMode=!touchMode;save('afterlight-touch',touchMode?'on':'off');controls();hKey='';pause();break;case 'wardrobe':closet();break;case 'style-back':wardReturn();break;case 'swatch':changeSwatch(b);break;case 'shot':
 for(const el of dlg.querySelectorAll('[data-shot]'))el.setAttribute('aria-pressed',String(el===b));
 preview?.focus(b.dataset.shot);break;
 case 'rotate':preview?.turn(.72);break;case 'clear-pin':nav.pin=null;hide();toast('Waypoint cleared');break;case 'map':showMap();break;case 'jump':if(playing()&&!p.slot&&!modal&&!caught()){jumpEdge=true;wantLow=false}break;case 'camera':third=!third;save('afterlight-camera',third?'third':'first');if(modal==='pause')pause();else toast(third?'Third-person camera':'First-person camera');break;case 'use':interact();break;case 'watch':switchWatch();break;case 'chat':if(auth){radioOpen?closeRadio():openRadio()}break;case 'voice':if(auth)social.arm();break;case 'create':case 'join':form(a);break;case 'close':case 'resume':hide();break;case 'help':help();break;case 'solo':role();break;case 'pick-seek':case 'pick-hide':choice=a.slice(5);role();dlg.querySelector('[data-a="'+a+'"]')?.focus();break;case 'begin-solo':startSolo();break;case 'again':startSolo(true);break;case 'skip':if(ai){ai.begin();update(ai.s)}break;case 'sound':toggleSound();break;case 'copy':copy();break;case 'pause':pause();break;case 'start':command('start');break;case 'back':back();break;case 'leave-check':leaveCheck();break;case 'leave':leave();break;case 'tag':tag();break;case 'crouch':crouch();break;case 'hint':if(ai)toast(ai.hint(p));break;case 'retry':restore(room);break;case 'rejoin':{let c=room;leave(true);form('join',c);break}}}
// Keep the two-tap keyboard option alongside a continuous touch hold.
function cancelBuzzer(){if(rescueTouch){clearTimeout(rescueTouch.timer);rescueTouch=null}}
document.addEventListener('pointerdown',e=>{
 if(e.target.closest?.('#use-now')&&nearAct?.action==='hold'&&!modal){
  const target=nearAct.id,session=gen;cancelBuzzer();
  useField('hold',target);
  rescueTouch={pointer:e.pointerId,timer:setTimeout(()=>{if(session===gen&&playing()&&chooseAction()?.action==='release')useField('release',target)},2350)}
 }
});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,e=>{if(rescueTouch?.pointer===e.pointerId)cancelBuzzer()});
window.addEventListener('blur',cancelBuzzer);
document.addEventListener('click',e=>{let b=e.target.closest?.('[data-a]');if(b&&!b.disabled)act(b.dataset.a,b);else if(e.target===veil&&['create','join','help','role'].includes(modal))hide()});document.addEventListener('submit',e=>{if(e.target.id==='entry'){e.preventDefault();submit(e.target)}});
document.addEventListener('keydown',e=>{if(radioOpen){if(e.code==='Escape'){e.preventDefault();closeRadio();return}if(e.target.closest?.('#radio')&&e.target.tagName==='INPUT')return;if(e.code==='KeyV'&&!e.repeat)social.talk(true);if(!e.target.closest?.('#radio'))return}if(e.key==='Tab'&&modal&&!radioOpen){let a=[...dlg.querySelectorAll('button:not([disabled]),input,select')];if(a.length){if(e.shiftKey&&(document.activeElement===a[0]||document.activeElement?.tagName==='H2')){a.at(-1).focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){a[0].focus();e.preventDefault()}}return}if(modal==='map'&&e.code==='KeyM'&&!e.repeat){hide();return}if(e.code==='Escape'){if(modal){if(modal==='journal')s?back():hide();else if(modal==='replay')back();else if(modal==='wardrobe')wardReturn();else if(modal==='map')hide();else if(['join','create','role','help','pause','field-kit','field-view'].includes(modal))hide();else if(modal==='round-help')pause();else if(['leave-check','copy'].includes(modal))back();else if(modal==='lobby')leaveCheck()}else if(playing())pause();return}
if(!playing()||modal||radioOpen||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)toss();return}if(['KeyR','KeyL','KeyZ','KeyP'].includes(e.code)){e.preventDefault();if(!e.repeat)gear(({KeyR:'sprint',KeyL:'lamp',KeyZ:'zoom',KeyP:'follow'})[e.code]);return}if(['Space','KeyF','KeyT','KeyV','KeyB','KeyM'].includes(e.code)){e.preventDefault();if(!e.repeat){if(e.code==='Space')act('jump');if(e.code==='KeyF')interact();if(e.code==='KeyT'&&auth)openRadio();if(e.code==='KeyV'&&auth){if(social.state().armed)social.talk(true);else toast('Open Room chat to enable proximity voice.')}if(e.code==='KeyB')act('camera');if(e.code==='KeyM')showMap()}return}if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyC','KeyE','KeyH','ShiftLeft','ShiftRight'].includes(e.code)){if(!e.repeat)advanceMovement();keys.add(e.code);e.preventDefault();if(!e.repeat){if(e.code==='KeyC')crouch();if(e.code==='KeyE')tag();if(e.code==='KeyH'&&ai&&seeker())toast(ai.hint(p))}}});
document.addEventListener('visibilitychange',()=>{lastMotion=performance.now();if(document.hidden){cleanKeys();if(ai&&playing()&&!modal)pause()}else if(auth&&!busy)poll(0)});document.addEventListener('keyup',e=>{if(keys.has(e.code))advanceMovement();keys.delete(e.code);if(e.code==='KeyV')social.talk(false)});window.addEventListener('blur',()=>{cleanKeys();social.talk(false)});
function reconcile(pp){
if(s.map===HOUSE&&level(pp.x)!==level(p.x)||s.field?.venue==='kerala'&&Math.hypot(pp.x-p.x,pp.z-p.z)>16&&pp.ack>=seq-5){
 arrive();queue=[];seq=pp.ack||0;
 p={...pp,pitch:0,bob:0,appearance:pp.appearance||appearance};return
}
const mask=s.doors??allOpen,slotChange=(pp.slot||'')!==(p.slot||''),oldYaw=p.yaw,oldPitch=p.pitch;
if(slotChange||pp.found&&!p.found||pp.ack>seq){previousStep=null;queue=[];seq=pp.ack||0;acc=0;wantLow=!!pp.crouch;hKey=''}else queue=queue.filter(e=>e[0]>(pp.ack||0));
let orig={...p,...pp,yaw:oldYaw,pitch:oldPitch,appearance:pp.appearance||appearance};for(let a of queue)if(!orig.slot&&!orig.found)motion(orig,a,mask,s.round);p=orig}
function watch(){let list=s?.people.filter(v=>v.id!==self()&&!v.found&&!v.slot&&Number.isFinite(v.x))||[];return list.find(v=>v.id===watchId)||list.find(v=>v.id===s?.seeker)||list[0]}
function switchWatch(){let list=s?.people.filter(v=>v.id!==self()&&!v.found&&!v.slot&&Number.isFinite(v.x))||[];if(!list.length)return;let n=list.findIndex(v=>v.id===watch()?.id);watchId=list[(n+1)%list.length].id;hKey='';renderHud()}
const mapViewer=()=>caught()?(watch()||p):p;
const mapYaw=v=>v.slot?shelterView(v)?.yaw??v.yaw??0:v.yaw||0;
let chartFloor=-1;
function showMap(f){
 if(!playing())return;
 const viewer=mapViewer(),pose={...viewer,yaw:mapYaw(viewer)},inside=s.map===HOUSE;
 chartFloor=inside?f??level(pose.x):-1;
 const loc=s.field?.venue||s.map;
 const marks=chartMarks(pose,chartFloor,loc,nav.pin,openExit(s,clock()));
 const chart=inside?plan(pose,chartFloor,loc,marks):mapSVG(pose,marks);
 panel('map',x('resume')+title(inside?'Floor plan':'Trail map',nameOf(loc).toUpperCase())+
 '<p class="nav-help">Tap the map to set a private waypoint and return to play. The white arrow shows your direction.</p>'+
 chart+(!inside?'<p class="muted">Amber triangles mark hollow pines.</p>':'')+
 (nav.pin?btn('Clear waypoint','clear-pin','map','glass'):'')+btn('Back to round','resume','play','glass'))
}
dlg.addEventListener('click',e=>{
 if(modal!=='map'||!playing())return;
 const svg=e.target.closest?.('.chartmap,.floorplan');
 if(!svg)return;
 const matrix=svg.getScreenCTM();
 if(!matrix)return;
 const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
 const point=dropPin(q.x,q.y,chartFloor,s.doors,s.round);
 if(!point){toast('Choose a spot on the map.');return}
 nav.pin=point;hide();toast('Follow the blue marker')
});
function dropPreview(){wardReady++;preview?.dispose?.();preview=null}
async function closet(){wardBack=playing()?'pause':s?.phase==='lobby'?'lobby':s?.phase==='ended'?'end':'';panel('wardrobe',x('style-back')+title('My hiker','CHARACTER CUSTOMIZATION')+'<p>Drag to turn your hiker. Choose a view to see the details.</p>'+wardrobeHTML(appearance,career.level())+btn('Save hiker','style-back','person'));let ticket=++wardReady;try{let m=await import('/forest.js?v=100.1');if(ticket===wardReady&&modal==='wardrobe'){preview?.dispose?.();preview=m.characterPreview($('#showcase'),appearance)}}catch{}}
function changeSwatch(b){if(!b||modal!=='wardrobe')return;appearance=style({...appearance,[b.dataset.key]:Number(b.dataset.val)});save('afterlight-look',JSON.stringify(appearance));swatches(appearance);if(preview)preview.setAppearance(appearance);else if($('#showcase'))$('#showcase').innerHTML=hikerSVG(appearance);p.appearance=appearance;if(ai)ai.s.people[0].appearance=appearance}
function wardReturn(){if(auth)command('appearance',{appearance});if(wardBack==='pause')pause();else if(wardBack==='lobby')lobby();else if(wardBack==='end')end();else hide()}
document.addEventListener('change',e=>{if(e.target.id==='quality'){
 const wasLite=quality==='lite';
 quality=qualityName(e.target.value,coarse);save('afterlight-graphics',quality);
 if(wasLite!==(quality==='lite')&&playing())loadScene();
 measureAt=lastRate=0;hKey='';return
}
if(e.target.dataset.pick&&modal==='wardrobe')changeSwatch({dataset:{key:e.target.dataset.pick,val:e.target.value}});
if(e.target.id==='shoulder-view'){
 shoulderSide=e.target.value;save('afterlight-shoulder',shoulderSide);return
}
if(e.target.id==='mini-control'){
 showMini=e.target.checked;save('afterlight-minimap',showMini?'on':'off');hKey='';return
}
if(e.target.id==='fps-control'){
 showFPS=e.target.checked;save('afterlight-fps',showFPS?'on':'off');measureAt=lastRate=0;hKey='';return
}
if(e.target.id==='field-mode'&&modal==='role')practiceMode=e.target.value;
if(e.target.id==='map-choice')pickMap(e.target.value);if(e.target.id==='lighting'){const light=e.target.value==='day'?'day':'night';lighting=light;if(baseMap(chosen)!==HOUSE)warmForest(chosen);save('afterlight-light',light);if(e.target.dataset.light==='room'&&auth)command('light',{light})}});
function openRadio(){if(!auth)return;radioOpen=true;cleanKeys();unLock();radio.innerHTML=radioHTML();radio.hidden=false;if(modal)dlg.inert=true;refreshRadio();if(!coarse)$('#message')?.focus({preventScroll:true})}
function closeRadio(){radioOpen=false;radio.hidden=true;dlg.inert=false;social.talk(false);cleanKeys();seenMsg=social.state().after;refreshRadio()}
function refreshRadio(){if(!radio||!dock)return;let st=social.state();const live=!!auth&&!!room;dock.hidden=!live||!playing()||!st.armed||!!modal||radioOpen;if(!dock.hidden){if(!dock.firstChild)dock.innerHTML='<button class="smallbtn voice-hold" data-ptt aria-label="Hold to talk">'+ic('mic',16)+' Hold Talk</button>';dock.querySelector('button')?.classList.toggle('active',st.talking)}else if(!live)dock.innerHTML='';
for(let el of document.querySelectorAll('[data-ptt]')){
 el.style.setProperty('--mic-level',Math.round(st.level*100)+'%');
 el.setAttribute('aria-pressed',String(st.talking));
 }
 if(!dock.hidden){let b=dock.querySelector('button');let label=st.err?'Voice issue':st.quiet?'Mic quiet':st.talking?'Talking':st.talkers.length?'Hearing '+st.talkers[0]:'Hold Talk';
 if(b&&b.dataset.label!==label){b.dataset.label=label;b.innerHTML=ic('mic',16)+' '+esc(label)}}
 if(!live){radio.hidden=true;radioOpen=false;return}if(!radioOpen)return;renderMessages(st,$('#log'));let mic=$('#mic');if(mic){mic.disabled=st.arming;mic.innerHTML=ic('mic',16)+(st.arming?'Requesting mic…':st.armed?'Disable voice':'Enable voice & mic')}
let b=radio.querySelector('[data-ptt]');if(b){b.disabled=!st.armed;b.classList.toggle('active',st.talking);b.textContent=st.talking?'Transmitting…':'Hold to talk'}
if($('#audience'))$('#audience').textContent=playing()&&caught()?'SPECTATOR CHAT · SPECTATOR VOICE':'ROOM TEXT · NEARBY VOICE';
if($('#radio-state'))$('#radio-state').textContent=st.err||(st.quiet?'No speech detected. Check your microphone.':st.talking?'Speaking · release to mute.':st.talkers.length?'Speaking · '+st.talkers.slice(0,3).join(', '):st.armed?'Listening nearby · mic off until you hold Talk.':'Voice is off. Text chat is available.');seenMsg=st.after}
document.addEventListener('submit',async e=>{if(e.target.id!=='chat-form')return;e.preventDefault();let input=$('#message'),body=input?.value.trim();if(!body)return;let b=e.target.querySelector('button');b.disabled=true;try{await social.send(body);if(input?.value.trim()===body)input.value='';if($('#chat-error'))$('#chat-error').textContent=''}catch(err){if($('#chat-error'))$('#chat-error').textContent=err.message}finally{b.disabled=false}});
let voicePointer=null;
document.addEventListener('pointerdown',e=>{let b=e.target.closest?.('[data-ptt]');if(b&&!b.disabled&&voicePointer===null){e.preventDefault();voicePointer=e.pointerId;try{b.setPointerCapture?.(e.pointerId)}catch{}social.talk(true)}});
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('[data-ptt]'))e.preventDefault()});
window.addEventListener('blur',()=>{voicePointer=null;social.talk(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)voicePointer=null});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{if(voicePointer===e.pointerId){voicePointer=null;social.talk(false)}});
function chooseAction(){
 if(!playing()||caught()||seeker()&&s.phase==='hide')return null;
 const nearby=actions(p,s.doors??allOpen,s.round);
 if(s.field)nearby.push(...fieldActions(s,s.field,myFieldPlayer(),clock()).filter(a=>a.action!=='cover'));
 return nearby.sort((a,b)=>a.d-b.d||(a.action==='ride'?-1:b.action==='ride'?1:0))[0]
}
let interacting=false,travelling=false,usedAt=0;
async function interact(selected=null){
 if(!playing()||modal||radioOpen||caught()||interacting||tagging||seeker()&&s.phase!=='seek'||Date.now()-usedAt<300)return;
 advanceMovement();const a=selected||chooseAction();if(a?.action==='release'&&clock()-(s.field?.members[self()]?.hold||0)<1800)return;if(!a){toast('Move close to a door or the front of a hiding place.');return}usedAt=Date.now();if(a.kind==='field'){await useField(a.action,a.id);return}
if(!ai){
 interacting=true;travelling=a.kind==='stairs';const game=gen;
 try{await command('use',{target:a.id,expectedSlot:p.slot||''})}
 finally{if(game===gen){interacting=travelling=false;lastMotion=performance.now()}}
 return
}
if(a.kind==='stairs'){
 const spot=landing(a);
 arrive();
 Object.assign(p,spot,resetMotion(spot.x,spot.z),{face:spot.yaw,pitch:0,crouch:false});
 Object.assign(ai.s.people[0],p);toast('Floor '+(a.to+1));return
}
if(a.kind==='door'){let mask=s.doors^(1<<Number(a.id)),door=doorShapes(mask,p.x)[Number(a.id)];if([p,...s.people.slice(1)].some(v=>!v.slot&&!v.found&&overlap(door,v.x,v.z,.31))){toast('Someone is in the doorway.');return}s.doors=mask;update(s);toast(mask&(1<<Number(a.id))?'Door opened.':'Door closed.')}
else{let target=hidingAt(a.id),me=ai.s.people[0];if(a.kind==='exit'){const e=exitSpot(target,s.doors);Object.assign(p,e,resetMotion(e.x,e.z),{slot:'',crouch:false,appearance});me.slot='';wantLow=false;toast('You left the hiding place.')}
else if(seeker()){let h=s.people.find(v=>(v.slot===target.id||'alt-'+v.slot===target.id||v.slot==='alt-'+target.id)&&!v.found);if(h){h.found=true;h.slot='';bell();toast('Found '+h.name+'!');if(s.people.filter(v=>v.id!==self()).every(v=>v.found)){s.phase='ended';s.result='found'}}else toast('No one is hiding here.')}
else{Object.assign(p,{x:target.x,z:target.z,y:0,vy:0,vx:0,vz:0,slot:target.id,crouch:true});me.slot=target.id;wantLow=true;toast('Hiding in '+target.name.toLowerCase()+'.')}hKey='';update(s)}}
// Sample input independently of display refresh. Finish a held drag before
// clearing its direction, even when the device missed the previous frame.
let lastMotion=performance.now();
function advanceMovement(){
const now=performance.now(),dt=Math.min(.5,Math.max(0,(now-lastMotion)/1000));lastMotion=now;
if(!playing()||document.hidden)return;
const blind=seeker()&&s.phase==='hide',stillMenu=!!modal||radioOpen;
if(!blind&&!caught()&&!p.slot&&(!ai||!modal)&&!travelling){let fw=stillMenu?0:(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+joyY,sd=stillMenu?0:(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+joyX;
if(!stillMenu)p.yaw+=((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0))*dt*1.9;
let run=!stillMenu&&(sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(joyX,joyY)>.9),[ix,iz]=movementVector(fw,sd,p.yaw);acc=Math.min(.55,acc+dt);
while(acc>=DT){acc-=DT;if(!ai&&queue.length>=300)break;
if(!ix&&!iz&&!jumpEdge&&p.ground&&!p.vx&&!p.vz&&wantLow===!!p.crouch){previousStep=null;acc=0;break}
let a=[++seq,ix,iz,(wantLow?1:0)|(run?2:0)|(jumpEdge?4:0)];jumpEdge=false;let was=p.ground;
previousStep={x:p.x,z:p.z,y:p.y,ack:p.ack,crouch:p.crouch};
motion(p,a,s.doors??allOpen,s.round);if(was===false&&p.ground)land(p.x,p.z);if(!ai)queue.push(a)}
let v=Math.hypot(p.vx||0,p.vz||0);walkTime+=dt*stride(v,p.crouch)*Math.min(1,v/.85)*Math.PI*2;p.gait=walkTime;p.bob=p.ground?Math.sin(walkTime)*(p.crouch?.008:.024)*Math.min(1,v):0;if(p.ground&&!stillMenu)step(v,p.crouch,p.x,p.z);if(!indoor(p.x)&&(Math.abs(p.x)>LIMIT-.75||Math.abs(p.z)>LIMIT-.75)&&Date.now()-warn>4800){warn=Date.now();toast('The fence marks the map boundary.')}}else {acc=0;jumpEdge=false}
}
setInterval(()=>{if(playing()&&!document.hidden&&performance.now()-lastMotion>=32)advanceMovement()},34);
function frame(t){const started=performance.now();let real=Math.max(0,(t-lastFrame)/1000),dt=Math.min(.095,real);lastFrame=t;if(!playing())return;let blind=seeker()&&s.phase==='hide',stillMenu=!!modal||radioOpen;
advanceMovement();
if(ai){if(modal||!scene){if(s.phase==='hide')s.hideUntil+=real*1000;s.endAt+=real*1000;s.now=Date.now()}else{
 const elapsed=Math.min(.4,real),steps=Math.max(1,Math.ceil(elapsed/.07));
 for(let i=0;i<steps&&playing();i++)ai.advance(elapsed/steps,{...p,lamp});Object.assign(ai.s.people[0],{y:p.y,slot:p.slot||'',ground:p.ground,vx:p.vx,vz:p.vz,appearance});}if(ai.s.phase!==lastPhase){update(ai.s);if(!playing())return}}
renderHud();let viewer=caught()?watch():p;if(!viewer||!Number.isFinite(viewer.x))viewer=p;if(!viewer.id)viewer={...viewer,id:self()};let others=s.people.filter(v=>v.id!==viewer.id&&v.id!==self());if(!ai)others=otherHikers(remoteMotion,others,dt,t,s.doors);
if(p.slot&&!caught()&&!modal&&!radioOpen){
 const dx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
 if(dx)look(dx,0,dt*1.9);
 lastSeen=!!(follow&&s.phase==='seek'&&followSeeker(p,others.find(v=>v.id===s.seeker),s.doors,dt));
 let label=$('#peeking'),txt=(lastSeen?'Watching seeker':follow?'Watching the opening':'Free look')+' · '+(coarse?'Swipe':'Drag')+' to look';
 if(label&&label.textContent!==txt)label.textContent=txt
}
if(scene&&!(seeker()&&s.phase==='hide')&&(!modal||!ai)){if(viewer.slot)viewer.coverAge=(t-coverSince)/1000;let display=viewer.id===self()?displayPose(viewer,previousStep,acc,s.doors):viewer;
if(third&&display.slot&&display.coverAge<.84&&viewer.id===self()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const h=hidingAt(display.slot);
 if(['branch','chassis','bed'].includes(h?.kind)){
  const climb=h.kind==='branch',u=Math.max(0,display.coverAge/.84),a=exitSpot(h,s.doors),angle=h.reverse?Math.PI:0;
  display={...display,slot:'',climb,crawl:!climb,crouch:!climb,x:a.x,z:a.z+(h.reverse?1:-1)*(climb?.23:.65)*u,
   y:climb?u*2.65:0,face:angle,yaw:angle,pitch:climb?.13:-.19,vx:0,vz:0}
 }
}
if(slideView&&viewer.id===self()){const f=Math.min(1,(t-slideView.at)/470),u=f*f*(3-2*f);display={...display,x:slideView.x+(display.x-slideView.x)*u,z:slideView.z+(display.z-slideView.z)*u,y:slideView.y+(display.y-slideView.y)*u};if(f===1)slideView=null}
const decoys=(s.decoys||[]).map(e=>flyingDecoy(e,e.start,clock())).filter(Boolean);
const fx=s.field?fieldVisuals(s,s.field,viewer,[...others,viewer],clock()):{list:[],tv:0,wind:0,dark:false};
weather(s,viewer,others,fx,clock(),dt);fieldAmbience(fx,viewer,s.field?.venue||s.map,s.doors);soundField(viewer);
field.classList.toggle('power-out',fx.dark);field.classList.toggle('gust',fx.wind>.35);
// Attach signals to the interpolated rig instead of drawing a floating hand.
const poses=new Map();
for(const o of fx.list){
 if(o.kind==='signal')poses.set(o.id.slice(6),{emote:['left','wait','wave','cheer'][o.angle]})
}
const props=fx.list.filter(o=>{
 if(o.kind==='signal')return false;
 if(o.kind!=='tarp')return true;
 const id=o.id.slice(4);
 if(poses.has(id)||id===String(display.id)&&(zoom||!(third||caught())))return false;
 poses.set(id,{tarp:true});return true
});
const dressed=v=>({...v,...poses.get(String(v.id)),appearance:{...v.appearance,wet:fx.wet}});
const options={wetness:fx.wetness,fieldProps:props,wind:fx.wind,decoys,quality:quality==='lite'?'smooth':quality,doors:s.doors??allOpen,light:s.light||lighting,third:third||caught(),zoom,lamp,reflection:mirror.paint};
options.sway=shoulder(display,dt,options,reduceView.matches);
const drawStart=performance.now();const shift=shoulderSide==='center'?0:(shoulderSide==='left'?-1:1)*Math.min(.63,.49*field.clientWidth/Math.max(1,field.clientHeight));
scene.draw({...dressed(display),shoulder:shift},others.map(dressed),dt,options);
if(showFPS)drawCost+=(performance.now()-drawStart-drawCost)*.28;
if(options.camera)reflections(weatherLayer,options.camera,display,options,scene.canvas);
if(!caught()&&viewer.id===self())replay.capture(t,scene.canvas,weatherLayer);
if(showFPS)frameCost+=(performance.now()-started-frameCost)*.28;frameMeter(t);otherSteps(others,p.slot?{...viewer,yaw:shelterView(p).yaw}:viewer)}social.setYaw(p.slot?shelterView(p).yaw:viewer.yaw);
if(t-lastUi>90){lastUi=t;
 const radar=showMini&&!blind&&!modal&&$('#radar');
 if(radar)nav.draw(radar,viewer,mapYaw(viewer),s,openExit(s,clock()));
 if(s.field?.mode===lastMode)showExit(viewer);nearAct=chooseAction();const b=$('#use-now');if(b){b.hidden=!nearAct;if(nearAct){let label=nearAct.kind==='shelter'?seeker()?'Inspect '+nearAct.label:nearAct.id.startsWith('under-')?'Crawl under bed':nearAct.id.startsWith('alt-pine')?'Climb pine':nearAct.id.startsWith('alt-')?'Crawl under wagon':'Hide in '+nearAct.label:nearAct.label;let h=(touchMode?'':'<span class="shortcut">F</span> ')+esc(label);if(b.dataset.label!==label){b.innerHTML=h;b.dataset.label=label}}}
let bearing=$('#bearing');if(bearing){let next=['N','NE','E','SE','S','SW','W','NW'][(Math.round(-(p.slot?shelterView(p).yaw:viewer.yaw||0)/(Math.PI/4))%8+8)%8]+' · '+(routeNames[s.field?.venue]?nameOf(s.field.venue):districtAt(viewer.x,viewer.z));if(bearing.textContent!==next)bearing.textContent=next}
let tip=$('#tip');if(tip&&scene&&!caught()&&!p.slot){let v=seeker()&&s.phase==='seek'&&s.people.find(v=>!isHunter(s,v)&&!v.found&&Number.isFinite(v.x)&&taggable(p,v,s.doors));let text=v?(touchMode?'Tap to tag ':'E to tag ')+v.name:'';if(tip.textContent!==text){tip.textContent=text;tip.disabled=!v}}if(t-voiceUi>800){voiceUi=t;refreshRadio()}}}

const present=renderClock(frame);
function displayFrame(){
 requestAnimationFrame(displayFrame);
 present(performance.now(),true,playing()&&!document.hidden)
}
requestAnimationFrame(displayFrame);
setInterval(()=>present(performance.now(),false,playing()&&!document.hidden&&!modal),36);
let code=new URLSearchParams(location.search).get('room');if(code)restore(code.toUpperCase().slice(0,6));
