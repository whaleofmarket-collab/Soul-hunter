import assert from 'node:assert/strict';
import {create,camera,update} from './world.mjs';
import {boom,sparks} from './impact.mjs';

const s=create(),initial=camera(s);
update(s,{dodge:true});
for(let i=0;i<5;i++)update(s,{});
assert.ok(boom(s)>4.4 && boom(s)<5);
assert.deepEqual(camera(s).f,initial.f);
s.reducedMotion=true;
assert.equal(boom(s),4.4);

const duel=create();
duel.stage='boss';
duel.seals=[];
duel.z=-2;
duel.bolts=[{x:0,z:-3,vx:0,vz:6,returned:false}];
update(duel,{reflect:true});
assert.equal(duel.impacts[0].kind,'reflect');
for(let i=0;i<8;i++)update(duel,{});
assert.equal(duel.boss.hp,3);
assert.equal(duel.impacts.length,2);
assert.ok(boom(duel)<4.4);
for(const reduced of [false,true]){
  duel.reducedMotion=reduced;
  let n=0;
  sparks(duel,(a,b)=>{
    assert.ok([...a,...b].every(Number.isFinite));
    n++;
  });
  assert.equal(n,reduced?12:36);
}
for(let i=0;i<25;i++)update(duel,{});
assert.equal(duel.impacts.length,0);
for(const ward of [false,true]){
  const p=create();
  p.stage='boss';p.ward=ward;
  p.bolts.push({x:p.x,z:p.z,vx:0,vz:0});
  update(p,{});
  assert.equal(p.impacts[0].kind,ward?'ward':'hurt');
  assert.equal(p.hp,ward?5:4);
}
console.log('Camera, reduced motion, reflection, absorption and damage feedback passed');
