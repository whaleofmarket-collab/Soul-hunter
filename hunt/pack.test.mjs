import assert from 'node:assert/strict';
import {create,update,retry} from './world.mjs';
import {attacking,howlTime} from './pack.mjs';
import {enterTide} from './tide.mjs';
import {geometry} from './geometry.mjs';

function grove(){
  const s=create();
  s.gate={x:s.x,z:s.z};s.seals=[];
  update(s,{});
  Object.assign(s.pack[0],{x:0,z:4});
  Object.assign(s.pack[1],{x:4,z:3,state:'hunt'});
  return s;
}
const s=grove(),[alpha,oracle]=s.pack;
assert.equal(retry(s).pack[0].hp,5);
const states=new Set();
for(let i=0;i<200;i++){
  update(s,{});
  assert.ok(s.pack.filter(attacking).length<=1);
  states.add(alpha.state);
  if(i===20)assert.notEqual(oracle.x,4);
  if(oracle.state==='cast')break;
}
assert.ok(['warn','leap','howl'].every(k=>states.has(k)));
assert.equal(oracle.state,'cast');
const duel=grove();
duel.pack.pop();
const a=duel.pack[0];
update(duel,{});
duel.x=1.5;
for(let i=0;i<90 && a.state!=='howl';i++)update(duel,{});
assert.equal(duel.hp,5);
assert.equal(a.time,howlTime);
const {data,base,count}=geometry()(duel);
assert.ok(count-base<900 && data.subarray(0,count*12).every(Number.isFinite));
const interrupt=structuredClone(duel);
for(let i=0;i<65;i++){
  update(duel,{});
  update(interrupt,{attack:i===0});
}
assert.equal(duel.hp,4);
assert.equal(interrupt.hp,5);
assert.equal(interrupt.pack[0].hp,4);
for(let i=0;i<180 && interrupt.pack.length;i++)update(interrupt,{attack:true});
assert.equal(interrupt.earned,8);
const rays=create();
enterTide(rays);
rays.hp=50;
for(let i=0;i<600;i++){
  update(rays,{});
  assert.ok(rays.pack.filter(attacking).length<=1);
}
console.log('Pack coordination, bite zone, howl interruption and elite reward passed');
