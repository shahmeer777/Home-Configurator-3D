import {it,expect,beforeEach} from "vitest";
import {useBath,front,angle} from "../lib/bathroom";
const state=useBath.getState;
beforeEach(()=>useBath.setState(useBath.getInitialState()));
it("glides via the shortest angle before lifting the tiles",()=>{
  state().face({...front,yaw:2*Math.PI+1.3},true);
  state().start(1);
  state().tick(.016);
  expect(state().progress).toBe(0);
  expect(angle(state().view.yaw)).toBeLessThan(1.3);
  for(let i=0;i<70;i++) state().tick(1/60);
  expect(state().view).toEqual(front);
  expect(state().progress).toBeGreaterThan(0);
});
it("reverses in place and can skip in either direction",()=>{
  state().start(1);
  for(let i=0;i<150;i++)state().tick(1/60);
  expect(state().progress).toBeCloseTo(.5);
  state().start(0);
  state().tick(.05);
  expect(state().progress).toBeCloseTo(.49);
  state().skip();
  expect(state().progress).toBe(0);
  state().start(1);state().skip();
  expect(state().progress).toBe(1);
  expect(state().moving).toBe(false);
});
it("uses the completed states immediately for reduced motion",()=>{
  expect(state().redo).toBe(false);
  state().start(1,true);
  expect(state().progress).toBe(1);
  expect(state().moving).toBe(false);
  state().start(0,true);
  expect(state().redo).toBe(true);
});
