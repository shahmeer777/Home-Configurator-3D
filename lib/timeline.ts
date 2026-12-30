import { create } from "zustand";
import { angleDelta, bathroom, clamp, distance, overview, returnHome, enter,
  mix, nearest, pathTo, poseAt, rooms, type Point, type Pose } from "./path/route";
import { walk } from "./path/walk";
export { clamp, ease } from "./path/route";

export function wheelSeconds(delta: number, mode: number, time: number) {
  const pixels = delta * (mode === 1 ? 16 : mode === 2 ? 800 : 1);
  const nearFeature=rooms.slice(1).some(room=>Math.abs(room.time-time)<.9);
  const rate = nearFeature ? .006 : .009;
  return Math.sign(pixels) * Math.min(1.5, Math.abs(pixels) * rate);
}

type Playback = {
  time: number;
  target: number;
  manual: Pose|null;
  route: Point[];
  returning: boolean;
  seek: (time: number) => void;
  tick: (seconds: number) => void;
  wheel: (delta: number, mode: number) => void;
  move: (forward:number,right:number,turn:number,dt:number) => void;
  look: (dx:number,dy:number)=>void;
  visit: (point:Point)=>void;
  pause: ()=>void;
};

const guided={ manual:null, route:[], returning:false };
export const useTour = create<Playback>((set, get) => {
  function rejoin(){
    const {time,manual,returning}=get();
    if(!manual||returning) return;
    const link=nearest(manual,time);
    set({time:link.time,target:link.time,route:link.route,returning:true});
  }
  function explore(){
    const {manual,time,route,returning}=get();
    if(manual&&!route.length&&!returning) return manual;
    const at=Math.max(enter,Math.min(time,bathroom));
    const view=manual??poseAt(at);
    set({time:at,target:at,manual:view,returning:false,route:[]});
    return view;
  }
  return {
    ...guided,time:overview,target:overview,
    seek(value) {
      const time=value>=returnHome?overview:Math.max(overview,value);
      set({...guided,time,target:time});
    },
    pause(){
      set({target:get().time,returning:false,route:[]});
    },
    move(forward,right,turn,dt){
      const view=explore();
      const yaw=view.yaw+turn*dt*1.9;
      const stride=dt*1.65/Math.max(1,Math.hypot(forward,right));
      const x=stride*(forward*Math.sin(yaw)+right*Math.cos(yaw));
      const z=stride*(-forward*Math.cos(yaw)+right*Math.sin(yaw));
      const next=walk(view,{x,z});
      set({manual:{...view,...next,yaw}});
    },
    look(dx,dy){
      const view=explore();
      set({manual:{...view,yaw:view.yaw+dx*.004,pitch:Math.max(-1.17,Math.min(.96,view.pitch-dy*.004))}});
    },
    visit(point){
      const view=explore();
      if(point.x<0||point.z<0||point.x>12.8||point.z>9.1) return;
      set({route:pathTo(view,point)});
    },
    tick(seconds){
      const {time,target,seek,manual,route,returning}=get();
      if(manual){
        const next=route[0],goal=poseAt(time);
        const gap=next?distance(manual,next):0;
        const step=gap?clamp(seconds*2.08/gap):1;
        const yaw=returning?angleDelta(manual.yaw,goal.yaw):0;
        const pitch=returning?goal.pitch-manual.pitch:0;
        if(!next && returning && Math.abs(yaw)+Math.abs(pitch)<.003) return set(guided);
        if(!next&&!returning) return;
        const turn=1-Math.exp(-7*seconds);
        set({manual:{
          x:next?mix(manual.x,next.x,step):manual.x,z:next?mix(manual.z,next.z,step):manual.z,
          yaw:manual.yaw+yaw*turn,pitch:manual.pitch+pitch*turn,
        },route:step===1?route.slice(1):route});
      } else if(target!==time){
        const gap=target-time;
        const speed=2.65;
        if(Math.abs(gap)<.002) return seek(target);
        const step=Math.min(speed*seconds,Math.abs(gap)*(1-Math.exp(-7*seconds)));
        set({time:time+Math.sign(gap)*step});
      }
    },
    wheel(delta,mode){
      rejoin();
      const {time,target}=get();
      const change=wheelSeconds(delta,mode,time);
      const base=(target-time)*change<0?time:target;
      const next=clamp(time+Math.max(-2.1,Math.min(2.1,base+change-time)),bathroom);
      set({target:Math.max(overview,next)});
    },
  };
});
