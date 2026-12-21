import assert from 'node:assert/strict';
import {elevation,reliefMap} from './landscape.mjs';
import {rim} from './terrain.mjs';

for(const area of [0,1,2]){
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180;
    assert.equal(elevation(12*Math.cos(a),12*Math.sin(a),area),0);
    assert.ok(elevation(38*Math.cos(a),38*Math.sin(a),area)>0);
  }
  const pixels=reliefMap(area);
  assert.equal(pixels.length,256*256*4);
  for(let i=0;i<pixels.length;i+=4){
    const len=Math.hypot(pixels[i]-128,pixels[i+1]-128,pixels[i+2]-128);
    assert.ok(Math.abs(len-127)<2 && pixels[i+2]>128 && pixels[i+3]===255);
  }
}
for(const [x,z] of rim){
  for(const dx of [-1.2,1.2])for(const dz of [-1.2,1.2]){
    assert.equal(elevation(x+dx,z+dz,1),0);
  }
}
console.log('Traversal margins, distant relief and all three normal maps passed');
