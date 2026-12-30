import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {mkdir} from "node:fs/promises";

const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu","--use-angle=d3d11"]});
const url=process.env.TOUR_URL||"http://127.0.0.1:4180/";
const errors=[];
await mkdir("renders/work",{recursive:true});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,160));});
  const cdp=await page.context().newCDPSession(page);
  const wait=ms=>page.waitForTimeout(ms);
  const btn=name=>page.getByRole("button",{name,exact:true});
  const canvas=page.locator(".scene canvas[data-time]");
  const shot=async name=>{
    const image=await page.screenshot({scale:"css"});
    await sharp(image).resize({width:760,withoutEnlargement:true}).png().toFile("renders/work/t-"+name+".png");
  };
  async function swipe(x,y,dx,dy){
    for(let i=0;i<=14;i++){
      const type=i===0?"touchStart":i===14?"touchEnd":"touchMove";
      await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:i===14?[]:[{x:x+i*dx/13,y:y+i*dy/13}]});
      await wait(16);
    }
  }
  async function size(width,height){
    await page.setViewportSize({width,height});
    await wait(480);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&document.documentElement.scrollHeight===innerHeight));
  }
  page.setDefaultTimeout(10000);
  await page.goto(url);
  await page.waitForFunction(()=>Number(document.querySelector(".counter")?.getAttribute("aria-valuenow"))>64);
  await shot("intro");
  assert.equal(await page.locator(".arrival button").count(),0);
  await page.locator(".arrival").waitFor({state:"hidden"});
  await canvas.waitFor();
  await shot("home");
  for(const [w,h] of [[320,568],[768,1024],[1024,768],[844,390],[390,844]]){
    await size(w,h);
    await shot("home"+w);
  }
  await swipe(208,580,0,-190);
  await page.locator("nav [aria-current]").filter({hasText:"Entrance"}).waitFor();
  await shot("entrance");
  const pos=await canvas.getAttribute("data-position");
  await swipe(265,430,-125,5);
  await wait(220);
  assert.notEqual(await canvas.getAttribute("data-position"),pos);
  await swipe(201,580,0,-225);
  await wait(1250);
  assert.ok(Number(await canvas.getAttribute("data-time"))>8);
  await btn("Living room").tap();
  await wait(600);
  await shot("living");
  await btn("Customize").tap();
  await btn("Ocean").tap();
  await shot("color");
  await btn("Done").tap();
  await btn("Bathroom").tap();
  await wait(600);
  await shot("bath");
  await btn("Try shower").tap();
  await btn("Turn water off").waitFor();
  await shot("shower");
  await btn("Turn water off").tap();
  for(const [w,h] of [[320,568],[768,1024],[844,390],[390,844]]){
    await size(w,h);
    await shot("bath"+w);
  }
  await page.locator(".bath-choices button:last-child").tap();
  await page.locator(".editor .water").waitFor();
  await wait(600);
  await shot("detail");
  await btn("Back to walkthrough").tap();
  await btn("Restore tub").tap();
  await page.waitForFunction(()=>document.querySelector(".scene canvas")?.dataset.shower==="0.000");
  assert.deepEqual(errors,[]);
  console.log("PASS touch gestures, rotated viewports, customization, shower and preview");
}finally{
  console.log(errors);
  await browser.close();
}
