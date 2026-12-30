import { blocks, tubBounds, showerBounds, type Rect } from "../home/model";

export type Point = { x: number; z: number };
export type Pose = Point & { yaw: number; pitch: number };
export const radius=.21;
export const enter=8;
export const bathDoor=34;
export const bathroom=37;
export const overview=4;
export const returnHome=41;
export const rooms=[
  {name:"Home",hour:"Dawn",time:overview,image:"home",description:"Select a room to explore the house."},
  {name:"Entrance",hour:"7:10 am",time:8,image:"entrance",description:"Three steps lead through the front door."},
  {name:"Living room",hour:"9:30 am",time:14,image:"living",description:"A low table and rug sit in front of the sofa."},
  {name:"Kitchen",hour:"12:45 pm",time:19,image:"kitchen",description:"Upper cabinets line the wall above the counter."},
  {name:"Hallway",hour:"5:20 pm",time:23,image:"passage",description:"The wood-paneled passage connects the bedrooms and bathroom."},
  {name:"Bedroom",hour:"7:55 pm",time:28,image:"bedroom",description:"A low bed has a lamp on either side."},
  {name:"Bathroom",hour:"9:40 pm",time:bathroom,image:"before",description:"A high tub edge with no grab bars."},
  {name:"Shower",hour:"9:40 pm",time:bathroom,image:"after",description:"A step-free shower with grab bars and a folding teak seat."},
];
export function chapter(time:number) {
  if(time>bathroom+.45) return 0;
  if(time>=bathDoor) return 6;
  if(time>=30.8) return 4;
  if(time>=25.6) return 5;
  if(time>=21.4) return 4;
  if(time>=17.3) return 3;
  if(time>=12.5) return 2;
  return time>=enter ? 1 : 0;
}
export function roomAt({x,z}:Point) {
  if(z<4) return x<4.8 ? 2 : x<8 ? 3 : 5;
  return x<2.8 ? 1 : x>9.2 ? 6 : 4;
}
export const clamp=(n:number,limit=1)=>Math.max(0,Math.min(n,limit));
export function ease(from:number,to:number,t:number) {
  const u=clamp((t-from)/(to-from));
  return u*u*(3-2*u);
}
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const angleDelta=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export const heightAt=(z:number)=>1.6-.45*ease(7.65,8.8,z);

// Camera headings are authored independently so visitors look into a room before turning.
const stops=[
  [8,1.4,8.8,0,-10],[10,1.4,7.25,0,-9],[11.4,1.4,5.55,0,-8],
  [12.5,1.4,4,8,-10],[14,1.38,3.22,30,-15],[15.3,1.76,2.92,64,-16],
  [16.1,2.45,2.9,89,-9],[17.3,4.8,2.9,80,-9],[18.4,5.83,2.9,35,-10],
  [19,6.1,2.87,15,-9],[20.15,6.4,3,92,-6],[21.4,6.4,4,176,-10],
  [22.2,6.4,4.8,130,-11],[23,6.44,4.8,96,-21],[24.4,8,4.8,64,-8],
  [25.1,8.6,4.8,8,-9],[25.6,8.6,4,3,-10],[27,8.69,3.21,36,-11],
  [28,9.14,3.04,55,-15],[29.2,8.68,3.28,105,-8],[30.8,8.6,4,179,-9],
  [32.1,8.6,4.8,118,-9],[33,8.76,4.8,89,-8],[34,9.2,4.8,94,-10],
  [35.2,10.17,5.36,80,-14],[36.5,10.46,6.91,29,-14],[37,10.82,7.3,10,-16],
].map(([time,x,z,yaw,pitch])=>({time,x,z,yaw:yaw*Math.PI/180,pitch:pitch*Math.PI/180}));

export function poseAt(time:number):Pose {
  const i=stops.findIndex(stop=>stop.time>=time);
  if(i<=0) return {...stops[i===0?0:stops.length-1]};
  const a=stops[i-1],b=stops[i];
  const u=clamp((time-a.time)/(b.time-a.time));
  // Monotone cubic turns preserve authored sightlines without stopping at every waypoint.
  function curve(key:"yaw"|"pitch"){
    const before=stops[i-2]??a,after=stops[i+1]??b;
    const slope=(left:number,right:number)=>left*right>0?2*left*right/(left+right):0;
    const diff=b[key]-a[key];
    return mix(a[key],b[key],ease(0,1,u))+u*(1-u)*(
      (1-u)*slope(a[key]-before[key],diff)-u*slope(diff,after[key]-b[key]));
  }
  return { x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),yaw:curve("yaw"),pitch:curve("pitch") };
}

// Minkowski-expanded rectangles let us test a whole segment, including thin walls.
function bounds(rect:Rect) {
  const w=rect.width/2+radius, d=rect.depth/2+radius;
  return {left:rect.x-w,right:rect.x+w,top:rect.z-d,bottom:rect.z+d};
}
export const collisionPlan=(shower:boolean)=>blocks.concat(shower?showerBounds:[tubBounds]);
let obstacles=collisionPlan(false).map(bounds);
export function clear(a:Point,b:Point=a) {
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const {left,right,top,bottom} of obstacles) {
    if((a.x<left && b.x<left)||(a.x>right && b.x>right)||
       (a.z<top && b.z<top)||(a.z>bottom && b.z>bottom)) continue;
    const tx1=dx?(left-a.x)/dx:-Infinity,tx2=dx?(right-a.x)/dx:Infinity;
    const tz1=dz?(top-a.z)/dz:-Infinity,tz2=dz?(bottom-a.z)/dz:Infinity;
    if(Math.max(0,Math.min(tx1,tx2),Math.min(tz1,tz2))<=Math.min(1,Math.max(tx1,tx2),Math.max(tz1,tz2))) return false;
  }
  return true;
}
const makeCorners=()=>obstacles.flatMap(b=>[b.left-.025,b.right+.025].flatMap(x=>
  [b.top-.025,b.bottom+.025].map(z=>({x,z})))).filter(p=>p.x>0&&p.x<12.8&&p.z>0&&p.z<9&&clear(p));

let corners=makeCorners();
export function updateObstacles(shower:boolean){
  obstacles=collisionPlan(shower).map(bounds);
  corners=makeCorners();
}

export function pathTo(from:Point,to:Point):Point[] {
  if(clear(from,to)) return [to];
  if(!clear(to)) return [];
  const nodes=[from,...corners,to];
  const costs=nodes.map(()=>Infinity);
  const previous:number[]=[];
  const visited=new Set<number>();
  costs[0]=0;
  while(visited.size<nodes.length){
    let current=-1,best=Infinity;
    nodes.forEach((node,i)=>{
      const estimate=costs[i]+distance(node,to);
      if(!visited.has(i)&&estimate<best){current=i;best=estimate;}
    });
    if(current<0) break;
    if(current===nodes.length-1){
      const result:Point[]=[];
      for(let i=current;i>0;i=previous[i]) result.unshift(nodes[i]);
      return result;
    }
    visited.add(current);
    nodes.forEach((node,i)=>{
      const cost=costs[current]+distance(nodes[current],node);
      if(!visited.has(i)&&cost<costs[i]&&clear(nodes[current],node)){
        costs[i]=cost;
        previous[i]=current;
      }
    });
  }
  return [];
}
export function nearest(from:Point,time:number) {
  const candidates=stops.slice(1).map((end,i)=>{
    const a=stops[i], dx=end.x-a.x,dz=end.z-a.z;
    const u=clamp(((from.x-a.x)*dx+(from.z-a.z)*dz)/(dx*dx+dz*dz));
    const at=mix(a.time,end.time,u);
    const point=poseAt(at);
    return {at,point,score:distance(point,from)+.004*Math.abs(at-time)};
  }).sort((a,b)=>a.score-b.score);
  let shortest=Infinity;
  let result={time,route:[] as Point[]};
  for(const candidate of candidates){
    if(candidate.score>shortest) break;
    const route=pathTo(from,candidate.point);
    if(!route.length) continue;
    const cost=route.reduce((sum,p,i)=>sum+distance(p,i?route[i-1]:from),0)+.004*Math.abs(candidate.at-time);
    if(cost<shortest){
      shortest=cost;
      result={time:candidate.at,route};
    }
  }
  return result;
}
