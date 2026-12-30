"use client";
import {useEffect,useRef} from "react";
import * as T from "three";
import {useBath} from "../../lib/bathroom";
import {bathScene} from "./projected";

export default function World({active,ready,fail}:{active:boolean;ready:()=>void;fail:()=>void}){
  const visible=useRef(active);
  const redraw=useRef<(()=>void)|null>(null);
  useEffect(()=>{visible.current=active;if(active)redraw.current?.();},[active]);
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current!;
    let closed=false,id=0,release=()=>{};
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const loader=new T.TextureLoader();
    const maps=["bath","before","after"].map(name=>loader.loadAsync("/panorama/"+name+".webp"));
    Promise.all(maps).then(([empty,before,after])=>{
      if(closed) return;
      for(const tex of [empty,before,after]){
        tex.colorSpace=T.SRGBColorSpace;
        tex.wrapS=T.RepeatWrapping;
      }
      const bath=bathScene(empty,before,after);
      const scene=new T.Scene();
      scene.add(bath.room);
      const camera=bath.camera;
      let last=performance.now();
      function request(){if(!id&&!closed) id=requestAnimationFrame(draw);}
      redraw.current=request;
      function draw(now:number){
        id=0;
        useBath.getState().tick(Math.min(.055,(now-last)/1000));
        last=now;
        const {view,progress,moving,water,goal}=useBath.getState();
        camera.aspect=canvas.clientWidth/canvas.clientHeight;
        // Frame the fittings above the phone editor, including after rotation.
        const portrait=Math.max(0,Math.min(1,(1.24-camera.aspect)/.55));
        camera.rotation.set(Math.PI/2+view.pitch,0,-view.yaw-.265*portrait,"ZXY");
        camera.fov=view.fov+13*portrait;
        camera.updateProjectionMatrix();
        bath.update(progress,water&&!reduced.matches,now/1000);
        renderer.render(scene,camera);
        canvas.dataset.progress=progress.toFixed(5);
        canvas.dataset.yaw=view.yaw.toFixed(4);
        canvas.dataset.fov=String(view.fov);
        canvas.dataset.calls=String(renderer.info.render.calls);
        canvas.dataset.triangles=String(renderer.info.render.triangles);
        if(visible.current&&(moving||view!==goal||(progress===1&&water&&!reduced.matches))) request();
      }
      function resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);request();}
      const stop=useBath.subscribe(request);
      window.addEventListener("resize",resize);
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
      draw(last);
      ready();
      release=()=>{
        stop();window.removeEventListener("resize",resize);
        scene.traverse(obj=>{if(obj instanceof T.Mesh){obj.material.dispose();obj.geometry.dispose();if(obj instanceof T.InstancedMesh)obj.dispose();}});
      };
    }).catch(()=>{if(!closed)fail();});
    return ()=>{closed=true;redraw.current=null;cancelAnimationFrame(id);release();renderer.dispose();maps.forEach(m=>void m.then(t=>t.dispose(),()=>{}));};
  },[ready,fail]);
  return <canvas ref={ref} aria-label="360 degree bathroom" />;
}
