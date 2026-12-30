import {keys,type Changes,type Item} from "./finishes";

// Picture mode and the printed plan share these renders. In a mask, the red channel names the
// editable surface at each pixel.
// The shower also shows in the house overview and through the hallway door.
const withShower:Record<number,number>={0:8,4:9,6:7};
export const plateOf=(room:number,shower:boolean)=>"/rooms/"+(shower?withShower[room]??room:room)+"-";

function pixels(url:string){
  const image=new Image();
  image.src=url;
  return image.decode().then(()=>{
    const buffer=document.createElement("canvas");
    buffer.width=image.width;
    buffer.height=image.height;
    const ctx=buffer.getContext("2d")!;
    ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,image.width,image.height);
  });
}
export const loadLayers=(base:string)=>
  Promise.all(["photo.webp","mask.png","light.webp"].map(name=>pixels(base+name)));

type Mask=Pick<ImageData,"data"|"width"|"height">;
export function itemAt({data,width}:Mask,x:number,y:number):Item|undefined{
  const i=4*(x+y*width);
  return data[i+1]||data[i+2]?undefined:keys[data[i]/10-1];
}

// This runs on every color change. Work out the 256 shades of each chosen color once, stored
// under its number in the mask, so each pixel only needs a lookup.
export function tint([photo,mask,light]:ImageData[],colors:Changes){
  const out=new ImageData(new Uint8ClampedArray(photo.data),photo.width,photo.height);
  const shades:(Uint8ClampedArray|undefined)[]=Array(256).fill(undefined);
  keys.forEach((key,i)=>{
    const color=colors[key]?.slice(1).match(/../g)?.map(s=>parseInt(s,16)/255);
    if(color) shades[(i+1)*10]=Uint8ClampedArray.from({length:768},(_,j)=>Math.floor(j/3)*color[j%3]);
  });
  const to=out.data,ids=mask.data,from=light.data;
  for(let i=0;i<to.length;i+=4){
    const shade=shades[ids[i]];
    if(!shade||ids[i+1]||ids[i+2]) continue;
    to[i]=shade[from[i]*3];
    to[i+1]=shade[from[i+1]*3+1];
    to[i+2]=shade[from[i+2]*3+2];
  }
  return out;
}

// Place a label on the thickest visible part of each item, as fractions of the picture.
export function anchors(mask:Mask){
  const step=4,w=Math.floor(mask.width/step),h=Math.floor(mask.height/step);
  const ids:(Item|undefined)[]=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) ids.push(itemAt(mask,x*step+2,y*step+2));
  const depth=new Float32Array(w*h);
  const near=(i:number,x:number,y:number,dx:number,dy:number)=>
    x+dx<0||x+dx>=w||y+dy<0||y+dy>=h||ids[i+dx+dy*w]!==ids[i]?0:depth[i+dx+dy*w];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=x+y*w;
    if(ids[i]) depth[i]=1+Math.min(near(i,x,y,-1,0),near(i,x,y,0,-1));
  }
  const best=new Map<Item,{x:number;y:number;depth:number}>();
  for(let y=h-1;y>=0;y--) for(let x=w-1;x>=0;x--){
    const i=x+y*w,id=ids[i];
    if(!id) continue;
    depth[i]=Math.min(depth[i],1+near(i,x,y,1,0),1+near(i,x,y,0,1));
    if(depth[i]>(best.get(id)?.depth??0)) best.set(id,{x:(x+.5)/w,y:(y+.5)/h,depth:depth[i]});
  }
  return best;
}
