// Stereo position uses the same right vector as the shoulder camera.
export function spatial(s,p){
  const x=p.x-s.x,z=p.z-s.z,d=Math.hypot(x,z);
  return {pan:(x*Math.cos(s.yaw)+z*Math.sin(s.yaw))/Math.max(1,d),
    level:1/(1+.08*d)};
}
export function intensity(s){
  if(s.stage==='boss')return s.boss.hp===1?4:s.boss.hp===2?3:2;
  return s.pack.length?1:0;
}

const cues={
  mending:[330,990,.61],cleave:[465,55,.36],strike:[510,86,.18],return:[740,66,.28],reflect:[620,1240,.35],
  ward:[880,330,.52],hurt:[141,42,.35],warn:[125,58,.55],
  howl:[81,295,.98],cast:[310,740,.94],rift:[184,46,1.1],bolt:[380,175,.35],
  pulse:[160,380,.76],swing:[255,72,.13],dash:[138,41,.19]
};

export function soundtrack(){
  let ctx,bus,compressor,enabled=true,beat=0,next=0,previous;
  const seen=new WeakSet(),states=new WeakMap();
  function note(time,hz,end,length,volume,pan=0,wave='sine',attack=.009){
    const voice=ctx.createOscillator(),env=ctx.createGain(),stereo=ctx.createStereoPanner();
    voice.type=wave;
    voice.frequency.setValueAtTime(hz,time);
    voice.frequency.exponentialRampToValueAtTime(end,time+length);
    stereo.pan.value=pan;
    env.gain.setValueAtTime(0,time);
    env.gain.linearRampToValueAtTime(volume,time+attack);
    env.gain.exponentialRampToValueAtTime(.0001,time+length);
    voice.connect(env).connect(stereo).connect(bus);
    voice.start(time);voice.stop(time+length+.01);
  }
  function cue(s,p,kind){
    const [a,b,d]=cues[kind],{pan,level}=spatial(s,p),t=ctx.currentTime;
    note(t,a,b,d,.32*level,pan,'triangle');
    if(kind==='reflect'||kind==='cast'||kind==='ward'){
      note(t+.035,a*1.5,b*1.5,d+.25,.13*level,pan);
    }else{
      note(t,a*3.13,b*1.7,.095,.1*level,pan,'sawtooth');
    }
  }
  function score(s){
    const n=intensity(s),now=ctx.currentTime;
    next=Math.max(next,now);
    while(next<now+.12){
      const root=(s.tide?65.406:s.grove?55:73.416)*[1,.84,.75,.89][Math.floor(beat/8)%4];
      if(beat%8===0){
        note(next,root,root,3.8,.14,0,'triangle',.28);
        note(next,root*3,root*3.006,3.2,.06,-.4,'sine',.42);
      }
      if(beat%(n?2:4)===0){
        const pitch=root*[4,6,8,6,4,4.76,3,6][(beat/2)%8];
        note(next,pitch,pitch,1.5,.065,beat%4?.42:-.42);
        note(next,pitch*2.01,pitch*2,.55,.022);
      }
      if(n && beat%(n>=3?1:2)===0)note(next,135,39,.32,.23);
      if(n>=2 && beat%2)note(next,root*2,root*2,.21,.115,.18,'triangle');
      beat=(beat+1)%32;
      next+=[.49,.38,.34,.29,.24][n];
    }
  }
  function pause(){
    if(ctx)ctx.suspend().catch(()=>{});
  }
  function start(s){
    if(!enabled)return;
    try{
      if(!ctx){
        ctx=new AudioContext();
        if(!ctx.createStereoPanner)throw Error('Stereo output unavailable');
        compressor=ctx.createDynamicsCompressor();
        compressor.connect(ctx.destination);
      }
      if(!bus){
        bus=ctx.createGain();bus.gain.value=.45;
        bus.connect(compressor);
      }
      previous={swing:s.swing,dash:s.dash,mending:s.mending};
      ctx.resume().catch(()=>{});
    }catch{enabled=false;pause();}
  }
  function tick(s){
    if(!enabled||!ctx||ctx.state!=='running')return;
    score(s);
    for(const k of ['swing','dash','mending']){
      if(s[k]>previous[k])cue(s,s,k==='swing' && s.cleave?'cleave':k);
      previous[k]=s[k];
    }
    for(const w of s.pack){
      if(states.get(w)!==w.state && ['cast','warn','howl'].includes(w.state))cue(s,w,w.state);
      states.set(w,w.state);
    }
    function once(event,point,kind){
      if(!event||seen.has(event))return;
      seen.add(event);cue(s,point,kind);
    }
    for(const e of s.impacts)once(e,e,e.kind);
    for(const v of s.bolts)if(!v.returned)once(v,v,'bolt');
    once(s.wave,s.boss,'pulse');
    once(s.rift,s.boss,'rift');
    for(const p of s.pulses)once(p,s.boss,'pulse');
  }
  function setEnabled(value){
    enabled=value;
    if(!value){
      pause();
      // Muting can span an entire battle. Discard its queued notes.
      bus?.disconnect();
      bus=null;
      next=0;
    }
  }
  function chime(id){
    if(!ctx||!enabled)return;
    const hz={court:147,grove:110,keeper:73.42,shoal:196,crown:98}[id];
    for(const ratio of [1,2.01,2.74,4.12]){
      note(ctx.currentTime,hz*ratio,hz*ratio*.997,3.2,.18/ratio);
    }
  }
  return {start,pause,tick,setEnabled,chime};
}
