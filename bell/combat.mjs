// The event and phase order mirrors engine/src/combat.rs.
const phases=['hunt','warn','leap','stun'];
const events=['none','damage','reflect','arrive','expire','stun'];

export function rustCombat(core){
  if(typeof core.predator_step!=='function' || typeof core.bolt_step!=='function'){
    throw new Error('Missing combat exports');
  }
  const out=new Float64Array(core.memory.buffer,core.combat_result(),4);
  return {
    hunt(s){
      const b=s.beast;
      const previous=b.state;
      const event=core.predator_step(b.x,b.time,b.dir,phases.indexOf(b.state),s.x,s.guard>0);
      b.x=out[0];
      b.time=out[1];
      b.dir=out[2];
      b.state=phases[out[3]];
      if(previous==='hunt' && b.state==='warn') b.target=Math.max(38,Math.min(922,b.x+b.dir*350));
      return events[event];
    },
    bolt(s,b,target){
      const event=core.bolt_step(b.x,b.vx,b.returned,target,s.x,s.guard>0);
      b.x=out[0];
      b.vx=out[1];
      return events[event];
    }
  };
}

export async function loadCombat(){
  if(new URLSearchParams(location.search).get('combat')==='js') return null;
  try {
    const response=await fetch('engine/soul_core.wasm?v=63');
    if(!response.ok) throw new Error('HTTP '+response.status);
    const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
    return rustCombat(instance.exports);
  } catch(error) {
    console.warn('Using JS combat',error);
    return null;
  }
}
