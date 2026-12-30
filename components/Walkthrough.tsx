"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { ArrowDown, ArrowRight, Palette } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useTour } from "../lib/timeline";
import { bathroom, chapter, clear, ease, overview, roomAt, rooms, type Point } from "../lib/path/route";
import { items,options,useDesign,type Item } from "../lib/home/finishes";
import { prepareWalking,changeBathroom } from "../lib/path/walk";
import { Finishes } from "./Finishes";
import client from "../content/client.json";
import { Picture } from "./Picture";

const World=dynamic(()=>import("./world/WalkWorld"),{ssr:false});
const movement=new Set(["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown","q","e"]);
type Pick=(x:number,y:number)=>{item?:Item;point:Point;floor:boolean}|undefined;
export type SceneProps={ready:()=>void;pick:RefObject<Pick|null>};

export function currentRoom(state:ReturnType<typeof useTour.getState>){
  return state.manual?roomAt(state.manual):chapter(state.time);
}

export function go(room:number){
  const tour=useTour.getState();
  tour.pause();
  useDesign.getState().select(null);
  if(room===1&&tour.time<rooms[1].time&&document.querySelector(".scene canvas[data-time]")){
    useTour.setState({target:rooms[1].time});
    return;
  }
  const change=()=>useTour.getState().seek(rooms[room].time);
  if(document.startViewTransition&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    document.startViewTransition(change);
  } else change();
}

function useWalk(active:boolean){
  const [supported,setSupported]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const ready=useCallback(()=>setLoaded(true),[]);
  const reduced=useReducedMotion();
  const live=supported&&!reduced;
  useEffect(()=>useDesign.subscribe((state,last)=>{
    if(state.shower===last.shower) return;
    changeBathroom(state.shower);
    const tour=useTour.getState();
    if(tour.manual){
      tour.pause();
      if(!clear(tour.manual)) tour.seek(bathroom);
    }
  }),[]);
  useEffect(()=>{
    // Let the loader paint before asking the browser for a graphics context.
    const frame=requestAnimationFrame(()=>{
      const context=document.createElement("canvas").getContext("webgl2");
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      setSupported(Boolean(context));
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);
  useEffect(()=>{
    if(!active) return;
    let last=performance.now(),frame=0,nextWheel=0;
    const held=new Set<string>();
    const pressed=(...codes:string[])=>Number(codes.some(code=>held.has(code)));
    function step(dt:number){
      useTour.getState().move(pressed("w","arrowup")-pressed("s","arrowdown"),
        pressed("d","arrowright")-pressed("a","arrowleft"),pressed("e")-pressed("q"),dt);
    }
    function advance(now:number){
      const state=useTour.getState();
      const dt=Math.max(0,Math.min(.06,(now-last)/1000));
      if(held.size) step(dt);
      else if(state.target!==state.time||state.route.length||state.returning) state.tick(dt);
      last=now;
      frame=requestAnimationFrame(advance);
    }
    function scroll(event:WheelEvent){
      if(event.ctrlKey||!event.deltaY||event.target instanceof Element&&event.target.closest("form,dialog,[data-panel],select")) return;
      event.preventDefault();
      held.clear();
      const now=performance.now();
      if(now<nextWheel) return;
      const state=useTour.getState();
      useDesign.getState().select(null);
      if(!live){
        nextWheel=now+440;
        return go(Math.min(6,Math.max(0,currentRoom(state)+Math.sign(event.deltaY))));
      }
      state.wheel(event.deltaY,event.deltaMode);
    }
    function key(event:KeyboardEvent){
      const design=useDesign.getState();
      const code=event.key.toLowerCase();
      if((event.ctrlKey||event.metaKey)&&code==="z"&&(design.selected||currentRoom(useTour.getState())===6)){
        event.preventDefault();
        return event.shiftKey?design.redo():design.undo();
      }
      if(event.altKey||event.ctrlKey||event.metaKey) return;
      const tour=useTour.getState();
      if(event.key==="Escape"){
        held.clear();
        if(design.selected) design.select(null);
        else if(tour.manual) tour.wheel(0,0);
        else tour.pause();
        return;
      }
      if(event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement) return;
      if(movement.has(code)){
        event.preventDefault();
        if(event.repeat) return;
        if(!live) return go(Math.min(6,Math.max(0,currentRoom(tour)+(["d","w","arrowright","arrowup","e"].includes(code)?1:-1))));
        design.select(null);
        held.add(code);
        step(.024);
        void prepareWalking();
      }
    }
    const release=(event:KeyboardEvent)=>held.delete(event.key.toLowerCase());
    const reset=()=>held.clear();
    frame=requestAnimationFrame(advance);
    window.addEventListener("wheel",scroll,{passive:false});
    window.addEventListener("keydown",key);
    window.addEventListener("keyup",release);
    window.addEventListener("blur",reset);
    window.addEventListener("pointerdown",reset);
    return ()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel",scroll);
      window.removeEventListener("keydown",key);
      window.removeEventListener("keyup",release);
      window.removeEventListener("blur",reset);
      window.removeEventListener("pointerdown",reset);
    };
  },[live,active]);
  return {live,loaded,ready};
}

function Scene({live,loaded,ready}:ReturnType<typeof useWalk>){
  const drag=useRef<{x:number;y:number;startY:number;mode:"tap"|"walk"|"look";fromHome:boolean}|null>(null);
  const hint=useRef<HTMLDivElement>(null);
  const pick=useRef<Pick|null>(null);
  const room=useTour(currentRoom);
  const shower=useDesign(s=>s.shower);
  const still=!live||!loaded;
  function hit(event:PointerEvent<HTMLDivElement>){
    const r=event.currentTarget.getBoundingClientRect();
    return pick.current?.(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height);
  }
  function down(event:PointerEvent<HTMLDivElement>){
    if(still||event.button!==0||!event.isPrimary) return;
    useTour.getState().pause();
    if(hint.current) hint.current.hidden=true;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current={x:event.clientX,y:event.clientY,startY:event.clientY,mode:"tap",fromHome:!room};
  }
  function move(event:PointerEvent<HTMLDivElement>){
    if(still||!event.isPrimary) return;
    const point=drag.current;
    if(!point){
      const tooltip=hint.current;
      if(!tooltip||event.pointerType!=="mouse") return;
      const target=hit(event);
      const label=target&&(room===0?rooms[roomAt(target.point)].name:target.item?items[target.item][1]:"");
      tooltip.hidden=!label;
      event.currentTarget.style.cursor=label?"pointer":room?"grab":"default";
      if(label){
        tooltip.textContent=label;
        tooltip.style.left=Math.min(event.clientX+16,innerWidth-180)+"px";
        tooltip.style.top=event.clientY-48+"px";
      }
      return;
    }
    const dx=event.clientX-point.x,dy=event.clientY-point.y;
    const touch=event.pointerType==="touch";
    if(point.mode==="tap"){
      if(Math.hypot(dx,dy)<(touch?9:4)) return;
      point.mode=touch&&Math.abs(dy)>Math.abs(dx)?"walk":"look";
      if(point.mode==="walk") useDesign.getState().select(null);
    }
    const tour=useTour.getState();
    if(point.mode==="walk"){
      tour.wheel(-dy*1800/Math.max(380,window.innerHeight),0);
    }else if(room){
      tour.look(touch?-dx:dx,dy);
    }
    point.x=event.clientX;
    point.y=event.clientY;
  }
  function up(event:PointerEvent<HTMLDivElement>){
    if(!event.isPrimary) return;
    const point=drag.current;
    drag.current=null;
    if(!point) return;
    if(point.mode==="walk"&&point.fromHome&&point.startY-event.clientY>45){
      if(useTour.getState().target<rooms[1].time) useTour.setState({target:rooms[1].time});
    }
    if(point.mode!=="tap") return;
    const target=hit(event);
    const design=useDesign.getState();
    if(!room&&target) return go(roomAt(target.point));
    if(target?.item&&!(target.item==="tub"&&shower)&&!event.shiftKey){
      return design.select(target.item);
    }
    if(design.selected) return design.select(null);
    if(target?.floor) useTour.getState().visit(target.point);
  }
  return <>
    <div className={"scene"+(live&&room?" walk":"")} aria-hidden="true"
      onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerLeave={()=>{if(hint.current) hint.current.hidden=true;}}
      onLostPointerCapture={e=>{if(e.isPrimary) drag.current=null;}}>
      {live&&<World ready={ready} pick={pick}/>}
      {still&&<Picture room={room}/>}
    </div>
    <div ref={hint} hidden className="tooltip" aria-hidden="true"/>
  </>;
}

export function Navigation({children}:{children?:React.ReactNode}){
  const current=useTour(currentRoom);
  const selected=useDesign(s=>s.selected);
  const shower=useDesign(s=>s.shower);
  const list=useRef<HTMLElement>(null);
  useEffect(()=>{
    const nav=list.current;
    const button=nav?.querySelector<HTMLButtonElement>("[aria-current]");
    if(!nav||!button) return;
    function center(){
      if(nav&&button&&nav.scrollWidth>nav.clientWidth){
        nav.scrollTo({left:button.offsetLeft+(button.offsetWidth-nav.clientWidth)/2,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
      }
    }
    const observer=new ResizeObserver(center);
    observer.observe(nav);
    return ()=>observer.disconnect();
  },[current]);
  function customize(){
    if(!current) return go(1);
    useTour.getState().pause();
    useDesign.getState().select(selected?null:options(current,shower)[0]);
  }
  return <footer id="controls" tabIndex={-1}>
    <nav ref={list} aria-label="Rooms">
      {rooms.slice(0,7).map(({name},index)=>
        <button key={name} aria-current={index===current?"location":undefined}
          onClick={()=>go(index)}>{name}</button>)}
    </nav>
    {children??<button className="action" aria-expanded={current?!!selected:undefined} onClick={customize}>
      {current?<><Palette size={21}/>{selected?"Done":"Customize"}</>:<>{client.action}<ArrowRight size={20}/></>}
    </button>}
  </footer>;
}

type Detail={onPreview:()=>void};

function BathActions({live,onPreview}:Detail&{live:boolean}){
  const {shower,water,installed,toggle,flow}=useDesign();
  return <div className="bath-choices">
    <button onClick={toggle}>{shower?(live&&!installed?"Reverse":"Restore tub"):"Try shower"}</button>
    {live&&installed&&shower&&<button onClick={flow}>{water?"Turn water off":"Turn water on"}</button>}
    <button onClick={onPreview}>{live?"360° preview":"Detailed preview"}</button>
  </div>;
}

function Caption({live,onPreview}:Detail&{live:boolean}){
  const opacity=useTour(s=>1-ease(overview,5.2,s.time));
  const current=useTour(currentRoom);
  const selected=useDesign(s=>s.selected);
  const desc=rooms[current];
  return <>
    <div className="sr" aria-live="polite">{desc.description}</div>
    {!current&&<div className="opening" style={{opacity}}>
      <h1>{client.headline}</h1>
      <p>{live?<><ArrowDown size={21}/><span className="mouse-copy">Scroll or choose a room</span><span className="touch-copy">Swipe up or choose a room</span></>:"Choose a room below"}</p>
    </div>}
    {current>0&&<section className="caption" aria-label="Current room">
      <div>{rooms[current].hour}</div>
      <h1>{rooms[current].name}</h1>
      {!selected&&current===6&&<BathActions live={live} onPreview={onPreview}/>}
      {!selected&&current!==6&&<p>{live?<><span className="mouse-copy">Click furniture to change its color.</span><span className="touch-copy">Swipe to walk. Drag sideways to look.</span></>:"Tap furniture to change its color."}</p>}
    </section>}
  </>;
}

export default function Walkthrough({onPreview,active}:Detail&{active:boolean}){
  const walk=useWalk(active);
  return <>
    <Scene {...walk}/>
    <div className="shade"/>
    <Caption live={walk.live} onPreview={onPreview}/>
    <Navigation/>
    <Finishes/>
  </>;
}

