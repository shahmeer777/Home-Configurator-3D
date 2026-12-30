import * as T from "three";
import profile from "../../public/scene/profile.json";
import { ease } from "../../lib/timeline";
const uvFunction=`
  vec2 sphereUV(vec3 ray){
    vec3 r=normalize(ray);
    return vec2(.5+atan(r.x,r.y)/6.2831853,.5+asin(clamp(r.z,-1.,1.))/3.14159265);
  }`;
import { tileStream } from "./tiles";

function basin() {
  const geometry = new T.BufferGeometry();
  const vertices: number[] = [];
  const indices: number[] = [];
  const round = (v: number) => Math.sign(v) * Math.pow(Math.abs(v),2/2.25);
  for (const [row,[radius,z]] of profile.entries()) {
    for (let i=0; i<128; i++) {
      const a = i*Math.PI/64;
      vertices.push(round(Math.cos(a))*radius*.84, round(Math.sin(a))*radius*.42, z);
      if (row === 0) continue;
      const k = row*128+i;
      const next = row*128+(i+1)%128;
      indices.push(k-128,next-128,k,k,next-128,next);
    }
  }
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  return geometry;
}

export function bathScene(empty: T.Texture, before: T.Texture, after: T.Texture) {
  const room = new T.Group();
  const camera=new T.PerspectiveCamera(65,16/9,.02,60);
  camera.position.set(-.38,-1.19,1.6);
  camera.up.set(0,0,1);
  const uniforms = {
    empty: {value: empty}, before: {value: before}, after: {value: after},
     seconds: {value: 0}, glow: {value: 0},
  };
  const plate = new T.Mesh(new T.SphereGeometry(22,64,32),new T.ShaderMaterial({
    uniforms, side:T.BackSide, depthWrite:false, depthTest:false,
    vertexShader: `
      varying vec3 ray;
      void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      uniform sampler2D empty, before, after;
      uniform float seconds;
      varying vec3 ray;
      ${uvFunction}
      void main(){
        vec2 point=sphereUV(ray);
        // Avoid a high mip level from the longitude discontinuity behind the camera.
        vec3 base=textureLod(empty,point,0.).rgb;
        vec3 original=textureLod(before,point,0.).rgb;
        vec3 done=textureLod(after,point,0.).rgb;
        float t=seconds;
        // Preserve the baked contact shadow until the joints open.
        float dissolve=smoothstep(.28,1.25,t);
        vec3 color=mix(original,base,dissolve);
        float show=smoothstep(3.84,4.23,t);
        if(point.y<.415) show=smoothstep(3.14,3.72,t);
        if(point.y>.415&&point.y<.48){
          float front=abs(point.x-.516);
          float side=abs(point.x-.627);
          float reach=smoothstep(3.46,3.95,t);
          show=max(show,1.-smoothstep(.024*reach,.024*reach+.003,min(front,side)))*smoothstep(3.45,3.6,t);
        }
        if(point.x>.566&&point.x<.611&&point.y>.371&&point.y<.41){
          float u=smoothstep(3.72,4.34,t);
          float v=.405+(point.y-.405)/max(.02,sin(u*1.57));
          if(v>.371){done=texture2D(after,vec2(point.x,v)).rgb;show=smoothstep(3.72,3.83,t);}
          else show=0.;
        }
        gl_FragColor=vec4(mix(color,done,show),1.);
        #include <colorspace_fragment>
      }`,
  }));
  plate.position.copy(camera.position);
  plate.frustumCulled=false;
  plate.renderOrder=-10;
  room.add(plate);

  const enamel = new T.ShaderMaterial({
    uniforms, side:T.DoubleSide,
    vertexShader: `

      varying vec3 world;
      varying vec3 local;
      void main() {
        local=position;

        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform sampler2D before;
      uniform float glow, seconds;
      ${uvFunction}
      varying vec3 local,world;
      void main(){
        if(world.z<-.005) discard;
        vec2 uv=sphereUV(local+vec3(.4,.8,0.)-cameraPosition);
        float wave=sin(length(local.xy*vec2(1.,1.65))*52.-seconds*17.);
        float inside=1.-smoothstep(.405,.43,local.z);
        float ripple=inside*wave*smoothstep(0.,.22,seconds);
        vec3 paint=texture2D(before,uv+vec2(0.,ripple*.002)).rgb;
        paint+=glow*vec3(1.4,.54,.16)*exp(-max(world.z,0.)*6.)*(1.-inside*.85);
        paint+=ripple*.009;
        gl_FragColor=vec4(paint,1.);
        #include <colorspace_fragment>
      }`,
  });
  const tub = new T.Mesh(basin(),enamel);
  const water = new T.Mesh(new T.CircleGeometry(1,96),enamel);
  water.geometry.scale(.73,.364,1);
  water.geometry.translate(0,0,.402);
  tub.add(water);
  room.add(tub);

  const floor = new T.Mesh(new T.PlaneGeometry(2.8,1.8),new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      varying vec2 xy;
      void main(){ xy=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
      varying vec2 xy;
      uniform float glow, seconds;
      void main(){
        float radius=length(xy/vec2(1.06,.67));
        float edge=1.-smoothstep(.85,1.43,radius);
        vec2 grid=abs(fract(xy/.2)-.5);
        float joint=smoothstep(.475,.495,max(grid.x,grid.y));
        float rim=exp(-16.*abs(radius-.75));
        float lift=smoothstep(.4,1.05,seconds);
        vec3 light=vec3(.018,.009,.005)+vec3(1.,.29,.076)*(rim*lift*2.2+joint*(1.-lift)*2.);
        gl_FragColor=vec4(light,glow*edge*max(lift,joint));
        #include <colorspace_fragment>
      }`,
  }));
  floor.position.set(.4,.8,-.001);
  room.add(floor);
  const stream = tileStream();
  const bounce = new T.PointLight(0xffa35c,0,2);
  bounce.position.set(.4,.8,.13);
  const key = new T.DirectionalLight(0xffeddb,2.15);
  key.position.set(-2,-3,4);
  room.add(stream.tiles,key,bounce,new T.HemisphereLight(0xd7e2ff,0x885436,1.84));

  const glass = new T.Group();
  const surface = new T.Mesh(new T.PlaneGeometry(1.29,2.1),new T.ShaderMaterial({
    transparent:true, side:T.DoubleSide, depthWrite:false,
    vertexShader:`
      varying vec2 point;
      void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 point;
      void main(){
        float sheen=smoothstep(.56,.59,point.x+point.y*.36) - smoothstep(.59,.86,point.x+point.y*.36);
        float edge=smoothstep(.97,1.,point.x);
        gl_FragColor=vec4(.52,.77,.78,.055+sheen*.11+edge*.28);
      }`,
  }));
  surface.rotation.set(Math.PI/2,0,Math.PI/2,"ZXY");
  surface.position.set(0,.645,1.05);
  glass.add(surface);
  const brass = new T.MeshStandardMaterial({ color:0xd4bb8d,metalness:.54,roughness:.23 });
  for (const [y,z,d,h] of [[0,1.05,.016,2.1],[.645,2.1,1.31,.016],[1.286,1.05,.014,2.1]]) {
    const edge = new T.Mesh(new T.BoxGeometry(.017,d,h),brass);
    edge.position.set(0,y,z);
    glass.add(edge);
  }
  room.add(glass);
  const spray = new T.InstancedMesh(new T.CylinderGeometry(.00165,.0025,1,4),new T.MeshBasicMaterial({
    transparent:true, opacity:.45, color:0xfff1da, depthWrite:false,
  }),240);
  spray.frustumCulled=false;
  const drop = new T.Object3D();
  drop.rotation.x=Math.PI/2;
  room.add(spray);

  function update(p:number,water:boolean,clock:number) {
    const t = p*5;
    const glow = ease(0,.67,t)*(1-ease(2.45,3.67,t));
    uniforms.seconds.value=t;
    uniforms.glow.value=glow;
    bounce.intensity=glow*2.6;
    floor.visible=glow>0;
    const sink=ease(1.05,2.93,t)**7.5;
    tub.visible=t<2.93 && sink<.942;
    tub.rotation.y=-.108*Math.sin(sink*Math.PI);
    tub.position.set(.4,.8,-sink*.77);
    stream.update(p);
    const slide=ease(3.4,4.16,t);
    glass.visible=slide>0;
    glass.position.set(.43,1.783-1.29*slide,0);
    glass.scale.y=Math.max(.001,slide);
    spray.visible=water&&t>4.4;
    if (spray.visible) {
      for (let i=0;i<spray.count;i++) {
        const angle=i*2.39996;
        const fall=(clock*1.79+i*.41913)%1;
        const radius=.127*Math.sqrt((i%37)/37)*(1+fall*.22);
        const length=.066+.178*(i%11)/11;
        drop.position.set(1.2+radius*Math.cos(angle)+fall*.084,1.51+radius*Math.sin(angle)+fall*.058,2.148-(1.64-length)*fall-length/2);
        drop.scale.y=fall<(t-4.4)*2.1?length:0;
        drop.updateMatrix();
        spray.setMatrixAt(i,drop.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
  }
  return { room,camera,update,show(visible: boolean) { room.visible=visible; } };
}
