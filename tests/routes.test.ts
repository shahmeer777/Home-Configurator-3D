import {expect,it} from "vitest";
import {clear,enter,nearest,poseAt,bathroom,pathTo,distance,roomAt,rooms,overview} from "../lib/path/route";
import {useTour} from "../lib/timeline";
import {prepareWalking,walk,changeBathroom} from "../lib/path/walk";

it("leaves room for the walker along the complete guided route",()=>{
  for(let t=enter;t<bathroom;t+=.015){
    expect(clear(poseAt(t),poseAt(t+.015)), "Collision at "+t).toBe(true);
  }
  rooms.slice(1,7).forEach(({time},i)=>expect(roomAt(poseAt(time))).toBe(i+1));
});

it("all pairs of room viewpoints connect through clear doorways",()=>{
  const spots=rooms.slice(1,7).map(room=>poseAt(room.time));
  for(const from of spots) for(const to of spots) {
    const path=pathTo(from,to);
    expect(path.length).toBeGreaterThan(0);
    path.forEach((p,i)=>expect(clear(i?path[i-1]:from,p)).toBe(true));
  }
});

it("can return from all walkable sides of the furniture",()=>{
  for(let x=.31;x<12.6;x+=.42) for(let z=.31;z<7.42;z+=.42){
    if((x>2.8&&x<9.2&&z>5.6)||!clear({x,z})) continue;
    const {time,route}=nearest({x,z},20);
    expect(route.length,"no return from "+x+", "+z).toBeGreaterThan(0);
    expect(distance(route.at(-1)!,poseAt(time))).toBeLessThan(.001);
    route.forEach((p,i)=>expect(clear(i?route[i-1]:{x,z},p)).toBe(true));
  }
});

it("free walking stops at the wall and scroll rejoins without jumping",async()=>{
  expect(await prepareWalking()).toBe(true);
  const tour=useTour.getState();
  tour.seek(23);
  const stop=walk(poseAt(23),{x:0,z:1});
  expect(stop.z).toBeLessThan(5.4);
  for(let i=0;i<18;i++) tour.move(-1,0,0,.045);
  const free=useTour.getState().manual!;
  tour.wheel(40,0);
  expect(useTour.getState().manual).toEqual(free);
  for(let i=0;i<240;i++) tour.tick(.016);
  expect(useTour.getState().manual).toBeNull();
});

it("scrolls through every room in both directions at wheel and touchpad delta sizes",()=>{
  const tour=useTour.getState();
  for(const delta of [120,8]) for(const direction of [1,-1]){
    tour.seek(direction===1?overview:bathroom);
    const visited=new Set<number>();
    for(let i=0;i<1600;i++){
      if(i%(delta===120?12:1)===0) tour.wheel(delta*direction,0);
      tour.tick(1/60);
      const t=useTour.getState().time;
      rooms.forEach(({time},i)=>{if(Math.abs(time-t)<.1) visited.add(i);});
      if(t===(direction===1?bathroom:overview)) break;
    }
    expect(visited.size).toEqual(rooms.length);
  }
});

it("walks the route in both directions with the keyboard controller",async()=>{
  expect(await prepareWalking()).toBe(true);
  for(const direction of [1,-1]) {
    let current=poseAt(direction===1?enter:bathroom);
    for(let i=1;i<=29*60;i++){
      const target=poseAt((direction===1?enter:bathroom)+direction*i/60);
      current={...current,...walk(current,{x:target.x-current.x,z:target.z-current.z})};
      expect(distance(current,target)).toBeLessThan(.001);
    }
  }
});

it("opens the tub footprint for walking into the shower and keeps the glass solid",async()=>{
  changeBathroom(true);
  try {
    expect(await prepareWalking()).toBe(true);
    const entry={x:11.32,z:5.95},inside={x:11.32,z:5.08};
    expect(clear(entry,inside)).toBe(true);
    expect(clear(inside,{x:12.46,z:5.08})).toBe(false);
    expect(walk(entry,{x:0,z:-.87}).z).toBeCloseTo(5.08,2);
  } finally {changeBathroom(false);}
  expect(clear({x:11.32,z:5.08})).toBe(false);
});

it("keeps the bath in view after wheel momentum and returns on explicit Home",()=>{
  const tour=useTour.getState();
  tour.seek(bathroom);
  for(let i=0;i<240;i++){
    if(i===0||i===40||i===80||i===120) tour.wheel(220,0);
    tour.tick(1/60);
  }
  expect(useTour.getState().time).toBe(bathroom);
  tour.wheel(-220,0);
  tour.tick(1/60);
  expect(useTour.getState().time).toBeLessThan(bathroom);
  tour.seek(overview);
  expect(useTour.getState().time).toBe(overview);
});
