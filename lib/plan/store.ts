import {create} from "zustand";
import {items,useDesign,type Changes,type Item} from "../home/finishes";

type Notes=Record<number,string>;
type Plan={name:string;notes:Notes;rename:(name:string)=>void;note:(room:number,text:string)=>void};
export const usePlan=create<Plan>((set,get)=>({
  name:"",notes:{},
  rename:name=>set({name}),
  note:(room,text)=>set({notes:{...get().notes,[room]:text}}),
}));
export const nameLimit=60,noteLimit=280;

const slot="make-it-home:v1";
const record=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);

// Saved data may come from an older version, so keep only the values this one understands.
export function parseSaved(raw:string|null){
  let data:unknown;
  try{data=JSON.parse(raw??"");}catch{return null;}
  if(!record(data)) return null;
  const colors:Changes={};
  if(record(data.colors)) for(const [key,value] of Object.entries(data.colors)){
    if(Object.hasOwn(items,key)&&typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value)) colors[key as Item]=value;
  }
  const notes:Notes={};
  if(record(data.notes)) for(let room=1;room<=6;room++){
    const text=data.notes[room];
    if(typeof text==="string"&&text) notes[room]=text.slice(0,noteLimit);
  }
  return {colors,notes,shower:data.shower===true,name:typeof data.name==="string"?data.name.slice(0,nameLimit):""};
}

// Restore the last design, then save each change on this device. Private browsing may refuse storage.
export function keepSaved(){
  try{
    const saved=parseSaved(localStorage.getItem(slot));
    if(saved){
      useDesign.setState({colors:saved.colors,shower:saved.shower});
      usePlan.setState({name:saved.name,notes:saved.notes});
    }
  }catch{}
  const save=()=>{
    const {colors,shower}=useDesign.getState(),{name,notes}=usePlan.getState();
    try{localStorage.setItem(slot,JSON.stringify({colors,shower,name,notes}));}catch{}
  };
  const stops=[
    useDesign.subscribe((now,last)=>{if(now.colors!==last.colors||now.shower!==last.shower) save();}),
    usePlan.subscribe(save),
  ];
  return ()=>stops.forEach(stop=>stop());
}
