// Normalised span and chord keep the glowing edges attached during a dive.
export function rayPose(s,w){
  const c=Math.cos(w.heading),d=Math.sin(w.heading);
  const {dive=0,stun=0,warn=0}=w.pose||{};
  const glide=Math.max(0,1-dive-stun-warn);
  const phase=s.t*5.4+w.heading;
  const h=.49*stun+.74*dive+1.58*warn+(1.26+.13*Math.sin(phase))*glide;
  const at=(x,y,z)=>[w.x+x*c+z*d,h+y,w.z+x*d-z*c];
  function wing(k,u,v){
    const span=(1.77-.71*dive)*u;
    const flap=-.28*stun+.78*warn-.26*dive+.46*glide*Math.sin(phase-u*2.7-v*1.1);
    const y=u*flap+.17*Math.sin(Math.PI*v)*(1-u)+.07*Math.sin(Math.PI*u);
    const z=.54-u*(.8+.81*dive)-v*(1.46-1.42*u);
    return at(k*span,y,z);
  }
  return {at,wing};
}

// Two reusable double-sided membranes per ray. Topology stays fixed.
export function membranes(B,scene){
  const span=16,chord=8,n=(span+1)*(chord+1);
  const material=new B.StandardMaterial('Glacial silk',scene);
  material.backFaceCulling=false;
  material.twoSidedLighting=true;
  material.emissiveColor=new B.Color3(.015,.06,.12);
  material.specularColor=new B.Color3(.35,.68,.86);
  const pool=[];
  function make(){
    const mesh=new B.Mesh('Ray fins',scene);
    const pos=new Float32Array(2*n*3),normal=new Float32Array(pos.length);
    const colors=[],indices=[];
    for(let side=0;side<2;side++)for(let i=0;i<=span;i++)for(let j=0;j<=chord;j++){
      const u=i/span,v=j/chord,vein=.5+.5*Math.cos(v*Math.PI*8);
      colors.push(.06+.13*u,.19+.42*u+.12*vein,.48+.4*u+.11*vein,1);
      if(!i||!j)continue;
      const a=side*n+i*(chord+1)+j,b=a-chord-1;
      indices.push(...(side?[a,b,b-1,a,b-1,a-1]:[a,b-1,b,a,a-1,b-1]));
    }
    mesh.setVerticesData('position',pos,true);
    mesh.setVerticesData('normal',normal,true);
    mesh.setVerticesData('color',colors);
    mesh.setIndices(indices);
    mesh.material=material;
    mesh.alwaysSelectAsActiveMesh=true;
    return {mesh,update(wing){
      let offset=0;
      for(const k of [-1,1])for(let i=0;i<=span;i++)for(let j=0;j<=chord;j++){
        pos.set(wing(k,i/span,j/chord),offset);
        offset+=3;
      }
      B.VertexData.ComputeNormals(pos,indices,normal,{useRightHandedSystem:true});
      mesh.updateVerticesData('position',pos);
      mesh.updateVerticesData('normal',normal);
    }};
  }
  return s=>{
    const count=s.tide?s.pack.length:0;
    while(pool.length<count)pool.push(make());
    pool.forEach((item,i)=>{
      item.mesh.setEnabled(i<count);
      if(i<count)item.update(rayPose(s,s.pack[i]).wing);
    });
  };
}
