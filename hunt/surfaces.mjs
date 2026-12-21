// One pair of linear data textures per UV layout. Keep the original material
// live until both maps are ready and restore it on Performance.
export function surfaces(B,scene){
  const cache=new Map(),entries=[];
  let enabled=false;
  function apply(entry){
    const {m,base,maps}=entry;
    const active=enabled && maps?.ready===2;
    if(entry.active===active)return;
    entry.active=active;
    if(!active){
      Object.assign(m,base);
      return;
    }
    m.bumpTexture=maps.normal;
    m.metallicTexture=maps.orm;
    m.metallic=1;
    m.roughness=1;
    m.useRoughnessFromMetallicTextureAlpha=false;
    m.useRoughnessFromMetallicTextureGreen=true;
    m.useMetallnessFromMetallicTextureBlue=true;
    m.useAmbientOcclusionFromMetallicTextureRed=true;
  }
  function bind(m,name){
    const base={};
    for(const k of ['bumpTexture','metallicTexture','metallic','roughness',
      'useRoughnessFromMetallicTextureAlpha','useRoughnessFromMetallicTextureGreen',
      'useMetallnessFromMetallicTextureBlue','useAmbientOcclusionFromMetallicTextureRed'])base[k]=m[k];
    entries.push({m,name,base,active:false});
  }
  function load({m,name}){
    const uv=m.albedoTexture;
    const key=[name,uv.invertY,uv.uScale,uv.vScale,uv.wrapU,uv.wrapV].join('/');
    if(cache.has(key))return cache.get(key);
    const maps={ready:0};
    cache.set(key,maps);
    for(const kind of ['normal','orm']){
      const path='assets/textures/'+name+'-'+kind+'.webp';
      const tex=new B.Texture(path,scene,false,uv.invertY,B.Texture.TRILINEAR_SAMPLINGMODE,()=>{
        maps.ready++;
        if(maps.ready===2)entries.forEach(apply);
      },()=>console.warn('Using base material for '+name));
      tex.gammaSpace=false;
      for(const field of ['uScale','vScale','wrapU','wrapV'])tex[field]=uv[field];
      maps[kind]=tex;
    }
    return maps;
  }
  function update(detail){
    if(enabled===detail)return;
    enabled=detail;
    for(const entry of entries){
      if(detail)entry.maps??=load(entry);
      apply(entry);
    }
  }
  return {bind,update};
}
