import {chromium} from "@playwright/test";
import {mkdir} from "node:fs/promises";
import sharp from "sharp";
import assert from "node:assert/strict";
const dir="renders/work";
await mkdir(dir,{recursive:true});
const url=process.env.TOUR_URL||"http://127.0.0.1:4180/";
const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu","--use-angle=d3d11"]});

const errors=[];
try{
 for(const [width,height] of [[1366,768],[1440,900],[1920,1080],[390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  const button=name=>page.getByRole("button",{name,exact:true});
  const wait=ms=>page.waitForTimeout(ms);
  const shot=async name=>sharp(await page.screenshot()).resize({width:Math.min(900,width)}).png().toFile(dir+"/"+name+width+".png");
  const scene=page.locator(".scene canvas[data-time]");
  const time=async()=>Number(await scene.getAttribute("data-time"));
  const room=async name=>page.locator('nav [aria-current]').filter({hasText:name}).waitFor();
  page.setDefaultTimeout(10000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,190));});
  page.on("response",r=>{if(r.status()>=400)errors.push(r.url());});
  await page.goto(url);
  assert.equal(await page.locator(".arrival button").count(),0);
  if(width===1366){
    await page.waitForFunction(()=>+document.querySelector(".counter")?.getAttribute("aria-valuenow")>=55);
    await shot("intro");
    await page.mouse.wheel(0,600);
  }
  await page.locator(".arrival").waitFor({state:"hidden"});
  await room("Home");
  await scene.waitFor();
  await page.mouse.wheel(0,-400);
  await wait(500);
  await room("Home");
  await shot("home");
  console.log("Home verified",width);
  if(width>=1024){
    assert.equal(await time(),4);
    await page.mouse.wheel(0,300);
    await wait(530);
    assert.ok(await time()>4&&await time()<6);
  }
  await page.evaluate(()=>{
    const el=document.querySelector(".scene canvas");
    const gl=el.getContext("webgl2");
    const info=gl.getExtension("WEBGL_debug_renderer_info");
    window.gpu=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    window.frames=[];
    const frame=now=>{
      if(window.frames) {window.frames.push(now); requestAnimationFrame(frame);}
    };
    requestAnimationFrame(frame);
  });
  await button("Start designing").click();
  await room("Entrance");
  console.log("Entrance",width,await page.evaluate(()=>{
    const times=window.frames;
    window.frames=null;
    return [window.gpu,Math.round(1000*(times.length-1)/(times.at(-1)-times[0]))];
  }));
  await wait(600);
  await shot("entrance");
  if(width===1366){
    const pos=()=>scene.getAttribute("data-position");
    const start=await pos();
    await page.keyboard.down("w");await wait(330);await page.keyboard.up("w");
    assert.notEqual(await pos(),start);
    const moved=await pos();
    await page.mouse.move(600,310);await page.mouse.down();await page.mouse.move(720,320,{steps:8});await page.mouse.up();
    await wait(120);
    assert.notEqual(await pos(),moved);
    for(const name of ["Living room","Kitchen","Hallway","Bedroom"]){
      await button(name).click();await room(name);await wait(420);
      await shot(name.split(" ")[0]);
    }
    await page.evaluate(()=>{window.walkCanvas=document.querySelector(".scene canvas[data-time]");});
    for(let i=0;i<19&&await time()<36.95;i++){
      await page.mouse.wheel(0,300);
      await wait(490);
    }
    await wait(900);
    console.log("walk time",await time());
    assert.equal(await time(),37);
    assert.ok(await page.evaluate(()=>window.walkCanvas===document.querySelector(".scene canvas[data-time]")));
  }else await button("Bathroom").click();
  await room("Bathroom");await wait(560);
  assert.equal(await page.locator(".detail").count(),0);
  await shot("bath");
  await button("Customize").click();
  await button("Sage").click();
  await button("Undo").click();
  await button("Redo").click();
  assert.equal(await button("Sage").getAttribute("aria-pressed"),"true");
  await shot("custom");
  await button("Done").click();
  await button("Customize").waitFor();
  if(width===1366){
    const before=await scene.getAttribute("data-position");
    await button("Try shower").click();
    await button("Turn water off").waitFor();
    await shot("shower");
    await button("Turn water off").click();
    await button("Turn water on").waitFor();
    await page.locator(".bath-choices button:last-child").click();
    await page.locator(".editor .water").waitFor();
    await wait(900);
    await shot("preview");
    await button("Tub").click();
    await button("Skip").click();
    await button("Shower").click();
    await button("Skip").click();
    await page.locator(".editor .water").waitFor();
    await button("Back to walkthrough").click();
    assert.equal(await scene.getAttribute("data-position"),before);
    await button("Restore tub").click();
    await page.waitForFunction(()=>document.querySelector(".scene canvas")?.dataset.shower==="0.000");
    await page.evaluate(()=>history.replaceState({...history.state,tourBath:true},"","#bathroom"));
    await page.reload();
    await page.locator(".arrival").waitFor({state:"hidden"});
    await room("Home");
    assert.equal(await time(),4);
  }
  await page.close();
  console.log("PASS",width,height);
 }
 const reduced=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 reduced.setDefaultTimeout(6000);
 await reduced.goto(url);
 await reduced.locator(".arrival").waitFor({state:"hidden"});
 await reduced.keyboard.press("ArrowLeft");
 await reduced.locator("nav [aria-current]").filter({hasText:"Home"}).waitFor();
 await reduced.keyboard.press("ArrowRight");
 await reduced.locator("nav [aria-current]").filter({hasText:"Entrance"}).waitFor();
 await reduced.getByRole("button",{name:"Bathroom",exact:true}).click();
 await reduced.getByRole("button",{name:"Try shower"}).click();
 await reduced.getByRole("button",{name:"Restore tub"}).click();
 await reduced.close();
 console.log("PASS reduced motion");
 assert.deepEqual(errors,[]);
}finally{
 console.log("Errors",errors.slice(0,8));
 await browser.close();
}
