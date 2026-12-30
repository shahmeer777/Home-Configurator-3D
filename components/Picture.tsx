"use client";

import { useCallback,useEffect,useRef,type PointerEvent } from "react";
import { items,useDesign } from "../lib/home/finishes";
import { itemAt,loadLayers,plateOf,tint } from "../lib/home/plates";

// In picture mode the encoded red channel identifies the editable surface at each pixel.
export function Picture({room}:{room:number}){
  const {colors,shower}=useDesign();
  const canvas=useRef<HTMLCanvasElement>(null);
  const base=plateOf(room,shower);
  const cache=useRef<{base:string;layers:Promise<ImageData[]>}|null>(null);
  const layers=useCallback(()=>{
    if(cache.current?.base!==base){
      cache.current={base,layers:loadLayers(base)};
    }
    return cache.current.layers;
  },[base]);
  const touch=useRef<[number,number]|null>(null);
  async function tap(event:PointerEvent<HTMLDivElement>){
    const start=touch.current;
    touch.current=null;
    if(!room||!start||Math.hypot(event.clientX-start[0],event.clientY-start[1])>8) return;
    const rect=event.currentTarget.getBoundingClientRect();
    const scale=Math.min(rect.width/1280,rect.height/720);
    const x=Math.floor(640+(event.clientX-rect.left-rect.width/2)/scale);
    const y=Math.floor(360+(event.clientY-rect.top-rect.height/2)/scale);
    if(x<0||x>=1280||y<0||y>=720) return;
    const result=await layers().catch(()=>null);
    if(!result||base!==cache.current?.base||!canvas.current) return;
    const key=itemAt(result[1],x,y);
    if(key&&items[key][0]===room) useDesign.getState().select(key);
  }
  useEffect(()=>{
    const screen=canvas.current;
    if(!screen) return;
    if(!Object.keys(colors).length){
      screen.hidden=true;
      return;
    }
    if(cache.current?.base!==base) screen.hidden=true;
    let active=true;
    layers().then(result=>{
      if(!active) return;
      screen.getContext("2d")?.putImageData(tint(result,colors),0,0);
      screen.hidden=false;
    }).catch(()=>{if(active) screen.hidden=true;});
    return ()=>{active=false;};
  },[base,colors,layers]);
  return <div className="still" onPointerDown={e=>{touch.current=[e.clientX,e.clientY];}}
    onPointerUp={tap} style={{pointerEvents:"auto",backgroundImage:"url("+base+"photo.webp)"}}>
    <canvas ref={canvas} width={1280} height={720}/>
  </div>;
}
