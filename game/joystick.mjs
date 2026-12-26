// A single finger owns movement. Other fingers can look, jump or talk.
export function bindStick(base, knob, change, win=window) {
  const listeners=new AbortController();
  let pointer=null, touch=null;
  function listen(on,event,fn) {
    on.addEventListener(event,fn,{passive:false,signal:listeners.signal});
  }
  function drag(pt) {
    const rect=base.getBoundingClientRect(), range=Math.min(rect.width,rect.height)*.34;
    if(!range)return;
    const x=pt.clientX-rect.left-rect.width/2, y=pt.clientY-rect.top-rect.height/2;
    const d=Math.hypot(x,y), scale=Math.min(1,d/range)/(d||1);
    const speed=d<range*.075?0:Math.min(1,Math.max(.22,d/range))/(d||1);
    change(x*speed,-y*speed);
    knob.style.transform='translate3d('+x*scale*range+'px,'+y*scale*range+'px,0)';
    base.classList.toggle('moving',speed>0);
  }
  function reset() {
    pointer=touch=null;
    knob.style.transform='';
    base.classList.remove('moving');
    change(0,0);
  }
  listen(base,'pointerdown',e=>{
    if(pointer!==null||touch!==null||e.button>0)return;
    pointer=e.pointerId;
    drag(e);
    try {base.setPointerCapture?.(pointer)} catch {}
    if(e.cancelable)e.preventDefault();
  });
  // Keep tracking outside the circle even when a WebView drops pointer capture.
  listen(win,'pointermove',e=>{
    if(e.pointerId!==pointer||touch!==null)return;
    if(e.pointerType==='mouse'&&!e.buttons){reset();return}
    drag(e);
  });
  for(const ev of ['pointerup','pointercancel'])listen(win,ev,e=>{
    if(e.pointerId===pointer){pointer=null;if(touch===null)reset()}
  });
  // On Android touch identifiers survive a cancelled or lost pointer stream.
  listen(base,'touchstart',e=>{
    if(touch!==null)return;
    const point=e.changedTouches[0];if(!point)return;
    touch=point.identifier;
    if(e.cancelable)e.preventDefault();
    drag(point);
  });
  const own=e=>Array.from(e.changedTouches).find(t=>t.identifier===touch);
  listen(win,'touchmove',e=>{
    const pt=own(e);if(!pt)return;
    if(e.cancelable)e.preventDefault();
    drag(pt);
  });
  for(const ev of ['touchend','touchcancel'])listen(win,ev,e=>{if(own(e))reset()});
  listen(win,'blur',reset);
  return {reset,dispose(){listeners.abort();reset()}};
}
export function movementVector(fw,sd,yaw){
  const n=Math.max(1,Math.hypot(fw,sd)),si=Math.sin(yaw),co=Math.cos(yaw);
  return [Math.round((co*sd-si*fw)*100/n),Math.round((-co*fw-si*sd)*100/n)];
}
