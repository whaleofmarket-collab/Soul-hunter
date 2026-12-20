import {keeperBones} from './keeper.mjs';
import {predatorBones} from './predator.mjs';
// Pose space is in combat pixels, facing right, Y up. Two-link chains bend
// in the sagittal plane. The weapon drives the hands, the ground drives feet.
function joint(a,b,len,bend){
  const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||1;
  const offset=bend*Math.sqrt(Math.max(0,len*len-d*d/4))/d;
  return [(a[0]+b[0])/2-y*offset,(a[1]+b[1])/2+x*offset];
}

export function pose(s){
  const tuck=(s.lift??0)/1.95;
  const run=s.moving?1-tuck:0;
  const phase=s.t*18;
  const guard=Math.min(1,s.guard*12);
  const release=s.echo ? s.echo.time/.38 : 0;
  const hurt=Math.max(0,s.hurt-1.08)*4;
  const hip=45-3*run*Math.abs(Math.sin(phase))-5*guard;
  const cut=s.swing?Math.sin(Math.PI*s.swing/.55):0;
  const lean=10*tuck+8*cut+run*5+guard*3-8*hurt;
  const shoulder=[lean,hip+28+Math.sin(s.t*3)*.65];
  const grip=[lean+11-6*release,shoulder[1]-13+9*guard+4*release];
  const pitch=cut*((s.swing??0)*4-1.42)-.20+guard*.48+release*.38+.04*run*Math.sin(phase);
  const weapon=(along,up=0)=>[grip[0]+along*Math.cos(pitch)-up*Math.sin(pitch),
    grip[1]+along*Math.sin(pitch)+up*Math.cos(pitch)];
  const limbs=[-1,1].map(side=>{
    const foot=[side*(run?16*Math.cos(phase):10+4*guard),
      5+tuck*(16+5*side)+run*13*Math.max(0,-side*Math.sin(phase))];
    const hand=weapon(side<0?0:17,-2);
    return {side,foot,knee:joint([0,hip],foot,22,1),hand,
      elbow:joint(shoulder,hand,17,-1)};
  });
  return {hip,shoulder,limbs,weapon,guard,release,run};
}

const vertex=`#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec4 base;
layout(location=2) in vec4 end;
layout(location=3) in vec4 paint;
uniform float face,origin;
out vec3 normal;
out vec3 tint;
void main(){
  vec3 axis=end.xyz-base.xyz;
  vec3 u=normalize(axis);
  vec3 v=normalize(vec3(-u.y,u.x,0.));
  vec3 w=cross(u,v);
  float r=mix(base.w,end.w,p.z);
  vec3 pos=base.xyz+p.z*axis+r*(v*p.x+w*p.y*paint.w);
  vec3 n=normalize(v*p.x+w*p.y/paint.w+u*(base.w-end.w)/length(axis));
  normal=n*vec3(face,1.,1.);
  tint=paint.rgb;
  // Slight three-quarter view exposes shoulder and weapon depth.
  float x=face*(pos.x*.978+pos.z*.208);
  float z=pos.z*.978-pos.x*.208;
  gl_Position=vec4((origin+x-480.)/480.,(pos.y-120.+z*.1)/270.,z/64.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 normal;
in vec3 tint;
uniform vec3 lighting;
out vec4 color;
void main(){
  vec3 n=normalize(normal);
  vec3 key=mix(vec3(.77,.94,1.),vec3(1.,.80,.61),lighting.x);
  float sun=max(0.,dot(n,normalize(vec3(.4,.8,-.4))));
  float edge=pow(1.-abs(n.z),3.);
  vec3 c=tint*(.48+sun*key)+vec3(.11,.34,.36)*edge;
  c+=vec3(.16,.76,.62)*lighting.y*(.15+edge);
  c+=vec3(.6,.11,.06)*lighting.z;
  color=vec4(c,1.);
}`;

const cloth=[.10,.17,.22],iron=[.24,.32,.39],leather=[.23,.13,.10];
const brass=[.92,.63,.24],black=[.035,.04,.055],soul=[.34,1.5,1.24];

export function buildBones(s,data,actor='hunter'){
  let count=0;
  function bone(a,b,z,r,t,color,width=1,z2=z){
    const i=count++*12;
    data[i]=a[0];data[i+1]=a[1];data[i+2]=z;data[i+3]=r;
    data[i+4]=b[0];data[i+5]=b[1];data[i+6]=z2;data[i+7]=t;
    data[i+8]=color[0];data[i+9]=color[1];data[i+10]=color[2];data[i+11]=width;
  }
  if(actor!=='hunter'){
    if(actor==='keeper')keeperBones(s,bone);
    else predatorBones(s,bone);
    return count;
  }
  const {hip,shoulder,limbs,weapon,guard,release,run}=pose(s);
  const [x,y]=shoulder;
  const hem=-19-run*13+3*Math.sin(s.t*7);
  for(const {side,foot,knee,hand,elbow} of limbs){
    const z=side*5;
    bone([0,hip],knee,z,6.6,4.6,cloth);
    bone(knee,foot,z,5.3,3.8,leather);
    bone([knee[0],knee[1]+4],knee,z,5.6,5.6,iron);
    bone([foot[0]-3,foot[1]], [foot[0]+10,foot[1]-2],z,4.4,2.9,black);
    bone([x-6,y], [hem,hip-20+side*5],z,6,9,cloth,.75);
    bone(shoulder,elbow,side*10,5.1,4,iron);
    bone(elbow,hand,side*10,4.5,3.1,leather,1,-6);
    bone([x-6,y+1],[x+5,y+1],side*10,6,5,iron);
    bone([x-6,y+5],[x+5,y+5],side*10,1,1.2,brass);
    bone(hand,[hand[0]+3,hand[1]+1],-6,3.8,3,black);
  }
  bone([0,hip-6],shoulder,0,9,10,cloth,1.25);
  bone([0,hip+1],[0,hip+6],0,10,10,leather,1.25);
  bone([x-6,y],[6,hip+5],-11,1.8,1.8,leather);
  bone([x-1,y-7],[x+2,y-10],-13,2,2,soul);
  // Overlapping coat panels, bound hem and utility belt.
  for(let i=0;i<3;i++){
    const tail=[hem-6+7*i,hip-22+i*3+2*Math.sin(s.t*6+i)];
    bone([x-7+i*2,y-2],tail,-10-i,2,4.2,i===1?iron:cloth,.56);
    bone([tail[0]-3,tail[1]+1],[tail[0]+4,tail[1]+2],-13,.85,.85,brass);
  }
  bone([-3,hip+5],[5,hip+5],-14,3,3,leather);
  bone([0,hip+6],[2,hip+6],-17,1.3,1.3,brass);
  // Hood, mask, illuminated visor and scarf.
  bone([x,y],[x,y+18],0,12,10,cloth,1.12);
  bone([x,y+17],[x-3,y+25],0,10.5,2,cloth);
  bone([x+7,y+6],[x+7,y+18],-4,5,6,black);
  bone([x+6,y+13],[x+13,y+14],-9,1,1.3,soul);
  bone([x-9,y+6],[x+11,y+5],0,4.5,4,leather,3);
  bone([x-6,y+6],[hem-13,y+run*5+4*Math.sin(s.t*5)],3,3,.6,brass);
  // A forked relic rifle with a luminous core. The projectile remains
  // simulation-owned, so cosmetic recoil cannot change contact timing.
  bone(weapon(-15,3),weapon(25,3),-5,3.7,3,iron);
  bone(weapon(19,3),weapon(43,3),-5,2.6,1.9,black);
  bone(weapon(1,3),weapon(17,3),-9,1.1,1.1,soul);
  for(const h of [-1,1]){
    bone(weapon(34,3),weapon(47,3+h*(4+guard*6)),-5,2.4,.6,brass);
  }
  bone(weapon(41,3),weapon(46,3),-5,2+release*3,1,soul);
  // Hood piping, gorget, shoulder scales and a glowing sight.
  bone([x-7,y+20],[x+8,y+18],-8,1.15,.85,brass);
  bone([x+7,y+9],[x+12,y+10],-9,1,1,iron);
  for(let i=0;i<3;i++){
    bone([x-6+i,y+3-i*3],[x+3+i,y+1-i*3],-15,2,1.2,i===0?brass:iron);
  }
  bone(weapon(11,7),weapon(17,7),-5,1.8,1.6,brass);
  bone(weapon(17,7),weapon(19,7),-5,1.6,1.2,soul);
  return count;
}

export function createHunter(gl){
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const origin=gl.getUniformLocation(program,'origin');
  const face=gl.getUniformLocation(program,'face'),lighting=gl.getUniformLocation(program,'lighting');
  const mesh=[];
  const point=(i,z)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6),z];
  for(let i=0;i<12;i++){
    const a=point(i,0),b=point(i+1,0),c=point(i+1,1),d=point(i,1);
    mesh.push(...a,...b,...c,...a,...c,...d,...a,...b,...point(0,0),...c,...d,...point(0,1));
  }
  const vao=gl.createVertexArray(),geometry=gl.createBuffer(),instances=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,geometry);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.enableVertexAttribArray(0);
  const data=new Float32Array(64*12);
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=1;i<=3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,16*(i-1));
    gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  return {
    draw(s){
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      gl.enable(gl.DEPTH_TEST);
      if(s.stage==='ritual'){
        const b=s.beast;
        drawActor(s,'predator',b.x,b.dir);
      }else if(!s.level && s.boss.hp>0){
        drawActor(s,'keeper',s.boss.x,s.boss.x<s.x?1:-1);
      }
      drawActor(s,'hunter',s.x,s.face);
      gl.depthRange(0,1);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
    },
    dispose(){
      gl.deleteBuffer(geometry);
      gl.deleteBuffer(instances);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    }
  };
  function drawActor(s,actor,x,dir){
    const hostile=actor!=='hunter';
    const count=buildBones(s,data,actor);
    gl.depthRange(hostile ? .25 : 0,hostile ? .5 : .25);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*12);
    gl.uniform1f(origin,x);
    gl.uniform1f(face,dir);
    if(actor==='keeper')gl.uniform3f(lighting,0,0,s.flash*3);
    else if(hostile)gl.uniform3f(lighting,s.level,0,s.beast.state==='warn' ? .55 : 0);
    else gl.uniform3f(lighting,s.level,Math.min(1,s.guard*8),Math.max(0,s.hurt-1)*3);
    gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/3,count);
  }
}
