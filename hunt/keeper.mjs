import {rigHunter} from './hunter.mjs';
// Normalized Blender timeline in seconds. The release key is at 3 s.
export function keeperTime(s){
  if(s.previewBeast===3)return s.demoCast?2+s.t%2:s.t%2;
  const b=s.boss;
  if(s.stage==='boss'){
    if(b.timer<=1)return 3-b.timer;
    if(s.t-b.released<1)return 3+s.t-b.released;
  }
  return s.reducedMotion?0:s.t%2;
}

export async function courtModels(B,scene,materials){
  if(!B.SceneLoader.IsPluginForExtensionAvailable('.glb'))return {};
  const models={};
  const metal=new B.Texture('assets/textures/damask.jpg',scene);
  const rock=scene.getMaterialByName('mountain_rock').albedoTexture.clone();
  rock.uScale=rock.vScale=1;
  async function load(name){
    const result=await B.SceneLoader.ImportMeshAsync('','assets/',name+'.glb',scene);
    const root=result.meshes[0];
    root.setEnabled(false);
    root.rotationQuaternion=null;
    for(const mesh of result.meshes){
      const m=mesh.material;
      if(m?.name==='Damascene'){
        m.albedoTexture=metal;
        m.albedoColor.set(1.7,1.8,2);
        materials.bind(m,'damask');
      }
      if(m?.name==='Thistle brocade'){
        m.albedoTexture=new B.Texture('assets/textures/thistle.jpg',scene,false,false);
        m.albedoColor.set(1.6,1.3,1.35);
        m.backFaceCulling=false;
        m.twoSidedLighting=true;
        materials.bind(m,'thistle');
      }
      if(m?.name==='Basalt'){
        m.albedoTexture=rock;
        m.albedoColor.set(.64,.82,.98);
        materials.bind(m,'mountain_rock');
      }
    }
    return {root, ...result};
  }
  try{
    const {root,animationGroups}=await load('keeper');
    const clip=animationGroups[0];
    clip.start(true);clip.pause();
    scene.getLightByName('Moon').getShadowGenerator().addShadowCaster(root,true);
    models.keeper=s=>{
      const b=s.boss,show=!s.grove&&!s.tide&&b.hp>0;
      root.setEnabled(show);
      if(!show)return;
      root.position.set(b.x,0,b.z);
      root.rotation.y=s.portrait?Math.PI:Math.atan2(s.x-b.x,s.z-b.z);
      clip.goToFrame(clip.from+(clip.to-clip.from)*keeperTime(s)/4);
    };
  }catch(e){console.warn('Keeper fallback',e);}
  try{
    const {root,meshes}=await load('reliquary');
    for(const mesh of meshes.slice(1)){
      const transforms=new Float32Array(24*16);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,r=18*Math.cos(Math.PI/24);
        const m=B.Matrix.RotationY(-a);
        m.setTranslationFromFloats(r*Math.sin(a),0,-r*Math.cos(a));
        m.copyToArray(transforms,i*16);
      }
      mesh.thinInstanceSetBuffer('matrix',transforms,16,true);
    }
    models.arch=s=>root.setEnabled(!s.grove&&!s.tide);
  }catch(e){console.warn('Court fallback',e);}
  try{
    models.hunter=rigHunter(scene,await load('hunter'));
  }catch(e){console.warn('Hunter fallback',e);}
  return models;
}
