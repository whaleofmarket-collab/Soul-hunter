import assert from 'node:assert/strict';
import {start} from './sim.mjs';
import {pose,buildBones} from './hunter.mjs';

const data=new Float32Array(64*12);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,[x,y].join(' vs '));
let poses=0;
for(const face of [-1,1])for(const moving of [false,true]){
  for(let i=0;i<240;i++){
    const s={...start(),face,moving,t:i/60,guard:i%40<18?.3:0,
      hurt:i%100===0?1.3:0,echo:i%67===0?{time:.38}:null};
    const saved=structuredClone(s);
    const {hip,shoulder,weapon,limbs}=pose(s);
    for(const limb of limbs){
      const {foot,knee,elbow,hand,side}=limb;
      near(distance([0,hip],knee),22);
      near(distance(foot,knee),22);
      near(distance(shoulder,elbow),17);
      near(distance(hand,elbow),17);
      assert.deepEqual(hand,weapon(side<0?0:17,-2));
    }
    assert.ok(limbs.some(l=>l.foot[1]===5));
    const count=buildBones(s,data);
    assert.ok(count>0 && count*12<=data.length);
    for(let j=0;j<count*12;j+=12){
      const bone=data.subarray(j,j+12);
      assert.ok(bone.every(Number.isFinite));
      assert.ok(Math.hypot(bone[0]-bone[4],bone[1]-bone[5])>.01);
      assert.ok(bone[3]>0 && bone[7]>0 && bone[11]>0);
    }
    assert.deepEqual(s,saved);
    poses++;
  }
}
console.log(poses,'poses passed');
