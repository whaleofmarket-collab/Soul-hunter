import assert from 'node:assert/strict';
import {create,update,retry} from './world.mjs';
import {burning,exposed} from './fracture.mjs';
import {geometry} from './geometry.mjs';

function phase(hp){
  const s=create();
  Object.assign(s,{stage:'boss',checkpoint:{grove:false,ward:false},seals:[],z:1});
  s.boss.hp=hp+1;
  s.bolts.push({x:0,z:-4.7,vx:0,vz:-14,returned:true});
  update(s,{});
  assert.equal(s.boss.hp,hp);
  assert.equal(s.rift.axes.length,3-hp);
  assert.ok(exposed(s) && !burning(s));
  return s;
}
function ticks(s,n){
  for(let i=0;i<n;i++)update(s,{});
}
const a=phase(2);
a.x=1.2;
assert.ok(!exposed(a));
ticks(a,120);
assert.equal(a.hp,5);
assert.equal(a.rift,null);
const b=phase(1);
b.x=1.2;
assert.ok(exposed(b));
b.z-=1.2;
assert.ok(!exposed(b));
b.z+=1.2;
ticks(b,74);
assert.equal(b.hp,5);
ticks(b,2);
assert.ok(burning(b));
assert.equal(b.hp,4);
const {count,base,data}=geometry()(b);
assert.ok(count-base<900 && data.subarray(0,count*12).every(Number.isFinite));
assert.equal(retry(b).rift,null);
ticks(b,40);
assert.equal(b.hp,4);
b.boss.timer=0;b.boss.action=3;
update(b,{});
assert.ok(b.rift);
b.z=-3;b.boss.open=1;
update(b,{attack:true});
ticks(b,16);
assert.equal(b.stage,'passage');
assert.equal(b.earned,12);
assert.equal(b.rift,null);
console.log('Keeper phases, burn timing, recurrence, retry and victory passed');
