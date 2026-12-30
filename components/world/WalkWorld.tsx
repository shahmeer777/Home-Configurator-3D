"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as T from "three";
import { useTour } from "../../lib/timeline";
import { useDesign } from "../../lib/home/finishes";
import { poseAt,roomAt,clamp } from "../../lib/path/route";
import { buildInterior } from "./interior";
import type { SceneProps } from "../Walkthrough";

function Story({ready,pick:pickRef}:SceneProps) {
  const timing=useRef({frames:0,elapsed:0,progress:Number(useDesign.getState().shower)});
  const invalidate=useThree(state=>state.invalidate);
  const camera=useThree(state=>state.camera);
  const {interior,scene}=useMemo(()=>{
    const interior=buildInterior();
    const scene=new T.Scene();
    scene.add(interior.home);
    return {interior,scene};
  },[]);

  useEffect(()=>{
    pickRef.current=(x,y)=>interior.pick(camera,x,y);
    ready();
    invalidate();
    const stopTour=useTour.subscribe(()=>invalidate());
    const stopDesign=useDesign.subscribe(()=>invalidate());
    return ()=>{
      pickRef.current=null;
      stopTour();
      stopDesign();
      interior.dispose();
      scene.traverse(child=>{
        if(child instanceof T.Mesh) {
          child.geometry.dispose();
          child.material.dispose();
          if(child instanceof T.InstancedMesh) child.dispose();
        }
      });
    };
  },[scene,ready,invalidate,interior,camera,pickRef]);

  useFrame(({gl,camera,setDpr,viewport,size},delta)=>{
    const {time,manual}=useTour.getState();
    const {colors,shower,water,installed}=useDesign.getState();
    const lens=camera as T.PerspectiveCamera;
    const view=manual??poseAt(time);
    const running=water&&shower&&installed&&roomAt(view)===6;
    const sample=timing.current;
    const dt=Math.min(.05,delta);
    sample.progress=clamp(sample.progress+(shower?1:-1)*dt/2.8);
    if(installed!==(sample.progress===1)) useDesign.setState({installed:sample.progress===1});
    const changing=interior.paint(colors,dt);
    interior.update(time,lens,view,sample.progress,performance.now()/1000,running,size.width/size.height);
    if(changing||running||sample.progress!==Number(shower)) invalidate();
    gl.render(scene,lens);
    const stats=gl.info.render;
    const canvas=gl.domElement;
    canvas.dataset.calls=String(stats.calls);
    canvas.dataset.triangles=String(stats.triangles);
    canvas.dataset.time=time.toFixed(3);
    canvas.dataset.shower=sample.progress.toFixed(3);
    canvas.dataset.position=[view.x,view.z,view.yaw].map(value=>value.toFixed(4)).join(",");
    if(delta>.2){
      sample.elapsed=sample.frames=0;
    } else {
      sample.elapsed+=delta;
      if(++sample.frames===20){
        const fps=sample.frames/sample.elapsed;
        if(fps<30&&viewport.dpr>.75) setDpr(Math.max(.75,viewport.dpr-.1));
        const limit=Math.min(devicePixelRatio,1.5,Math.sqrt(2200000/(size.width*size.height)));
        if(fps>52&&viewport.dpr<limit) setDpr(Math.min(limit,viewport.dpr+.1));
        sample.elapsed=sample.frames=0;
      }
    }
  },1);
  return null;
}

export default function World(props:SceneProps) {
  return <Canvas frameloop="demand" dpr={1} gl={{ alpha:true,antialias:true,powerPreference:"high-performance",toneMapping:T.NoToneMapping }}>
    <Story {...props}/>
  </Canvas>;
}

