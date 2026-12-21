import assert from 'node:assert/strict';
import {poseMixer} from './hunter.mjs';
import {reactionPose} from './wolf.mjs';
import {create,update,camera} from './world.mjs';

class Channel{
  constructor(x){this.x=x;}
  clone(){return new Channel(this.x);}
  static Lerp(a,b,t){return new Channel(a.x+(b.x-a.x)*t);}
  static Slerp(a,b,t){return Channel.Lerp(a,b,t);}
}
const target={};
const mix=poseMixer({
  from:0,to:240,targetedAnimations:['rotationQuaternion','position'].map(targetProperty=>
    ({target,animation:{targetProperty}})),
  goToFrame(n){target.rotationQuaternion=new Channel(n);target.position=new Channel(n);}
});
const s=create();
mix(s);
s.moving=true;
mix(s);
assert.equal(target.position.x,0);
s.t=.0575;
mix(s);
assert.equal(target.rotationQuaternion.x,30);
mix(s);
assert.equal(target.rotationQuaternion.x,30);
s.swing=.55;
mix(s);
assert.equal(target.position.x,30);
s.t+=.22;s.swing=.33;
mix(s);
assert.equal(target.position.x,96);
mix(create());
assert.equal(target.position.x,0);

const duel=create();
const wolf={x:0,z:6.5,heading:Math.PI,hp:1,state:'stun',time:2};
duel.pack=[wolf];duel.seals=[];
for(let i=0;i<15;i++)update(duel,{attack:i===0});
assert.equal(duel.pack.length,0);
assert(duel.gate && duel.fallen);
assert.equal(duel.earned,4);
const hit=reactionPose(duel,duel.fallen);
assert(hit.z<0 && hit.opacity===1);
assert.equal(reactionPose({...duel,reducedMotion:true},duel.fallen).roll,0);
for(let i=0;i<28;i++)update(duel,{});
const fall=reactionPose(duel,duel.fallen);
assert(fall.roll>1 && fall.opacity>0 && fall.opacity<1);
for(let i=0;i<16;i++)update(duel,{});
assert.equal(duel.fallen,null);
assert.equal(duel.earned,4);

const focus=create(),home=camera(focus);
focus.pack=[{x:0,z:6,heading:Math.PI,hp:3,state:'warn',time:.85,tx:0,tz:8}];
for(let i=0;i<40;i++)update(focus,{});
assert.equal(focus.duelView,1);
assert.notDeepEqual(camera(focus).f,home.f);
assert.deepEqual(camera({...focus,reducedMotion:true}).f,home.f);
assert.equal(focus.yaw,0);
for(let i=0;i<16;i++)update(focus,{side:1});
assert.equal(focus.duelView,0);
