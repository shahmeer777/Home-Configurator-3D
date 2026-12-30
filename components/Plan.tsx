"use client";

import {useEffect,useRef,useState} from "react";
import {ClipboardList,Download,Pencil,X} from "lucide-react";
import {useDesign} from "../lib/home/finishes";
import {loadLayers,plateOf} from "../lib/home/plates";
import {designedRooms,homePlan,planRooms} from "../lib/plan/summary";
import {nameLimit,noteLimit,usePlan} from "../lib/plan/store";
import client from "../content/client.json";

export function PlanButton({onOpen}:{onOpen:()=>void}){
  const colors=useDesign(s=>s.colors),shower=useDesign(s=>s.shower);
  const count=designedRooms({colors,shower});
  // Pulse while the design has changes the visitor has not yet seen in the plan.
  const design=JSON.stringify([colors,shower]);
  const [seen,setSeen]=useState("");
  const state=count?design===seen?" ready":" ready pulse":"";
  return <button className={"plan-open"+state} onClick={()=>{setSeen(design);onOpen();}}
    aria-label={"My plan, "+count+" of 6 rooms customized"+(count?", free PDF":"")}>
    <ClipboardList size={20}/>My plan<span>{count?"Free PDF":"0/6"}</span>
  </button>;
}

function Preview({room}:{room:number}){
  const colors=useDesign(s=>s.colors),shower=useDesign(s=>s.shower);
  const holder=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let active=true;
    Promise.all([loadLayers(plateOf(room,shower)),import("../lib/plan/document")]).then(([layers,{compose}])=>{
      if(active) holder.current?.replaceChildren(compose(layers,colors,640));
    }).catch(()=>{});
    return ()=>{active=false;};
  },[room,colors,shower]);
  return <div className="plan-picture" ref={holder} aria-hidden="true"/>;
}

export default function Plan({close,edit}:{close:()=>void;edit:(room:number)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const colors=useDesign(s=>s.colors),shower=useDesign(s=>s.shower);
  const {name,notes,rename,note}=usePlan();
  const [status,setStatus]=useState<"idle"|"busy"|"done"|"failed">("idle");
  const rooms=homePlan({colors,shower});
  const count=rooms.filter(r=>r.changes).length;
  useEffect(()=>{
    const element=dialog.current;
    element?.showModal();
    return ()=>element?.close();
  },[]);
  async function download(){
    setStatus("busy");
    try{
      const {downloadPlan}=await import("../lib/plan/document");
      await downloadPlan({colors,shower,name,notes});
      setStatus("done");
    }catch{setStatus("failed");}
  }
  return <dialog ref={dialog} className="plan" aria-labelledby="plan-title" onCancel={e=>{e.preventDefault();close();}}>
    <div className="plan-head">
      <div>
        <h2 id="plan-title">{count===planRooms.length?"Your home is ready.":"My plan"}</h2>
        <p>{count} of {planRooms.length} rooms customized. Saved on this device.</p>
      </div>
      <button aria-label="Close my plan" onClick={close}><X/></button>
    </div>
    <div className="plan-body" tabIndex={-1}>
      <label className="plan-name">Home name (optional)
        <input type="text" value={name} maxLength={nameLimit} autoComplete="off" onChange={e=>rename(e.target.value)}/>
      </label>
      <ul>
        {rooms.map(({room,name,rows,converted,changes})=><li key={room}>
          <Preview room={room}/>
          <div className="plan-room">
            <h3>{name}</h3>
            <button aria-label={"Edit "+name} onClick={()=>edit(room)}><Pencil size={16}/>Edit</button>
          </div>
          {changes?<ul className="plan-changes">
            {converted&&<li>Step-free shower</li>}
            {rows.filter(r=>r.changed).map(r=><li key={r.key}><i style={{backgroundColor:r.chosen[0]}}/>{r.label}: {r.color==="Custom color"?r.chosen[0]:r.color}</li>)}
          </ul>:<p>Kept as shown</p>}
          <label>Note for your builder or designer
            <textarea rows={2} maxLength={noteLimit} value={notes[room]??""} onChange={e=>note(room,e.target.value)}/>
          </label>
        </li>)}
      </ul>
      <p>{client.note}</p>
    </div>
    <div className="plan-foot">
      <p role="status">{status==="busy"?"Preparing your pictures…":status==="done"?"Your plan has been downloaded.":
        status==="failed"?"The PDF could not be made. Check your connection and try again.":"A free PDF to print or send."}</p>
      <button onClick={close}>Keep designing</button>
      <button className="action" disabled={status==="busy"} onClick={download}><Download size={20}/>{status==="busy"?"Preparing…":"Download PDF"}</button>
    </div>
  </dialog>;
}
