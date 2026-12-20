import {resolutionController} from './quality.mjs';
import {createArena} from './arena.mjs';
// Optional WebGL2 landscape. The foreground stays on the transparent game canvas.
const vertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=vec2(p.x,1.0-p.y);
  gl_Position=vec4(p*2.0-1.0,0.,1.);
}`;

const fragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D landscape;
uniform vec4 scene; // time, land, hunter x, Judgment charge
out vec4 color;

uniform sampler2D grain;
float noise(vec2 p){
  return texture(grain,(p+.5)/128.).r;
}
void main(){
  vec3 base=texture(landscape,uv).rgb;
  if(uv.y<.15 || uv.y>.724){color=vec4(base,1.);return;}
  float t=scene.x;
  vec3 tint=mix(vec3(.32,.85,.77),vec3(1.,.61,.3),scene.y);
  float mask=smoothstep(.15,.38,uv.y)*(1.-smoothstep(.66,.724,uv.y));
  // Drifting dust follows the Salt Cathedral gusts. Keep HUD and floor untouched.
  float drift=mix(.16*t,-.55*cos(t*1.35),scene.y);
  vec2 field=uv*vec2(5.,13.)-vec2(drift,.09*t);
  float density=noise(field)*.65+noise(field*2.3+vec2(t*.06,0.))*.35;
  float ray=noise(vec2(19.*(uv.x+.31*uv.y),.16*t));
  float veil=(smoothstep(.35,.8,density)*.14+ray*ray*ray*ray*.18)*mask;
  vec2 delta=(uv-vec2(scene.z,.65))*vec2(1.78,1.);
  vec3 aura=vec3(.25,.95,.8)*.16*exp(-dot(delta,delta)*67.)*mask;
  color=vec4(base+tint*veil*(1.+scene.w)+aura,1.);
}`;

export function createAtmosphere(front,spatial=false,makeHunter=null,adaptive=false){
  const chooseScale=resolutionController();
  let last=0,previous=-1;
  const surface=document.createElement('canvas');
  surface.width=front.width;
  surface.height=front.height;
  surface.style.cssText='position:absolute;inset:0;pointer-events:none';
  front.dataset.renderer='canvas';
  let gl,program,texture,grain,scene,source,arena,hunter;
  function fallback(){
    front.dataset.renderer='canvas';
    surface.remove();
    if(gl && !gl.isContextLost()){
      if(arena)arena.dispose();
      if(hunter)hunter.dispose();
      if(texture)gl.deleteTexture(texture);
      if(grain)gl.deleteTexture(grain);
      if(program)gl.deleteProgram(program);
    }
    gl=null;
    return false;
  }
  try{
    gl=surface.getContext('webgl2',{alpha:false,antialias:false,depth:spatial});
    if(!gl)return null;
    if(spatial)arena=createArena(gl);
    if(spatial && makeHunter){
      try {hunter=makeHunter(gl);}
      catch(error){console.warn('Using sprite hunter',error);}
    }
    program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    scene=gl.getUniformLocation(program,'scene');
    // Hardware interpolation of a tileable 16 KiB noise field avoids twelve
    // procedural hashes per shaded pixel. Keep landscape on unit zero.
    const values=new Uint8Array(128*128);
    let seed=8141;
    for(let i=0;i<values.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      values[i]=seed>>>24;
    }
    grain=gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,grain);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,128,128,0,gl.RED,gl.UNSIGNED_BYTE,values);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,'grain'),1);
    gl.activeTexture(gl.TEXTURE0);
    texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    surface.addEventListener('webglcontextlost',fallback,{once:true});
    front.style.position='relative';
    front.before(surface);
  }catch(error){
    console.warn('Landscape initialization failed',error);
    fallback();
    return null;
  }
  return (layer,state)=>{
    if(!gl || gl.isContextLost())return false;
    try{
      if(spatial && adaptive){
        const now=performance.now();
        const scale=chooseScale(state.t>previous && last ? now-last : 0);
        last=now;
        previous=state.t;
        if(surface.width!==Math.round(front.width*scale)){
          surface.width=Math.round(front.width*scale);
          surface.height=Math.round(front.height*scale);
          gl.viewport(0,0,surface.width,surface.height);
        }
      }
      if(source!==state.level){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
        if(gl.getError()!==gl.NO_ERROR)return fallback();
        source=state.level;
        front.dataset.renderer=spatial?'3d':'webgl2';
      }
      gl.useProgram(program);
      gl.uniform4f(scene,state.t,state.level,state.x/960,state.beam?1-state.beam.time/3:0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(arena)arena.draw(state);
      if(hunter)hunter.draw(state);
      return hunter?'rig':'landscape';
    }catch(error){
      console.warn('Landscape draw failed',error);
      return fallback();
    }
  };
}
