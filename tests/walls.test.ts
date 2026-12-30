import {it,expect} from "vitest";
import {parts,type Part} from "../lib/home/model";

function bounds(p:Part) {
  return [[p.x-p.width/2,p.x+p.width/2],[p.base,p.base+p.height],[p.z-p.depth/2,p.z+p.depth/2]];
}

it("keeps the oak jambs and headers clear of competing wall and trim faces",()=>{
  const walls=parts.filter(p=>p.group==="Walls");
  const frames=walls.filter(p=>p.finish==="oak");
  expect(frames).toHaveLength(21);
  for(const frame of frames){
    const a=bounds(frame);
    for(const other of walls){
      if(other===frame) continue;
      const b=bounds(other);
      for(let axis=0;axis<3;axis++){
        const samePlane=[0,1].some(side=>Math.abs(a[axis][side]-b[axis][side])<.0001);
        if(!samePlane) continue;
        const overlap=a.every(([min,max],i)=>i===axis||Math.min(max,b[i][1])-Math.max(min,b[i][0])>.0001);
        expect(overlap,"Overlapping "+other.finish+" at frame "+frame.x+", "+frame.z+" axis "+axis).toBe(false);
      }
    }
  }
});
