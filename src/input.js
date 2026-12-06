/* Soul Harvest — walking, aiming, jumping and dashing: touch and keyboard. */
(function (G) {
  'use strict';

  var U = G.util;
  var MAX = 52;   /* max knob travel, css px */
  var DEAD = 5;   /* dead zone */

  var sticks = { L: null, R: null };
  var keys = {};
  var dashQueued = false;
  var jumpQueued = false;
  var canvasEl = null;

  /* ============================================================ key bindings */

  /* every action a keyboard can drive, and the two keys it answers to */
  var ACTIONS = [
    { id: 'left', name: 'Walk left', def: ['A', 'ArrowLeft'] },
    { id: 'right', name: 'Walk right', def: ['D', 'ArrowRight'] },
    { id: 'jump', name: 'Jump', def: ['Space', 'W'] },
    { id: 'dash', name: 'Dash', def: ['Shift', 'E'] },
    /* Escape is deliberately not here: it always pauses and always backs out,
       whatever the layout says, so it is not a key that can be bound */
    { id: 'pause', name: 'Pause', def: ['P', ''] },
    { id: 'mute', name: 'Mute sound', def: ['M'] }
  ];

  var PRETTY = {
    ArrowLeft: '\u2190', ArrowRight: '\u2192', ArrowUp: '\u2191', ArrowDown: '\u2193',
    Space: 'SPACE', Shift: 'SHIFT', Control: 'CTRL', Alt: 'ALT', Escape: 'ESC',
    Enter: 'ENTER', Tab: 'TAB', Backspace: 'BKSP', Meta: 'CMD'
  };

  function keyName(e) {
    var k = e.key;
    if (!k) { return ''; }
    if (k === ' ') { return 'Space'; }
    if (k.length === 1) { return k.toUpperCase(); }
    return k;
  }

  function keyLabel(k) {
    if (!k) { return '\u2014'; }
    return PRETTY[k] || k.toUpperCase();
  }

  function loadBinds() {
    var saved = U.store.get('binds', null) || {};
    var out = {};
    for (var i = 0; i < ACTIONS.length; i++) {
      var a = ACTIONS[i];
      var got = saved[a.id];
      out[a.id] = (got && got.length === 2) ? [got[0] || '', got[1] || ''] : a.def.slice(0, 2);
      if (out[a.id].length < 2) { out[a.id][1] = ''; }
    }
    /* a layout saved by an older build may still hold Escape: it is the way
       back, so it is taken out of every slot and left to the game itself */
    for (var id in out) {
      if (!Object.prototype.hasOwnProperty.call(out, id)) { continue; }
      for (var s = 0; s < 2; s++) {
        if (out[id][s] === 'Escape' || out[id][s] === 'Esc') { out[id][s] = ''; }
      }
    }
    if (!out.pause[0] && !out.pause[1]) { out.pause[0] = 'P'; }
    return out;
  }

  var binds = loadBinds();
  function saveBinds() { U.store.set('binds', binds); }

  var capturing = null;

  function belongs(action, k) {
    var b = binds[action];
    return !!k && (b[0] === k || b[1] === k);
  }

  function down(action) {
    var b = binds[action];
    return !!((b[0] && keys[b[0]]) || (b[1] && keys[b[1]]));
  }

  function actionList() {
    var out = [];
    for (var i = 0; i < ACTIONS.length; i++) {
      out.push({ id: ACTIONS[i].id, name: ACTIONS[i].name, keys: binds[ACTIONS[i].id].slice(0, 2) });
    }
    return out;
  }

  function captureKey(action, slot, cb) {
    capturing = { action: action, slot: slot, cb: cb };
  }

  function isCapturing() { return !!capturing; }

  function cancelCapture(cb) {
    if (capturing && capturing.cb) { capturing.cb(null); }
    capturing = null;
    if (cb) { cb(null); }
  }

  function resetBinds() {
    for (var i = 0; i < ACTIONS.length; i++) {
      binds[ACTIONS[i].id] = ACTIONS[i].def.slice(0, 2);
      if (binds[ACTIONS[i].id].length < 2) { binds[ACTIONS[i].id][1] = ''; }
    }
    saveBinds();
  }

  function makeStick(id, x, y) {
    return { id: id, ox: x, oy: y, x: x, y: y, dx: 0, dy: 0, mag: 0 };
  }

  function updateStick(s) {
    var dx = s.x - s.ox;
    var dy = s.y - s.oy;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > MAX) {
      s.ox += dx * (1 - MAX / d);
      s.oy += dy * (1 - MAX / d);
      dx = s.x - s.ox;
      dy = s.y - s.oy;
      d = MAX;
    }
    if (d < DEAD) {
      s.mag = 0;
      s.dx = 0;
      s.dy = 0;
      return;
    }
    s.mag = Math.min(1, d / MAX);
    s.dx = dx / d;
    s.dy = dy / d;
  }

  function stickForId(id) {
    if (sticks.L && sticks.L.id === id) { return sticks.L; }
    if (sticks.R && sticks.R.id === id) { return sticks.R; }
    return null;
  }

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) { return; }
    G.audio.init();
    G.audio.resume();

    var x = e.clientX;
    var y = e.clientY;
    var side = x < window.innerWidth * 0.5 ? 'L' : 'R';
    if (sticks[side]) {
      side = side === 'L' ? 'R' : 'L';
      if (sticks[side]) { return; }
    }
    sticks[side] = makeStick(e.pointerId, x, y);
    updateStick(sticks[side]);
    if (canvasEl && canvasEl.setPointerCapture) {
      try { canvasEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    if (e.cancelable) { e.preventDefault(); }
  }

  function onMove(e) {
    var s = stickForId(e.pointerId);
    if (!s) { return; }
    s.x = e.clientX;
    s.y = e.clientY;
    updateStick(s);
    if (e.cancelable) { e.preventDefault(); }
  }

  function onUp(e) {
    if (sticks.L && sticks.L.id === e.pointerId) { sticks.L = null; }
    if (sticks.R && sticks.R.id === e.pointerId) { sticks.R = null; }
  }

  function keyDown(e) {
    /* while a binding is being set, the next key is the answer */
    if (capturing) {
      if (e.cancelable) { e.preventDefault(); }
      var asked = capturing;
      var kk = keyName(e);
      capturing = null;
      if (kk === 'Escape' || !kk) {
        if (asked.cb) { asked.cb(null); }
        return;
      }
      /* a key lives in one place only: take it off whatever held it */
      for (var id in binds) {
        if (!Object.prototype.hasOwnProperty.call(binds, id)) { continue; }
        for (var s = 0; s < 2; s++) {
          if (binds[id][s] === kk) { binds[id][s] = ''; }
        }
      }
      binds[asked.action][asked.slot] = kk;
      saveBinds();
      if (asked.cb) { asked.cb(kk); }
      return;
    }

    var k = keyName(e);
    if (!k) { return; }

    /* every menu answers the keyboard as well: the arrows move the highlight,
       Enter presses it, Escape backs out — looked at before any game key */
    if (G.ui && G.ui.keyNav && G.ui.keyNav(k, e)) {
      if (e.cancelable) { e.preventDefault(); }
      return;
    }

    keys[k] = true;

    if (belongs('jump', k)) { jumpQueued = true; }
    else if (belongs('dash', k)) { dashQueued = true; }
    else if (belongs('pause', k)) {
      var st = G.gameState && G.gameState.state;
      if (G.game) {
        if (st === 'playing') { G.game.pause(); }
        else if (st === 'paused') { G.game.resume(); }
      }
    } else if (belongs('mute', k)) {
      if (G.audio) { G.audio.init(); G.audio.toggleMute(); }
      if (G.ui && G.ui.syncMute) { G.ui.syncMute(); }
    }

    /* keep the page from scrolling under the game */
    if (k === 'Space' || k === 'ArrowLeft' || k === 'ArrowRight' ||
        k === 'ArrowUp' || k === 'ArrowDown') {
      if (e.cancelable) { e.preventDefault(); }
    }
  }

  function keyUp(e) {
    var k = keyName(e);
    if (k) { keys[k] = false; }
  }

  /* Escape is the one key nothing can take away: it pauses a land being fought,
     resumes a paused one, cancels a binding, and leaves the rest to the menus.
     It is read in the capture phase, before anything else can swallow it. */
  function escCapture(e) {
    if (!e || (e.key !== 'Escape' && e.key !== 'Esc')) { return; }

    if (capturing) {
      if (e.cancelable) { e.preventDefault(); }
      cancelCapture();
      /* one Escape cancels a binding and goes no further */
      e.stopPropagation();
      return;
    }

    /* an open screen deals with its own Escape, in the menus' own code */
    if (G.ui && G.ui.screenVisible && G.ui.screenVisible()) { return; }

    var st = G.gameState && G.gameState.state;
    if (!G.game || (st !== 'playing' && st !== 'paused')) { return; }
    if (st === 'playing') { G.game.pause(); } else { G.game.resume(); }
    if (e.cancelable) { e.preventDefault(); }
    e.stopPropagation();
  }

  function init(canvas) {
    canvasEl = canvas;

    canvas.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', function () {
      sticks.L = null;
      sticks.R = null;
      keys = {};
    });

    window.addEventListener('keydown', keyDown, { passive: false });
    window.addEventListener('keyup', keyUp);
    /* capture phase: Escape reaches the game even if a page stops it later */
    document.addEventListener('keydown', escCapture, true);

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function moveVec() {
    var s = sticks.L;
    if (s && s.mag > 0) {
      return { x: s.dx * s.mag, y: s.dy * s.mag };
    }
    /* a side view walks one way at a time */
    var kx = 0;
    if (down('left')) { kx -= 1; }
    if (down('right')) { kx += 1; }
    return { x: kx, y: 0 };
  }

  /* null when the player is not steering by hand — the game then auto-aims */
  function aimVec() {
    var s = sticks.R;
    if (s && s.mag > 0.18) {
      return { x: s.dx, y: s.dy, mag: s.mag };
    }
    return null;
  }

  function consumeDash() {
    if (dashQueued) {
      dashQueued = false;
      return true;
    }
    return false;
  }

  function queueDash() {
    dashQueued = true;
  }

  function consumeJump() {
    if (jumpQueued) {
      jumpQueued = false;
      return true;
    }
    return false;
  }

  function queueJump() {
    jumpQueued = true;
  }

  function reset() {
    sticks.L = null;
    sticks.R = null;
    dashQueued = false;
    jumpQueued = false;
    keys = {};
  }

  function drawSticks(ctx) {
    ['L', 'R'].forEach(function (side) {
      var s = sticks[side];
      if (!s) { return; }
      var col = side === 'L' ? '142,240,192' : '200,235,255';
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = 'rgba(' + col + ',0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(s.ox, s.oy, MAX, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = 'rgba(' + col + ',1)';
      ctx.beginPath();
      ctx.arc(s.ox, s.oy, MAX, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = 'rgba(' + col + ',1)';
      ctx.beginPath();
      ctx.arc(s.ox + s.dx * s.mag * MAX, s.oy + s.dy * s.mag * MAX, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  G.input = {
    init: init,
    moveVec: moveVec,
    aimVec: aimVec,
    consumeDash: consumeDash,
    queueDash: queueDash,
    consumeJump: consumeJump,
    queueJump: queueJump,
    reset: reset,
    drawSticks: drawSticks,
    /* keyboard layout */
    isCapturing: isCapturing,
    actionList: actionList,
    captureKey: captureKey,
    cancelCapture: cancelCapture,
    resetBinds: resetBinds,
    keyLabel: keyLabel
  };
})(window.G);
