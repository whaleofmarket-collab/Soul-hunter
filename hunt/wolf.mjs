import {predatorPose} from '../bell/predator.mjs';

// The combat pose uses forward/up coordinates. Convert to right/up/back
// before computing parent-relative joint transforms.
export function joints(s,w){
  const {hip,shoulder,head,legs,warn,leap,stun}=predatorPose({t:s.t,level:0,beast:w});
  const howl=w.state==='howl'?Math.sin(Math.PI*w.time/1.05):0;
  const list=[];
  function add(name,parent,[f,y],side=0){
    list.push({name,parent,p:[side,y,-f]});
  }
  add('Pelvis',-1,hip);
  add('Chest',0,shoulder);
  add('Skull',1,[head[0]-4*howl,head[1]+6*howl]);
  add('Jaw',2,[head[0]+3-4*howl,head[1]-4-3*warn-4*leap+2*howl]);
  add('Tail',0,[hip[0]-16,hip[1]-4+6*leap],4*Math.sin(s.t*3));
  add('Brush',4,[hip[0]-34,hip[1]-15+11*leap+6*stun],8*Math.sin(s.t*3-.7));
  for(const {side,front,knee,hock,foot} of legs){
    const tag=(side<0?'Left':'Right')+(front?' fore':' hind');
    add(tag+' knee',front?1:0,knee,side*7);
    add(tag+' hock',list.length-1,hock,side*7);
    add(tag+' paw',list.length-1,foot,side*7);
  }
  return list;
}

export function wolfSkin(alpha){
  const bind=joints({t:0},{state:'wait',time:0});
  const positions=[],indices=[],weights=[],bones=[],colors=[];
  const coat=alpha?[.51,.115,.045]:[.29,.39,.5];
  const dark=alpha?[.105,.048,.06]:[.085,.14,.21];
  const bib=alpha?[.88,.41,.13]:[.71,.76,.76];
  const black=[.025,.032,.043],ivory=[1,.84,.59],ember=[1.9,.45,.055];
  // Sections are forward, up, half width, depth, bone, lateral offset,
  // optional second bone and its influence. Each strip shares its seam.
  function loft(rows,color,vertical=false,n=16){
    for(const [j,[f,y,r,d,a,x=0,b=a,t=0]] of rows.entries()){
      const start=positions.length/3;
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n,c=Math.cos(angle),v=Math.sin(angle);
        positions.push(x+r*c,y+(vertical?0:d*v),-f+(vertical?d*v:0));
        bones.push(a,b,0,0);weights.push(1-t,t,0,0);
        const shade=typeof color==='function'?color(v,j):color;
        colors.push(...shade,1);
        if(j){
          const p=start+i,q=start+(i+1)%n;
          if(vertical)indices.push(p-n,q,p,q,p-n,q-n);
          else indices.push(p-n,p,q,q,q-n,p-n);
        }
      }
    }
  }
  const fur=(v,j)=>v>.52?dark:v<-.53&&j>5?bib:coat;
  loft([[-34,33,.2,.2,0],[-31,34,8,9,0],[-24,35,12,13,0],
    [-14,35,10,11,0,0,1,.18],[-5,35,9,10,0,0,1,.4],[5,35,11,14,0,0,1,.65],
    [15,36,13,16,1],[22,38,14,17,1],[28,41,12,15,1,0,2,.34],
    [33,45,11,12,1,0,2,.78],[38,47,10,10,2],[43,46,9,8,2],
    [47,44,6,5,2],[54,44,4.6,3,2],[56,44,.3,.3,2]],fur);
  loft([[53,45,.1,.1,2],[55,45,5,3.3,2],[58,45,3.8,2.4,2],[59,45,.1,.1,2]],black);
  loft([[36,40,.3,.5,3],[42,39,7,3,3],[53,39,4,1.8,3],[55,40,.1,.1,3]],dark);
  loft([[-59,18,.1,.1,5],[-51,23,5,6,5],[-42,29,6,7,4,0,5,.3],[-33,34,4,5,0,0,4,.4],[-25,36,2,2,0]],(v,j)=>j<2?bib:dark);
  for(const k of [-1,1]){
    loft([[32,64,.1,.1,2,k*10],[35,54,4,4,2,k*7],[36,50,5,5,2,k*6]],dark,true);
    loft([[43,48,.1,.1,2,k*8],[45,48,1.8,1.5,2,k*8],[47,48,.1,.1,2,k*6]],ember);
    loft([[51,42,1,1,2,k*4],[50,37,.08,.08,2,k*4]],ivory,true,8);
    if(alpha){
      loft([[26,73,.1,.1,2,k*14],[28,61,2.4,3,2,k*13],[37,52,4,4,2,k*8]],ivory,true);
      for(let i=0;i<5;i++){
        const f=24-i*6;
        loft([[f-9,64-i*2,.1,.1,1,k*9],[f,46,3,5,1,k*7]],ember,true,8);
      }
    }
  }
  for(let i=0;i<4;i++){
    const a=6+3*i,x=i<2?-7:7,front=i%2===0,root=front?1:0;
    const row=(id,r,d)=>[-bind[id].p[2],bind[id].p[1],r,d,id,x];
    const paw=-bind[a+2].p[2];
    loft([[front?21:-22,39,5,7,root,x],[front?20:-21,30,front?5:6,front?6:9,root,x,a,.33],
      row(a,4.2,5),row(a+1,2.7,3),row(a+2,3,3.6),[paw+2,.2,3,4,a+2,x]],(v,j)=>j>2?dark:coat,true);
    loft([[paw-3,3,.2,.2,a+2,x],[paw,3,4,3,a+2,x],[paw+5,2.5,4,2.4,a+2,x],[paw+8,2,.1,.1,a+2,x]],black);
  }
  return {bind,positions,indices,weights,bones,colors};
}

function local(joints,i){
  const {parent,p}=joints[i];
  return parent<0?p:p.map((v,k)=>v-joints[parent].p[k]);
}

export function wolves(B,scene){
  function make(alpha){
    const name=alpha?'Cinder Alpha':'Ash Wolf';
    const {bind,positions,indices,weights,bones,colors}=wolfSkin(alpha);
    const mesh=new B.Mesh(name,scene),rig=new B.Skeleton(name,name,scene),normals=[];
    bind.forEach(({name,parent},i)=>new B.Bone(name,rig,rig.bones[parent]??null,B.Matrix.Translation(...local(bind,i))));
    B.VertexData.ComputeNormals(positions,indices,normals,{useRightHandedSystem:true});
    for(const [kind,data] of Object.entries({position:positions,normal:normals,color:colors,matricesIndices:bones,matricesWeights:weights})){
      mesh.setVerticesData(kind,data);
    }
    mesh.setIndices(indices);
    mesh.skeleton=rig;
    mesh.alwaysSelectAsActiveMesh=true;
    mesh.scaling.setAll(alpha?.027:.023);
    const mat=new B.StandardMaterial(name,scene);
    mat.backFaceCulling=false;mat.twoSidedLighting=true;
    mat.specularColor=new B.Color3(.09,.09,.1);
    mesh.material=mat;
    scene.getLightByName('Moon')?.getShadowGenerator()?.addShadowCaster(mesh);
    return {mesh,rig};
  }
  const pool=new Map();
  return s=>{
    for(const item of pool.values())item.mesh.setEnabled(false);
    const fallen=s.fallen?.grove===s.grove && s.fallen && !s.tide;
    for(const w of fallen?[s.fallen,...s.pack]:s.pack){
      if(w.kind==='oracle'||w.kind==='ray')continue;
      const elite=w.kind==='alpha';
      if(!pool.has(elite))pool.set(elite,make(elite));
      const {mesh,rig}=pool.get(elite),pose=joints(s,w);
      mesh.setEnabled(true);
      const motion=reactionPose(s,w);
      mesh.position.set(w.x+motion.x,motion.lift,w.z+motion.z);
      mesh.rotation.set(motion.pitch,-w.heading,motion.roll);
      mesh.visibility=motion.opacity;
      rig.bones.forEach((bone,i)=>bone.setPosition(B.Vector3.FromArray(local(pose,i))));
    }
  };
}

// Visual displacement only. Hit tests keep using the authoritative body position.
export function reactionPose(s,w){
  const r=w.reaction,age=r?s.t-r.start:Infinity;
  const fallen=w===s.fallen;
  const t=Math.max(0,Math.min(1,age/.35));
  const drop=fallen?t*t*(3-2*t):0;
  const kick=Math.sin(Math.PI*t)*((1-t)*1.6);
  const push=s.reducedMotion?0:kick+drop*1.35;
  return {
    x:(r?.x??0)*push,z:(r?.z??0)*push,
    pitch:s.reducedMotion?0:.24*kick,
    roll:s.reducedMotion?0:(r?.side??1)*(.18*kick+drop*1.45),
    lift:s.reducedMotion?0:.09*kick+drop*(w.kind==='alpha'?.25:.2),
    opacity:fallen?Math.max(0,Math.min(1,(.7-age)/.32)):1
  };
}
