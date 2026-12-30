import {chromium} from "@playwright/test";
import {rolldown} from "rolldown";
import {mkdir,writeFile} from "node:fs/promises";

const bundle=await rolldown({input:"tests/plates.ts"});
const {output}=await bundle.generate({format:"iife",codeSplitting:false});
const dir="public/rooms";
await mkdir(dir,{recursive:true});
const url=process.env.TOUR_URL||"http://127.0.0.1:4180/";
const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu","--use-angle=d3d11"]});
try{
  const page=await browser.newPage({viewport:{width:800,height:600}});
  page.on("pageerror",e=>console.error(e));
  page.on("console",msg=>{if(msg.type()==="error") console.error(msg.text());});
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  await page.addScriptTag({content:output[0].code});
  // Pass picture numbers to render only those, such as: node tests/plates.mjs 7 9
  const chosen=process.argv.slice(2).map(Number);
  for(const i of chosen.length?chosen:Array.from({length:10},(_,n)=>n)){
    for(const mode of ["photo","mask","light"]){
      const uri=await page.evaluate(([i,m])=>window.plate(i,m),[i,mode]);
      const data=Buffer.from(uri.split(",")[1],"base64");
      console.log(i,mode,data.length);
      await writeFile(dir+"/"+i+"-"+mode+(mode==="mask"?".png":".webp"),data);
    }
  }
}finally{await browser.close();}
