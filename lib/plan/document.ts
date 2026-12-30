import client from "../../content/client.json";
import {anchors,loadLayers,plateOf,tint} from "../home/plates";
import type {Changes} from "../home/finishes";
import {readFont} from "./font";
import {Pdf,type Face,type Jpeg,type Raster} from "./pdf";
import {homePlan,type RoomPlan} from "./summary";
import {basics,measures,questions,showerQuestions} from "./checklist";

export type PlanInput={colors:Changes;shower:boolean;name:string;notes:Record<number,string>};
const green="#10231D",cream="#FFF3E0",beige="#FFF3E0",card="#FFFBF3",sand="#F0DFC1",amber="#FFBD73",clay="#8D4216",soft="#52625A",mist="#C9D3C4",margin=42;
const plural=(n:number)=>n+(n===1?" change":" changes");
export const paper=(language:string)=>/-(US|CA|MX|PH)$/i.test(language)?[612,792]:[595.28,841.89];

type Crop=readonly [x:number,y:number,size:number];
const house:Crop=[.225,.16,.74];
export function compose(layers:ImageData[],colors:Changes,width:number,[x,y,part]:Crop=[0,0,1],background=green){
  const image=tint(layers,colors);
  const full=document.createElement("canvas");
  full.width=image.width;full.height=image.height;
  full.getContext("2d")!.putImageData(image,0,0);
  const out=document.createElement("canvas");
  out.width=width;out.height=Math.round(width*image.height/image.width);
  const ctx=out.getContext("2d")!;
  ctx.fillStyle=background;
  ctx.fillRect(0,0,out.width,out.height);
  ctx.drawImage(full,x*full.width,y*full.height,part*full.width,part*full.height,0,0,out.width,out.height);
  return out;
}
function jpeg(canvas:HTMLCanvasElement):Jpeg{
  const text=atob(canvas.toDataURL("image/jpeg",.88).split(",")[1]);
  return {bytes:Uint8Array.from(text,c=>c.charCodeAt(0)),width:canvas.width,height:canvas.height};
}

function browserRaster():Raster{
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d")!;
  const font=(face:Face,size:number)=>size+"px "+(face==="serif"?'"Fraunces",Georgia,serif':'"Hanken Grotesk",sans-serif');
  const measure=(text:string,face:Face,size:number)=>{
    ctx.font=font(face,size*4);
    return ctx.measureText(text).width/4;
  };
  return {measure,draw(text,face,size){
    const scale=size>20?4:8;
    const w=Math.ceil(measure(text,face,size))+2,h=Math.ceil(size*1.9),rise=size*1.3;
    const width=w*scale,height=h*scale,row=Math.ceil(width/8);
    canvas.width=width;canvas.height=height;
    ctx.font=font(face,size*scale);
    ctx.fillText(text,0,rise*scale);
    const {data}=ctx.getImageData(0,0,width,height);
    const bytes=new Uint8Array(row*height);
    for(let y=0;y<height;y++) for(let x=0;x<width;x++)
      if(data[4*(x+y*width)+3]>127) bytes[y*row+(x>>3)]|=128>>(x&7);
    return {bytes,width,height,w,h,rise,stencil:true};
  }};
}

type Pictures={after:Jpeg;thumb:Jpeg;before?:Jpeg;marks:ReturnType<typeof anchors>};

function mark(pdf:Pdf,x:number,y:number,size:number,color:string){
  const k=size/48,at=(...points:number[])=>points.map((p,i)=>p*k+(i%2?y:x));
  pdf.stroke([at(3,21),at(24,4),at(45,21)],color,1.1);
  pdf.stroke([at(8,17),at(8,43),at(40,43),at(40,17)],color,1.1);
  pdf.stroke([at(16,43),at(16,28),at(16,23.6,19.6,20,24,20),at(28.4,20,32,23.6,32,28),at(32,43)],color,1.1);
}
function sheet(pdf:Pdf,paper=beige){
  pdf.page();
  pdf.rect(0,0,pdf.width,pdf.height,paper);
}
// A piece with two original colors shows both, side by side.
function swatch(pdf:Pdf,colors:string[],x:number,y:number,w:number,h:number){
  colors.forEach((hex,i)=>{
    // Outline pale colors so they stay visible on beige paper.
    const pale=hex.slice(1).match(/../g)!.every(part=>parseInt(part,16)>205);
    pdf.rect(x+i*w/colors.length,y,w/colors.length,h,hex,pale?"#CDBB99":undefined);
  });
}
function banner(pdf:Pdf,title:string,intro:string){
  pdf.rect(0,0,pdf.width,128,green);
  mark(pdf,margin,24,20,amber);
  pdf.text(client.name,margin+28,39,{face:"serif",size:12,color:cream});
  pdf.text(title,margin,87,{face:"serif",size:34,color:cream});
  pdf.text(intro,margin,109,{size:9.5,color:mist});
}

function cover(pdf:Pdf,plan:RoomPlan[],picture:Jpeg,title:string,date:string){
  const {width,height}=pdf,right=width-margin;
  sheet(pdf,green);
  mark(pdf,margin,38,30,amber);
  pdf.text(client.name,margin+41,60,{face:"serif",size:19,color:cream});
  pdf.text(date,right,60,{size:10,color:mist,align:"right"});
  // Use the largest size that keeps the home name on two lines.
  const size=[62,50,40,32].find(s=>pdf.lines(title,right-margin,{face:"serif",size:s}).length<=2)??26;
  const lines=pdf.lines(title,right-margin,{face:"serif",size}).slice(0,3);
  let y=128+size*.72;
  for(const line of lines){pdf.text(line,margin,y,{face:"serif",size,color:cream});y+=size*1.04;}
  y+=6-size*.5;
  pdf.rect(margin,y,54,2.5,amber);
  pdf.text("Home design plan",margin,y+25,{size:13,color:amber});
  const h=width*9/16,ribbon=[...new Set(plan.flatMap(r=>r.rows.flatMap(row=>row.chosen)))];
  pdf.image(picture,0,height-h-112,width,h);
  const count=plan.filter(r=>r.changes).length;
  pdf.text(count?count+" of "+plan.length+" rooms designed by you":"Six rooms, shown in their original finishes",margin,height-64,{size:12,color:cream});
  pdf.text("For your builder or interior designer",right,height-64,{size:10,color:mist,align:"right"});
  ribbon.forEach((hex,i)=>pdf.rect(i*width/ribbon.length,height-34,width/ribbon.length+.3,34,hex));
}

function overview(pdf:Pdf,plan:RoomPlan[],pictures:Pictures[]){
  sheet(pdf);
  banner(pdf,"Your home at a glance","Six rooms, with the page for each.");
  const gap=16,w=(pdf.width-2*margin-2*gap)/3,h=w*9/16;
  plan.forEach((room,i)=>{
    const x=margin+i%3*(w+gap),y=154+Math.floor(i/3)*(h+56);
    pdf.image(pictures[i].thumb,x,y,w,h);
    pdf.text(room.name,x,y+h+18,{face:"serif",size:14});
    pdf.text(String(i+3),x+w,y+h+18,{face:"serif",size:14,color:clay,align:"right"});
    pdf.text(room.changes?plural(room.changes):"Kept as shown",x,y+h+32,{size:9,color:room.changes?clay:soft});
  });
  let y=154+2*(h+56)+22;
  pdf.text("Your palette",margin,y,{face:"serif",size:22});
  const picks=new Map<string,{name:string;items:string[]}>();
  for(const row of plan.flatMap(r=>r.rows)) if(row.changed){
    const pick=picks.get(row.chosen[0])??{name:row.color,items:[]};
    pick.items.push(row.label);
    picks.set(row.chosen[0],pick);
  }
  y+=16;
  if(!picks.size) pdf.text("You kept every original color. Each one is listed on its room page.",margin,y+4,{size:10.5,color:soft});
  const across=picks.size>6?6:Math.max(3,picks.size),space=10,cell=(pdf.width-2*margin-(across-1)*space)/across;
  const tall=picks.size>6?58:92;
  [...picks].slice(0,12).forEach(([hex,{name,items}],i)=>{
    const x=margin+i%across*(cell+space),top=y+Math.floor(i/across)*(tall+58);
    pdf.rect(x,top,cell,tall+46,card);
    swatch(pdf,[hex],x,top,cell,tall);
    pdf.text(name,x+8,top+tall+14,{size:10});
    pdf.text(hex,x+8,top+tall+26,{size:8.5,color:soft});
    const used=pdf.lines(items.join(", "),cell-16,{size:8});
    pdf.text(used[0]+(used.length>1?" …":""),x+8,top+tall+38,{size:8,color:clay});
  });
  if(picks.size>12) pdf.text("More colors are on the room pages.",margin,pdf.height-42,{size:8.5,color:soft});
}

function roomPage(pdf:Pdf,room:RoomPlan,{after,before,marks}:Pictures,note:string){
  const {width,height}=pdf,right=width-margin,photo=width*9/16;
  sheet(pdf);
  pdf.image(after,0,0,width,photo);
  for(const row of room.rows){
    const spot=marks.get(row.key);
    if(!spot) continue;
    const x=Math.min(width-14,Math.max(14,spot.x*width)),y=Math.min(photo-14,Math.max(14,spot.y*photo));
    pdf.dot(x,y,9,row.changed?amber:cream,green);
    const label=String(row.number);
    pdf.text(label,x-pdf.measure(label,{size:10.5})/2,y+3.7,{size:10.5});
  }
  const band=66;
  pdf.rect(0,photo,width,band,green);
  pdf.rect(0,photo,width,2.5,amber);
  pdf.text(room.name,margin,photo+45,{face:"serif",size:34,color:cream});
  const status=room.changes?plural(room.changes):"Kept as shown";
  pdf.text(status,right,photo+(room.bathing?30:41),{size:12,color:room.changes?amber:mist,align:"right"});
  if(room.bathing) pdf.text(room.bathing,right,photo+48,{size:9,color:cream,align:"right"});

  // Paint cards share the page width. Taller paper gives the colors more room.
  let y=photo+band+20;
  const gap=10,w=(right-margin-gap*(room.rows.length-1))/room.rows.length;
  const block=Math.min(150,height-y-274),cardHeight=block+90;
  room.rows.forEach((row,i)=>{
    const x=margin+i*(w+gap),left=x+8,base=y+block;
    pdf.rect(x,y,w,cardHeight,card);
    swatch(pdf,row.chosen,x,y,w,block);
    pdf.dot(x+15,y+15,8.5,row.changed?amber:cream,green);
    const label=String(row.number);
    pdf.text(label,x+15-pdf.measure(label,{size:10})/2,y+18.5,{size:10});
    pdf.text(row.label,left,base+16,{size:10.5});
    pdf.text(row.color,left,base+30,{size:9,color:clay});
    pdf.text(row.chosen.join("  "),left,base+42,{size:8.5});
    pdf.text(row.surface,left,base+54,{size:8,color:soft});
    if(row.changed){
      pdf.text("Was",left,base+66,{size:8,color:soft});
      swatch(pdf,row.original,left+20,base+59,16,8);
      pdf.text(row.original[0],left+41,base+66,{size:8,color:soft});
    }else pdf.text("Original finish",left,base+66,{size:8,color:soft});
    pdf.line(left,base+79,x+w-8,base+79,"#A89B82",.5);
    pdf.text("Product code",left,base+86.5,{size:6.5,color:soft});
  });
  y+=cardHeight+16;

  // The earlier picture and notes sit together on a darker beige panel.
  const panel=height-y-42;
  pdf.rect(0,y,width,panel,sand);
  const top=y+14,inner=panel-28,small=before?inner*16/9:0;
  if(before){
    pdf.image(before,margin,top,small,inner);
    pdf.rect(margin,top,44,16,green);
    pdf.text("Before",margin+7,top+11.5,{size:8.5,color:cream});
  }
  const x=margin+(small?small+20:0);
  pdf.text("Notes",x,top+13,{face:"serif",size:16});
  let line=top+31;
  const written=note.trim()?pdf.lines(note.trim(),right-x,{size:9.5}):[];
  while(line<=top+inner+1){
    const next=written.shift();
    if(next!==undefined) pdf.text(next+(line+13>top+inner+1&&written.length?" …":""),x,line,{size:9.5});
    else pdf.line(x,line+3,right,line+3,"#B7A583");
    line+=next===undefined?19:13;
  }
}

function measurements(pdf:Pdf,plan:RoomPlan[]){
  const right=pdf.width-margin,width=right-margin;
  sheet(pdf);
  banner(pdf,"Measurement checklist","Write your real sizes here. The pictures show a sample layout, not your measurements.");
  let y=154;
  const first=92,cell=(width-first)/basics.length,row=31;
  pdf.rect(margin,y,width,22,green);
  basics.forEach((label,i)=>pdf.text(label,margin+first+i*cell+7,y+14.5,{size:8.5,color:cream}));
  y+=22;
  plan.forEach((room,i)=>{
    pdf.rect(margin,y,width,row,i%2?card:sand);
    pdf.text(room.name,margin+10,y+20,{size:10});
    basics.forEach((_,j)=>pdf.line(margin+first+j*cell,y,margin+first+j*cell,y+row,"#CDBB99"));
    y+=row;
  });
  y+=38;
  pdf.text("Also measure",margin,y,{face:"serif",size:22});
  y+=26;
  const half=(width-26)/2;
  for(let i=0;i<plan.length;i+=2){
    const pair=plan.slice(i,i+2);
    pair.forEach((room,j)=>{
      const x=margin+j*(half+26);
      pdf.text(room.name,x,y,{size:11,color:clay});
      measures[room.room].forEach((label,k)=>{
        const at=y+21+k*22;
        pdf.rect(x,at-8,9,9,card,green);
        pdf.text(label,x+16,at,{size:9.5});
        pdf.line(x+148,at+2,x+half,at+2,"#A89B82");
      });
    });
    y+=32+22*Math.max(...pair.map(r=>measures[r.room].length));
  }
}

function handover(pdf:Pdf,shower:boolean){
  const {width,height}=pdf,right=width-margin;
  sheet(pdf);
  banner(pdf,"For your builder or designer","Take these questions to your first meeting.");
  let y=160;
  const list=[...(shower?showerQuestions:[]),...questions];
  const foot=height-168,gap=Math.min(58,(foot-24-y)/list.length);
  list.forEach((text,i)=>{
    pdf.text(String(i+1),margin,y+2,{face:"serif",size:19,color:clay});
    pdf.lines(text,right-margin-30,{size:10.5}).forEach((line,j)=>pdf.text(line,margin+30,y+j*13,{size:10.5}));
    pdf.line(margin+30,y+gap-17,right,y+gap-17,"#C4B492");
    y+=gap;
  });
  pdf.rect(0,foot,width,168,green);
  pdf.rect(0,foot,width,2.5,amber);
  ["Discussed with","Phone or email","Date"].forEach((label,i)=>{
    const third=(right-margin-36)/3,x=margin+i*(third+18);
    pdf.rect(x,foot+22,third,32,cream);
    pdf.text(label,x,foot+67,{size:8.5,color:mist});
  });
  let line=foot+92;
  for(const text of [client.note,
    "Colors look different on screens, on paper and on real materials. Compare each HEX code with a physical sample before ordering.",
    "Pictures show a sample home. This is not a construction drawing."])
    for(const part of pdf.lines(text,right-margin,{size:9})){pdf.text(part,margin,line,{size:9,color:cream});line+=12.5;}
}

export async function createPlan({colors,shower,name,notes}:PlanInput){
  const fetchFont=async(file:string)=>{
    const response=await fetch("/plan/"+file+".woff");
    if(!response.ok) throw new Error("Could not load "+file);
    return readFont(await response.arrayBuffer());
  };
  const [serif,sans]=await Promise.all([fetchFont("serif"),fetchFont("sans"),document.fonts.ready]);
  const [w,h]=paper(navigator.language);
  const pdf=new Pdf(w,h,{serif,sans},browserRaster());
  const plan=homePlan({colors,shower});
  const title=name.trim()||"My home";
  const date=new Date().toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"});
  // One room at a time keeps memory low on phones. Only the small JPEG files stay.
  const front=jpeg(compose(await loadLayers(plateOf(0,shower)),colors,1600,house));
  const pictures:Pictures[]=[];
  for(const room of plan){
    const layers=await loadLayers(plateOf(room.room,shower));
    const original=room.converted?await loadLayers(plateOf(room.room,false)):layers;
    const after=compose(layers,colors,1280),thumb=document.createElement("canvas");
    thumb.width=480;thumb.height=270;
    thumb.getContext("2d")!.drawImage(after,0,0,480,270);
    pictures.push({after:jpeg(after),thumb:jpeg(thumb),marks:anchors(layers[1]),
      before:room.changes?jpeg(compose(original,{},640)):undefined});
  }
  cover(pdf,plan,front,title,date);
  overview(pdf,plan,pictures);
  plan.forEach((room,i)=>roomPage(pdf,room,pictures[i],notes[room.room]??""));
  measurements(pdf,plan);
  handover(pdf,shower);
  // The cover and the last page run to the edge without a footer.
  for(let i=1;i<pdf.count-1;i++){
    const foot=h-17;
    pdf.text(client.name+" · For planning only",margin,foot,{size:8.5,color:soft},i);
    pdf.text(String(i+1),w-margin,foot,{size:10,face:"serif",color:clay,align:"right"},i);
  }
  return pdf.save(title);
}

export async function downloadPlan(input:PlanInput){
  const bytes=await createPlan(input);
  const link=document.createElement("a");
  const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
  const slug=input.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  link.href=url;
  link.download=(slug||"make-it-home")+"-plan.pdf";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
