import {biteRadius,guardDuration,flank,howlRadius,howlTime} from './pack.mjs';
import {gainFocus,mend} from './arts.mjs';
import {enterTide,rayTurn,tideTurn} from './tide.mjs';
import {impact,advanceEffects,boom} from './impact.mjs';
import {fracture,burning} from './fracture.mjs';
import {castTime,marked} from './oracle.mjs';
import {closest} from './targets.mjs';
import {beginVault,advanceVault} from './vault.mjs';
import {clear,constrain,waypoint} from './terrain.mjs';
export const step=1/60;
export const radius=12;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function create(){
  return {
    stage:'seals',parry:0,focusPoints:0,artRank:0,mending:0,cleave:false,impacts:[],pull:0,t:0,x:0,z:8,yaw:0,pitch:.26,heading:0,level:0,
    checkpoint:null,lift:0,vault:null,pack:[],grove:false,gate:null,shrine:null,ward:false,chain:0,reverse:false,swing:0,maxHp:5,reach:2.45,damage:1,dashDelay:1.35,earned:0,hp:5,guard:0,cooldown:0,hurt:0,flash:0,moving:false,stride:0,
    dash:0,rest:0,dx:0,dz:0,echo:null,
    seals:[{x:0,z:3}],
    boss:{x:0,z:-5,hp:4,open:0,max:4,action:0,timer:1.75},
    bolts:[],pulses:[],rift:null
  };
}
export function camera(s){
  if(s.shot)return s.shot;
  // Orbit the shoulder away from the bite line without changing movement or aim.
  const blend=s.portrait||s.reducedMotion?0:(s.duelView??0);
  const orbit=blend*blend*(3-2*blend);
  const pitch=Math.min(1.35,s.pitch+.21*orbit), yaw=s.yaw+.99*orbit,arm=s.portrait?s.zoom:boom(s);
  const f=[Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
  const r=[Math.cos(yaw),0,Math.sin(yaw)];
  const u=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
  if(s.portrait)return {f,r,u,eye:[-f[0]*arm,s.focus-f[1]*arm,-f[2]*arm]};
  return {f,r,u,eye:[s.x+r[0]*.85-f[0]*arm,1.64-.48*orbit+s.lift*.46-f[1]*arm,s.z+r[2]*.85-f[2]*arm]};
}
export function look(s,dx,dy){
  s.yaw+=dx;
  s.pitch=Math.max(-.08,Math.min(.94,s.pitch+dy));
}
function hurt(s){
  if(s.hurt || s.dash || s.lift>.7)return;
  impact(s,s,s.ward?'ward':'hurt');
  if(s.ward)s.ward=false;
  else s.hp--;
  s.hurt=1.3;
  if(!s.hp)s.stage='lost';
}
export function closestWolf(s){
  return closest(s,s.pack);
}
function objective(s){
  if(s.pack.length)return closestWolf(s);
  if(s.gate)return s.gate;
  return closest(s,s.seals)||s.boss;
}
export function nearest(s){
  const target=objective(s);
  return s.grove?waypoint(s,target):target;
}
function wolf(x,z,delay=0){
  return {x,z,state:delay?'wait':'hunt',heading:Math.PI,time:delay,hp:3};
}
function crossGate(s){
  s.grove=!s.grove;
  s.duelView=0;s.fallen=null;
  Object.assign(s,{x:0,z:7,yaw:0,heading:0,pitch:.26,dash:0,swing:0,gate:null,shrine:null});
  if(s.grove){
    s.pack=[{...wolf(-3,1),kind:'alpha',hp:5,max:5},{...wolf(5,-3,1.35),kind:'oracle',hp:4,max:4}];
    s.seals=[{x:-13,z:-4},{x:14,z:-4}];
    s.shrine={x:-12,z:7};
  }else s.stage='boss';
  s.checkpoint={grove:s.grove,ward:s.ward};
}
export function retry(s){
  const next=create();
  if(s.checkpoint){
    if(s.checkpoint.tide){
      next.ward=s.checkpoint.ward;
      enterTide(next,s.checkpoint.duel);
      return next;
    }
    next.grove=!s.checkpoint.grove;
    next.ward=s.checkpoint.ward;
    next.seals=[];
    crossGate(next);
  }
  return next;
}
function recoil(s,w,force){
  if(w.kind==='oracle'||w.kind==='ray')return;
  const dx=w.x-s.x,dz=w.z-s.z,d=Math.hypot(dx,dz)||1;
  w.reaction={start:s.t,x:dx/d*force,z:dz/d*force,side:s.reverse?-1:1};
}
function enemyTurn(s,w){
  if(w.kind==='ray')return rayTurn(s,w,step,hurt);
  w.time=Math.max(0,w.time-step);
  if(w.state==='hunt'){
    if(s.vault)return;
    const goal=s.grove?waypoint(w,s):s;
    w.heading=Math.atan2(goal.x-w.x,w.z-goal.z);
    const d=distance(w,s);
    if(d>(w.kind==='oracle'?9:3.7) || goal!==s){
      w.x+=Math.sin(w.heading)*step*3.4;
      w.z-=Math.cos(w.heading)*step*3.4;
    }else{
      if(flank(s,w,step))return;
      if(w.kind==='oracle'){w.state='cast';w.time=castTime;}
      else {w.state='warn';w.time=.85;}
      w.tx=s.x;w.tz=s.z;
    }
  }else if(w.state==='cast'){
    if(w.time)return;
    const hit=marked(s,w) && clear(w,s);
    w.state='recover';w.time=1.45;
    if(hit && s.guard){
      w.state='stun';w.time=2.4;
      gainFocus(s);
      impact(s,w,'reflect');
      s.cooldown=0;s.echo={time:.38};
    }else if(hit)hurt(s);
  }else if(w.state==='leap'){
    const k=Math.min(1,step/(w.time+step));
    const offset=w.kind==='alpha'?1.65:.84;
    w.x+=(w.tx-offset*Math.sin(w.heading)-w.x)*k;
    w.z+=(w.tz+offset*Math.cos(w.heading)-w.z)*k;
    if(!w.time){
      // The marked circle is the bite zone. Keep the body behind the jaws.
      if(Math.hypot(s.x-w.tx,s.z-w.tz)<biteRadius && (!s.grove||clear(w,s))){
        if(s.guard && !s.dash && s.lift<=.7){
          w.state='stun';w.time=2;
          recoil(s,w,.42);
          s.guard=0;s.parry=.75;
          gainFocus(s);
          impact(s,w,'reflect');
          return;
        }
        hurt(s);
      }
      if(w.kind==='alpha'){
        w.state='howl';w.time=howlTime;
      }else {w.state='stun';w.time=1.25;}
    }
  }else if(w.state==='howl'){
    if(w.time)return;
    if(distance(s,w)<howlRadius && clear(w,s))hurt(s);
    w.state='stun';w.time=1.65;
  }else if(!w.time){
    if(w.state==='warn'){w.state='leap';w.time=.46;}
    else w.state='hunt';
  }
}
function hitEnemy(s,target){
  recoil(s,target,s.cleave?.55:.31);
  target.hp=Math.max(0,target.hp-s.damage-Number(s.reverse));
  if(target.hp && !s.reverse && !s.cleave){
    s.chain=.71;
    s.chainTarget=target;
  }
  target.state='stun';target.time=s.cleave?1.35:.78;
  if(!target.hp){
    if(target.reaction)s.fallen={...target,grove:s.grove};
    s.earned+=target.kind==='alpha'?8:4;
    s.pack.splice(s.pack.indexOf(target),1);
    if(!s.pack.length && s.tide){
      s.stage='boss';s.checkpoint={tide:true,duel:true,ward:s.ward};
    }else if(!s.pack.length && !s.seals.length)s.gate={x:0,z:0};
  }
}
function strike(s,input){
  const target=closestWolf(s)||s.boss;
  const follow=s.chain>0 && s.pack.includes(s.chainTarget);
  if(!follow)s.buffered=false;
  else if(input.cleave)s.buffered=true;
  if((input.attack || s.buffered) && !s.swing && !s.dash && !s.guard){
    s.cleave=s.buffered;
    s.buffered=false;
    s.reverse=!s.cleave && follow && s.chainTarget===target;
    s.chain=0;
    s.chainTarget=null;
    s.swing=.55;
    s.aim=distance(s,target)<3?Math.atan2(target.x-s.x,s.z-target.z):s.heading;
  }
  if(!s.swing)return;
  s.heading=s.aim;
  const before=s.swing;
  s.swing=Math.max(0,before-step);
  if(before<=.33 || s.swing>.33)return;
  if(s.cleave){
    // Snapshot the targets because each kill removes an entry from the pack.
    const victims=s.pack.filter(w=>distance(s,w)<=s.reach && (!s.grove||clear(s,w)));
    for(const w of victims){
      hitEnemy(s,w);
      impact(s,w,'return');
    }
    if(victims.length)gainFocus(s);
    return;
  }
  if(distance(s,target)>s.reach)return;
  if(s.grove && !clear(s,target))return;
  if((target.x-s.x)*Math.sin(s.aim)-(target.z-s.z)*Math.cos(s.aim)<-.05)return;
  if(s.pack.length){
    hitEnemy(s,target);
  }else if(s.boss.open){
    s.boss.open=0;
    damageBoss(s);
  }else return;
  gainFocus(s);
  impact(s,target,s.reverse?'return':'strike');
  s.echo={time:.38};
}
function damageBoss(s){
  const b=s.boss;
  b.hp--;
  if(!b.hp){victory(s);return;}
  if(s.tide)return;
  if(b.hp<=2){
    // Give each phase a clean opening without old projectiles or pulses.
    s.bolts=[];s.pulses=[];
    b.timer=2.15;
    b.action=b.hp===2?1:0;
    fracture(s);
  }
}
function victory(s){
  s.boss.open=0;
  s.earned+=s.tide?18:12;
  if(s.tide)s.stage='won';
  else {s.stage='passage';s.gate={x:0,z:0};}
  s.rift=null;s.bolts=[];s.pulses=[];
}
export function update(s,input){
  if(s.stage==='lost'||s.stage==='won')return;
  s.t+=step;
  if(s.fallen && (s.fallen.grove!==s.grove || s.t-s.fallen.reaction.start>=.7))s.fallen=null;
  const stationary=!input.forward && !input.side && !input.dodge && !s.dash && !s.vault;
  const close=stationary && (s.fallen || s.pack.some(w=>w.kind!=='ray' && w.kind!=='oracle' &&
    distance(s,w)<4.2 && ['warn','leap','stun','howl'].includes(w.state) &&
    (w.x-s.x)*Math.sin(s.yaw)-(w.z-s.z)*Math.cos(s.yaw)>.8*distance(s,w)));
  const view=s.duelView??0;
  s.duelView=close?Math.min(1,view+step*1.6):Math.max(0,view-step*(stationary?1.6:4));
  advanceEffects(s,step);
  for(const k of ['parry','mending','chain','guard','cooldown','hurt','flash','dash','rest'])s[k]=Math.max(0,s[k]-step);
  if(s.echo && (s.echo.time-=step)<=0)s.echo=null;
  if(input.mend)mend(s);
  if(input.vault)beginVault(s);
  if(s.vault){
    advanceVault(s,step);
    for(const w of s.pack){
      enemyTurn(s,w);
      constrain(w);
    }
    return;
  }
  const forward=input.forward||0,side=input.side||0;
  const length=Math.hypot(forward,side);
  const a=s.yaw+Math.atan2(side,forward);
  if(input.reflect && !s.cooldown){s.guard=guardDuration(s);s.cooldown=.82;}
  if(input.dodge && !s.rest){
    s.dx=Math.sin(a);s.dz=-Math.cos(a);
    s.dash=.16;s.rest=s.dashDelay;
  }
  s.moving=!!(length||s.dash);
  s.stride=s.moving?(s.stride+step)%.56:0;
  if(s.moving)s.heading=s.dash?Math.atan2(s.dx,-s.dz):a;
  else if(s.stage==='boss')s.heading=Math.atan2(s.boss.x-s.x,s.z-s.boss.z);
  else s.heading=s.yaw;
  if(s.moving){
    s.x+=step*(s.dash?s.dx*19:Math.sin(a)*5.5);
    s.z+=step*(s.dash?s.dz*19:-Math.cos(a)*5.5);
  }
  const b=s.boss,d=distance(s,b);
  if(!s.grove && b.hp && d<1.6){
    s.x=b.x+1.6*(s.x-b.x)/(d||1);
    s.z=b.z+1.6*(d?(s.z-b.z)/d:1);
  }
  if(s.grove)constrain(s);
  else{
    const scale=Math.max(1,Math.hypot(s.x,s.z)/radius);
    s.x/=scale;s.z/=scale;
  }
  b.open=Math.max(0,b.open-step);
  strike(s,input);
  if(s.stage==='won')return;
  if(s.stage==='passage'){
    if(distance(s,s.gate)<1.35)enterTide(s);
    return;
  }
  if(s.shrine && distance(s,s.shrine)<1.2){
    s.ward=true;s.shrine=null;
  }
  if(s.pack.length){
    for(const w of s.pack){
      enemyTurn(s,w);
      if(s.grove)constrain(w);
    }
    return;
  }
  if(s.stage==='seals'){
    if(s.gate){
      if(distance(s,s.gate)<1.35)crossGate(s);
    }else{
      s.seals=s.seals.filter(p=>distance(s,p)>1);
      if(!s.seals.length){
        if(s.grove)s.gate={x:0,z:-14};
        else s.pack.push(wolf(0,0));
      }
    }
    return;
  }
  if(s.tide)return tideTurn(s,step,hurt);
  if(s.rift){
    s.rift.time-=step;
    if(s.rift.time<=0)s.rift=null;
    else if(burning(s))hurt(s);
    if(!s.hp)return;
  }
  b.timer-=step;
  if(b.timer<=0){
    b.released=s.t;
    b.action++;
    b.timer=b.hp<=2?1.85:2.55;
    if(b.hp<=2 && b.action%4===0){fracture(s);b.timer=2.15;}
    else if(b.hp<=2 && b.action%2===0)s.pulses.push({x:s.x,z:s.z,time:1.1});
    else{
      const speed=(b.hp<=2?8:6.5)/distance(s,b);
      s.bolts.push({x:b.x,z:b.z,vx:(s.x-b.x)*speed,vz:(s.z-b.z)*speed,returned:false});
    }
  }
  for(const p of s.pulses){
    p.time-=step;
    if(p.time<=0 && distance(p,s)<2.6)hurt(s);
  }
  s.pulses=s.pulses.filter(p=>p.time>0);
  if(!s.hp)return;
  for(let i=s.bolts.length-1;i>=0;i--){
    const v=s.bolts[i];
    v.x+=v.vx*step;v.z+=v.vz*step;
    if(v.returned){
      if(distance(b,v)<.7){
        s.bolts.splice(i,1);
        impact(s,b,'reflect');
        s.flash=.28;
        b.open=1.65;
        damageBoss(s);
        return;
      }
    }else if(distance(s,v)<(s.guard?1.4:.54)){
      if(s.guard){
        const speed=14/Math.max(.001,distance(v,b));
        v.vx=(b.x-v.x)*speed;v.vz=(b.z-v.z)*speed;
        gainFocus(s);
        impact(s,v,'reflect');
        v.returned=true;s.cooldown=0;s.echo={time:.38};
      }else{
        hurt(s);s.bolts.splice(i,1);
        if(!s.hp)return;
      }
    }else if(Math.hypot(v.x,v.z)>15)s.bolts.splice(i,1);
  }
}
