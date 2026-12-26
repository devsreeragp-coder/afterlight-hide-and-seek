// Light travels in local floor coordinates. Generate the light field once
// per floor and read it from both WebGL and the CPU perspective rasterizer.
export function fixtures(items,c){
 return items.filter(b=>b.t==='lantern'||b.t==='sconce').map(b=>({
  x:b.x-(b.t==='sconce'?Math.sign(b.x-c)*.125:0),
  y:b.b+b.h/2,z:b.z,w:b.t==='lantern'?2.24:1.52
 }))
}

export function lampBloom(venue){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),a=g.createRadialGradient(64,64,0,64,64,64);
 const cool=venue==='hospital'||venue==='railway';
 for(const [t,color] of cool?[[0,'#edffffed'],[.2,'#aedcd597'],[.46,'#78b5de36'],[1,'#86c6ff00']]:[[0,'#fff5cdfe'],[.14,'#ffcd77bb'],[.27,'#ff994750'],[.55,'#f4852221'],[1,'#e5600c00']])a.addColorStop(t,color);
 g.fillStyle=a;g.fillRect(0,0,128,128);return c
}
export function hallLight(blocks,c,venue){
 const cool=venue==='hospital'||venue==='railway',mall=venue==='mall';
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=640;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.fillStyle=cool?'#425363':mall?'#514663':'#535573';g.fillRect(0,0,384,640);
 g.setTransform(16,0,0,16,192,320);
 function pool(x,z,w,d,color){
  if(cool&&['#d47b2b','#ad661e','#925a1f','#ad632b','#603e1b'].includes(color))color=venue==='hospital'?'#508c83':'#596f85';
  else if(mall&&['#d47b2b','#ad661e','#925a1f','#ad632b'].includes(color))color='#916286';
  g.save();g.translate(x,z);g.scale(w,d);
  let gr=g.createRadialGradient(0,0,0,0,0,1);
  gr.addColorStop(0,color);gr.addColorStop(.39,color+'78');gr.addColorStop(1,color+'00');
  g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();
 }
 g.globalCompositeOperation='lighter';
 for(let b of blocks){
  let x=b.x-c,z=b.z;
  if(b.t.startsWith('number'))pool(x*.77,z,4.3,4.7,'#d47b2b');
  if(b.t.startsWith('stair'))pool(x,z,4,6,'#d7873b');
  if(b.t.startsWith('light'))pool(x,z,4.4,5.7,'#ad661e');
  if(b.t==='glass'){
   pool(x,z,7.8,5.4,'#5a93be');
   if(Math.abs(x)>10){
    g.save();g.translate(x,z);g.transform(-Math.sign(x),.32,0,1,0,0);
    for(let j=-1;j<=1;j++)for(let i=0;i<3;i++){
     const wash=g.createLinearGradient(0,0,6,0);wash.addColorStop(0,'#628c9ecf');wash.addColorStop(1,'#5a87b01d');
     g.fillStyle=wash;g.fillRect(1.75*i+.22,j*.85-.38,1.58,.74)
    }
    g.restore()
   }
  }
 }
 // Small pendants over each room and along the centre runner.
 for(const lamp of fixtures(blocks,c)){
  const x=lamp.x-c,z=lamp.z;
  if(lamp.w<2){
   pool(x*.85,z,1.75,1.95,'#633514');continue
  }
  if(x===0)pool(0,z,3,3.7,'#925a1f');
  else pool(x,z,5.3,5.3,'#ad632b');
  pool(x,z,2.38,2.6,'#603e1b');
  if(x!==0){
   // Broken amber highlights along the grain of the floorboards.
   for(let j=-18;j<=18;j++){
    const a=Math.sin(j*67+x+z),b=1-Math.abs(j)/19;
    pool(x+.17*a,z+j*.105,.19+b*.52,.082,'#473728')
   }
  }
 }
 g.globalCompositeOperation='source-over';
 // Furniture, mouldings and walls occlude light at their bases.
 for(let b of blocks){
  if(b.b>.09||b.h<.28||b.t.startsWith('door:'))continue;
  if(b.w<2.95&&b.d<2.95&&Math.abs(b.x-c)>3){
   const dx=b.x-c-Math.sign(b.x-c)*7,dz=b.z-(8*Math.floor(b.z/8)+4),t=b.h/Math.max(2,Math.hypot(dx,dz));
   for(let i=1;i<6;i++){
    const r=i*.092*t;
    g.fillStyle='#0b092317';g.fillRect(b.x-c-b.w/2+r*dx,b.z-b.d/2+r*dz,b.w,b.d)
   }
  }
  for(let d of [.49,.27,.12,.04]){
   g.fillStyle='#0507122c';g.fillRect(b.x-c-b.w/2-d,b.z-b.d/2-d,b.w+d*2,b.d+d*2)
  }
 }
 return {canvas,data:g.getImageData(0,0,384,640).data}
}
export function lightShader(shader,lighting,origin){
 shader.uniforms.hallField=lighting;
 shader.uniforms.floorX=origin;
 shader.vertexShader='varying vec3 hallPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  vec4 roomPos=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   roomPos=instanceMatrix*roomPos;
  #endif
  hallPosition=(modelMatrix*roomPos).xyz;
  #include <project_vertex>`);
 shader.fragmentShader='varying vec3 hallPosition; uniform sampler2D hallField; uniform float floorX;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec2 cell=vec2((hallPosition.x-floorX)/24.,-hallPosition.z/40.)+.5;
  vec3 field=texture2D(hallField,cell).rgb;
  float h=smoothstep(0.,1.0,hallPosition.y);
  diffuseColor.rgb *= mix(field*2.5,field*1.85+vec3(.34,.29,.30),h);
 `);
}
