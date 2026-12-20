// Display exactly the same recorded poses for each graphics configuration.
import {createAtmosphere} from './atmosphere.mjs';
import {createHunter} from './hunter.mjs';
import {createRenderer} from './renderer.mjs';
import {start,tick} from './sim.mjs';

function samples(){
  const frames=[];
  for(const level of [0,1]){
    const s=start(level);
    let boss=0,beam=0;
    for(let i=0;i<3600;i++){
      const delta=(s.beam?s.beam.pillar+100*s.beam.dir:295)-s.x;
      let move=Math.abs(delta)>6?Math.sign(delta):0;
      if(s.pulses.length){
        const x=s.pulses[0].x;
        move=Math.abs(x-s.x)<110?Math.sign(x-480)||1:0;
      }
      const guard=s.bolts.some(b=>!b.returned && Math.abs(b.x-s.x)<62) ||
        (s.stage==='ritual' && s.beast.state==='leap' && Math.abs(s.beast.x-s.x)<70);
      tick(s,move,guard);
      if(i<45 || (s.stage==='boss' && ++boss>110 && boss<=155) ||
          (s.beam && ++beam<=45))frames.push(structuredClone(s));
      if(['lost','crossing','won'].includes(s.stage))break;
    }
    if(s.stage!==(level?'won':'crossing'))throw Error('Replay failed');
  }
  return frames;
}

const frame=()=>new Promise(requestAnimationFrame);
export async function compare(){
  const canvas=document.querySelector('canvas'),out=document.querySelector('pre');
  const poses=samples(),report=[];
  for(const [mode,rig,adaptive] of [['canvas',false],['webgl2',false],['3d',false],['3d',true],['3d',true,true]]){
    const name=mode+(rig?' rig':' sprite')+(adaptive?' adaptive':'');
    out.textContent='Measuring '+name;
    canvas.parentElement.querySelectorAll('canvas:not([data-front])').forEach(el=>el.remove());
    canvas.dataset.renderer='canvas';
    const atmosphere=mode==='canvas'?null:createAtmosphere(canvas,mode==='3d',rig?createHunter:null,adaptive);
    const renderer=createRenderer(canvas,{atmosphere});
    await renderer.warm();
    const intervals=[];
    let cpu=0,previous=-1,last;
    for(const state of poses){
      if(document.hidden)throw Error('Tab hidden during comparison');
      if(previous!==state.level){
        previous=state.level;
        for(let i=0;i<6;i++){renderer.draw(state);last=await frame();}
      }
      const before=performance.now();
      renderer.draw(state);
      cpu+=performance.now()-before;
      const now=await frame();
      intervals.push(now-last);
      last=now;
      if(canvas.dataset.renderer!==mode || canvas.dataset.hunter!==(rig?'rig':'sprite')){
        throw Error(name+' unavailable or context lost');
      }
    }
    intervals.sort((a,b)=>a-b);
    const n=intervals.length;
    report.push({name,frames:n,finalWidth:canvas.parentElement.querySelector('canvas').width,drawMs:+(cpu/n).toFixed(3),
      medianMs:+intervals[Math.floor(n/2)].toFixed(2),p95Ms:+intervals[Math.ceil(.95*n)-1].toFixed(2),
      over25ms:intervals.filter(ms=>ms>25).length});
  }
  out.textContent=JSON.stringify(report,null,2);
  document.body.dataset.status='passed';
}
