import {rim,rocks} from './terrain.mjs';
import {camera,radius} from './world.mjs';
import {buildBones} from '../bell/hunter.mjs';

const cameraUniforms=`
uniform vec3 eye,forward,right,up;
uniform float aspect,time;
`;
const skyVertex=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
  gl_Position=vec4(uv,0.,1.);
}`;
const skyFragment=`#version 300 es
precision highp float;
${cameraUniforms}
in vec2 uv;
out vec4 color;
uniform sampler2D rock;
uniform vec3 seals[3],pulse;
uniform vec2 hunter,boss;
uniform float shield,grove;
float ring(float r,float w){return 1.-smoothstep(w,w+.025,abs(r));}
void main(){
  vec3 ray=normalize(forward+.59*(uv.x*aspect*right+uv.y*up));
  vec3 haze=mix(vec3(.105,.225,.258),vec3(.58,.195,.093),grove);
  float lunar=distance(ray,normalize(vec3(-.36,.27,-1.)));
  vec3 sky=mix(haze,vec3(.009,.032,.082),smoothstep(.0,.68,ray.y));
  sky+=vec3(.5,.8,.82)*(.4*exp(-lunar*7.)+1.-smoothstep(.062,.065,lunar));
  if(ray.y>=-.001){
    color=vec4(sky,1.);
    return;
  }
  vec2 p=eye.xz-ray.xz*(eye.y/ray.y);
  float r=length(p);
  vec2 tile=fract((p+vec2(floor(p.y)*.5,0.)));
  float edge=min(min(tile.x,1.-tile.x),min(tile.y,1.-tile.y));
  vec3 albedo=texture(rock,p*.19).rgb;
  vec3 floorColor=(vec3(.045,.072,.088)+albedo*vec3(.36,.44,.51))*(.55+.45*smoothstep(.002,.021,edge));
  if(grove>.5){
    vec3 detail=texture(rock,mat2(.8,.6,-.6,.8)*p*.42).rgb;
    floorColor=mix(detail,albedo,.25)*vec3(1.13,.97,.86)+vec3(.018,.012,.009);
  }
  float d=distance(p,hunter);
  floorColor+=vec3(.06,.32,.28)*exp(-d*1.25);
  floorColor*=1.-.85*exp(-d*d*4.);
  if(grove<.5)floorColor+=vec3(.44,.12,.02)*exp(-distance(p,boss)*.74);
  floorColor+=vec3(.19,.62,.56)*((1.-grove)*(ring(r-12.,.028)+.38*ring(r-11.79,.018))+shield*ring(d-1.4,.04));
  for(int i=0;i<3;i++){
    float a=distance(p,seals[i].xy);
    floorColor+=seals[i].z*vec3(1.,.61,.12)*(ring(a-1.,.04)+.55*ring(a-.8,.015)+.6*exp(-a));
  }
  float blast=distance(p,pulse.xy);
  if(pulse.z>0.)floorColor+=vec3(1.,.13,.05)*(ring(blast-2.6,.06)+.65*ring(blast-2.6*(1.-pulse.z),.075)+.32*(1.-step(2.6,blast)));
  color=vec4(mix(floorColor,haze,smoothstep(13.,35.,r)),1.);
}`;

const actorVertex=`#version 300 es
precision highp float;
${cameraUniforms}
layout(location=0) in vec3 point;
layout(location=1) in vec4 a;
layout(location=2) in vec4 b;
layout(location=3) in vec4 paint;
out vec3 tint,norm,world;
void main(){
  vec3 axis=b.xyz-a.xyz;
  vec3 u=normalize(axis);
  vec3 v=normalize(cross(u,abs(u.z)<.98?vec3(0,0,1):vec3(0,1,0)));
  vec3 w=cross(u,v);
  world=a.xyz+point.z*axis+mix(a.w,b.w,point.z)*(v*point.x+w*point.y*paint.w);
  norm=normalize(v*point.x+w*point.y/paint.w+u*(a.w-b.w)/length(axis));
  tint=paint.xyz;
  vec3 d=world-eye;
  float z=dot(d,forward);
  gl_Position=vec4(dot(d,right)/(.59*aspect),dot(d,up)/.59,z*1.004-.2,z);
}`;
const actorFragment=`#version 300 es
precision highp float;
${cameraUniforms}
in vec3 tint,norm,world;
out vec4 color;
void main(){
  vec3 n=normalize(norm);
  float diffuse=max(0.,dot(n,normalize(vec3(-.45,.8,-.4))));
  float edge=pow(1.-abs(dot(n,normalize(eye-world))),3.);
  vec3 c=tint*(.48+.65*diffuse)+edge*vec3(.1,.22,.21);
  if(max(max(tint.r,tint.g),tint.b)>1.)c=tint;
  color=vec4(mix(c,vec3(.105,.225,.258),smoothstep(8.,32.,distance(world,eye))),1.);
}`;

function program(gl,vertex,fragment){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const names=['eye','forward','right','up','aspect','time','hunter','boss','shield','grove','pulse','seals[0]'];
  return {p,...Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]))};
}

export function renderer(canvas,onReady){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
  if(!gl)throw Error('WebGL2 unavailable');
  const sky=program(gl,skyVertex,skyFragment),actors=program(gl,actorVertex,actorFragment);
  function surface(file,mirror){
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([75,73,71,255]));
    if(mirror)for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]){
      gl.texParameteri(gl.TEXTURE_2D,axis,gl.MIRRORED_REPEAT);
    }
    const image=new Image();
    image.onload=()=>{
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
      onReady?.();
    };
    image.src='assets/textures/'+file;
    return texture;
  }
  const courtFloor=surface('mountain_rock.jpg',false);
  const groveFloor=surface('ember_loam.jpg',true);
  const geometry=[];
  const point=(i,z)=>[Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),z];
  for(let i=0;i<10;i++){
    const a=point(i,0),b=point(i+1,0),c=point(i+1,1),d=point(i,1);
    geometry.push(...a,...b,...c,...a,...c,...d,...a,...b,...point(0,0),...c,...d,...point(0,1));
  }
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geometry),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
  const data=new Float32Array(1800*12),bones=new Float32Array(64*12);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=1;i<=3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,16*(i-1));
    gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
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
  for(let i=0;i<145;i++){
    const a=i*2.4,r=12.8+1.9*Math.sin(i)**2;
    segment(polar(a,r,0),polar(a,r+.25,.13+.48*Math.sin(i*37)**2),.42,.09,slate);
  }
  const staticCount=count;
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
  const forest=data.slice(0,count*12);
  let grove=null;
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
  return s=>{
    const scale=Math.min(1,1440/innerWidth,900/innerHeight);
    const width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
    }
    const {eye,f,r,u}=camera(s);
    function use(p){
      gl.useProgram(p.p);
      gl.uniform3fv(p.eye,eye);gl.uniform3fv(p.forward,f);gl.uniform3fv(p.right,r);gl.uniform3fv(p.up,u);
      gl.uniform1f(p.aspect,width/height);gl.uniform1f(p.time,s.t);
    }
    use(sky);
    gl.bindTexture(gl.TEXTURE_2D,s.grove?groveFloor:courtFloor);
    const b=s.boss,p=s.pulses[0];
    gl.uniform2f(sky.hunter,s.x,s.z);gl.uniform2f(sky.boss,b.x,b.z);
    gl.uniform1f(sky.grove,s.grove?1:0);
    gl.uniform1f(sky.shield,s.guard?1:0);
    gl.uniform3f(sky.pulse,p?.x||0,p?.z||0,p?p.time/1.1:0);
    const seals=new Float32Array(9);
    s.seals.forEach((v,i)=>seals.set([v.x,v.z,1],i*3));
    gl.uniform3fv(sky['seals[0]'],seals);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(grove!==s.grove){
      grove=s.grove;
      data.set(grove?forest:court);
    }
    count=grove?forest.length/12:staticCount;
    for(const v of s.seals){
      const y=1.2+.15*Math.sin(s.t*3+v.x);
      ring(v.x,y,v.z,.52,s.t,amber);
      segment([v.x,y-.38,v.z],[v.x,y,v.z],.015,.15,brass);
      segment([v.x,y,v.z],[v.x,y+.38,v.z],.15,.015,amber);
    }
    // Lanterns between the arches, with drifting sparks.
    for(let i=0;!s.grove && i<12;i++){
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
      figure({...s,beast:w},'predator',w.x,w.z,w.heading,.023);
      if(w.state==='warn'||w.state==='leap'){
        const mark=i=>[w.tx+1.35*Math.cos(i*Math.PI/16),.06,w.tz+1.35*Math.sin(i*Math.PI/16)];
        for(let i=0;i<32;i++)segment(mark(i),mark(i+1),.048,.048,red);
      }
    }
    if(s.swing){
      const edge=i=>{
        const angle=s.aim+1.3-2.6*(1-s.swing/.55)+i*.065;
        return [s.x+2.35*Math.sin(angle),.64+i*.04,s.z-2.35*Math.cos(angle)];
      };
      for(let i=0;i<14;i++)segment(edge(i),edge(i+1),.07-i*.005,.065-i*.005,cyan);
    }
    if(!s.grove && b.hp){
      const angle=Math.atan2(s.x-b.x,b.z-s.z);
      figure(s,'keeper',b.x,b.z,angle,.022);
      if(b.open)ring(b.x,2,b.z,1.9,angle,cyan);
      if(s.stage==='seals')ring(b.x,2.1,b.z,2.2,angle,amber);
      else if(b.timer<.85 && (b.hp>2||b.action%2===0))orb(b.x,1.2,b.z,.4-b.timer*.35,red);
    }
    for(const v of s.bolts)orb(v.x,1.17,v.z,.27,v.returned?cyan:red);
    if(s.guard)ring(s.x,1,s.z,1.1,s.heading,cyan);
    figure(s,'hunter',s.x,s.z,s.heading,.019);
    use(actors);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*12);
    gl.drawArraysInstanced(gl.TRIANGLES,0,geometry.length/3,count);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
  };
}
