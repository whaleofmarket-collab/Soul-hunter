// Slow frames lower the backing resolution. Require sustained headroom to
// restore it, so a busy fight cannot trigger a resize every few frames.
export function resolutionController(){
  const scales=[1,.8,2/3];
  let tier=0,frames=0,slow=0,stable=0;
  return elapsed=>{
    if(elapsed<=0 || elapsed>200){
      frames=slow=stable=0;
    }else{
      if(elapsed>25)slow++;
      if(++frames===48){
        if(slow>=14){
          tier=Math.min(tier+1,scales.length-1);
          stable=0;
        }else if(slow<=1 && tier>0){
          if(++stable===5){tier--;stable=0;}
        }else stable=0;
        frames=slow=0;
      }
    }
    return scales[tier];
  };
}
