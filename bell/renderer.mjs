import {lands,wind,sheltered} from './sim.mjs';

// Simulation state is read only. The renderer owns the surface and its resources.
export function createRenderer(canvas,{cache=true,atmosphere=null}={}){
  const c=canvas.getContext('2d');
const mint='#99ffdf', gold='#ffda91', red='#ff765d';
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
  function figure(s,id,x,y,h,dir,motion,lean=0){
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
  function bell(s,x,label,color,n){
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
  function memoryFx(s){
    // Marks orbit the hunter until consumed. Different shapes remain readable
    // when the two powers are stacked.
    const frost='#a9dcff';
    for(const dir of [-1,1]){
      if(dir<0 ? !s.wing : !s.fang)continue;
      c.save();
      const color=dir<0?frost:gold;
      c.translate(s.x+dir*31,291+5*Math.sin(5*s.t+dir));
      glow(0,0,23,color);
      c.fillStyle=color;
      c.rotate(dir*.45);
      if(dir<0){
        for(let i=0;i<3;i++){
          c.fillRect(-6+i*5,-9+i*3,3,14-i*2);
        }
      }else{
        c.beginPath();c.moveTo(-5,-7);c.lineTo(6,-7);
        c.lineTo(0,10);c.fill();
      }
      c.restore();
    }
    if(!s.echo)return;
    const {name,from,to,time}=s.echo;
    const progress=1-time/.38;
    const color=name==='Wing'?frost:gold;
    c.save();
    c.globalCompositeOperation='lighter';
    c.globalAlpha=1-progress;
    for(let i=0;i<3;i++){
      const bend=(i-1)*Math.sin(progress*Math.PI)*70;
      c.strokeStyle=color;
      c.lineWidth=i===1?4:1.5;
      c.beginPath();c.moveTo(from,334);
      c.quadraticCurveTo((from+to)/2,334+bend,to,334);
      c.stroke();
    }
    ring(to,334,15+progress*68,color);
    if(name==='Fusion')ring(to,334,10+progress*95,frost);
    c.restore();
  }

  function judgment(s){
    const beam=s.beam, b=s.boss;
    if(beam){
      const progress=1-beam.time/3;
      const x=beam.pillar+beam.dir*100;
      const safe=sheltered(s.x,beam);
      const wash=c.createLinearGradient(0,200,0,390);
      wash.addColorStop(0,'#31ffcb00');
      wash.addColorStop(1,safe?'#31ffcb99':'#31ffcb55');
      c.fillStyle=wash;c.fillRect(x-85,200,170,190);
      c.fillStyle=mint;c.fillRect(x-85,386,170,4);
      text(safe?'IN COVER':'SHELTER',x,254,16,mint);
      text('Judgment   '+beam.time.toFixed(1),480,170,22,gold,'Georgia');
      c.fillStyle='#ffaf6d';c.fillRect(360,181,240*progress,3);
      glow(b.x,205,60+progress*85,red);
      ring(b.x,205,62-22*progress,gold,progress);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4+s.t*2;
        c.save();c.translate(b.x,205);c.rotate(angle);
        c.fillStyle=gold;c.fillRect(72-30*progress,-2,18,4);c.restore();
      }
    }
    for(const x of s.pillars){
      const active=beam && beam.pillar===x;
      const top=active?202:248;
      glow(x,top+62,active?100:52,mint);
      c.save();c.translate(x,top);
      const h=390-top;
      for(const dir of [-1,1]){
        c.fillStyle=dir===1?'#25636d':'#80c6bd';
        c.strokeStyle=active?mint:'#a6e2d6';
        c.lineWidth=1;
        c.beginPath();c.moveTo(0,0);c.lineTo(dir*15,42);
        c.lineTo(dir*15,h);c.lineTo(0,h);c.closePath();c.fill();c.stroke();
      }
      for(let i=0;i<4;i++){
        c.fillStyle='#d3fff2';c.fillRect(-6,50+i*15,12,2);
      }
      c.restore();
    }
    if(s.debris){
      const {dir,pillar,time}=s.debris;
      const t=.72-time;
      c.save();c.globalAlpha=time/.72;
      if(t<.23){
        c.fillStyle=gold;c.fillRect(b.x,314,pillar-b.x,18);
        glow(pillar,320,220,gold);
      }
      for(let i=0;i<26;i++){
        const y=275+(i%6)*14-(150+i%7*39)*t+790*t*t;
        if(y>390)continue;
        c.save();c.translate(pillar+dir*(60+Math.sin(i*37)*300)*t,y);
        c.rotate(i+t*13);c.fillStyle=i%2?mint:gold;
        c.fillRect(-3,-8,6,16);c.restore();
      }
      c.restore();
    }
  }

  function paintLandscape(c,img){
    c.fillStyle='#163332';c.fillRect(0,0,960,540);
    if(img.naturalWidth)c.drawImage(img,0,0,960,540);
    const shade=c.createLinearGradient(0,0,0,540);
    shade.addColorStop(0,'#030a10f5');shade.addColorStop(.55,'#05101755');shade.addColorStop(1,'#02080bf8');
    c.fillStyle=shade;c.fillRect(0,0,960,540);
    c.fillStyle='#0c1618bc';c.fillRect(0,390,960,150);
    c.fillStyle='#d3eece66';c.fillRect(0,390,960,2);
  }

  // Reuse one arena-sized surface. Never cache the temporary loading frame.
  let layer=null, active=null;
  function draw(state){
    const s=state;
    const l=lands[s.level],img=images[s.level],b=s.boss;
    let rigged=false;
    if(cache && img.naturalWidth){
      if(active!==img){
        if(!layer){
          layer=document.createElement('canvas');
          layer.width=960;layer.height=540;
        }
        paintLandscape(layer.getContext('2d'),img);
        active=img;
      }
      const pass=atmosphere && atmosphere(layer,s);
      rigged=pass==='rig';
      if(pass)c.clearRect(0,0,960,540);
      else c.drawImage(layer,0,0);
    } else paintLandscape(c,img);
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
      bell(s,220,'MERCY',mint,s.marks[0]);bell(s,740,'WRATH',gold,s.marks[1]);
      const a=s.beast;
      if(a.state==='warn'){
        c.fillStyle='#ff594577';c.fillRect(a.x,380,a.target-a.x,10);
        text('LUNGE',a.x,287,16,red);
      }
      const leap=a.state==='leap';
      if(!rigged)figure(s,l.beast,a.x,390-(leap?42*Math.sin(Math.PI*a.time/.46):0),a.state==='stun'?40:68,a.dir,a.state==='hunt',leap?-.14:0);
      c.globalAlpha=1;
      for(const x of [120,840]){
        const active=x===s.caster;
        c.globalAlpha=active?1:.4;
        figure(s,l.caster,x,263+Math.sin(s.t*5+x)*9,74,x===120?1:-1,true);
        if(active && s.flank) text('FLANK',x,170,15,red);
        if(active) glow(x,334,Math.max(0,65-s.nextBolt*40),red);
        c.globalAlpha=1;
      }
    }else{
      if(s.level)judgment(s);
      text(l.title+'   ·   '+s.oath+'   ·   '+(s.beam?'Take cover':b.hp<=b.max/2?'Fury':'Reflect its fire'),480,68,19,gold);
      c.fillStyle='#22171a';c.fillRect(300,82,360,7);
      c.fillStyle=red;c.fillRect(300,82,360*b.hp/b.max,7);
      if(b.hp){
        const dir=b.x<s.x?1:-1;
        const keeper=rigged && !s.level;
        if(!keeper)glow(b.x,302,135,red);
        const cast=s.beam?1-s.beam.time/3:0;
        if(rigged && Math.abs(b.x-s.x)<80)c.globalAlpha=.5;
        if(!keeper)figure(s,'boss:'+l.boss,b.x,390-28*cast,195+4*Math.sin(s.t*3),dir,!s.beam,-s.flash*.6-.18*cast);
        c.globalAlpha=1;
        const fires=s.level && b.hp<=3 ? (s.pillars.length ? b.action===0 : b.action%2===1) : b.hp>b.max/2 || b.action%2===0;
        if(!s.beam && b.timer<.75 && fires)glow(b.x,334,90*(1-b.timer/.75),red);
      }
    }
    for(const p of s.pulses){
      c.fillStyle='#ff421f55';c.fillRect(p.x-p.radius,290,p.radius*2,102);
      c.fillStyle=red;c.fillRect(p.x-p.radius,382,p.radius*2*(1-p.time/1.1),8);
    }
    if(!rigged)glow(s.x,345,83,mint);
    if(s.hurt>0)c.globalAlpha=.65+.3*Math.cos(s.t*32);

    const model=rigged?'rig':'sprite';
    if(canvas.dataset.hunter!==model)canvas.dataset.hunter=model;
    if(!rigged)figure(s,'hunter',s.x,390,104,s.face,s.moving,s.guard?-.12:0);
    c.globalAlpha=1;
    memoryFx(s);
    if(s.guard) ring(s.x,336,62,mint);
    for(const v of s.bolts){
      const color=v.fused?gold:v.returned?mint:red;
      const y=v.returned && s.stage==='ritual'?222+Math.min(112,Math.abs(v.target-v.x)):334;
      glow(v.x,y,55,color);
      c.fillStyle=color;c.beginPath();c.arc(v.x,y,11,0,Math.PI*2);c.fill();
      ring(v.x,y,15,'#fff6dc');
    }
    if(s.notice>0)text(s.event,480,127,23,gold,'Georgia');
    text(s.cooldown?'Recovering':'✧  Reflect ready',480,424,17,s.cooldown?'#bbb':mint);
  }

  async function warm(){
    await Promise.all(images.map(img=>img.decode()));
    const ids=['hunter',...lands.flatMap(l=>[l.caster,l.beast,'boss:'+l.boss])];
    const deadline=performance.now()+60000;
    ids.forEach(id=>G.rig.actor(id));
    while(ids.some(id=>!G.rig.actor(id)[0].photo)){
      if(performance.now()>deadline)throw Error('Character sheets did not load');
      await new Promise(resolve=>setTimeout(resolve,50));
    }
  }
  return {draw,warm};
}
