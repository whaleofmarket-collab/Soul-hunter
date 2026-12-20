import assert from 'node:assert/strict';
import {plateSections} from './plate.mjs';
import {create,camera} from './world.mjs';
import {warden} from './warden.mjs';

const groups=plateSections();
assert.equal(groups.length,3);
for(const {positions,indices} of groups){
  assert.ok(positions.length>0 && positions.every(Number.isFinite));
  assert.equal(indices.length%3,0);
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3));
}
const s=create();
for(let i=0;i<60;i++){
  s.heading=i*Math.PI/30;
  s.swing=.55*i/60;
  const anchor=warden(s,()=>{});
  assert.ok([...anchor.position,anchor.yaw].every(Number.isFinite));
  assert.ok(Math.abs(anchor.yaw-s.heading)<=.56+1e-8);
}
for(const zoom of [1.04,2.45]){
  Object.assign(s,{portrait:true,zoom,focus:1.43,yaw:2.4,pitch:.42});
  const {eye,f}=camera(s);
  for(let i=0;i<3;i++)assert.ok(Math.abs(eye[i]+zoom*f[i]-(i===1?s.focus:0))<1e-8);
}
console.log('Plate indices, animated harness and portrait focus passed');
