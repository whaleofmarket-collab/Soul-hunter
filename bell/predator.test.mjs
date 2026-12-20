import assert from 'node:assert/strict';
import {predatorPose} from './predator.mjs';
import {buildBones} from './hunter.mjs';
import {start} from './sim.mjs';
import {resolutionController} from './quality.mjs';

const data=new Float32Array(64*12);
let poses=0;
for(const level of [0,1])for(const dir of [-1,1]){
  const s=start(level);
  for(const [state,duration] of Object.entries({hunt:2.6,warn:.85,leap:.46,stun:3})){
    for(let i=0;i<=60;i++){
      s.t=i/60;
      Object.assign(s.beast,{state,dir,time:duration*(1-i/60)});
      const copy=structuredClone(s);
      const {legs,leap}=predatorPose(s);
      assert.equal(legs.length,4);
      const min=Math.min(...legs.map(l=>l.foot[1]));
      if(state!=='leap')assert.equal(min,3);
      if(state==='leap' && i===30)assert.ok(leap>.99 && min>42);
      const n=buildBones(s,data,'predator');
      assert.ok(n>30 && n*12<=data.length);
      for(let j=0;j<n*12;j+=12){
        const bone=data.subarray(j,j+12);
        assert.ok(bone.every(Number.isFinite));
        assert.ok(Math.hypot(bone[0]-bone[4],bone[1]-bone[5])>.01);
        assert.ok(bone[3]>0 && bone[7]>0 && bone[11]>0);
      }
      assert.deepEqual(s,copy);
      poses++;
    }
  }
}
const sample=resolutionController();
function repeat(ms,count){
  let scale;
  for(let i=0;i<count;i++)scale=sample(ms);
  return scale;
}
assert.equal(repeat(33,47),1);
assert.equal(sample(33),.8);
assert.equal(repeat(40,96),2/3);
assert.equal(repeat(16,239),2/3);
assert.equal(sample(16),.8);
assert.equal(repeat(16,240),1);
assert.equal(repeat(33,47),1);
assert.equal(sample(1000),1);
assert.equal(sample(33),1);
console.log(poses,'predator poses and resolution bounds passed');
