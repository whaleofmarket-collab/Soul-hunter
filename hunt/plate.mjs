// Each row describes an elliptical section of a plate in chest space.
// y, half width, depth, lateral offset, forward offset, front dip
export function plateSections(){
  const groups=Array.from({length:3},()=>({positions:[],indices:[]}));
  function shell(material,rows){
    const {positions,indices}=groups[material],n=32;
    for(const [j,[y,w,d,x=0,z=0,dip=0]] of rows.entries()){
      const start=positions.length/3;
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n,c=Math.cos(a),ridge=Math.max(0,c)**10;
        positions.push(x+w*Math.sin(a),y-dip*ridge,-z-d*c*(1+.1*ridge));
        if(j){
          const p=start+i,q=start+(i+1)%n;
          indices.push(p-n,p,q,q,q-n,p-n);
        }
      }
    }
  }
  // Sallet with a recessed luminous slit and pointed bevor.
  shell(0,[[.212,.192,.191,0,0,.022],[.25,.187,.195],[.334,.15,.166,0,-.024],[.39,.075,.09,0,-.05],[.412,.001,.001,0,-.06]]);
  shell(1,[[.207,.197,.199,0,0,.022],[.226,.196,.2,0,0,.021]]);
  shell(2,[[.173,.184,.198,0,0,.023],[.2,.186,.198,0,0,.024]]);
  shell(0,[[.102,.194,.164,0,0,.065],[.168,.199,.204,0,0,.024]]);
  shell(1,[[.15,.202,.207,0,0,.025],[.164,.202,.207,0,0,.025]]);
  // The brow ridge bridges the visor and tapers up the crown.
  shell(1,[[.114,.002,.003,0,.235],[.194,.024,.016,0,.223],
    [.24,.031,.024,0,.212],[.326,.024,.021,0,.161],[.398,.01,.024,0,.045],[.417,.003,.008,0,-.055]]);
  shell(1,[[-.323,.003,.008,0,.254],[-.186,.071,.025,0,.27],[-.099,.003,.008,0,.271]]);
  shell(2,[[-.27,.002,.006,0,.286],[-.187,.038,.015,0,.293],[-.135,.002,.008,0,.285]]);
  // Overlapping cuirass and gilt lower edges.
  for(let i=0;i<3;i++){
    const y=-.405+i*.122,r=.183+i*.027;
    shell(0,[[y,r,r*.91,0,.017,.067],[y+.149,r+.016,r*.94,0,.021,.057]]);
    shell(1,[[y-.009,r+.004,r*.94,0,.017,.067],[y+.012,r+.004,r*.94,0,.017,.067]]);
  }
  for(const k of [-1,1]){
    shell(1,[[.145,.019,.04,k*.182,0],[.284,.034,.064,k*.173,.006],
      [.358,.024,.04,k*.205,-.05],[.46,.001,.003,k*.217,-.129]]);
    for(let i=0;i<3;i++){
      const y=-.165+i*.086,x=k*(.326-.019*i),r=.16+.016*i;
      shell(0,[[y,r,r,x],[y+.075,r*.88,r*.93,x],[y+.14,.035,.05,x-.026*k]]);
      shell(1,[[y-.012,r+.006,r+.006,x],[y+.012,r+.005,r+.005,x]]);
    }
  }
  return groups;
}

export function armor(B,scene){
  const root=new B.TransformNode('Warden harness',scene);
  const palette=[[.17,.29,.39],[.94,.53,.14],[.04,.82,1]];
  plateSections().forEach(({positions,indices},i)=>{
    const mesh=new B.Mesh(['Blued steel','Gilt edges','Soul glass'][i],scene);
    const normals=[];
    B.VertexData.ComputeNormals(positions,indices,normals,{useRightHandedSystem:true});
    mesh.setVerticesData('position',positions);
    mesh.setVerticesData('normal',normals);
    mesh.setIndices(indices);
    const mat=new B.PBRMaterial(mesh.name,scene);
    mat.backFaceCulling=false;
    mat.twoSidedLighting=true;
    mat.albedoColor=new B.Color3(...palette[i]);
    mat.metallic=[.59,.66,0][i];
    mat.roughness=[.36,.27,.15][i];
    if(i===2)mat.emissiveColor=mat.albedoColor;
    mesh.material=mat;
    mesh.parent=root;
  });
  return anchor=>{
    root.setEnabled(!!anchor);
    if(!anchor)return;
    root.position.set(...anchor.position);
    root.rotation.y=-anchor.yaw;
  };
}
