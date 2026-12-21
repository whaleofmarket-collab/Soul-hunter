import {biteRadius,canParry,howlRing} from './pack.mjs';
import {drawArts} from './arts.mjs';
import {rayModel,crown} from './tide.mjs';
import {sparks} from './impact.mjs';
import {drawRift} from './fracture.mjs';
import {oracleModel} from './oracle.mjs';
import {warden} from './warden.mjs';
import {rim,rocks} from './terrain.mjs';
import {buildBones} from '../bell/hunter.mjs';

export function geometry(detailed=false,models={}){
  const data=new Float32Array(1800*12),bones=new Float32Array(64*12);
  let count=0;
  function segment(a,b,r,t,color,width=1){
    const offset=count++*12;
    data.set(a,offset);data[offset+3]=r;data.set(b,offset+4);data[offset+7]=t;
    data.set(color,offset+8);data[offset+11]=width;
  }
  const stone=[.15,.21,.23],slate=[.085,.116,.14],brass=[.64,.42,.18];
  const amber=[1.5,.75,.19],cyan=[.24,1.3,1.08],red=[1.6,.18,.05];
  // The colonnade is outside the maximum camera orbit.
  const polar=(a,r,y)=>[Math.sin(a)*r,y,-Math.cos(a)*r];
  for(let i=0;i<24;i++){
    const angle=(i+.5)*Math.PI/12;
    const pos=y=>polar(angle,18,y);
    const h=i%5===0?3.5:7;
    if(models.arch)continue;
    segment(pos(0),pos(h),.73,.54,stone);
    for(const y of [.12,.65,h-.6,h-.25])segment(pos(y),pos(y+.23),.92,.92,slate);
    segment(pos(h-1),pos(h-.91),.69,.69,brass);
    segment(pos(2),pos(2.08),.75,.75,cyan);
    if(i%5 && (i+1)%5 && i!==23){
      const arch=j=>polar(angle+j*Math.PI/96,18,h+Math.sin(j*Math.PI/8)*2.1);
      for(let j=0;j<8;j++)segment(arch(j),arch(j+1),.43,.43,stone);
    }
    const p=(y,r=24)=>polar(angle,r,y);
    segment(p(0),p(9+6*Math.cos(angle*5)),3,.2,slate);
  }
  for(let i=0;!detailed && i<145;i++){
    const a=i*2.4,r=12.8+1.9*Math.sin(i)**2;
    segment(polar(a,r,0),polar(a,r+.25,.13+.48*Math.sin(i*37)**2),.42,.09,slate);
  }
  function ridges(){
    // Two staggered silhouettes hide the ground plane's far edge.
    for(let i=0;i<96;i++){
      const a=i*Math.PI/48,r=i%2?38:46;
      const h=3+3*Math.sin(a*4)**2+5*Math.sin(i*18.7)**2;
      segment(polar(a,r,-2),polar(a+.05*Math.sin(i),r,h),6.4,.22,slate);
    }
  }
  ridges();
  // Keep the forest in its own instance range so only one landscape draws.
  const court=data.slice(0,count*12);
  count=0;
  for(let i=0;i<52;i++){
    const a=i*2.4,r=25+6*Math.sin(i)**2,h=5+5*Math.cos(i*17)**2;
    const wood=[.18,.075,.04],leaf=i%2?[.85,.19,.035]:[.48,.06,.02];
    const tree=(y,dr=0)=>polar(a,r+dr,y);
    segment(tree(0),tree(h,1),.68,.16,wood);
    for(let j=0;j<4;j++){
      const end=polar(a+.14*Math.cos(j*2+i),r+1+Math.sin(j)*1.6,h-j*.72);
      segment(tree(h*.45,.45),end,.22,.07,wood);
      segment(end,[end[0],end[1]+1.6,end[2]],2.25,.25,leaf);
    }
    segment(tree(0),tree(.7+i%4*.43),1.3,.32,slate);
    for(let j=0;j<2;j++){
      const bush=polar(a+j*.06,r-2,0);
      segment(bush,[bush[0]+.4,.9+1.4*Math.sin(i+j)**2,bush[2]],1.45,.19,j?wood:leaf);
    }
  }
  for(const [i,[x,z]] of rim.entries()){
    const [u,v]=rim[(i+1)%rim.length];
    segment([x,.05,z],[u,.05,v],.055,.055,amber);
    for(let j=0;j<14;j++){
      const a=x+(u-x)*j/14,b=z+(v-z)*j/14;
      segment([a*1.06,0,b*1.06],[a*1.06,.24+.4*Math.sin(j)**2,b*1.06],.66,.22,slate);
    }
  }
  for(const {x,z,r} of rocks){
    segment([x,0,z],[x,.75,z],r-.2,r-.38,slate);
    segment([x,.75,z],[x,.83,z],r-.38,r-.4,amber);
    segment([x,.83,z],[x,1.05,z],r-.4,r-.6,stone);
  }
  ridges();
  const forest=data.slice(0,count*12);
  count=0;
  ridges();
  for(let i=0;i<80;i++){
    const a=i*Math.PI/40,r=17+4*Math.sin(i*17)**2,h=2+8*Math.cos(i*13)**4;
    segment(polar(a,r,0),polar(a+.05,r+1,h),1.5,.04,[.11,.34,.58]);
    segment(polar(a-.04,r,.1),polar(a+.05,r+1,h),.09,.01,cyan);
  }
  // Broken tidal aqueduct beyond the arena and camera orbit.
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const p=(h,r=19)=>polar(a,r,h);
    segment(p(0),p(5.8),.68,.37,stone);
    for(const y of [.5,4.9,5.5])segment(p(y),p(y+.17),.79,.79,brass);
    if(i%4!==1){
      const arch=t=>polar(a+t*Math.PI/8,19,5.65+2.3*Math.sin(t*Math.PI));
      for(let j=0;j<8;j++)segment(arch(j/8),arch((j+1)/8),.32,.32,slate);
      segment(arch(.5),polar(a+Math.PI/16,19,6.42),.2,.015,cyan);
    }
    for(let j=0;j<12;j++){
      const v=a+j*Math.PI/96,r=13.7+.66*Math.cos(j*7);
      segment(polar(v,r,0),polar(v+.018,r+.4,.24+.7*Math.sin(17*v)**2),.36,.018,j%3?slate:[.12,.54,.73]);
    }
  }
  const shoal=data.slice(0,count*12);
  let region=null;
  function figure(s,role,x,z,heading,scale){
    const n=buildBones(s,bones,role);
    const sin=Math.sin(heading),cos=Math.cos(heading);
    const at=i=>[x+scale*(bones[i]*sin+bones[i+2]*cos),scale*bones[i+1]+(role==='hunter'?s.lift:0),
      z+scale*(-bones[i]*cos+bones[i+2]*sin)];
    for(let i=0;i<n*12;i+=12){
      segment(at(i),at(i+4),bones[i+3]*scale,bones[i+7]*scale,bones.subarray(i+8,i+11),bones[i+11]);
    }
  }
  function orb(x,y,z,r,color){
    for(let i=-3;i<3;i++){
      const size=k=>r*Math.sqrt(Math.max(.001,1-k*k/9));
      segment([x,y+r*i/3,z],[x,y+r*(i+1)/3,z],size(i),size(i+1),color);
    }
  }
  function ring(x,y,z,r,angle,color){
    const at=i=>[x+Math.cos(i*Math.PI/18)*r*Math.cos(angle),y+Math.sin(i*Math.PI/18)*r,z+Math.cos(i*Math.PI/18)*r*Math.sin(angle)];
    for(let i=0;i<36;i++)segment(at(i),at(i+1),.027,.027,color);
  }
  return (s,motes=96)=>{
    const b=s.boss;
    const landscape=s.tide?shoal:s.grove?forest:court;
    if(region!==landscape){
      region=landscape;data.set(region);
    }
    const base=region.length/12;
    count=base;
    for(const v of s.seals){
      const y=1.2+.15*Math.sin(s.t*3+v.x);
      ring(v.x,y,v.z,.52,s.t,amber);
      segment([v.x,y-.38,v.z],[v.x,y,v.z],.015,.15,brass);
      segment([v.x,y,v.z],[v.x,y+.38,v.z],.15,.015,amber);
    }
    // Deterministic motes drift with simulation time and stop while paused.
    for(let i=0;i<motes;i++){
      const a=i*2.4+.042*s.t,r=3+15*((i*.618)%1);
      const y=(s.t*(s.grove?.72:.29)+i*1.73)%6;
      const p=polar(a,r,y),size=.019*Math.sin(y*Math.PI/6);
      segment(p,[p[0]+.018,y+(s.grove?.092:.034),p[2]],size,.002,s.grove?amber:cyan);
    }
    if(detailed && !s.grove && !s.tide){
      for(const side of [-1,1]){
        const at=(y,dx=0,dz=0)=>[side*7.7+dx,y,-12.1+dz];
        segment(at(0),at(.38),.85,.61,slate);
        segment(at(.38),at(1.48),.48,.33,stone);
        segment(at(1.48),at(1.6),.54,.56,brass);
        segment(at(1.6),at(1.98),.38,.77,slate);
        segment(at(1.98),at(2.07),.78,.79,brass);
        for(let i=0;i<11;i++){
          const a=i*2.4,r=.46*Math.sin(i*17),x=r*Math.cos(a),z=r*Math.sin(a);
          const t=s.reducedMotion?0:s.t;
          segment(at(2.07,x,z),at(2.98-Math.abs(r)+.18*Math.sin(t*7+a),x+.12*Math.sin(t*5+a),z),
            .19,.008,i%3?[2,.44,.036]:[2,1.3,.32]);
        }
      }
    }
    // Lanterns between the arches, with drifting sparks.
    for(let i=0;!s.grove && !s.tide && i<12;i++){
      const a=i*Math.PI/6, base=polar(a,17,5),lamp=polar(a,17,3+.2*Math.sin(s.t+i));
      segment(base,lamp,.025,.025,brass);
      segment(lamp,polar(a,17,lamp[1]-.42),.21,.1,amber);
      for(let j=0;j<4;j++){
        const phase=(i*3.71+j*.75+s.t*.73)%3;
        const spark=polar(a+.03*Math.sin(phase*3+i),16,phase);
        segment(spark,[spark[0],phase+.08,spark[2]],.025,.001,amber);
      }
    }
    if(s.gate){
      const {x,z}=s.gate;
      for(let j=0;j<3;j++)ring(x,1.6,z,1.55-j*.15,s.t*.6+j*.4,cyan);
    }
    if(s.shrine){
      const {x,z}=s.shrine,violet=[1.35,.35,2];
      segment([x,0,z],[x,1,z],.66,.35,stone);
      orb(x,1.56+.12*Math.sin(s.t*3),z,.34,violet);
      ring(x,1.5,z,.77,s.t,violet);
    }
    for(const w of s.pack){
      if(w.kind==='ray'){rayModel(s,w,segment,orb,detailed);continue;}
      if(w.kind==='oracle'){
        oracleModel(s,w,segment,orb);
        continue;
      }
      if(!detailed)figure({...s,beast:w},'predator',w.x,w.z,w.heading,w.kind==='alpha'?.027:.023);
      if(w.state==='howl')howlRing(w,segment);
      if(w.state==='warn'||w.state==='leap'){
        const ready=canParry(s,w) || (w.state==='leap' && s.guard>=w.time);
        const mark=i=>[w.tx+biteRadius*Math.cos(i*Math.PI/16),.06,w.tz+biteRadius*Math.sin(i*Math.PI/16)];
        for(let i=0;i<32;i++)segment(mark(i),mark(i+1),ready?.09:.048,.048,ready?[.15,1.15,2]:red);
      }
    }
    if(s.tide && b.hp)crown(s,segment,orb,ring);
    else if(!s.grove && b.hp){
      const angle=Math.atan2(s.x-b.x,b.z-s.z);
      if(!models.keeper)figure(s,'keeper',b.x,b.z,angle,.022);
      if(b.hp<=2){
        const n=b.hp===2?6:12;
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n+s.t*(b.hp===2?.8:1.6);
          const point=(r,y)=>[b.x+r*Math.sin(a),y+.15*Math.sin(3*a),b.z+r*Math.cos(a)];
          segment(point(1.05,3.55),point(1.3,4.14),.125,.005,b.hp===2?amber:red);
        }
      }
      if(b.open)ring(b.x,2,b.z,1.9,angle,cyan);
      if(!s.portrait && s.stage==='seals')ring(b.x,2.1,b.z,2.2,angle,amber);
      else if(!s.portrait && b.timer<.85 && (b.hp>2||b.action%2===0))orb(b.x,1.2,b.z,.4-b.timer*.35,red);
    }
    // The broken seal rises and disperses during the two boss entrances.
    if(s.entrance!=null && s.entrance<.75){
      const t=s.entrance/.75;
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12+t*1.6;
        const r=1.6+3*t*t;
        const at=h=>[b.x+r*Math.sin(a),h,b.z+r*Math.cos(a)];
        const y=.15+t*(2.5+Math.sin(i*3.4));
        segment(at(y),at(y+.58*(1-t)),.095*(1-t),.003,s.tide?cyan:amber);
      }
    }
    drawRift(s,segment);
    for(const v of s.bolts)orb(v.x,1.17,v.z,.27,v.returned?cyan:red);
    if(s.guard)ring(s.x,1,s.z,1.1,s.heading,cyan);
    const anchor=s.previewBeast||models.hunter?null:warden(s,segment);
    sparks(s,segment);
    drawArts(s,segment);
    return {data,count,base,anchor,region};
  };
}
