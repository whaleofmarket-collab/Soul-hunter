export const castTime=1.15,blastRadius=1.9;
export function marked(s,w){
  return w.state==='cast' && Math.hypot(s.x-w.tx,s.z-w.tz)<blastRadius;
}
export function oracleCue(s){
  const w=s.pack.find(w=>marked(s,w));
  if(!w)return '';
  if(w.time<=.32 && !s.cooldown)return 'Space now · Reflect the hex';
  return s.guard>=w.time?'Hex guarded':'Hex · Leave the violet circle';
}

export function oracleModel(s,w,segment,orb){
  const violet=[1.33,.32,2],gold=[1.45,.83,.3],night=[.16,.09,.26],mint=[.3,1.5,1.25];
  const casting=w.state==='cast',stunned=w.state==='stun';
  const h=1.3+.1*Math.sin(s.t*3)-(stunned?.55:0);
  const c=Math.cos(w.heading),d=Math.sin(w.heading);
  const at=(x,y,z=0)=>[w.x+x*c+z*d,h+y,w.z+x*d-z*c];
  const glow=stunned?mint:casting?gold:violet;
  segment(at(0,-.52),at(0,.24),.18,.38,night);
  segment(at(0,.24),at(0,.33),.4,.31,gold);
  segment(at(0,.33),at(0,.81),.31,.1,night);
  orb(...at(0,.5,.21),.12,glow);
  for(const k of [-1,1]){
    const tip=at(.8*k,casting?.68:-.24,.22);
    segment(at(.23*k,.22),tip,.17,.07,night);
    orb(...tip,.14,glow);
    segment(at(.15*k,.61),at(.42*k,.85),.11,.07,gold);
    segment(at(.42*k,.85),at(.46*k,1.23),.07,.004,gold);
    segment(at(.4*k,.85),at(.66*k,1),.05,.003,gold);
  }
  for(let i=0;i<9;i++){
    const a=2*Math.PI*i/9+s.t*.8;
    segment(at(.23*Math.cos(a),-.2,.23*Math.sin(a)),
      at(.5*Math.cos(a),-.95+.12*Math.sin(a*3),.5*Math.sin(a)),.12,.01,i%3?night:glow);
  }
  if(!casting)return;
  // The inner ring closes on the locked point at impact.
  for(const r of [blastRadius,blastRadius*w.time/castTime]){
    const point=i=>[w.tx+r*Math.cos(i*Math.PI/16),.075,w.tz+r*Math.sin(i*Math.PI/16)];
    for(let i=0;i<32;i++)segment(point(i),point(i+1),.05,.05,r===blastRadius?violet:gold);
  }
  orb(w.tx,.14,w.tz,.11,violet);
}
