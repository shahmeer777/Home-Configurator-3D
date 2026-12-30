import type {Font} from "./font";

export type Jpeg={bytes:Uint8Array;width:number;height:number;stencil?:boolean};
export type Face="serif"|"sans";
// Draw writing the embedded fonts cannot show, such as Arabic or Urdu, as a one-bit
// stencil. It takes the text color and leaves the page behind it untouched.
export type Raster={measure:(text:string,face:Face,size:number)=>number;
  draw:(text:string,face:Face,size:number)=>Jpeg&{w:number;h:number;rise:number}};
type Style={face?:Face;size?:number;color?:string;align?:"left"|"right"};

const extra="€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ";
const toByte=(code:number)=>code>=32&&code<127||code>=160&&code<256?code:
  code>255?(at=>at<0?0:at+128)(extra.indexOf(String.fromCharCode(code))):0;
const toCode=(byte:number)=>byte>=128&&byte<160?extra.charCodeAt(byte-128):byte;
const num=(n:number)=>String(Math.round(n*100)/100);
const rgb=(hex:string)=>hex.slice(1).match(/../g)!.map(s=>num(parseInt(s,16)/255)).join(" ");
const latin=(text:string)=>Uint8Array.from(text,c=>c.charCodeAt(0)&255);
const title16=(text:string)=>"<FEFF"+Array.from({length:text.length},(_,i)=>text.charCodeAt(i).toString(16).padStart(4,"0")).join("")+">";

// A small PDF writer for text, shapes and photos. Coordinates start at the top left, in points.
export class Pdf{
  private pages:{content:string[];images:Set<number>}[]=[];
  private images:Jpeg[]=[];
  constructor(readonly width:number,readonly height:number,private fonts:Record<Face,Font>,private raster:Raster){}
  get count(){return this.pages.length;}
  page(){this.pages.push({content:[],images:new Set()});}
  private put(command:string,page=this.pages.length-1){this.pages[page].content.push(command);}
  private plain(text:string,face:Face){
    return Array.from(text).every(c=>{
      const code=c.codePointAt(0)!;
      return toByte(code)>0&&this.fonts[face].glyph(code)>0;
    });
  }
  measure(text:string,{face="sans",size=10}:Style={}){
    if(!this.plain(text,face)) return this.raster.measure(text,face,size);
    return Array.from(text).reduce((sum,c)=>sum+this.fonts[face].width(c.codePointAt(0)!),0)*size/1000;
  }
  text(text:string,x:number,y:number,style:Style={},page=this.pages.length-1){
    if(!text) return;
    const {face="sans",size=10,color="#10231D",align="left"}=style;
    const left=align==="right"?x-this.measure(text,style):x;
    if(!this.plain(text,face)){
      const image=this.raster.draw(text,face,size);
      this.image(image,left,y-image.rise,image.w,image.h,page,color);
      return;
    }
    const codes=Array.from(text,c=>toByte(c.codePointAt(0)!).toString(16).padStart(2,"0")).join("");
    this.put(`BT /${face} ${num(size)} Tf ${rgb(color)} rg ${num(left)} ${num(this.height-y)} Td <${codes}> Tj ET`,page);
  }
  lines(text:string,width:number,style:Style={}){
    const result:string[]=[];
    for(const paragraph of text.split(/\r?\n/)){
      let line="";
      for(let word of paragraph.split(/\s+/).filter(Boolean)){
        const joined=line?line+" "+word:word;
        if(this.measure(joined,style)<=width){line=joined;continue;}
        if(line) result.push(line);
        while(this.measure(word,style)>width){
          const letters=Array.from(word);
          let fit=letters.length-1;
          while(fit>1&&this.measure(letters.slice(0,fit).join(""),style)>width) fit--;
          if(fit<1) break;
          result.push(letters.slice(0,fit).join(""));
          word=letters.slice(fit).join("");
        }
        line=word;
      }
      result.push(line);
    }
    return result;
  }
  rect(x:number,y:number,w:number,h:number,fill:string,stroke?:string){
    this.put(`${rgb(fill)} rg ${stroke?rgb(stroke)+" RG .5 w ":""}${num(x)} ${num(this.height-y-h)} ${num(w)} ${num(h)} re ${stroke?"B":"f"}`);
  }
  line(x1:number,y1:number,x2:number,y2:number,color="#B9C1BA",weight=.6){
    this.put(`${rgb(color)} RG ${weight} w ${num(x1)} ${num(this.height-y1)} m ${num(x2)} ${num(this.height-y2)} l S`);
  }
  // Each step is a line to one point, or a curve through three. The first step sets the start.
  stroke(steps:number[][],color:string,weight:number){
    const path=steps.map((points,i)=>points.map((p,j)=>num(j%2?this.height-p:p)).join(" ")+(i===0?" m":points.length===2?" l":" c"));
    this.put(`${rgb(color)} RG ${num(weight)} w 1 j ${path.join(" ")} S`);
  }
  dot(x:number,y:number,r:number,fill:string,stroke:string){
    const k=r*.5523,cy=this.height-y;
    const curve=(...points:number[])=>points.map((p,i)=>num((i%2?cy:x)+p)).join(" ")+" c";
    this.put([rgb(fill),"rg",rgb(stroke),"RG 1 w",num(x+r),num(cy),"m",curve(r,k,k,r,0,r),curve(-k,r,-r,k,-r,0),
      curve(-r,-k,-k,-r,0,-r),curve(k,-r,r,-k,r,0),"B"].join(" "));
  }
  image(jpeg:Jpeg,x:number,y:number,w:number,h:number,page=this.pages.length-1,fill="#000000"){
    let id=this.images.indexOf(jpeg);
    if(id<0) id=this.images.push(jpeg)-1;
    this.pages[page].images.add(id);
    this.put(`q ${rgb(fill)} rg ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(this.height-y-h)} cm /I${id} Do Q`,page);
  }
  save(title:string){
    const chunks:Uint8Array[]=[],offsets:number[]=[];
    let size=0;
    const add=(part:string|Uint8Array)=>{
      const bytes=typeof part==="string"?latin(part):part;
      chunks.push(bytes);size+=bytes.length;
    };
    const object=(id:number,body:string,data?:Uint8Array)=>{
      offsets[id]=size;
      add(`${id} 0 obj\n${data?body.replace(/>>$/,`/Length ${data.length} >>`):body}\n`);
      if(data){add("stream\n");add(data);add("\nendstream\n");}
      add("endobj\n");
    };
    // Fixed objects come first: catalog, page tree, information, then three objects per font.
    const faces=Object.keys(this.fonts) as Face[];
    const imageAt=4+faces.length*3,pageAt=imageAt+this.images.length;
    add("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
    object(1,"<< /Type /Catalog /Pages 2 0 R /Lang (en) /ViewerPreferences << /DisplayDocTitle true >> >>");
    object(2,`<< /Type /Pages /Count ${this.count} /Kids [${this.pages.map((_,i)=>pageAt+i*2+" 0 R").join(" ")}] >>`);
    object(3,`<< /Title ${title16(title)} /Creator (Make It Home) >>`);
    faces.forEach((face,i)=>{
      const font=this.fonts[face],id=4+i*3,name=face==="serif"?"MakeItHome-Fraunces":"MakeItHome-Hanken";
      const widths=Array.from({length:224},(_,j)=>{const code=toCode(j+32);return code?Math.round(font.width(code)):0;});
      object(id,`<< /Type /Font /Subtype /TrueType /BaseFont /${name} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${widths.join(" ")}] /FontDescriptor ${id+1} 0 R >>`);
      object(id+1,`<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${font.box.join(" ")}] /ItalicAngle 0 /Ascent ${Math.round(font.ascent)} /Descent ${Math.round(font.descent)} /CapHeight 700 /StemV 80 /FontFile2 ${id+2} 0 R >>`);
      object(id+2,`<< /Length1 ${font.data.length} >>`,font.data);
    });
    this.images.forEach(({bytes,width,height,stencil},i)=>object(imageAt+i,
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ${stencil?"/ImageMask true /Decode [1 0] /BitsPerComponent 1":"/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode"} >>`,bytes));
    const fontList=faces.map((face,i)=>`/${face} ${4+i*3} 0 R`).join(" ");
    this.pages.forEach(({content,images},i)=>{
      const id=pageAt+i*2;
      object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(this.width)} ${num(this.height)}] /Contents ${id+1} 0 R /Resources << /Font << ${fontList} >> /XObject << ${[...images].map(n=>`/I${n} ${imageAt+n} 0 R`).join(" ")} >> >> >>`);
      object(id+1,"<< >>",latin(content.join("\n")));
    });
    const start=size,total=offsets.length;
    add(`xref\n0 ${total}\n0000000000 65535 f \n`);
    for(let id=1;id<total;id++) add(String(offsets[id]).padStart(10,"0")+" 00000 n \n");
    add(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    const out=new Uint8Array(size);
    let at=0;
    for(const chunk of chunks){out.set(chunk,at);at+=chunk.length;}
    return out;
  }
}
