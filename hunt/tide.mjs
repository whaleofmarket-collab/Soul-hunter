import {impact} from './impact.mjs';

export function enterTide(s,duel=false){
  const ray=(x,z,time)=>({kind:'ray',x,z,hp:3,max:3,heading:Math.PI,state:'wait',time});
  Object.assign(s,{tide:true,stage:duel?'boss':'shoal',gate:null,x:0,z:8,yaw:0,pitch:.26,
    heading:0,hp:s.maxHp,guard:0,dash:0,rest:0,cooldown:0,swing:0,hurt:0,
    chain:0,chainTarget:null,impacts:[],seals:[],wave:null,reverse:false,
    boss:{x:0,z:0,hp:3,max:3,timer:2,open:0,action:0},
    pack:duel?[]:[ray(-3,2,.4),ray(5,-3,1.8)],
    checkpoint:{tide:true,duel,ward:s.ward}});
}

// A ray commits to a straight pass. Its heading locks before the dive.
export function rayTurn(s,w,dt,hurt){
  w.time=Math.max(0,w.time-dt);
  if(w.state==='hunt'){
    w.heading=Math.atan2(s.x-w.x,w.z-s.z);
    const d=Math.hypot(w.x-s.x,w.z-s.z);
    if(d>7){
      w.x+=Math.sin(w.heading)*dt*4;
      w.z-=Math.cos(w.heading)*dt*4;
    }else{
      w.state='warn';w.time=.95;
      w.travel=d+1.6;
    }
  }else if(w.state==='dive'){
    w.x+=Math.sin(w.heading)*dt*w.travel/.5;
    w.z-=Math.cos(w.heading)*dt*w.travel/.5;
    const k=Math.max(1,Math.hypot(w.x,w.z)/11.6);
    w.x/=k;w.z/=k;
    if(Math.hypot(s.x-w.x,s.z-w.z)<1.1)hurt(s);
    if(!w.time){w.state='stun';w.time=1.5;}
  }else if(!w.time){
    if(w.state==='warn'){w.state='dive';w.time=.5;}
    else w.state='hunt';
  }
}

export function tideTurn(s,dt,hurt){
  const b=s.boss;
  b.timer-=dt;
  if(!s.wave && b.timer<=0){
    s.wave={radius:0,speed:8-b.hp};
    b.timer=3.3;
  }
  if(!s.wave)return;
  const w=s.wave;
  w.radius+=w.speed*dt;
  if(w.radius>=Math.hypot(s.x,s.z)-.38){
    if(s.guard){
      s.guard=0;
      b.open=2.85;
      b.timer=3.4;
      impact(s,b,'reflect');
    }else hurt(s);
    s.wave=null;
  }
}

export function tideCue(s){
  if(s.stage==='passage')return 'Keeper fallen · Follow the cyan gate to Glass Shoal';
  if(!s.tide)return '';
  if(s.pack.length)return s.pack.some(w=>w.state==='warn')?'Glass Ray · Leave the red lane':'Glass Shoal · '+s.pack.length+' rays · J to strike';
  if(s.boss.open)return 'Tide Crown exposed · Close in and strike with J';
  const arrival=(s.wave?0:s.boss.timer)+(Math.hypot(s.x,s.z)-.38-(s.wave?.radius||0))/(8-s.boss.hp);
  if(arrival<.32)return 'Space now · Break the wave';
  if(arrival<1)return 'Wave incoming · Ready Space';
  return 'Tide Crown '+s.boss.hp+'/3 · Reflect the ring with Space';
}

const ice=[.31,1.2,1.6],blue=[.12,.28,.62],pearl=[1.55,1.38,.8],red=[1.8,.12,.08];
export function rayModel(s,w,segment,orb){
  const h=w.state==='stun'?.48:1.18+.14*Math.sin(5*s.t);
  const c=Math.cos(w.heading),d=Math.sin(w.heading);
  const at=(x,y,z)=>[w.x+x*c+z*d,y,w.z+x*d-z*c];
  segment(at(0,h,-1.6),at(0,h,.36),.02,.34,blue);
  orb(...at(0,h,.42),.2,w.state==='warn'?red:ice);
  for(const k of [-1,1]){
    for(let i=0;i<6;i++)segment(at(0,h,.39-i*.15),
      at(k*(1.55-.14*i),h+.32*Math.sin(s.t*7)-.05*i,-.24-i*.13),.125,.012,i?blue:ice);
    if(w.state==='warn')segment(at(k*1.1,.07,0),at(k*1.1,.07,w.travel),.045,.045,red);
  }
}
export function crown(s,segment,orb,ring){
  const b=s.boss,h=2+.16*Math.sin(s.t*3),open=b.open>0;
  orb(0,h,0,.65,open?ice:pearl);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6+s.t*.68;
    const p=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
    segment(p(.62,h-1),p(open?2.3:1.22,h+.45),.23,.12,blue);
    segment(p(open?2.3:1.22,h+.45),p(open?2.75:1.4,h+(i%2?1:1.85)),.14,.005,ice);
  }
  ring(0,h,0,1.6,s.t*.55,open?ice:pearl);
  if(!s.wave && b.timer<1 && !s.pack.length){
    orb(0,h+2.35,0,.12+.4*(1-b.timer),ice);
  }
  if(s.wave){
    const p=a=>[s.wave.radius*Math.sin(a),.18,s.wave.radius*Math.cos(a)];
    for(let i=0;i<64;i++)segment(p(i*Math.PI/32),p((i+1)*Math.PI/32),.095,.095,ice);
  }
}
