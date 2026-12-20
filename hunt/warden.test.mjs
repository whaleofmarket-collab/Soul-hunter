import assert from 'node:assert/strict';
import {create,update} from './world.mjs';
import {warden} from './warden.mjs';

function duel(){
  const s=create();
  s.pack=[{x:0,z:6,hp:3,state:'stun',time:4,heading:Math.PI}];
  return s;
}
function tick(s,n,attack=false){
  for(let i=0;i<n;i++){
    update(s,{attack:attack && i===0});
    warden(s,(a,b,r,t)=>{
      assert.ok([...a,...b,r,t].every(Number.isFinite));
      assert.ok(r>0 && t>0);
    });
  }
}
const s=duel();
tick(s,34,true);
assert.equal(s.pack[0].hp,2);
assert.ok(s.chain>0);
tick(s,34,true);
assert.equal(s.pack.length,0);
assert.equal(s.earned,4);
for(const change of ['expired','swapped']){
  const p=duel();
  tick(p,34,true);
  if(change==='expired')tick(p,30);
  else p.pack=duel().pack;
  tick(p,34,true);
  assert.equal(p.pack[0].hp,change==='expired'?1:2);
}
console.log('Warden rig, return strike, expiry and target change passed');
