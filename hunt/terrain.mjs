// Convex boundary in clockwise screen order. The court keeps its circular wall.
export const rim=[[-18,-5],[-10,-16],[7,-17],[19,-7],[16,8],[5,14],[-12,12]];
export const rocks=[
  {x:-5,z:2,r:1.55},{x:1,z:-3,r:1.9},{x:8,z:3,r:1.45},
  {x:-9,z:-8,r:1.6},{x:6,z:-10,r:1.2}
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function constrain(p){
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length];
    const nx=z-v,nz=u-x;
    const k=Math.min(0,((p.x-x)*nx+(p.z-z)*nz)/(nx*nx+nz*nz));
    p.x-=k*nx;p.z-=k*nz;
  }
  for(const b of rocks){
    const d=dist(p,b);
    if(d<b.r){
      p.x=b.x+b.r*(d?(p.x-b.x)/d:1);
      p.z=b.z+b.r*(d?(p.z-b.z)/d:0);
    }
  }
}
export function clear(a,b){
  const x=b.x-a.x,z=b.z-a.z;
  return rocks.every(o=>{
    const t=Math.max(0,Math.min(1,((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1)));
    return Math.hypot(a.x+x*t-o.x,a.z+z*t-o.z)>=o.r-1e-6;
  });
}
// Cache sight lines between points around the stones. Only endpoints move.
const nodes=rocks.flatMap(b=>Array.from({length:8},(_,i)=>({
  x:b.x+(b.r+.35)*Math.cos(i*Math.PI/4),z:b.z+(b.r+.35)*Math.sin(i*Math.PI/4)
})));
const edges=nodes.map(a=>nodes.flatMap((b,i)=>a!==b&&clear(a,b)?[[i,dist(a,b)]]:[]));
export function waypoint(a,b){
  if(clear(a,b))return b;
  const cost=nodes.map(n=>clear(a,n)?dist(a,n):Infinity);
  const first=nodes.slice(),seen=new Set();
  while(seen.size<nodes.length){
    let best=Infinity,i=-1;
    for(let j=0;j<nodes.length;j++){
      if(seen.has(j))continue;
      const score=cost[j]+dist(nodes[j],b);
      if(score<best){best=score;i=j;}
    }
    if(i<0)break;
    if(clear(nodes[i],b))return first[i];
    seen.add(i);
    for(const [j,d] of edges[i]){
      if(cost[i]+d<cost[j]){
        cost[j]=cost[i]+d;
        first[j]=first[i];
      }
    }
  }
  return b;
}
