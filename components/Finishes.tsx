"use client";

import { Check, ChevronDown, Pipette, Redo2, RotateCcw, Undo2, X } from "lucide-react";
import { useDesign,items,options,tones,type Item } from "../lib/home/finishes";
import { rooms } from "../lib/path/route";

export function Finishes(){
  const {selected:key,select,colors,color,shower,undo,redo,past,future,reset}=useDesign();
  if(!key) return null;
  const [room,label,original]=items[key];
  const value=colors[key]??original;
  const name=tones.find(([,c])=>c===value)?.[0]??(colors[key]?value.toUpperCase():"Original");
  const side=key==="vanity"||key==="upper"||key==="panels"||key==="frames"?"left":"right";
  return <aside data-panel="" className={"finishes "+side} aria-label="Customize room">
    <div className="panel-head">
      <span>{rooms[room].name}</span>
      <button aria-label="Close colors" onClick={()=>select(null)}><X size={21}/></button>
    </div>
    <label className="item">
      <select aria-label="Choose furniture or finish" value={key}
        onChange={e=>select(e.target.value as Item)}>
        {options(room,shower).map(id=><option key={id} value={id}>{items[id][1]}</option>)}
      </select>
      <ChevronDown size={20}/>
    </label>
    <div role="group" aria-label={label+" colors"} className="tones">
      {tones.map(([name,hex])=><button key={hex} aria-label={name} aria-pressed={value===hex}
        title={name} onClick={()=>color(key,hex)}>
        <i style={{backgroundColor:hex}}>{value===hex&&<Check size={19}/>}</i>
      </button>)}
      <label className="custom" title="Custom color"><Pipette size={21}/>
        <input type="color" aria-label="Custom color" value={value}
          onChange={e=>color(key,e.target.value)}/>
      </label>
    </div>
    <div className="selected-color">
      <span role="status"><i style={{backgroundColor:value}}/>{name}</span>
      <button disabled={!colors[key]} onClick={()=>color(key)}>Original</button>
    </div>
    <div className="history">
      <button disabled={!past.length} onClick={undo} aria-label="Undo" title="Undo"><Undo2 size={20}/></button>
      <button disabled={!future.length} onClick={redo} aria-label="Redo" title="Redo"><Redo2 size={20}/></button>
      <button disabled={!Object.keys(colors).length&&!shower} onClick={reset}><RotateCcw size={16}/>Reset home</button>
    </div>
  </aside>;
}
