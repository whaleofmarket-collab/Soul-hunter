import assert from 'node:assert/strict';
import {spatial,intensity,soundtrack} from './audio.mjs';
import {create} from './world.mjs';
const s=create();
const right={x:3,z:s.z};
assert.equal(spatial(s,right).pan,1);
assert.deepEqual(spatial(s,s),{pan:0,level:1});
assert.ok(spatial(s,right).level>spatial(s,{x:10,z:s.z}).level);
s.yaw=Math.PI;
assert.equal(spatial(s,right).pan,-1);
assert.equal(intensity(s),0);
s.pack.push(right);
assert.equal(intensity(s),1);
s.stage='boss';
for(const [hp,expected] of [[4,2],[3,2],[2,3],[1,4]]){
  s.boss.hp=hp;
  assert.equal(intensity(s),expected);
}
// Headless simulation and devices without Web Audio remain playable.
const audio=soundtrack();
audio.start(s);
audio.tick(s);
audio.pause();
console.log('Stereo direction, attenuation, score phases and silent fallback passed');
