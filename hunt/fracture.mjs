// Fixed world-space strips. Rendering and collisions share the locked axes.
const width=1.05,warning=1.25,burn=.65;
export function fracture(s){
  const angle=Math.atan2(s.x-s.boss.x,s.z-s.boss.z);
  const axes=[angle];
  if(s.boss.hp===1)axes.push(angle+Math.PI/2);
  s.rift={x:s.x,z:s.z,time:warning+burn,axes:axes.map(a=>[Math.cos(a),-Math.sin(a)])};
}
export function exposed(s){
  const r=s.rift;
  return !!r && r.axes.some(([x,z])=>Math.abs((s.x-r.x)*x+(s.z-r.z)*z)<width);
}
export function keeperCue(s){
  if(!s.rift)return '';
  if(!exposed(s))return 'Clear · Stay off the cracks';
  return s.rift.axes.length===2?'Final toll · Move diagonally':'Riven court · Sidestep';
}
export function drawRift(s,segment){
  const r=s.rift;
  if(!r)return;
  const live=r.time<=burn;
  const flame=[1.9,.26,.04],gold=[1.7,.92,.19];
  for(const [x,z] of r.axes){
    const lateral=r.x*x+r.z*z;
    const at=(d,u,h)=>[x*(lateral+u)-z*d,h,z*(lateral+u)+x*d];
    for(const k of [-1,1]){
      const u=k*width;
      segment(at(-12,u,.06),at(12,u,.06),.055,.055,live?flame:gold);
      const closing=u*Math.max(0,(r.time-burn)/warning);
      segment(at(-12,closing,.07),at(12,closing,.07),.038,.038,flame);
    }
    for(let i=-23;i<=23;i++){
      const d=i*.5;
      if(d*d+lateral*lateral>144)continue;
      if(live){
        const h=.68+.34*Math.sin(i*7+s.t*22);
        segment(at(d,0,0),at(d,.16,h),.51,.02,flame);
        segment(at(d,-.45,0),at(d,-.54,h*.67),.29,.01,gold);
      }else segment(at(d,-width,.04),at(d,width,.04),.019,.019,flame);
    }
  }
}
export function burning(s){
  return exposed(s) && s.rift.time<=burn;
}
