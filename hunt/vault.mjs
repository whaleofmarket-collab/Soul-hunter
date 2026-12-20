import {rocks} from './terrain.mjs';

export function ledge(s){
  if(!s.grove || s.vault || s.rest || s.swing || s.guard)return null;
  return rocks.find(b=>{
    const x=b.x-s.x,z=b.z-s.z,d=Math.hypot(x,z);
    return d<=b.r+.95 && x*Math.sin(s.yaw)-z*Math.cos(s.yaw)>.6*d;
  });
}
export function beginVault(s){
  const b=ledge(s);
  if(!b)return;
  const dx=b.x-s.x,dz=b.z-s.z;
  const scale=1+(b.r+.55)/Math.hypot(dx,dz);
  s.vault={x:s.x,z:s.z,dx:dx*scale,dz:dz*scale,time:0};
  s.heading=Math.atan2(dx,-dz);
  s.rest=1.35;
}
export function advanceVault(s,dt){
  const v=s.vault;
  v.time+=dt;
  const t=Math.min(1,v.time/.62);
  s.x=v.x+v.dx*t;s.z=v.z+v.dz*t;
  s.lift=4*t*(1-t)*1.95;
  if(t===1)s.vault=null;
}
