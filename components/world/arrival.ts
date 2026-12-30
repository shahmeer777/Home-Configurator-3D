import * as T from "three";

// Match the Z-up cutaway camera and horizontal sensor used by the Blender bathroom.
export function shot(eye:T.Vector3,focus:T.Vector3,lens:number){
  const camera=new T.PerspectiveCamera(2*Math.atan(10.125/lens)*180/Math.PI,16/9,.003,50);
  camera.up.set(0,0,1);
  camera.position.copy(eye);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  return camera;
}
