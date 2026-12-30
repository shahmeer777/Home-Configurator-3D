import sharp from "sharp";
import {stat} from "node:fs/promises";
const frames=["base","walls","windows","furniture","closed","warm","roof","home","shower"];
let total=0;
for(const frame of frames){
  const final=frame==="home"||frame==="shower";
  const path="public/mini/"+frame+".webp";
  await sharp("renders/work/mini/"+frame+".png").resize(final?1344:frame==="base"?560:860).webp({quality:final?91:79,alphaQuality:80,effort:5}).toFile(path);
  const size=(await stat(path)).size;
  if(frame!=="shower")total+=size;
  console.log(frame,size);
}
console.log("Intro including final frame",total);
if(total>500000)throw Error("Over intro budget");
