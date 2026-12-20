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
