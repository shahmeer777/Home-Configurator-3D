import * as T from "three";
import {buildInterior} from "../components/world/interior";
import {poseAt,rooms} from "../lib/path/route";
import {keys,type Item} from "../lib/home/finishes";

const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1280,720);
const camera=new T.PerspectiveCamera();
const scene=new T.Scene();
const interior=buildInterior();
scene.add(interior.home);
const meshes:T.InstancedMesh[]=[];
scene.traverse(m=>{if(m instanceof T.InstancedMesh&&m.userData.parts) meshes.push(m);});
const shader=meshes[0].material as T.ShaderMaterial;
const original=shader.fragmentShader;
const masked=original.replace("gl_FragColor=vec4(color*shade,1.);", "gl_FragColor=vec4(id,0.,0.,1.);return;")
  .replace("varying vec2 letterUv;","varying vec2 letterUv;varying float id;")
  .replace("gl_FragColor=vec4(1.,.94,.84,1.);","gl_FragColor=vec4(0.,0.,0.,1.);");
shader.vertexShader=shader.vertexShader.replace("attribute vec3 props;","attribute vec3 props; attribute float slot; varying float id;")
  .replace("vColor=instanceColor;","id=slot; vColor=instanceColor;");
for(const m of meshes){
  const tags=m.userData.parts.map((p:{item:Item})=>(keys.indexOf(p.item)+1)*10/255);
  m.geometry.setAttribute("slot",new T.InstancedBufferAttribute(new Float32Array(tags),1));
}
// In a mask, look through the glass and tag the shower fittings like the other bath fittings.
const added:{mesh:T.Mesh;material:T.MeshStandardMaterial}[]=[];
scene.traverse(m=>{if(m instanceof T.Mesh&&!(m instanceof T.InstancedMesh)&&m.material instanceof T.MeshStandardMaterial) added.push({mesh:m,material:m.material});});
const tag=new T.MeshBasicMaterial();
tag.color.setRGB((keys.indexOf("fittings")+1)*10/255,0,0,T.SRGBColorSpace);
Object.assign(window,{plate:(index:number,mode:string)=>{
  const time=rooms[index===8?0:index===9?4:index].time;
  interior.update(time,camera,poseAt(time),Number(index>=7),0,false);
  interior.paint(mode==="light"?Object.fromEntries(keys.map(k=>[k,"#ffffff"])):{},10);
  for(const {mesh,material} of added){
    mesh.visible=mode!=="mask"||!material.transparent;
    mesh.material=mode==="mask"&&material.metalness===.3?tag:material;
  }
  shader.fragmentShader=mode==="mask"?masked:original;
  shader.needsUpdate=true;
  renderer.render(scene,camera);
  return mode==="mask"?renderer.domElement.toDataURL():renderer.domElement.toDataURL("image/webp",.92);
}});
