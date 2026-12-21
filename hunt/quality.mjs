const levels=[
  {name:'Performance',scale:.72,width:960,height:600,motes:24,shadows:false},
  {name:'Balanced',scale:1,width:1440,height:900,motes:72,shadows:true},
  {name:'High',scale:1.5,width:2560,height:1440,motes:120,shadows:true}
];
const choices=['performance','balanced','high'];
export function controller(){
  let mode,index,elapsed,frames,slow,fast;
  function reset(){
    elapsed=frames=slow=fast=0;
  }
  function select(value){
    mode=choices.includes(value)?value:'auto';
    index=mode==='auto'?1:choices.indexOf(mode);
    reset();
  }
  select('auto');
  return {
    select,reset,
    get mode(){return mode;},
    get level(){return levels[index];},
    size(w,h,dpr=1){
      const p=levels[index];
      const factor=Math.min(p.scale,Math.max(1,dpr),p.width/w,p.height/h);
      return [Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor))];
    },
    // Require sustained pressure. Upscaling takes longer to avoid oscillation.
    sample(ms){
      if(ms<=0||ms>1000)return;
      frames++;elapsed+=ms;
      if(elapsed<1000)return;
      const fps=1000*frames/elapsed;
      frames=elapsed=0;
      if(mode==='auto'){
        slow=fps<38?slow+1:0;
        fast=fps>56?fast+1:0;
        if(slow>=2 && index>0){index--;reset();}
        else if(fast>=6 && index<2){index++;reset();}
      }
      return Math.round(fps);
    }
  };
}
export const graphics=controller();
