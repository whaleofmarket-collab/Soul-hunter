import {flank} from './pack.mjs';
import {gainFocus} from './arts.mjs';
import {rayPose} from './wings.mjs';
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
  // Blend on simulation time so render rate cannot change the dive timing.
  w.pose??={warn:0,dive:0,stun:0};
  const blend=1-Math.exp(-dt*(w.state==='dive'?24:12));
  for(const key of ['warn','dive','stun']){
    w.pose[key]+=(Number(w.state===key)-w.pose[key])*blend;
  }
  w.time=Math.max(0,w.time-dt);
  if(w.state==='hunt'){
    w.heading=Math.atan2(s.x-w.x,w.z-s.z);
    const d=Math.hypot(w.x-s.x,w.z-s.z);
    if(d>7){
      w.x+=Math.sin(w.heading)*dt*4;
      w.z-=Math.cos(w.heading)*dt*4;
    }else{
      if(flank(s,w,dt))return;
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
      gainFocus(s);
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
export function rayModel(s,w,segment,orb,membrane=false){
  const {at,wing}=rayPose(s,w);
  const glow=w.state==='warn'?red:ice;
  segment(at(0,0,-.96),at(0,0,.4),.075,.31,blue);
  orb(...at(0,0,.43),.19,glow);
  const tail=u=>at(.26*u*Math.sin(s.t*5-4*u),.14*u*Math.cos(4*s.t-5*u),-.78-u*1.58);
  for(let i=0;i<8;i++)segment(tail(i/8),tail((i+1)/8),.079-i*.009,.07-i*.009,i<6?blue:ice);
  for(const k of [-1,1]){
    segment(at(k*.16,.04,.32),at(k*.38,.24,.8),.094,.012,pearl);
    for(let j=0;j<=6;j++){
      if(membrane && j!==0 && j!==6)continue;
      const edge=j===0||j===6;
      for(let i=0;i<5;i++){
        const r=edge?.035:.14;
        segment(wing(k,i/5,j/6),wing(k,(i+1)/5,j/6),r*(1-.16*i),r*(1-.16*(i+1)),edge?glow:blue);
      }
    }
    if(w.state==='warn'){
      const lane=z=>[w.x+k*1.1*Math.cos(w.heading)+z*Math.sin(w.heading),.07,
        w.z+k*1.1*Math.sin(w.heading)-z*Math.cos(w.heading)];
      segment(lane(0),lane(w.travel),.045,.045,red);
    }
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
