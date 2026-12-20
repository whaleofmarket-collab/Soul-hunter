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
for(let i=0;i<1800 && s.stage!=='boss';i++){
  const p=nearest(s);
  s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
  update(s,{forward:distance(s,p)>1.9||!s.pack.length?1:0,attack:!!s.pack.length,reflect:s.pack.some(w=>w.state==='cast' && w.time<.25)});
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
  const move=s.rift && s.rift.time>1.3;
  update(s,{reflect,side:move?1:escape?-1:0,forward:move && s.boss.hp===1?1:0});
}
assert.ok(pulse);
assert.equal(s.stage,'passage');
assert.equal(s.hp,5);
const beforeShoal=s.earned;
let rays=false,reflections=0;
for(let i=0;i<2200 && s.stage!=='won';i++){
  const target=nearest(s),d=distance(s,target);
  s.yaw=Math.atan2(target.x-s.x,s.z-target.z);
  rays ||= s.stage==='shoal';
  const reflect=s.wave && d-s.wave.radius<1.6 && !s.guard;
  if(reflect)reflections++;
  update(s,{forward:d>(s.gate?1:1.9)?1:0,attack:s.pack.length>0||s.boss.open>0,reflect});
}
assert.ok(rays);
assert.equal(reflections,3);
assert.equal(s.stage,'won');
assert.equal(s.earned-beforeShoal,26);
console.log('Court camera, movement, defeat and flawless Keeper and Shoal victory passed');
const wolf=create();
while(!wolf.pack[0])update(wolf,{forward:1});
while(wolf.pack[0].state==='hunt')update(wolf,{});
assert.equal(wolf.pack[0].state,'warn');
const dodge=structuredClone(wolf);
update(dodge,{side:1,dodge:true});
for(let i=0;i<85;i++){
  update(wolf,{});
  update(dodge,{});
}
assert.equal(wolf.hp,4);
assert.equal(dodge.hp,5);
assert.equal(wolf.pack[0].state,'stun');
for(let i=0;i<90;i++)update(wolf,{attack:true});
assert.equal(wolf.pack.length,0);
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
const route=create();
function travelUntil(done,goal=nearest){
  for(let i=0;i<1200 && !done();i++){
    const p=goal(route);
    route.yaw=Math.atan2(p.x-route.x,route.z-p.z);
    const fighting=route.pack.length>0;
    update(route,{forward:!fighting||distance(route,p)>1.9?1:0,attack:fighting});
  }
  assert.ok(done());
}
travelUntil(()=>route.grove);
assert.equal(route.pack.length,2);
assert.equal(route.seals.length,2);
travelUntil(()=>!route.pack.length);
travelUntil(()=>route.ward,s=>s.shrine);
assert.equal(route.shrine,null);
travelUntil(()=>route.stage==='boss');
assert.ok(!route.grove && route.ward);
const hp=route.hp;
travelUntil(()=>!route.ward,()=>({x:0,z:-5}));
assert.equal(route.hp,hp);
assert.equal(create().ward,false);
console.log('Pack, shrine and cross-area shield passed');
