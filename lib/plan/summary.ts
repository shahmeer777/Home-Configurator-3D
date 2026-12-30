import {items,options,tones,type Changes,type Item} from "../home/finishes";
import {palette,parts} from "../home/model";
import {rooms} from "../path/route";

type Design={colors:Changes;shower:boolean};
export const planRooms=[1,2,3,4,5,6];

// Describe the kind of surface only. The site has no brands or product data to print.
const surfaces:Record<Item,string>={
  runner:"Textile",bench:"Upholstery",sofa:"Upholstery",pillows:"Textile",coffee:"Wood",rug:"Textile",
  lower:"Cabinet finish",upper:"Cabinet finish",worktop:"Stone look",hardware:"Metal",
  panels:"Wall paneling",carpet:"Textile",frames:"Wood",
  bed:"Textile",frame:"Wood",blanket:"Textile",tables:"Wood",mat:"Textile",
  tile:"Glazed tile",tub:"Bath enamel",vanity:"Wood",fittings:"Metal",stone:"Floor tile",
};

// An item can have more than one color until the visitor picks one for the whole piece. Print the main two.
function originalOf(key:Item){
  const used=parts.filter(p=>p.item===key).map(p=>palette[p.finish]);
  return [...new Set<string>([items[key][2],...used])].slice(0,2).map(c=>c.toUpperCase());
}
const names=new Map(Object.entries(palette).map(([name,hex])=>[hex.toUpperCase(),name[0].toUpperCase()+name.slice(1)]));
const nameOf=(colors:string[])=>colors.map(hex=>names.get(hex)??hex).join(" + ");

export function roomPlan(room:number,{colors,shower}:Design){
  const rows=options(room,shower).map((key,i)=>{
    const original=originalOf(key);
    const picked=colors[key]?.toUpperCase();
    const changed=!!picked&&!(original.length===1&&original[0]===picked);
    return {
      key,number:i+1,was:nameOf(original),label:items[key][1] as string,surface:surfaces[key],original,changed,
      chosen:changed?[picked]:original,
      color:changed?tones.find(([,hex])=>hex.toUpperCase()===picked)?.[0]??"Custom color":nameOf(original),
    };
  });
  const bathing=room===6?(shower?"Step-free shower with glass panel, grab bars and folding seat":"Freestanding tub"):undefined;
  const converted=room===6&&shower;
  const changes=rows.filter(r=>r.changed).length+Number(converted);
  return {room,name:rooms[room].name,rows,bathing,converted,changes};
}
export type RoomPlan=ReturnType<typeof roomPlan>;
export const homePlan=(design:Design)=>planRooms.map(room=>roomPlan(room,design));
export const designedRooms=(design:Design)=>homePlan(design).filter(r=>r.changes).length;
