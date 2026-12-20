import {camera} from './world.mjs';

export const scenes={
  court:['Sunken Court','Three seals bind the drowned city. The first still burns.'],
  grove:['Ember Grove','The last two seals lie among the ashes. A violet shrine shelters the lost.'],
  keeper:['The Bell Keeper','He rang the flood bell once. Send his fire back before he rings it again.'],
  shoal:['Glass Shoal','Beyond the broken bell, two sentries guard the source of the tide.'],
  crown:['The Tide Crown','Break its wave with Space. Strike the exposed heart with J.']
};
export const duration=4.2;
export function transition(previous,s){
  if(previous===s.stage)return null;
  if(s.stage==='boss')return s.tide?'crown':'keeper';
  if(s.stage==='shoal')return 'shoal';
  return null;
}
const ease=x=>x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;

// Keep a separate render state so no camera animation advances combat.
export function sceneFrame(s,id,elapsed){
  const progress=Math.min(1,Math.max(0,elapsed/duration));
  const settle=ease(Math.max(0,(progress-.61)/.39));
  const orbit=ease(Math.min(1,progress/.8));
  const home=camera(s);
  const boss=id==='keeper'||id==='crown';
  const focus=boss?s.boss:id==='court'?s.seals[0]:id==='grove'?s.shrine:{x:0,z:0};
  const bearing=Math.atan2(s.x-focus.x,s.z-focus.z);
  const angle=bearing+mix(-.59,.18,orbit);
  const distance=boss?mix(5.6,4.35,orbit):mix(9,6.7,orbit);
  const height=boss?mix(1.05,2.25,orbit):mix(5.5,2.5,orbit);
  const eye=[focus.x+distance*Math.sin(angle),height,focus.z+distance*Math.cos(angle)];
  const yaw=-angle;
  const delta=Math.atan2(Math.sin(s.yaw-yaw),Math.cos(s.yaw-yaw));
  const pitch=Math.atan2(height-(boss?1.87:1.1),distance);
  const view={...s,yaw:yaw+delta*settle,pitch:mix(pitch,s.pitch,settle)};
  const shot=camera(view);
  shot.eye=eye.map((v,i)=>mix(v,home.eye[i],settle));
  return {...s,shot,entrance:boss?progress:null};
}
