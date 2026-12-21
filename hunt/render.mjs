import {graphics} from './quality.mjs';
import {geometry as createGeometry} from './geometry.mjs';
import {camera,radius} from './world.mjs';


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
uniform float shield,grove,tide;
float ring(float r,float w){return 1.-smoothstep(w,w+.025,abs(r));}
void main(){
  vec3 ray=normalize(forward+.59*(uv.x*aspect*right+uv.y*up));
  vec3 haze=mix(vec3(.105,.225,.258),vec3(.58,.195,.093),grove);
  haze=mix(haze,vec3(.18,.48,.65),tide);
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
  if(tide>.5){
    float wave=sin(p.y*4.5+time+sin(p.x*1.6)+cos(p.y*1.3));
    floorColor=albedo*vec3(.16,.42,.58)+vec3(.02,.08,.12)*smoothstep(.72,1.,wave);
  }
  float d=distance(p,hunter);
  floorColor+=vec3(.06,.32,.28)*exp(-d*1.25);
  floorColor*=1.-.85*exp(-d*d*4.);
  if(grove+tide<.5)floorColor+=vec3(.44,.12,.02)*exp(-distance(p,boss)*.74);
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
  const names=['eye','forward','right','up','aspect','time','hunter','boss','shield','grove','tide','pulse','seals[0]'];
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
  const tideFloor=surface('plains_ground.jpg',true);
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
  const build=createGeometry();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,1800*12*4,gl.DYNAMIC_DRAW);
  for(let i=1;i<=3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,16*(i-1));
    gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  let previousRegion;
  return s=>{
    const [width,height]=graphics.size(innerWidth,innerHeight,devicePixelRatio);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
    }
    const {eye,f,r,u}=camera(s);
    function use(p){
      gl.useProgram(p.p);
      gl.uniform3fv(p.eye,eye);gl.uniform3fv(p.forward,f);gl.uniform3fv(p.right,r);gl.uniform3fv(p.up,u);
      gl.uniform1f(p.aspect,width/height);gl.uniform1f(p.time,s.reducedMotion?0:s.t);
    }
    use(sky);
    gl.bindTexture(gl.TEXTURE_2D,s.tide?tideFloor:s.grove?groveFloor:courtFloor);
    const b=s.boss,p=s.pulses[0];
    gl.uniform2f(sky.hunter,s.x,s.z);gl.uniform2f(sky.boss,b.x,b.z);
    gl.uniform1f(sky.tide,s.tide?1:0);
    gl.uniform1f(sky.grove,s.grove?1:0);
    gl.uniform1f(sky.shield,s.guard?1:0);
    gl.uniform3f(sky.pulse,p?.x||0,p?.z||0,p?p.time/1.1:0);
    const seals=new Float32Array(9);
    s.seals.forEach((v,i)=>seals.set([v.x,v.z,1],i*3));
    gl.uniform3fv(sky['seals[0]'],seals);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const {data,count,base,region}=build(s,graphics.level.motes);
    use(actors);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
    const offset=region===previousRegion?base*12:0;
    gl.bufferSubData(gl.ARRAY_BUFFER,offset*4,data,offset,count*12-offset);
    previousRegion=region;
    gl.drawArraysInstanced(gl.TRIANGLES,0,geometry.length/3,count);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
  };
}
