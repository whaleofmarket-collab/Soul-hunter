import assert from 'node:assert/strict';
import {start,tick} from './sim.mjs';
for(const level of [0,1]){
  const idle=start(level);
  for(let i=0;i<3600;i++)tick(idle,0,false);
  assert.equal(idle.stage,'lost');
  for(const side of [-1,1]){
    const s=start(level);
    let hazard=false;
    for(let i=0;i<5400;i++){
      const target=480+side*185;
      const incoming=s.bolts.some(b=>!b.returned && Math.abs(b.x-s.x)<62);
      const beast=s.beast.state==='leap' && Math.abs(s.beast.x-s.x)<70;
      let move=Math.abs(s.x-target)>5 ? Math.sign(target-s.x) : 0;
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
  }
}
