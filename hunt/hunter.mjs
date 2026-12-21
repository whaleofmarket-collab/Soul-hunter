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
    clip.goToFrame(clip.from+(clip.to-clip.from)*hunterFrame(s)/240);
  };
}
