import assert from 'node:assert/strict';
import {keeperPose} from './keeper.mjs';
import {buildBones} from './hunter.mjs';
import {start,tick} from './sim.mjs';

const data=new Float32Array(64*12);
let frames=0;
for(const hp of [1,2,3,4])for(const x of [110,850]){
  const s=start();
  s.stage='boss';
  s.oath='Mercy';
  Object.assign(s.boss,{x,hp});
  let orbs=0,seals=0;
  for(let i=0;i<600;i++){
    s.hp=5;
    const before=structuredClone(s);
    const pose=keeperPose(s);
    const n=buildBones(s,data,'keeper');
    assert.ok(n>45 && n<=64);
    for(let j=0;j<n*12;j+=12){
      const bone=data.subarray(j,j+12);
      assert.ok(bone.every(Number.isFinite));
      assert.ok(Math.hypot(bone[0]-bone[4],bone[1]-bone[5])>.01);
      assert.ok(bone[3]>0 && bone[7]>0 && bone[11]>0);
    }
    assert.deepEqual(s,before);
    tick(s,0,false);
    if(s.boss.action!==before.boss.action){
      if(s.pulses.length){
        assert.ok(pose.seal && pose.lift>.99);
        assert.ok(pose.wrist[1]>180);
        seals++;
      }else{
        assert.ok(!pose.seal && pose.cast>.99);
        assert.ok(Math.abs(pose.palm[1]-56)<1);
        assert.ok(s.bolts.length);
        orbs++;
      }
    }
    frames++;
  }
  assert.ok(orbs>0);
  assert.equal(seals>0,hp<=2);
}
console.log(frames,'Keeper frames and attack transitions passed');
