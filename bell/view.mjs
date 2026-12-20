import {start, tick, step, lands, wind} from './sim.mjs';
const $=q=>document.querySelector(q);
const c=$('canvas').getContext('2d');
const mint='#99ffdf', gold='#ffda91', red='#ff765d';
let s=start(), running=false, parry=false, clock=0, last=0;
const held=new Set();
const images=lands.map(l=>{
  const img=new Image();
  img.src='assets/art/world_'+l.art+'.jpg';
  return img;
});
function text(str,x,y,size,color='#fffae6',font='system-ui'){
  c.font='600 '+size+'px '+font;
  c.fillStyle=color;
  c.textAlign='center';
  c.fillText(str,x,y);
}
function glow(x,y,r,color){
  c.save();
  c.globalCompositeOperation='lighter';
  c.drawImage(G.util.glow(color),x-r,y-r,r*2,r*2);
  c.restore();
}
function ring(x,y,r,color,fraction=1){
  c.strokeStyle=color;
  c.lineWidth=3;
  c.beginPath();
  c.arc(x,y,r,-Math.PI/2,Math.PI*(2*fraction-.5));
  c.stroke();
}
function figure(id,x,y,h,dir,motion,lean=0){
  const frames=G.rig.actor(id);
  const a=frames[motion ? Math.floor(s.t*10)%frames.length : 0];
  const w=h*a.w/a.h;
  c.save();
  c.translate(x,y);
  c.scale(dir,1);
  c.rotate(lean);
  c.drawImage(a.cv,-w/2,-h,w,h);
  c.restore();
}
function bell(x,label,color,n){
  c.save();
  c.translate(x,222);
  c.strokeStyle=color;
  c.lineWidth=1;
  c.beginPath();c.moveTo(0,-222);c.lineTo(0,-29);c.stroke();
  glow(0,0,85,color);
  c.rotate(Math.sin(s.t*2+x)*.1);
  c.fillStyle='#192327';
  c.beginPath();
  c.moveTo(-26,17);c.bezierCurveTo(-10,6,-25,-30,0,-30);
  c.bezierCurveTo(25,-30,10,6,26,17);c.closePath();c.fill();c.stroke();
  c.fillStyle=color;c.fillRect(-4,17,8,7);
  c.restore();
  text(label+'   '+n,x,172,17,color);
}
function draw(){
  const l=lands[s.level],img=images[s.level],b=s.boss;
  c.fillStyle='#163332';c.fillRect(0,0,960,540);
  if(img.naturalWidth)c.drawImage(img,0,0,960,540);
  const shade=c.createLinearGradient(0,0,0,540);
  shade.addColorStop(0,'#030a10f5');shade.addColorStop(.55,'#05101755');shade.addColorStop(1,'#02080bf8');
  c.fillStyle=shade;c.fillRect(0,0,960,540);
  c.fillStyle='#0c1618bc';c.fillRect(0,390,960,150);
  c.fillStyle='#d3eece66';c.fillRect(0,390,960,2);
  if(s.level){
    const gust=wind(s);
    c.fillStyle='#ffdb9988';
    for(let i=0;i<34;i++){
      const x=(i*127+250-190*Math.cos(s.t*1.35))%960;
      c.fillRect(x,355+i%14*3,gust*.75,1);
    }
    text('Salt wind  '+(s.guard?'· anchored':gust>0?'→':'←'),480,461,16,gold);
  }
  for(let i=0;i<60;i++){
    const x=(i*173+s.t*(s.level?65:12))%960;
    const y=390-((i*97+s.t*18)%315);
    c.fillStyle=s.level?'#ffc57499':'#abffdd88';c.fillRect(x,y,2,2);
  }
  text(l.name.toUpperCase(),480,35,22,gold,'Georgia');
  text('◆ '.repeat(s.hp)+'◇ '.repeat(5-s.hp),112,36,21,mint);
  text('ACT  '+(s.level+1)+' / 2',855,36,16,gold);
  if(s.stage==='ritual'){
    const left=s.x<480;
    c.fillStyle=left?'#60ffd523':'#ffb54d29';c.fillRect(left?0:480,390,480,45);
    text('Reflect three orbs   ·   '+(left?'Mercy heals 2':'Wrath doubles damage'),480,70,19,left?mint:gold);
    bell(220,'MERCY',mint,s.marks[0]);bell(740,'WRATH',gold,s.marks[1]);
    const a=s.beast;
    if(a.state==='warn'){
      c.fillStyle='#ff594577';c.fillRect(a.x,380,a.target-a.x,10);
      text('LUNGE',a.x,287,16,red);
    }
    const leap=a.state==='leap';
    figure(l.beast,a.x,390-(leap?42*Math.sin(Math.PI*a.time/.46):0),a.state==='stun'?40:68,a.dir,a.state==='hunt',leap?-.14:0);
    for(const x of [120,840]){
      const active=x===s.caster;
      c.globalAlpha=active?1:.4;
      figure(l.caster,x,263+Math.sin(s.t*5+x)*9,74,x===120?1:-1,true);
      if(active) glow(x,334,Math.max(0,65-s.nextBolt*40),red);
      c.globalAlpha=1;
    }
  }else{
    text(l.title+'   ·   '+s.oath+'   ·   '+(b.hp<=b.max/2?'Fury':'Reflect its fire'),480,68,19,gold);
    c.fillStyle='#22171a';c.fillRect(300,82,360,7);
    c.fillStyle=red;c.fillRect(300,82,360*b.hp/b.max,7);
    if(b.hp){
      const dir=b.x<s.x?1:-1;
      glow(b.x,302,135,red);
      figure('boss:'+l.boss,b.x,390,195+4*Math.sin(s.t*3),dir,true,-s.flash*.6);
      if(b.timer<.75 && (b.hp>b.max/2 || b.action%2===0))glow(b.x,334,90*(1-b.timer/.75),red);
    }
  }
  for(const p of s.pulses){
    c.fillStyle='#ff421f55';c.fillRect(p.x-p.radius,290,p.radius*2,102);
    c.fillStyle=red;c.fillRect(p.x-p.radius,382,p.radius*2*(1-p.time/1.1),8);
  }
  glow(s.x,345,83,mint);
  if(s.hurt>0)c.globalAlpha=.65+.3*Math.cos(s.t*32);
  figure('hunter',s.x,390,104,s.face,s.moving,s.guard?-.12:0);
  c.globalAlpha=1;
  if(s.guard) ring(s.x,336,62,mint);
  for(const v of s.bolts){
    const color=v.returned?mint:red;
    const y=v.returned && s.stage==='ritual'?222+Math.min(112,Math.abs(v.target-v.x)):334;
    glow(v.x,y,55,color);
    c.fillStyle=color;c.beginPath();c.arc(v.x,y,11,0,Math.PI*2);c.fill();
    ring(v.x,y,15,'#fff6dc');
  }
  if(s.notice>0)text(s.event,480,127,23,gold,'Georgia');
  text(s.cooldown?'Recovering':'✧  Reflect ready',480,424,17,s.cooldown?'#bbb':mint);
}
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
    tick(s,dir,parry);parry=false;clock-=step;
    if(s.stage==='lost')menu('The bells fall silent','Try reflecting just before contact.','Retry act');
    if(s.stage==='won')menu('The choir is free','The last bell cracks. The voices find their way home.','Hunt again');
    if(s.stage==='crossing')menu('Beyond the flood','Recover one heart. Guard to anchor against the salt wind. The Saint strikes two lanes at once.','Cross the dunes');
  }
  draw();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
