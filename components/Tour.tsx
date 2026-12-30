"use client";
import dynamic from "next/dynamic";
import {useCallback,useEffect,useRef,useState,type CSSProperties,type PointerEvent} from "react";
import {ArrowLeft,ArrowRight,RotateCcw,Focus,Undo2,Redo2,Droplets,Check,Plus} from "lucide-react";
import {front,clamp,useBath} from "../lib/bathroom";
import client from "../content/client.json";
import Preloader from "./Preloader";
import HouseMark from "./HouseMark";
import Walkthrough,{go} from "./Walkthrough";
import {useDesign} from "../lib/home/finishes";
import {useTour} from "../lib/timeline";
import {keepSaved} from "../lib/plan/store";
import SiteLinks from "./SiteLinks";
import Plan,{PlanButton} from "./Plan";
const World=dynamic(()=>import("./world/World"),{ssr:false});

function Bathroom({active,exit}:{active:boolean;exit:()=>void}){
  const [ready,setReady]=useState(false);
  const [failed,setFailed]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [supported]=useState(()=>{
    if(typeof window==="undefined") return false;
    const context=document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  });
  const loaded=useCallback(()=>setReady(true),[]);
  const failedLoad=useCallback(()=>setFailed(true),[]);
  const entered=useRef(0);
  const drag=useRef<{x:number;y:number}|null>(null);
  const {progress,target,water,moving,start,skip,redo,view}=useBath();
  const done=progress===1&&!moving;
  const flat=failed||!supported;
  const instant=flat||reduced;
  useEffect(()=>{
    if(!active) return;
    entered.current=performance.now();
    document.querySelector<HTMLButtonElement>(".back")?.focus();
    const escape=(event:KeyboardEvent)=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"&&!event.repeat){
        const bath=useBath.getState();
        if(!bath.moving&&(event.shiftKey?bath.redo:bath.progress===1)){event.preventDefault();bath.start(event.shiftKey?1:0,failed||!supported||media.matches);}
        return;
      }
      if(event.altKey||event.ctrlKey||event.metaKey||event.repeat) return;
      if(event.key==="Escape"&&useBath.getState().moving) useBath.getState().skip();
      else if(event.key==="Escape") exit();
    };
    window.addEventListener("keydown",escape);
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const check=()=>{setReduced(media.matches);if(media.matches) useBath.getState().skip();};
    check();media.addEventListener("change",check);
    return ()=>{useBath.getState().skip();window.removeEventListener("keydown",escape);media.removeEventListener("change",check);};
  },[active,exit,failed,supported]);
  function face(dx=0,dy=0,zoom=0){
    const s=useBath.getState();
    if(s.moving||flat) return;
    s.face({yaw:s.goal.yaw+dx,pitch:clamp(s.goal.pitch+dy,-1.52,1.52),fov:clamp(s.goal.fov+zoom,42,86)},reduced);
  }
  function move(e:PointerEvent){
    const p=drag.current;
    if(!p) return;
    face((p.x-e.clientX)*.003,(e.clientY-p.y)*.003);
    drag.current={x:e.clientX,y:e.clientY};
  }
  function focus(){useBath.getState().face(front,instant);}
  function change(next:number){
    if(reduced&&document.startViewTransition) document.startViewTransition(()=>{start(next,true);});
    else start(next,instant);
  }
  // Project the near lip of the basin into the current viewport.
  const azimuth=Math.atan2(.71,1.575)-view.yaw;
  const down=.99/Math.hypot(.71,1.575);
  const depth=Math.cos(azimuth)*Math.cos(view.pitch)-down*Math.sin(view.pitch);
  const scale=50/(Math.tan(view.fov*Math.PI/360)*depth);
  const x=Math.sin(azimuth)*scale;
  const y=(down*Math.cos(view.pitch)+Math.cos(azimuth)*Math.sin(view.pitch))*scale;
  const busy=!ready&&!flat;
  return <>
    <div className="pan" role="region" tabIndex={0} aria-label="Look around the bathroom with arrow keys. Plus and minus zoom. Home faces the tub."
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY};}}
      onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}}
      onWheel={e=>{
        e.stopPropagation();
        if(e.ctrlKey||moving||performance.now()-entered.current<650) return;
        face(0,0,clamp(-e.deltaY*.04,-7,7));
      }}
      onKeyDown={e=>{
        const keys:Record<string,()=>void>={ArrowUp:()=>face(0,.12),ArrowDown:()=>face(0,-.12),ArrowLeft:()=>face(-.2),ArrowRight:()=>face(.2),Home:focus,"+":()=>face(0,0,-5),"=":()=>face(0,0,-5),"-":()=>face(0,0,5)};
        if(keys[e.key]){e.preventDefault();keys[e.key]();}
      }}>
      {!flat&&<World active={active} ready={loaded} fail={failedLoad}/>}
      <div className="poster" style={{opacity:ready&&!flat?0:1,backgroundImage:flat?"url(/scene/"+(done?"after":"before")+".webp)":"url(/panorama/"+(done?"shower":"preview")+".webp)"}}/>
    </div>
    <div className="veil"/>
    {!flat&&ready&&!moving&&depth>.25&&Math.abs(x)<58&&y<28&&y> -35&&
      <button className="marker" title={done?"Restore tub":"Try shower"} aria-label={done?"Restore tub":"Try shower"} onClick={()=>change(done?0:1)}
        style={{left:"calc(50% + "+x+"vh)",top:50+y+"%"}}>{done?<RotateCcw size={20}/>:<Plus/>}</button>}
    <aside className="editor" aria-label="Bathroom customization">
      <div className="editor-head">
        <h2>Bathroom</h2>
        <button aria-label="Undo" disabled={!done||busy} onClick={()=>change(0)}><Undo2/></button>
        <button aria-label="Redo" disabled={!redo||moving||busy} onClick={()=>change(1)}><Redo2/></button>
      </div>
      <p aria-live="polite">{busy?"Loading the room…":moving?"Updating your bathroom…":done?"Step-free shower \u00b7 Original finishes":"Freestanding tub \u00b7 Original finishes"}</p>
      <div className="choices">
        {["Tub","Shower"].map((name,i)=><button key={name} aria-pressed={!moving&&progress===i}
          disabled={moving||busy} onClick={()=>{if(progress!==i)change(i);}}>
          <span style={{backgroundImage:"url(/panorama/"+(i?"shower":"preview")+".webp)"}}/>
          {name}{!moving&&progress===i&&<Check size={17}/>}
        </button>)}
      </div>
      {moving&&<div className="editor-row"><button onClick={()=>change(1-target)}><RotateCcw/>Reverse</button>
        <button onClick={skip}>Skip <ArrowRight/></button></div>}
      {done&&!instant&&!busy&&<button className="water" onClick={()=>useBath.setState({water:!water})}><Droplets/>{water?"Turn water off":"Turn water on"}</button>}
    </aside>
    {!flat&&<button className="center" onClick={focus} disabled={moving}><Focus size={19}/>Center view</button>}
  </>;
}

export default function Tour(){
  const [loading,setLoading]=useState(true);
  const finish=useCallback(()=>setLoading(false),[]);
  const [preview,setPreview]=useState(false);
  const [planning,setPlanning]=useState(false);
  useEffect(()=>keepSaved(),[]);
  function plan(){
    useTour.getState().pause();
    useDesign.getState().select(null);
    setPlanning(true);
  }
  function closePlan(){
    setPlanning(false);
    requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>(".plan-open")?.focus());
  }
  function open(){
    useTour.getState().pause();
    const {shower,water}=useDesign.getState();
    useBath.setState({...useBath.getInitialState(),progress:Number(shower),target:Number(shower),water});
    setPreview(true);
  }
  const close=useCallback(()=>{
    const {target,water}=useBath.getState();
    const design=useDesign.getState();
    if(design.shower!==Boolean(target)) design.toggle();
    useDesign.setState({water});
    setPreview(false);
    requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>(".bath-choices button:last-child")?.focus());
  },[]);
  return <main className={preview?"bathroom":"house"} style={{"--accent":client.accent} as CSSProperties}>
    {loading&&<Preloader company={client.name} finish={finish}/>}
    <div inert={preview||loading}>
      <a className="skip" href="#controls">Skip to rooms</a>
      <header>
        <button className="brand" aria-label="House overview" onClick={()=>go(0)}><HouseMark/>{client.name}</button>
        <SiteLinks/>
        <PlanButton onOpen={plan}/>
      </header>
      <Walkthrough active={!preview&&!loading&&!planning} onPreview={open}/>
    </div>
    {planning&&<Plan close={closePlan} edit={room=>{setPlanning(false);go(room);}}/>}
    {preview&&<div className="detail" role="dialog" aria-modal="true" aria-label="Bathroom preview">
      <button className="back" onClick={close}><ArrowLeft/>Back to walkthrough</button>
      <Bathroom active exit={close}/>
    </div>}
    <p className="disclaimer">{client.note}</p>
  </main>;
}
