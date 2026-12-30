import * as T from "three";
import {ease} from "../../lib/path/route";
import {tileStream} from "./walkTiles";

// Local coordinates are centred on the existing tub. Nothing here owns the camera.
export function shower(){
  const root=new T.Group();
  root.position.set(11.41,0,5.04);
  const stream=tileStream();
  stream.tiles.rotation.x=-Math.PI/2;
  stream.tiles.position.set(0,.012,0);
  root.add(stream.tiles);
  const fittings=new T.MeshStandardMaterial({color:0xdaa15b,metalness:.3,roughness:.26});
  const wood=new T.MeshStandardMaterial({color:0xa15d32});
  const glass=new T.MeshStandardMaterial({color:0xaddde0,transparent:true,opacity:.16,depthWrite:false});
  const fit=new T.Group(),seat=new T.Group();
  root.add(fit,seat);
  function panel(group:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    part.position.set(x,y,z);
    group.add(part);
  }
  panel(fit,glass,1.006,1,-.01,.012,2,.83);
  panel(fit,fittings,1.006,2,-.01,.023,.023,.85);
  for(const z of [-.423,.411]) panel(fit,fittings,1.006,1,z,.023,2,.023);
  for(const x of [-.72,-.13]) panel(fit,fittings,x,.87,-.84,.038,.038,.14);
  panel(fit,fittings,-.426,.87,-.77,.63,.037,.037);
  for(const z of [-.45,.15]) panel(fit,fittings,1.24,.87,z,.16,.038,.038);
  panel(fit,fittings,1.16,.87,-.15,.037,.037,.63);
  seat.position.set(.27,.49,-.866);
  for(let i=0;i<6;i++) panel(seat,wood,0,0,.06+i*.071,.6,.038,.064);
  for(const x of [-.22,.22]) panel(seat,fittings,x,-.045,.21,.026,.05,.4);
  const water=new T.InstancedMesh(new T.CylinderGeometry(.0015,.0024,1,4),
    new T.MeshBasicMaterial({transparent:true,color:0xc7ebff,opacity:.49,depthWrite:false}),160);
  water.frustumCulled=false;
  root.add(water);
  const drop=new T.Object3D();
  function update(p:number,seconds:number,running:boolean){
    root.visible=p>0;
    if(!root.visible) return;
    stream.update(p);
    const rise=ease(.57,.86,p);
    fit.visible=rise>0;
    fit.scale.y=Math.max(.001,rise);
    seat.visible=p>.7;
    seat.rotation.x=-Math.PI*.5*(1-ease(.7,.91,p));
    water.visible=running&&p>.87;
    if(!water.visible) return;
    for(let i=0;i<water.count;i++){
      const fall=(seconds*1.37+i*.71913)%1,a=2.39996*i;
      const r=.137*Math.sqrt((i%37)/37)*(1+fall*.74);
      const x=.78+r*Math.cos(a)-fall*.56,z=-.46+r*Math.sin(a)-fall*.19;
      const y=2.04-1.94*fall;
      drop.position.set(x,y,z);
      drop.scale.y=.075+.11*(i%13)/13;
      if(y<.57&&x<.57&&z<-.42) drop.scale.y=0;
      drop.rotation.set(.098,0,-.28);
      drop.updateMatrix();
      water.setMatrixAt(i,drop.matrix);
    }
    water.instanceMatrix.needsUpdate=true;
  }
  return {root,fittings,update};
}

