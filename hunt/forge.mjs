export const gear=[
  ['Relic blade','Strike from 0.4 m farther away.','Deal double damage to regular enemies.'],
  ['Ash mantle','Gain one extra health point.','Gain another health point.'],
  ['Wind boots','Dash recovers in 1.05 seconds.','Dash recovers in 0.8 seconds.'],
  ['Soul Mend','Mending also refreshes dash.','Mend two health instead of one.']
];
export function decode(raw){
  const p=JSON.parse(raw||'null');
  if(!p)return {souls:0,ranks:[0,0,0,0]};
  if(Array.isArray(p.ranks) && p.ranks.length===3)p.ranks.push(0);
  if(!Number.isSafeInteger(p.souls)||p.souls<0||!Array.isArray(p.ranks)||p.ranks.length!==gear.length||
    !p.ranks.every(n=>Number.isInteger(n)&&n>=0&&n<=2))throw Error('Invalid save');
  return p;
}
export function buy(p,i){
  const cost=[4,8][p.ranks[i]];
  if(!cost||p.souls<cost)return false;
  p.souls-=cost;
  p.ranks[i]++;
  return true;
}
export function equip(s,p){
  const [blade,mantle,boots,art=0]=p.ranks;
  s.artRank=art;
  const maxHp=5+mantle+(s.healthBonus??0);
  if(s.hp>0)s.hp+=maxHp-s.maxHp;
  s.maxHp=maxHp;
  s.reach=blade?2.85:2.45;
  s.damage=blade===2?2:1;
  s.dashDelay=[1.35,1.05,.8][boots];
}
