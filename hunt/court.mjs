import {reliefMap} from './landscape.mjs';

const tau=Math.PI*2;
const polar=(a,r,y)=>[Math.sin(a)*r,y,-Math.cos(a)*r];

// Merge all foliage into a single two-sided mesh. Coordinates are in metres.
export function garden(){
  let seed=547;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const positions=[],indices=[],colors=[];
  function tri(a,b,c,base,tip){
    const i=positions.length/3;
    positions.push(...a,...b,...c);
    indices.push(i,i+1,i+2);
    colors.push(...base,1,...base,1,...tip,1);
  }
  for(let i=0;i<148;i++){
    const a=rand()*tau,r=12.8+rand()*3.8;
    const h=.19+.66*rand()**2;
    for(let j=0;j<21;j++){
      const angle=a+.046*(rand()-.5),d=r+.49*(rand()-.5);
      const top=h*(.4+rand()),w=.0007+.002*rand();
      const tip=rand()<.21?[.91,.54,.12]:[.12,.36+.38*rand(),.29];
      tri(polar(angle-w,d,.024),polar(angle+w,d,.024),
          polar(angle+.023*(rand()-.5),d+.27*(rand()-.5),top),[.034,.092,.064],tip);
    }
  }
  // Trailing vines hang from the inside face of the vaulted bays.
  for(let bay=0;bay<24;bay++){
    const n=2+Math.floor(rand()*10);
    for(let j=0;j<n;j++){
      const t=rand()-.5,a=(bay+t)*tau/24;
      const y=6.9+3.1*Math.sqrt(1-(2*t)**2);
      const length=1+rand()*4;
      const point=(v,offset=0)=>polar(a+.009*Math.sin(v*6+j)+offset,17-.36*Math.sin(v*3),y-v*length);
      for(let k=0;k<18;k++){
        const v=k/18,w=.011*(1-.64*v);
        const leaf=rand()<.16?[.69,.36,.065]:[.08,.32+.24*rand(),.24];
        tri(point(v,-.0017),point(v,.0017),point(v+.085),[.06,.15,.08],[.14,.28,.11]);
        tri(point(v),point(v+.092),point(v+.067,k%2?w:-w),[.035,.13,.1],leaf);
      }
    }
  }
  return {positions,indices,colors};
}

export function moat(){
  const positions=[],indices=[],colors=[],uv=[];
  const bands=[12.01,12.27,13.4,16.3,17.4,18.3];
  for(let i=0;i<=480;i++){
    const a=tau*i/480;
    for(const [j,r] of bands.entries()){
      const n=positions.length/3;
      positions.push(...polar(a,r,.013));
      uv.push(i/40,r*.32);
      const glint=(.7+.3*Math.cos(a*24))*(.84+.13*Math.cos(a*72))*
        [.28,.7,1,.88,.45,.17][j];
      colors.push(.09*glint,.51*glint,.65*glint,1);
      if(i && j){
        const p=n-bands.length;
        indices.push(p-1,n,p,n,p-1,n-1);
      }
    }
  }
  return {positions,indices,colors,uv};
}

export function court(B,scene){
  function mesh(name,data){
    const m=new B.Mesh(name,scene),normals=[];
    B.VertexData.ComputeNormals(data.positions,data.indices,normals,{useRightHandedSystem:true});
    m.setVerticesData('position',data.positions);
    m.setVerticesData('normal',normals);
    m.setVerticesData('color',data.colors);
    if(data.uv)m.setVerticesData('uv',data.uv);
    m.setIndices(data.indices);
    m.material=new B.StandardMaterial(name,scene);
    m.material.backFaceCulling=false;
    m.material.twoSidedLighting=true;
    m.receiveShadows=true;
    return m;
  }
  const leaves=mesh('Abbey rushes',garden());
  leaves.material.specularColor.set(.04,.05,.035);
  const water=mesh('Flood channel',moat());
  water.material.specularPower=80;
  water.material.emissiveColor.set(.023,.145,.18);
  const ripple=B.RawTexture.CreateRGBATexture(reliefMap(2),256,256,scene,true,false);
  ripple.wrapU=ripple.wrapV=B.Texture.WRAP_ADDRESSMODE;
  ripple.level=.36;
  const floor=B.MeshBuilder.CreateDisc('Votive pavement',{radius:12,tessellation:160},scene);
  floor.rotation.x=Math.PI/2;
  floor.position.y=.009;
  floor.receiveShadows=true;
  const tile=floor.material=new B.PBRMaterial('Old compass',scene);
  tile.backFaceCulling=false;
  tile.twoSidedLighting=true;
  tile.metallic=.23;tile.roughness=.63;
  tile.albedoTexture=new B.Texture('assets/textures/abbey.webp',scene);
  tile.albedoTexture.anisotropicFilteringLevel=8;
  const fire=new B.StandardMaterial('Brazier haze',scene);
  const tex=new B.DynamicTexture('Firelight',128,scene,false);
  const ctx=tex.getContext(),halo=ctx.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,'#ffd57cdb');
  halo.addColorStop(.21,'#ff912478');
  halo.addColorStop(.55,'#ff632428');
  halo.addColorStop(1,'#ff521400');
  ctx.fillStyle=halo;
  ctx.fillRect(0,0,128,128);
  tex.update();
  tex.hasAlpha=true;
  fire.disableLighting=true;
  fire.emissiveTexture=tex;
  fire.opacityTexture=tex;
  fire.alphaMode=B.Engine.ALPHA_ADD;
  fire.fogEnabled=false;
  const lamps=[-1,1].map(side=>{
    const lamp=new B.PointLight('Vigil',new B.Vector3(side*7.7,2.4,-12.1),scene);
    lamp.diffuse.set(1,.38,.085);
    const glow=B.MeshBuilder.CreatePlane('Brazier glow',{size:4.7},scene);
    glow.material=fire;
    glow.billboardMode=B.Mesh.BILLBOARDMODE_ALL;
    glow.position.copyFrom(lamp.position);
    lamp.range=10;
    lamp.includedOnlyMeshes=[floor,water,leaves];
    for(const m of lamp.includedOnlyMeshes)m.material.maxSimultaneousLights=6;
    return {lamp,glow};
  });
  return (s,detail)=>{
    const on=!s.grove&&!s.tide;
    floor.setEnabled(on&&tile.albedoTexture.isReady());
    leaves.setEnabled(on);
    water.setEnabled(on);
    const t=s.reducedMotion?0:s.t;
    water.material.bumpTexture=detail?ripple:null;
    ripple.uOffset=.018*t;
    ripple.vOffset=.028*Math.sin(t*.83);
    lamps.forEach(({lamp,glow},i)=>{
      glow.setEnabled(on);
      glow.scaling.setAll(1+.075*Math.sin(t*7+i));
      lamp.setEnabled(on&&detail);
      lamp.intensity=62+2*Math.sin(t*7+i);
    });
  };
}
