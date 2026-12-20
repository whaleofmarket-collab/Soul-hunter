import {clear} from './terrain.mjs';

export const howlRadius=3.35,howlTime=1.05;
export function attacking(w){
  return ['cast','warn','leap','dive','howl'].includes(w.state);
}

// Once a partner commits, circle away from its approach instead of stacking
// a second warning. Recheck the arena boundary and cover before moving.
export function flank(s,w,dt){
  const partner=s.pack.find(other=>other!==w && attacking(other));
  if(!partner)return false;
  const x=w.x-s.x,z=w.z-s.z;
  const radius=Math.hypot(x,z);
  if(radius<.1)return true;
  const dx=partner.x-s.x,dz=partner.z-s.z;
  if(x*dx+z*dz<-.96*radius*Math.hypot(dx,dz))return true;
  const side=Math.sign(x*dz-z*dx)||1;
  const turn=side*dt*(w.kind==='ray'?3.2:2.1)/radius;
  const p={x:s.x+x*Math.cos(turn)+z*Math.sin(turn),
    z:s.z+z*Math.cos(turn)-x*Math.sin(turn)};
  if(s.grove?clear(w,p)&&clear(p,s):Math.hypot(p.x,p.z)<11.6){
    w.x=p.x;w.z=p.z;
    w.heading=Math.atan2(s.x-w.x,w.z-s.z);
  }
  return true;
}

export function packCue(s){
  const alpha=s.pack.find(w=>w.kind==='alpha');
  if(alpha?.state==='howl')return 'Cinder Alpha · Interrupt with J or leave the gold ring';
  if(alpha?.state==='warn')return 'Cinder Alpha · Dodge the leap or strike now';
  return '';
}

export function howlRing(w,segment){
  for(const r of [howlRadius,howlRadius*(1-w.time/howlTime)]){
    if(r<=.001)continue;
    const at=i=>[w.x+r*Math.sin(i*Math.PI/24),.08,w.z+r*Math.cos(i*Math.PI/24)];
    for(let i=0;i<48;i++)segment(at(i),at(i+1),.049,.049,r===howlRadius?[1.65,.85,.1]:[1.9,.18,.04]);
  }
}
