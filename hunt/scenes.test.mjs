import assert from 'node:assert/strict';
import {create,camera} from './world.mjs';
import {scenes,duration,sceneFrame,transition} from './scenes.mjs';

for(const id of Object.keys(scenes)){
  const s=create();
  s.shrine={x:-12,z:7};
  s.tide=id==='shoal'||id==='crown';
  s.yaw=9.4;
  if(s.tide)s.boss.z=0;
  const before=structuredClone(s),home=camera(s);
  for(let i=0;i<=120;i++){
    const frame=sceneFrame(s,id,duration*i/120);
    const shot=camera(frame);
    for(const key of ['eye','f','r','u']){
      assert.ok(shot[key].every(Number.isFinite));
      if(i===120)shot[key].forEach((v,j)=>assert.ok(Math.abs(home[key][j]-v)<1e-8));
    }
  }
  assert.deepEqual(s,before);
}
assert.equal(transition('seals',{stage:'boss'}),'keeper');
assert.equal(transition('shoal',{stage:'boss',tide:true}),'crown');
assert.equal(transition('boss',{stage:'boss'}),null);
console.log('All scene paths preserve combat state and match the gameplay camera');
