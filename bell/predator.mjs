// Local coordinates face right. Pose follows the combat clock, including pause.
export function predatorPose(s){
  const b=s.beast;
  const hyena=s.level===1;
  const warn=b.state==='warn'?Math.min(1,1-b.time/.85):0;
  const leap=b.state==='leap'?Math.max(0,Math.sin(Math.PI*b.time/.46)):0;
  const stun=b.state==='stun'?Math.min(1,b.time*4):0;
  const moving=b.state==='hunt' && (b.z!==undefined || Math.abs(b.x-s.x)>195);
  const phase=s.t*10;
  const lift=42*leap;
  const breath=Math.sin(s.t*3)*1.1;
  const hip=[-22-5*warn,35+lift-18*stun-6*warn+breath];
  const shoulder=[21-7*warn,39+lift-22*stun-13*warn+(hyena?6:0)-breath];
  const head=[shoulder[0]+17,shoulder[1]+8-7*stun-4*warn+4*leap];
  const legs=[];
  for(const side of [-1,1])for(const front of [true,false]){
    const anchor=front?shoulder:hip;
    const stride=moving?side*(front?1:-1):0;
    const foot=[(front?25:-26)+side*4+stride*12*Math.cos(phase)+(front?1:-1)*leap*15,
      3+lift+Math.max(0,-stride*Math.sin(phase))*9+leap*5];
    const bend=(front?-1:1)*(6+warn*4+stun*7);
    const knee=[(anchor[0]+foot[0])*.5+bend,(anchor[1]+foot[1])*.5];
    const hock=[foot[0]+(front?1:-6),foot[1]+(knee[1]-foot[1])*.44];
    legs.push({side,front,anchor,knee,hock,foot});
  }
  return {hip,shoulder,head,legs,warn,leap,stun,hyena};
}

export function predatorBones(s,bone){
  const {hip,shoulder,head,legs,warn,leap,stun,hyena}=predatorPose(s);
  const alpha=s.beast.kind==='alpha';
  const coat=alpha?[.42,.09,.04]:hyena?[.64,.38,.19]:[.30,.40,.48];
  const mane=alpha?[.085,.06,.085]:hyena?[.23,.12,.08]:[.12,.19,.25];
  const ivory=[.96,.82,.59],dark=[.055,.046,.054];
  const eye=stun?dark:warn?[2,.1,.02]:[1.9,.76,.14];
  for(const {side,front,anchor,knee,hock,foot} of legs){
    const z=side*6;
    bone(anchor,knee,z,front?6:8,4,coat);
    bone(knee,hock,z,4,2.4,mane);
    bone(hock,foot,z,2.4,2,dark);
    bone(foot,[foot[0]+6,foot[1]-.5],z,3,2.3,dark);
  }
  bone(hip,shoulder,0,10,14,coat);
  const [x,y]=head;
  if(alpha){
    const glow=s.beast.state==='howl'?[2,1.3,.24]:[1.6,.38,.04];
    for(const k of [-1,1]){
      bone([x,y+5],[x-11,y+17],8*k,4,2,ivory);
      bone([x-11,y+17],[x-12,y+27],8*k,2,.1,glow);
      for(let j=0;j<4;j++){
        const a=shoulder[0]-j*7,b=shoulder[1]+6-j;
        bone([a,b],[a-11,b+14-j],k*8,4,.3,glow);
      }
    }
  }
  bone(shoulder,head,0,15,9,mane);
  for(let i=0;i<6;i++){
    const u=i/6;
    const a=shoulder[0]-u*30,b=shoulder[1]+8-u*3;
    bone([a,b],[a-9,b+(hyena?13:9)-i],0,5,.25,mane);
    if(hyena)bone([a,b-11],[a-3,b-14],-12,1.8,1.4,dark);
  }
  bone([x-6,y],[x+7,y],0,11,8,coat);
  bone([x+4,y-4],[x+16,y-6-warn*4-leap*4],0,4,2,mane);
  bone([x+5,y],[x+17,y-2],0,6,3.8,coat);
  bone([x+16,y-2],[x+19,y-2],0,3.7,2,dark);
  for(const z of [-6,6]){
    bone([x-4,y+6],[x-(hyena?6:9),y+17],z,4,hyena?2:.3,mane);
    bone([x+3,y+3],[x+9,y+2],z,2.2,1.4,eye,2);
    bone([x+13,y-4],[x+14,y-8],z*.6,1.2,.25,ivory);
  }
  const tail=[hip[0]-16,hip[1]-6+leap*8+3*Math.sin(s.t*5)];
  bone(hip,tail,0,5,6,coat);
  bone(tail,[tail[0]-(hyena?5:17),tail[1]-9+leap*10],0,6,1,mane);
}
