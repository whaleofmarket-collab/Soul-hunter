// Run from repository root with Node 20+. Exercise the real game selector.
import { readFileSync as read } from 'node:fs';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
globalThis.location = { search: '' };
for (const path of ['util', 'targeting', 'game']) {
  const script = read('src/' + path + '.js', 'utf8');
  Function(script.replace('G.gameState = S;', 'G.query = nearestEnemy; G.gameState = S;'))();
}
const core = (await WebAssembly.instantiate(read('engine/soul_core.wasm'))).instance.exports;
const rust = G.targeting.createSelector(core);
const s = G.gameState;
let seed = 193;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function actor() {
  return { x: random()*800, y: random()*400, r: 12, half: 19, face: random()<0.5 ? -1 : 1,
    top: random()<0.5 ? 0 : 55, quad: random()<0.3, dead: random()<0.2 };
}
for (let i=0; i<10000; i++) {
  s.enemies = Array.from({ length: i%100 }, actor);
  s.boss = i%2 ? actor() : null;
  const args = [random()*800, random()*400, random()*500, [-1,1,undefined][i%3]];
  G.targeting.select = null;
  const expected = G.query(...args);
  G.targeting.select = rust;
  assert.equal(G.query(...args), expected);
}
s.enemies = Array.from({length: core.capacity()+1}, actor);
assert.equal(rust(s,0,0,900,0), undefined);
const fallback = G.query(0,0,900,0);
G.targeting.select = null;
assert.equal(fallback, G.query(0,0,900,0));
console.log('10,000 comparisons and overflow fallback passed');
for (const size of [16, 128, 512]) {
  s.enemies = Array.from({length:size}, actor);
  s.boss = null;
  for (const select of [null,rust]) {
    G.targeting.select = select;
    const runs = [];
    let hits = 0;
    for (let trial=0; trial<7; trial++) {
      const start = performance.now();
      for (let i=0; i<5000; i++) {
        if (G.query(i%800,200,300,i%2 ? 1 : -1)) hits++;
      }
      runs.push((performance.now()-start)/5);
    }
    console.log(size, select ? 'Rust' : 'JS', runs.sort((a,b)=>a-b)[3].toFixed(3), 'us/query', hits);
  }
}
