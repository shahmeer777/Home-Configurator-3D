import { clear, collisionPlan, updateObstacles, radius, type Point } from "./route";

type Step = (from:Point,delta:Point)=>Point;
let controller:Step|undefined;
let loading:Promise<boolean>|undefined;

let shower=false;
let release:(()=>void)|undefined;
export function changeBathroom(next:boolean){
  if(shower===next) return;
  shower=next;
  updateObstacles(next);
  if(controller){
    release?.();
    controller=undefined;
    loading=undefined;
    void prepareWalking();
  }
}

export function prepareWalking(){
  if(!loading) loading=import("@dimforge/rapier3d-compat").then(async({default:physics})=>{
    await physics.init();
    const world=new physics.World({x:0,y:0,z:0});
    for(const {x,z,width,depth} of collisionPlan(shower)){
      world.createCollider(physics.ColliderDesc.cuboid(width/2,1,depth/2).setTranslation(x,1,z));
    }
    release=()=>world.free();
    const player=world.createCollider(physics.ColliderDesc.cuboid(radius,.74,radius).setTranslation(1.4,1,8.8));
    const walker=world.createCharacterController(.006);
    walker.setSlideEnabled(true);
    world.step();
    controller=(from,delta)=>{
      player.setTranslation({x:from.x,y:1,z:from.z});
      walker.computeColliderMovement(player,{x:delta.x,y:0,z:delta.z});
      const move=walker.computedMovement();
      return {x:from.x+move.x,z:from.z+move.z};
    };
    return true;
  }).catch(()=>{loading=undefined;return false;});
  return loading;
}

// The same clearances apply while the optional physics module is being fetched.
export function walk(from:Point,delta:Point) {
  const next=controller?.(from,delta)??{x:from.x+delta.x,z:from.z+delta.z};
  if(clear(from,next)) return next;
  const alongX={x:next.x,z:from.z};
  const alongZ={x:from.x,z:next.z};
  if(clear(from,alongX)) return alongX;
  if(clear(from,alongZ)) return alongZ;
  return from;
}
