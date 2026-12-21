// The sky stays centred on the camera. Only the palette changes at a gate.
export function atmosphere(B,scene,sun,ground,moon){
  const dome=B.MeshBuilder.CreateSphere('Sky vault',{diameter:220,segments:24,sideOrientation:B.Mesh.BACKSIDE},scene);
  dome.infiniteDistance=true;
  const sky=new B.StandardMaterial('Twilight',scene);
  sky.disableLighting=true;
  sky.fogEnabled=false;
  const texture=new B.DynamicTexture('Horizon',{width:1024,height:512},scene,true);
  sky.emissiveTexture=texture;
  dome.material=sky;

  // Fixed coverage keeps shadows stable as the shoulder camera turns.
  sun.position.set(-24,32,-21);
  sun.direction=sun.position.scale(-1).normalize();
  sun.shadowFrustumSize=48;
  sun.shadowMinZ=1;
  sun.shadowMaxZ=90;
  const shadow=new B.ShadowGenerator(1024,sun);
  shadow.usePercentageCloserFiltering=true;
  shadow.filteringQuality=B.ShadowGenerator.QUALITY_LOW;
  shadow.bias=.0006;
  shadow.normalBias=.035;
  shadow.setDarkness(.22);
  shadow.addShadowCaster(scene.getMeshByName('Ruins'));
  shadow.addShadowCaster(scene.getMeshByName('Hunt'));
  ground.receiveShadows=true;

  const hearth=new B.PointLight('Ember heart',new B.Vector3(0,2,-5),scene);
  hearth.diffuse=new B.Color3(1,.22,.045);
  hearth.range=8;
  let previous;
  return s=>{
    const area=s.tide?2:Number(s.grove);
    if(previous!==area){
      previous=area;
      const ctx=texture.getContext();
      const colors=s.tide?['#87d8e6','#44789d','#473466','#131538']:s.grove?['#ffb055','#c44528','#532038','#130f27']:['#609eb2','#245574','#102245','#060a21'];
      const gradient=ctx.createLinearGradient(0,256,0,0);
      [0,.16,.4,1].forEach((stop,i)=>gradient.addColorStop(stop,colors[i]));
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,1024,512);
      // Paint overlapping wisps once per area, wrapping the sky seam.
      for(let i=0;i<140;i++){
        const x=(i*467.73)%1024,y=198+23*Math.sin(x*.014)+16*Math.cos(i*23);
        const width=34+26*Math.cos(i*17);
        ctx.save();
        ctx.scale(1,.17);
        for(const offset of [-1024,0,1024]){
          const cloud=ctx.createRadialGradient(x+offset,y/.17,0,x+offset,y/.17,width);
          cloud.addColorStop(0,s.grove?'#ffcd8835':s.tide?'#9dfafc48':'#9cd9ff30');
          cloud.addColorStop(1,'#ffffff00');
          ctx.fillStyle=cloud;
          ctx.fillRect(x+offset-width,y/.17-width,width*2,width*2);
        }
        ctx.restore();
      }
      ctx.fillStyle='#ffedbd';
      for(let i=0;i<650;i++){
        const x=(i*617.35)%1024,y=12+(i*91.754)%211;
        ctx.globalAlpha=.15+.65*Math.sin(i*31)**2;
        ctx.fillRect(x,y,1,1);
      }
      ctx.globalAlpha=1;
      texture.update(false);
      moon.material.emissiveColor=s.grove?new B.Color3(1,.64,.27):new B.Color3(1,.96,.8);
    }
    const p=s.grove?s.shrine:s.boss;
    hearth.diffuse.set(s.tide?.12:s.grove?.6:1,s.tide?.86:.22,s.grove||s.tide?1:.045);
    hearth.intensity=p?(s.rift?28:10)+1.2*Math.sin(s.t*6):0;
    if(p)hearth.position.set(p.x,2,p.z);
  };
}
