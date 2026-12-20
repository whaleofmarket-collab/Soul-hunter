const colors={
  strike:[1.65,.83,.26],return:[1.9,.36,.065],reflect:[.21,1.65,1.4],
  ward:[1.25,.42,1.8],hurt:[1.55,.12,.08]
};
const duration=.36;

export function impact(s,point,kind){
  if(s.impacts.length===3)s.impacts.shift();
  s.impacts.push({x:point.x,z:point.z,y:point===s.boss?1.62:1.04,kind,start:s.t});
}
export function advanceEffects(s,dt){
  while(s.impacts.length && s.t-s.impacts[0].start>=duration)s.impacts.shift();
  const target=s.dash?1:s.moving?.25:0;
  s.pull+=(target-s.pull)*(1-Math.exp(-dt*(target>s.pull?14:7)));
}

// Camera motion changes distance only. Look angles and attack aim stay fixed.
export function boom(s){
  if(s.reducedMotion)return 4.4;
  const last=s.impacts.at(-1);
  const t=last?Math.min(1,(s.t-last.start)/duration):0;
  const kick=last?.kind==='hurt'?.28:-.2;
  return 4.4+s.pull*.56+kick*Math.sin(t*Math.PI)*(1-t);
}

export function sparks(s,segment){
  for(const event of s.impacts){
    const t=(s.t-event.start)/duration;
    const size=.052*(1-t),color=colors[event.kind];
    const count=s.reducedMotion?6:18;
    for(let i=0;i<count;i++){
      const angle=i*2.4,scale=(s.reducedMotion?.22:1.26)*(.65+.45*Math.sin(i*23)**2);
      const at=q=>{
        const d=scale*(.18+q*(1.55-.55*q));
        return [event.x+Math.cos(angle)*d,event.y+d*Math.sin(i*17)*.8-.48*q*q,event.z+Math.sin(angle)*d];
      };
      segment(at(t),at(t+.36*(1-t)),size,.001,color);
    }
  }
}
