// Small, self-contained views for the trail camera display and the serving hatch.
// Character data is limited to the game outfit, stance and travel direction.
const palettes={
 skin:['#edc6aa','#d6a282','#b88361','#965f43','#694333'],
 hair:['#322722','#694533','#322a27','#8d8276'],
 jacket:['#bd6f46','#466c56','#546f87','#a78747','#793f4f','#627270']
};
const colour=(key,index)=>palettes[key][Number.isInteger(index)?index:0]||palettes[key][0];

function hiker(photo,x,ground,scale){
 if(!photo)return '';
 const look=photo.appearance||{},low=!!photo.crouch;
 const sign=Math.sin(Number(photo.direction)||0)<0?-1:1;
 const coat=colour('jacket',look.jacket),skin=colour('skin',look.skin),hair=colour('hair',look.hair);
 const legs=low?'M-6-27l14 9-11 12m5-23 15 8-2 15':'M-6-40l-5 20-9 15m20-34 10 15 5 19';
 const boots=low?'M-3-4l8 1m9-1 8 1':'M-20-4l7 1m27-1 8 1';
 return `<g transform="translate(${x} ${ground}) scale(${scale})">
 <ellipse cx="0" cy="0" rx="28" ry="4" fill="#0d1510" opacity=".43"/>
 <g transform="scale(${sign} 1)" stroke-linejoin="round" stroke-linecap="round">
 <path d="${legs}" stroke="#363c36" stroke-width="9" fill="none"/><path d="${boots}" stroke="#392f24" stroke-width="6"/>
 <g transform="translate(${low?3:0} ${low?13:0}) rotate(${low?13:3} 0 -40)">
 <path d="M-9-66q4-7 14-2l4 14-4 16-16 1-2-11z" fill="${coat}" stroke="#293328" stroke-width="1.5"/>
 <path d="M-10-68q-11-2-12 7l-2 16 12 3 6-20z" fill="#515a42" stroke="#343a2c" stroke-width="2"/>
 <path d="m-22-54 11 3m-9 1 9 2" fill="none" stroke="#9a926d" stroke-width="1.4"/>
 <path d="M-5-68q3-1 3 4l-3 16" fill="none" stroke="#313a30" stroke-width="3"/>
 <path d="m2-68 1-7 7 1-2 8" fill="${skin}"/>
 <path d="M0-86q8-6 13 1l1 6 3 4-4 1-1 5-8-1-4-6z" fill="${skin}"/>
 <path d="M0-75q-5-4-4-10 1-9 11-8 7 1 8 9l-9-2-2 7z" fill="${hair}"/>
 <path d="m3-62 6 11 10 ${low?-4:-1}" fill="none" stroke="${coat}" stroke-width="7"/>
 <path d="m18 ${low?-55:-52} 4 1" stroke="${skin}" stroke-width="4"/>
 </g></g></g>`;
}

function spruce(x,y,h,shade){
 return `<g transform="translate(${x} ${y}) scale(${h/100})" fill="${shade}"><path d="M-1-97h2l1 95h-4z"/><path d="m0-100 6 18-3-2 10 16-6-2 11 16-8-2 15 17-12-3 16 18-16-3 19 14-19-1-10-4-6 2-14 3-15 1 15-13-10 3 11-14-8 1 13-15-9 3 12-17-7 2 11-16-6 1z"/></g>`;
}
const trees=(count,y,step,size,shade)=>Array.from({length:count},(_,i)=>spruce(i*step-6,y+(i*13)%18,size+(i*19)%41,shade)).join('');
const forestBack=`<defs>
 <linearGradient id="fv-sky" x2="0" y2="1"><stop stop-color="#667966"/><stop offset="1" stop-color="#b5b395"/></linearGradient>
 <linearGradient id="fv-trail" x2=".25" y2="1"><stop stop-color="#6e7056"/><stop offset="1" stop-color="#393e31"/></linearGradient>
 <pattern id="fv-lines" width="3" height="4" patternUnits="userSpaceOnUse"><path d="M0 3h3" stroke="#07100b" stroke-width=".6" opacity=".48"/></pattern>
 </defs><path fill="url(#fv-sky)" d="M0 0h400v216H0z"/>
 <path d="M0 65 35 44 79 55 111 35 174 50 221 27 250 41 296 21 323 39 357 30 400 51v83H0z" fill="#71816f"/>
 ${trees(21,121,20,43,'#637461')}${trees(15,141,30,65,'#435845')}
 <path d="M0 129q89 4 154-12 74 20 130 5 65-12 116-12v106H0z" fill="#45543e"/>
 <path d="M171 126q48 10 38 17-66 20-127 73h266q-59-34-108-54-37-12 12-27l44-11-39-1-37 10z" fill="url(#fv-trail)"/>
 <path d="m95 198 18-10 6 1m36-12 14-3m73 3 12 2m-67 23 17-4m61-9 8 2" fill="none" stroke="#8c8a70" opacity=".65"/>
 ${spruce(22,168,159,'#283b2f')}${spruce(366,155,167,'#2a3b2e')}${spruce(306,130,91,'#344935')}
 <path d="m56 178 30-17 6 2-27 19z" fill="#67664c"/><path d="m274 139 24-9 6 3-21 11z" fill="#565640"/>`;
const forestFront=`<g fill="#253a2b"><path d="m0 206 26-22-7 14 19-18-8 14 23-12-11 13 18-5-19 13 21-4-24 14H0zm400 4-28-24 5 13-20-12 8 11-30-10 16 12-24-1 23 9-21 3 14 5h57z"/></g>
 <path d="M0 0h400v216H0z" fill="url(#fv-lines)"/>
 <path d="M12 33V13h22m332 0h22v20m0 151v20h-22m-332 0H12v-20" fill="none" stroke="#d8e8c7" opacity=".8" stroke-width="1.4"/>`;

const frame=`<path fill="none" d="M8 8h384v200H8z" stroke="#211b15" stroke-width="18"/>
 <path d="M2 3h396l-12 10H14z" fill="#70523a"/><path d="m4 4 11 10v179L3 207z" fill="#977451"/>
 <path d="m395 5-11 12v174l12 17z" fill="#513b2c"/>
 <path d="m0 215 17-25h365l18 25z" fill="#846448"/><path d="m12 201 362-3m-337 9 187-2m49 2 91-2" stroke="#4f3a2c" stroke-width="1.5"/>
 <path d="M15 191h368m-367-2h368" stroke="#b89b70" stroke-width="1" opacity=".55"/>`;
const interiorDefs=`<defs><linearGradient id="fv-wall" x2="1" y2="1"><stop stop-color="#303d3c"/><stop offset=".62" stop-color="#767055"/><stop offset="1" stop-color="#4d4d40"/></linearGradient>
 <pattern id="fv-paper" width="13" height="18" patternUnits="userSpaceOnUse"><path d="m6 1 3 5-3 5-3-5z" stroke="#b0a584" stroke-width=".6" fill="none" opacity=".36"/></pattern>
 <radialGradient id="fv-lamp"><stop stop-color="#ffe7a9" stop-opacity=".68"/><stop offset="1" stop-color="#eebf64" stop-opacity="0"/></radialGradient></defs>`;
const dining=`<path fill="url(#fv-wall)" d="M0 0h400v216H0z"/><path fill="url(#fv-paper)" d="M0 0h400v118H0z"/>
 <path d="M0 116h400v39H0z" fill="#584835"/><path d="M0 112h400v5H0z" fill="#352c24"/>
 <path d="M0 155h400v61H0z" fill="#695740"/><path d="m43 216 83-61m37 61 33-61m51 61-25-61m159 60-92-60" stroke="#41392d" fill="none"/>
 <path d="M51 39h63v68H51z" fill="#44382b" stroke="#aa9266" stroke-width="3"/><path d="M58 46h49v54H58z" fill="#626a59"/><path d="m59 89 14-21 11 9 9-11 15 25v9H59z" fill="#3a5043"/>
 <circle cx="281" cy="85" r="79" fill="url(#fv-lamp)"/><path d="M276 67h14l6 20h-26z" fill="#e2c289"/><path d="M282 88v18h-7m7 0h7" stroke="#594b34" stroke-width="3"/>
 <path d="M307 101h54v48h-54z" fill="#463d2f"/><path d="M310 106h48v19h-48zm0 21h48v17h-48z" fill="#60513c" stroke="#382f24"/>
 <circle cx="334" cy="116" r="2" fill="#ab926a"/><circle cx="334" cy="135" r="2" fill="#ab926a"/>`;
const kitchen=`<path fill="#758078" d="M0 0h400v216H0z"/><path d="M0 64h400v75H0z" fill="#b4afa0"/>
 <path d="M0 80h400M0 99h400M0 118h400M25 64v74m36-74v74m36-74v74m36-74v74m36-74v74m36-74v74m36-74v74m36-74v74m36-74v74m36-74v74m36-74v74" stroke="#838b7e" fill="none"/>
 <path d="M26 19h124v48H26z" fill="#515c50" stroke="#39453c" stroke-width="3"/><path d="M86 19v48" stroke="#323d34"/><path d="M79 40v13m15-13v13" stroke="#c3b79c" stroke-width="3"/>
 <path d="M233 19h111v46H233z" fill="#364b49" stroke="#d2c8ab" stroke-width="4"/><path d="M289 19v46m-56-23h111" stroke="#aaab93" stroke-width="3"/>
 <path d="M0 130h400v44H0z" fill="#656d55"/><path d="M0 125h400v8H0z" fill="#363b33"/><path d="M58 140v26m62-26v26m65-26v26m64-26v26m69-26v26" stroke="#48503e" stroke-width="2"/>
 <path d="M20 123h25l-2-11H23z" fill="#b8bfaa"/><path d="M226 125v-16q0-12 10-11 9 0 9 9" fill="none" stroke="#59665c" stroke-width="4"/>
 <path d="M0 174h400v42H0z" fill="#7d7864"/><path d="m45 216 62-42m36 42 29-42m71 42-17-42m113 42-43-42M0 193h400" stroke="#605f50" fill="none"/>`;
const table=`<path d="m54 142 67-4 38 9-81 8z" fill="#8f7050" stroke="#54442f" stroke-width="2"/><path d="M67 148v32m80-34v25m-64-17v29" stroke="#55432f" stroke-width="5"/>`;
function stillTime(at){
 if(!Number.isFinite(at))return '';
 const date=new Date(at);
 return Number.isFinite(+date)?date.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
}
export function fieldView(kind,photo,side=1){
 const camera=kind==='camera';
 if(!camera&&kind!=='hatch')return '';
 let picture,caption;
 if(camera){
  const stamp=photo&&stillTime(photo.at);
  caption=photo?'Latest crossing'+(stamp?' · '+stamp:''):'No crossing recorded this round';
  picture=photo?forestBack+hiker(photo,209,176,.65)+forestFront:`<rect width="400" height="216" fill="#131e1a"/><path d="M12 33V13h22m332 0h22v20m0 151v20h-22m-332 0H12v-20" fill="none" stroke="#5f7663"/><g stroke="#92a990" fill="none" stroke-width="2"><rect x="180" y="82" width="40" height="28" rx="4"/><circle cx="200" cy="96" r="8"/><path d="m186 82 4-6h10l4 6"/></g><text x="200" y="137" text-anchor="middle" fill="#bed0ba" font-size="14" font-family="system-ui,sans-serif">Waiting for first crossing</text>`;
 }else{
  const kitchenSide=side<0;
  caption=(kitchenSide?'Kitchen':'Dining room')+' · '+(photo?'Someone is in view':'No one in view');
  picture=interiorDefs+(kitchenSide?kitchen:dining)+hiker(photo,223,179,.86)+(kitchenSide?'':table)+frame;
 }
 return `<figure class="field-view" style="margin:12px 0"><svg role="img" aria-label="${caption}" viewBox="0 0 400 216" style="display:block;width:100%;height:auto;max-height:31vh;background:#17201a;border-radius:5px">${picture}</svg><figcaption style="margin-top:6px;font-size:.875rem">${caption}</figcaption></figure>`;
}
