import { expect,it } from "vitest";
import { useTour,wheelSeconds } from "../lib/timeline";
import { overview,bathroom,enter } from "../lib/path/route";
import { useDesign,keys,options } from "../lib/home/finishes";
import { parts } from "../lib/home/model";

it("keeps the bathroom walkable after the final room",()=>{
  const tour=useTour.getState();
  tour.seek(bathroom);
  expect(useTour.getState().time).toBe(bathroom);
  tour.look(100,0);
  expect(useTour.getState().manual).not.toBeNull();
  expect(useTour.getState().time).toBe(bathroom);
  tour.seek(-1);
  expect(useTour.getState().time).toBe(overview);
});

it("connects every color choice to model geometry",()=>{
  for(const key of keys) expect(parts.some(p=>p.item===key),key).toBe(true);
  expect(options(6,true)).not.toContain("tub");
});

it("preserves selections between rooms, with undo and redo across swaps",()=>{
  const design=useDesign.getState();
  design.color("bed","#aa0000");
  useTour.getState().seek(14);
  design.color("sofa","#0022bb");
  design.toggle();
  design.reset();
  design.undo();
  expect(useDesign.getState().colors).toEqual({bed:"#aa0000",sofa:"#0022bb"});
  expect(useDesign.getState().shower).toBe(true);
  design.undo();
  expect(useDesign.getState().shower).toBe(false);
  design.redo();
  expect(useDesign.getState().shower).toBe(true);
});

it("normalizes lines and pixels and limits bursts",()=>{
  expect(wheelSeconds(3,1,0)).toBe(wheelSeconds(48,0,0));
  expect(wheelSeconds(-200,2,0)).toBe(-1.5);
});

it("stops scrolling at the house and bathroom without wrapping",()=>{
  const state=useTour.getState();
  for(const [room,delta] of [[overview,-640],[bathroom,640]]){
    state.seek(room);
    state.wheel(delta,0);
    state.tick(.05);
    expect(useTour.getState().target).toBe(room);
    expect(useTour.getState().time).toBe(room);
  }
  state.seek(overview);
  state.wheel(240,0);
  expect(useTour.getState().target).toBeGreaterThan(overview);
  expect(useTour.getState().target).toBeLessThan(enter);
  state.seek(overview);
});
