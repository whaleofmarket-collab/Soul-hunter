import {court} from './court.mjs';
import {surfaces} from './surfaces.mjs';
import {courtModels} from './keeper.mjs';
import {wolves} from './wolf.mjs';
import {landscape} from './landscape.mjs';
import {graphics} from './quality.mjs';
import {armor} from './plate.mjs';
import {membranes} from './wings.mjs';
import {atmosphere} from './atmosphere.mjs';
import {geometry} from './geometry.mjs';
import {camera} from './world.mjs';
import {renderer} from './render.mjs';

const packages=[
  ['babylonjs','babylon.js','mdnVsGJ6suVHrFvTeLjfryAQIDQon85SwJnFnIYop1mb0jmeURr46W+fUfFtBg41'],
  ['babylonjs-loaders','babylonjs.loaders.min.js','T0KuV2cX8nv2YnKrw4/KLkCeZs1b02dqxpGdF5TbjfonFGbNFnZvPdYdp/cI4MTV']
];
function script(src,hash){
  return new Promise((ok,fail)=>{
    const tag=document.createElement('script');
    const timer=setTimeout(()=>{tag.remove();fail(Error('Timeout loading '+src));},10000);
    tag.src=src;tag.integrity='sha384-'+hash;tag.crossOrigin='anonymous';
    tag.onload=()=>{clearTimeout(timer);ok();};
    tag.onerror=()=>{clearTimeout(timer);fail(Error('Unavailable '+src));};
    document.head.append(tag);
  });
}
async function library([name,file,hash]){
  try{await script('node_modules/'+name+'/'+file,hash);}
  catch{await script('https://cdn.jsdelivr.net/npm/'+name+'@9.40.0/'+file,hash);}
}

// Fixed topology for tapered rig segments. Only the moving batch streams each frame.
function batch(B,scene,name,capacity){
  const mesh=new B.Mesh(name,scene),n=10,stride=2*n;
  const pos=new Float32Array(capacity*stride*3),normal=new Float32Array(pos.length);
  const colors=new Float32Array(capacity*stride*4),indices=[];
  const circle=Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)]);
  for(let i=0;i<capacity;i++)for(let j=0;j<n;j++){
    const a=i*stride+j,b=i*stride+(j+1)%n;
    indices.push(a,b,a+n,b,b+n,a+n);
    if(j>0&&j<n-1)indices.push(i*stride,b,a,i*stride+n,a+n,b+n);
  }
  mesh.setVerticesData('position',pos,true);mesh.setVerticesData('normal',normal,true);
  mesh.setVerticesData('color',colors,true);mesh.setIndices(indices);
  mesh.alwaysSelectAsActiveMesh=true;
  const mat=new B.StandardMaterial(name,scene);
  mat.backFaceCulling=false;mat.specularColor=new B.Color3(.16,.18,.2);
  mesh.material=mat;
  let previous=0;
  return (data,start,end)=>{
    const count=end-start;
    if(count>capacity)throw Error('Geometry capacity exceeded');
    if(count<previous)pos.fill(0,count*stride*3,previous*stride*3);
    previous=count;
    for(let i=0;i<count;i++){
      const k=(i+start)*12;
      let x=data[k+4]-data[k],y=data[k+5]-data[k+1],z=data[k+6]-data[k+2];
      const len=Math.hypot(x,y,z)||1;
      x/=len;y/=len;z/=len;
      const h=Math.hypot(x,z);
      const ux=h?z/h:1,uz=h?-x/h:0;
      const vx=y*uz,vy=z*ux-x*uz,vz=-y*ux;
      for(let j=0;j<stride;j++){
        const [c,s]=circle[j%n],q=i*stride+j,t=k+(j<n?0:4);
        const dx=c*ux+s*vx,dy=s*vy,dz=c*uz+s*vz;
        const r=data[t+3];
        pos[q*3]=data[t]+r*dx;pos[q*3+1]=data[t+1]+r*dy;pos[q*3+2]=data[t+2]+r*dz;
        normal[q*3]=dx;normal[q*3+1]=dy;normal[q*3+2]=dz;
        colors[q*4]=data[k+8];colors[q*4+1]=data[k+9];colors[q*4+2]=data[k+10];colors[q*4+3]=1;
      }
    }
    mesh.updateVerticesData('position',pos);mesh.updateVerticesData('normal',normal);
    mesh.updateVerticesData('color',colors);
    mesh.subMeshes[0].indexCount=count*(n*6+(n-2)*6);
  };
}

async function makeScene(B,engine,canvas,initial){
  const scene=new B.Scene(engine);
  scene.useRightHandedSystem=true;
  const cam=new B.FreeCamera('Shoulder',B.Vector3.Zero(),scene);
  cam.minZ=.08;cam.maxZ=180;cam.fov=2*Math.atan(.59);
  scene.activeCamera=cam;
  scene.fogMode=B.Scene.FOGMODE_EXP2;
  const ambient=new B.HemisphericLight('Sky',new B.Vector3(0,1,0),scene);
  ambient.intensity=.69;
  ambient.groundColor=new B.Color3(.35,.38,.43);
  const sun=new B.DirectionalLight('Moon',new B.Vector3(.5,-.85,.35),scene);
  sun.intensity=2.1;
  const light=new B.PointLight('Lantern',new B.Vector3(0,2,0),scene);
  light.diffuse=new B.Color3(.45,.94,1);light.intensity=5;light.range=6;
  const ground=B.MeshBuilder.CreateGround('Floor',{width:96,height:96,subdivisions:80,updatable:true},scene);
  const floors=['mountain_rock','ember_loam','plains_ground'].map((file,i)=>{
    const mat=new B.PBRMaterial(file,scene);
    mat.metallic=[.18,0,.32][i];mat.roughness=[.55,.93,.29][i];
    const tex=new B.Texture('assets/textures/'+file+'.jpg',scene);
    tex.uScale=tex.vScale=i?32:19;
    tex.wrapU=tex.wrapV=B.Texture.MIRROR_ADDRESSMODE;
    mat.albedoTexture=tex;
    mat.albedoColor=i===2?new B.Color3(.26,.65,.92):i?new B.Color3(.72,.54,.42):new B.Color3(.29,.44,.55);
    return mat;
  });
  const terrain=landscape(B,scene,ground,floors);
  const moon=B.MeshBuilder.CreateSphere('Moon',{diameter:7},scene);
  moon.position.set(-19,15,-52);
  const glow=new B.StandardMaterial('Pearl',scene);
  glow.disableLighting=true;glow.emissiveColor=new B.Color3(1,.9,.68);glow.fogEnabled=false;
  moon.material=glow;
  function halo(name,color){
    const ring=B.MeshBuilder.CreateTorus(name,{diameter:2,thickness:.035,tessellation:80},scene);
    const mat=new B.StandardMaterial(name,scene);
    mat.emissiveColor=color;mat.disableLighting=true;ring.material=mat;
    return ring;
  }
  const boundary=halo('Court',new B.Color3(.23,.79,.78));
  boundary.scaling.set(12,1,12);boundary.position.y=.045;
  const pulse=halo('Danger',new B.Color3(1,.08,.01));
  const fuse=halo('Impact',new B.Color3(1,.36,.04));
  const seals=[0,1,2].map(()=>halo('Seal',new B.Color3(1,.65,.16)));
  const shadows=Array.from({length:4},()=>{
    const disc=B.MeshBuilder.CreateDisc('Contact',{radius:.52},scene);
    disc.rotation.x=Math.PI/2;
    const mat=new B.StandardMaterial('Shade',scene);
    mat.disableLighting=true;mat.backFaceCulling=false;mat.alpha=.55;
    disc.material=mat;
    return disc;
  });
  const fit=armor(B,scene);
  const beasts=wolves(B,scene),fins=membranes(B,scene),environment=batch(B,scene,'Ruins',900),actors=batch(B,scene,'Hunt',900);
  const lighting=atmosphere(B,scene,sun,ground,moon);
  const abbey=court(B,scene);
  const materials=surfaces(B,scene);
  materials.bind(floors[0],'mountain_rock');
  const models=await courtModels(B,scene,materials),build=geometry(true,models);
  let grove=null,tide=false,spirit;
  if(B.SceneLoader.IsPluginForExtensionAvailable('.gltf')){
    try{
      const model=await B.SceneLoader.ImportMeshAsync('','assets/','wisp.gltf',scene);
      spirit=model.meshes[0];
      model.animationGroups[0]?.start(true);
    }catch(error){console.warn(error);}
  }
  const draw=s=>{
    const [width,height]=graphics.size(innerWidth,innerHeight,devicePixelRatio);
    if(canvas.width!==width||canvas.height!==height)engine.setSize(width,height);
    if(scene.shadowsEnabled!==graphics.level.shadows)scene.shadowsEnabled=graphics.level.shadows;
    const {eye,f}=camera(s);
    cam.position.set(...eye);cam.setTarget(cam.position.add(new B.Vector3(...f)));
    light.position.set(s.x+(s.portrait?.8:0),2.1,s.z-(s.portrait?1.4:0));
    const {data,count,base,anchor}=build(s,graphics.level.motes);
    fit(anchor);
    if(grove!==s.grove || tide!==!!s.tide){
      tide=!!s.tide;
      grove=s.grove;
      environment(data,0,base);
      ground.material=floors[tide?2:Number(grove)];
      boundary.setEnabled(!grove);
      scene.fogDensity=grove?.029:tide?.026:.032;
      scene.fogColor=tide?new B.Color3(.15,.43,.62):grove?new B.Color3(.53,.19,.085):new B.Color3(.075,.19,.235);
      scene.clearColor=B.Color4.FromColor3(scene.fogColor);
      sun.diffuse=tide?new B.Color3(.42,.82,1):grove?new B.Color3(1,.65,.39):new B.Color3(.85,.94,1);
    }
    materials.update(graphics.level.shadows);
    terrain(tide?2:Number(grove),graphics.level.shadows,s.reducedMotion?0:s.t);
    actors(data,base,count);
    fins(s);
    beasts(s);
    models.hunter?.(s);
    models.keeper?.(s);
    models.arch?.(s);
    lighting(s);
    abbey(s,graphics.level.shadows);
    if(spirit)spirit.setEnabled(!s.portrait);
    if(spirit)spirit.position.set(s.x-.72*Math.cos(s.heading),1.85+s.lift+.09*Math.sin(s.t*3),s.z-.72*Math.sin(s.heading));
    const p=s.pulses[0];
    for(const ring of [pulse,fuse]){
      ring.setEnabled(!!p);
      if(p){
        ring.position.set(p.x,.07,p.z);
        const r=ring===pulse?2.6:2.6*(1-p.time/1.1);
        ring.scaling.set(r,1,r);
      }
    }
    seals.forEach((v,i)=>{
      const seal=s.seals[i];v.setEnabled(!!seal);
      if(seal)v.position.set(seal.x,.04,seal.z);
    });
    const bodies=s.previewBeast?s.pack:[s,...s.pack,...(grove || !s.boss.hp?[]:[s.boss])];
    shadows.forEach((v,i)=>{
      const body=bodies[i];v.setEnabled(!!body);
      if(body)v.position.set(body.x,.025,body.z);
    });
    engine.beginFrame();
    try{scene.render();}finally{engine.endFrame();}
  };
  draw(initial);
  await scene.whenReadyAsync();
  draw(initial);
  return draw;
}

async function ready(promise){
  let timer;
  const timeout=new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('Renderer startup timed out')),15000);
  });
  try{return await Promise.race([promise,timeout]);}
  finally{clearTimeout(timer);}
}

export async function boot(canvas,initial,onReady){
  const mode=new URLSearchParams(location.search).get('renderer');
  if(mode!=='lite')try{
    await library(packages[0]);
    try{await library(packages[1]);}catch(error){console.warn(error);}
    const B=window.BABYLON;
    for(const gpu of mode==='webgl2'?[false]:[true,false]){
      let engine;
      const surface=document.createElement('canvas');
      try{
        if(gpu){
          if(!navigator.gpu || !await B.WebGPUEngine.IsSupportedAsync)continue;
          engine=new B.WebGPUEngine(surface,{antialias:true});
          await ready(engine.initAsync());
        }else{
          engine=new B.Engine(surface,true);
          if(engine.webGLVersion!==2)throw Error('WebGL2 required');
        }
        const draw=await ready(makeScene(B,engine,surface,initial));
        surface.id='scene';canvas.replaceWith(surface);
        return {draw,canvas:surface,label:'Babylon.js · '+(gpu?'WebGPU':'WebGL2')};
      }catch(error){engine?.dispose();console.warn(error);}
    }
  }catch(error){console.warn(error);}
  return {draw:renderer(canvas,onReady),canvas,label:'Lite · WebGL2'};
}
