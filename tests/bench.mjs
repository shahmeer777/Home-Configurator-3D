// Repeatable load for speed checks: recolor every room picture and place its labels.
import {createHash} from "node:crypto";
import {registerHooks} from "node:module";
import sharp from "sharp";

registerHooks({resolve:(name,context,next)=>
  next(/^\.\.?\//.test(name)&&!/\.\w+$/.test(name)?name+".ts":name,context)});
globalThis.ImageData=class{
  constructor(data,width,height){Object.assign(this,{data,width,height});}
};
const {tint,anchors}=await import("../lib/home/plates.ts");
const {keys}=await import("../lib/home/finishes.ts");

const colors=Object.fromEntries(keys.map((key,i)=>[key,"#"+((i+1)*654321%16777216).toString(16).padStart(6,"0")]));
const hash=createHash("sha256");
const time={tint:0,anchors:0};
const rounds=Number(process.env.ROUNDS??4);
for(let plate=0;plate<10;plate++){
  const layers=await Promise.all(["photo.webp","mask.png","light.webp"].map(async name=>{
    const {data,info}=await sharp(`public/rooms/${plate}-${name}`).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    return new ImageData(new Uint8ClampedArray(data),info.width,info.height);
  }));
  let image,places;
  for(let i=0;i<rounds;i++){
    let start=performance.now();
    image=tint(layers,colors);
    time.tint+=performance.now()-start;
    start=performance.now();
    places=anchors(layers[1]);
    time.anchors+=performance.now()-start;
  }
  hash.update(image.data).update(JSON.stringify([...places]));
}
// Standard output holds only the result, so two versions of the code can be compared.
console.log(hash.digest("hex"));
for(const [name,ms] of Object.entries(time)) console.error(name,(ms/rounds/10).toFixed(2),"ms per picture");
