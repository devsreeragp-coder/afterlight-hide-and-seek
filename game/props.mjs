// Original forest outpost props. One textured mesh per shelter and one per moving door.
const uvs=[[0,0],[1,0],[1,1],[0,1]];
const plus=(a,b)=>a.map((v,i)=>v+b[i]), minus=(a,b)=>a.map((v,i)=>v-b[i]), scale=(a,s)=>a.map(v=>v*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>scale(a,1/(Math.hypot(...a)||1));
function baker(T){
 const pos=[],uv=[],clr=[],indices=[];
 function face(points,tile=0,shade=1,uu=uvs){if(points.length<3)return;let first=pos.length/3;let tx=tile%4,ty=3-Math.floor(tile/4);for(let i=0;i<points.length;i++){pos.push(...points[i]);let [u,v]=uu[i]||[.5,.5];uv.push((tx+.024+.952*u)/4,(ty+.024+.952*v)/4);let rgb=Array.isArray(shade)?shade:[shade,shade,shade];clr.push(rgb[0],rgb[1],rgb[2])}for(let i=1;i<points.length-1;i++)indices.push(first,first+i,first+i+1)}
 function shell(v,t,shade=1,rot=false){const faces=[[3,2,6,7],[1,0,4,5],[0,3,7,4],[2,1,5,6],[7,6,5,4],[0,1,2,3]],u=rot?[[0,1],[0,0],[1,0],[1,1]]:uvs;for(let i=0;i<6;i++)face(faces[i].map(j=>v[j]),Array.isArray(t)?t[i]:t,shade,u)}
 function box(x,y,z,w,h,d,t,shade=1,rot=false){let a=w*.5,b=h*.5,c=d*.5;const v=[];for(let j of [-1,1])for(let [i,k] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push([x+i*a,y+j*b,z+k*c]);shell(v,t,shade,rot)}
 function beam(a,b,w,d,t,shade=1){let n=unit(minus(b,a)),x=unit(cross(n,Math.abs(n[2])>.91?[1,0,0]:[0,0,1])),z=unit(cross(x,n)),v=[];for(let p of [a,b])for(let [s,k] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push(plus(p,plus(scale(x,s*w*.5),scale(z,k*d*.5))));shell(v,t,shade)}
 function tube(a,b,r,t,shade=1,n=8,r2=r){let dir=unit(minus(b,a)),u=unit(cross(dir,Math.abs(dir[1])<.93?[0,1,0]:[0,0,1])),v=unit(cross(dir,u)),A=[],B=[];for(let i=0;i<n;i++){let aa=i/n*2*Math.PI,p=plus(scale(u,Math.cos(aa)),scale(v,Math.sin(aa)));A.push(plus(a,scale(p,r)));B.push(plus(b,scale(p,r2)))}for(let i=0;i<n;i++){let j=(i+1)%n;face([A[i],A[j],B[j],B[i]],t,shade)}face([...A].reverse(),t,shade,A.map((_,i)=>[.5+.47*Math.cos(i*6.283/n),.5+.47*Math.sin(i*6.283/n)]).reverse());face(B,t,shade,B.map((_,i)=>[.5+.47*Math.cos(i*6.283/n),.5+.47*Math.sin(i*6.283/n)]))}
 function slab(points,z,z2,t,shade=1){let f=points.map(([x,y])=>[x,y,z]),b=points.map(([x,y])=>[x,y,z2]);face(f,t,shade);face([...b].reverse(),t,shade);for(let i=0;i<f.length;i++){let j=(i+1)%f.length;face([f[j],f[i],b[i],b[j]],t,shade)}}
 function patch(x,y,z,w,h,t,shade=1){face([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],t,shade)}
 function geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g}
 return {face,box,beam,tube,slab,patch,geo}
}
function timberDoor(g,index){
 const {box,tube,beam,slab}=g;let low=.082,h=2.16;
 // Individually seated vertical boards and the diagonal back brace are visible from either side.
 const n=8;for(let i=0;i<n;i++){let xx=-.037-(i+.5)*(1.925/n);box(xx,low+h*.5,0,1.925/n-.006,h-.009*(i%3),.102,0,.86+.035*((i*7+index)%5));}
 for(let y of [.36,1.88])box(-.995,y,-.075,1.91,.163,.061,1,.98,true);
 beam([-1.78,.43,-.075],[-.16,1.82,-.075],.145,.061,1,1.05);
 for(let y of [.39,1.85]){slab([[-.065,y-.066],[-.065,y+.066],[-.73,y+.038],[-1.04,y],[-.73,y-.038]],.075,.054,5);
  tube([-.035,y-.106,.028],[-.035,y+.106,.028],.037,5,.93,9);
  for(let xx of [-.17,-.42,-.70])tube([xx,y,.074],[xx,y,.088],.019,6,.69,7)}
 box(-1.73,1.065,.064,.113,.21,.017,5,.87);tube([-1.73,1.075,.065],[-1.73,1.075,.108],.026,6,.86);
 tube([-1.73,1.075,.108],[-1.56,1.075,.108],.021,6,.91,9);
 // Inside pull and keyhole escutcheon.
 box(-1.72,1.07,-.065,.09,.17,.015,5,.91);tube([-1.72,1.075,-.065],[-1.72,1.075,-.103],.021,6,.83);tube([-1.72,1.075,-.105],[-1.58,1.075,-.105],.018,6,.84);
}
function locker(g,w,d,h,i){
 const {box,tube,face,patch}=g;let F=d/2,bt=.085*h,top=h-.058,fh=h-bt-.135,L=-w/2,R=w/2,green=i%2?.89:1.03;
 for(let sx of [-1,1])for(let sz of [-1,1])box(sx*w*.385,bt/2,sz*d*.365,.105,bt,.115,10);
 box(0,(top+bt)/2,-.035,w-.065,top-bt,d-.11,2,green);
 box(0,bt+.025,0,w-.040,.052,d-.060,9);box(0,top-.019,-.01,w,.060,d-.020,9,.93);
 // Rolled drip cap and folded vertical seam at each rear corner.
 box(0,h-.027,-.005,w,.054,d-.01,2,green*1.06);
 for(let s of [-1,1]){box(s*(w*.5-.037),(top+bt)*.5,F-.064,.054,top-bt,.075,9);box(s*(w*.5-.029),(top+bt)*.5,-F+.065,.033,top-bt-.08,.045,9)}
 box(0,bt+.043+fh*.5,F-.060,w-.15,fh+.047,.057,10,.87);
 box(0,bt+.043+fh*.5,F-.040,w-.174,fh,.042,2,green);
 // Stamped door stiffener, drain vents and hinge barrels.
 for(let side of [-1,1]){box(side*(w*.5-.147),h*.54,F-.015,.016,fh*.76,.014,2,green*1.12)}
 let x0=-w*.045,l=w*.59;
 for(let j=0;j<5;j++){let y=h*.834-j*.052;box(x0,y-.011,F-.014,l,.028,.011,10,.75);
  face([[x0-l/2,y-.002,F+.004],[x0+l/2,y-.002,F+.004],[x0+l/2-.017,y+.022,F-.020],[x0-l/2+.017,y+.022,F-.020]],2,green*1.13)}
 for(let j=0;j<3;j++){let y=h*.184+j*.045;box(0,y,F-.015,w*.39,.016,.012,9,.68)}
 for(let frac of [.22,.52,.83]){let xx=L+.094,y=frac*h;tube([xx,y-.058,F-.028],[xx,y+.058,F-.028],.026,5,.93);box(xx+.039,y,F-.012,.068,.049,.011,5,.90)}
 let hx=R-.232,hy=.50*h;box(hx,hy,F-.013,.125,.240,.017,9,.89);box(hx,hy,F-.001,.085,.176,.014,10);
 for(let y of [hy-.056,hy+.056])box(hx,y,F+.003,.04,.025,.037,6,.87);tube([hx,hy-.064,F+.018],[hx,hy+.064,F+.018],.018,6,.97);
 patch(-w*.125,h*.555,F-.009,.28,.21,8);
 for(let sx of [-1,1])for(let sy of [-1,1])tube([-w*.125+sx*.125,h*.555+sy*.090,F-.008],[-w*.125+sx*.125,h*.555+sy*.090,F-.004],.006,6,.9,5);
}
function tent(g,w,d,h,seq){
 const {face,box,tube,beam}=g;let W=w*.441,D=d*.427,can=seq%2?3:4;
 function skin(s,u,v){let z=(v*2-1)*D,q=Math.sin(Math.PI*u),l=Math.sin(Math.PI*v),f=.038*Math.sin(Math.PI*4*v)*q+.012*Math.sin(Math.PI*(8*u+7*v))*q*l;return [s*(W*u-f*.46),h*(1-.85*u-.031*l*(1-u)-.055*q*l)+f,z]}
 for(let s of [-1,1]){let nu=7,nv=12;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   let u=i/nu,U=(i+1)/nu,v=j/nv,V=(j+1)/nv;let pp=[skin(s,u,v),skin(s,U,v),skin(s,U,V),skin(s,u,V)],uv=[[u,v],[U,v],[U,V],[u,V]];
   face(pp,can,((j<4||j>=8)?1:.952)*(i===nu-1?.94:1),uv)}
  for(let v of [0,1/3,2/3,1])for(let j=0;j<6;j++){let a=skin(s,j/6,v),b=skin(s,(j+1)/6,v);tube([a[0]+s*.003,a[1]+.006,a[2]],[b[0]+s*.003,b[1]+.006,b[2]],.008,7,.83,5)}
  for(let j=0;j<12;j++){let a=skin(s,1,j/12),b=skin(s,1,(j+1)/12);face([[a[0],.050,a[2]],[b[0],.050,b[2]],b,a],11,.95)}
  for(let v of [0,.5,1]){let k=skin(s,.74,v),peg=[s*w*.487,.045,(v*2-1)*d*.485];let mid=k.map((q,j)=>(q+peg[j])*.5);mid[1]-=.032;tube(k,mid,.0055,7,.97,4);tube(mid,peg,.0055,7,.97,4);beam([peg[0]+s*.018,.028,peg[2]],[peg[0]-.019*s,.138,peg[2]+.016],.023,.025,6,.76)}
 }
 // Closed rear panel, a real gap at the front, low mud skirt and rolled-back entry flaps.
 face([[-W,.048,-D],[W,.048,-D],[W,h*.15,-D],[0,h,-D],[-W,h*.15,-D]],can,.78,[[0,0],[1,0],[1,.17],[.5,1],[0,.17]]);
 for(let s of [-1,1]){
  let E=[s*W,.055,D],L=[s*W,h*.15,D],R=[0,h,D],P=[s*W*.29,h*.62,D+.025],K=[s*W*.54,h*.29,D+.045],B=[s*W*.64,.058,D-.015];
  face([E,L,R,P,K,B],can,.93,[[.05,0],[0,.16],[.92,1],[.75,.62],[.50,.30],[.47,0]]);
  for(let k=0;k<3;k++){let a=[P[0]+s*k*.02,P[1]+k*.018,P[2]+.006],b=[K[0]+s*k*.035,K[1],K[2]+k*.011];tube(a,b,.024,can,.90+k*.036,6);tube(b,[B[0]+s*k*.03,B[1]+k*.02,B[2]],.021,can,.9+k*.036,6)}
  tube([s*W*.48,h*.338,D+.044],[s*W*.59,h*.309,D+.067],.018,13,1,6)
 }
 box(0,.051,0,W*1.98,.038,D*1.99,11,.90); // groundsheet lies below the opening.
 tube([0,.06,-D+.035],[0,h-.023,-D+.035],.020,6,.8,9);
 tube([-.014,h*.96,-D+.025],[-.014,h*.96,D-.020],.016,6,.82,8);
 // A rolled sleeping mat makes the inside legible.
 tube([-W*.64,.18,-D*.59],[-W*.03,.18,-D*.59],.117,4,.72,12);for(let i of [-.52,-.15])tube([W*i-.022,.18,-D*.59],[W*i+.022,.18,-D*.59],.122,11,.78,12);
 // Reinforced ridge tabs at each end.
 for(let s of [-1,1]){let z=D*s;box(0,h-.029,z,.12,.055,.061,13);tube([0,h-.035,z],[0,h-.16,z+s*.079],.007,7,.95,5)}
}
function wardrobe(g,w,d,h){
 const {box,tube,patch}=g,F=d/2;
 box(0,h*.49,-.025,w-.055,h*.93,d-.075,1,.91);box(0,h*.038,0,w,.075*h,d-.016,1,.85,true);
 box(0,h*.963,-.002,w,.074*h,d-.003,0,1.02,true);box(0,h*.911,F-.019,w*.97,.040,.027,1,1,true);
 let dw=(w-.104)/2;
 for(let k of [-1,1]){let x=k*(dw*.5+.007);box(x,h*.49,F-.030,dw-.013,h*.816,.045,0,.92);
  for(let j of [-1,1])box(x+j*dw*.425,h*.49,F-.002,dw*.105,h*.813,.033,1,1.06);
  for(let y of [h*.127,h*.465,h*.852])box(x,y,F-.002,dw*.79,h*.051,.035,1,1.03,true);
  for(let y of [h*.295,h*.659]){box(x,y,F-.011,dw*.70,h*.244,.017,0,.87);for(let sy of [-1,1])box(x,y+sy*h*.130,F-.001,dw*.72,.020,.014,1,1.01,true)}
  let hx=k*.091,hy=h*.48;box(hx,hy,F+.001,.057,.13,.01,5,.82);tube([hx,hy+.022,F+.008],[hx,hy+.022,F+.034],.028,6,.81,9);tube([hx,hy+.022,F+.034],[hx,hy-.050,F+.034],.018,6,.83,8);
  for(let y of [.21*h,.76*h])box(k*(w*.5-.064),y,F-.002,.047,.09,.018,5,.86)}
}
function crate(g,w,d,h){
 const {box,beam,tube,patch}=g,F=d/2;
 box(0,h*.50,0,w*.94,h*.95,d*.91,10,.86);
 for(let s of [-1,1]){for(let j=0;j<6;j++)box(0,h*((j+.5)/6),s*(F-.061),w-.052,h/6-.013,.058,j%3?0:1,.93+(j%3)*.035,true);
  for(let j=0;j<6;j++)box(s*(w/2-.052),h*((j+.5)/6),0,.057,h/6-.015,d-.13,0,.90+(j%3)*.037);
  for(let q of [-1,1])box(q*w*.426,h*.5,s*(F-.021),.11,h-.014,.043,1,1.04);
  for(let y of [.075,h-.075])box(0,y,s*(F-.020),w-.014,.12,.045,1,.94,true);
  beam([-w*.395,.14,s*(F-.022)],[w*.395,h-.14,s*(F-.022)],.115,.037,1,1.05);
  for(let xx of [-w*.426,w*.426])for(let yy of [.083,h*.31,h*.67,h-.079])tube([xx,yy,s*(F-.006)],[xx,yy,s*(F+.003)],.010,6,.84,6)}
 for(let j=0;j<7;j++)box(w*((j+.5)/7-.5),h-.030,0,w/7-.007,.055,d-.046,0,.90+.035*(j%3));
 for(let j of [-1,1])box(j*w*.32,h-.005,0,.053,.015,d-.013,5,.9);
 patch(-w*.20,h*.70,F-.024,w*.174,h*.19,8,.94);
}
function desk(g,w,d,h){
 const {box,beam,tube}=g,F=d/2;
 for(let k of [-1,1])box(0,h-.091+k*.04,0,w-(k<0?.025:0),.083,d-(k<0?.035:0),k<0?1:0,k<0?.85:1.04,true);
 let side=w*.305,x=-w*.325,high=h-.16;
 box(x,high/2+.012,-.016,side,high,d-.114,1,.87);
 for(let j=0;j<3;j++){let y=high*(.207+j*.300);box(x,y,F-.051,side-.037,high*.274,.065,0,.94+(j%2)*.046,true);let hy=y+.029;box(x,hy,F-.009,.160,.045,.025,5,.90);tube([x-.063,hy,F-.001],[x-.063,hy,F+.015],.010,6,.86);tube([x-.063,hy,F+.015],[x+.063,hy,F+.015],.011,6,.86);tube([x+.063,hy,F+.015],[x+.063,hy,F-.001],.01,6,.86)}
 for(let sx of [-1,1])for(let sz of [-1,1])box(sx*(w/2-.083),high/2,sz*(F-.094),.115,high,.119,1,.95);
 box(0,high-.085,-F+.07,w-.127,.149,.087,1,.85,true);beam([w*.37,.144,-F+.085],[-w*.35,high-.092,-F+.085],.062,.045,1);
 box(0,high-.071,F-.065,w-.12,.105,.072,1,.98,true);
}
function vehicle(g,L,B,H,seq){
 const {face,box,tube,beam}=g,S=B*.451,R=Math.min(.209*H,.106*L,.238*B),Y=R+.014,sy=.273*H,ws=[-.297*L,.304*L],ba=.307*H,Bx=.473*L;
 const paint=seq%3===1?[.83,.97,1.13]:seq%3===2?[1.13,.99,.80]:[.88,1.0,.92];
 const ring=(points,t,shade=1)=>{for(let i=0;i<points.length;i++){let j=(i+1)%points.length;face([points[i][0],points[j][0],points[j][1],points[i][1]],t,shade)}};
 const q=(x,y,s)=>[x*L,y*H,s*B], panel=(points,side,paintTile=15)=>{
   let out=points.map(a=>q(a[0],a[1],side*.439)),cx=out.reduce((v,k)=>v+k[0],0)/out.length,cy=out.reduce((v,k)=>v+k[1],0)/out.length;
   face(out,10,.78);let inner=out.map(k=>[cx+(k[0]-cx)*.93,cy+(k[1]-cy)*.88,k[2]+side*.004]);face(inner,paintTile,1)};
 // Wheel wells are cut into the body outline. The black frame sits between the wheels.
 box(0,.292*H,0,L*.908,H*.144,B*.73,5,.75);
 const contour=[[-Bx,sy]];for(let wx of ws){const rr=R*1.115,ang=Math.asin(Math.max(-.9,Math.min(.95,(sy-Y)/rr)));for(let j=0;j<=14;j++){let a=Math.PI-ang-(Math.PI-2*ang)*j/14;contour.push([wx+rr*Math.cos(a),Y+rr*Math.sin(a)])}}
 contour.push([Bx,sy]);const shoulder=x=>H*(x<L*.24?.633:.633-.036*(x/L-.24)/.24);
 for(let s of [-1,1]){
  for(let j=0;j<contour.length-1;j++){let [x0,y0]=contour[j],[x1,y1]=contour[j+1];face([[x0,y0,s*S],[x1,y1,s*S],[x1,shoulder(x1),s*S],[x0,shoulder(x0),s*S]],2,paint)}
  // Stamped arch lips surround the rubber tires with a clear gap.
  for(let wx of ws){let rr=R*1.115,ang=Math.asin((sy-Y)/rr);for(let j=0;j<14;j++){let a=Math.PI-ang-(Math.PI-2*ang)*j/14,b=Math.PI-ang-(Math.PI-2*ang)*(j+1)/14,at=(a,rad,z)=>[wx+rad*Math.cos(a),Y+rad*Math.sin(a),z*s];
     face([at(a,rr,S+.004),at(b,rr,S+.004),at(b,rr+.032,S+.018),at(a,rr+.032,S+.018)],5,.83)}}
  box(-.015*L,.333*H,s*(S+.006),L*.375,.043,.025,9,.80);
  let sideShell=[q(-.467,.623,.435*s),q(.258,.623,.435*s),q(.155,.918,.426*s),q(-.430,.918,.426*s)];
  face(sideShell,2,paint);panel([[-.447,.657],[-.308,.657],[-.308,.892],[-.419,.892]],s);
  panel([[-.296,.657],[-.089,.657],[-.089,.892],[-.296,.892]],s);
  panel([[-.075,.657],[.225,.657],[.143,.892],[-.075,.892]],s);
  for(let x of [-.298,-.08,.232]){beam(q(x,.64,s*.454),q(x-.009,.35,s*.454),.010,.012,10,.92)}
  for(let x of [-.269,-.043]){box(x*L,.597*H,s*(S+.007),.13,.034,.019,10,.82);box(x*L,.610*H,s*(S+.021),.097,.022,.018,6,.79)}
  for(let x of [-.28,.13]){box(x*L,.936*H,s*(B*.354),.071,.091,.052,5,.84)}
  beam(q(-.418,.965,s*.352),q(.166,.965,s*.352),.027,.029,6,.80);
  beam(q(.157,.698,s*.449),q(.150,.738,s*.493),.021,.030,5,.9);
  box(.145*L,.749*H,s*B*.485,.142,.073,B*.025,5,.86);
 }
 // Broad roof gutter, crease down the bonnet, tinted front and rear glass.
 const bonnet=[q(.249,.635,-.445),q(.249,.635,.445),q(.467,.601,.43),q(.467,.601,-.43)];face(bonnet,2,paint);
 for(let s of [-1,1])beam(q(.270,.638,s*.338),q(.454,.604,s*.347),.017,.017,2,paint);
 const winFront=[q(.260,.626,-.436),q(.260,.626,.436),q(.154,.922,.431),q(.154,.922,-.431)];
 const winBack=[q(-.471,.622,.435),q(-.471,.622,-.435),q(-.430,.922,-.426),q(-.430,.922,.426)];
 for(let [vv,k] of [[winFront,1],[winBack,-1]]){face(vv,9);let ce=[0,0,0];vv.forEach(p=>ce=plus(ce,p));ce=scale(ce,.25);let ins=vv.map(p=>[ce[0]+(p[0]-ce[0])*.88+k*.006,ce[1]+(p[1]-ce[1])*.88,ce[2]+(p[2]-ce[2])*.936]);face(ins,15,k===1?1.08:.83)}
 for(let s of [-1,1])beam(q(.252,.649,s*.35),q(.241,.688,s*.05),.012,.015,5,.68);
 let rtop=[q(-.442,.938,-.426),q(.163,.938,-.426),q(.163,.938,.426),q(-.442,.938,.426)],rbot=rtop.map(p=>[p[0],p[1]-.035,p[2]*1.024]);
 face(rtop,2,[1.10,1.15,1.08]);ring(rtop.map((a,i)=>[a,rbot[i]]),2,paint);
 for(let x of [-.375,-.205,-.035,.122])beam(q(x,.974,-.364),q(x,.974,.364),.033,.036,6,.74);
 // Front and rear faces, bumpers and field-service hardware.
 for(let sx of [-1,1]){let X=sx*Bx;face([[X,sy,-S],[X,sy,S],[X,shoulder(X),S],[X,shoulder(X),-S]],2,paint);
  box(sx*L*.475,.319*H,0,.041*L,.094*H,.945*B,5,.94);
  for(let sz of [-1,1])box(sx*L*.489,.338*H,sz*.31*B,.018*L,.12*H,.060*B,11,.62);
 }
 box(L*.476,.483*H,0,.012*L,.131*H,.465*B,10,.67);
 for(let j=0;j<6;j++)box(L*.484,(.433+j*.019)*H,0,.006*L,.009*H,.445*B,6,.75);
 for(let sz of [-1,1]){let z=sz*.334*B,y=.508*H;
   tube([Bx-.006,y,z],[Bx+.017,y,z],.078*H,5,.86,14);
   tube([Bx+.015,y,z],[Bx+.025,y,z],.065*H,14,1.04,16);
   box(Bx+.010,.412*H,sz*.370*B,.024,.042*H,.078*B,12,[1.6,.80,.28]);
   box(-Bx-.004,.491*H,sz*.364*B,.024,.123*H,.077*B,5,.84);
   box(-Bx-.021,.501*H,sz*.364*B,.017,.074*H,.059*B,12,[1.16,.24,.20]);
   box(-Bx-.021,.445*H,sz*.364*B,.017,.027*H,.059*B,12,[1.35,.72,.22]);
 }
 box(-Bx-.010,.51*H,-.13*B,.027,.078*H,.20*B,6,.77);
 for(let wx of ws)for(let s of [-1,1]){let outer=s*.491*B,inner=s*.352*B,oi=outer-s*.031;
  tube([wx,Y,inner],[wx,Y,oi],R*.973,11,[.50,.51,.51],20);
  tube([wx,Y,oi],[wx,Y,outer],R*.92,10,[.81,.85,.86],20,R*.85);
  tube([wx,Y,outer],[wx,Y,outer+s*.007],R*.655,11,[.57,.57,.56],20);
  tube([wx,Y,outer+s*.008],[wx,Y,outer+s*.014],R*.551,6,.82,17);
  tube([wx,Y,outer+s*.015],[wx,Y,outer+s*.021],R*.413,5,.86,15);
  tube([wx,Y,outer+s*.020],[wx,Y,outer+s*.026],R*.244,6,.88,12);
  for(let j=0;j<7;j++){let a=j/7*Math.PI*2,cx=wx+Math.cos(a)*R*.323,cy=Y+Math.sin(a)*R*.323;tube([cx,cy,outer+s*.019],[cx,cy,outer+s*.027],.010,6,.87,6)}
  for(let j=0;j<20;j++){let a=j*Math.PI/10,b=a+.195;const at=(aa,z)=>[wx+Math.cos(aa)*R,Y+Math.sin(aa)*R,z];face([at(a,inner),at(b,inner),at(b+.048,oi),at(a+.048,oi)],10,.76)}
 }
}
function forestCover(g,k,w,d,h){
 const {slab,beam,tube,box,face}=g;
 if(k==='pine'){
  const arch=[[-.37,.02],[.37,.02],[.37,1.08],[.26,1.34],[0,1.49],[-.26,1.34],[-.37,1.08]];
  slab(arch,.789,.57,0,.055);
  for(let i=1;i<arch.length;i++)beam([...arch[i],.785],[...arch[(i+1)%arch.length],.785],.072,.09,1,.65);
  for(let s of [-1,1])tube([s*.68,0,.55],[s*.45,1.36,.40],.21,0,.57,8,.068);
 }else if(k==='cask'){
  const r=w/2;
  tube([0,0,0],[0,h/2,0],r*.87,1,1,16,r);
  tube([0,h/2,0],[0,h,0],r,1,1,16,r*.87);
  for(let t of [.055,.3,.7,.945])tube([0,h*t-.048,0],[0,h*t+.048,0],r*(1.046-.26*Math.abs(t-.5)),5,.88,16);
  tube([0,h,0],[0,h+.027,0],r*.86,0,1.12,16);
  box(0,h+.06,0,.28,.06,.06,5);
 }else if(k==='logs'){
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){
   let y=.232+i*.397,z=(j-(3-i)/2)*.445,x=w*.5-.07+.06*Math.sin(i+j*3);
   tube([-x,y,z],[x,y,z],.228,0,.65+(i%2)*.18,10);
   for(let s of [-1,1])tube([s*x,y,z],[s*(x+.012),y,z],.187,1,1.52,10);
  }
  for(let s of [-1,1]){
   beam([0,h-.04,0],[0,.28,.90*s],w*.55,.045,7,[.56,.8,.60]);
   for(let i of [-1,1])beam([i*1.13,h-.02,0],[i*1.13,.21,.92*s],.058,.045,6,.66);
  }
 }else{
  // Arch the fronds outward, leaving the sight line at the front clear.
  for(let i=0;i<84;i++){
   let a=i*2.4,r=.48+.49*(i%7)/6,y=h*(1.24-.53*r),dx=Math.cos(a),dz=Math.sin(a);
   let pt=(u,v,s)=>[dx*w*.5*r*u-dz*s,v*y,dz*d*.5*r*u+dx*s];
   let tint=[.36,.64+.08*(i%5),.31];
   face([pt(.04,0,0),pt(.64,.96,.19),pt(1,.78,0),pt(.64,.96,-.19)],7,tint);
   for(let side of [-1,1])for(let j=0;j<4;j++){
    let u=.47+.095*j,v=.8+.12*Math.sin(j);
    face([pt(u,v,0),pt(u+.145,v+.092,side*.26),pt(u+.11,v+.03,0)],7,tint);
   }
  }
 }
}
export function createProps(T,scene,cabins=[],shelters=[]){
 const root=new T.Group();root.name='Forest doors and hiding places';scene.add(root);
 let diffuse=null,rm=null;const opts={color:0xffffff,roughness:.92,metalness:.0,vertexColors:true,side:T.DoubleSide};
 if(typeof document!=='undefined'){const loader=new T.TextureLoader();diffuse=loader.load('/surfaces/field-props.webp');diffuse.colorSpace=T.SRGBColorSpace;diffuse.anisotropy=2;rm=loader.load('/surfaces/field-props-rm.webp');rm.colorSpace=T.NoColorSpace;opts.map=diffuse;opts.roughnessMap=rm;opts.metalnessMap=rm;opts.metalness=.90;opts.roughness=1}
 const mat=new T.MeshStandardMaterial(opts),geos=[],doors=[],statics=baker(T);
 function mesh(g,name,parent=root){let geo=g.geo(),m=new T.Mesh(geo,mat);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);geos.push(geo);return m}
 cabins.forEach((c,index)=>{let pivot=new T.Group();pivot.name='Cabin door hinge '+index;pivot.position.set(c.x+1,0,c.z+c.d*.5);pivot.rotation.y=-Math.PI/2;root.add(pivot);let g=baker(T);timberDoor(g,index);let m=mesh(g,'Cabin door leaf '+index,pivot);m.userData.doorIndex=index;
 for(let y of [.40,1.84]){let hx=c.x+1,hz=c.z+c.d*.5+.033;statics.tube([hx,y-.133,hz],[hx,y-.069,hz],.037,5,.86,8);statics.tube([hx,y+.066,hz],[hx,y+.13,hz],.037,5,.86,8)}
 doors.push({pivot,angle:-Math.PI/2,target:-Math.PI/2})});
 if(cabins.length)mesh(statics,'Cabin hinge pins');
 let nk={};for(let i=0;i<shelters.length;i++){let s=shelters[i],g=baker(T),w=s.w,d=s.d,h=s.h,k=s.kind,idx=nk[k]||0;nk[k]=idx+1;
 switch(k){case 'pine':case 'brush':case 'logs':case 'cask':forestCover(g,k,w,d,h);break;case 'tent':tent(g,w,d,h,idx);break;case 'cupboard':wardrobe(g,w,d,h);break;case 'box':crate(g,w,d,h);break;case 'desk':desk(g,w,d,h);break;case 'car':vehicle(g,Math.max(w,d),Math.min(w,d),h,idx);break;default:locker(g,w,d,h,idx)}
 let m=mesh(g,'Hideable '+k+' '+s.id);m.userData.shelterId=s.id;m.position.set(s.x,Number(s.base)||0,s.z);if(k==='car'&&d>w)m.rotation.y=Math.PI/2}
 let disposed=false;
 return {update(doorMask=3,dt=0){if(disposed)return false;let changed=false;
 for(let i=0;i<doors.length;i++){const d=doors[i],a=(doorMask&(1<<i))?-Math.PI/2:0;if(a!==d.target){d.target=a;changed=true}let difference=a-d.angle;
 if(Math.abs(difference)<.00001)continue;let step=1-Math.exp(-Math.min(.125,Math.max(0,dt))*13);let val=d.angle+difference*step;if(Math.abs(a-val)<.005){val=a;changed=true}d.angle=val;d.pivot.rotation.y=val}
 return changed},dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(let g of geos)g.dispose();mat.dispose();diffuse?.dispose();rm?.dispose()}}
}
