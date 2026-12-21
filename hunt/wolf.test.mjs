import assert from 'node:assert/strict';
import {joints,wolfSkin} from './wolf.mjs';

const skins=[wolfSkin(false),wolfSkin(true)];
for(const {bind,positions,indices,weights,bones,colors} of skins){
  assert.equal(bind.length,18);
  bind.forEach(({parent},i)=>assert(i?parent>=0 && parent<i:parent===-1));
  const count=positions.length/3;
  assert(count>0 && positions.every(Number.isFinite));
  assert(indices.length>0 && indices.length%3===0);
  assert(indices.every(i=>Number.isInteger(i) && i>=0 && i<count));
  for(const a of [weights,bones,colors])assert.equal(a.length,count*4);
  assert(bones.every(i=>Number.isInteger(i) && i>=0 && i<bind.length));
  assert(weights.every(w=>w>=0 && w<=1));
  for(let i=0;i<weights.length;i+=4)
    assert(Math.abs(weights.slice(i,i+4).reduce((a,b)=>a+b,0)-1)<1e-6);
}
assert.notDeepEqual(skins[0].positions,skins[1].positions);
const pose=(state,time=0,t=0)=>joints({t},{state,time,z:0});
const paws=rig=>rig.filter(j=>j.name.endsWith(' paw')).map(j=>j.p[1]);
assert.deepEqual(paws(pose('wait')),[3,3,3,3]);
assert(paws(pose('leap',.23)).every(y=>y>40));
assert.equal(paws(pose('hunt',0,Math.PI/20)).filter(y=>y>3).length,2);
assert.deepEqual(pose('hunt',0,.3),pose('hunt',0,.3));
const gap=rig=>rig[2].p[1]-rig[3].p[1];
for(const rig of [pose('warn',.1),pose('howl',.525),pose('leap',.23)])
  assert(gap(rig)>gap(pose('wait')));
