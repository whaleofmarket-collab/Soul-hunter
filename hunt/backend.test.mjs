import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bindCore,closest} from './targets.mjs';
import {create,update} from './world.mjs';
import {geometry} from './geometry.mjs';

const wasm=await readFile(new URL('../engine/soul_core.wasm',import.meta.url));
const {instance}=await WebAssembly.instantiate(wasm);
const origin={x:0,z:0};
for(const n of [0,1,2,17,instance.exports.capacity()+1]){
  const list=Array.from({length:n},(_,i)=>({x:i-3,z:2-i}));
  bindCore(null);
  const expected=closest(origin,list);
  bindCore(instance.exports);
  assert.equal(closest(origin,list),expected);
}
const build=geometry(),s=create();
for(const grove of [false,true,false]){
  assert.equal(s.grove,grove);
  const {data,count,base}=build(s);
  assert.ok(base>0 && base<=900 && count>base && count-base<=900);
  assert.ok(data.subarray(0,count*12).every(Number.isFinite));
  const frame=data.slice(0,count*12);
  assert.deepEqual(build(s).data.slice(0,count*12),frame);
  const later=build({...s,t:s.t+.5});
  assert.deepEqual(later.data.slice(0,base*12),frame.slice(0,base*12));
  assert.notDeepEqual(later.data.slice(base*12,count*12),frame.slice(base*12));
  s.gate={x:s.x,z:s.z};
  s.seals=[];
  s.pack=[];
  update(s,{});
}
console.log('Target parity and court/grove geometry passed');
