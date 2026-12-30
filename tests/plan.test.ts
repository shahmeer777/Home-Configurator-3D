import {readFile} from "node:fs/promises";
import {describe,it,expect} from "vitest";
import {parseSaved} from "../lib/plan/store";
import {designedRooms,roomPlan} from "../lib/plan/summary";
import {anchors,plateOf} from "../lib/home/plates";
import {keys} from "../lib/home/finishes";
import {readFont} from "../lib/plan/font";
import {Pdf,type Raster} from "../lib/plan/pdf";

describe("saved design",()=>{
  it("ignores damaged and unknown data",()=>{
    for(const raw of [null,"","{","[]","4","null"]) expect(parseSaved(raw)).toBeNull();
    expect(parseSaved(JSON.stringify({colors:{sofa:"#112233",ghost:"#112233",rug:"red",toString:"#112233"},shower:"yes",name:7,notes:{2:"Keep",9:"x"}})))
      .toEqual({colors:{sofa:"#112233"},shower:false,name:"",notes:{2:"Keep"}});
  });
});

describe("room summary",()=>{
  it("counts only visible differences",()=>{
    expect(designedRooms({colors:{},shower:false})).toBe(0);
    expect(designedRooms({colors:{coffee:"#93522e"},shower:false})).toBe(0);
    expect(designedRooms({colors:{sofa:"#37658b"},shower:true})).toBe(2);
    const sofa=roomPlan(2,{colors:{sofa:"#37658b"},shower:false}).rows[0];
    expect(sofa).toMatchObject({color:"Ocean",was:"Sage + Pine",chosen:["#37658B"],original:["#93A58B","#15483E"],changed:true});
  });
  it("leaves the tub out after a shower conversion",()=>{
    const room=roomPlan(6,{colors:{tub:"#37658b"},shower:true});
    expect(room.changes).toBe(1);
    expect(room.rows.map(r=>r.key)).not.toContain("tub");
  });
});

it("shows the shower wherever the bathroom is visible",()=>{
  expect([0,2,4,6].map(room=>plateOf(room,true))).toEqual(["/rooms/8-","/rooms/2-","/rooms/9-","/rooms/7-"]);
  expect([0,4,6].map(room=>plateOf(room,false))).toEqual(["/rooms/0-","/rooms/4-","/rooms/6-"]);
});

it("marks the thickest part of each visible item",()=>{
  const width=160,height=80,data=new Uint8ClampedArray(width*height*4);
  for(let y=20;y<60;y++) for(let x=40;x<120;x++) data[4*(x+y*width)]=10;
  const found=anchors({data,width,height});
  expect([...found.keys()]).toEqual([keys[0]]);
  const mark=found.get(keys[0])!;
  expect(mark.x).toBeGreaterThan(.3);expect(mark.x).toBeLessThan(.7);
  expect(mark.y).toBeGreaterThan(.4);expect(mark.y).toBeLessThan(.6);
});

describe("PDF writer",async()=>{
  const load=async(name:string)=>readFont(new Uint8Array(await readFile("public/plan/"+name+".woff")).buffer);
  const fonts={serif:await load("serif"),sans:await load("sans")};
  const drawn:string[]=[];
  const raster:Raster={measure:(text,_,size)=>text.length*size/2,draw:text=>{drawn.push(text);return {bytes:new Uint8Array([255,216]),width:4,height:4,w:9,h:9,rise:8};}};
  it("writes exact object offsets and stream lengths",()=>{
    const pdf=new Pdf(612,792,fonts,raster);
    pdf.page();pdf.text("Café – (sofa)",40,40);pdf.dot(50,50,7,"#FFFFFF","#000000");
    pdf.page();pdf.text("گھر",40,40);
    const text=new TextDecoder("latin1").decode(pdf.save("گھر"));
    const start=Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(start,start+4)).toBe("xref");
    const offsets=[...text.slice(start).matchAll(/(\d{10}) 00000 n/g)].map(m=>Number(m[1]));
    offsets.forEach((at,i)=>expect(text.slice(at).startsWith(i+1+" 0 obj")).toBe(true));
    for(const match of text.matchAll(/\/Length (\d+) >>\nstream\n/g)){
      expect(text.slice(match.index+match[0].length+Number(match[1])).startsWith("\nendstream")).toBe(true);
    }
    expect(drawn).toEqual(["گھر"]);
  });
  it("wraps long words inside the page",()=>{
    const pdf=new Pdf(612,792,fonts,raster);
    const lines=pdf.lines("Please keep "+"x".repeat(90),120);
    expect(lines.join("").replaceAll(" ","")).toBe("Pleasekeep"+"x".repeat(90));
    for(const line of lines) expect(pdf.measure(line)).toBeLessThanOrEqual(120);
  });
});
