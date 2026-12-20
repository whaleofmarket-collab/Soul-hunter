import {start,tick} from './sim.mjs';
import {loadCombat} from './combat.mjs';
import {createRenderer} from './renderer.mjs';

const output=document.querySelector('pre');
const frame=()=>new Promise(requestAnimationFrame);
const stride=new URLSearchParams(location.search).get('quick')==='1'?6:1;
const rounded=x=>Number(x.toFixed(4));

function record(level){
  const s=start(level),inputs=[];
  for(let i=0;i<5400;i++){
    const d=(s.beam?s.beam.pillar+s.beam.dir*100:295)-s.x;
    let move=Math.abs(d)>6?Math.sign(d):0;
    if(s.pulses.length){
      const x=s.pulses[0].x;
      move=Math.abs(x-s.x)<110?Math.sign(x-480)||1:0;
    }
    const guard=s.bolts.some(b=>!b.returned && Math.abs(b.x-s.x)<62) ||
      (s.stage==='ritual' && s.beast.state==='leap' && Math.abs(s.beast.x-s.x)<70);
    inputs.push([move,guard]);
    tick(s,move,guard);
    if(s.stage===(level?'won':'crossing'))return {level,inputs,end:JSON.stringify(s)};
  }
  throw Error('Replay failed');
}

async function measure(route,backend,renderer){
  const {level,inputs,end}=route,s=start(level),intervals=[];
  renderer.draw(s);
  await frame();
  let last=await frame(),sim=0,draw=0;
  for(let i=0;i<inputs.length;){
    if(document.hidden)throw Error('Tab hidden. Reload to restart.');
    const stop=Math.min(inputs.length,i+stride);
    const a=performance.now();
    while(i<stop){
      const [move,guard]=inputs[i++];
      tick(s,move,guard,backend);
    }
    const b=performance.now();
    renderer.draw(s);
    sim+=b-a;
    draw+=performance.now()-b;
    const now=await frame();
    intervals.push(now-last);
    last=now;
  }
  if(JSON.stringify(s)!==end)throw Error('Replay diverged');
  return {intervals,sim,draw};
}

async function run(){
  const rust=await loadCombat();
  if(!rust)throw Error('Rust unavailable. Serve over HTTP with WebAssembly enabled.');
  const canvas=document.querySelector('canvas');
  const direct=createRenderer(canvas,{cache:false}),cached=createRenderer(canvas,{cache:true});
  await Promise.all([direct.warm(),cached.warm()]);
  const routes=[record(0),record(1)];
  const cases=[['JS direct',null,direct],['Rust direct',rust,direct],
    ['Rust cached',rust,cached],['JS cached',null,cached]];
  const rows=cases.map(([name])=>({name,intervals:[],sim:0,draw:0}));
  for(const route of routes){
    for(const i of route.level?[3,2,1,0]:[0,1,2,3]){
      const [name,backend,renderer]=cases[i];
      output.textContent='Act '+(route.level+1)+' · '+name+' · '+stride+' ticks per frame';
      const r=await measure(route,backend,renderer);
      rows[i].intervals.push(...r.intervals);
      rows[i].sim+=r.sim;
      rows[i].draw+=r.draw;
    }
  }
  const ticks=routes.reduce((n,r)=>n+r.inputs.length,0);
  const results=rows.map(({name,intervals,sim,draw})=>{
    intervals.sort((a,b)=>a-b);
    const frames=intervals.length;
    return {name,frames,simUs:rounded(1000*sim/ticks),drawMs:rounded(draw/frames),
      p95Ms:rounded(intervals[Math.ceil(frames*.95)-1]),over25ms:intervals.filter(x=>x>25).length};
  });
  const report={stride,ticks,results};
  output.textContent=JSON.stringify(report,null,2);
  console.table(results);
  document.body.dataset.status='passed';
}
(new URLSearchParams(location.search).has('graphics') ? import('./compare.mjs').then(m=>m.compare()) : run()).catch(error=>{
  output.textContent=String(error);
  document.body.dataset.status='failed';
});
