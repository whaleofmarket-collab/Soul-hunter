// Zero-based offsets into the Blender action. No wall clock while paused.
export function hunterFrame(s){
  if(s.vault)return 176+24*s.vault.time/.62;
  if(s.swing){
    const t=1-s.swing/.55;
    return s.cleave?216+t*24:(s.reverse?114:84)+30*t;
  }
  if(s.dash)return 156+20*(1-s.dash/.16);
  if(s.guard)return 144+12*(1-s.guard/(s.guardWindow??.34));
  if(s.hurt>1)return 200+16*(1.3-s.hurt)/.3;
  if(s.moving)return 60+22*(s.portrait?s.t%.56:s.stride)/.56;
  return s.reducedMotion?0:58*(s.t%2)/2;
}

export function rigHunter(scene,{root,animationGroups}){
  const clip=animationGroups[0];
  const sample=poseMixer(clip);
  clip.start(true);
  clip.pause();
  scene.getLightByName('Moon').getShadowGenerator().addShadowCaster(root,true);
  return s=>{
    root.setEnabled(!s.previewBeast);
    if(s.previewBeast)return;
    // A short backswing opens the cleave. Cross forward at 40% then finish the turn.
    const t=1-s.swing/.55;
    const spin=s.swing && s.cleave?(t<.4?-.6*Math.sin(t*Math.PI/.4):2*Math.PI*(t-.4)/.6):0;
    root.position.set(s.x,s.lift,s.z);
    root.rotation.y=Math.PI-s.heading+spin;
    sample(s);
  };
}

// Capture the displayed pose at a transition, including interrupted blends.
// Never interpolate timeline offsets across unrelated Blender actions.
export function poseMixer(clip){
  const tracks=[];
  for(const {target,animation} of clip.targetedAnimations??[]){
    const key=animation.targetProperty;
    if(!['rotationQuaternion','position','scaling'].includes(key))continue;
    tracks.push({target,key});
  }
  let previous,actor,start=-Infinity,last=0;
  return s=>{
    const action=s.vault?'vault':s.swing?(s.cleave?'spin':s.reverse?'return':'cut'):
      s.dash?'dash':s.guard?'guard':s.hurt>1?'hurt':s.moving?'run':'idle';
    if(actor!==s || s.t<last || s.reducedMotion)start=-Infinity;
    else if(action!==previous){
      start=s.t;
      for(const track of tracks)track.from=track.target[track.key].clone();
    }
    previous=action;actor=s;last=s.t;
    clip.goToFrame(clip.from+(clip.to-clip.from)*hunterFrame(s)/240);
    const duration=s.dash?.045:s.guard||s.swing?.075:.115;
    const t=(s.t-start)/duration;
    if(t>=1)return;
    const weight=t*t*(3-2*t);
    for(const {target,key,from} of tracks){
      const value=target[key],type=value.constructor;
      target[key]=key==='rotationQuaternion'?type.Slerp(from,value,weight):type.Lerp(from,value,weight);
    }
  };
}
