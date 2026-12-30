import { create } from "zustand";

// Each finish binds to a set of model parts, independent of the camera position.
export const items = {
  runner: [1,"Entry rug","#833b29"],
  bench: [1,"Bench","#e7d6b6"],
  sofa: [2,"Sofa","#93a58b"],
  pillows: [2,"Cushions","#b45936"],
  coffee: [2,"Coffee table","#93522e"],
  rug: [2,"Living room rug","#93a58b"],
  lower: [3,"Base cabinets","#15483e"],
  upper: [3,"Wall cabinets","#bb8355"],
  worktop: [3,"Countertop","#c5b397"],
  hardware: [3,"Handles & tap","#daa15b"],
  panels: [4,"Wall panels","#15483e"],
  carpet: [4,"Hall runner","#b45936"],
  frames: [4,"Picture frames","#93522e"],
  bed: [5,"Bed linen","#fff8ea"],
  frame: [5,"Bed frame","#93522e"],
  blanket: [5,"Throw blanket","#b45936"],
  tables: [5,"Bedside tables","#60351f"],
  mat: [5,"Bedroom rug","#345660"],
  tile: [6,"Wall tiles","#15483e"],
  tub: [6,"Bathtub","#fff8ea"],
  vanity: [6,"Vanity","#93522e"],
  fittings: [6,"Bath fittings","#daa15b"],
  stone: [6,"Floor tiles","#c5b397"],
} as const;

export type Item=keyof typeof items;
export const keys=Object.keys(items) as Item[];
export const options=(room:number,shower:boolean)=>keys.filter(k=>items[k][0]===room&&!(shower&&k==="tub"));
export const tones=[
  ["Linen","#efe2ca"],["Sage","#93ab90"],["Pine","#155448"],["Ocean","#37658b"],
  ["Terracotta","#bd5d41"],["Rose","#cc8790"],["Honey","#d69c51"],["Walnut","#674333"],["Slate","#343d49"],
] as const;
export type Changes=Partial<Record<Item,string>>;
type Design={colors:Changes;shower:boolean};
type State=Design & {
  installed:boolean;
  water:boolean;
  flow:()=>void;
  selected:Item|null;
  past:Design[];
  future:Design[];
  select:(key:Item|null)=>void;
  color:(key:Item,value?:string)=>void;
  toggle:()=>void;
  undo:()=>void;
  redo:()=>void;
  reset:()=>void;
};
const snapshot=({colors,shower}:Design)=>({colors,shower});
export const useDesign=create<State>((set,get)=>{
  function change(next:Design){
    const s=get();
    const selected=next.shower&&s.selected==="tub"?"tile":s.selected;
    set({...next,selected,past:[...s.past.slice(-39),snapshot(s)],future:[]});
  }
  function history(undo:boolean){
    const s=get(),from=undo?s.past:s.future;
    const next=from.at(-1);
    if(!next) return;
    const selected=next.shower&&s.selected==="tub"?"tile":s.selected;
    const past=undo?s.past.slice(0,-1):[...s.past,snapshot(s)];
    const future=undo?[...s.future,snapshot(s)]:s.future.slice(0,-1);
    set({...next,selected,past,future});
  }
  return {
    installed:false,water:true,flow:()=>set({water:!get().water}),
    selected:null,colors:{},shower:false,past:[],future:[],
    select:selected=>set({selected}),
    color:(key,value)=>{
      const {colors,shower}=get();
      if(colors[key]===value) return;
      const next={...colors};
      if(value) next[key]=value;
      else delete next[key];
      change({colors:next,shower});
    },
    toggle:()=>{set({water:true});change({colors:get().colors,shower:!get().shower});},
    undo:()=>history(true),redo:()=>history(false),
    reset:()=>change({colors:{},shower:false}),
  };
});
