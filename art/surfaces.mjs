// Offline generation of tangent-space normals and packed occlusion, roughness,
// metalness. Heights are inferred from local contrast, not measured scans.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const folder=fileURLToPath(new URL('../assets/textures/',import.meta.url));
const n=512, size=n+'x'+n;
const byte=v=>Math.round(255*Math.min(1,Math.max(0,v)));
function bake(name,strength,rough,metal){
  const source=execFileSync('convert',[folder+name+'.jpg','-resize',size+'!',
    '-colorspace','Gray','-depth','8','gray:-']);
  const normal=Buffer.alloc(n*n*3),orm=Buffer.alloc(n*n*3);
  const at=(x,y)=>source[((y+n)%n)*n+(x+n)%n]/255;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*3;
    let dx=0,dy=0,curvature=0;
    for(const d of [1,2,4,8]){
      const l=at(x-d,y),r=at(x+d,y),u=at(x,y-d),b=at(x,y+d);
      dx+=(l-r)/d;dy+=(b-u)/d;
      curvature+=at(x,y)-(l+r+u+b)*.25;
    }
    const length=Math.hypot(dx,dy,1/strength);
    normal[i]=byte(.5+.5*dx/length);
    normal[i+1]=byte(.5+.5*dy/length);
    normal[i+2]=byte(.5+.5/strength/length);
    const pit=Math.max(-1,Math.min(1,-curvature));
    orm[i]=byte(1-.48*Math.max(0,pit));
    orm[i+1]=byte(rough+.24*pit);
    orm[i+2]=byte(metal*(1-.42*Math.max(0,pit)));
  }
  for(const [suffix,buf] of [['normal',normal],['orm',orm]]){
    execFileSync('convert',['-size',size,'-depth','8','rgb:-','-quality','92',
      folder+name+'-'+suffix+'.webp'],{input:buf});
  }
}
bake('damask',.67,.39,.62);
bake('thistle',.88,.84,0);
bake('mountain_rock',1.25,.78,0);
