import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {keeperTime} from './keeper.mjs';
import {create,update,step} from './world.mjs';
import {geometry} from './geometry.mjs';

function model(name){
  const buf=readFileSync(new URL('../assets/'+name+'.glb',import.meta.url));
  assert.equal(buf.toString('ascii',0,4),'glTF');
  assert.equal(buf.readUInt32LE(8),buf.length);
  const g=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
  for(const p of g.meshes[0].primitives)assert('TEXCOORD_0' in p.attributes);
  return g;
}
const keeper=model('keeper');
assert.equal(keeper.skins[0].joints.length,7);
const clip=keeper.animations[0];
assert(clip.channels.some(c=>c.target.path==='rotation'));
assert.equal(Math.max(...clip.samplers.map(c=>keeper.accessors[c.input].max[0]-keeper.accessors[c.input].min[0])),4);
assert(model('reliquary').materials.some(m=>m.name==='Basalt'));
const s=create();
const lightweight=geometry(true)(s);
const detailed=geometry(true,{keeper:true,arch:true})(s);
assert(detailed.base<lightweight.base);
assert(detailed.count-detailed.base<lightweight.count-lightweight.base);
s.stage='boss';
s.seals=[];
s.boss.timer=.5;
assert.equal(keeperTime(s),2.5);
for(let i=0;i<32 && !s.bolts.length;i++)update(s,{});
assert.equal(s.bolts.length,1);
assert.equal(keeperTime(s),3);
update(s,{});
assert(Math.abs(keeperTime(s)-3-step)<1e-6);
assert.equal(keeperTime({previewBeast:3,demoCast:true,t:1}),3);
