import type {Item} from "./finishes";
// Metres from the north-west corner. The same layout drives Blender, WebGL and walking.
export type Rect = { x: number; z: number; width: number; depth: number };
export type Part = Rect & {
  base: number; height: number; finish: keyof typeof palette; shape: "box" | "soft" | "round" | "oval" | "tub" | "lettering";
  item?:Item; group: string; angle: number; tilt: number;
};
export const palette = {
  plaster: "#e9d5b6", porcelain: "#fff8ea", trim: "#f8eaca", oak: "#bb8355", teak: "#93522e",
  walnut: "#60351f", brass: "#daa15b", pine: "#15483e", forest: "#092e2a", sage: "#93a58b",
  linen: "#e7d6b6", clay: "#b45936", rust: "#833b29", charcoal: "#2c2924", stone: "#c5b397",
  leaf: "#386647", window: "#ffebc6", light: "#fff1c8", sky: "#95acbb", night: "#213d4b",
  ocean: "#345660", book: "#c48044", peach: "#f3ba8e", base: "#142f28",
};
type Finish = keyof typeof palette;
export const parts: Part[] = [];
export const blocks: Rect[] = [];
let group = "Foundation";

function piece(finish: Finish, x: number, z: number, base: number, width: number, depth: number,
               height: number, shape: Part["shape"]="box", angle=0, tilt=0) {
  const part:Part={x,z,base,width,depth,height,finish,shape,group,angle,tilt};
  parts.push(part);
  return part;
}
function obstacle(x: number,z: number,width: number,depth: number) {
  blocks.push({x,z,width,depth});
}
piece("walnut",6.4,3.8,-.47,13.2,8,.4);
piece("brass",6.4,3.8,-.1,13.16,7.96,.04);
piece("stone",6.4,3.8,-.07,13.04,7.84,.061);
for(const [x,z,w,d] of [[2.4,2,4.8,4],[6.4,2,3.2,4],[10.4,2,4.8,4],[1.4,5.8,2.8,3.6],[6,4.8,6.4,1.6]]) {
  piece("oak",x,z,-.051,w,d,.051);
}
piece("stone",11,5.8,-.05,3.6,3.6,.05).item="stone";
piece("sage",6,6.6,-.051,6.4,2,.051);
for(let i=0;i<3;i++) piece("stone",1.4,7.95+i*.4,-.47,1.85,.42,.47-.15*(i+1));
obstacle(.425,8.35,.26,1.6);
obstacle(2.375,8.35,.26,1.6);
obstacle(1.4,9.12,2.1,.16);

group = "Walls";
function wall(axis:"x"|"z", fixed:number, from:number, to:number, doors:number[] = [], finish:Finish="plaster") {
  const horizontal=axis==="x";
  function rect(a:number,b:number,thickness:number):Rect{
    const center=(a+b)/2;
    return horizontal
      ? {x:center,z:fixed,width:b-a,depth:thickness}
      : {x:fixed,z:center,width:thickness,depth:b-a};
  }
  function strip(a:number,b:number,y:number,h:number,thickness:number,color:Finish){
    if(b<=a) return;
    const {x,z,width,depth}=rect(a,b,thickness);
    const part=piece(color,x,z,y,width,depth,h);
    if(color==="pine"&&x>9.2) part.item="tile";
  }

  // Stop the wall at the outside of each casing. The jamb alone lines the
  // opening, so no pair of visible faces competes for the same depth.
  const halfOpening=.45, casing=.058;
  let previous=from;
  function panel(end:number,hasRightJamb:boolean){
    const left=previous+(previous===from?0:casing);
    const right=end-(hasRightJamb?casing:0);
    strip(left,right,.105,2.445,.105,finish);
    strip(left,right,0,.105,.135,finish==="pine"?"forest":"walnut");
    // Walking still uses the full solid span, including both jambs.
    blocks.push(rect(previous,end,.105));
  }
  for(const door of doors){
    const left=door-halfOpening,right=door+halfOpening;
    panel(left,true);
    strip(left-casing,left,0,2.15,.152,"oak");
    strip(right,right+casing,0,2.15,.152,"oak");
    strip(left-casing,right+casing,2.15,.065,.152,"oak");
    strip(left-casing,right+casing,2.215,.335,.105,finish);
    previous=right;
  }
  panel(to,false);
  strip(from,to,2.55,.05,.13,"trim");
}
wall("x",0,0,12.8);
wall("z",0,0,7.6);
wall("x",7.6,0,2.8,[1.4],"pine");
wall("x",4,0,9.2,[1.4,6.4,8.6]);
wall("x",4,9.2,12.8,[],"pine");
wall("z",4.8,0,4,[2.9]);
wall("z",8,0,4);
wall("z",2.8,4,7.6,[4.8]);
wall("x",5.6,2.8,9.2);
wall("z",9.2,4,7.6,[4.8]);
wall("x",7.6,9.2,12.8);
wall("z",12.8,0,4);
wall("z",12.8,4,7.6,[],"pine");

function windowPane(x:number,z:number,w:number,side=false,light:Finish="window") {
  function frame(color:Finish,offset:number,base:number,width:number,height:number,depth:number){
    piece(color,x+(side?0:offset),z+(side?offset:0),base,side?depth:width,side?width:depth,height);
  }
  frame("walnut",0,.68,w+.12,1.62,.07);
  frame(light,0,.74,w,1.5,.085);
  for(const i of [-1,0,1]) frame("trim",w*i/4,.74,.028,1.5,.104);
  frame("trim",0,1.66,w,.03,.108);
  frame("trim",0,.67,w+.22,.066,.23);
  for(const i of [-1,1]) {
    frame("linen",i*(w/2+.08),.23,.26,2.18,.15);
    for(let j=0;j<5;j++) frame("trim",i*(w/2+.08)+j*.052-.104,.23,.025,2.18,.17);
  }
}
function pendant(x:number,z:number,bottom=2.15){
  piece("brass",x,z,bottom+.11,.019,.019,2.49-bottom,"round");
  piece("light",x,z,bottom-.09,.235,.235,.235,"oval");
  piece("brass",x,z,bottom+.098,.109,.109,.056,"round");
}
function plant(x:number,z:number,base=0,s=1) {
  piece("clay",x,z,base,.32*s,.32*s,.34*s,"round");
  piece("walnut",x,z,base+.335*s,.28*s,.28*s,.015*s,"round");
  for(let i=0;i<16;i++){
    const a=i*2.4+x*3.21, h=(.22+.59*Math.sin(1.76*i+x*.83)**2)*s;
    const span=s*(.065+.076*Math.cos(i*1.41));
    const px=x+span*Math.sin(a),pz=z+span*Math.cos(a);
    piece("forest",px,pz,base+.32*s,.009*s,.009*s,h,"round");
    piece(i%4?"leaf":"sage",px+.079*s*Math.sin(a),pz+.079*s*Math.cos(a),
      base+.24*s+h,.13*s,.035*s,.31*s,"oval",a,.56+.7*Math.abs(Math.sin(a)));
  }
}
function art(x:number,z:number,base:number,w:number,h:number,side=false){
  const sign=side?-1:1;
  function band(color:Finish,offset:number,b:number,width:number,height:number,layer:number){
    const pos=sign*layer*.009;
    piece(color,side?x+pos:x+offset,side?z+offset:z+pos,base+b,side?.014:width,side?width:.014,height);
  }
  band("walnut",0,0,w,h,0);
  band("trim",0,.028,w-.056,h-.056,1);
  band("peach",0,.1*h,w*.79,h*.8,2);
  band("clay",0,.1*h,w*.79,h*.37,3);
  band("pine",0,.1*h,w*.79,h*.17,4);
  piece("porcelain",side?x-.05:x+.12*w,side?z-.12*w:z+.05,base+h*.54,side?.009:w*.3,side?w*.3:.009,w*.3,"oval");
}
function legs(x:number,z:number,w:number,d:number,h:number) {
  for(const a of [-1,1]) for(const b of [-1,1]) piece("walnut",x+a*w/2,z+b*d/2,0,.052,.052,h);
}
function books(x:number,z:number,y:number) {
  for(let i=0;i<3;i++) piece((["rust","trim","ocean"] as const)[i],x,z,y+i*.041,.26,.185,.04,"box",i*.16);
}
function rug(x:number,z:number,w:number,d:number,tone:Finish,item:Item){
  piece(tone,x,z,.004,w,d,.009).item=item;
  for(const sign of [-1,1]) for(const edge of [.055,.098]) {
    piece("linen",x+sign*(w/2-edge),z,.013,.014,d-.11,.002);
    piece("linen",x,z+sign*(d/2-edge),.013,w-.11,.014,.002);
  }
}

group="Entrance";
rug(1.4,6.18,1.18,2.4,"rust","runner");
obstacle(.33,5.84,.52,1.42);
legs(.33,5.84,.32,1.25,.43);
piece("teak",.33,5.84,.41,.5,1.42,.08,"soft");
piece("linen",.33,5.84,.49,.48,1.38,.105,"soft").item="bench";
piece("sage",.32,5.35,.595,.41,.32,.32,"soft").item="bench";
plant(2.33,6.89,0,1.16);
obstacle(2.33,6.89,.47,.47);
plant(.44,4.52);
obstacle(.44,4.52,.44,.44);
art(2.72,5.94,1.02,.85,1.12,true);
pendant(1.4,5.78);
windowPane(.08,6.06,1.48,true);
for(const x of [.67,2.13]){
  piece("brass",x,7.702,1.45,.13,.12,.39);
  piece("light",x,7.78,1.51,.087,.09,.27);
}

group="Living room";
windowPane(.08,1.93,2.35,true);
windowPane(1.25,.08,1.48);
pendant(2.4,1.75,2.21);
rug(2.5,1.8,3.16,2.39,"sage","rug");
obstacle(2.81,.79,2.58,1);
legs(2.81,.79,2.29,.7,.22);
piece("pine",2.81,.79,.15,2.58,1,.32,"soft").item="sofa";
piece("pine",2.81,.38,.39,2.58,.25,.56,"soft").item="sofa";
for(const x of [1.64,3.98]) piece("pine",x,.83,.31,.24,.95,.46,"soft").item="sofa";
for(const x of [2.06,2.81,3.56]){
  piece("sage",x,.89,.425,.735,.74,.155,"soft").item="sofa";
  piece("sage",x,.55,.55,.735,.26,.45,"soft").item="sofa";
}
for(const x of [1.96,3.68]) piece(x<2?"clay":"linen",x,.78,.55,.42,.21,.38,"soft",x<2?.2:-.21).item="pillows";
obstacle(2.81,1.94,1.24,.66);
legs(2.81,1.94,1,.46,.36);
piece("teak",2.81,1.94,.35,1.24,.66,.072,"soft").item="coffee";
books(3.05,1.92,.422);
plant(2.48,1.98,.422,.34);
plant(.53,.55,0,1.47);
obstacle(.53,.55,.53,.53);
art(3.06,.074,1.24,1.42,.94);
piece("brass",4.35,.66,0,.032,.032,1.44,"round");
piece("light",4.35,.66,1.39,.44,.44,.29,"round");
obstacle(4.35,.66,.35,.35);

group="Kitchen";
windowPane(6.41,.08,1.44);
obstacle(6.4,.402,3.04,.68);
obstacle(7.62,1.87,.62,2.26);
for(let i=0;i<5;i++){
  const x=5.2+i*.6;
  piece("pine",x,.41,.06,.59,.66,.82).item="lower";
  piece("brass",x,.758,.71,.24,.022,.025).item="hardware";
}
piece("stone",6.4,.41,.88,3.05,.725,.068).item="worktop";
piece("charcoal",6.37,.399,.95,.74,.4,.012,"soft");
piece("brass",6.37,.249,.96,.04,.04,.33,"round").item="hardware";
piece("brass",6.37,.33,1.26,.04,.21,.036).item="hardware";
for(let i=0;i<4;i++) {
  const z=1.04+i*.55;
  piece("pine",7.62,z,.06,.6,.54,.84).item="lower";
  piece("oak",7.7,z,1.47,.45,.54,.81).item="upper";
  piece("brass",7.45,z,1.59,.039,.18,.027).item="hardware";
  piece("brass",7.3,z,.75,.035,.18,.024).item="hardware";
}
piece("stone",7.6,1.875,.89,.67,2.29,.06).item="worktop";
piece("light",7.51,1.88,1.45,.08,2.14,.021);
for(let i=0;i<4;i++) piece("charcoal",7.48+.23*(i%2),1.21+.29*Math.floor(i/2),.96,.197,.197,.01,"round");
plant(5.35,.43,.948,.59);
plant(7.57,2.63,.95,.49);
pendant(6.25,2.15);

group="Hallway";
rug(6.02,4.81,5.54,.92,"clay","carpet");
for(const x of [3.7,5.99,8.14]) pendant(x,4.79);
for(let i=0;i<16;i++) {
  const x=3.01+.397*i;
  piece("pine",x,5.531,0,.397,.05,.84).item="panels";
  piece("forest",x,5.49,0,.033,.048,.83).item="panels";
}
piece("walnut",6,5.5,.84,6.32,.095,.047);
for(const x of [3.56,4.58,5.6,6.62,7.64,8.66]){
  piece("teak",x,5.51,1.49,.57,.04,.75).item="frames";
  piece("linen",x,5.48,1.52,.51,.035,.69);
  piece(x>6?"sage":"ocean",x,5.45,1.58,.39,.03,.56);
  piece(x>6?"clay":"peach",x,5.43,1.58,.39,.023,.14+.09*Math.sin(x*3.4));
  piece("trim",x-.067,5.422,1.89,.126,.016,.126,"oval");
}
for(const x of [3.7,5.85,7.63]) {
  piece("brass",x,4.12,1.61,.072,.16,.36);
  piece("light",x,4.21,1.71,.15,.15,.15,"oval");
}

group="Bedroom";
windowPane(9.1,.08,1.28,false,"sky");
obstacle(10.97,1.55,2.05,2.35);
rug(10.94,1.87,2.96,3.23,"ocean","mat");
legs(10.97,1.55,1.82,2.08,.22);
piece("teak",10.97,1.55,.15,2.05,2.35,.23,"soft").item="frame";
piece("teak",10.97,.37,.28,2.15,.14,.92,"soft").item="frame";
piece("linen",10.97,1.59,.37,2.02,2.24,.27,"soft").item="bed";
piece("porcelain",10.97,1.92,.61,2.035,1.67,.17,"soft").item="bed";
piece("clay",10.97,2.31,.761,2.063,.57,.062,"soft").item="blanket";
for(const x of [10.48,11.46]) piece("trim",x,.78,.64,.86,.5,.19,"soft",.07).item="bed";
for(const x of [9.57,12.37]){
  obstacle(x,.74,.55,.53);
  piece("walnut",x,.74,0,.55,.53,.55).item="tables";
  piece("brass",x,1.015,.42,.14,.022,.021);
  piece("brass",x,.74,.55,.05,.05,.33,"round");
  piece("light",x,.74,.83,.34,.34,.254,"round");
}
art(10.97,.08,1.42,1.23,.73);
books(9.54,.87,.557);
plant(12.34,3.47,0,1.21);
obstacle(12.34,3.47,.45,.45);
pendant(10.47,2.68);

group="Bathroom";
windowPane(9.28,6.36,1.49,true,"night");
export const tubBounds={x:11.41,z:5.04,width:1.76,depth:.87};
export const showerBounds=[
  {x:11.68,z:4.39,width:.6,depth:.44},
  {x:12.416,z:5.03,width:.04,depth:.85},
];
piece("porcelain",11.41,5.04,0,1.68,.84,.622,"tub").item="tub";
piece("sky",11.41,5.04,.386,1.45,.72,.02,"oval");

piece("stone",11.44,4.081,1.17,.76,.083,.35);
piece("walnut",11.44,4.125,1.18,.73,.032,.32);
piece("light",11.44,4.148,1.47,.73,.017,.016);
for(const x of [11.24,11.34,11.44]){
  piece(x===11.34?"porcelain":"rust",x,4.162,1.19,.067,.067,.143,"round");
  piece("brass",x,4.162,1.33,.026,.025,.047,"round");
}
for(const x of [12.12,12.27]) piece("brass",x,4.122,1.09,.058,.112,.067,"soft").item="fittings";
piece("teak",9.57,6.12,.45,.43,.43,.05,"round");
legs(9.57,6.12,.22,.22,.45);
for(let i=0;i<3;i++) piece("linen",9.57,6.12,.5+i*.06,.32,.25,.058,"soft",.045*i);
obstacle(9.57,6.12,.43,.43);
piece("brass",12.19,4.32,2.2,.032,.53,.032).item="fittings";
piece("brass",12.19,4.58,2.13,.34,.34,.064,"round").item="fittings";
piece("light",11.02,4.09,2.51,3.48,.041,.031);
piece("ocean",12.731,6.76,1.08,.051,1.05,1.06);
piece("brass",12.54,6.75,.94,.049,.052,.25).item="fittings";
piece("brass",12.47,6.75,1.17,.17,.05,.046).item="fittings";
obstacle(12.39,6.76,.61,1.29);
piece("teak",12.39,6.76,0,.61,1.29,.79).item="vanity";
piece("porcelain",12.39,6.76,.79,.67,1.33,.095);
piece("linen",12.38,6.77,.88,.47,.62,.114,"oval");
plant(9.65,7.12);
obstacle(9.65,7.12,.45,.45);

group="Courtyard";
for(let i=0;i<15;i++){
  const x=3.1+i*.41;
  const size=.38+.4*Math.abs(Math.sin(i*.79));
  piece(i%3?"leaf":"sage",x,6.06,.015,.61,.55,size,"oval",i*.24);
  piece("forest",x,6.36,.02,.43,.37,size*.61,"oval");
}
for(const x of [3.4,8.57]) plant(x,6.13,0,1.41);
for(let i=0;i<6;i++) piece("stone",4.23+i*.69,7.1,0,.57,.64,.032);
group="Ceilings";
for(const [x,z,w,d] of [[6.4,2,12.8,4],[1.4,5.8,2.8,3.6],[6,4.8,6.4,1.6],[11,5.8,3.6,3.6]]){
  piece("trim",x,z,2.601,w,d,.04);
}
