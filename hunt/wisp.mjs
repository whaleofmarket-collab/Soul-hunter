// Original glTF 2.0 spirit companion. Run with Node to regenerate the embedded asset.
import {writeFileSync} from 'node:fs';
const bin=[],bufferViews=[],accessors=[];
function accessor(values,type,size,min,max){
  const byteOffset=bin.length*4;
  bin.push(...values);
  const bufferView=bufferViews.push({buffer:0,byteOffset,byteLength:values.length*4})-1;
  return accessors.push({bufferView,type,componentType:5126,count:values.length/size,min,max})-1;
}
const vertices=[[0,.12,0],[.055,0,0],[0,0,.055],[-.055,0,0],[0,0,-.055],[0,-.12,0]];
const pos=[];
for(let i=1;i<=4;i++)for(const j of [0,5]){
  const face=[vertices[j],vertices[i],vertices[i%4+1]];
  pos.push(...(j?face:face.reverse()).flat());
}
const core=accessor(pos,'VEC3',3,[-.055,-.12,-.055],[.055,.12,.055]);
const wing=accessor([0,0,0,.23,.06,0,.11,-.06,.04,0,0,0,.11,-.06,.04,.18,-.09,0],'VEC3',3,[0,-.09,0],[.23,.06,.04]);
const input=accessor([0,.18,.36],'SCALAR',1,[0],[.36]);
const output=accessor([.58,-.34,.58].flatMap(a=>[0,0,Math.sin(a/2),Math.cos(a/2)]),'VEC4',4);
const data=Buffer.from(new Float32Array(bin).buffer);
const gltf={
  asset:{version:'2.0',generator:'Soul Hunter'},scene:0,scenes:[{nodes:[0]}],
  nodes:[{mesh:0,children:[1,2]},{mesh:1},{rotation:[0,1,0,0],children:[3]},{mesh:1}],
  meshes:[core,wing].map((POSITION,material)=>({primitives:[{attributes:{POSITION},material}]})),
  materials:[[.32,1,.92],[.12,.64,.65]].map(emissiveFactor=>({doubleSided:true,emissiveFactor,
    pbrMetallicRoughness:{baseColorFactor:[.07,.23,.26,1],metallicFactor:.45,roughnessFactor:.38}})),
  animations:[{name:'Flutter',samplers:[{input,output}],channels:[1,3].map(node=>({sampler:0,target:{node,path:'rotation'}}))}],
  buffers:[{byteLength:data.length,uri:'data:application/octet-stream;base64,'+data.toString('base64')}],bufferViews,accessors
};
writeFileSync(new URL('../assets/wisp.gltf',import.meta.url),JSON.stringify(gltf)+'\n');
