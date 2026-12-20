import assert from 'node:assert/strict';
import {camera,create,distance,look,nearest,radius,update} from './world.mjs';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
const a=create(),b=create();
look(a,Math.PI/2,5);
near(a.pitch,.94);
const {f,r,u}=camera(a);
for(const [v,w] of [[f,r],[f,u],[u,r]])near(v.reduce((n,x,i)=>n+x*w[i],0),0);
update(a,{forward:1});
update(b,{side:1,forward:1});
near(a.x,distance(create(),b));
for(let i=0;i<200;i++)update(a,{forward:1});
near(Math.hypot(a.x,a.z),radius);
const s=create();
for(let i=0;i<800 && s.seals.length;i++){
  const p=nearest(s);
  s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
  update(s,{forward:distance(s,p)>1.9||!s.beast?1:0,attack:!!s.beast});
}
assert.equal(s.stage,'boss');
const idle=structuredClone(s);
for(let i=0;i<1200;i++)update(idle,{});
assert.equal(idle.stage,'lost');
const end=idle.t;
update(idle,{dodge:true});
assert.equal(idle.t,end);
s.yaw=0;
let pulse=false;
for(let i=0;i<1500 && s.stage==='boss';i++){
  const reflect=s.bolts.some(v=>!v.returned && distance(s,v)<2);
  const escape=s.pulses.some(p=>distance(s,p)<2.9);
  pulse ||= escape;
  update(s,{reflect,side:escape?-1:0});
}
assert.ok(pulse);
assert.equal(s.stage,'won');
assert.equal(s.hp,5);
console.log('Court camera, movement, defeat and flawless victory passed');
const wolf=create();
while(!wolf.beast)update(wolf,{forward:1});
while(wolf.beast.state==='hunt')update(wolf,{});
assert.equal(wolf.beast.state,'warn');
const dodge=structuredClone(wolf);
update(dodge,{side:1,dodge:true});
for(let i=0;i<85;i++){
  update(wolf,{});
  update(dodge,{});
}
assert.equal(wolf.hp,4);
assert.equal(dodge.hp,5);
assert.equal(wolf.beast.state,'stun');
for(let i=0;i<90;i++)update(wolf,{attack:true});
assert.equal(wolf.beast,null);
const close=create();
close.stage='boss';
close.seals=[];
close.z=-3;
const cut=()=>{for(let i=0;i<36;i++)update(close,{attack:i===0});};
cut();
assert.equal(close.boss.hp,4);
close.boss.open=1.65;
cut();cut();
assert.equal(close.boss.hp,3);
console.log('Leap, dodge, melee and single-use opening passed');
