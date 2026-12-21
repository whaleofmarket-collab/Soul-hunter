import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {surfaces} from './surfaces.mjs';

// glTF only stores linear ambient tint. Alpha must stay opaque on every primitive.
for(const name of ['hunter','keeper','reliquary']){
  const b=readFileSync(new URL('../assets/'+name+'.glb',import.meta.url));
  const end=20+b.readUInt32LE(12);
  const g=JSON.parse(b.subarray(20,end));
  let low=1,high=0;
  for(const p of g.meshes[0].primitives){
    const c=g.accessors[p.attributes.COLOR_0];
    assert.equal(c.count,g.accessors[p.attributes.POSITION].count);
    assert.equal(c.componentType,5123);
    assert(c.normalized);
    const v=g.bufferViews[c.bufferView];
    for(let i=0;i<c.count;i++){
      const offset=end+8+(v.byteOffset||0)+(c.byteOffset||0)+i*(v.byteStride||8);
      const tint=b.readUInt16LE(offset)/65535;
      low=Math.min(low,tint);high=Math.max(high,tint);
      assert.equal(b.readUInt16LE(offset+6),65535);
    }
  }
  assert(low>.22 && low<.85 && high>.97);
}

const queue=[];
class Texture{
  constructor(path,scene,mip,invert,sampling,ready,error){
    queue.push({path,ready,error});
  }
}
const maps=surfaces({Texture},{});
const plate=()=>({metallic:.4,roughness:.5,bumpTexture:null,metallicTexture:null,
  albedoTexture:{invertY:false,wrapU:1,wrapV:1,uScale:1,vScale:1}});
const a=plate(),b=plate(),c=plate();
maps.bind(a,'damask');
maps.bind(b,'damask');
maps.bind(c,'thistle');
maps.update(false);
assert.equal(queue.length,0);
maps.update(true);
assert.equal(queue.length,4);
queue[0].ready();
assert.equal(a.bumpTexture,null);
maps.update(false);
queue[1].ready();
assert.equal(a.bumpTexture,null);
maps.update(true);
assert(a.bumpTexture && a.bumpTexture===b.bumpTexture);
assert.equal(b.metallicTexture.gammaSpace,false);
queue[2].ready();
queue[3].error();
assert.equal(c.metallicTexture,null);
assert.equal(c.bumpTexture,null);
maps.update(false);
assert.equal(a.metallic,.4);
assert.equal(b.roughness,.5);
assert.equal(a.bumpTexture,null);
assert.equal(queue.length,4);
