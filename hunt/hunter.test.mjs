import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hunterFrame,rigHunter} from './hunter.mjs';
import {create,update} from './world.mjs';
import {geometry} from './geometry.mjs';

const data=readFileSync(new URL('../assets/hunter.glb',import.meta.url));
assert.equal(data.toString('ascii',0,4),'glTF');
assert.equal(data.readUInt32LE(8),data.length);
const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
const joints=g.skins[0].joints.map(i=>g.nodes[i].name);
assert.equal(joints.length,19);
for(const name of ['Hand.R','Boot.L','Hem','Helm'])assert(joints.includes(name));
for(const p of g.meshes[0].primitives){
  for(const field of ['POSITION','TEXCOORD_0','WEIGHTS_0','JOINTS_0'])assert(field in p.attributes);
}
const duration=Math.max(...g.animations[0].samplers.map(({input})=>{
  const a=g.accessors[input];
  return a.max[0]-a.min[0];
}));
assert(Math.abs(duration-8)<1e-5);

const s=create();
assert(geometry(true)(s).anchor);
assert.equal(geometry(true,{hunter:true})(s).anchor,null);
update(s,{forward:1});
assert(hunterFrame(s)>60 && hunterFrame(s)<82);
update(s,{});
assert.equal(s.stride,0);
for(const [state,expected] of [
  [{swing:.33},96],[{reverse:true,swing:.33},126],
  [{guard:.17},150],[{dash:.08},166],[{vault:{time:.31}},188],[{hurt:1.15},208]
])assert(Math.abs(hunterFrame({...s,...state})-expected)<1e-6);
const samples=[];
const root={position:{set(){}},rotation:{},setEnabled(v){this.enabled=v;}};
const clip={from:2,to:482,start(){},pause(){},goToFrame(n){samples.push(n);}};
const scene={getLightByName:()=>({getShadowGenerator:()=>({addShadowCaster(){}})})};
const draw=rigHunter(scene,{root,animationGroups:[clip]});
draw(s);draw(s);
assert.equal(samples[0],samples[1]);
draw({...s,previewBeast:1});
assert.equal(root.enabled,false);
draw({...s,cleave:true,swing:.33,heading:0});
assert.equal(root.enabled,true);
assert(Math.abs(root.rotation.y-Math.PI)<1e-6);
