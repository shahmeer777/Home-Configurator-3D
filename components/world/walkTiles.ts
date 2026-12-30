import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, ease } from "../../lib/timeline";


const stones = Array.from({length: 14 * 9}, (_, index) => {
  const x = (index % 14 - 6.5) * .2;
  const y = (Math.floor(index / 14) - 4.5) * .2;
  const radius = Math.hypot(x / 1.06, y / .67);
  return { x, y, radius, angle: Math.atan2(y, x) };
}).filter(tile => tile.radius < 1.45).sort((a,b) => a.angle - b.angle);
const count = stones.filter(tile => tile.radius < 1).length;

// Each tile has one launch time. Re-evaluate the pose from progress for exact reverse playback.
export function tileStream() {
  const geometry = new RoundedBoxGeometry(.196,.196,.019,1,.0028);
  const stone = new T.MeshStandardMaterial({ roughness: .48, transparent: true });
  const tiles = new T.InstancedMesh(geometry, stone, stones.length);
  tiles.position.set(.4,.8,0);
  tiles.frustumCulled = false;
  const pose = new T.Object3D();
  const tint = new T.Color();
  const plan = stones.map(({x,y,radius,angle},i) => {
    const variation = .92 + .075 * Math.sin(i*31.3);
    tiles.setColorAt(i,tint.setRGB(.66,.54,.433).multiplyScalar(variation));
    return {x,y,angle,weight:clamp((1.45-radius)/.49), fly:radius < 1};
  });
  const update = (p: number) => {
    const time = p * 5;
    stone.opacity = ease(.32,.65,time)*(1-ease(3.51,3.76,time));
    tiles.visible = stone.opacity > 0;
    if (!tiles.visible) return;
    let order = 0;
    plan.forEach(({x,y,angle,weight,fly},i) => {
      const delay = (1-weight)*.32;
      const tilt = ease(.4+delay,1.12+delay,time) * (1-ease(2.95,3.63,time)) * weight;
      let height = .16*tilt;
      const rotation = .82*tilt;
      pose.position.set(x,y,0);
      pose.rotation.set(Math.sin(angle)*rotation,-Math.cos(angle)*rotation,0);
      pose.scale.setScalar(1);
      if (fly) {
        const rank = order++/(count-1);
        const travel = time + .64*ease(2.5,3.65,time);
        const u = clamp((travel - 1 - 1.36*rank)/1.84);
        const path = clamp((u-.06)/.84);
        const turn = -2.54 + path*8.35;
        const sweep = ease(0,.18,u) * (1-ease(.76,1,u));
        const r = 1.03 + .13*Math.sin(path*6) - .25*ease(.4,.72,path);
        const offset = .47*ease(.37,.67,path);
        const size = 1 - .38*sweep*ease(.08,.8,path);
        pose.position.x += (offset+r*Math.cos(turn)-x)*sweep;
        pose.position.y += (.73*r*Math.sin(turn)-y)*sweep;
        height += (2.15*Math.pow(path,1.05)+.15)*sweep;
        height += .016*Math.sin(Math.PI*clamp((u-.941)/.059));
        pose.rotation.x += (.45 + path*5.34 + .105*Math.sin(i*13.79))*sweep;
        pose.rotation.y += .49*Math.sin(path*9)*sweep;
        pose.rotation.z = (turn+.1*Math.sin(i*8.37))*sweep;
        pose.scale.set(size,size,1);
        height *= 1-ease(.94,1,u);
      }
      pose.position.z = height - .009;
      pose.updateMatrix();
      tiles.setMatrixAt(i,pose.matrix);
    });
    tiles.instanceMatrix.needsUpdate = true;
  };
  return {tiles,update};
}
