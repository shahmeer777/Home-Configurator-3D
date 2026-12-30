import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";

const url=process.env.TOUR_URL||"http://127.0.0.1:4180/";
const dir="renders/work";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu","--use-angle=d3d11"]});
const errors=[];
async function open(options){
  const context=await browser.newContext({acceptDownloads:true,...options});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,190));});
  page.on("response",r=>{if(r.status()>=400)errors.push(r.url());});
  await page.goto(url);
  await page.locator(".arrival").waitFor({state:"hidden"});
  return page;
}
const btn=(page,name)=>page.getByRole("button",{name,exact:true});
async function save(page,file){
  const started=Date.now();
  const [download]=await Promise.all([page.waitForEvent("download"),btn(page,"Download PDF").click()]);
  await download.saveAs(dir+"/"+file);
  const bytes=await readFile(dir+"/"+file);
  assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
  assert.match(bytes.toString("latin1"),/\/Count 10 /);
  console.log(download.suggestedFilename(),Math.round(bytes.length/1024)+" KB",Date.now()-started+" ms");
}
async function desktop(){
  const page=await open({viewport:{width:1440,height:900},locale:"en-US"});
  await btn(page,"Living room").click();
  await btn(page,"Customize").click();
  await btn(page,"Ocean").click();
  await page.getByLabel("Choose furniture or finish").selectOption("rug");
  await btn(page,"Honey").click();
  await btn(page,"Done").click();
  await btn(page,"Bathroom").click();
  await btn(page,"Try shower").click();
  await btn(page,"Turn water off").waitFor();
  await btn(page,"Customize").click();
  await btn(page,"Slate").click();
  await page.getByLabel("Choose furniture or finish").selectOption("fittings");
  await btn(page,"Ocean").click();
  await btn(page,"Done").click();
  await page.getByRole("button",{name:"My plan, 2 of 6 rooms customized"}).click();
  await page.locator(".plan-picture canvas").nth(5).waitFor();
  await page.getByLabel("Home name (optional)").fill("Was & dad's house – گھر");
  await page.getByLabel("Note for your builder or designer").nth(1).fill("Keep the sofa facing the window. We need a washable fabric because of the dog, and a rug that does not slip.");
  assert.equal(await page.getByLabel("Home name (optional)").inputValue(),"Was & dad's house – گھر");
  await page.screenshot({path:dir+"/plan-desktop.png"});
  await save(page,"plan-letter.pdf");
  await page.getByText("Your plan has been downloaded.").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".plan").waitFor({state:"detached"});
  assert.ok(await page.evaluate(()=>document.activeElement.classList.contains("plan-open")));
  await page.reload();
  await page.locator(".arrival").waitFor({state:"hidden"});
  await page.getByRole("button",{name:"My plan, 2 of 6 rooms customized"}).click();
  assert.match(await page.getByLabel("Home name (optional)").inputValue(),/^Was/);
  await btn(page,"Edit Bathroom").click();
  await btn(page,"Restore tub").waitFor();
  await page.waitForTimeout(900);
  assert.equal(await page.locator(".scene canvas[data-time]").getAttribute("data-shower"),"1.000");
  await page.screenshot({path:dir+"/plan-restored.png"});
  await page.context().close();
  console.log("PASS desktop");
}
async function phone(){
  const page=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:"en-GB"});
  await page.screenshot({path:dir+"/plan-phone-home.png",scale:"css"});
  await btn(page,"Kitchen").tap();
  await btn(page,"Customize").tap();
  await btn(page,"Terracotta").tap();
  assert.equal(await page.locator(".plan-open").isVisible(),false);
  await btn(page,"Done").tap();
  await page.locator(".plan-open").tap();
  await page.locator(".plan-picture canvas").nth(5).waitFor();
  await page.screenshot({path:dir+"/plan-phone.png",scale:"css"});
  await save(page,"plan-a4.pdf");
  for(const [width,height] of [[320,568],[768,1024],[844,390]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(()=>{
      const body=document.querySelector(".plan-body");
      const button=document.querySelector(".plan .action").getBoundingClientRect();
      return body.scrollWidth<=body.clientWidth&&body.clientHeight>120&&button.bottom<=innerHeight&&button.right<=innerWidth;
    }),"Plan fits "+width);
    await page.screenshot({path:dir+"/plan-"+width+".png",scale:"css"});
  }
  await page.context().close();
  console.log("PASS phone");
}
// Every item changed, with the longest name and notes, on A4 paper.
async function full(){
  const page=await open({viewport:{width:1366,height:768},reducedMotion:"reduce",locale:"en-GB"});
  await page.evaluate(()=>{
    const names="runner bench sofa pillows coffee rug lower upper worktop hardware panels carpet frames bed frame blanket tables mat tile tub vanity fittings stone".split(" ");
    const colors=Object.fromEntries(names.map((name,i)=>[name,"#"+((i*9301+49297)*7919%16777216).toString(16).padStart(6,"0")]));
    const note="Please match the existing wood and keep the walls plain. ".repeat(5).slice(0,280);
    localStorage.setItem("make-it-home:v1",JSON.stringify({colors,shower:false,name:"The Montgomery-Fitzgerald family home on Willowbrook Avenue 9",notes:{1:note,2:note,3:note,4:note,5:note,6:note}}));
  });
  await page.reload();
  await page.locator(".arrival").waitFor({state:"hidden"});
  await page.getByRole("button",{name:"My plan, 6 of 6 rooms customized"}).click();
  await page.getByRole("heading",{name:"Your home is ready."}).waitFor();
  await save(page,"plan-full.pdf");
  await page.context().close();
  console.log("PASS every item changed");
}
async function still(){
  const page=await open({viewport:{width:1366,height:768},reducedMotion:"reduce"});
  await page.getByRole("button",{name:"My plan, 0 of 6 rooms customized"}).click();
  await save(page,"plan-still.pdf");
  await page.context().close();
  console.log("PASS reduced motion with an unchanged home");
}
try{
  const results=await Promise.allSettled([desktop(),phone(),still(),full()]);
  for(const r of results) if(r.status==="rejected") throw r.reason;
  assert.deepEqual(errors,[]);
}finally{
  console.log("Errors",errors.slice(0,8));
  await browser.close();
}
