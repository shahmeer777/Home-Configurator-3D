import { create } from "zustand";
export const front={yaw:.177,pitch:-.272,fov:74};
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export function angle(a:number){return Math.atan2(Math.sin(a),Math.cos(a));}
type View=typeof front;
type State={
  view:View;goal:View;progress:number;target:number;moving:boolean;water:boolean;redo:boolean;
  face:(view:View,instant?:boolean)=>void;
  start:(target:number,instant?:boolean)=>void;
  skip:()=>void;tick:(dt:number)=>void;
};
export const useBath=create<State>((set,get)=>({
  view:front,goal:front,progress:0,target:0,moving:false,water:true,redo:false,
  face:(goal,instant=false)=>set(instant?{goal,view:goal}:{goal}),
  start(target,instant=false){
    const {progress}=get();
    set({target,goal:front,water:true,redo:!target&&progress>0,moving:!instant&&progress!==target,
      ...(instant?{view:front,progress:target}:{})});
  },
  skip(){const {target}=get();set({view:front,goal:front,progress:target,moving:false});},
  tick(dt){
    const {goal,view,moving,target,progress}=get();
    const k=1-Math.exp(-dt*(moving?6:16));
    const delta=angle(goal.yaw-view.yaw);
    const error=Math.abs(delta)+Math.abs(goal.pitch-view.pitch)+Math.abs(goal.fov-view.fov)/60;
    const next=error<.0005?goal:{
      yaw:view.yaw+k*delta,pitch:view.pitch+k*(goal.pitch-view.pitch),fov:view.fov+k*(goal.fov-view.fov)
    };
    if(moving&&error<.012){
      const value=clamp(progress+(target?1:-1)*dt/5,0,1);
      set({view:goal,progress:value,moving:value!==target});
    }else if(next!==view) set({view:next});
  }
}));
