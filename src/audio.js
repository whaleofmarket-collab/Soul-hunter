/* Soul Harvest — the sound. Every effect is synthesised: an oscillator with an
   envelope, or a burst of filtered noise, through a limiter. Nothing is
   downloaded. iOS will not let a page make a sound until it has been touched,
   so the context is unlocked by the first touch or keypress anywhere and again
   whenever the phone has suspended it (a call, the screen locking, the app being
   sent to the background). */
(function (G) {
  'use strict';

  var U = G.util;
  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var ready = false;
  var muted = !!U.store.get('muted', false);
  var VOLUME = 0.8;

  function makeNoise(c) {
    var len = Math.floor(c.sampleRate * 1.4);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) { d[i] = Math.random() * 2 - 1; }
    return buf;
  }

  function init() {
    if (ready) { return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      /* the limiter keeps a burst of overlapping shots clean instead of clipped */
      if (ctx.createDynamicsCompressor) {
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 12;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.2;
        master.connect(comp);
        comp.connect(ctx.destination);
      } else {
        master.connect(ctx.destination);
      }
      noiseBuf = makeNoise(ctx);
      ready = true;
    } catch (e) {
      ready = false;
    }
  }

  /* called from inside a gesture: resumes the clock and plays the one silent
     sample iOS wants before it will let anything else through */
  function unlock() {
    if (!ctx) { init(); }
    if (!ctx) { return; }
    if (ctx.state !== 'running') {
      try {
        var p = ctx.resume();
        if (p && p.catch) { p.catch(function () { /* ignore */ }); }
      } catch (e) { /* ignore */ }
    }
    try {
      var s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) { /* ignore */ }
  }

  function resume() { unlock(); }

  function tone(type, f0, f1, dur, vol, delay) {
    if (!ready || muted) { return; }
    try {
      var t = ctx.currentTime + (delay || 0) + 0.005;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(24, f0), t);
      if (f1 && f1 !== f0) {
        o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + dur + 0.04);
    } catch (e) { /* ignore */ }
  }

  function hiss(dur, vol, freq, delay) {
    if (!ready || muted) { return; }
    try {
      var t = ctx.currentTime + (delay || 0) + 0.005;
      var s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(Math.max(240, freq), t);
      f.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.2), t + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, vol), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(master);
      s.start(t, Math.random() * 0.1, dur + 0.05);
    } catch (e) { /* ignore */ }
  }

  var SFX = {
    shoot: function () {
      tone('square', 900, 360, 0.07, 0.1);
      hiss(0.05, 0.09, 3200);
    },
    hit: function () {
      hiss(0.06, 0.12, 2600);
    },
    crit: function () {
      tone('triangle', 1500, 900, 0.06, 0.12);
      hiss(0.05, 0.09, 3200);
    },
    kill: function () {
      hiss(0.22, 0.18, 1500);
      tone('triangle', 260, 90, 0.2, 0.14);
    },
    bossKill: function () {
      hiss(1, 0.32, 1200);
      tone('sawtooth', 190, 45, 1, 0.26);
      tone('sine', 95, 32, 1.3, 0.2, 0.06);
    },
    soul: function () {
      tone('sine', 920, 1560, 0.1, 0.12);
    },
    hurt: function () {
      tone('sawtooth', 220, 70, 0.24, 0.24);
      hiss(0.18, 0.18, 950);
    },
    dash: function () {
      hiss(0.22, 0.16, 2400);
      tone('sine', 400, 900, 0.14, 0.1);
    },
    boss: function () {
      tone('sawtooth', 90, 40, 1, 0.3);
      hiss(0.9, 0.2, 700);
    },
    upgrade: function () {
      tone('triangle', 540, 800, 0.1, 0.16);
      tone('triangle', 800, 1200, 0.12, 0.15, 0.08);
    },
    level: function () {
      tone('sine', 420, 420, 0.16, 0.14);
      tone('sine', 560, 560, 0.16, 0.14, 0.12);
      tone('sine', 760, 760, 0.26, 0.14, 0.24);
    },
    die: function () {
      tone('sawtooth', 320, 40, 1.2, 0.3);
      hiss(0.9, 0.22, 850);
    },
    click: function () {
      tone('square', 340, 340, 0.035, 0.1);
    }
  };

  /* every touch, click or key anywhere is a chance to unlock, and to take the
     clock back after the phone has suspended it */
  function wake() {
    if (ctx && ctx.state === 'running') { return; }
    unlock();
  }
  window.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('touchstart', wake, { passive: true });
  window.addEventListener('touchend', wake, { passive: true });
  window.addEventListener('click', wake, { passive: true });
  window.addEventListener('keydown', wake);

  G.audio = {
    init: init,
    resume: resume,
    play: function (name) {
      if (!ready) { init(); }
      if (!ready) { return; }
      if (ctx.state !== 'running') { unlock(); }
      var fn = SFX[name];
      if (fn) { fn(); }
    },
    isMuted: function () { return muted; },
    setMuted: function (v) {
      muted = !!v;
      U.store.set('muted', muted);
      if (master) {
        master.gain.value = muted ? 0 : VOLUME;
      }
      return muted;
    },
    toggleMute: function () { return G.audio.setMuted(!muted); }
  };
})(window.G);
