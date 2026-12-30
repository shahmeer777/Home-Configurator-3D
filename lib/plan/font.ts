// Unpack a WOFF file into the TrueType data that PDF readers and printers expect.
export type Font={data:Uint8Array;glyph:(code:number)=>number;width:(code:number)=>number;
  ascent:number;descent:number;box:number[]};

async function inflate(bytes:Uint8Array<ArrayBuffer>){
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function readFont(buffer:ArrayBuffer):Promise<Font>{
  const woff=new DataView(buffer);
  if(woff.getUint32(0)!==0x774f4646||woff.getUint32(4)!==0x10000) throw new Error("Expected a TrueType WOFF font");
  const count=woff.getUint16(12);
  const tables=await Promise.all(Array.from({length:count},async(_,i)=>{
    const at=44+i*20;
    const tag=woff.getUint32(at),start=woff.getUint32(at+4),packed=woff.getUint32(at+8),size=woff.getUint32(at+12);
    const raw=new Uint8Array(buffer.slice(start,start+packed));
    return {tag,sum:woff.getUint32(at+16),bytes:packed<size?await inflate(raw):raw};
  }));
  const header=12+16*count;
  const data=new Uint8Array(tables.reduce((n,t)=>n+Math.ceil(t.bytes.length/4)*4,header));
  const out=new DataView(data.buffer);
  const power=Math.floor(Math.log2(count));
  out.setUint32(0,0x10000);
  out.setUint16(4,count);
  out.setUint16(6,16*2**power);
  out.setUint16(8,power);
  out.setUint16(10,16*(count-2**power));
  const views:Record<string,DataView>={};
  let offset=header;
  tables.forEach(({tag,sum,bytes},i)=>{
    [tag,sum,offset,bytes.length].forEach((value,j)=>out.setUint32(12+i*16+j*4,value));
    data.set(bytes,offset);
    const name=String.fromCharCode(tag>>>24,tag>>>16&255,tag>>>8&255,tag&255);
    views[name]=new DataView(data.buffer,offset,bytes.length);
    offset+=Math.ceil(bytes.length/4)*4;
  });
  const {head,hhea,hmtx,cmap}=views;
  const scale=1000/head.getUint16(18);
  const metrics=hhea.getUint16(34);
  let map=0;
  for(let i=0;i<cmap.getUint16(2);i++){
    const at=cmap.getUint32(8+i*8);
    if(cmap.getUint16(at)===4) map=at;
  }
  if(!map) throw new Error("Font has no Unicode table");
  const glyph=(code:number)=>{
    const segments=cmap.getUint16(map+6);
    for(let i=0;i<segments;i+=2){
      if(cmap.getUint16(map+14+i)<code) continue;
      const start=cmap.getUint16(map+16+segments+i);
      if(start>code) return 0;
      const delta=cmap.getUint16(map+16+segments*2+i);
      const rangeAt=map+16+segments*3+i,range=cmap.getUint16(rangeAt);
      if(!range) return (code+delta)&65535;
      const id=cmap.getUint16(rangeAt+range+2*(code-start));
      return id?(id+delta)&65535:0;
    }
    return 0;
  };
  return {
    data,glyph,
    width:code=>hmtx.getUint16(4*Math.min(glyph(code),metrics-1))*scale,
    ascent:hhea.getInt16(4)*scale,descent:hhea.getInt16(6)*scale,
    box:[36,38,40,42].map(at=>Math.round(head.getInt16(at)*scale)),
  };
}
