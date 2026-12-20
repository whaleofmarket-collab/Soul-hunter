import assert from 'node:assert/strict';
import {create,update} from './world.mjs';
import {oracleCue} from './oracle.mjs';
import {geometry} from './geometry.mjs';

function duel(){
  const s=create();
  s.gate={x:s.x,z:s.z};
  update(s,{});
  const w=s.pack.find(w=>w.kind==='oracle');
  s.pack=[w];
  Object.assign(w,{x:0,z:2,state:'hunt'});
  update(s,{});
  assert.equal(w.state,'cast');
  assert.match(oracleCue(s),/violet/);
  return [s,w];
}
function ticks(s,n){
  for(let i=0;i<n;i++)update(s,{});
}
const [s,w]=duel();
const {data,count,base}=geometry()(s);
assert.ok(count-base<900 && data.subarray(0,count*12).every(Number.isFinite));
ticks(s,80);
assert.equal(s.hp,4);
assert.equal(w.state,'recover');
const [p,caster]=duel();
ticks(p,55);
assert.match(oracleCue(p),/Space/);
update(p,{reflect:true});
ticks(p,20);
assert.equal(p.hp,5);
assert.equal(caster.state,'stun');
assert.equal(p.cooldown,0);
const [m]=duel();
for(let i=0;i<30;i++)update(m,{side:1});
assert.equal(oracleCue(m),'');
ticks(m,50);
assert.equal(m.hp,5);
const [a,b]=duel();
a.z=4;
update(a,{attack:true});
ticks(a,16);
assert.equal(b.state,'stun');
assert.equal(b.hp,3);
assert.equal(oracleCue(a),'');
console.log('Oracle cast, reflection, escape and interrupt passed');
