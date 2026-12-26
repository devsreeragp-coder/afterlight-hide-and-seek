// Small depth-buffered renderer for the same rig on devices without WebGL 2.
import * as T from 'three';
import {portrait} from './portrait.mjs';
import {createAvatar} from './avatar.mjs';
export function softwareHiker(appearance,size=360,full=false,aspect=.64){
  const avatar=createAvatar(T,appearance),mesh=avatar.root.children[0];
  const canvas=document.createElement('canvas'),h=canvas.height=Math.round(size*(full?1.19:1)),w=canvas.width=Math.round(size*(full?1.12:aspect));
  const g=canvas.getContext('2d',{willReadFrequently:true}),im=g.createImageData(w,h),buf=im.data,z=new Float32Array(w*h);
  const pt=new T.Vector3(),skin=portrait(T);
  let coords,lum,palette,previousColor;
  function paint(yaw,pose,day=true){
    const close=pose.portrait,pack=pose.pack,s=close?Math.min(size/.39,w/.262):pack?Math.min(size/.88,w/.50):Math.min(size/1.94,w/.82);
    avatar.update(pose);avatar.root.updateMatrixWorld(true);mesh.skeleton.update();
    const geo=mesh.geometry,{position,color,normal,skinIndex,skinWeight}=geo.attributes;
    const idx=geo.index.array,m=mesh.skeleton.boneMatrices,co=Math.cos(yaw),si=Math.sin(yaw);
    if(!coords||coords.length!==position.count*3){coords=new Float32Array(position.count*3);lum=new Float32Array(position.count)}
    const v=coords;
    // Perspective around the projected foot, including the camera's shoulder offset.
    const D=full?Math.max(1.35,pose.distance||1000):1000;
    const eye=pose.eye??1.6,offset=pose.offset||0;
    for(let j=0,i=0;j<position.count;j++,i+=3){
      pt.fromBufferAttribute(position,j);
      let x=0,y=0,d=0,nx=0,ny=0,nz=0;
      for(let u=j*4;u<j*4+4;u++){
        let a=skinWeight.array[u];if(!a)continue;
        let b=skinIndex.array[u]*16;
        x+=a*(m[b]*pt.x+m[b+4]*pt.y+m[b+8]*pt.z+m[b+12]);
        y+=a*(m[b+1]*pt.x+m[b+5]*pt.y+m[b+9]*pt.z+m[b+13]);
        d+=a*(m[b+2]*pt.x+m[b+6]*pt.y+m[b+10]*pt.z+m[b+14]);
        let n=normal.array;
        nx+=a*(m[b]*n[i]+m[b+4]*n[i+1]+m[b+8]*n[i+2]);
        ny+=a*(m[b+1]*n[i]+m[b+5]*n[i+1]+m[b+9]*n[i+2]);
        nz+=a*(m[b+2]*n[i]+m[b+6]*n[i+1]+m[b+10]*n[i+2]);
      }
      const depth=co*d-si*x,dx=co*x+si*d,perspective=full?depth/(D-depth):0;
      v[i]=w*.5+(dx+(dx+offset)*perspective)*s;
      v[i+1]=close?h*.5+(1.615-y)*s:pack?h*.5+(1.235-y)*s:full?h-size*.03-(y+(y-eye)*perspective)*s:h*.5+(.91-y)*s;
      v[i+2]=depth;
      const rim=Math.max(0,1-Math.abs(co*nz-si*nx));
      lum[j]=.49+.23*ny+.25*rim**3+.72*Math.max(0,-.65*(co*nx+si*nz)+.55*ny+.46*(co*nz-si*nx));
    }
    z.fill(-Infinity);buf.fill(0);
    const warmth=pose.warmth||0;
    const uv=geo.attributes.portraitUV.array,pix=skin.pixels,n=skin.size;
    if(previousColor!==color){
     palette=Float32Array.from(color.array,c=>255*Math.pow(Math.max(0,c),.455));previousColor=color
    }
    const rgb=palette,cloth=geo.attributes.fabric.array;
    for(let k=0;k<idx.length;k+=3){
      const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2],x=v[a],y=v[a+1],bx=v[b]-x,by=v[b+1]-y,cx=v[c]-x,cy=v[c+1]-y;
      if(close&&y>h&&v[b+1]>h&&v[c+1]>h)continue;
      const A=a/3*4,B=b/3*4,C=c/3*4,kind=uv[A+3];
      const det=bx*cy-by*cx;if(Math.abs(det)<.001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),x1=Math.min(w-1,Math.floor(Math.max(x,v[b],v[c]))),
        y0=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[c+1]))),y1=Math.min(h-1,Math.floor(Math.max(y,v[b+1],v[c+1])));
      if(x0>x1||y0>y1)continue;
      const r=rgb[a]*((day?1:.74)+warmth*.32),green=rgb[a+1]*((day?1:.84)+warmth*.095),blue=rgb[a+2]*((day?1:.99)-warmth*.17);
      for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
        const u=((i-x)*cy-(j-y)*cx)/det,t=(bx*(j-y)-by*(i-x))/det,q=1-u-t;
        if(u<-.00001||t<-.00001||q<-.00001)continue;
        const depth=q*v[a+2]+u*v[b+2]+t*v[c+2],p=j*w+i;
        if(z[p]>=depth)continue;
        z[p]=depth;
        const weave=cloth[a/3]&&size>190?1+(((i*157+j*337)%89)/89-.5)*.082:1;
        const f=(q*lum[a/3]+u*lum[b/3]+t*lum[c/3])*weave;
        if(pix&&kind){
          const a0=(q*uv[A]+u*uv[B]+t*uv[C])*n|0,a1=(q*uv[A+1]+u*uv[B+1]+t*uv[C+1])*2*n|0;
          const off=4*(a0+a1*n),blend=q*uv[A+2]+u*uv[B+2]+t*uv[C+2];
          const light=kind===1?.73+.27*f:kind===5?.62+.38*f:.32+.68*f;
          if(kind===1||kind===4){
            buf[p*4]=r*light*(1+blend*(pix[off]/(kind===1?209:89)-1));
            buf[p*4+1]=green*light*(1+blend*(pix[off+1]/(kind===1?154:92)-1));
            buf[p*4+2]=blue*light*(1+blend*(pix[off+2]/(kind===1?123:74)-1))
          }else{
            const tone=light*(1+blend*(Math.min(2,pix[off]/(kind===2?173:kind===3?69:50))-1));
            buf[p*4]=r*tone;buf[p*4+1]=green*tone;buf[p*4+2]=blue*tone
          }
        }else{
          buf[p*4]=r*f;buf[p*4+1]=green*f;buf[p*4+2]=blue*f
        }
        buf[p*4+3]=255;
      }
    }
    g.putImageData(im,0,0);return canvas;
  }
  return {paint,canvas,bones:mesh.skeleton.bones,setAppearance:avatar.setAppearance,dispose:avatar.dispose};
}
export function softwarePreview(host,a){
  let mode='face',yaw=Math.PI-.11,af=0,active=true,model,ratio;
  const draw=()=>{
    af=0;if(!active)return;
    const nextRatio=host.clientWidth/Math.max(1,host.clientHeight);
    if(!model||Math.abs(nextRatio-ratio)>.003){
      model?.dispose();ratio=nextRatio;
      model=softwareHiker(a,Math.max(400,Math.min(704,host.clientHeight*2)),false,Math.max(.1,Math.min(2,ratio)));
      host.replaceChildren(model.canvas)
    }
    model.paint(yaw,{dt:.094,portrait:mode==='face',pack:mode==='pack'})
  };
  const schedule=()=>{if(!af&&active)af=requestAnimationFrame(draw)};
  const resize=new ResizeObserver(schedule);resize.observe(host);
  draw();portrait(T).ready.then(schedule);
  const idle=setInterval(()=>{if(mode==='face'&&!document.hidden)schedule()},94);
  return {setAppearance(next){a=next;model.setAppearance(next);schedule()},
    focus(view){mode=view;yaw=view==='pack'?.14:Math.PI-.11;schedule()},
    turn(d){yaw+=d;schedule()},dispose(){active=false;clearInterval(idle);resize.disconnect();cancelAnimationFrame(af);model.dispose();model.canvas.remove()}};
}
