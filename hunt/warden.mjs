import {pose} from '../bell/hunter.mjs';

const iron=[.12,.19,.24],ink=[.045,.07,.11],gold=[.92,.56,.21];
const silk=[.57,.045,.045],fire=[1.6,.54,.11],ice=[.23,1.48,1.37];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Local rig coordinates are right, up, forward in metres.
export function warden(s,segment){
  const {hip,shoulder,limbs}=pose(s);
  const sin=Math.sin(s.heading),cos=Math.cos(s.heading);
  const world=([x,y,z])=>[s.x+x*cos+z*sin,s.lift+y,s.z+x*sin-z*cos];
  const bone=(a,b,r,t,c)=>segment(world(a),world(b),r,t,c);
  const dash=Math.sin(Math.PI*s.dash/.16);
  const recoil=Math.sin(Math.PI*Math.max(0,s.hurt-1)/.3);
  const h=hip*.019,y=shoulder[1]*.019-.14*dash-.05*recoil;
  const z=shoulder[0]*.019+.21*dash-.13*recoil;
  const cut=s.swing?1-s.swing/.55:0;
  const direction=s.reverse?-1:1;
  const twist=s.cleave && cut?2*Math.PI*cut:direction*.56*Math.sin(2*Math.PI*cut);
  const chest=(x,dy,d)=>[x*Math.cos(twist)+d*Math.sin(twist),y+dy,z+d*Math.cos(twist)-x*Math.sin(twist)];
  bone([0,h,0],chest(0,0,0),.15,.235,iron);
  bone([0,h-.19,0],[0,h+.04,0],.22,.16,ink);
  bone([0,h,0],[0,h+.055,0],.19,.19,gold);
  // Hood, gorget and visor.
  bone(chest(0,.05,0),chest(0,.29,0),.207,.144,ink);
  bone(chest(0,.29,0),chest(0,.36,-.09),.145,.04,iron);
  bone(chest(-.105,.18,.14),chest(.105,.18,.14),.022,.022,ice);
  bone(chest(0,.01,0),chest(0,.105,0),.26,.215,silk);
  bone(chest(0,.08,0),chest(0,.096,0),.235,.23,gold);

  // The return cut reverses the blade. Both pass through centre at hit time.
  function blade(t,d){
    if(s.cleave && cut){
      const a=2*Math.PI*t;
      return [(.54+d)*Math.sin(a),y-.33,z+(.54+d)*Math.cos(a)];
    }
    const sweep=Math.sin(Math.PI*t);
    const a=.46*(1-sweep)+direction*1.62*Math.sin(Math.PI*(.4-t))*sweep;
    const pitch=-.39*(1-sweep)+direction*(.4-t)*1.7*sweep+s.guard*2;
    const reach=.26+.23*sweep+d*Math.cos(pitch);
    return [.36*(1-sweep)+reach*Math.sin(a),y-.33+d*Math.sin(pitch),z+reach*Math.cos(a)];
  }
  for(const {side:k,foot,knee} of limbs){
    const low=[k*.13,foot[1]*.019,foot[0]*.019];
    const mid=[k*.14,knee[1]*.019,knee[0]*.019];
    bone([k*.1,h,0],mid,.115,.09,ink);
    bone(mid,low,.11,.073,iron);
    bone(mid,mix(mid,low,.12),.12,.116,gold);
    bone(low,[low[0],low[1]-.016,low[2]+.16],.092,.075,ink);
    // Overlapping greaves and a fluted outer shoulder plate.
    for(const t of [.22,.52,.78]){
      bone(mix(mid,low,t),mix(mid,low,t+.065),.114-.03*t,.111-.03*t,gold);
    }
    bone(chest(k*.34,.02,-.08),chest(k*.46,.21,-.14),.078,.007,gold);
    bone(chest(k*.29,.06,-.12),chest(k*.34,.12,-.17),.041,.019,ice);
    bone(chest(k*.13,.19,-.09),chest(k*.09,.3,-.17),.023,.013,gold);
    const root=chest(k*.25,0,0);
    const hand=k===1?blade(cut,0):chest(-.36,-.42,.09+s.guard);
    const elbow=mix(root,hand,.5);
    elbow[0]+=k*.125;elbow[1]-=.12;elbow[2]-=.12;
    bone(root,elbow,.096,.073,ink);
    bone(elbow,hand,.101,.063,iron);
    bone(mix(elbow,hand,.78),hand,.082,.08,gold);
    bone(chest(k*.275,-.095,0),chest(k*.275,-.05,0),.177,.172,gold);
    bone(chest(k*.275,-.05,0),chest(k*.26,.106,0),.174,.099,iron);
    bone(chest(k*.26,.106,0),chest(k*.27,.138,0),.1,.048,gold);
  }
  // Pleated mantle anchored to the rotating shoulders.
  for(let i=-5;i<=5;i++){
    const u=i/5;
    let a=chest(.2*u,.025,-.18);
    for(let j=1;j<=6;j++){
      const v=j/6,wind=Math.sin(s.t*5-v*4+u)*.06;
      const b=[u*(.2+.13*v)+v*(wind+twist*.18),
        y+.025-v*(.95-.17*Math.abs(u)-.22*Number(s.moving)),
        z*(1-v)-.226-v*(.12+wind+(s.moving?.43:0))+.019*(i%2)];
      bone(a,b,.042,.044,Math.abs(i)===5||j===6?gold:i===0?fire:i%2?silk:[.38,.025,.04]);
      // Split gold chevrons follow the folds instead of floating above the cape.
      if(j===2+Math.abs(i)%5 && Math.abs(i)<4){
        const trim=p=>[p[0],p[1],p[2]-.042];
        bone(trim(a),trim(b),.016,.011,i===0?ice:gold);
      }
      a=b;
    }
  }
  const edge=s.reverse && s.swing?fire:ice;
  bone(blade(cut,-.21),blade(cut,.18),.034,.035,ink);
  bone(blade(cut,.11),blade(cut,.19),.115,.11,gold);
  bone(blade(cut,.19),blade(cut,1.57),.069,.046,edge);
  bone(blade(cut,1.57),blade(cut,1.8),.046,.002,edge);
  if(cut>.15 && cut<.73){
    for(let i=0;i<12;i++){
      const t=cut-i*.011;
      bone(blade(t,1.77),blade(t-.011,1.77),.048-i*.0038,.044-i*.0038,edge);
    }
  }
  return {position:world(chest(0,0,0)),yaw:s.heading+twist};
}
