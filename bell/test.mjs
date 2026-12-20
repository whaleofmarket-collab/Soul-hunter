import assert from 'node:assert/strict';
import {start,tick,sheltered} from './sim.mjs';
for(const level of [0,1]){
  const idle=start(level);
  for(let i=0;i<3600;i++)tick(idle,0,false);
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
      tick(s,move,incoming || (beast && s.stage==='ritual'));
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
    tick(s,0,true);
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
tick(lethal,0,true);
assert.equal(lethal.stage,'lost');
assert.equal(lethal.boss.hp,1);
const stopped=JSON.stringify(lethal);
tick(lethal,1,false);
assert.equal(JSON.stringify(lethal),stopped);
