import {create,update,step,look,nearest,distance,radius} from './world.mjs';
import {renderer} from './render.mjs';

const $=q=>document.querySelector(q);
let s=create(),active=false,attack=false,reflect=false,dodge=false,last=0,clock=0,drag=null;
const keys=new Set(),canvas=$('#scene'),map=$('#map').getContext('2d');
const held=key=>Number(keys.has(key));
let draw;
function menu(title,description,button){
  active=false;
  keys.clear();
  attack=reflect=dodge=false;drag=null;
  $('aside').hidden=false;
  $('h1').textContent=title;
  $('#info').textContent=description;
  $('#go').textContent=button;
}
function pause(){
  if(active)menu('Paused','J strikes the wolf. Find gold seals on the map. Reflect red orbs just before impact. Move out of marked ground.','Resume');
}
function failure(){
  draw=null;
  menu('3D unavailable','This mode needs WebGL2. Check hardware acceleration or choose Bellbound or Classic below.','Reload');
}
function play(){
  if(!draw){location.reload();return;}
  if(s.stage==='lost'||s.stage==='won')s=create();
  active=true;clock=0;last=performance.now();
  $('aside').hidden=true;
}
$('#go').onclick=play;
$('#pause').onclick=pause;
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
addEventListener('keydown',e=>{
  if(!active){
    if(e.code==='Enter' && document.activeElement.tagName!=='A' && !e.repeat){e.preventDefault();play();}
    return;
  }
  if(e.code==='Escape'){pause();return;}
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  keys.add(e.code);
  if(e.code==='KeyJ')attack=true;
  if(e.code==='Space')reflect=true;
  if(e.code.startsWith('Shift'))dodge=true;
  if(e.code==='KeyF'){
    const target=nearest(s);
    s.yaw=Math.atan2(target.x-s.x,s.z-target.z);
    s.pitch=.26;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
canvas.onpointerdown=e=>{
  if(active){
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
};
canvas.onpointermove=e=>{
  if(active && drag?.id===e.pointerId){
    look(s,(e.clientX-drag.x)*.006,(e.clientY-drag.y)*.005);
    drag.x=e.clientX;drag.y=e.clientY;
  }
};
canvas.onlostpointercapture=()=>{drag=null;};
function hud(){
  $('#life').textContent='◆'.repeat(s.hp)+'◇'.repeat(5-s.hp);
  const target=nearest(s);
  let text=s.stage==='seals'?'Seals  '+(3-s.seals.length)+'/3  ·  '+Math.ceil(distance(s,target))+' m':
    'Bell Keeper  '+s.boss.hp+'/4  ·  Reflect its fire';
  if(s.pulses.some(p=>distance(p,s)<2.6))text='Leave the red circle!';
  else if(s.bolts.some(b=>!b.returned && distance(s,b)<2.8))text='Reflect now · Space';
  if(s.beast){
    const cue=s.beast.state==='warn'?'Dash or interrupt':distance(s,s.beast)<2.45?'Strike · J':'Close in · F to face';
    text='Ash Wolf '+s.beast.hp+'/3 · '+cue;
  }else if(s.boss.open && !s.bolts.some(v=>!v.returned) && !s.pulses.length)text='Keeper exposed · J up close';
  $('#tip').textContent=text;
  $('#skills').textContent='Space · '+(s.cooldown?s.cooldown.toFixed(1):'Reflect')+
    '    /    Shift · '+(s.rest?s.rest.toFixed(1):'Dash');
  map.clearRect(0,0,252,252);
  map.save();
  map.translate(126,126);
  function dot(x,z,r,color){
    map.beginPath();map.arc(x*9,z*9,r,0,Math.PI*2);map.fillStyle=color;map.fill();
  }
  dot(0,0,radius*9+4,'#a1f2de88');
  dot(0,0,radius*9,'#06131eec');
  map.rotate(-s.yaw);
  dot(s.boss.x,s.boss.z,10,'#ff7461');
  if(s.beast)dot(s.beast.x,s.beast.z,10,'#ff4324');
  for(const v of s.seals)dot(v.x,v.z,9,'#ffdb75');
  for(const v of s.bolts)dot(v.x,v.z,5,v.returned?'#80ffcc':'#ff6957');
  map.translate(s.x*9,s.z*9);map.rotate(s.yaw);
  map.beginPath();map.moveTo(0,-17);map.lineTo(-10,10);map.lineTo(10,10);
  map.fillStyle='#82ffda';map.fill();
  map.restore();
}
function frame(now){
  if(!draw)return;
  if(active){
    clock+=Math.max(0,Math.min(.15,(now-last)/1000));
    while(clock>=step){
      look(s,(held('ArrowRight')-held('ArrowLeft'))*step*2.35,
        (held('ArrowDown')-held('ArrowUp'))*step*1.35);
      update(s,{side:held('KeyD')-held('KeyA'),forward:held('KeyW')-held('KeyS'),reflect,dodge,attack});
      attack=reflect=dodge=false;
      clock-=step;
      if(s.stage==='lost'||s.stage==='won'){
        const won=s.stage==='won';
        menu(won?'Curse broken':'The court falls silent',won?'The three seals are free. The Keeper has fallen.':'Press Space as the orb approaches. Dash out of red circles with Shift.','Hunt again');
        break;
      }
    }
    hud();draw(s);
  }
  last=now;
  requestAnimationFrame(frame);
}
canvas.addEventListener('webglcontextlost',failure);
try{
  draw=renderer(canvas,()=>draw?.(s));
  draw(s);hud();
  requestAnimationFrame(frame);
}catch(error){console.warn(error);failure();}
