/* Soul Harvest — shared helpers.
   This file loads first, and everything below is what the rest of the game
   expects to find on window.G when it runs. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return b === undefined ? Math.random() * a : a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function chance(p) { return Math.random() < p; }
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function angTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }
  function approach(v, t, s) { return v < t ? Math.min(v + s, t) : Math.max(v - s, t); }
  function wrapAngle(a) {
    while (a > Math.PI) { a -= TAU; }
    while (a < -Math.PI) { a += TAU; }
    return a;
  }
  function randDir() {
    var a = Math.random() * TAU;
    return { x: Math.cos(a), y: Math.sin(a) };
  }

  /* ---- colour helpers (hex in, css out) ---- */
  function hexToRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
    var n = parseInt(h, 16);
    if (isNaN(n)) { return [255, 255, 255]; }
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function shade(hex, amount) {
    var c = hexToRgb(hex);
    var f = function (v) { return clamp(Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount)), 0, 255); };
    return 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')';
  }

  /* ---- the camera's projection.
     The ground is a plane seen from a high three-quarter angle, so distance
     into the screen is foreshortened while whatever stands on it stays upright.
     A world point (x, y) is drawn at (x - view.x, (y - view.y) * view.ys). ---- */
  var view = {
    x: 0,
    y: 0,
    /* how many screen pixels one world unit is worth: the camera stands close
       enough that the hunter is a readable figure, not a speck on the floor */
    zoom: 1,
    ys: 1,
    refY: 0,
    /* how high above his feet the hunter carries the rifle: the gun, the muzzle
       flash and the bullets all use this one height, so they cannot drift apart */
    gunY: 30,
    sx: function (x) { return (x - view.x) * view.zoom; },
    sy: function (y) { return (y - view.y) * view.zoom; },
    ds: function () { return 1; }
  };

  /* the whole game reads the projection as G.view, so it is published under
     that name as well as on the utilities */
  G.view = view;

  /* ---- persistent bits ---- */
  var store = {
    get: function (k, d) {
      try {
        var v = window.localStorage.getItem('sh.' + k);
        return v === null ? d : JSON.parse(v);
      } catch (e) { return d; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem('sh.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ }
    }
  };

  /* ---- cached soft glow sprite (cheap additive halos) ---- */
  var glowCache = {};
  function glow(color) {
    if (glowCache[color]) { return glowCache[color]; }
    var size = 128;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var g = cv.getContext('2d');
    var grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, rgba(color, 0.9));
    grad.addColorStop(0.3, rgba(color, 0.34));
    grad.addColorStop(0.65, rgba(color, 0.08));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    glowCache[color] = cv;
    return cv;
  }

  G.util = {
    TAU: TAU,
    clamp: clamp,
    lerp: lerp,
    rand: rand,
    randInt: randInt,
    pick: pick,
    chance: chance,
    dist: dist,
    dist2: dist2,
    angTo: angTo,
    approach: approach,
    wrapAngle: wrapAngle,
    randDir: randDir,
    hexToRgb: hexToRgb,
    rgba: rgba,
    shade: shade,
    store: store,
    glow: glow,
    view: view
  };
})(window.G);
