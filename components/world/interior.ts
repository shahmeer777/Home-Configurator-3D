import * as T from "three";
import { shower } from "./bath";
import type { Changes,Item } from "../../lib/home/finishes";
import profile from "../../public/scene/profile.json";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { blocks, palette, parts, type Part } from "../../lib/home/model";
import { bathroom, returnHome, ease, heightAt, mix, type Pose } from "../../lib/path/route";

// One small light map for the whole house. The room shell and furnishings share the same metre grid.
function lightMap(){
  const canvas=document.createElement("canvas");
  canvas.width=1024; canvas.height=640;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#b8a999";
  ctx.fillRect(0,0,1024,640);
  ctx.scale(64,64);
  ctx.translate(1.6,.8);
  function pool(x:number,z:number,w:number,d:number,color:string) {
    ctx.save();
    ctx.translate(x,z);
    ctx.scale(w,d);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color); g.addColorStop(1,"transparent");
    ctx.fillStyle=g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  ctx.fillStyle="#897362"; ctx.fillRect(8,0,4.8,4);
  ctx.fillStyle="#687375"; ctx.fillRect(9.2,4,3.6,3.6);
  for(const p of parts){
    if(p.finish==="window"||p.finish==="sky") pool(p.x,p.z,3.6,3.45,"#fff4d9");
    if(p.finish==="light") pool(p.x,p.z,1.75,1.7,"#ffd6a0bb");
  }
  for(const b of blocks){
    if(b.x===11.41) continue;
    ctx.save();
    ctx.fillStyle="#21171599";
    ctx.shadowColor="#271805";
    ctx.shadowBlur=17;
    ctx.shadowOffsetX=4;
    ctx.shadowOffsetY=5;
    ctx.fillRect(b.x-b.width/2,b.z-b.depth/2,b.width,b.depth);
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;
  return map;
}

// Mip levels of an occupancy grid approximate nearby occlusion at several distances.
// Generated in memory from the floor plan, with no downloaded lighting textures.
function occupancy(){
  const nx=256, ny=64, nz=160;
  const data=new Uint8Array(nx*ny*nz);
  for(const p of parts){
    if(p.shape==="tub"||p.height<.035||p.finish==="light"||p.shape==="oval"||p.shape==="lettering") continue;
    const left=Math.max(0,Math.floor((p.x-p.width/2)*20));
    const right=Math.min(nx,Math.ceil((p.x+p.width/2)*20));
    const bottom=Math.max(0,Math.floor(p.base*20));
    const top=Math.min(ny,Math.ceil((p.base+p.height)*20));
    for(let z=Math.max(0,Math.floor((p.z-p.depth/2)*20));z<Math.min(nz,(p.z+p.depth/2)*20);z++){
      for(let y=bottom;y<top;y++){
        const row=nx*(y+ny*z);
        data.fill(255,row+left,row+right);
      }
    }
  }
  const tex=new T.Data3DTexture(data,nx,ny,nz);
  tex.format=T.RedFormat;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

function lettering(){
  const canvas=document.createElement("canvas");
  canvas.width=768;
  canvas.height=400;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#fff3e0";
  ctx.font="154px Fraunces, Georgia, serif";
  return new T.CanvasTexture(canvas);
}

const vertex=`
attribute vec3 props;
varying vec3 vColor;
varying vec3 vPosition;
varying vec3 vNormal;
varying float finish;
varying vec2 letterUv;
uniform float assembly;
uniform float cut;
uniform float seconds;
void main(){
  vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
  float settle=smoothstep(0.,.68,assembly-.31*props.z);
  if(props.y==1.) world.y*=mix(.035,1.,settle)*cut;
  if(props.y==2.) world.y+=1.1*(1.-settle);
  letterUv=uv;
  vColor=instanceColor;
  vPosition=world.xyz;
  vNormal=normalize(mat3(instanceMatrix)*(normal/vec3(
    dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
    dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),
    dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
  finish=props.x;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragment=`
uniform float change;
uniform sampler2D illumination;
uniform highp sampler3D space;
uniform float seconds;
uniform sampler2D letters;
varying vec2 letterUv;
varying vec3 vColor;
varying vec3 vPosition;
varying vec3 vNormal;
varying float finish;
float grain(vec2 v){
  vec3 q=fract(v.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec3 p=vPosition;
  vec3 n=normalize(vNormal);
  vec3 light=texture2D(illumination,(p.xz+vec2(1.6,.8))/vec2(16.,10.)).rgb;
  vec3 color=vColor;
  if(finish==8.){
    if(texture2D(letters,letterUv).a<.5) discard;
    gl_FragColor=vec4(1.,.94,.84,1.);
    return;
  }
  vec3 scale=vec3(12.8,3.2,8.);
  float nearAo=textureLod(space,(p+n*.089)/scale,1.6).r;
  float midAo=textureLod(space,(p+n*.16)/scale,2.7).r;
  float farAo=textureLod(space,(p+n*.36)/scale,3.95).r;
  float ao=exp(-1.55*nearAo-1.25*midAo-.94*farAo);
  float sun=max(0.,dot(n,normalize(vec3(-.62,.81,.5))));
  float side=.47+.17*n.y+.61*sun+.12*n.z;
  float edge=smoothstep(0.,.54,p.y);
  vec3 shade=mix(light*1.42,vec3(1.16,1.09,.99),edge*.73);
  shade*=side*(.83+.17*smoothstep(0.,.2,p.y));
  if(finish==1.){
    vec2 board=vec2(p.x+p.z*.012,p.z);
    float row=floor(board.y*6.);
    float joint=fract(board.x*.52+row*.37);
    float lines=smoothstep(.0,.019,fract(board.y*6.))*smoothstep(.0,.002,joint);
    color*=.82+.19*grain(vec2(row,floor(board.x*.52+row*.37)))+.044*sin(board.y*519.+sin(board.x*5.)*1.9);
    color*=.7+.3*lines;
    float stripe=smoothstep(.12,.14,fract(p.z*.78-p.x*.42));
    shade+=vec3(.53,.4,.18)*stripe*(1.-smoothstep(.2,3.7,p.x))*smoothstep(.5,1.1,p.z);
  }
  if(finish==2.){
    vec2 tile=p.xz*5.;
    float dist=length((p.xz-vec2(11.41,5.04))/vec2(1.,.67));
    shade+=vec3(2.4,1.,.3)*exp(-10.*abs(dist-.83))*smoothstep(0.,.14,change)*(1.-smoothstep(.36,.72,change));
    shade*=1.-.67*(1.-smoothstep(.28,.91,dist))*(1.-smoothstep(.24,.62,change));
    shade+=vec3(.18,.16,.13)*(1.-smoothstep(.65,1.05,dist))*smoothstep(.43,.8,change);
    color*=.92+.095*grain(floor(tile));
    vec2 edgeDist=.5-abs(fract(tile)-.5);
    vec2 gradient=max(fwidth(tile),vec2(.001));
    vec2 line=1.-smoothstep(vec2(.005)-.5*gradient,vec2(.005)+.5*gradient,edgeDist);
    color*=1.-.23*max(line.x,line.y);
  }
  if(finish==3.){
    float y=p.y/2.6;
    color*=mix(vec3(1.,.8,.61),vec3(1.1,1.25,1.43),y);
    shade=vec3(1.55);
  }
  if(finish==4.) {
    float wake=smoothstep(21.15,21.81,seconds-(p.x-3.)*.24);
    shade=vec3(1.55,1.22,.91);
    if(p.z>4.&&p.z<5.58&&p.x>2.88&&p.x<9.17) shade*=.45+.55*wake;
  }
  if(finish==5.) shade*=.95+.047*sin((p.y+p.z*.02)*118.+sin(p.x*11.));
  if(finish==6.) shade+=vec3(.31,.24,.12)*pow(max(0.,dot(reflect(normalize(p-cameraPosition),n),normalize(vec3(.4,.6,.1)))),7.);
  if(finish==7.) shade*=.94+.12*grain(floor((p.xz+vec2(p.y))*600.));
  if(finish!=3. && finish!=4.){
    shade+=vec3(.54,.31,.11)*max(0.,1.-length(vec2(mod(p.x+.14,1.02)-.51,p.y-2.02)))*float(p.z>5.38&&p.z<5.65);
    shade+=vec3(.52,.33,.16)*max(0.,1.-length(vec2(p.x-7.5,p.y-1.43)))*float(p.z<3.);
    shade+=vec3(.54,.31,.12)*max(0.,1.-length(vec2(p.x-9.57,p.y-.93)))*float(p.z<1.8);
  }
  if(finish!=3. && finish!=4.) {
    shade*=.26+.81*ao;
    if(p.z>4.&&p.z<5.58&&p.x>2.88&&p.x<9.17){
      float wake=smoothstep(21.15,21.81,seconds-(p.x-3.)*.24);
      shade*=mix(vec3(.59,.55,.5),vec3(1.17,1.05,.90),wake);
    }
    float daylight=1.-smoothstep(0.,4.6,p.x);
    shade+=vec3(.49,.32,.15)*max(0.,1.-length(p-vec3(4.35,1.55,.66))*.76);
    shade+=vec3(.5,.42,.28)*max(0.,1.-length(p-vec3(6.4,1.59,.18))*.6);
    float band=fract((p.z-.47*p.x+.27*p.y)*1.55);
    float sunbeam=smoothstep(.06,.13,band)*(1.-smoothstep(.92,.99,band));
    shade+=vec3(.44,.32,.17)*sunbeam*daylight*ao*max(0.,dot(n,vec3(-.84,.65,.2)));
    shade*=mix(vec3(1.),vec3(.65,.53,.51),smoothstep(8.,9.3,p.x));
    if(p.x>8. && p.z<4.){
      float lamp=min(length(p-vec3(9.57,.97,.74)),length(p-vec3(12.37,.97,.74)));
      shade+=vec3(1.6,.86,.26)*exp(-lamp*1.78);
    }
    if(p.x>9.2 && p.z>4.){
      shade+=vec3(.41,.51,.66)*(1.-smoothstep(9.3,12.,p.x));
      float cove=length(vec2(p.y-2.51,p.z-4.09));
      shade+=vec3(3.5,2.1,.81)*exp(-3.8*cove);
    }
  }
  if(finish==9.){
    vec2 tiles=vec2((abs(n.z)>.5?p.x:p.z)/.078,p.y/.29);
    vec2 grout=abs(fract(tiles)-.5);
    color*=.72+grain(floor(tiles))*.47;
    // Filter joints across a screen pixel to prevent dotted edges while walking.
    vec2 footprint=max(fwidth(tiles),vec2(.001));
    vec2 joints=1.-smoothstep(vec2(.017)-.5*footprint,vec2(.017)+.5*footprint,.5-grout);
    color*=1.-.42*max(joints.x,joints.y);
    vec3 reflected=reflect(normalize(p-cameraPosition),normalize(n+vec3(.034*sin(tiles.x*6.28),.019*sin(tiles.y*6.28),.024*cos(tiles.x*6.28))));
    float shine=pow(max(0.,dot(reflected,normalize(vec3(-.65,.26,.72)))),38.);
    color+=vec3(.073,.11,.16)*shine;
    color+=vec3(.19,.13,.067)*smoothstep(.41,.48,grout.x)*pow(max(0.,reflected.y+.13),3.);
    shade+=vec3(.21,.31,.37)*max(0.,reflected.y+.13);
    color+=vec3(.065,.046,.03)*pow(max(0.,reflected.y+.25),5.);
  }
  gl_FragColor=vec4(color*shade,1.);
  #include <colorspace_fragment>
}`;

function finishId(p:Part){
  if(p.shape==="lettering") return 8;
  if(p.group==="Walls"&&p.finish==="pine"&&p.x>9.2) return 9;
  if(p.group==="Foundation" && p.finish==="oak") return 1;
  if(p.group==="Foundation" && p.finish==="stone") return 2;
  if(p.finish==="window" || p.finish==="sky" || p.finish==="night") return 3;
  if(p.finish==="light") return 4;
  if(["teak","walnut","oak"].includes(p.finish)) return 5;
  if(p.finish==="brass"||p.finish==="porcelain") return 6;
  if(p.shape==="soft"||p.finish==="linen") return 7;
  return 0;
}

export function buildInterior(){
  const home=new T.Group(), ceilings=new T.Group();
  const replacement=shower();
  const sun=new T.DirectionalLight(0xffd5a1,2.2);
  sun.position.set(5,7,4);
  home.add(ceilings,replacement.root,sun,new T.HemisphereLight(0xffebce,0x91755d,1.9));
  const map=lightMap(),space=occupancy(),letters=lettering();
  const material=new T.ShaderMaterial({uniforms:{
    seconds:{value:0},change:{value:0},illumination:{value:map},space:{value:space},letters:{value:letters},cut:{value:1},assembly:{value:1},
  },vertexShader:vertex,fragmentShader:fragment});
  const shapes={
    box:()=>new T.BoxGeometry(),
    round:()=>new T.CylinderGeometry(.5,.5,1,16),
    soft:()=>new RoundedBoxGeometry(1,1,1,1,.105),
    oval:()=>new T.SphereGeometry(.5,20,12),
    lettering:()=>new T.PlaneGeometry(),
    tub:()=>new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(.5*r,h/.622-.5)),72),
  };
  // Batch by shape and zone to cull distant furniture without one draw call per object.
  const movable=(p:Part)=>p.shape==="tub"||(p.group==="Bathroom"&&p.finish==="sky");
  const batches=Map.groupBy(parts,p=>p.group+"/"+p.shape+(movable(p)?"/tub":""));
  const bathtub=new T.Group();
  home.add(bathtub);
  const customizable:{mesh:T.InstancedMesh;i:number;item:Item;original:T.Color;target:T.Color;current:T.Color}[]=[];
  const pickable:T.InstancedMesh[]=[];
  const pose=new T.Object3D();
  for(const batch of batches.values()){
    const geometry=shapes[batch[0].shape]();
    const mesh=new T.InstancedMesh(geometry,material,batch.length);
    mesh.userData.parts=batch;
    pickable.push(mesh);
    const props:number[]=[];
    batch.forEach((p,i)=>{
      pose.position.set(p.x,p.base+p.height/2,p.z);
      pose.rotation.set(p.tilt,p.angle,0,"YXZ");
      pose.scale.set(p.width,p.height,p.depth);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      const original=new T.Color(palette[p.finish]);
      mesh.setColorAt(i,original);
      if(p.item) customizable.push({mesh,i,item:p.item,original,target:original.clone(),current:original.clone()});
      const mounted=p.group==="Walls"||p.height>=1.4||
        (p.group!=="Foundation"&&p.base>.96&&p.shape!=="oval")||
        p.shape==="lettering"||p.base>1.05;
      const layer=mounted?1:p.group==="Foundation"?0:2;
      props.push(finishId(p),layer,p.x/13);
    });
    geometry.setAttribute("props",new T.InstancedBufferAttribute(new Float32Array(props),3));
    mesh.computeBoundingSphere();
    if(mesh.boundingSphere) mesh.boundingSphere.radius+=1.2;
    (movable(batch[0])?bathtub:batch[0].group==="Ceilings"?ceilings:home).add(mesh);
  }

  let currentColors:Changes|undefined;
  let blending=false;
  function paint(colors:Changes,delta:number){
    if(colors!==currentColors){
      currentColors=colors;
      blending=true;
      for(const part of customizable){
        const hex=colors[part.item];
        if(hex) part.target.set(hex);
        else part.target.copy(part.original);
      }
      replacement.fittings.color.set(colors.fittings??palette.brass);
    }
    if(!blending) return false;
    blending=false;
    const amount=1-Math.exp(-18*delta);
    for(const {mesh,i,target,current} of customizable){
      if(current.equals(target)) continue;
      current.lerp(target,amount);
      if(Math.abs(current.r-target.r)+Math.abs(current.g-target.g)+Math.abs(current.b-target.b)<.001) current.copy(target);
      else blending=true;
      mesh.setColorAt(i,current);
      mesh.instanceColor!.needsUpdate=true;
    }
    return blending;
  }
  function update(t:number,camera:T.PerspectiveCamera,view:Pose,p:number,seconds:number,running:boolean,aspect=16/9){
    bathtub.visible=p<.62;
    bathtub.position.y=-.65*ease(.24,.62,p);
    replacement.update(p,seconds,running);
    material.uniforms.change.value=p;
    const lift=ease(bathroom,returnHome,t);
    ceilings.visible=t>7.65&&t<=bathroom;
    material.uniforms.seconds.value=t>bathroom?mix(t,20,ease(39,returnHome,t)):t;
    material.uniforms.assembly.value=ease(.06,1.3,t);
    material.uniforms.cut.value=1-.42*(1-ease(4.65,7.4,t)+ease(38,40.8,t));
    camera.up.set(0,1,0);
    camera.near=.035;
    camera.far=65;
    // Fit the house in portrait, leaving the title above it and room controls below.
    const compact=1-ease(1.08,1.42,aspect);
    const offset=1-ease(4,5.95,t)+lift;
    const widthFactor=mix(16/9,1.21,compact);
    const homeFov=2*Math.atan(Math.tan(35*Math.PI/360)*Math.max(1,widthFactor/aspect))*180/Math.PI;
    const roomFov=67+10*ease(35,37,t)+17*(1-ease(.46,1.48,aspect));
    camera.fov=mix(mix(homeFov,roomFov,ease(4,7.8,t)),homeFov,lift);
    camera.setViewOffset(aspect,1,-.115*aspect*offset*(1-compact),(-.045*compact+.037*ease(1.85,2.1,aspect))*offset,aspect,1);
    if(t>bathroom){
      const x=mix(13.9,1.4,ease(1.9,6.85,4));
      const slide=ease(37.62,returnHome,t);
      camera.position.set(mix(view.x,x,slide),mix(1.6,18.48,lift),mix(view.z,17.4,slide));
      const look=ease(37,40.75,t);
      camera.lookAt(mix(view.x+2.6*Math.sin(view.yaw),6.4,look),
        mix(1.6+2.6*Math.tan(view.pitch),.35,look),mix(view.z-2.6*Math.cos(view.yaw),3.8,look));
    } else if(t<8){
      const dive=ease(4.15,8,t);
      const turn=ease(1.9,6.85,t);
      camera.position.set(mix(13.9,1.4,turn),mix(18.48,1.15,dive),mix(17.4,8.8,dive));
      camera.lookAt(mix(6.4,1.4,dive),mix(.35,.95,dive),mix(3.8,7.66,dive));
    } else {
      camera.position.set(view.x,heightAt(view.z),view.z);
      camera.rotation.set(view.pitch,-view.yaw,0,"YXZ");
    }
  }
  const ray=new T.Raycaster();
  function pick(camera:T.Camera,x:number,y:number){
    ray.setFromCamera(new T.Vector2(x,y),camera);
    const hit=ray.intersectObjects(pickable.filter(m=>m.parent?.visible&&m.parent!==ceilings),false)[0];
    if(!hit) return;
    const part:Part=hit.object.userData.parts[hit.instanceId!];
    const item=part.item??(movable(part)?"tub":undefined);
    return {item,point:hit.point,floor:hit.face?.normal.y===1&&hit.point.y<.05};
  }
  return {home,update,paint,pick,dispose:()=>{map.dispose();space.dispose();letters.dispose();}};
}
