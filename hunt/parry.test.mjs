import assert from 'node:assert/strict';
import {create,update} from './world.mjs';
import {packCue,canParry,biteRadius} from './pack.mjs';
import {modes} from './campaign.mjs';

for(const {guard} of Object.values(modes))for(const kind of [undefined,'alpha']){
  const s=create();
  s.guardWindow=guard;
  const w={kind,x:0,z:5,state:'hunt',hp:3,heading:Math.PI};
  s.pack=[w];
  update(s,{});
  assert.match(packCue(s),/ring turns blue/);
  for(let i=0;i<90 && !canParry(s,w);i++)update(s,{});
  assert.match(packCue(s),/Parry now/);
  assert(w.time<=guard && w.time>Math.min(.46,guard)-1/60);
  function resolve(changes,input){
    const run=Object.assign(structuredClone(s),changes);
    update(run,input);
    for(let i=0;i<32 && run.pack[0].state==='leap';i++)update(run,{});
    return run;
  }
  const win=resolve({ward:true},{reflect:true});
  assert.equal(win.hp,5);
  assert.equal(win.ward,true);
  assert.equal(win.focusPoints,1);
  assert.equal(win.pack[0].state,'stun');
  assert.match(packCue(win),/parried/);
  const miss=resolve({guard:.05},{});
  assert.equal(miss.hp,4);
  assert.equal(miss.pack[0].state,kind?'howl':'stun');
  const outside=resolve({x:biteRadius+.1},{reflect:true});
  assert.equal(outside.focusPoints,0);
  assert.equal(outside.hp,5);
  assert.equal(resolve({cooldown:.6},{reflect:true}).hp,4);
  assert.equal(resolve({focusPoints:3},{reflect:true}).focusPoints,3);
}
