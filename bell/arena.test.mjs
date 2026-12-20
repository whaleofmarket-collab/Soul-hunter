import assert from 'node:assert/strict';
import {arenaMesh} from './arena.mjs';

for (const level of [0,1]){
  const mesh=arenaMesh(level);
  assert.deepEqual(mesh,arenaMesh(level));
  assert.ok(mesh.every(Number.isFinite));
  assert.equal(mesh.length%21,0);
  assert.ok(mesh.byteLength<1024*1024);
  let foreground=false,background=false;
  for(let i=0;i<mesh.length;i+=7){
    const [,y,z,nx,ny,nz]=mesh.subarray(i,i+6);
    assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<1e-5);
    assert.ok(z+660>200 && z+660<4000);
    if(z<0){
      assert.ok(y<=0,'Foreground intrudes above combat plane');
      foreground=true;
    }
    if(z>0 && y>200)background=true;
  }
  assert.ok(foreground && background);
  console.log('Act',level+1,mesh.length/21,'triangles',mesh.byteLength,'bytes');
}
