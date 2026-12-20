import assert from 'node:assert/strict';
import {rayPose} from './wings.mjs';
import {create,update} from './world.mjs';
import {enterTide} from './tide.mjs';
import {geometry} from './geometry.mjs';

const s=create();
enterTide(s);
const w=s.pack[0],states=new Set(),builders=[geometry(true),geometry()];
let wide=0,narrow=Infinity;
for(let frame=0;frame<170;frame++){
  update(s,{});
  states.add(w.state);
  const {wing}=rayPose(s,w);
  const [x,y,z]=wing(1,1,0);
  assert.ok([x,y,z].every(Number.isFinite));
  const span=Math.abs((x-w.x)*Math.cos(w.heading)+(z-w.z)*Math.sin(w.heading));
  if(w.state==='warn')wide=Math.max(wide,span);
  if(w.state==='dive')narrow=Math.min(narrow,span);
  assert.deepEqual(wing(1,0,.5),wing(-1,0,.5));
  for(const build of builders){
    const {base,count,data}=build(s);
    assert.ok(base<=900 && count-base<=900);
    assert.ok(data.subarray(0,count*12).every(Number.isFinite));
  }
}
assert.ok(wide>1.7 && narrow<1.1 && states.has('stun'));
console.log('Ray wing folding, centre seam and Shoal geometry passed');
