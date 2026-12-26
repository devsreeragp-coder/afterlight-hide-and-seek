// Rain darkens the soil first. Irregular depressions retain a thin reflective
// film after a shower, while falling drops briefly distort the reflected sky.
export function rainSurface(mat,sky){
 const water={value:0},rain={value:0},seconds={value:0},skyMap={value:sky.material.map};
 const previous=mat.onBeforeCompile;
 mat.onBeforeCompile=shader=>{
  previous(shader);
  Object.assign(shader.uniforms,{water,rain,seconds,skyMap});
  shader.vertexShader='varying vec3 soilPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n soilPos=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 soilPos;uniform sampler2D skyMap;uniform float water,rain,seconds;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 fieldUV=soilPos.xz;
   float broad=texture2D(map,fieldUV*.057).g;
   float cutoff=texture2D(map,fieldUV*.12+vec2(.3,.4)).r;
   float basin=.57*broad+.32*cutoff+.11*diffuseColor.g;
   float pool=water*smoothstep(.05,.32,water)*(1.-smoothstep(.038+water*.046,.054+water*.046,basin));
   diffuseColor.rgb*=1.-.31*water-.27*pool;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.22,min(1.,.43*water+.74*pool));
  `).replace('#include <opaque_fragment>',`
   if(pool>.015){
    vec2 cell=fieldUV*1.65;
    float seed=fract(sin(dot(floor(cell),vec2(72.37,38.19)))*317.221);
    vec2 rel=fract(cell)-.5+vec2(seed-.5,fract(seed*17.)-.5)*.36;
    float phase=fract(seconds*1.8+seed);
    float rim=length(rel)-phase*.32;
    float rings=exp(-1700.*rim*rim)*(1.-phase)*rain;
    vec3 incident=normalize(soilPos-cameraPosition);
    vec3 glint=reflect(incident,normalize(vec3(rel.x*rings*.66,1.,rel.y*rings*.66)));
    vec2 mirrorUV=vec2(.5+atan(glint.x,-glint.z)/6.283185,(asin(clamp(glint.y,-1.,1.))+.25)/1.820796);
    float fresnel=pow(1.-clamp(-incident.y,0.,1.),3.);
    vec3 env=texture2D(skyMap,mirrorUV).rgb;
    outgoingLight=mix(outgoingLight,env*vec3(.61,.75,.82),pool*(.17+.55*fresnel))+.085*rings*pool;
   }
   #include <opaque_fragment>
  `);
 };
 return (amount,dt)=>{
  skyMap.value=sky.material.map;seconds.value=performance.now()*.001;
  rain.value=amount;
  water.value+=(amount-water.value)*(1-Math.exp(-dt*(amount>water.value?1.1:.06)));
 }
}

// Project the banks of ceiling fixtures onto varnish or tile, in world
// coordinates, so the broad highlight travels with the observer.
export function polishedFloor(shader,venue){
 const cool=venue==='hospital'||venue==='railway',mall=venue==='mall';
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(hallPosition.y<.025&&hallPosition.y>-.02){
   vec3 eye=hallPosition-cameraPosition;
   vec2 ray=hallPosition.xz-vec2(floorX,0.)+eye.xz*(3.1/max(.22,-eye.y));
   float groove=diffuseColor.g;
   ray.x+=(groove-.16)*.16;
   vec2 shift=ray-vec2(clamp(floor(ray.x/7.+.5),-1.,1.)*7.,clamp(floor(ray.y/8.)*8.+4.,-12.,12.));
   shift.y*=.43;
   float spec=1./(1.+dot(shift,shift)*9.);
   float column=1.-smoothstep(.025,.19,abs(shift.x));
   outgoingLight+=${cool?'vec3(.59,.87,1.)':mall?'vec3(1.,.72,.87)':'vec3(1.,.63,.34)'}*
    (spec+.038*column)*${cool||mall?'.32':'.145'}*(.75+groove);
  }
  #include <opaque_fragment>
 `)
}

// Reuse one quad per material, instead of one draw call per face of every
// material combination. Each face retains its box UV orientation.
export function faceBatches(T,records){
 const batches=new Map();
 const faces=[[0,Math.PI/2,0],[0,-Math.PI/2,0],[-Math.PI/2,0,0],[Math.PI/2,0,0],[0,0,0],[0,Math.PI,0]];
 const transforms=faces.map(([x,y,z])=>{
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,z));
  return m.setPosition(new T.Vector3(0,0,.5).applyMatrix4(m))
 });
 for(const {keys,items} of records){
  for(const box of items)for(let i=0;i<6;i++){
   const key=keys[i]||keys[0];
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push(new T.Matrix4().multiplyMatrices(box,transforms[i]))
  }
 }
 return batches
}
