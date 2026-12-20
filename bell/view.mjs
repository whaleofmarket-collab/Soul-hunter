import {createRenderer} from './renderer.mjs';
import {loadCombat} from './combat.mjs';
let combat=null;
loadCombat().then(backend=>{
  combat=backend;
  document.documentElement.dataset.combat=backend?'rust':'js';
});
import {start, tick, step} from './sim.mjs';
const $=q=>document.querySelector(q);
const surface=$('canvas');
surface.dataset.renderer='canvas';
let atmosphere=null;
if(new URLSearchParams(location.search).get('renderer')==='webgl2'){
  try {
    const {createAtmosphere}=await import('./atmosphere.mjs');
    atmosphere=createAtmosphere(surface);
  } catch(error){ console.warn('Using Canvas landscape',error); }
}
const {draw}=createRenderer(surface,{atmosphere});
let s=start(), running=false, parry=false, clock=0, last=0;
const held=new Set();
function menu(title,body,button){
  running=false;held.clear();parry=false;
  $('aside').hidden=false;$('h1').textContent=title;$('p').textContent=body;$('#go').textContent=button;
}
function play(){
  if(s.stage==='crossing')s=start(1,Math.min(5,s.hp+1));
  if(s.stage==='lost')s=start(s.level);
  if(s.stage==='won')s=start();
  $('aside').hidden=true;running=true;clock=0;
}
function pause(){
  if(running)menu('Paused','Reflect incoming orbs and lunges. Leave marked ground before it erupts.','Resume');
}
$('#go').onclick=play;
$('#pause').onclick=pause;
$('#guard').onpointerdown=()=>{parry=true};
for(const id of ['left','right']){
  const el=$('#'+id);
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);held.add(id)};
  el.onlostpointercapture=()=>held.delete(id);
}
addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(!running){if(e.code==='Enter' && document.activeElement.tagName!=='A'){e.preventDefault();play()};return}
  if(e.code==='Escape')pause();
  if(e.code==='Space'){e.preventDefault();parry=true}
  held.add(e.code);
});
addEventListener('keyup',e=>held.delete(e.code));
addEventListener('blur',pause);
function loop(now){
  clock+=Math.min(.1,(now-last)/1000);last=now;
  while(running && clock>=step){
    const dir=+(held.has('right')||held.has('KeyD')||held.has('ArrowRight'))-
      +(held.has('left')||held.has('KeyA')||held.has('ArrowLeft'));
    tick(s,dir,parry,combat);parry=false;clock-=step;
    if(s.stage==='lost')menu('The bells fall silent','Try reflecting just before contact.','Retry act');
    if(s.stage==='won')menu('The choir is free','The last bell cracks. The voices find their way home.','Hunt again');
    if(s.stage==='crossing')menu('Beyond the flood','Recover one heart. Guard to anchor against the salt wind. When the Saint rises, take shelter in the green light. Guard cannot stop Judgment.','Cross the dunes');
  }
  draw(s);requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
