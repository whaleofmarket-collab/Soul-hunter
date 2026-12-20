let core,points;
export function bindCore(exports){
  core=exports;
  points=core && new Float64Array(core.memory.buffer,core.coordinates(),2*core.capacity());
}
export async function initTargets(){
  try{
    const response=await fetch('engine/soul_core.wasm');
    if(!response.ok)throw Error('Missing targeting module');
    const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
    bindCore(instance.exports);
    return 'Rust / WASM';
  }catch(error){bindCore(null);console.warn(error);return 'JS targeting';}
}
export function closest(origin,list){
  if(list.length<2)return list[0]??null;
  if(core && list.length*2<=points.length){
    for(let i=0;i<list.length;i++){
      points[2*i]=list[i].x;points[2*i+1]=list[i].z;
    }
    const i=core.select_target(list.length,origin.x,origin.z,Infinity,0);
    if(i>=0)return list[i];
  }
  const d=p=>(origin.x-p.x)**2+(origin.z-p.z)**2;
  return list.reduce((a,b)=>d(b)<d(a)?b:a);
}
