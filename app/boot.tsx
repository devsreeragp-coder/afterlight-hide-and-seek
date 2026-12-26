"use client";
import {useEffect, useState} from "react";

export default function Boot(){
  const [status,setStatus]=useState("loading");
  useEffect(()=>{
    const game=document.getElementById("game");
    if(!game)return;
    const script=document.querySelector<HTMLScriptElement>("script[data-game]")??document.createElement("script");
    function ready(){
      game?.removeAttribute("inert");
      setStatus("ready");
    }
    function failed(){setStatus("failed")}
    script.addEventListener("load",ready);
    script.addEventListener("error",failed);
    if(!script.isConnected){
      script.type="module";
      script.dataset.game="";
      script.src="/play.js?v=100.1";
      document.body.append(script);
    }else if(!game.hasAttribute("inert"))ready();
    return ()=>{
      script.removeEventListener("load",ready);
      script.removeEventListener("error",failed);
    }
  },[]);
  if(status==="ready")return null;
  return <div role="status" className="startup">
    {status==="failed"?<button onClick={()=>location.reload()}>Game couldn’t load · Retry</button>:"Loading game…"}
  </div>;
}
