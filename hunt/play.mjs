import {graphics} from './quality.mjs';
import {campaign,restore,record,modes,areas} from './campaign.mjs';
import {packCue} from './pack.mjs';
import {scenes,sceneFrame,transition,duration} from './scenes.mjs';
import {tideCue} from './tide.mjs';
import {soundtrack} from './audio.mjs';
import {keeperCue} from './fracture.mjs';
import {oracleCue} from './oracle.mjs';
import {gear,decode,buy,equip} from './forge.mjs';
import {ledge} from './vault.mjs';
import {rocks,rim} from './terrain.mjs';
import {create,update,step,look,nearest,distance,radius} from './world.mjs';
import {boot} from './babylon.mjs';
import {initTargets} from './targets.mjs';

const $=q=>document.querySelector(q);
let s=create(),active=false,mend=false,cleave=false,vault=false,attack=false,reflect=false,dodge=false,last=0,clock=0,drag=null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
motion.addEventListener('change',()=>{s.reducedMotion=motion.matches;});
let canvas=$('#scene');
const keys=new Set(),map=$('#map').getContext('2d');
const held=key=>Number(keys.has(key));
let draw;
const quality=$('#quality'),stats=$('#stats'),readout=$('#fps');
try{
  graphics.select(localStorage.getItem('hunt.quality'));
  stats.checked=localStorage.getItem('hunt.stats')==='1';
}catch{}
quality.value=graphics.mode;
function displaySettings(){
  readout.hidden=!stats.checked;
  readout.textContent='';
  $('#resolution').textContent=graphics.level.name+' · '+graphics.size(innerWidth,innerHeight,devicePixelRatio).join(' × ');
}
function applySettings(){
  if(graphics.mode!==quality.value)graphics.select(quality.value);
  try{
    localStorage.setItem('hunt.quality',graphics.mode);
    localStorage.setItem('hunt.stats',stats.checked?'1':'0');
  }catch{}
  displaySettings();
  draw?.(s);
}
quality.onchange=stats.onchange=applySettings;
addEventListener('resize',displaySettings);
displaySettings();
const slot='soul-hunter.ember.v1',forge=$('#forge');
let profile=decode(),resume=false,readonly=false,warning='',gainUntil=0;
try{profile=decode(localStorage.getItem(slot));}
catch{readonly=true;warning='Storage unavailable or unreadable. Session only.';}
const book=profile.campaign=campaign(profile);
const selector=$('#mode');
selector.value=book.mode;
const current=()=>book.slots[book.mode];
let selecting=true;
function showCampaign(){
  const row=book.slots[selector.value];
  $('#modeHint').textContent=modes[selector.value].hint;
  $('#record').textContent=areas[row.area]+' · '+row.deaths+' deaths · '+row.wins+' clears'+
    (row.best===null?'':' · Best finish: '+row.best+' deaths');
  $('#go').textContent=row.area?'Continue · '+areas[row.area]:row.wins?'Hunt again':'Begin hunt →';
}
selector.onchange=showCampaign;
function balances(){
  $('#saveStatus').textContent=warning;
  for(const el of document.querySelectorAll('.balance'))el.textContent='◆ '+profile.souls;
}
function save(){
  if(!readonly){
    try{localStorage.setItem(slot,JSON.stringify(profile));warning='';}
    catch{warning='Progress could not be saved. Session only.';}
  }
  balances();
}
function shop(){
  $('#items').replaceChildren(...gear.map(([name,...effects],i)=>{
    const rank=profile.ranks[i],price=[4,8][rank],btn=document.createElement('button');
    btn.disabled=!price||profile.souls<price;
    btn.innerHTML='<span>'+(price?price+' souls':'Mastered')+'</span>'+name+' · '+rank+'/2<em>'+effects[Math.min(rank,1)]+'</em>';
    btn.onclick=()=>{
      if(!buy(profile,i))return;
      equip(s,profile);save();shop();hud();
    };
    return btn;
  }));
  $('#notice').textContent=warning||'Purchases are permanent.';
}
function openForge(){
  resume=active;
  if(active)pause();
  shop();forge.showModal();
}
$('#bag').onclick=$('#smith').onclick=openForge;
$('#back').onclick=()=>forge.close();
forge.onclose=()=>{if(resume&&draw&&document.hasFocus())play();};
balances();
equip(s,profile);
const audio=soundtrack(),soundButton=$('#sound');
let muted=false;
try{muted=localStorage.getItem('hunt.muted')==='1';}catch{}
function soundSetting(){
  soundButton.textContent=muted?'Sound off · M':'Sound on · M';
  soundButton.setAttribute('aria-pressed',String(!muted));
  audio.setEnabled(!muted);
  if(active && !muted)audio.start(s);
}
soundButton.onclick=()=>{
  muted=!muted;
  try{localStorage.setItem('hunt.muted',muted?'1':'0');}catch{}
  soundSetting();
};
soundSetting();
let portrait=null;
function leavePortrait(){
  if(!portrait)return;
  portrait=null;drag=null;keys.clear();
  $('#portrait').hidden=true;
  $('aside').hidden=false;
  if(draw)draw(s);
  $('#inspect').focus();
}
function inspect(){
  if(!draw||forge.open)return;
  if(active)pause();
  portrait=create();
  Object.assign(portrait,{portrait:true,x:0,z:0,yaw:Math.PI-.46,pitch:.06,
    zoom:1.04,focus:1.43,seals:[]});
  portrait.boss.hp=0;
  $('aside').hidden=true;
  $('#portrait').hidden=false;
  model(0);
  $('#leave').focus();
}
function model(index){
  const names=['The Warden','Ash Wolf','Cinder Alpha','Bell Keeper'];
  portrait.previewBeast=index;
  portrait.demoCast=false;
  portrait.demoPose=0;
  portrait.moving=false;
  portrait.swing=0;
  $('#pose').hidden=!!index || motion.matches;
  $('#pose').textContent='Run';
  Object.assign(portrait.boss,{x:0,z:0,hp:index===3?4:0});
  portrait.pack=index && index!==3?[{x:0,z:0,heading:0,kind:index===2?'alpha':'wolf',state:'wait',time:0}]:[];
  portrait.zoom=index===3?5.15:index?3.25:1.04;
  portrait.focus=index===3?1.5:index?.69:1.43;
  portrait.yaw=index===3?Math.PI-.3:index?Math.PI-.98:Math.PI-.46;
  portrait.pitch=.06;
  $('#portrait span').textContent=names[index].toUpperCase();
  $('#nextModel').textContent=names[(index+1)%4]+' →';
  $('#zoom').textContent=index===3?'Cast':index?'Trot':'Full figure';
  $('#zoom').disabled=!!index && motion.matches;
}
$('#nextModel').onclick=()=>model((portrait.previewBeast+1)%4);
$('#pose').onclick=()=>{
  portrait.demoPose=(portrait.demoPose+1)%3;
  portrait.t=0;
  portrait.moving=portrait.demoPose===1;
  if(portrait.demoPose && portrait.zoom<2)$('#zoom').click();
  if(portrait.zoom>=2)portrait.zoom=portrait.demoPose===2?3.7:2.85;
  $('#pose').textContent=['Run','Strike','Stand'][portrait.demoPose];
};
$('#inspect').onclick=inspect;
$('#leave').onclick=leavePortrait;
$('#zoom').onclick=()=>{
  if(portrait.previewBeast===3){
    portrait.demoCast=!portrait.demoCast;
    portrait.t=0;
    $('#zoom').textContent=portrait.demoCast?'Stand':'Cast';
    return;
  }
  if(portrait.previewBeast){
    const w=portrait.pack[0];
    w.state=w.state==='hunt'?'wait':'hunt';
    $('#zoom').textContent=w.state==='hunt'?'Stand':'Trot';
    return;
  }
  const full=portrait.zoom<2;
  portrait.zoom=full?(portrait.demoPose===2?3.7:2.85):1.04;
  portrait.focus=full?.76:1.43;
  $('#zoom').textContent=full?'Close up':'Full figure';
};
let scene=null,opening=true;
function beginScene(id){
  if(!id||motion.matches)return;
  scene={id,start:performance.now()};
  keys.clear();drag=null;
  mend=cleave=vault=attack=reflect=dodge=false;
  $('#cinema h2').textContent=scenes[id][0];
  $('#cinema p').textContent=scenes[id][1];
  $('#cinema').hidden=false;
  audio.chime(id);
}
function finishScene(){
  if(!scene)return;
  scene=null;
  $('#cinema').hidden=true;
  clock=0;last=performance.now();
  if(draw){hud();draw(s);}
}
$('#skip').onclick=finishScene;
function menu(title,description,button){
  finishScene();
  active=false;audio.pause();
  keys.clear();
  mend=cleave=vault=attack=reflect=dodge=false;drag=null;
  $('aside').hidden=false;
  $('#campaign').hidden=!selecting;
  $('h1').textContent=title;
  $('#info').textContent=description;
  $('#go').textContent=button;
}
function pause(){
  if(active)menu('Paused','J strikes wolves. Gold marks seals, cyan marks gates and violet marks the shield shrine. Reflect red orbs just before impact. Move out of marked ground.','Resume');
}
function failure(){
  draw=null;leavePortrait();
  menu('3D unavailable','This mode needs WebGL2. Check hardware acceleration or choose Bellbound or Classic below.','Reload');
}
function play(){
  if($("#go").disabled)return;
  if(!draw){location.reload();return;}
  if(selecting||s.stage==='lost'){
    const fresh=selecting;
    if(fresh)book.mode=selector.value;
    s=restore(profile,book.mode);
    opening=fresh && !current().area;
    selecting=false;
    save();
  }
  s.reducedMotion=motion.matches;
  equip(s,profile);
  document.body.classList.remove("cover");
  audio.start(s);
  graphics.reset();
  active=true;clock=0;last=performance.now();
  if(opening){opening=false;beginScene('court');}
  $('aside').hidden=true;
}
$('#go').onclick=play;
$('#pause').onclick=pause;
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
addEventListener('keydown',e=>{
  if(!active && !portrait && [selector,quality,stats].includes(e.target))return;
  if(forge.open){
    if(e.code==='KeyB'&&!e.repeat)forge.close();
    return;
  }
  if(portrait){
    if(e.code==='Escape'||(e.code==='KeyP'&&!e.repeat))leavePortrait();
    else if(e.code.startsWith('Arrow')){e.preventDefault();keys.add(e.code);}
    return;
  }
  if(e.code==='KeyP'&&!e.repeat){inspect();return;}
  if(e.code==='KeyM'&&!e.repeat){soundButton.click();return;}
  if(scene){
    e.preventDefault();
    if(e.code==='Escape')pause();
    else if(!e.repeat && ['Space','Enter'].includes(e.code))finishScene();
    return;
  }
  if(e.code==='KeyB'&&!e.repeat){openForge();return;}
  if(!active){
    if(e.code==='Enter' && !document.activeElement.matches('a,summary,#smith,#sound,#inspect') && !e.repeat){e.preventDefault();play();}
    return;
  }
  if(e.code==='Escape'){pause();return;}
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  keys.add(e.code);
  if(e.code==='KeyE')vault=true;
  if(e.code==='KeyJ')attack=true;
  if(e.code==='KeyK')cleave=true;
  if(e.code==='KeyQ')mend=true;
  if(e.code==='Space')reflect=true;
  if(e.code.startsWith('Shift'))dodge=true;
  if(e.code==='KeyF'){
    const target=nearest(s);
    s.yaw=Math.atan2(target.x-s.x,s.z-target.z);
    s.pitch=.26;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
function pointers(){
canvas.onpointerdown=e=>{
  if((active&&!scene)||portrait){
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
};
canvas.onpointermove=e=>{
  if((active||portrait) && drag?.id===e.pointerId){
    look(portrait||s,(e.clientX-drag.x)*.006,(e.clientY-drag.y)*.005);
    drag.x=e.clientX;drag.y=e.clientY;
  }
};
canvas.onlostpointercapture=()=>{drag=null;};
}
function hud(){
  $('#life').textContent=s.hp+' / '+s.maxHp+(s.ward?' ◈':'');
  $('#health').max=s.maxHp;$('#health').value=s.hp;
  if(performance.now()>gainUntil)$('#gain').textContent='';
  const target=nearest(s);
  const foe=s.pack.includes(target)?target:s.stage==='boss'?s.boss:null;
  $('#enemy').hidden=!foe;
  if(foe){$('#enemy').max=foe.max||3;$('#enemy').value=foe.hp;}
  let text=s.stage==='seals'?(s.grove?'Ember Grove':'Sunken Court')+' · Seals '+((s.grove?3:1)-s.seals.length)+'/3  ·  '+Math.ceil(distance(s,target))+' m':
    (s.boss.hp>2?'Bell Keeper I · ':s.boss.hp===2?'Riven court II · ':'Final toll III · ')+s.boss.hp+'/4  ·  Reflect its fire';
  if(s.pulses.some(p=>distance(p,s)<2.6))text='Leave the red circle!';
  else if(s.bolts.some(b=>!b.returned && distance(s,b)<2.8))text='Reflect now · Space';
  if(s.gate)text=s.grove?'Return to Keeper · F'+(s.shrine?' / Violet shrine grants shield':''):'Enter Ember Grove · F';
  if(s.pack.length && s.pack.includes(target)){
    const cue=target.state==='warn'?'Dash or interrupt':distance(s,target)<s.reach?'Strike · J':'Close in · F to face';
    text=(target.kind==='alpha'?'Cinder Alpha ':'Ash Wolf ')+target.hp+'/'+(target.max||3)+' · '+cue;
  }else if(s.boss.open && !s.bolts.some(v=>!v.returned) && !s.pulses.length)text='Keeper exposed · J up close';
  if(s.grove && !s.pack.includes(target) && !s.seals.includes(target) && target!==s.gate)text='Follow white waypoint · F';
  if(foe?.kind==='oracle'){
    const action=distance(s,foe)<s.reach?'J · Strike':foe.state==='stun'?'Stunned · Close in':'F · Face';
    text='Thorn Oracle '+foe.hp+'/4 · '+action;
  }
  const focus=$('#focus');
  focus.textContent=s.mending?'Mending':s.focusPoints===3?'◆◆◆  Q · Mend':'◆'.repeat(s.focusPoints)+'◇'.repeat(3-s.focusPoints)+'  Focus';
  focus.classList.toggle('ready',s.focusPoints===3);
  if(ledge(s))text='E · Vault stone';
  const follow=s.chain>0 && s.pack.includes(s.chainTarget);
  const combo=follow?(s.buffered?'Cleave queued':s.swing?'K · Queue cleave':target===s.chainTarget?'J · Return   /   K · Cleave':'K · Cleave'):'';
  const danger=packCue(s)||oracleCue(s)||keeperCue(s)||(s.tide && s.pack.some(w=>w.state==='warn')?tideCue(s):'');
  $('#tip').textContent=danger||combo||tideCue(s)||text;
  $('#skills').textContent='Space · '+(s.cooldown?s.cooldown.toFixed(1):'Reflect')+
    '    /    Shift · '+(s.rest?s.rest.toFixed(1):'Dash');
  map.clearRect(0,0,252,252);
  map.save();
  map.translate(126,126);
  const unit=s.grove?5.7:9;
  function dot(x,z,r,color){
    map.beginPath();map.arc(x*unit,z*unit,r,0,Math.PI*2);map.fillStyle=color;map.fill();
  }
  dot(0,0,radius*9+4,'#a1f2de88');
  dot(0,0,radius*9,'#06131eec');
  map.rotate(-s.yaw);
  if(s.grove){
    map.beginPath();
    for(const [x,z] of rim)map.lineTo(x*unit,z*unit);
    map.closePath();map.strokeStyle='#ffae59';map.stroke();
    for(const b of rocks)dot(b.x,b.z,b.r*unit,'#a97b65');
    dot(target.x,target.z,4,'white');
  }
  if(!s.grove && s.boss.hp)dot(s.boss.x,s.boss.z,10,'#ff7461');
  if(s.gate)dot(s.gate.x,s.gate.z,12,'#66ffeb');
  if(s.shrine)dot(s.shrine.x,s.shrine.z,11,'#cc82ff');
  for(const w of s.pack)dot(w.x,w.z,w.kind==='alpha'?13:10,w.kind==='alpha'?'#ffae43':w.kind==='oracle'?'#d78aff':'#ff4324');
  for(const v of s.seals)dot(v.x,v.z,9,'#ffdb75');
  for(const v of s.bolts)dot(v.x,v.z,5,v.returned?'#80ffcc':'#ff6957');
  map.translate(s.x*unit,s.z*unit);map.rotate(s.yaw);
  map.beginPath();map.moveTo(0,-17);map.lineTo(-10,10);map.lineTo(10,10);
  map.fillStyle='#82ffda';map.fill();
  map.restore();
}
function frame(now){
  if(!draw)return;
  if(portrait){
    const dt=Math.min(.1,(now-last)/1000);
    if(!motion.matches)portrait.t+=dt;
    portrait.swing=portrait.demoPose===2?Math.max(0,.55-portrait.t%1.3):0;
    if(portrait.previewBeast===3)portrait.boss.timer=portrait.demoCast?Math.abs(1-portrait.t%2):1.75;
    look(portrait,(held('ArrowRight')-held('ArrowLeft'))*dt*1.7,(held('ArrowDown')-held('ArrowUp'))*dt);
    draw(portrait);
  }else if(scene){
    const elapsed=(now-scene.start)/1000;
    if(elapsed>=duration||motion.matches)finishScene();
    else draw(sceneFrame(s,scene.id,elapsed));
  }else if(active){
    const fps=graphics.sample(now-last);
    if(fps!==undefined){
      if(stats.checked)readout.textContent=fps+' FPS · '+graphics.size(innerWidth,innerHeight,devicePixelRatio).join(' × ');
      $('#resolution').textContent=graphics.level.name+' · '+graphics.size(innerWidth,innerHeight,devicePixelRatio).join(' × ');
    }
    clock+=Math.max(0,Math.min(.15,(now-last)/1000));
    while(clock>=step){
      look(s,(held('ArrowRight')-held('ArrowLeft'))*step*2.35,
        (held('ArrowDown')-held('ArrowUp'))*step*1.35);
      const before=s.earned,previous=s.stage,grove=s.grove,checkpoint=s.checkpoint;
      update(s,{side:held('KeyD')-held('KeyA'),forward:held('KeyW')-held('KeyS'),reflect,dodge,attack,vault,cleave,mend});
      audio.tick(s);
      mend=cleave=vault=attack=reflect=dodge=false;
      const changed=checkpoint!==s.checkpoint || (previous!==s.stage && ['won','lost','passage'].includes(s.stage));
      if(changed)record(current(),s);
      if(s.earned>before){
        profile.souls+=s.earned-before;
        gainUntil=performance.now()+2400;
        $('#gain').textContent='+'+(s.earned-before)+' SOULS';
      }
      if(changed || s.earned>before)save();
      clock-=step;
      beginScene(!grove && s.grove?'grove':transition(previous,s));
      if(scene)break;
      if(s.stage==='lost'||s.stage==='won'){
        const won=s.stage==='won';
        selecting=won;
        const title=won?'Curse broken':s.tide?'Lost beneath the tide':'The court falls silent';
        const hint=won?'The Keeper and Tide Crown have fallen. The Shoal is free.':
          s.tide?'Sidestep the rays. Reflect the expanding ring with Space, then strike the Crown with J.':
          'Strike wolves with J. Reflect orbs with Space. Dash out of red circles with Shift.';
        const cp=s.checkpoint;
        const area=cp?.tide?(cp.duel?'Tide Crown':'Glass Shoal'):cp?.grove?'Ember Grove':'Keeper';
        menu(title,hint,!won && cp?'Retry '+area:'Hunt again');
        if(won)showCampaign();
        break;
      }
    }
    hud();draw(s);
  }
  last=now;
  requestAnimationFrame(frame);
}
try{
  const [result,targets]=await Promise.all([boot(canvas,s,()=>draw?.(s)),initTargets()]);
  draw=result.draw;canvas=result.canvas;
  $('#backend').textContent=result.label+' · '+targets;
  canvas.addEventListener('webglcontextlost',failure);
  pointers();draw(s);hud();
  $('#inspect').disabled=false;
  selector.disabled=false;
  showCampaign();
  requestAnimationFrame(frame);
}catch(error){console.warn(error);failure();}
finally{$('#go').disabled=false;}
