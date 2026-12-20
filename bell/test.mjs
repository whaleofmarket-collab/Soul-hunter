import {readFileSync} from 'node:fs';
import {rustCombat} from './combat.mjs';
import assert from 'node:assert/strict';
import {start,tick,sheltered} from './sim.mjs';
const bytes=readFileSync(new URL('../engine/soul_core.wasm',import.meta.url));
const {instance}=await WebAssembly.instantiate(bytes);
const rust=rustCombat(instance.exports);
let comparisons=0;
function compare(s,move,parry,useMemory=false){
  const copy=structuredClone(s);
  tick(s,move,parry,null,useMemory);
  tick(copy,move,parry,rust,useMemory);
  assert.deepEqual(copy,s);
  comparisons++;
}

for(const level of [0,1]){
  const idle=start(level);
  for(let i=0;i<3600;i++)compare(idle,0,false);
  assert.equal(idle.stage,'lost');
  for(const side of [-1,1]){
    const s=start(level);
    let hazard=false;
    const cover=new Set();
    for(let i=0;i<5400;i++){
      const target=480+side*185;
      const incoming=s.bolts.some(b=>!b.returned && Math.abs(b.x-s.x)<62);
      const beast=s.beast.state==='leap' && Math.abs(s.beast.x-s.x)<70;
      let move=Math.abs(s.x-target)>5 ? Math.sign(target-s.x) : 0;
      if (s.beam) {
        cover.add(s.beam.pillar);
        const distance=s.beam.pillar+100*s.beam.dir-s.x;
        move=Math.abs(distance)>6 ? Math.sign(distance) : 0;
      }
      if(s.pulses.length){
        hazard=true;
        const center=s.pulses[0].x;
        move=Math.abs(center-s.x)<110 ? Math.sign(center-480)||1 : 0;
      }
      compare(s,move,incoming || (beast && s.stage==='ritual'));
      if(['lost','crossing','won'].includes(s.stage))break;
    }
    console.log(level,s.stage,s.oath,s.hp,s.t,hazard);
    assert.equal(s.oath,side<0?'Mercy':'Wrath');
    assert.equal(s.stage,level?'won':'crossing');
    if(level || side<0)assert.ok(hazard);
    if(level){
      assert.equal(cover.size,2);
      assert.equal(s.pillars.length,0);
      assert.equal(s.hp,5);
    }
  }
}

// Resolution is directional, inclusive at the marked edges, and independent
// of the reflect input. A consumed pillar cannot absorb another judgment.
for (const dir of [-1,1]) {
  const pillar=dir===1 ? 315 : 645;
  const beam={dir,pillar,time:0.01};
  for (const distance of [-100,14,15,100,185,186]) {
    const s=start(1);
    s.stage='boss';
    s.boss.hp=3;
    s.boss.x=dir===1 ? 110 : 850;
    s.x=pillar+dir*distance;
    s.beam={...beam};
    const safe=distance>=15 && distance<=185;
    assert.equal(sheltered(s.x,beam),safe);
    compare(s,0,true);
    assert.equal(s.hp,safe ? 5 : 4);
    assert.deepEqual(s.pillars,[960-pillar]);
    assert.equal(s.beam,null);
    assert.ok(s.debris);
    assert.equal(s.cooldown===0,safe);
  }
}

// Losing the final heart ends the encounter even if a return is buffered.
const lethal=start(1,1);
lethal.stage='boss';
lethal.boss.hp=1;
lethal.beam={pillar:315,dir:1,time:0.01};
lethal.x=820;
lethal.bolts=[{returned:true,x:799,vx:660,target:800}];
compare(lethal,0,true);
assert.equal(lethal.stage,'lost');
assert.equal(lethal.boss.hp,1);
const stopped=JSON.stringify(lethal);
compare(lethal,1,false);
assert.equal(JSON.stringify(lethal),stopped);

// Vary guard timing, boundary positions, offscreen shots and concurrent events.
let seed=119;
function rand(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
for(let i=0;i<10000;i++){
  const s=start(i%2);
  s.x=38+884*rand();
  s.beast={x:rand()*960,dir:rand()<.5?-1:1,time:rand()*.05,
    state:['hunt','warn','leap','stun'][i%4]};
  for(let n=0;n<5;n++){
    const bolt={x:n===0?s.x:rand()*960,vx:(rand()-.5)*1400,returned:rand()<.3};
    if(bolt.returned)bolt.target=rand()<.5?220:740;
    s.bolts.push(bolt);
  }
  compare(s,(i%3)-1,rand()<.5);
}

function incoming(x=750){return {x,vx:-270,returned:false};}
function earnFang(s){
  Object.assign(s.beast,{x:s.x-20,state:'leap',time:.25,dir:1});
  compare(s,0,true);
  assert.ok(s.fang);
  assert.equal(s.beast.state,'stun');
}
const dash=start();
earnFang(dash);
const origin=dash.x;
compare(dash,-1,false,true);
assert.equal(dash.x,origin-205-260/60);
assert.equal(dash.fang,false);
assert.equal(dash.echo.name,'Fang');
dash.x=38;
dash.fang=true;
compare(dash,-1,false,true);
assert.ok(dash.fang);

const wing=start();
wing.bolts.push(incoming(510));
compare(wing,0,true);
assert.ok(wing.wing);
compare(wing,0,false,true);
assert.ok(wing.wing); // A returning bolt isn't a valid target.
wing.bolts.push(incoming(900),incoming(670));
compare(wing,0,false,true);
assert.equal(wing.bolts[2].returned,true);
assert.equal(wing.bolts[1].returned,false);
assert.equal(wing.wing,false);
assert.equal(wing.caster,840);
assert.ok(wing.flank);
assert.ok(wing.nextBolt>1);

for(const oath of ['Mercy','Wrath']){
  const fusion=start(1);
  earnFang(fusion);
  fusion.bolts.push(incoming(500));
  compare(fusion,0,false);
  assert.ok(fusion.fang && fusion.wing);
  fusion.stage='boss';
  fusion.oath=oath;
  fusion.bolts=[incoming()];
  compare(fusion,0,false,true);
  assert.ok(fusion.bolts[0].fused);
  assert.ok(!fusion.fang && !fusion.wing);
  for(let i=0;i<10;i++)compare(fusion,0,false);
  assert.equal(fusion.boss.hp,oath==='Mercy'?3:2);
  assert.ok(fusion.beam);
}

const ritual=start();
ritual.wing=ritual.fang=true;
ritual.beast.x=700;
ritual.nextBolt=.01;
ritual.bolts.push(incoming(640));
compare(ritual,0,false,true);
assert.equal(ritual.beast.state,'stun');
assert.equal(ritual.caster,120);
assert.ok(ritual.nextBolt>1);
assert.ok(ritual.bolts[0].fused);
for(let i=0;i<70;i++)compare(ritual,0,false);
assert.equal(ritual.hits,1);
assert.equal(ritual.flank,false);
assert.ok(!ritual.wing && !ritual.fang);
console.log(comparisons,'matching JS and Rust steps');
