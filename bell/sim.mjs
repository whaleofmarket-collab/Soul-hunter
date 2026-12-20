// Fixed-step encounter model. Coordinates are in a 960 × 540 arena.
export const step = 1 / 60;
const clamp = x => Math.max(38, Math.min(922, x));
const sign = x => x >= 0 ? 1 : -1;
export const lands = [
  {name:'The Drowned Choir', art:'woods', boss:'warden', title:'The Bell Keeper', beast:'wolf', caster:'crow'},
  {name:'The Salt Cathedral', art:'desert', boss:'dunereaper', title:'The Hollow Saint', beast:'hyena', caster:'vulture'}
];

export function start(level = 0, hp = 5) {
  return {
    level, hp, t:0, stage:'ritual', x:480, face:1, guard:0, cooldown:0, hurt:0,
    bolts:[], pulses:[], hits:0, oath:null, nextBolt:1.6,
    wing:false, fang:false, echo:null, flank:false,
    beast:{x:85, state:'hunt', time:2.6, dir:1}, caster:840,
    boss:{x:800, hp:4+level, max:4+level, timer:2, action:0},
    pillars:level ? [315,645] : [], beam:null, debris:null,
    event:'', notice:0, flash:0, moving:false, marks:[0,0]
  };
}

function tell(s, text) {
  s.event = text;
  s.notice = 1.15;
}

function damage(s) {
  if (s.hurt > 0) return;
  s.hp--;
  s.hurt = 1.3;
  tell(s,'Wounded');
  if (s.hp <= 0) s.stage = 'lost';
}

function cast(s, x, speed) {
  s.bolts.push({x, vx:sign(s.x-x)*speed, returned:false});
}

function hunt(s, dt) {
  const b = s.beast;
  b.time -= dt;
  if (b.state === 'hunt') {
    b.dir = sign(s.x-b.x);
    if (Math.abs(s.x-b.x)>195) b.x += b.dir*dt*105;
    if (b.time<=0) {
      b.state='warn';
      b.time=0.85;
      b.target=clamp(b.x+b.dir*350);
    }
  } else if (b.state === 'warn' && b.time<=0) {
    b.state='leap';
    b.time=0.46;
  } else if (b.state === 'leap') {
    b.x=clamp(b.x+b.dir*760*dt);
    if (Math.abs(b.x-s.x)<42) {
      if (s.guard>0) {
        b.state='stun';
        b.time=3;
        catchBeast(s);
      } else damage(s);
    }
    if (b.time<=0) { b.state='stun'; b.time=1.1; }
  } else if (b.state==='stun' && b.time<=0) {
    b.state='hunt';
    b.time=1.8;
  }
}

// A salt spire catches one blast. Only the lee side shields the hunter.
export function sheltered(x, beam) {
  const distance=(x-beam.pillar)*beam.dir;
  return distance>=15 && distance<=185;
}

function beginJudgment(s) {
  const dir=sign(480-s.boss.x);
  const pillar=dir===1 ? s.pillars[0] : s.pillars[s.pillars.length-1];
  s.beam={pillar,dir,time:3};
  s.bolts=[];
  s.pulses=[];
  tell(s,'Judgment · run into the green shelter');
}

function saintTurn(s, dt) {
  const b=s.boss;
  if (s.beam) {
    const beam=s.beam;
    beam.time-=dt;
    if (beam.time>0) return;
    const safe=sheltered(s.x,beam);
    s.pillars=s.pillars.filter(x=>x!==beam.pillar);
    s.debris={...beam,time:0.72};
    s.beam=null;
    if (safe) {
      s.cooldown=0;
      tell(s,'Sheltered · reflect the next orb');
    } else damage(s);
    b.timer=1.15;
    return;
  }
  b.timer-=dt;
  if (b.timer>0) return;
  if (s.pillars.length && b.action===1) {
    beginJudgment(s);
    return;
  }
  // With no cover left, alternate returnable shots and paired ground seals.
  if (!s.pillars.length && b.action%2===0) {
    s.pulses.push({x:s.x,time:1.1,radius:95},
      {x:clamp(s.x+sign(480-s.x)*185),time:1.1,radius:85});
    tell(s,'Escape both seals');
  } else cast(s,b.x,355);
  b.action++;
  b.timer=s.pillars.length ? 2.85 : 1.65;
}

function bossTurn(s, dt) {
  const b=s.boss;
  if (s.level && b.hp<=3) return saintTurn(s,dt);
  const rage=b.hp<=b.max/2;
  b.timer-=dt;
  if (b.timer>0) return;
  b.action++;
  b.timer=rage ? 1.55 : 2.25;
  if (rage && b.action%2===0) {
    s.pulses.push({x:s.x, time:1.1, radius:95});
    tell(s,'Move off the red ground');
  } else {
    cast(s,b.x, rage ? 355 : 285);
  }
}

function reflectHit(s, bolt) {
  if (s.stage==='ritual') {
    const i=bolt.target===220 ? 0 : 1;
    s.marks[i]++;
    s.hits++;
    tell(s,'Soul bound');
    if (s.hits===3) {
      s.oath=s.marks[0]>s.marks[1] ? 'Mercy' : 'Wrath';
      if (s.oath==='Mercy') s.hp=Math.min(5,s.hp+2);
      s.stage='boss';
      s.boss.x=s.x>480 ? 110 : 850;
      s.bolts=[];
      tell(s,s.oath==='Mercy' ? 'Mercy · restored health' : 'Wrath · double counter');
    }
  } else {
    const before=s.boss.hp;
    s.boss.hp=Math.max(0,s.boss.hp-(s.oath==='Wrath' ? 2 : 1)-(bolt.fused ? 1 : 0));
    s.flash=0.28;
    if (s.level && before>3 && s.boss.hp<=3) {
      s.boss.action=0;
      beginJudgment(s);
    }
    if (!s.boss.hp) {
      s.stage=s.level===lands.length-1 ? 'won' : 'crossing';
      s.bolts=[];
      s.pulses=[];
    }
  }
}

// Salt gusts alternate direction. Holding the guard anchors the hunter.
export function wind(s) {
  return s.level && !s.guard ? Math.sin(s.t*1.35)*54 : 0;
}

function catchBeast(s) {
  s.fang=true;
  tell(s,s.wing ? 'Fusion ready' : 'Fang acquired');
}

export function memoryName(s) {
  if (s.wing && s.fang) return 'Fusion';
  return s.wing ? 'Wing' : s.fang ? 'Fang' : 'Memory';
}

function returnTarget(s) {
  return s.stage==='boss' ? s.boss.x : (s.x<480 ? 220 : 740);
}

function release(s,move) {
  const name=memoryName(s);
  if (!s.wing && !s.fang) return;
  const from=s.x;
  if (s.wing) {
    // Capture only the closest live shot. A failed cast keeps both memories.
    let shot=null;
    for (const bolt of s.bolts) {
      if (!bolt.returned && (!shot || Math.abs(bolt.x-s.x)<Math.abs(shot.x-s.x))) shot=bolt;
    }
    if (!shot) { tell(s,'Wait for an incoming orb'); return; }
    shot.target=returnTarget(s);
    shot.returned=true;
    shot.fused=s.fang;
    shot.vx=sign(shot.target-shot.x)*660;
    s.echo={name,from,to:shot.x,time:0.38};
    if (s.stage==='ritual') {
      // The surviving sentry covers the side opposite the beast. Allow a full tell.
      s.caster=s.beast.x<s.x ? 840 : 120;
      s.nextBolt=Math.max(1.1,s.nextBolt);
      s.flank=true;
      if (s.fang) {
        s.beast.state='stun';
        s.beast.time=3;
      }
    }
  } else {
    const dest=clamp(s.x+(move || s.face)*205);
    if (Math.abs(dest-s.x)<10) { tell(s,'Turn away from the wall'); return; }
    s.x=dest;
    s.echo={name,from,to:dest,time:0.38};
  }
  s.wing=false;
  s.fang=false;
  tell(s,name+' released');
}

export function tick(s, move, parry, combat=null, useMemory=false) {
  if (!['ritual','boss'].includes(s.stage)) return;
  const dt=step;
  s.t+=dt;
  if (s.echo && (s.echo.time-=dt)<=0) s.echo=null;
  if (s.debris && (s.debris.time-=dt)<=0) s.debris=null;
  for (const k of ['guard','cooldown','hurt','notice','flash']) s[k]=Math.max(0,s[k]-dt);
  if (parry && !s.cooldown) {
    s.guard=0.34;
    s.cooldown=0.86;
  }
  s.moving=!!move;
  if (move) s.face=sign(move);
  else if (s.stage==='boss') s.face=sign(s.boss.x-s.x);
  if (useMemory) release(s,move);
  s.x=clamp(s.x+(move*260+wind(s))*dt);
  if (s.stage==='ritual') {
    if (combat) {
      const event=combat.hunt(s);
      if (event==='damage') damage(s);
      if (event==='stun') catchBeast(s);
    } else hunt(s,dt);
    if (s.stage==='lost') return;
    s.nextBolt-=dt;
    if (s.nextBolt<=0) {
      cast(s,s.caster,270+35*s.level);
      s.flank=false;
      s.caster=s.caster===840 ? 120 : 840;
      s.nextBolt=2.65-0.25*s.level;
    }
  } else bossTurn(s,dt);
  for (const p of s.pulses) {
    p.time-=dt;
    if (p.time<=0 && Math.abs(p.x-s.x)<p.radius) damage(s);
  }
  s.pulses=s.pulses.filter(p=>p.time>0);
  if (s.stage==='lost') return;
  for (let i=s.bolts.length-1;i>=0;i--) {
    const bolt=s.bolts[i];
    const target=bolt.returned ? bolt.target : returnTarget(s);
    const event=combat ? combat.bolt(s,bolt,target) : advanceBolt(s,bolt,target);
    if (event==='none') continue;
    if (event==='reflect') {
      bolt.returned=true;
      bolt.target=target;
      s.cooldown=0;
      if (s.stage==='ritual' && !s.wing) {
        s.wing=true;
        tell(s,s.fang ? 'Fusion ready' : 'Wing acquired');
      } else tell(s,'Reversal');
      continue;
    }
    s.bolts.splice(i,1);
    if (event==='arrive') {
      const stage=s.stage;
      reflectHit(s,bolt);
      if (s.stage!==stage || s.beam) return;
    } else if (event==='damage') {
      damage(s);
      if (s.stage==='lost') return;
    }
  }
}

function advanceBolt(s,bolt,target) {
  bolt.x+=bolt.vx*step;
  if (bolt.returned) return (bolt.x-target)*bolt.vx>=0 ? 'arrive' : 'none';
  if (Math.abs(bolt.x-s.x)<(s.guard ? 60 : 21)) {
    if (!s.guard) return 'damage';
    bolt.vx=sign(target-bolt.x)*660;
    return 'reflect';
  }
  return bolt.x<0 || bolt.x>960 ? 'expire' : 'none';
}
