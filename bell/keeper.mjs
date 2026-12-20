// The Keeper's bell signals a ground seal. Its open palm signals an orb.
// Pose reads the same action counter and timer as bossTurn, never advances them.
const ease=t=>{
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
};

export function keeperPose(s){
  const b=s.boss;
  const rage=b.hp<=b.max/2;
  const seal=rage && b.action%2===1;
  const windup=ease(1-b.timer/.85);
  const pulse=s.pulses[0];
  const strike=pulse?ease((1.1-pulse.time)/.22):0;
  const recover=pulse?ease((pulse.time-.15)/.55):0;
  const lift=seal?windup:recover*(1-strike);
  const fall=strike*recover;
  // Follow through while an orb travels away from its release point.
  const follow=s.bolts.some(shot=>!shot.returned)
    ? Math.max(...s.bolts.map(shot=>shot.returned?0:ease(1-Math.abs(shot.x-b.x)/105))) : 0;
  const cast=Math.max(follow,seal?0:windup);
  const recoil=ease(s.flash/.28);
  const breath=2*Math.sin(s.t*2.7);
  const shoulder=[-5-13*lift+9*fall-12*recoil,127+breath-14*fall];
  const head=[shoulder[0]+5,shoulder[1]+24-6*cast];
  const wrist=[39+23*lift+18*fall,90+99*lift-22*fall+breath];
  const palm=[32*(1-cast),89-33*cast+breath*(1-cast)];
  return {rage,seal,lift,fall,cast,shoulder,head,wrist,palm};
}

const basalt=[.11,.16,.19],steel=[.25,.36,.38],brass=[.79,.49,.21];
const cloak=[.08,.24,.25],dark=[.038,.052,.065],ember=[1.7,.32,.07];

export function keeperBones(s,bone){
  const {rage,lift,fall,cast,shoulder,head,wrist,palm}=keeperPose(s);
  const [x,y]=shoulder;
  const [hx,hy]=head;
  const rune=rage?ember:[.18,1.35,1.05];
  // Split greaves, fixed soles and layered vestments.
  for(const side of [-1,1]){
    const z=side*10;
    const knee=[side*22+7+fall*4,42];
    const heel=[side*25,10];
    bone([0,78],knee,z,14,10,basalt);
    bone(knee,heel,z,12,8,steel);
    bone([heel[0]-6,9],[heel[0]+16,6],z,9,6,dark);
    bone([knee[0]-2,46],knee,z,12,13,brass);
  }
  bone([0,65],shoulder,0,20,29,basalt,1.12);
  for(let i=0;i<5;i++){
    const dx=(i-2)*12;
    const hem=[dx*1.6-12+4*Math.sin(s.t*2+i),18+6*(i%3)];
    bone([x+dx*.7,y+6],hem,22,10,13,cloak);
    bone([hem[0]-8,hem[1]],[hem[0]+9,hem[1]+4],9,2,2,brass);
  }
  bone([0,68],[0,79],0,23,22,brass,1.12);
  bone([0,70],[0,76],0,24,24,dark,1.12);
  for(let i=0;i<3;i++){
    bone([x-21,y-i*10],[x+19,y-i*10-5],-23,6,6,steel);
  }
  bone([x,y-2],[x,y-25],-30,5,1,rune);
  // A hollow bronze mask with a forked crown.
  bone([hx,hy-19],[hx,hy+10],0,21,15,steel);
  bone([hx+3,hy-14],[hx+4,hy+9],-15,11,14,dark);
  bone([hx-5,hy+1],[hx+17,hy+3],-27,2,1.5,rune);
  for(const side of [-1,1]){
    const base=[hx+side*13,hy+5];
    const bend=[hx+side*26,hy+18];
    bone(base,bend,-6,6,4,brass);
    bone(bend,[hx+side*21,hy+36],-6,4,.5,brass);
  }
  bone([hx,hy+7],[hx,hy+26],-12,7,.6,brass);
  // Far arm carries the bell. The near arm closes around the actual shot origin.
  for(const side of [-1,1]){
    const z=side*19;
    const hand=side===1?wrist:palm;
    const elbow=side===1?[42+8*lift,110+55*lift-18*fall]:[x-26,y-40];
    bone(shoulder,elbow,z,14,10,steel);
    bone(elbow,hand,z,11,8,basalt,1,side*31);
    bone([hand[0],hand[1]+6],hand,side*31,10,11,brass);
    bone(hand,[hand[0]+6,hand[1]-3],side*31,8,7,dark);
    bone([x-20,y+3],[x+10,y+3],z,16,12,steel);
    bone([x-22,y+9],[x+11,y+9],z,5,4,brass);
  }
  bone([palm[0]+5,palm[1]],[palm[0]+6,palm[1]-5],-39,4+cast*7,4+cast*5,ember);
  const [bx,by]=wrist;
  const swing=5*Math.sin(s.t*3)+9*lift-6*fall;
  const bell=[bx+swing,by-22];
  bone(wrist,bell,24,3,3,brass);
  const [u,v]=bell;
  bone(bell,[u,v-24],24,10,19,brass);
  bone([u,v-5],[u,v-18],24,11,17,steel);
  bone([u,v-22],[u,v-27],24,21,21,brass);
  bone([u,v-27],[u,v-34],24,5,6,rune);
}
