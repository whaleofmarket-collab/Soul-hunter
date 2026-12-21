import {rim} from './terrain.mjs';

const clamp=x=>Math.min(1,Math.max(0,x));
const tau=2*Math.PI;
// Keep the entire walkable region and the nearest grid cells level. The
// shoulder camera can swing out past the rim, so raise only distant ground.
export function elevation(x,z,area){
  let outside=Math.hypot(x,z)-12;
  if(area===1){
    outside=-Infinity;
    for(let i=0;i<rim.length;i++){
      const [a,b]=rim[i],[u,v]=rim[(i+1)%rim.length];
      outside=Math.max(outside,((x-a)*(v-b)-(z-b)*(u-a))/Math.hypot(u-a,v-b));
    }
  }
  const fade=clamp((outside-5.8)/10);
  const relief=1.6+.77*Math.sin(x*.48+z*.31)+.54*Math.cos(z*.73-x*.62);
  return fade*fade*(3-2*fade)*relief*(area===1?1.38:1);
}

// Periodic height fields for worn paving, furrowed loam and tidal ripples.
export function reliefMap(area,n=256){
  const heights=new Float32Array(n*n),pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=tau*x/n,v=tau*y/n;
    const grit=.12*Math.sin(37*u+23*v)*Math.cos(29*v-19*u);
    const fold=Math.sin(4*u+Math.sin(3*v))+Math.cos(5*v-Math.sin(2*u));
    let h=fold*.4+grit;
    if(area===0){
      const row=y*6/n;
      const col=x*4/n+Math.floor(row)*.5;
      const edge=Math.min(Math.abs(row-Math.round(row)),Math.abs(col-Math.round(col))*1.5);
      h+=2.1*clamp((edge+.008*grit)/.055);
    }else if(area===1)h+=.36*Math.sin(12*u+fold)*Math.cos(15*v-3*u);
    else h=.72*Math.sin(9*v+1.6*fold)+.27*Math.cos(8*u-2*v+fold);
    heights[y*n+x]=h;
  }
  const at=(x,y)=>heights[((y+n)%n)*n+(x+n)%n];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1);
    const scale=127/Math.hypot(dx,dy,1),i=4*(y*n+x);
    pixels[i]=128+scale*dx;pixels[i+1]=128+scale*dy;
    pixels[i+2]=128+scale;pixels[i+3]=255;
  }
  return pixels;
}

export function landscape(B,scene,ground,floors){
  const vertices=ground.getVerticesData('position'),indices=ground.getIndices();
  const normals=ground.getVerticesData('normal'),colors=new Float32Array(vertices.length/3*4);
  ground.setVerticesData('color',colors,true);
  const maps=[];
  let last=-1,previous;
  return (area,detail,t)=>{
    if(last!==area){
      for(let i=0;i<vertices.length;i+=3){
        const x=vertices[i],z=vertices[i+2];
        vertices[i+1]=elevation(x,z,area);
        const bands=Math.cos(x*.74+Math.sin(z*.7))*Math.sin(z*.91-x*.35);
        const shade=.79+.17*bands;
        const j=i/3*4;
        colors[j]=shade;
        colors[j+1]=area===1?shade*.87:shade;
        colors[j+2]=area===2?1:shade;
        colors[j+3]=1;
      }
      // Preserve the winding of the ground builder, independent of scene handedness.
      B.VertexData.ComputeNormals(vertices,indices,normals);
      if(normals[1]<0)for(let i=0;i<normals.length;i++)normals[i]*=-1;
      ground.updateVerticesData('position',vertices,true);
      ground.updateVerticesData('normal',normals);
      ground.updateVerticesData('color',colors);
    }
    const mat=floors[area];
    if(area!==0 && (previous!==detail||last!==area)){
      if(detail && !maps[area]){
        const tex=B.RawTexture.CreateRGBATexture(reliefMap(area),256,256,scene,true,false);
        tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE;
        tex.uScale=tex.vScale=[14,22,12][area];
        tex.level=[.75,.6,.42][area];
        maps[area]=tex;
      }
      mat.bumpTexture=detail?maps[area]:null;
    }
    previous=detail;last=area;
    if(area===2 && detail){
      maps[area].vOffset=.036*t;
      maps[area].uOffset=.035*Math.sin(t*.6);
    }
  };
}
