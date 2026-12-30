// Composite the Cycles region in native equirectangular coordinates, then
// generate perspective previews from the same eye and FOV as the live camera.
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
const original='../preserved-4180-before-stage-a/public/panorama/';
for(const name of ['before','after','bath']){
  const main=await sharp(await readFile(original+name+'.webp')).removeAlpha().raw().toBuffer();
  const patch=await sharp('renders/work/mini/'+name+'-wall.png').removeAlpha().raw().toBuffer();
  for(let y=0;y<256;y++)for(let x=0;x<448;x++){
    const alpha=Math.min(1,x/20,(447-x)/20,y/20,(255-y)/20);
    for(let c=0;c<3;c++){
      const p=((y+848)*4096+1728+x)*3+c;
      main[p]=Math.round(main[p]*(1-alpha)+patch[(y*448+x)*3+c]*alpha);
    }
  }
  await sharp(main,{raw:{width:4096,height:2048,channels:3}}).webp({quality:95}).toFile('public/panorama/'+name+'.webp');
  if(name==='bath')continue;
  const width=1536,height=864,fov=Math.tan(37*Math.PI/180);
  const flat=Buffer.alloc(width*height*3);
  const yaw=.177,pitch=-.272;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const right=(2*x-width)*fov/height,up=(1-2*y/height)*fov;
    const forward=Math.cos(pitch)-up*Math.sin(pitch),z=Math.sin(pitch)+up*Math.cos(pitch);
    const u=2048+(yaw+Math.atan2(right,forward))*2048/Math.PI;
    const v=1024-Math.atan2(z,Math.hypot(forward,right))*2048/Math.PI;
    const i=Math.floor(u),j=Math.floor(v),dx=u-i,dy=v-j;
    for(let c=0;c<3;c++){
      const p=(j*4096+i)*3+c;
      flat[(y*width+x)*3+c]=Math.round(((1-dx)*main[p]+dx*main[p+3])*(1-dy)+((1-dx)*main[p+12288]+dx*main[p+12291])*dy);
    }
  }
  const frame=sharp(flat,{raw:{width,height,channels:3}});
  await frame.clone().webp({quality:88}).toFile('public/scene/'+name+'.webp');
  await frame.clone().resize(480).webp({quality:75}).toFile('public/panorama/'+(name==='before'?'preview':'shower')+'.webp');
}
