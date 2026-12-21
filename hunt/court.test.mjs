import assert from 'node:assert/strict';
import {garden,moat} from './court.mjs';
import {create,radius} from './world.mjs';
import {geometry} from './geometry.mjs';

const reeds=garden(),water=moat();
assert.deepEqual(reeds,garden());
for(const {positions,indices,colors,uv} of [reeds,water]){
  const n=positions.length/3;
  assert.equal(colors.length,4*n);
  if(uv)assert.equal(uv.length,n*2);
  assert(indices.every(i=>i>=0 && i<n));
  assert(colors.every(Number.isFinite));
  assert(positions.every(Number.isFinite));
  for(let i=0;i<positions.length;i+=3){
    assert(Math.hypot(positions[i],positions[i+2])>radius);
  }
}
assert((reeds.indices.length+water.indices.length)/3<16000);
const build=geometry(true,{hunter:true,keeper:true,arch:true});
const s=create();
s.reducedMotion=true;
const sample=state=>{
  const {base,count,data}=build(state,0);
  assert(count-base<900);
  return data.slice(base*12,count*12);
};
s.seals=[];
s.boss.hp=0;
const still=sample(s);
s.t=2.2;
assert.notDeepEqual(still,sample({...s,reducedMotion:false}));
// The recurring suspended lanterns move independently of the two fires.
assert.deepEqual(still.slice(0,32*12),sample(s).slice(0,32*12));
assert.equal(sample({...s,grove:true}).length,0);
