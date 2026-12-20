import {pose} from '../bell/hunter.mjs';
import assert from 'node:assert/strict';
import {clear,constrain,rocks,waypoint,rim} from './terrain.mjs';
import {create,distance,update} from './world.mjs';
for(const b of rocks){
  const a={x:b.x-3,z:b.z},goal={x:b.x+3,z:b.z};
  assert.ok(!clear(a,goal));
  for(let i=0;i<200 && distance(a,goal)>.1;i++){
    const p=waypoint(a,goal);
    assert.ok(clear(a,p));
    const k=.08/distance(a,p);
    a.x+=(p.x-a.x)*k;a.z+=(p.z-a.z)*k;
    constrain(a);
  }
  assert.ok(distance(a,goal)<.1);
}
for(let i=0;i<360;i++){
  const p={x:0,z:0};
  for(let j=0;j<90;j++){
    p.x+=.32*Math.cos(i);p.z+=.32*Math.sin(i);
    constrain(p);
    for(const [k,[x,z]] of rim.entries()){
      const [u,v]=rim[(k+1)%rim.length];
      assert.ok((u-x)*(p.z-z)-(v-z)*(p.x-x)>-1e-5);
    }
  }
}
const s=Object.assign(create(),{grove:true,x:4,z:-3});
const wolf={x:-2,z:-3,state:'hunt',time:0,hp:3};
s.pack=[wolf];
for(let i=0;i<300 && wolf.state==='hunt';i++){
  update(s,{});
  assert.ok(distance(wolf,rocks[1])>=rocks[1].r-1e-6);
}
assert.equal(wolf.state,'warn');
assert.ok(clear(s,wolf));
console.log('Stone routing, boundary and wolf line of sight passed');

import {retry} from './world.mjs';
for(const b of rocks){
  for(let i=0;i<16;i++){
    const yaw=i*Math.PI/8;
    const p=Object.assign(create(),{grove:true,yaw,x:b.x-Math.sin(yaw)*(b.r+.4),z:b.z+Math.cos(yaw)*(b.r+.4)});
    update(p,{vault:true});
    assert.ok(p.vault);
    for(let j=0;j<18;j++)update(p,{});
    assert.ok(p.lift>1.9);
    assert.ok(pose(p).limbs.every(l=>l.foot[1]>15));
    for(let j=0;j<19;j++)update(p,{});
    assert.equal(p.lift,0);
    assert.ok(!p.vault && p.rest>0);
    const landing={x:p.x,z:p.z};
    constrain(landing);
    assert.ok(distance(p,landing)<1e-5);
  }
}
const gate=Object.assign(create(),{gate:{x:0,z:8},seals:[]});
update(gate,{});
const grove=retry(gate);
assert.ok(grove.grove && grove.pack.length===2 && grove.hp===5);
Object.assign(grove,{pack:[],seals:[],gate:{x:grove.x,z:grove.z},ward:true});
update(grove,{});
grove.ward=false;
const keeper=retry(grove);
assert.ok(keeper.ward && keeper.stage==='boss' && !keeper.grove && keeper.hp===5);
console.log('80 vault landings and both checkpoint retries passed');
