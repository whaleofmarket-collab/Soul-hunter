import assert from 'node:assert/strict';
import {controller} from './quality.mjs';
import {create} from './world.mjs';
import {geometry} from './geometry.mjs';
import {enterTide} from './tide.mjs';
import {fracture} from './fracture.mjs';

const q=controller();
q.select('unknown');
assert.equal(q.mode,'auto');
assert.deepEqual(q.size(1920,1080),[1440,810]);
const sample=(n,ms)=>{for(let i=0;i<n;i++)q.sample(ms);};
sample(25,40);
assert.equal(q.level.name,'Balanced');
sample(25,40);
assert.equal(q.level.name,'Performance');
assert.equal(q.level.shadows,false);
assert.deepEqual(q.size(1920,1080),[960,540]);
sample(250,16);
assert.equal(q.level.name,'Performance');
sample(140,16);
assert.equal(q.level.name,'Balanced');
q.select('high');
sample(100,50);
assert.deepEqual(q.size(1920,1080,2),[2560,1440]);
assert.deepEqual(q.size(0,0),[1,1]);
const build=geometry(),s=create();
const first=build(s,24),second=build(s,120);
assert.equal(first.region,second.region);
assert.equal(second.count-first.count,96);
s.stage='boss';s.boss.hp=1;fracture(s);s.rift.time=.4;
for(const duel of [null,false,true]){
  if(duel!==null)enterTide(s,duel);
  if(duel)s.wave={radius:6};
  const {base,count}=build(s,120);
  assert.ok(base<=900 && count-base<=900);
}
console.log('Quality caps, adaptive transitions and geometry limits passed');
