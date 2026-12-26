// Geometry is shared by the GPU and low-power paths. Each kind uses at most
// two meshes (fixed and animated) regardless of how many fittings it has.
const oak=0x885e3b,dark=0x493629,metal=0x475657,black=0x202826,brass=0xb8955b,canvas=0x66705a,steel=0x84918a,cream=0xd6c59f;
const models=new Map();
function model(kind){
 if(models.has(kind))return models.get(kind);
 const layers=[[],[]];let faces=layers[0];
 const moving=(fn)=>{faces=layers[1];fn();faces=layers[0]};
 function face(points,color){faces.push({points,color})}
 function box(x,y,z,w,h,d,col){
  const q=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[x+a*w/2,y+b*h/2,z+c*d/2]);
  for(const ids of [[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0],[4,7,6,5],[0,1,2,3]])face(ids.map(i=>q[i]),col)
 }
 function rod(a,b,r1,r2,color,sides=8){
  const delta=b.map((n,i)=>n-a[i]),length=Math.hypot(...delta),dir=delta.map(n=>n/length);
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const axis=cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0]),u=axis.map(n=>n/Math.hypot(...axis)),v=cross(dir,u);
  const ring=(center,r)=>Array.from({length:sides},(_,i)=>center.map((n,k)=>n+r*(Math.cos(i*6.283185/sides)*u[k]+Math.sin(i*6.283185/sides)*v[k])));
  const first=ring(a,r1),last=ring(b,r2);
  for(let i=0;i<sides;i++){const j=(i+1)%sides;face([first[i],first[j],last[j],last[i]],color)}
  face(first.slice().reverse(),color);face(last,color)
 }
 const line=(x,y,z,X,Y,Z,r,c)=>rod([x,y,z],[X,Y,Z],r,r,c,5);
 const post=(x,z,h,c=oak,r=.06)=>rod([x,0,z],[x,h,z],r,r*.94,c);
 const panel=(x,y,z,w,h,c)=>box(x,y,z,w,h,.044,c);
 function casework(w,h,d,c){box(0,h/2,0,w,h,d,c);for(const y of [.07,h-.07])box(0,y,0,w+.08,.1,d+.07,dark)}
 function wheel(x,y,z,r){
  rod([x-.075,y,z],[x+.075,y,z],r,r,black,12);
  rod([x-.085,y,z],[x+.085,y,z],r*.46,r*.46,steel,8)
 }
 function vehicle(van){
  const w=van?1.92:1.68,l=van?3.85:3.24,tone=van?0x777e6b:0x626f78;
  box(0,.63,0,w,.56,l,tone);box(0,.47,l*.5,w*.96,.15,.13,metal);
  if(van){box(0,1.3,-.5,w-.08,1.32,l-1.04,tone);box(0,1.25,.99,w-.1,.87,.92,0x455353);panel(0,1.34,1.46,w-.25,.52,0x71888c);for(const x of [-.44,.44])panel(x,1.34,-l/2-.025,.79,.95,0x67705f)}
  else{box(0,1.15,-.14,w-.14,.54,1.65,0x44545c);box(0,1.44,-.14,w-.18,.09,1.73,tone);panel(0,1.17,.71,w-.27,.37,0x769097)}
  for(const side of [-1,1])for(const end of [-1,1]){wheel(side*w*.49,.36,end*l*.315,.35);panel(side*w*.36,.67,end*(l/2+.025),.25,.13,end>0?0xe6c99c:0xa45442)}
  panel(0,.64,l/2+.045,w*.45,.13,black)
 }
 switch(kind){
 case 'beacon':{
  const gold=0xffb936,light=0xffed99;
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,b=a+Math.PI/17;
   line(Math.sin(a)*1.8,.06,Math.cos(a)*1.8,Math.sin(b)*1.8,.06,Math.cos(b)*1.8,.05,i%4?gold:light)
  }
  rod([0,.02,0],[0,.16,0],.38,.28,gold,12);
  rod([0,.16,0],[0,.28,0],.23,.18,light,12);
  moving(()=>{
   for(const [x,z] of [[.34,0],[-.34,0],[0,.34],[0,-.34]]){
    line(0,1.35,0,x,1.93,z,.055,gold);
    line(x,1.93,z,0,2.51,0,.055,light)
   }
   rod([0,1.60,0],[0,2.26,0],.08,.08,light)
  });break
 }
 case 'fragile':
  box(0,.4,0,.78,.78,.64,0x4b3724);
  for(let j=0;j<6;j++){
   box(-.322+j*.129,.798,0,.122,.024,.63,[0x846047,0x956b49,0x9b714e][j%3]);
   for(const s of [-1,1])box(s*.393,.076+j*.13,0,.017,.121,.625,j%2?0x785135:0x896348)
  }
  for(const s of [-1,1]){
   for(let j=0;j<6;j++)panel(0,.076+j*.13,s*.328,.77,.12,[0x875633,0x916447,0x825238][j%3]);
   for(const x of [-.331,.331]){
    box(x,.4,s*.363,.104,.8,.055,0x654324);
    for(const y of [.092,.706])panel(x,y,s*.399,.028,.028,steel)
   }
   for(const y of [.052,.75])box(0,y,s*.363,.62,.088,.058,oak);
   line(-.285,.107,s*.392,.288,.695,s*.392,.045,0xcda873);
   panel(-.142,.55,s*.365,.16,.116,0xd3c4a2);
   for(let i=0;i<8;i++)panel(-.204+i*.017,.564,s*.393,.006+i%3*.003,.056,black);
   for(let i=0;i<2;i++)panel(-.142,.526+i*.024,s*.393,.105,.01,dark)
  }break;
 case 'shards':
  for(let i=0;i<10;i++){const x=.57*Math.sin(i*4),z=.42*Math.cos(i*3);face([[x,.031,z],[x+.16,.034,z+.03],[x+.09,.044,z+.14]],i%2?steel:cream)}break;
 case 'print':case 'faint':
  for(let s of [-1,1]){
   const z=s*.156,c=kind==='print'?0x39261e:0x5a5138;
   for(let i=0;i<4;i++)box(s*.09,.004,z+i*.05,.105,.009,.038, c);
   box(s*.09,.004,z+.25,.08,.008,.064,c)
  }break;
 case 'gate':
  for(const x of [-.76,.76]){box(x,1.34,0,.13,2.68,.21,metal);box(x,1.33,.12,.044,2.55,.05,0x7ff2bb)}
  panel(0,2.57,0,1.62,.36,0x15534d);
  for(const s of [-1,1])line(-.15,2.57+s*.11,.085,.18,2.57,.085,.036,cream);break;
 case 'rail':
  for(let i=0;i<7;i++)box(0,.019,-1.7+i*.56,2,.03,.17,dark);
  for(const x of [-.68,.68])box(x,.05,0,.095,.045,4,steel);break;
 case 'platform':
  box(0,3.28,0,.11,.64,.1,metal);panel(0,2.91,0,1.82,.47,0x192535);
  for(let j=-5;j<=5;j++)panel(j*.138,2.91,.044,.061,.09+(j%3)*.026,brass);break;
 case 'coach':
  box(0,1.48,0,6.94,2.68,.28,0x345a68);box(0,.86,.17,6.95,.19,.06,brass);
  for(let i=-2;i<=2;i++){panel(i*1.34,1.83,.18,1.15,1.1,steel);panel(i*1.34,1.83,.24,.99,.94,0x182633)}
  for(let i=-3;i<=3;i++)box(i,.29,0,.36,.52,.29,black);break;
 case 'board':
  panel(0,1.81,0,3.43,1.56,oak);panel(0,1.81,.05,3.29,1.39,0x193a31);
  for(let i=0;i<6;i++){const y=2.29-i*.16;line(-1.42,y,.105,-.28+.27*Math.sin(i*6.5),y+.025,.105,.012,0xc9d6c3)}
  for(const [x,y,X,Y] of [[.26,1.37,.89,2.24],[.89,2.24,1.4,1.37],[1.4,1.37,.26,1.37]])line(x,y,.103,X,Y,.103,.017,cream);break;
 case 'clock':
  rod([0,0,-.07],[0,0,.04],.32,.32,dark,16);rod([0,0,.05],[0,0,.073],.285,.285,cream,16);
  line(0,0,.09,-.18,.09,.09,.017,black);line(0,0,.09,.1,.2,.09,.012,black);break;
 case 'cross':
  panel(0,0,0,.69,.69,cream);panel(0,0,.046,.18,.51,0xb3302b);panel(0,0,.051,.51,.18,0xb3302b);break;
 case 'drip':
  post(0,0,2.24,steel,.023);box(0,2.23,0,.55,.036,.036,steel);
  for(const x of [-.19,.19]){box(x,2.02,0,.153,.332,.103,0xcde6e0);line(x,1.85,0,x*.6,.88,0,.011,cream);box(0,.1,0,.68,.05,.1,metal)}
  break;
 case 'shop':
  panel(0,0,.05,1.44,.68,0x152330);for(let i=-2;i<=2;i++)panel(i*.21,0,.12,.12,.36-.08*(i%2),i%2?0xffca74:0xae72db);break;
 case 'awning':
  for(let i=-6;i<=6;i++){const x=i*.19;box(x,.24,.14,.195,.12,.72,i%2?0xa84a50:cream);box(x,.08,.48,.195,.23,.06,i%2?0xae4145:cream)}break;
 case 'palm':
  for(let i=0;i<16;i++)rod([Math.sin(i*.11)*.87,i*.37,0],[Math.sin((i+1)*.11)*.87,(i+1)*.37,0],.23-i*.005,.19-i*.005,i%2?0x77583c:0x927655,7);
  for(let i=0;i<12;i++){
   const a=i*2.399,h=.47+.56*Math.sin(i*13);
   const pt=(t,d)=>[.85+Math.sin(a)*t+Math.cos(a)*d,5.9+h*t-.31*t*t-.42*Math.abs(d),Math.cos(a)*t-Math.sin(a)*d];
   for(let j=0;j<10;j++){
    const t=j*.31;
    for(let s of [-1,1])face([pt(t,0),pt(t+.29,0),pt(t+.6,s*(.4-.085*t)),pt(t+.28,s*(.43-.08*t))],s>0?0x3d722d:0x568339)
   }
  }break;
 case 'tileRoof':
  for(let i=0;i<9;i++)box(0,.21-i*.07,-.8+i*.19,3.8,.12,.23,i%2?0x9a452b:0xb35330);
  for(const x of [-1.56,1.56])box(x,-1.63,.68,.16,2.65,.16,0xe6d6ae);break;
 case 'ferry':
  for(let i=-5;i<=5;i++)box(i*.26,.09,0,.252,.12,1.14,i%2?dark:oak);
  for(const s of [-1,1]){
   box(0,.222,s*.54,2.92,.19,.1,0x443023);
   box(0,.35,s*.54,3.12,.09,.12,0x93663b);
   for(const x of [-1.22,1.22])post(x,s*.48,1.98,dark,.047);
   for(let j=0;j<5;j++)box(0,2.14-j*.053,s*(j+.5)*.139,3.16,.076,.162,j%2?0x76402d:0x954d37);
   box(s*1.1,1.79,0,.066,.077,1.4,dark);
   box(s*.69,.4,0,.32,.12,1.03,oak)
  }
  box(0,2.18,0,3.23,.07,.09,0x814025);
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8,b=a+Math.PI/8;
   line(.22*Math.cos(a),.77+.22*Math.sin(a),.59,.22*Math.cos(b),.77+.22*Math.sin(b),.59,.052,j%4?0xc84e22:cream)
  }break;
 case 'spirit':case 'shadow':
  {const shade=kind==='shadow'?0x14101a:0xb9c4bf;
   rod([0,0,0],[0,1.38,0],.44,.196,shade,11);rod([0,1.38,0],[0,1.73,0],.18,.12,shade,9);
   if(kind==='spirit')panel(0,1.51,.14,.17,.189,0x374344);
   for(let s of [-1,1])line(s*.14,1.35,0,s*.43,.72,.09,.071,shade)
  }break;
 case 'crow':
  rod([0,.01,.14],[0,.01,-.18],.054,.103,black);
  moving(()=>{for(const s of [-1,1])face([[0,0,-.13],[s*.55,.19,.12],[s*.16,0,.11]],0x19202b)});break;
 case 'hare':
  rod([0,.19,.15],[0,.22,-.14],.17,.14,0x896951);rod([0,.24,-.17],[0,.43,-.185],.117,.083,0x927961);
  for(let s of [-1,1]){
   line(s*.04,.38,-.16,s*.07,.6,-.11,.031,0x846456);
   line(s*.04,.41,-.19,s*.07,.565,-.145,.013,0xc99577);
   rod([s*.079,.354,-.222],[s*.098,.358,-.228],.022,.019,black);
   rod([s*.111,.093,.013],[s*.125,.066,.14],.071,.098,0x76563f)
  }
  rod([0,.216,.14],[0,.224,.25],.072,.048,cream);break;

 case 'lift':
  box(0,1.25,0,1.92,2.5,.24,black);
  for(const side of [-1,1]){panel(side*.93,1.22,.16,.09,2.44,brass);panel(side*.44,1.17,.15,.83,2.28,metal);panel(side*.72,1.15,.18,.035,2.06,steel)}
  panel(0,2.41,.17,1.87,.095,brass);panel(0,2.65,.07,.64,.27,black);
  moving(()=>panel(0,2.65,.105,.17,.07,0xffcb72));panel(1.08,1.22,.095,.14,.32,steel);panel(1.08,1.23,.124,.056,.065,brass);break;
 case 'chair':moving(()=>{
  for(const side of [-1,1]){
   for(let i=-2;i<2;i++){let a=i*.185,b=(i+1)*.185;line(side*.29,.06+a*a*.9,a,side*.29,.06+b*b*.9,b,.045,oak)}
   line(side*.28,.1,-.2,side*.28,1.05,-.34,.046,dark);
   line(side*.28,.1,.24,side*.28,.69,.19,.043,oak);
   box(side*.3,.7,-.01,.075,.067,.56,oak)
  }
  box(0,.46,0,.62,.09,.58,oak);box(0,.51,0,.51,.08,.47,0x655149);
  for(const x of [-.17,0,.17])box(x,.77,-.29,.055,.47,.055,oak);
  box(0,1.025,-.31,.62,.095,.074,oak)
 });break;
 case 'tv':
  casework(.9,.5,.52,oak);box(0,.82,0,.83,.6,.52,0x423f31);panel(-.065,.82,.275,.57,.43,black);panel(-.065,.82,.304,.51,.37,0x39494b);
  for(const y of [.75,.89])rod([.31,y,.28],[.31,y,.31],.045,.045,brass);
  for(const s of [-1,1])line(0,1.13,0,s*.29,1.45,0,.012,steel);
  moving(()=>{for(let i=0;i<9;i++)panel(-.065,.664+i*.04,.334,.49,.011,i%2?0x9baba6:0xd2d6c7)});break;
 case 'curtain':
  box(0,2.27,0,1.68,.055,.07,brass);
  moving(()=>{for(const side of [-1,1])for(let j=0;j<5;j++){const x=side*(.25+j*.113),fold=j%2*.047;
   face([[x-.07,.28,fold],[x+.065,.29,fold-.033],[x+.064,2.23,fold-.03],[x-.05,2.23,fold]],j%2?0x6a4045:0x89535a)
  }});break;
 case 'hatch':
  for(const x of [-.59,.59])box(x,1.42,0,.09,.88,.23,oak);
  for(const y of [.98,1.86])box(0,y,0,1.25,.09,.25,oak);
  box(0,.925,.065,1.38,.08,.43,dark);break;
 case 'shelf':
  for(const side of [-1,1])box(side*.54,.78,0,.06,1.56,.36,dark);
  for(const y of [.16,.8,1.49])box(0,y,0,1.15,.07,.4,oak);
  for(let i=0;i<4;i++)box(-.4+i*.135,.46,0,.1,.51-i*.05,.22,[0x715a39,0x775049,0x53685c,0x6c7060][i]);
  moving(()=>rod([.26,.84,.09],[.26,1.04,.09],.07,.094,steel));break;
 case 'mirror':
  box(0,1.16,0,1.37,1.97,.09,brass);
  panel(0,1.16,.06,1.24,1.84,0x46606a);
  line(-.28,1.48,.09,.25,1.96,.09,.016,0x8d9f9b);break;
 case 'glass':
  box(0,1.53,0,1.32,1.09,.10,dark);panel(0,1.53,.066,1.21,.98,0x49616a);
  box(0,1.53,.1,.038,.99,.04,oak);box(0,1.54,.1,1.22,.036,.04,oak);
  moving(()=>{line(-.4,1.2,.135,.14,1.85,.135,.018,0xe5dbb5);line(-.31,1.18,.135,.08,1.64,.135,.01,cream)});break;
 case 'generator':
  box(0,.38,0,.87,.56,.57,0x797453);for(const x of [-.47,.47])for(const z of [-.34,.34])post(x,z,.77,metal,.044);
  for(const z of [-.34,.34])box(0,.76,z,1,.058,.06,metal);
  box(-.04,.7,0,.67,.1,.41,0x98573c);panel(.19,.46,.305,.26,.22,black);
  for(let i=0;i<5;i++)panel(-.34+i*.053,.39,.302,.023,.26,metal);
  moving(()=>panel(.205,.48,.332,.074,.061,0xf1c668));break;
 case 'creek':
  for(let i=0;i<7;i++){
   const x=-3.45+i*1.15,z=.27*Math.sin(i*1.19),width=2.9+.38*Math.sin(i*.89);
   box(x,.024,z,1.18,.027,width, i%2?0x496c6f:0x507575);
   for(const k of [-1,1])box(x,.055,z+k*width*.51,1.18,.075,.24,0x645c43)
  }
  moving(()=>{for(let i=0;i<10;i++)box(-3.6+i*.76,.052,.82*Math.sin(i*4.9),.39,.009,.033,0x87a5a3)});break;
 case 'log':
  rod([0,.27,-2.1],[0,.29,2.1],.225,.19,oak,9);line(.055,.29,.63,.42,.46,.91,.079,dark);line(-.12,.29,-1.01,-.38,.36,-.79,.064,dark);break;
 case 'bridge':
  for(const x of [-.68,.68])for(const z of [-3,3])post(x,z,1.22,dark,.084);
  moving(()=>{for(let i=0;i<17;i++){
   const z=-2.86+i*.358,drop=.17*(1-(z/3)**2);box(0,.28-drop,z,1.27,.092,.285,i%3?oak:dark);
   if(i%4===0)for(const x of [-.63,.63])line(x,.25-drop,z,x,.99-drop,z,.018,canvas)
  }
  for(const x of [-.65,.65])for(let i=0;i<6;i++){
   const z=i-3,j=z+1;line(x,1.18-.25*(1-(z/3)**2),z,x,1.18-.25*(1-(j/3)**2),j,.034,canvas)
  }});break;
 case 'camera':
  for(const s of [-1,1]){
   box(s*.165,1.43,.16,.018,.29,.156,metal);
   for(let j=0;j<4;j++)panel(.08*s,1.59-j*.019,.309,.028,.011,0x686657)
  }
  for(const y of [.08,.19,1.24,1.53])rod([0,y,0],[0,y+.046,0],.114,.114,metal);
  rod([0,.003,0],[0,.07,0],.213,.162,steel);
  post(0,0,1.67,dark,.103);box(0,1.41,.15,.31,.39,.22,canvas);
  box(0,1.635,.16,.354,.058,.345,dark);panel(0,1.425,.273,.279,.325,0x28302b);
  rod([0,1.46,.294],[0,1.46,.341],.103,.089,steel,12);
  rod([0,1.46,.34],[0,1.46,.36],.073,.066,black,12);panel(-.012,1.483,.369,.026,.02,0x75878b);
  panel(0,1.316,.303,.148,.045,steel);panel(.104,1.541,.296,.024,.024,0xde592e);
  for(let j=0;j<3;j++)box(0,.78+j*.05,0,.192,.036,.175,j===1?brass:metal);break;
 case 'slide':
  for(let i=0;i<11;i++){const z=i*.55-2.75,w=1.53+.21*Math.sin(i*1.9);
   box(.12*Math.sin(i),.04,z,w,.068,.57,i%3?0x76543a:0x654b37);
   for(const x of [-.36,.33])box(x,.083,z,.045,.012,.46,0x9c7759)
  }break;
 case 'bell':
  for(const x of [-.37,.37])post(x,0,1.76,dark,.079);
  box(0,1.77,0,.89,.14,.15,oak);
  moving(()=>{rod([0,1.18,0],[0,1.52,0],.251,.12,brass,12);rod([0,1.14,0],[0,1.21,0],.264,.248,brass,12);line(0,1.17,0,.02,.72,0,.023,canvas)});break;
 case 'station':
  post(0,0,1.1,dark,.10);box(0,1.23,0,.52,.41,.32,0x696e59);panel(0,1.23,.18,.37,.23,metal);
  rod([0,1.23,.19],[0,1.23,.24],.072,.075,0xa14b3b);box(0,1.46,0,.61,.064,.43,dark);break;
 case 'van':vehicle(true);break;
 case 'car':vehicle(false);break;
 case 'crate':
  casework(1.3,1.25,1.09,oak);
  for(const x of [-.55,.55])for(const z of [-.56,.56])box(x,.63,z,.115,1.16,.07,dark);
  for(const z of [-.572,.572]){line(-.53,.14,z,.53,1.11,z,.047,dark);for(const y of [.12,1.13])box(0,y,z,1.27,.081,.066,dark)}break;
 case 'wardrobe':
  casework(1.44,1.95,.83,dark);
  for(const x of [-.354,.354]){panel(x,1.01,.435,.67,1.75,oak);panel(x,1.12,.463,.51,1.17,0x785033);panel(x*.17,1,.491,.035,.14,brass)}break;
 case 'tarp':
  // Loose pleats around the hem, sloped hood and stitched seams.
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,b=a+Math.PI/12,c=[0x536047,0x48523a,0x666a46,0x565c39,0x4a563f][i%5];
   const v=t=>[Math.cos(t)*(.66+.061*Math.cos(12*t)),.024+.016*Math.sin(7*t),Math.sin(t)*.62];
   const u=t=>[Math.cos(t)*.32,.78+.05*Math.sin(t),Math.sin(t)*.33-.045];
   const hood=[.02,1.09,-.11];
   // Cut the pattern into the cloth itself so there are no floating decals.
   const mix=(p,q,s)=>p.map((v,k)=>v+(q[k]-v)*s);
   function pleat(t,j){
    const q=j+.25*Math.sin(t*9+j*7)+.21*Math.cos(t*5-j*3);
    if(!j)return v(t);
    if(j===10)return u(t);
    if(j===14)return hood;
    return j<10?mix(v(t),u(t),q/10):mix(u(t),hood,(q-10)/4)
   }
   for(let j=0;j<14;j++){
    const p=Math.sin(i*1.21+j*.83)+.54*Math.cos(i*2.7-j*2.2)+.71*Math.sin(i*7.8+j*4.3);
    const color=p>1.23?0x77724e:p>.55?0x555336:p< -1.31?0x343928:p<-.58?0x424e36:c;
    const points=[pleat(a,j),pleat(a,j+1),pleat(b,j+1),pleat(b,j)];
    if(j===13)points.splice(2,1);
    face(points,color)
   }
   if(i%6===0){rod(v(a),u(a),.012,.011,0x323d2b,4);rod(u(a),hood,.011,.009,0x323d2b,4)}
   rod(v(a),v(b),.015,.015,0x363c29,4)
  }break;
 case 'signal':
  // Hand gestures are positioned beside the player's shoulder.
  moving(()=>{rod([0,0,0],[.03,.155,.015],.065,.068,0xc39972,8);
   for(let i=0;i<4;i++)line(-.035+i*.035,.13,.016,-.055+i*.047,.215+(.027*Math.sin(i)),.021,.016,0xd4ab81);
   line(-.05,.07,.015,-.117,.128,.018,.022,0xc39972)
  });break;
 }
 if(kind==='slide')for(const layer of layers)for(const face of layer)face.points=face.points.map(([x,y,z])=>[x,y+Math.max(0,1-Math.abs(x)/1.35)*Math.max(0,Math.min(1,(3-z)/6))*.8,z]);
 models.set(kind,layers);return layers
}

function animation(o){
 const t=o.phase||0,s=Math.sin(t*4);
 switch(o.kind){
 case 'beacon':return {dy:s*.095};
 case 'crow':return {rx:Math.sin(t*12)*.72};
 case 'chair':return {rx:o.active?s*.095:0};
 case 'curtain':return {rz:o.active?s*.05:0};
 case 'bridge':return {rz:o.active?s*.06:0};
 case 'shelf':return {dy:o.active?-.75:0,rz:o.active?1.1:0};
 case 'bell':return {rx:o.active?s*.21:0};
 case 'creek':return {dx:Math.sin(t)*.12};
 case 'tv':case 'glass':case 'generator':case 'lift':return {hide:!o.active};
 case 'signal':return {rz:o.angle===0?1.5:o.angle===2?s*.6:0};
 default:return {}
 }
}
export function fieldMeshes(T,scene){
 const luminous=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const geometries=new Map(),objects=new Map(),material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82});
 // Object-space wear stays fixed on each surface as the player turns.
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 propPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n propPoint=position;');
  s.fragmentShader='varying vec3 propPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=vec2(propPoint.x+propPoint.z,propPoint.y+.21*propPoint.z);
   float detail=1.-smoothstep(.005,.04,length(fwidth(p)));
   float grain=sin(p.y*200.+sin(p.x*5.+p.y*6.)*3.5);
   float wood=smoothstep(.0,.075,diffuseColor.r-diffuseColor.b);
   float age=sin(p.x*15.3+p.y*19.)*cos(p.x*25.4-p.y*9.1);
   float streak=sin(p.x*114.+sin(p.y*2.3+p.x*12.));
   diffuseColor.rgb*=(.7+.3*smoothstep(0.,.34,propPoint.y))*(1.+age*.085+detail*(wood*grain*.13+streak*.07));
  `)
 };
 function geometry(kind){
  if(!geometries.has(kind))geometries.set(kind,model(kind).map(faces=>{
   if(!faces.length)return null;
   const pos=[],col=[];
   for(const {points,color} of faces){
    const c=new T.Color(color);
    for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){pos.push(...p);col.push(c.r,c.g,c.b)}
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo
  }));
  return geometries.get(kind)
 }
 return {draw(list=[]){
  for(const entry of objects.values())entry.root.visible=false;
  for(const o of list){
   let e=objects.get(o.id);
   if(!e||e.kind!==o.kind){
    if(e)scene.remove(e.root);
    const root=new T.Group(),parts=geometry(o.kind).map(g=>{if(!g)return null;const m=new T.Mesh(g,o.kind==='beacon'?luminous:material);root.add(m);return m});
    scene.add(root);e={kind:o.kind,root,part:parts[1]};objects.set(o.id,e)
   }
   e.root.visible=true;e.root.position.set(o.x,o.y||0,o.z);e.root.rotation.y=o.kind==='signal'?0:o.angle||0;
   if(e.part){const m=animation(o);e.part.visible=!m.hide;e.part.rotation.set(m.rx||0,0,m.rz||0);e.part.position.set(m.dx||0,m.dy||0,0)}
  }
  for(const [id,entry] of objects){
   if(!entry.root.visible&&id.startsWith('print')){scene.remove(entry.root);objects.delete(id)}
  }
 },dispose(){for(const e of objects.values())scene.remove(e.root);for(const gs of geometries.values())for(const g of gs)g?.dispose();material.dispose();luminous.dispose()}}
}
const stamps=new Map();
export function fieldStamp(o,yaw){
 const view=Math.round((yaw-(o.kind==='signal'?0:o.angle||0))*4/Math.PI)%8,frame=o.active?1+(Math.floor((o.phase||0)*3)%4):0;
 const key=[o.kind,view,frame,o.kind==='signal'?o.angle:0].join('/');
 if(stamps.has(key))return stamps.get(key);
 const a=view*Math.PI/4,co=Math.cos(a),si=Math.sin(a),m=animation({...o,phase:frame*.4}),polys=[];
 for(const [i,faces] of model(o.kind).entries()){
  if(i&&m.hide)continue;
  for(const face of faces){
   let depth=0;
   const screen=face.points.map(([x,y,z])=>{
    if(i){const rz=m.rz||0,rx=m.rx||0,nx=x*Math.cos(rz)-y*Math.sin(rz),ny=x*Math.sin(rz)+y*Math.cos(rz);x=nx+(m.dx||0);y=ny*Math.cos(rx)-z*Math.sin(rx)+(m.dy||0);z=ny*Math.sin(rx)+z*Math.cos(rx)}
    const d=x*si+z*co;depth+=d;return [x*co-z*si,-y+d*.13]
   });polys.push({screen,depth:depth/screen.length,color:face.color})
  }
 }
 const all=polys.flatMap(f=>f.screen),xs=all.map(v=>v[0]),ys=all.map(v=>v[1]);
 const left=Math.min(...xs)-.02,top=Math.min(...ys)-.02,w=Math.max(...xs)-left+.02,h=Math.max(...ys)-top+.02;
 const c=document.createElement('canvas'),scale=Math.min(72,256/Math.max(w,h));c.width=Math.ceil(w*scale);c.height=Math.ceil(h*scale);const g=c.getContext('2d',{willReadFrequently:true});g.scale(scale,scale);g.translate(-left,-top);
 for(const f of polys.sort((a,b)=>a.depth-b.depth)){
  const [a,b,d]=f.screen,cross=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
  g.fillStyle='#'+f.color.toString(16).padStart(6,'0');g.beginPath();f.screen.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
  if(cross<0){g.fillStyle='#161b1d38';g.fill()}
 }
 const stamp={c,left,top,w,h};if(stamps.size>280)stamps.delete(stamps.keys().next().value);stamps.set(key,stamp);return stamp
}

// Perspective projection for near objects in the software renderer.
// Rotate in object space before clipping against the camera plane.
export function nearFaces(o,cam,eye,fl,mid,width,day){
 const a=(o.angle||0)-cam.yaw,co=Math.cos(a),si=Math.sin(a);
 const C=Math.cos(cam.yaw),S=Math.sin(cam.yaw),dx=o.x-cam.x,dz=o.z-cam.z;
 const X=C*dx-S*dz,Z=-dx*S-dz*C,Y=(o.y||0)-eye;
 const parts=model(o.kind),motion=animation(o),out=[];
 const cr=Math.cos(motion.rx||0),sr=Math.sin(motion.rx||0),cz=Math.cos(motion.rz||0),sz=Math.sin(motion.rz||0);
 const lx=-.59*C+.8*S,lz=.59*S+.8*C;
 for(let i=0;i<2;i++){
  if(i&&motion.hide)continue;
  for(const face of parts[i]){
   const q=face.points.map(([x,y,z])=>{
    if(i){
     const u=x*cz-y*sz,v=y*cz+x*sz;
     x=u+(motion.dx||0);y=v*cr-z*sr+(motion.dy||0);z=v*sr+z*cr
    }
    return [X+x*co+z*si,Y+y,Z+x*si-z*co]
   });
   if(q.every(p=>p[2]<.08))continue;
   const pts=[];let depth=0;
   for(let j=0;j<q.length;j++){
    const p=q[j],b=q[(j+1)%q.length];
    if(p[2]>=.08)pts.push(p);
    if((p[2]>=.08)!==(b[2]>=.08)){
     const k=(.08-p[2])/(b[2]-p[2]);
     pts.push([p[0]+k*(b[0]-p[0]),p[1]+k*(b[1]-p[1]),.08])
    }
    depth+=p[2]
   }
   const [p,b,d]=q,ax=b[0]-p[0],ay=b[1]-p[1],az=b[2]-p[2],bx=d[0]-p[0],by=d[1]-p[1],bz=d[2]-p[2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
   const sign=nx*p[0]+ny*p[1]+nz*p[2]>0?-1:1;
   const light=sign*(lx*nx+ny*.95+lz*nz)/(Math.hypot(nx,ny,nz)||1);
   const shade=(day?.84:.76)+.29*Math.max(-.64,light)+.08*Math.min(1,p[1]-Y);
   const col=face.color;
   out.push({d:depth/q.length,col:'rgb('+Math.round((col>>16)*shade)+','+Math.round(((col>>8)&255)*shade)+','+Math.round((col&255)*shade)+')',
    pts:pts.map(t=>[width*.5+t[0]*fl/t[2],mid-t[1]*fl/t[2]])})
  }
 }
 return out
}
export const detailedProps=new Set(['fragile','crate','wardrobe','ferry','camera','bell','station','chair','lift','tv','generator','gate','board','coach','van','car','shelf','curtain','mirror','bridge','log','rail','hatch','platform','clock','shop']);
