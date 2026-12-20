/* Optional Rust backend. Keep the synchronous JS selector during startup. */
(function (G) {
  'use strict';

  function createSelector(core) {
    var capacity = core.capacity();
    var xy = new Float64Array(core.memory.buffer, core.coordinates(), capacity * 2);
    var indices = new Uint32Array(capacity);

    return function (state, x, y, reach, facing) {
      var enemies = state.enemies;
      var total = enemies.length + (state.boss ? 1 : 0);
      if (total > capacity) { return undefined; }
      var count = 0;
      for (var i = 0; i < total; i++) {
        var e = i === enemies.length ? state.boss : enemies[i];
        if (e.dead) { continue; }
        // Mirror hitBody().chest without constructing head and limb objects.
        var top = e.top || e.r * 3.2;
        xy[count * 2] = e.quad ? e.x + (e.face || 1) * e.half * 0.35 : e.x;
        xy[count * 2 + 1] = e.y - top * (e.quad ? 0.46 : 0.62);
        indices[count++] = i;
      }
      var hit = core.select_target(count, x, y, reach, facing || 0);
      if (hit === -1) { return null; }
      if (hit < 0 || hit >= count) { return undefined; }
      return indices[hit] === enemies.length ? state.boss : enemies[indices[hit]];
    };
  }

  G.targeting = { createSelector: createSelector, select: null, status: 'js' };
  if (new URLSearchParams(location.search).get('targeting') !== 'rust') { return; }
  G.targeting.status = 'loading';
  (async function () {
    try {
      var res = await fetch('engine/soul_core.wasm?v=62');
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      var module = await WebAssembly.instantiate(await res.arrayBuffer());
      G.targeting.select = createSelector(module.instance.exports);
      G.targeting.status = 'rust';
    } catch (error) {
      G.targeting.status = 'fallback';
      console.warn('Using JS targeting', error);
    }
  })();
})(window.G);
