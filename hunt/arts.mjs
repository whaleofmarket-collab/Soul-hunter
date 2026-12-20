export const chargeCost=3;
export function gainFocus(s){
  s.focusPoints=Math.min(chargeCost,s.focusPoints+1);
}
export function mend(s){
  if(s.focusPoints<chargeCost || s.hp>=s.maxHp || !s.hp)return;
  s.focusPoints=0;
  s.hp=Math.min(s.maxHp,s.hp+(s.artRank===2?2:1));
  s.mending=.65;
  if(s.artRank>=1)s.rest=0;
}

export function drawArts(s,segment){
  const healing=s.mending>0;
  if(!healing && !(s.cleave && s.swing))return;
  const t=healing?1-s.mending/.65:1-s.swing/.55;
  const r=healing?.48+.3*t:s.reach*Math.min(1,t/.4);
  const gold=[1.65,.71,.13],mint=[.22,1.52,1.04];
  const point=i=>{
    const a=i*Math.PI/24+t*3;
    const h=healing?.15+t*1.65+.08*Math.sin(3*a):.9+.11*Math.cos(a);
    return [s.x+r*Math.cos(a),h,s.z+r*Math.sin(a)];
  };
  for(let i=0;i<48;i++){
    if(i%12===11)continue;
    const width=.045*Math.sin(t*Math.PI)+.002;
    segment(point(i),point(i+1),width,width,healing?mint:gold);
  }
}
