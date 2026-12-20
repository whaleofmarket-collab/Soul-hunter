// Coordinates are in combat pixels. Y is height and positive Z recedes.
// A continuous ring of facets forms columns, root spurs and salt crystals.
export function arenaMesh(level){
  const vertices=[];
  let seed=8141+level;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function face(a,b,c,d,material){
    const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const length=Math.hypot(...n);
    if(!length)return;
    const normal=n.map(x=>x/length);
    for(const p of [a,b,c,a,c,d])vertices.push(...p,...normal,material);
  }
  function spire(x,z,y,h,r,tip,mat,lean=0,sides=8){
    const ring=(i,top)=>{
      const a=i*2*Math.PI/sides;
      return [x+lean*top+Math.cos(a)*(top?tip:r),y+h*top,z+Math.sin(a)*(top?tip:r)];
    };
    for(let i=0;i<sides;i++){
      face(ring(i,0),ring(i,1),ring(i+1,1),ring(i+1,0),mat);
      face(ring(i,1),[x+lean,y+h,z],ring(i+1,1),ring(i+1,1),mat);
    }
  }
  // Individually bevel the paving slabs to catch low light.
  for(let j=-5;j<8;j++){
    const z=j*68-34;
    for(let i=-10;i<10;i++){
      const x=i*112+(j%2)*56;
      const inset=(k,y)=>[[x+k,y,z+k],[x+k,y,z+68-k],[x+112-k,y,z+68-k],[x+112-k,y,z+k]];
      const rim=inset(.3,-3),top=inset(2,0);
      face(...top,rand()*.32);
      for(let m=0;m<4;m++){
        const next=(m+1)%4;
        face(rim[m],rim[next],top[next],top[m],.42);
      }
    }
  }
  if(level){
    // A ruined arcade with open arches and broken capitals.
    for(const x of [-820,-500,500,820]){
      spire(x,275,0,295,36,26,.1);
      for(const [y,r] of [[0,54],[18,44],[254,35],[278,47]]){
        spire(x,275,y,14,r,r,.46);
      }
    }
    for(const center of [-660,660]){
      for(let i=0;i<24;i++){
        const p=(j,r,z)=>[center+r*Math.cos(j*Math.PI/24),292+r*Math.sin(j*Math.PI/24),z];
        face(p(i,143,249),p(i+1,143,249),p(i+1,176,249),p(i,176,249),.35);
        face(p(i,143,249),p(i,143,301),p(i+1,143,301),p(i+1,143,249),.1);
      }
    }
  }else{
    // Forked trunks framing the forest. Leave the central sight line open.
    for(const x of [-735,-540,540,735]){
      const lean=Math.sign(x)*58;
      spire(x,180,0,575,34,11,.05,lean);
      for(let j=0;j<5;j++){
        const y=110+j*55;
        spire(x+lean*y/575,180,y,120+rand()*120,17,1,.06,(rand()-.5)*410,6);
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<55;i++){
      const x=side*(200+rand()*660),z=90+rand()*235;
      spire(x,z,-2,10+rand()**3*(level?94:60),5+rand()*13,.5,level?1.2:.18,(rand()-.5)*58,5);
    }
  }
  return new Float32Array(vertices);
}

const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float kind;
out vec3 world;
out vec3 norm;
out float material;
uniform vec2 camera;
void main(){
  float depth=660.+position.z;
  // Off-axis projection pins the z=0 combat plane as the eye moves.
  float x=position.x*660.+camera.x*position.z;
  float y=(position.y-120.)*660.-camera.y*position.z;
  gl_Position=vec4(x/480.,y/270.,depth*1.1-400.,depth);
  world=position;
  norm=normal;
  material=kind;
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 world;
in vec3 norm;
in float material;
uniform vec4 light;
uniform vec2 shadow;
uniform float pixelScale;
out vec4 color;
float noise(vec3 p){
  p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float contact(float x,float width){
  vec2 d=(world.xz-vec2(x,0.))/vec2(width,24.);
  return exp(-dot(d,d));
}
void main(){
  // The camera looks along positive Z. Front faces wind clockwise.
  vec3 n=gl_FrontFacing?-norm:norm;
  float salt=light.y;
  vec3 haze=mix(vec3(.067,.20,.19),vec3(.39,.21,.13),salt);
  vec3 key=mix(vec3(.30,.58,.52),vec3(.86,.58,.35),salt);
  float diffuse=max(0.,dot(n,normalize(vec3(-.6,.68,-.43))));
  float grit=noise(floor(world*.65))*.055+noise(floor(world*.13))*.045;
  vec3 stone=key*(.06+grit+material*.14+.28*diffuse);
  if(material>1.)stone+=vec3(.13,.21,.21)*pow(abs(n.x),3.);
  vec3 delta=world-vec3(light.x,58.,0.);
  float radius=dot(delta,delta);
  stone+=vec3(.11,.38,.32)*exp(-radius/15500.)*(.65+light.z);
  vec3 flare=world-vec3(light.w,96.,0.);
  stone+=vec3(1.,.32,.08)*shadow.y*exp(-dot(flare,flare)/60000.);
  if(world.y<1.){
    stone*=1.-.8*max(contact(light.x,35.),contact(shadow.x,62.));
  }
  float fog=smoothstep(20.,490.,world.z);
  float fade=(1.-smoothstep(325.,510.,world.z))*smoothstep(0.,125.*pixelScale,gl_FragCoord.y);
  color=vec4(mix(stone,haze,fog*.78)*(.33+.67*(1.-smoothstep(280.,415.,world.y))),fade);
}`;

export function createArena(gl){
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    const message=gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw Error(message);
  }
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
  }
  gl.bindVertexArray(null);
  const uniform=name=>gl.getUniformLocation(program,name);
  const eye=uniform('camera'),light=uniform('light'),shadow=uniform('shadow');
  const pixelScale=uniform('pixelScale');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let level=-1,count=0,pan=0,lift=0,previous=0;
  return {
    draw(s){
      if(level!==s.level){
        const mesh=arenaMesh(s.level);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Arena upload failed');
        count=mesh.length/7;
        level=s.level;
      }
      const charge=s.beam?1-s.beam.time/3:0;
      const dt=s.t-previous;
      previous=s.t;
      if(dt<0 || reduced.matches){pan=0;lift=0;}
      else{
        const blend=1-Math.exp(-dt*5);
        pan+=((s.x-480)*.32-pan)*blend;
        lift+=((s.stage==='boss'?30:0)+charge*40-lift)*blend;
      }
      gl.useProgram(program);
      gl.uniform1f(pixelScale,gl.drawingBufferHeight/540);
      gl.uniform2f(eye,pan,lift);
      gl.uniform4f(light,s.x-480,s.level,s.guard?1:0,s.boss.x-480);
      gl.uniform2f(shadow,(s.stage==='ritual'?s.beast.x:s.boss.x)-480,charge+s.flash);
      gl.bindVertexArray(vao);
      gl.enable(gl.DEPTH_TEST);
      // Reserve the near half for actors. One depth clear for the full scene.
      gl.depthRange(.5,1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES,0,count);
      gl.depthRange(0,1);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
    },
    dispose(){
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    }
  };
}
