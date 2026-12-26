// Landmark projection for the original Afterlight albedo. Coordinates are
// in the unposed head frame, so they follow the rig through every gesture.
const sat=t=>Math.min(1,Math.max(0,t));
const bands=[[-10,1150],[-9.4,1120],[-7,1031],[-5.36,965],[-4.32,912],[-3.4,869],[-2.1,808],[-1.15,758],[0,706],[2.63,593],[4.9,519],[6.6,394],[8.3,279]];
export function projection(x,y,z){
 const u=x/.01025,h=(y-1.634)/.0105,a=Math.abs(u);
 const i=Math.max(1,bands.findIndex(([k])=>k>=h));
 const [lo,p]=bands[i-1],[hi,q]=bands[i];
 const eye=Math.exp(-((h-2.62)**2)/1.6);
 const mouth=Math.exp(-((h+4.3)**2)/3.1);
 const width=50.5+mouth*4.8+eye*1.5;
 const jaw=1-.09*sat((-h-2)/4);
 const contour=sat((-h-1.8)/3.1);
 const dx=Math.min(300-31*contour,(a*width-(11+7*contour)*Math.max(0,a-4.25)**1.37)*jaw);
 const v=p+(q-p)*sat((h-lo)/(hi-lo))+(a-3.2)*eye*.5;
 return [(625+Math.sign(x)*dx)/1254,v/2508,sat((7.6-a)/1.2)*sat((.002-z)/.033),1]
}

// The clothing atlas uses local cylindrical coordinates on the limbs.
// No pose or view-dependent projection, so every fold stays in place.
export function fabricUV(section,x,y,z,a){
 const right=x>0?1:-1,lateral=Math.sin(a),front=Math.cos(a);
 const patch=(u,v,mode=2,weight=1)=>[u/1254,.5+v/2508,weight,mode];
 const fade=sat(Math.abs(front)*3.8);
 if(section==='sleeve'){
  const t=sat((1.44-y)/.49),k=t*4,j=Math.min(3,k|0);
  const series=(arr)=>arr[j]+(arr[j+1]-arr[j])*(k-j);
  const center=series([122,148,162,177,185]),width=series([17,25,29,26,19]);
  return patch(331+right*center+lateral*width,257+337*t,2,.9)
 }
 if(section==='trousers'){
  const t=sat((.91-y)/.76),w=36+20*sat((y-.51)/.23);
  const k=front>=0?330:920;
  return patch(k+right*(65+t*29)+lateral*w,616+t*500,3,.86*fade)
 }
 if(section==='jacket'){
  const t=sat((1.48-y)/.63);
  if(front<0)return patch(921+x*614,228+373*t,2,fade*sat((t-.69)*7));
  return patch(332+x*(y>1.32?553:633),204+396*t,2,fade)
 }
 if(section==='hood')return patch(927+lateral*63,165+61*sat((1.53-y)/.13),2,.92);
 if(section==='pack')return patch(928+x*555,266+251*sat((1.42-y)/.43),4,sat(-front*3.1));
 if(section==='hair')return patch(927+x*465,34+sat((1.77-y)/.17)*88,5,.79);
 if(section==='boots')return patch(226+x%0.115*25+lateral*28,1126+sat((.17-y)/.17)*94,3,front>0?.83:.17);
 return [0,0,0,0]
}
let atlas;
export function portrait(T){
 if(atlas)return atlas;
 const texture=new T.DataTexture(new Uint8Array([209,154,123,255]),1,1,T.RGBAFormat);
 texture.needsUpdate=true;
 atlas={texture,ready:Promise.resolve(),pixels:null,size:0};
 if(typeof Image==='undefined')return atlas;
 const load=src=>new Promise(resolve=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src
 });
 atlas.ready=Promise.all([load('/avatars/hiker21.webp'),load('/avatars/trail21.webp'),load('/avatars/faces22.webp')]).then(([head,gear,faces])=>{
  if(!head||!gear)return;
  const n=gear.naturalWidth,c=document.createElement('canvas');
  c.width=n;c.height=2*n;
  const g=c.getContext('2d');g.drawImage(head,0,0,n/2,n);
  for(let i=0;i<2;i++){
   if(faces)g.drawImage(faces,i*faces.naturalWidth/2,0,faces.naturalWidth/2,faces.naturalHeight,n/2,i*n/2,n/2,n/2);
   else g.drawImage(head,n/2,i*n/2,n/2,n/2)
  }
  g.drawImage(gear,0,n,n,n);
  const pix=g.getImageData(0,0,n,n*2).data;
  atlas.pixels=pix;atlas.size=n;
  texture.dispose();texture.image={data:new Uint8Array(pix.buffer),width:n,height:n*2};
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true
 });
 return atlas
}
