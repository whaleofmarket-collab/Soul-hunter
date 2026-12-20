import assert from 'node:assert/strict';
import {campaign,record,restore,modes} from './campaign.mjs';
import {decode,equip} from './forge.mjs';
import {update} from './world.mjs';

const p=decode('{"souls":12,"ranks":[1,2,0]}');
p.campaign=campaign(p);
assert.equal(p.campaign.mode,'hunter');
for(const [id,mode] of Object.entries(modes)){
  const s=restore(p,id);
  assert.equal(s.hp,7+mode.health);
  update(s,{reflect:true});
  assert.equal(s.guard,mode.guard);
  equip(s,p);
  assert.equal(s.hp,s.maxHp);
}
const row=p.campaign.slots.hunter;
for(const [area,checkpoint] of [
  [1,{grove:true,ward:false}],
  [2,{grove:false,ward:true}],
  [3,{tide:true,duel:false,ward:false}],
  [4,{tide:true,duel:true,ward:true}]
]){
  record(row,{checkpoint});
  const loaded=decode(JSON.stringify(p));
  loaded.campaign=campaign(loaded);
  assert.equal(loaded.campaign.slots.hunter.area,area);
  assert.equal(loaded.campaign.slots.story.area,0);
  assert.equal(loaded.souls,12);
  const resumed=restore(loaded,'hunter');
  assert.equal(resumed.ward,checkpoint.ward);
  assert.equal(resumed.hp,7);
  assert.equal(resumed.pack.length,area%2?2:0);
  assert.equal(resumed.stage,['','seals','boss','shoal','boss'][area]);
  assert.equal(resumed.earned,0);
}
record(row,{stage:'lost'});
assert.equal(row.area,4);
record(row,{stage:'won'});
assert.deepEqual(row,{area:0,ward:false,deaths:0,wins:1,best:1});
record(row,{stage:'won'});
assert.equal(row.best,0);
assert.equal(row.wins,2);
record(row,{stage:'passage',ward:true});
assert.ok(restore(p,'hunter').tide);
row.area=99;
p.campaign.mode='unknown';
const safe=campaign(p);
assert.equal(safe.mode,'hunter');
assert.equal(safe.slots.hunter.area,0);
assert.deepEqual(p.ranks,[1,2,0,0]);
console.log('Campaign checkpoints, difficulty, legacy saves and replay records passed');
