/* Soul Harvest — baked art, drawn in the side-on projection.
   The world is painted once into offscreen canvases (the ground and the canopy
   overlay), and so is every sprite that only ever turns: the rifle, the soul
   orbs, the shadows and the decals. The creature painters below are the first
   single-pose art; src/rig.js paints the animated walk cycles now. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var U = G.util;
  var TAU = U.TAU;
  var PI = Math.PI;
  var SS = 3;

  /* ============================================================ surfaces */

  function surface(w, h) {
    var cv = document.createElement('canvas');
    cv.width = Math.max(4, Math.round(w * SS));
    cv.height = Math.max(4, Math.round(h * SS));
    var c = cv.getContext('2d');
    c.scale(SS, SS);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    return { cv: cv, c: c };
  }

  function silhouetteOf(cv) {
    var out = document.createElement('canvas');
    out.width = cv.width;
    out.height = cv.height;
    var c = out.getContext('2d');
    c.drawImage(cv, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, out.width, out.height);
    return out;
  }

  /* ============================================================ painting */

  function rgba(hex, a) { return U.rgba(hex, a); }

  /* rounded organic form with a lit side and a dark terminator */
  function form(c, x, y, rx, ry, lit, mid, edge) {
    var g = c.createRadialGradient(
      x - rx * 0.36, y - ry * 0.44, Math.min(rx, ry) * 0.05,
      x, y, Math.max(rx, ry) * 1.08
    );
    g.addColorStop(0, lit);
    g.addColorStop(0.44, mid);
    g.addColorStop(0.84, edge);
    g.addColorStop(1, edge);
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  function rim(c, x, y, rx, ry, color, alpha, a0, a1, lw) {
    c.strokeStyle = rgba(color, alpha);
    c.lineWidth = lw || 1.3;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, a0, a1);
    c.stroke();
  }

  function strands(c, count, x, y, r0, r1, color, aMin, aMax, len) {
    for (var i = 0; i < count; i++) {
      var a = U.rand(TAU);
      var rr = U.rand(r0, r1);
      var sx = x + Math.cos(a) * rr;
      var sy = y + Math.sin(a) * rr;
      c.strokeStyle = rgba(color, U.rand(aMin, aMax));
      c.lineWidth = U.rand(0.5, 1.1);
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo(
        sx + Math.cos(a + 0.3) * len * 0.6, sy + Math.sin(a + 0.3) * len * 0.6,
        sx + Math.cos(a + 0.5) * len, sy + Math.sin(a + 0.5) * len
      );
      c.stroke();
    }
  }

  function speckle(c, count, x, y, rx, ry, color, aMin, aMax, size) {
    for (var i = 0; i < count; i++) {
      var a = U.rand(TAU);
      var r = Math.sqrt(Math.random());
      c.globalAlpha = U.rand(aMin, aMax);
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r,
        U.rand(size * 0.35, size), U.rand(size * 0.3, size * 0.8), U.rand(TAU), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  function drips(c, count, x, y, spread, color, len) {
    for (var i = 0; i < count; i++) {
      var sx = x + U.rand(-spread, spread);
      var sy = y + U.rand(-2, 2);
      var l = U.rand(len * 0.4, len);
      c.strokeStyle = rgba(color, U.rand(0.3, 0.66));
      c.lineWidth = U.rand(0.7, 1.7);
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo(sx + U.rand(-1.2, 1.2), sy + l * 0.55, sx + U.rand(-0.8, 0.8), sy + l);
      c.stroke();
    }
  }

  function withClip(c, path, paint) {
    c.save();
    path(c);
    c.clip();
    paint(c);
    c.restore();
  }

  function fillAll(c, style, n) {
    c.fillStyle = style;
    c.fillRect(-n, -n, n * 2, n * 2);
  }

  /* ============================================================ the hunter */

  function hunterSprite() {
    var sz = 54;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* long weathered cloak, hanging behind (+y) */
    var cloak = function (cc) {
      cc.beginPath();
      cc.moveTo(-10.5, -8);
      cc.quadraticCurveTo(-15.5, 6, -12.5, 19.5);
      cc.quadraticCurveTo(-6, 22.5, 0, 21.5);
      cc.quadraticCurveTo(6, 22.5, 12.5, 19.5);
      cc.quadraticCurveTo(15.5, 6, 10.5, -8);
      cc.closePath();
    };
    withClip(c, cloak, function (cc) {
      var g = cc.createLinearGradient(0, -9, 0, 22);
      g.addColorStop(0, '#254b3a');
      g.addColorStop(0.45, '#163127');
      g.addColorStop(1, '#08120e');
      fillAll(cc, g, 26);
      /* cloth folds */
      for (var i = 0; i < 9; i++) {
        var fx = -11 + i * 2.7;
        cc.strokeStyle = i % 2 ? 'rgba(0,0,0,0.34)' : 'rgba(150,220,190,0.07)';
        cc.lineWidth = U.rand(0.9, 2.1);
        cc.beginPath();
        cc.moveTo(fx * 0.55, -6);
        cc.quadraticCurveTo(fx * 0.9, 8, fx, 21);
        cc.stroke();
      }
      /* hem grime */
      var hg = cc.createLinearGradient(0, 12, 0, 23);
      hg.addColorStop(0, 'rgba(0,0,0,0)');
      hg.addColorStop(1, 'rgba(0,0,0,0.6)');
      fillAll(cc, hg, 26);
      speckle(cc, 40, 0, 16, 12, 6, '#000000', 0.05, 0.22, 1.4);
    });
    rim(c, 0, 6, 12.4, 15, '#8ef0c0', 0.16, PI * 0.82, PI * 1.62, 1.2);

    /* legs */
    [[-4.6, 1], [4.6, -1]].forEach(function (side) {
      var x = side[0];
      var g = c.createLinearGradient(x - 3, 8, x + 3, 18);
      g.addColorStop(0, '#20402f');
      g.addColorStop(1, '#0a1710');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 3.3, 7);
      c.quadraticCurveTo(x - 3.8, 14, x - 2.6, 19);
      c.lineTo(x + 2.8, 19);
      c.quadraticCurveTo(x + 3.6, 14, x + 3.3, 7);
      c.closePath();
      c.fill();
      /* boot */
      c.fillStyle = '#100f0c';
      c.beginPath();
      c.ellipse(x, 19, 3.5, 2.3, 0, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(190,220,205,0.12)';
      c.beginPath();
      c.ellipse(x - 1, 18.4, 1.6, 0.8, 0, 0, TAU);
      c.fill();
    });

    /* torso: padded leather over cloth */
    var torso = function (cc) {
      cc.beginPath();
      cc.moveTo(-9.4, -7);
      cc.quadraticCurveTo(-10.4, 0, -6.4, 8.4);
      cc.quadraticCurveTo(0, 11, 6.4, 8.4);
      cc.quadraticCurveTo(10.4, 0, 9.4, -7);
      cc.quadraticCurveTo(0, -11, -9.4, -7);
      cc.closePath();
    };
    withClip(c, torso, function (cc) {
      var g = cc.createLinearGradient(-10, -10, 10, 10);
      g.addColorStop(0, '#3f6a53');
      g.addColorStop(0.5, '#26473a');
      g.addColorStop(1, '#0d1a15');
      fillAll(cc, g, 24);
      /* chest volume */
      var v = cc.createRadialGradient(-4, -4, 1, -2, -2, 14);
      v.addColorStop(0, 'rgba(255,255,255,0.18)');
      v.addColorStop(1, 'rgba(255,255,255,0)');
      fillAll(cc, v, 24);
      /* under-shadow */
      var o = cc.createRadialGradient(0, 8, 1, 0, 8, 11);
      o.addColorStop(0, 'rgba(0,0,0,0.55)');
      o.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, o, 24);
      /* leather straps */
      cc.strokeStyle = 'rgba(24,17,11,0.85)';
      cc.lineWidth = 2.4;
      cc.beginPath();
      cc.moveTo(-8, -6);
      cc.lineTo(7, 7);
      cc.stroke();
      cc.strokeStyle = 'rgba(196,150,86,0.32)';
      cc.lineWidth = 0.8;
      cc.beginPath();
      cc.moveTo(-8.4, -6.6);
      cc.lineTo(6.6, 6.4);
      cc.stroke();
      /* buckle */
      cc.fillStyle = '#b99b5c';
      cc.fillRect(-1.4, -0.6, 3, 2.2);
      cc.fillStyle = 'rgba(255,255,255,0.5)';
      cc.fillRect(-1.4, -0.6, 3, 0.6);
    });

    /* belt + pouches */
    c.fillStyle = '#1a140d';
    c.beginPath();
    c.ellipse(0, 8.2, 6.6, 2.2, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#33261a';
    c.beginPath();
    c.ellipse(-4.6, 9.4, 2.4, 2.6, 0, 0, TAU);
    c.ellipse(4.8, 9.2, 2, 2.3, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,220,160,0.16)';
    c.beginPath();
    c.ellipse(-4.9, 8.5, 1.6, 0.7, 0, 0, TAU);
    c.fill();

    /* shoulder mantle */
    c.fillStyle = '#1d3529';
    c.beginPath();
    c.moveTo(-10.4, -6.5);
    c.quadraticCurveTo(-6, -10.6, 0, -10.2);
    c.quadraticCurveTo(6, -10.6, 10.4, -6.5);
    c.quadraticCurveTo(5.5, -2.6, 0, -3.4);
    c.quadraticCurveTo(-5.5, -2.6, -10.4, -6.5);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(142,240,192,0.18)';
    c.lineWidth = 1;
    c.stroke();

    /* hood, pulled up and forward */
    var hood = function (cc) {
      cc.beginPath();
      cc.moveTo(-6.8, -10.4);
      cc.quadraticCurveTo(-8.2, -18.4, 0, -19.6);
      cc.quadraticCurveTo(8.2, -18.4, 6.8, -10.4);
      cc.quadraticCurveTo(0, -8.2, -6.8, -10.4);
      cc.closePath();
    };
    withClip(c, hood, function (cc) {
      var g = cc.createLinearGradient(-7, -19, 7, -8);
      g.addColorStop(0, '#2f5a45');
      g.addColorStop(1, '#0c1c15');
      fillAll(cc, g, 22);
      /* face void */
      var v = cc.createRadialGradient(0, -13.4, 0.5, 0, -12.6, 5.4);
      v.addColorStop(0, 'rgba(0,0,0,0.92)');
      v.addColorStop(0.72, 'rgba(4,10,7,0.86)');
      v.addColorStop(1, 'rgba(4,10,7,0)');
      fillAll(cc, v, 22);
    });

    /* the eyes inside the hood */
    [-2, 2].forEach(function (ex) {
      var g = c.createRadialGradient(ex, -12.6, 0, ex, -12.6, 3.2);
      g.addColorStop(0, 'rgba(200,255,220,0.95)');
      g.addColorStop(0.35, 'rgba(120,240,180,0.55)');
      g.addColorStop(1, 'rgba(120,240,180,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(ex, -12.6, 3.2, 0, TAU);
      c.fill();
      c.fillStyle = '#eafff2';
      c.beginPath();
      c.arc(ex, -12.6, 0.9, 0, TAU);
      c.fill();
    });

    /* hood rim light */
    rim(c, 0, -13.6, 7.6, 6.4, '#8ef0c0', 0.34, PI * 0.78, PI * 1.5, 1.4);

    /* forearms */
    c.strokeStyle = '#2b4a3a';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-7.4, -3.4);
    c.quadraticCurveTo(-9, -8, -5.4, -10.6);
    c.moveTo(7.4, -3.4);
    c.quadraticCurveTo(9, -8, 5.4, -10.6);
    c.stroke();
    /* wraps */
    c.strokeStyle = 'rgba(220,206,176,0.22)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-7.6, -6.4);
    c.lineTo(-6.2, -6.9);
    c.moveTo(7.6, -6.4);
    c.lineTo(6.2, -6.9);
    c.stroke();

    /* bone charms on the belt */
    c.fillStyle = 'rgba(226,216,180,0.85)';
    c.beginPath();
    c.arc(2.6, 9.8, 0.9, 0, TAU);
    c.arc(3.6, 11, 0.7, 0, TAU);
    c.fill();

    return { cv: s.cv, size: sz };
  }

  function rifleSprite() {
    var sz = 48;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* the hands closed round the grip and the forend: short and dark, so the
       weapon reads as something he is holding */
    c.strokeStyle = '#1a2a21';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-2.6, 6.6);
    c.quadraticCurveTo(-1.2, 3.4, -0.2, 1.6);
    c.moveTo(2.4, 5.8);
    c.quadraticCurveTo(1.6, 3.2, 0.6, 1.2);
    c.stroke();

    /* the stock: slim and tapered, with a butt plate */
    var g1 = c.createLinearGradient(-2, 0, 2, 0);
    g1.addColorStop(0, '#6b4a2c');
    g1.addColorStop(0.4, '#3d2a19');
    g1.addColorStop(1, '#170f08');
    c.fillStyle = g1;
    c.beginPath();
    c.moveTo(-1.8, 0.6);
    c.lineTo(1.8, 0.6);
    c.quadraticCurveTo(2.0, 6.6, 2.4, 10.4);
    c.quadraticCurveTo(0, 11.6, -2.4, 10.4);
    c.quadraticCurveTo(-2.0, 6.6, -1.8, 0.6);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,224,176,0.18)';
    c.fillRect(-1.7, 0.8, 0.9, 9.2);
    c.fillStyle = '#0f0e0c';
    c.beginPath();
    c.moveTo(2.4, 10.2);
    c.quadraticCurveTo(0, 11.4, -2.4, 10.2);
    c.lineTo(-2.4, 11.4);
    c.quadraticCurveTo(0, 12.8, 2.4, 11.4);
    c.closePath();
    c.fill();

    /* the pistol grip and the trigger guard */
    c.fillStyle = '#241a12';
    c.beginPath();
    c.moveTo(1.2, 1.6);
    c.lineTo(3.4, 2.2);
    c.lineTo(3.9, 5.8);
    c.lineTo(2.4, 6.2);
    c.closePath();
    c.fill();
    c.strokeStyle = '#33302a';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(0.9, 2.6);
    c.quadraticCurveTo(3.0, 3.2, 3.7, 5.0);
    c.stroke();

    /* the magazine under the receiver */
    c.fillStyle = '#1d2327';
    c.beginPath();
    c.moveTo(0.9, -5.8);
    c.lineTo(2.9, -5.4);
    c.lineTo(3.2, -1.0);
    c.lineTo(1.1, -0.8);
    c.closePath();
    c.fill();

    /* the receiver, with the bolt handle out of its side */
    var g2 = c.createLinearGradient(-2.4, -8, 2.4, 0);
    g2.addColorStop(0, '#7d898f');
    g2.addColorStop(0.42, '#333c40');
    g2.addColorStop(1, '#12171a');
    c.fillStyle = g2;
    c.fillRect(-1.9, -8, 3.8, 8.6);
    c.fillStyle = '#8b979d';
    c.beginPath();
    c.ellipse(2.6, -2.6, 1.2, 0.7, 0.35, 0, TAU);
    c.fill();

    /* the barrel, and the forend over the lower half of it */
    var g3 = c.createLinearGradient(-1.2, 0, 1.2, 0);
    g3.addColorStop(0, '#6d7a80');
    g3.addColorStop(0.45, '#333b40');
    g3.addColorStop(1, '#0f1416');
    c.fillStyle = g3;
    c.fillRect(-0.85, -20, 1.7, 12.4);

    var g4 = c.createLinearGradient(-2, -14, 1.8, -7);
    g4.addColorStop(0, '#4e3421');
    g4.addColorStop(1, '#1a110a');
    c.fillStyle = g4;
    c.beginPath();
    c.moveTo(-1.7, -7.6);
    c.lineTo(1.6, -7.4);
    c.lineTo(1.4, -13.6);
    c.quadraticCurveTo(0, -14.8, -1.4, -13.6);
    c.closePath();
    c.fill();

    /* the muzzle brake, at the end of the barrel */
    c.fillStyle = '#1e2528';
    c.fillRect(-1.5, -22, 3.0, 2.6);
    c.fillStyle = 'rgba(206,236,242,0.32)';
    c.fillRect(-1.5, -22, 3.0, 0.6);

    /* the scope, above the receiver on two mounts */
    c.fillStyle = '#0e1416';
    c.fillRect(-4.0, -15.6, 2.8, 6.6);
    c.fillStyle = '#2a3337';
    c.fillRect(-3.7, -15.2, 2.2, 5.8);
    c.fillStyle = 'rgba(150,240,200,0.5)';
    c.fillRect(-3.7, -15.2, 2.2, 1.0);
    c.fillStyle = '#1b2124';
    c.fillRect(-1.9, -14.8, 1.1, 1.4);
    c.fillRect(-1.9, -11.0, 1.1, 1.4);

    /* the sling, hanging under the weapon */
    c.strokeStyle = 'rgba(28,22,15,0.85)';
    c.lineWidth = 1.0;
    c.beginPath();
    c.moveTo(-2.2, -4.0);
    c.quadraticCurveTo(-4.4, 2.0, -2.2, 8.4);
    c.stroke();

    return { cv: s.cv, size: sz };
  }

  /* ============================================================ humanoids */

  var HUMANOID = {
    zombie: {
      size: 58, shoulders: 10.2, hunch: 0.6, arms: 'reach', headR: 6.3, armLen: 15.5,
      skin: '#8a9a6c', skinLight: '#b8c68f', skinDark: '#3d462c',
      cloth: '#3a342a', clothDark: '#171410', clothLight: '#5c5343',
      bone: '#d6cca9', eye: '#b6ff6a', blood: '#5a1216',
      jaw: true, ribs: true, boneArm: true, hair: false
    },
    runner: {
      size: 50, shoulders: 8.4, hunch: 0.85, arms: 'reach', headR: 5.7, armLen: 14,
      skin: '#95a873', skinLight: '#c4d295', skinDark: '#3a4327',
      cloth: '#2f3324', clothDark: '#12150d', clothLight: '#4e5836',
      bone: '#d6cca9', eye: '#ffe36e', blood: '#4e1013',
      jaw: true, ribs: true, boneArm: false, hair: true
    }
  };

  function drawLegPart(c, cfg, x, side) {
    var hipY = 7.2;
    var footY = 17.2;
    var g = c.createLinearGradient(x - 3.2, hipY, x + 3.2, footY);
    g.addColorStop(0, side < 0 ? U.shade(cfg.cloth, -0.15) : cfg.cloth);
    g.addColorStop(1, cfg.clothDark);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - 3.1, hipY);
    c.quadraticCurveTo(x - 3.7, 12.4, x - 2.5, footY);
    c.lineTo(x + 2.7, footY);
    c.quadraticCurveTo(x + 3.5, 12.4, x + 3.1, hipY);
    c.closePath();
    c.fill();
    /* knee */
    c.fillStyle = 'rgba(255,255,255,0.06)';
    c.beginPath();
    c.ellipse(x - 0.9, 11.8, 1.5, 2.2, 0, 0, TAU);
    c.fill();
    /* foot */
    c.fillStyle = cfg.clothDark;
    c.beginPath();
    c.ellipse(x, footY + 0.4, 3.2, 2, 0, 0, TAU);
    c.fill();
    /* torn hem */
    c.strokeStyle = 'rgba(0,0,0,0.5)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x - 2.4, footY - 2.6);
    c.lineTo(x - 0.6, footY - 1.4);
    c.stroke();
  }

  function drawArmPart(c, cfg, x, y, side, far) {
    var reach = cfg.arms === 'reach';
    var len = cfg.armLen || 13;
    var hx = x + side * (reach ? 2.6 : 4.4);
    var hy = y + (reach ? -len : len * 0.72);
    var skin = far ? U.shade(cfg.skin, -0.32) : cfg.skin;

    c.strokeStyle = skin;
    c.lineWidth = far ? 3.2 : 3.8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      x + side * (reach ? 4.4 : 5),
      y + (reach ? -len * 0.46 : len * 0.36),
      hx, hy
    );
    c.stroke();

    /* shoulder joint */
    c.fillStyle = far ? U.shade(cfg.skin, -0.28) : cfg.skinLight;
    c.beginPath();
    c.arc(x, y + 0.6, 2.5, 0, TAU);
    c.fill();

    /* forearm highlight */
    c.strokeStyle = far ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.16)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(x + side * 1.2, y - 1);
    c.quadraticCurveTo(x + side * 3.4, y + (reach ? -len * 0.3 : len * 0.3), hx - 0.6, hy - 1.2);
    c.stroke();

    if (cfg.boneArm && far) {
      c.strokeStyle = cfg.bone;
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(x + side * 1.6, y + 1.5);
      c.quadraticCurveTo(x + side * 4, y - len * 0.45, hx, hy - 2);
      c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(hx - 1, hy - 2.6);
      c.lineTo(hx + 1.4, hy - 1);
      c.stroke();
    }

    /* hand */
    c.fillStyle = far ? U.shade(cfg.skin, -0.24) : cfg.skinLight;
    c.beginPath();
    c.arc(hx, hy, 2.2, 0, TAU);
    c.fill();

    /* fingers */
    c.strokeStyle = far ? U.shade(cfg.skin, -0.4) : U.shade(cfg.skin, -0.1);
    c.lineWidth = 0.9;
    for (var i = 0; i < 3; i++) {
      var fa = (reach ? -PI / 2 : PI / 2) + (i - 1) * 0.45;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(hx + Math.cos(fa) * 2.4, hy + Math.sin(fa) * 2.4);
      c.stroke();
    }
  }

  function drawHeadPart(c, cfg, x, y, r) {
    /* neck shadow */
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.beginPath();
    c.ellipse(x, y + r * 0.9, r * 0.7, r * 0.4, 0, 0, TAU);
    c.fill();

    /* skull */
    form(c, x, y, r, r * 0.96, cfg.skinLight, cfg.skin, cfg.skinDark);

    /* dead cheek hollows */
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.beginPath();
    c.ellipse(x - r * 0.42, y + r * 0.28, r * 0.3, r * 0.4, 0.4, 0, TAU);
    c.ellipse(x + r * 0.42, y + r * 0.28, r * 0.3, r * 0.4, -0.4, 0, TAU);
    c.fill();

    /* eye sockets */
    [-1, 1].forEach(function (sgn) {
      var ex = x + sgn * r * 0.36;
      var ey = y - r * 0.16;
      var g = c.createRadialGradient(ex, ey, 0.2, ex, ey, r * 0.42);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.72)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(ex, ey, r * 0.42, 0, TAU);
      c.fill();
      /* the glow that keeps it moving */
      var eg = c.createRadialGradient(ex, ey, 0, ex, ey, r * 0.3);
      eg.addColorStop(0, rgba(cfg.eye, 0.95));
      eg.addColorStop(0.4, rgba(cfg.eye, 0.35));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, ey, r * 0.3, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(ex, ey, 0.72, 0, TAU);
      c.fill();
    });

    if (cfg.jaw) {
      /* hanging jaw and teeth */
      c.fillStyle = 'rgba(12,10,8,0.88)';
      c.beginPath();
      c.ellipse(x, y + r * 0.62, r * 0.42, r * 0.3, 0, 0, TAU);
      c.fill();
      c.fillStyle = cfg.bone;
      for (var i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(x + i * r * 0.14, y + r * 0.42);
        c.lineTo(x + i * r * 0.14 + 0.5, y + r * 0.42);
        c.lineTo(x + i * r * 0.14 + 0.25, y + r * 0.62);
        c.closePath();
        c.fill();
      }
      /* dried blood at the mouth */
      c.fillStyle = rgba(cfg.blood, 0.5);
      c.beginPath();
      c.ellipse(x, y + r * 0.72, r * 0.3, r * 0.12, 0, 0, TAU);
      c.fill();
    }

    if (cfg.hair) {
      strands(c, 26, x, y - r * 0.3, r * 0.2, r * 0.95, '#241f1a', 0.15, 0.45, 4.2);
    }

    /* scalp shading + rim */
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.beginPath();
    c.ellipse(x, y - r * 0.55, r * 0.82, r * 0.42, 0, PI, TAU);
    c.fill();
    rim(c, x, y, r * 0.98, r * 0.94, '#d9ffd0', 0.2, PI * 0.85, PI * 1.45, 1.2);
  }

  function humanoidSprite(cfg) {
    var sz = cfg.size;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    var shW = cfg.shoulders;
    var hunch = cfg.hunch;
    var chestY = -3.4 - hunch * 1.4;
    var headY = -13 - hunch * 2.6;

    /* far arm first, so the torso overlaps it */
    drawArmPart(c, cfg, -shW * 0.6, chestY - 1.4, -1, true);

    drawLegPart(c, cfg, -4.4, -1);
    drawLegPart(c, cfg, 4.4, 1);

    /* torso */
    var torso = function (cc) {
      cc.beginPath();
      cc.moveTo(-shW * 0.92, chestY - 4.2);
      cc.quadraticCurveTo(-shW * 1.04, chestY + 4, -shW * 0.6, 7.6);
      cc.quadraticCurveTo(0, 10.4, shW * 0.6, 7.6);
      cc.quadraticCurveTo(shW * 1.04, chestY + 4, shW * 0.92, chestY - 4.2);
      cc.quadraticCurveTo(0, chestY - 8, -shW * 0.92, chestY - 4.2);
      cc.closePath();
    };
    withClip(c, torso, function (cc) {
      var g = cc.createLinearGradient(-shW, chestY - 8, shW, 9);
      g.addColorStop(0, cfg.clothLight);
      g.addColorStop(0.42, cfg.cloth);
      g.addColorStop(1, cfg.clothDark);
      fillAll(cc, g, 26);

      var v = cc.createRadialGradient(-shW * 0.38, chestY - 2, 1, -shW * 0.2, chestY, 15);
      v.addColorStop(0, 'rgba(255,255,255,0.16)');
      v.addColorStop(1, 'rgba(255,255,255,0)');
      fillAll(cc, v, 26);

      var o = cc.createRadialGradient(0, 9, 1, 0, 9, 12);
      o.addColorStop(0, 'rgba(0,0,0,0.55)');
      o.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, o, 26);

      /* rents in the cloth */
      for (var i = 0; i < 5; i++) {
        var rx = U.rand(-shW * 0.8, shW * 0.8);
        var ry = U.rand(chestY - 4, 8);
        cc.strokeStyle = 'rgba(0,0,0,0.55)';
        cc.lineWidth = U.rand(0.8, 1.8);
        cc.beginPath();
        cc.moveTo(rx, ry);
        cc.lineTo(rx + U.rand(-3, 3), ry + U.rand(2, 6));
        cc.stroke();
      }
      /* grime */
      speckle(cc, 30, 0, 2, shW * 0.85, 8, '#000000', 0.04, 0.18, 1.5);
      speckle(cc, 14, 0, 3, shW * 0.8, 7, cfg.blood, 0.1, 0.34, 1.6);
    });

    /* exposed ribs */
    if (cfg.ribs) {
      c.save();
      torso(c);
      c.clip();
      c.strokeStyle = rgba(cfg.bone, 0.55);
      c.lineWidth = 1;
      for (var r = 0; r < 3; r++) {
        var ry2 = chestY - 1 + r * 2.2;
        c.beginPath();
        c.moveTo(-shW * 0.5, ry2);
        c.quadraticCurveTo(0, ry2 + 1.6, shW * 0.5, ry2 - 0.4);
        c.stroke();
      }
      c.fillStyle = 'rgba(70,10,12,0.5)';
      c.beginPath();
      c.ellipse(0, chestY, shW * 0.4, 4, 0, 0, TAU);
      c.fill();
      c.restore();
    }

    /* blood running down the front */
    drips(c, 6, 0, 7, shW * 0.6, cfg.blood, 5.5);

    /* near arm */
    drawArmPart(c, cfg, shW * 0.62, chestY - 1.6, 1, false);

    /* ragged shoulder cloth */
    c.fillStyle = cfg.clothDark;
    c.beginPath();
    c.moveTo(-shW * 0.9, chestY - 3.4);
    c.quadraticCurveTo(0, chestY - 7.4, shW * 0.9, chestY - 3.4);
    c.quadraticCurveTo(shW * 0.3, chestY - 1, 0, chestY - 1.6);
    c.quadraticCurveTo(-shW * 0.3, chestY - 1, -shW * 0.9, chestY - 3.4);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.lineWidth = 0.9;
    c.stroke();

    drawHeadPart(c, cfg, 0, headY, cfg.headR);

    /* skin texture over the whole figure */
    strands(c, 40, 0, 0, 2, 12, cfg.skinDark, 0.05, 0.16, 2.6);

    return { cv: s.cv, size: sz };
  }

  /* ============================================================ birds */

  var BIRDS = {
    crow: {
      size: 40, wing: 30,
      body: '#2b2c39', bodyLight: '#4c4f63', bodyDark: '#0d0e16',
      beak: '#c8b071', eye: '#ff7a4a', feather: '#161a26'
    },
    vulture: {
      size: 46, wing: 34,
      body: '#6d5138', bodyLight: '#95724d', bodyDark: '#241a12',
      beak: '#d8c79a', eye: '#ffb45c', feather: '#2c2016'
    },
    scarab: {
      size: 34, wing: 26,
      body: '#8c6a2c', bodyLight: '#d0a54f', bodyDark: '#241a08',
      beak: '#e6cf8a', eye: '#ffe08a', feather: '#3a2c10'
    }
  };

  function birdBody(cfg) {
    var sz = cfg.size;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* tail feathers (behind, +y) */
    c.fillStyle = cfg.feather;
    for (var i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * 1.1, 3);
      c.quadraticCurveTo(i * 2.4, 10, i * 3.4, 15);
      c.quadraticCurveTo(i * 1.2, 12, i * 0.4, 6);
      c.closePath();
      c.fill();
    }

    /* body */
    var g = c.createLinearGradient(-5, -8, 5, 8);
    g.addColorStop(0, cfg.bodyLight);
    g.addColorStop(0.5, cfg.body);
    g.addColorStop(1, cfg.bodyDark);
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, 4.8, 8.2, 0, 0, TAU);
    c.fill();

    /* breast volume */
    var v = c.createRadialGradient(-1.6, -3, 0.5, -0.6, -1, 7);
    v.addColorStop(0, 'rgba(255,255,255,0.2)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = v;
    c.beginPath();
    c.ellipse(0, 0, 4.8, 8.2, 0, 0, TAU);
    c.fill();

    /* feather layering */
    for (var f = 0; f < 14; f++) {
      var fy = -6 + f * 0.9;
      c.strokeStyle = rgba(cfg.feather, U.rand(0.18, 0.42));
      c.lineWidth = 0.7;
      c.beginPath();
      c.arc(0, fy + 3, 3.4 - f * 0.08, PI * 1.15, PI * 1.85);
      c.stroke();
    }

    /* head */
    form(c, 0, -8.4, 3.6, 3.2, cfg.bodyLight, cfg.body, cfg.bodyDark);

    /* beak */
    var bg = c.createLinearGradient(0, -13, 0, -9);
    bg.addColorStop(0, cfg.beak);
    bg.addColorStop(1, U.shade(cfg.beak, -0.45));
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(0, -14.6);
    c.lineTo(-1.9, -9.4);
    c.lineTo(1.9, -9.4);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)';
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(0, -14.2);
    c.lineTo(0, -9.6);
    c.stroke();

    /* eyes */
    [-1, 1].forEach(function (sg) {
      var ex = sg * 1.9;
      var eg = c.createRadialGradient(ex, -9, 0, ex, -9, 2.2);
      eg.addColorStop(0, rgba(cfg.eye, 0.95));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -9, 2.2, 0, TAU);
      c.fill();
      c.fillStyle = '#120c08';
      c.beginPath();
      c.arc(ex, -9, 0.95, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(ex - 0.3, -9.3, 0.35, 0, TAU);
      c.fill();
    });

    /* talons */
    c.strokeStyle = '#8d7a52';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-1.6, 6);
    c.lineTo(-2.6, 9);
    c.moveTo(1.6, 6);
    c.lineTo(2.6, 9);
    c.stroke();

    return { cv: s.cv, size: sz };
  }

  function birdWing(cfg) {
    var sz = cfg.wing;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(0, sz / 2);
    c.scale(k * 1.1, k * 1.1);

    /* the wing grows outward from x = 0 */
    var g = c.createLinearGradient(0, -8, 26, 6);
    g.addColorStop(0, cfg.bodyDark);
    g.addColorStop(0.5, cfg.body);
    g.addColorStop(1, cfg.feather);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, -3.4);
    c.quadraticCurveTo(9, -8.4, 24, -4.6);
    c.quadraticCurveTo(18, -1.4, 11, 0.6);
    c.quadraticCurveTo(20, 3.2, 23, 4.6);
    c.quadraticCurveTo(10, 8.6, 0, 3.6);
    c.closePath();
    c.fill();

    /* primary feathers */
    for (var i = 0; i < 7; i++) {
      var fx = 6 + i * 2.6;
      c.strokeStyle = rgba(cfg.feather, 0.5);
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(fx, -3.4 + i * 0.2);
      c.lineTo(fx + 3.4, -5.2 + i * 1.1);
      c.stroke();
    }
    /* leading edge highlight */
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(1, -3.2);
    c.quadraticCurveTo(10, -7.4, 23, -4.4);
    c.stroke();

    return { cv: s.cv, size: sz };
  }

  /* ============================================================ quadrupeds */

  var QUADS = {
    wolf: {
      size: 60, len: 1.16, wide: 1,
      coat: '#585463', coatLight: '#8b8798', coatDark: '#22212a',
      belly: '#9a97a4', eye: '#ffc94a', fang: '#f2ecd8', claw: '#cfc7a8'
    },
    boar: {
      size: 86, len: 1.04, wide: 1.34,
      coat: '#6b513c', coatLight: '#9a7757', coatDark: '#231810',
      belly: '#8a6b50', eye: '#ff6a3a', fang: '#f6efdb', claw: '#d8c9a2'
    },
    hyena: {
      size: 58, len: 1.1, wide: 1.02,
      coat: '#8c7850', coatLight: '#c0a771', coatDark: '#332a17',
      belly: '#b09765', eye: '#ffe066', fang: '#f6efdb', claw: '#cfc7a8'
    }
  };

  function quadSprite(cfg) {
    var sz = cfg.size;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    var len = cfg.len;
    var wide = cfg.wide;

    /* tail */
    c.strokeStyle = cfg.coatDark;
    c.lineWidth = 2.6 * wide;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 8 * len);
    c.quadraticCurveTo(2.4, 14 * len, 1.2, 19 * len);
    c.stroke();
    c.strokeStyle = rgba(cfg.coatLight, 0.25);
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-0.4, 8.4 * len);
    c.quadraticCurveTo(1.8, 13.6 * len, 0.6, 18.4 * len);
    c.stroke();

    /* legs */
    [[-4.2 * wide, -1], [4.2 * wide, 1]].forEach(function (leg) {
      var lx = leg[0];
      c.strokeStyle = cfg.coatDark;
      c.lineWidth = 3.4 * wide;
      c.beginPath();
      c.moveTo(lx, 2);
      c.lineTo(lx + leg[1] * 0.8, 8.4 * len);
      c.stroke();
      c.strokeStyle = rgba(cfg.claw, 0.85);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(lx + leg[1] * 0.8 - 1.2, 8.6 * len);
      c.lineTo(lx + leg[1] * 0.8 + 1.2, 8.6 * len);
      c.stroke();
    });

    /* haunches */
    form(c, 0, 6 * len, 5.4 * wide, 4.6, cfg.coatLight, cfg.coat, cfg.coatDark);

    /* ribcage */
    var body = function (cc) {
      cc.beginPath();
      cc.ellipse(0, -1.5, 6.2 * wide, 9.4 * len, 0, 0, TAU);
    };
    withClip(c, body, function (cc) {
      var g = cc.createLinearGradient(-7 * wide, -8, 7 * wide, 8);
      g.addColorStop(0, cfg.coatLight);
      g.addColorStop(0.45, cfg.coat);
      g.addColorStop(1, cfg.coatDark);
      fillAll(cc, g, 26);
      /* spine shadow */
      var sp = cc.createLinearGradient(0, -9, 0, 9);
      sp.addColorStop(0, 'rgba(0,0,0,0.5)');
      sp.addColorStop(0.35, 'rgba(0,0,0,0.06)');
      sp.addColorStop(1, 'rgba(0,0,0,0.4)');
      fillAll(cc, sp, 26);
      /* belly */
      cc.fillStyle = rgba(cfg.belly, 0.35);
      cc.beginPath();
      cc.ellipse(0, 3.4, 3.4 * wide, 5, 0, 0, TAU);
      cc.fill();
      /* ribs */
      cc.strokeStyle = 'rgba(255,255,255,0.07)';
      cc.lineWidth = 0.9;
      for (var i = 0; i < 4; i++) {
        cc.beginPath();
        cc.arc(0, 2 + i * 1.6, 4.4 * wide - i * 0.3, PI * 1.1, PI * 1.9);
        cc.stroke();
      }
    });

    /* fur */
    for (var f = 0; f < 60; f++) {
      var a = U.rand(TAU);
      var rr = U.rand(2, 6);
      var fx = Math.cos(a) * rr * wide;
      var fy = Math.sin(a) * rr * len;
      c.strokeStyle = rgba(Math.random() < 0.5 ? cfg.coatDark : cfg.coatLight, U.rand(0.08, 0.3));
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6);
      c.stroke();
    }

    /* shoulders */
    form(c, 0, -5.4 * len, 5.6 * wide, 4.2, cfg.coatLight, cfg.coat, cfg.coatDark);

    /* head */
    var headY = -11.4 * len;
    form(c, 0, headY, 4.6 * wide, 4.4, cfg.coatLight, cfg.coat, cfg.coatDark);

    /* ears */
    [-1, 1].forEach(function (sg) {
      c.fillStyle = cfg.coatDark;
      c.beginPath();
      c.moveTo(sg * 3, headY - 2.6);
      c.lineTo(sg * 4.6 * wide, headY - 6.4);
      c.lineTo(sg * 1.4, headY - 4.2);
      c.closePath();
      c.fill();
      c.fillStyle = rgba(cfg.belly, 0.4);
      c.beginPath();
      c.moveTo(sg * 3, headY - 3);
      c.lineTo(sg * 4, headY - 5.4);
      c.lineTo(sg * 2.2, headY - 4);
      c.closePath();
      c.fill();
    });

    /* muzzle */
    form(c, 0, headY - 4.2, 2.9 * wide, 2.6, cfg.coatLight, cfg.coat, cfg.coatDark);
    c.fillStyle = '#120d0a';
    c.beginPath();
    c.ellipse(0, headY - 6, 1.2, 0.8, 0, 0, TAU);
    c.fill();

    if (cfg.fang) {
      c.fillStyle = cfg.fang;
      [-1.4, 1.4].forEach(function (fx) {
        c.beginPath();
        c.moveTo(fx, headY - 4.6);
        c.lineTo(fx + 0.9, headY - 4.6);
        c.lineTo(fx + 0.45, headY - 1.4);
        c.closePath();
        c.fill();
      });
    }
    if (cfg.wide > 1.2) {
      /* boar tusks */
      c.strokeStyle = cfg.fang;
      c.lineWidth = 1.8;
      [-1, 1].forEach(function (sg) {
        c.beginPath();
        c.moveTo(sg * 2.4, headY - 3.6);
        c.quadraticCurveTo(sg * 5.4, headY - 4.6, sg * 4.4, headY - 8.4);
        c.stroke();
      });
    }

    /* eyes */
    [-1, 1].forEach(function (sg) {
      var ex = sg * 2.1 * wide;
      var ey = headY - 1.6;
      var eg = c.createRadialGradient(ex, ey, 0, ex, ey, 2.2);
      eg.addColorStop(0, rgba(cfg.eye, 0.95));
      eg.addColorStop(0.45, rgba(cfg.eye, 0.3));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, ey, 2.2, 0, TAU);
      c.fill();
      c.fillStyle = '#0d0805';
      c.beginPath();
      c.arc(ex, ey, 1, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath();
      c.arc(ex - 0.3, ey - 0.35, 0.36, 0, TAU);
      c.fill();
    });

    /* back rim light */
    rim(c, 0, -1.5, 6.2 * wide, 9.4 * len, '#dff0ff', 0.16, PI * 0.9, PI * 1.55, 1.3);

    return { cv: s.cv, size: sz };
  }

  /* ============================================================ brute (yeti) */

  function bruteSprite() {
    var sz = 84;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* shaggy legs */
    [-5, 5].forEach(function (lx) {
      c.strokeStyle = '#63798a';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(lx, 5);
      c.lineTo(lx * 1.15, 15);
      c.stroke();
      c.fillStyle = '#1d2a33';
      c.beginPath();
      c.ellipse(lx * 1.15, 16, 3.4, 2.2, 0, 0, TAU);
      c.fill();
    });

    /* torso */
    var body = function (cc) {
      cc.beginPath();
      cc.moveTo(-10.5, -8);
      cc.quadraticCurveTo(-12.5, 2, -8.5, 8);
      cc.quadraticCurveTo(0, 11, 8.5, 8);
      cc.quadraticCurveTo(12.5, 2, 10.5, -8);
      cc.quadraticCurveTo(0, -12.5, -10.5, -8);
      cc.closePath();
    };
    withClip(c, body, function (cc) {
      var g = cc.createLinearGradient(-11, -10, 11, 9);
      g.addColorStop(0, '#cfe1ec');
      g.addColorStop(0.45, '#93aec0');
      g.addColorStop(1, '#33454f');
      fillAll(cc, g, 26);
      var o = cc.createRadialGradient(0, 8, 1, 0, 8, 13);
      o.addColorStop(0, 'rgba(0,0,0,0.5)');
      o.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, o, 26);
      /* ice plates */
      for (var i = 0; i < 7; i++) {
        var px = U.rand(-9, 9);
        var py = U.rand(-8, 6);
        cc.fillStyle = 'rgba(220,245,255,0.28)';
        cc.beginPath();
        cc.moveTo(px, py);
        cc.lineTo(px + U.rand(2, 4), py + U.rand(1, 3));
        cc.lineTo(px + U.rand(-1, 2), py + U.rand(3, 6));
        cc.closePath();
        cc.fill();
      }
    });

    /* glowing core through the ice */
    var cg = c.createRadialGradient(-1, -1, 0, -1, -1, 7);
    cg.addColorStop(0, 'rgba(190,250,255,0.85)');
    cg.addColorStop(0.5, 'rgba(120,220,255,0.34)');
    cg.addColorStop(1, 'rgba(120,220,255,0)');
    c.fillStyle = cg;
    c.beginPath();
    c.arc(-1, -1, 7, 0, TAU);
    c.fill();

    /* shaggy fur */
    strands(c, 90, 0, 0, 4, 11, '#4d6472', 0.1, 0.35, 3.4);
    strands(c, 40, 0, 0, 5, 10, '#e6f6ff', 0.08, 0.26, 2.6);

    /* arms */
    [-1, 1].forEach(function (sg) {
      c.strokeStyle = sg < 0 ? '#7d95a6' : '#a6bccb';
      c.lineWidth = 5.4;
      c.beginPath();
      c.moveTo(sg * 9, -7);
      c.quadraticCurveTo(sg * 13.6, -1, sg * 11.6, 6);
      c.stroke();
      c.fillStyle = sg < 0 ? '#5f7787' : '#c8dbe6';
      c.beginPath();
      c.arc(sg * 11.6, 6.6, 3, 0, TAU);
      c.fill();
      /* claws */
      c.strokeStyle = '#f2fbff';
      c.lineWidth = 1.2;
      for (var i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(sg * (11.6 + i * 0.6 - 0.6), 8);
        c.lineTo(sg * (11.6 + i * 0.6 - 0.6) + sg * 0.8, 10.6);
        c.stroke();
      }
    });

    /* head */
    form(c, 0, -13, 5.6, 5.2, '#d6e9f4', '#8fa8b8', '#2c3d47');
    /* brow ridge */
    c.fillStyle = 'rgba(20,32,40,0.75)';
    c.beginPath();
    c.ellipse(0, -14.6, 4.8, 1.8, 0, 0, TAU);
    c.fill();
    /* eyes */
    [-1, 1].forEach(function (sg) {
      var eg = c.createRadialGradient(sg * 2.1, -12.8, 0, sg * 2.1, -12.8, 2.6);
      eg.addColorStop(0, 'rgba(210,255,255,0.95)');
      eg.addColorStop(1, 'rgba(120,230,255,0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(sg * 2.1, -12.8, 2.6, 0, TAU);
      c.fill();
      c.fillStyle = '#eafcff';
      c.beginPath();
      c.arc(sg * 2.1, -12.8, 0.8, 0, TAU);
      c.fill();
    });
    /* jaw */
    c.fillStyle = 'rgba(15,24,30,0.8)';
    c.beginPath();
    c.ellipse(0, -9.4, 2.8, 1.4, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#f2fbff';
    c.beginPath();
    c.moveTo(-1.6, -10);
    c.lineTo(-0.6, -10);
    c.lineTo(-1.1, -8);
    c.closePath();
    c.moveTo(1.6, -10);
    c.lineTo(0.6, -10);
    c.lineTo(1.1, -8);
    c.closePath();
    c.fill();

    /* shoulder ice spikes */
    [[-8.4, -9, -1], [8.4, -9, 1]].forEach(function (sp) {
      c.fillStyle = 'rgba(226,248,255,0.9)';
      c.beginPath();
      c.moveTo(sp[0], sp[1]);
      c.lineTo(sp[0] + sp[2] * 5.4, sp[1] - 7.6);
      c.lineTo(sp[0] + sp[2] * 1.6, sp[1] - 1.6);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(120,190,220,0.5)';
      c.beginPath();
      c.moveTo(sp[0] + sp[2] * 1.6, sp[1] - 1.6);
      c.lineTo(sp[0] + sp[2] * 5.4, sp[1] - 7.6);
      c.lineTo(sp[0] + sp[2] * 2.8, sp[1] + 0.4);
      c.closePath();
      c.fill();
    });

    rim(c, 0, -2, 11, 13, '#d9f6ff', 0.2, PI * 0.85, PI * 1.5, 1.5);

    return { cv: s.cv, size: sz };
  }

  /* ============================================================ floater (shade) */

  function floaterSprite() {
    var sz = 58;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 48;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* tattered robe, no legs */
    var robe = function (cc) {
      cc.beginPath();
      cc.moveTo(-7.5, -10);
      cc.quadraticCurveTo(-13, 2, -10.5, 12);
      cc.quadraticCurveTo(-6, 15.4, -3, 12.6);
      cc.quadraticCurveTo(0, 16, 3, 12.6);
      cc.quadraticCurveTo(6, 15.4, 10.5, 12);
      cc.quadraticCurveTo(13, 2, 7.5, -10);
      cc.quadraticCurveTo(0, -14.5, -7.5, -10);
      cc.closePath();
    };
    withClip(c, robe, function (cc) {
      var g = cc.createLinearGradient(-10, -13, 10, 15);
      g.addColorStop(0, '#6a5f9c');
      g.addColorStop(0.42, '#3a3159');
      g.addColorStop(1, '#100c1c');
      fillAll(cc, g, 26);
      for (var i = 0; i < 8; i++) {
        var fx = -9 + i * 2.4;
        cc.strokeStyle = i % 2 ? 'rgba(0,0,0,0.4)' : 'rgba(190,170,255,0.09)';
        cc.lineWidth = U.rand(0.8, 1.8);
        cc.beginPath();
        cc.moveTo(fx * 0.5, -8);
        cc.quadraticCurveTo(fx * 0.9, 4, fx, 13);
        cc.stroke();
      }
      var hg = cc.createLinearGradient(0, 6, 0, 15);
      hg.addColorStop(0, 'rgba(0,0,0,0)');
      hg.addColorStop(1, 'rgba(0,0,0,0.75)');
      fillAll(cc, hg, 26);
    });

    /* hood */
    var hood = function (cc) {
      cc.beginPath();
      cc.moveTo(-6.4, -9);
      cc.quadraticCurveTo(-7.6, -17.4, 0, -18.6);
      cc.quadraticCurveTo(7.6, -17.4, 6.4, -9);
      cc.quadraticCurveTo(0, -6.6, -6.4, -9);
      cc.closePath();
    };
    withClip(c, hood, function (cc) {
      var g = cc.createLinearGradient(-7, -18, 7, -7);
      g.addColorStop(0, '#7b6fb4');
      g.addColorStop(1, '#191428');
      fillAll(cc, g, 22);
      var v = cc.createRadialGradient(0, -12.4, 0.4, 0, -11.8, 5);
      v.addColorStop(0, 'rgba(0,0,0,0.95)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, v, 22);
    });

    /* burning eyes */
    [-1.9, 1.9].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -12, 0, ex, -12, 3.4);
      eg.addColorStop(0, 'rgba(235,225,255,1)');
      eg.addColorStop(0.35, 'rgba(180,150,255,0.6)');
      eg.addColorStop(1, 'rgba(180,150,255,0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -12, 3.4, 0, TAU);
      c.fill();
    });

    /* bony hands reaching out of the sleeves */
    [-1, 1].forEach(function (sg) {
      c.strokeStyle = '#c9c2b0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(sg * 8, -2);
      c.quadraticCurveTo(sg * 11.6, -6, sg * 9.4, -10);
      c.stroke();
      c.fillStyle = '#d8d2c0';
      c.beginPath();
      c.arc(sg * 9.4, -10.4, 1.5, 0, TAU);
      c.fill();
      c.strokeStyle = '#e4dfd0';
      c.lineWidth = 0.8;
      for (var i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(sg * 9.4, -10.4);
        c.lineTo(sg * 9.4 + sg * Math.cos(-1.9 + i * 0.5) * 2.4, -10.4 + Math.sin(-1.9 + i * 0.5) * 2.4);
        c.stroke();
      }
    });

    /* soul mist */
    var mg = c.createRadialGradient(0, 10, 1, 0, 10, 12);
    mg.addColorStop(0, 'rgba(150,120,255,0.35)');
    mg.addColorStop(1, 'rgba(150,120,255,0)');
    c.fillStyle = mg;
    c.beginPath();
    c.ellipse(0, 11, 11, 6, 0, 0, TAU);
    c.fill();

    rim(c, 0, -12.6, 7.4, 6.6, '#c9a6ff', 0.32, PI * 0.78, PI * 1.5, 1.3);

    return { cv: s.cv, size: sz };
  }


  /* ============================================================ bosses */

  function wardenSprite() {
    var sz = 150;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 64;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* splayed roots */
    c.strokeStyle = '#1d3324';
    c.lineWidth = 7;
    c.lineCap = 'round';
    [[-14, 12, -24, 28], [-4, 16, -8, 30], [7, 16, 12, 31], [15, 12, 25, 27]].forEach(function (r) {
      c.beginPath();
      c.moveTo(r[0], r[1]);
      c.quadraticCurveTo((r[0] + r[2]) * 0.5, (r[1] + r[3]) * 0.5 + 3, r[2], r[3]);
      c.stroke();
    });

    /* trunk */
    var trunk = function (cc) {
      cc.beginPath();
      cc.moveTo(-15, 14);
      cc.quadraticCurveTo(-19, -2, -11, -14);
      cc.quadraticCurveTo(0, -22, 11, -14);
      cc.quadraticCurveTo(19, -2, 15, 14);
      cc.quadraticCurveTo(0, 20, -15, 14);
      cc.closePath();
    };
    withClip(c, trunk, function (cc) {
      var g = cc.createLinearGradient(-16, -18, 16, 16);
      g.addColorStop(0, '#5b7f4d');
      g.addColorStop(0.4, '#33502f');
      g.addColorStop(1, '#101c12');
      fillAll(cc, g, 34);
      /* bark plates */
      for (var i = 0; i < 26; i++) {
        var bx = U.rand(-15, 15);
        var by = U.rand(-18, 17);
        cc.fillStyle = rgba('#0c150d', U.rand(0.12, 0.4));
        cc.beginPath();
        cc.ellipse(bx, by, U.rand(2, 6), U.rand(3, 9), U.rand(-0.4, 0.4), 0, TAU);
        cc.fill();
      }
      /* vertical grooves */
      for (var v = 0; v < 12; v++) {
        var gx = -14 + v * 2.6;
        cc.strokeStyle = v % 2 ? 'rgba(0,0,0,0.4)' : 'rgba(190,220,160,0.09)';
        cc.lineWidth = U.rand(0.8, 2.2);
        cc.beginPath();
        cc.moveTo(gx * 0.9, -13);
        cc.quadraticCurveTo(gx * 1.15, 0, gx, 15);
        cc.stroke();
      }
      /* moss at the base */
      var mg = cc.createLinearGradient(0, 4, 0, 19);
      mg.addColorStop(0, 'rgba(46,92,50,0)');
      mg.addColorStop(1, 'rgba(46,92,50,0.75)');
      fillAll(cc, mg, 34);
      speckle(cc, 60, 0, 12, 15, 6, '#2e5c32', 0.15, 0.5, 2.4);
      /* rot */
      speckle(cc, 30, 0, 0, 14, 14, '#0a1208', 0.1, 0.35, 3);
    });

    /* hollow chest with sap light */
    var hg = c.createRadialGradient(0, -2, 0.5, 0, -2, 12);
    hg.addColorStop(0, 'rgba(0,0,0,0.95)');
    hg.addColorStop(0.7, 'rgba(4,10,6,0.9)');
    hg.addColorStop(1, 'rgba(4,10,6,0)');
    c.fillStyle = hg;
    c.beginPath();
    c.ellipse(0, -1, 9.5, 11, 0, 0, TAU);
    c.fill();

    var glow = c.createRadialGradient(0, 0, 0, 0, 0, 10);
    glow.addColorStop(0, 'rgba(190,255,150,0.55)');
    glow.addColorStop(0.45, 'rgba(120,240,120,0.2)');
    glow.addColorStop(1, 'rgba(120,240,120,0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, 10, 0, TAU);
    c.fill();

    /* eyes */
    [-3.4, 3.4].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -5, 0, ex, -5, 3.4);
      eg.addColorStop(0, 'rgba(225,255,180,1)');
      eg.addColorStop(0.4, 'rgba(180,255,120,0.55)');
      eg.addColorStop(1, 'rgba(180,255,120,0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -5, 3.4, 0, TAU);
      c.fill();
      c.fillStyle = '#f2ffdc';
      c.beginPath();
      c.arc(ex, -5, 1.1, 0, TAU);
      c.fill();
    });

    /* gnashing bark teeth */
    c.fillStyle = '#d8d2ae';
    for (var t = -3; t <= 3; t++) {
      c.beginPath();
      c.moveTo(t * 2.2 - 0.8, 4);
      c.lineTo(t * 2.2 + 0.8, 4);
      c.lineTo(t * 2.2, 7.4);
      c.closePath();
      c.fill();
    }

    /* branch arms */
    [-1, 1].forEach(function (sg) {
      c.strokeStyle = '#24402a';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(sg * 13, -6);
      c.quadraticCurveTo(sg * 24, -10, sg * 27, -20);
      c.stroke();
      c.strokeStyle = '#3f6142';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(sg * 13.5, -7.4);
      c.quadraticCurveTo(sg * 23, -11.4, sg * 26, -19.4);
      c.stroke();
      /* twig fingers */
      c.strokeStyle = '#1b3020';
      c.lineWidth = 2;
      for (var f = 0; f < 3; f++) {
        c.beginPath();
        c.moveTo(sg * 27, -20);
        c.lineTo(sg * (25 + f * 2.6), -25 - f * 2.4);
        c.stroke();
      }
    });

    /* crown of broken branches */
    c.strokeStyle = '#2a4130';
    c.lineWidth = 3.4;
    for (var b = -3; b <= 3; b++) {
      c.beginPath();
      c.moveTo(b * 4.4, -17 + Math.abs(b) * 1.2);
      c.lineTo(b * 5.6, -24 - Math.abs(b) * 0.6);
      c.stroke();
    }

    /* hanging vines */
    for (var vv = 0; vv < 7; vv++) {
      var vx = U.rand(-14, 14);
      var vy = U.rand(-12, 6);
      c.strokeStyle = 'rgba(58,110,66,0.55)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(vx, vy);
      c.quadraticCurveTo(vx + 2, vy + 5, vx - 1, vy + 9);
      c.stroke();
    }

    rim(c, 0, 0, 16.5, 19, '#b6ff9a', 0.18, PI * 0.85, PI * 1.5, 1.8);

    return { cv: s.cv, size: sz };
  }

  function tuskfatherSprite() {
    var sz = 175;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 64;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* legs */
    [[-15, 1], [15, -1]].forEach(function (lg) {
      c.strokeStyle = '#3a2513';
      c.lineWidth = 11;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(lg[0], 6);
      c.lineTo(lg[0] + lg[1] * 2, 24);
      c.stroke();
      c.fillStyle = '#1b1108';
      c.beginPath();
      c.ellipse(lg[0] + lg[1] * 2, 25, 5.4, 3.4, 0, 0, TAU);
      c.fill();
    });

    /* body */
    var body = function (cc) {
      cc.beginPath();
      cc.ellipse(0, 2, 24, 21, 0, 0, TAU);
    };
    withClip(c, body, function (cc) {
      var g = cc.createLinearGradient(-22, -18, 22, 20);
      g.addColorStop(0, '#b08a5c');
      g.addColorStop(0.42, '#7d5a37');
      g.addColorStop(1, '#241809');
      fillAll(cc, g, 38);
      var o = cc.createRadialGradient(0, 20, 2, 0, 20, 22);
      o.addColorStop(0, 'rgba(0,0,0,0.6)');
      o.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, o, 38);
      /* hide scars */
      for (var i = 0; i < 8; i++) {
        cc.strokeStyle = 'rgba(40,24,12,0.5)';
        cc.lineWidth = U.rand(1, 2.4);
        cc.beginPath();
        var sx = U.rand(-20, 20);
        var sy = U.rand(-16, 18);
        cc.moveTo(sx, sy);
        cc.lineTo(sx + U.rand(-6, 6), sy + U.rand(3, 9));
        cc.stroke();
      }
      /* mud */
      speckle(cc, 70, 0, 12, 22, 10, '#2b1d0e', 0.08, 0.3, 3.4);
    });

    /* bristled mane down the spine */
    for (var b = 0; b < 150; b++) {
      var a = U.rand(TAU);
      var rr = U.rand(12, 24);
      var bx = Math.cos(a) * rr;
      var by = Math.sin(a) * rr * 0.9;
      c.strokeStyle = rgba('#1c1208', U.rand(0.15, 0.55));
      c.lineWidth = U.rand(0.7, 1.6);
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx * 1.18, by * 1.18);
      c.stroke();
    }

    /* head */
    form(c, 0, -16, 13, 12, '#b99263', '#7f5b38', '#2a1c0d');
    /* brow */
    c.fillStyle = 'rgba(30,18,8,0.6)';
    c.beginPath();
    c.ellipse(0, -20, 11, 3.4, 0, 0, TAU);
    c.fill();

    /* snout */
    form(c, 0, -25, 6.4, 5.2, '#c8a274', '#8a6640', '#33230f');
    c.fillStyle = '#160e07';
    c.beginPath();
    c.ellipse(-2.2, -27.4, 1.5, 1.1, 0, 0, TAU);
    c.ellipse(2.2, -27.4, 1.5, 1.1, 0, 0, TAU);
    c.fill();

    /* tusks */
    [-1, 1].forEach(function (sg) {
      c.strokeStyle = '#f4ecd6';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sg * 6, -22);
      c.bezierCurveTo(sg * 16, -25, sg * 19, -34, sg * 12, -38);
      c.stroke();
      c.strokeStyle = 'rgba(190,175,140,0.7)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(sg * 6.6, -23);
      c.bezierCurveTo(sg * 15, -26, sg * 17.6, -33.4, sg * 11.6, -36.6);
      c.stroke();
    });

    /* eyes */
    [-1, 1].forEach(function (sg) {
      var eg = c.createRadialGradient(sg * 5, -19, 0, sg * 5, -19, 3.4);
      eg.addColorStop(0, 'rgba(255,190,80,1)');
      eg.addColorStop(0.4, 'rgba(255,140,40,0.5)');
      eg.addColorStop(1, 'rgba(255,140,40,0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(sg * 5, -19, 3.4, 0, TAU);
      c.fill();
      c.fillStyle = '#1a0d04';
      c.beginPath();
      c.arc(sg * 5, -19, 1.3, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,245,220,0.9)';
      c.beginPath();
      c.arc(sg * 5 - 0.4, -19.5, 0.5, 0, TAU);
      c.fill();
    });

    /* steam from the snout */
    var st = c.createRadialGradient(0, -30, 1, 0, -30, 10);
    st.addColorStop(0, 'rgba(220,210,190,0.22)');
    st.addColorStop(1, 'rgba(220,210,190,0)');
    c.fillStyle = st;
    c.beginPath();
    c.ellipse(0, -30, 10, 6, 0, 0, TAU);
    c.fill();

    rim(c, 0, 2, 24, 21, '#ffd9a0', 0.16, PI * 0.85, PI * 1.5, 1.8);

    return { cv: s.cv, size: sz };
  }

  function reaperSprite() {
    var sz = 160;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 64;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* trailing cloth */
    for (var i = 0; i < 7; i++) {
      var tx = -22 + i * 7.4;
      c.fillStyle = rgba('#1a1206', U.rand(0.35, 0.6));
      c.beginPath();
      c.moveTo(tx, 10);
      c.quadraticCurveTo(tx + U.rand(-6, 6), 22, tx + U.rand(-10, 10), 31);
      c.quadraticCurveTo(tx + 3, 24, tx + 4, 10);
      c.closePath();
      c.fill();
    }

    /* robe */
    var robe = function (cc) {
      cc.beginPath();
      cc.moveTo(0, -22);
      cc.quadraticCurveTo(-18, -12, -20, 10);
      cc.quadraticCurveTo(-16, 22, -6, 22);
      cc.quadraticCurveTo(0, 26, 6, 22);
      cc.quadraticCurveTo(16, 22, 20, 10);
      cc.quadraticCurveTo(18, -12, 0, -22);
      cc.closePath();
    };
    withClip(c, robe, function (cc) {
      var g = cc.createLinearGradient(-18, -20, 18, 22);
      g.addColorStop(0, '#cbb27a');
      g.addColorStop(0.4, '#8a6c3c');
      g.addColorStop(1, '#241a0a');
      fillAll(cc, g, 32);
      /* bandage wraps */
      for (var b = 0; b < 16; b++) {
        cc.strokeStyle = b % 2 ? 'rgba(0,0,0,0.22)' : 'rgba(255,235,190,0.14)';
        cc.lineWidth = U.rand(1.4, 3);
        cc.beginPath();
        cc.moveTo(-20, -14 + b * 2.6);
        cc.quadraticCurveTo(0, -18 + b * 2.6 + U.rand(-2, 2), 20, -14 + b * 2.6);
        cc.stroke();
      }
      /* folds */
      for (var f = 0; f < 8; f++) {
        var fx = -16 + f * 4.2;
        cc.strokeStyle = 'rgba(0,0,0,0.3)';
        cc.lineWidth = U.rand(0.8, 1.8);
        cc.beginPath();
        cc.moveTo(fx * 0.5, -14);
        cc.quadraticCurveTo(fx * 0.9, 4, fx, 20);
        cc.stroke();
      }
      speckle(cc, 50, 0, 8, 16, 12, '#c9a35c', 0.06, 0.24, 2.6);
    });

    /* sand-worn stains */
    speckle(c, 60, 0, 8, 18, 14, '#3a2a12', 0.05, 0.22, 3.2);

    /* hood */
    var hood = function (cc) {
      cc.beginPath();
      cc.moveTo(0, -34);
      cc.quadraticCurveTo(-11, -30, -10, -16);
      cc.quadraticCurveTo(0, -11, 10, -16);
      cc.quadraticCurveTo(11, -30, 0, -34);
      cc.closePath();
    };
    withClip(c, hood, function (cc) {
      var g = cc.createLinearGradient(-10, -34, 10, -13);
      g.addColorStop(0, '#d8c088');
      g.addColorStop(0.5, '#8b6c3a');
      g.addColorStop(1, '#1d1508');
      fillAll(cc, g, 30);
      var v = cc.createRadialGradient(0, -23, 0.4, 0, -22, 7);
      v.addColorStop(0, 'rgba(0,0,0,0.98)');
      v.addColorStop(0.75, 'rgba(0,0,0,0.85)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, v, 30);
    });

    /* eyes burning in the hood */
    [-3.2, 3.2].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -23, 0, ex, -23, 4.4);
      eg.addColorStop(0, 'rgba(255,255,235,1)');
      eg.addColorStop(0.35, 'rgba(255,240,180,0.55)');
      eg.addColorStop(1, 'rgba(255,220,120,0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -23, 4.4, 0, TAU);
      c.fill();
    });

    /* scythe */
    c.strokeStyle = '#2a2014';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(16, 20);
    c.lineTo(21, -22);
    c.stroke();
    var bg = c.createLinearGradient(18, -30, 34, -18);
    bg.addColorStop(0, '#e8dcb4');
    bg.addColorStop(0.6, '#a08c5c');
    bg.addColorStop(1, '#463a20');
    c.strokeStyle = bg;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(21, -22);
    c.quadraticCurveTo(34, -30, 33, -14);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,220,0.7)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(21, -22.6);
    c.quadraticCurveTo(32.4, -29.4, 31.6, -14.6);
    c.stroke();

    /* floating sand */
    for (var g2 = 0; g2 < 26; g2++) {
      var sa = U.rand(TAU);
      var sr = U.rand(14, 26);
      c.fillStyle = rgba('#d9b268', U.rand(0.2, 0.6));
      c.beginPath();
      c.arc(Math.cos(sa) * sr, Math.sin(sa) * sr * 0.55 + 14, U.rand(0.6, 1.8), 0, TAU);
      c.fill();
    }

    rim(c, 0, -24, 10.4, 9, '#fff0c0', 0.28, PI * 0.8, PI * 1.5, 1.4);

    return { cv: s.cv, size: sz };
  }

  function titanSprite() {
    var sz = 195;
    var s = surface(sz, sz);
    var c = s.c;
    var k = sz / 64;
    c.translate(sz / 2, sz / 2);
    c.scale(k, k);

    /* legs */
    [-11, 11].forEach(function (lx) {
      var g = c.createLinearGradient(lx - 8, 6, lx + 8, 26);
      g.addColorStop(0, '#a9c6d8');
      g.addColorStop(1, '#22323d');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(lx - 8, 2);
      c.lineTo(lx + 8, 2);
      c.lineTo(lx + 6, 24);
      c.lineTo(lx - 6, 24);
      c.closePath();
      c.fill();
      c.fillStyle = '#16222a';
      c.beginPath();
      c.ellipse(lx, 25, 7, 4, 0, 0, TAU);
      c.fill();
    });

    /* torso */
    var body = function (cc) {
      cc.beginPath();
      cc.moveTo(-20, 6);
      cc.quadraticCurveTo(-24, -14, -14, -22);
      cc.quadraticCurveTo(0, -28, 14, -22);
      cc.quadraticCurveTo(24, -14, 20, 6);
      cc.quadraticCurveTo(0, 14, -20, 6);
      cc.closePath();
    };
    withClip(c, body, function (cc) {
      var g = cc.createLinearGradient(-22, -24, 22, 12);
      g.addColorStop(0, '#e2f4ff');
      g.addColorStop(0.42, '#9dbccc');
      g.addColorStop(1, '#22333d');
      fillAll(cc, g, 34);
      var o = cc.createRadialGradient(0, 12, 2, 0, 12, 20);
      o.addColorStop(0, 'rgba(0,0,0,0.55)');
      o.addColorStop(1, 'rgba(0,0,0,0)');
      fillAll(cc, o, 34);
      /* ice plates */
      for (var i = 0; i < 12; i++) {
        var px = U.rand(-18, 18);
        var py = U.rand(-22, 8);
        cc.fillStyle = rgba('#ffffff', U.rand(0.05, 0.16));
        cc.beginPath();
        cc.moveTo(px, py);
        cc.lineTo(px + U.rand(4, 9), py + U.rand(2, 6));
        cc.lineTo(px + U.rand(0, 5), py + U.rand(7, 13));
        cc.lineTo(px - U.rand(2, 6), py + U.rand(3, 8));
        cc.closePath();
        cc.fill();
      }
      /* glowing cracks */
      for (var cr = 0; cr < 7; cr++) {
        var cx = U.rand(-14, 14);
        var cy = U.rand(-18, 4);
        cc.strokeStyle = 'rgba(150,240,255,0.8)';
        cc.lineWidth = U.rand(0.8, 2);
        cc.beginPath();
        cc.moveTo(cx, cy);
        cc.lineTo(cx + U.rand(-5, 5), cy + U.rand(4, 10));
        cc.lineTo(cx + U.rand(-8, 8), cy + U.rand(10, 18));
        cc.stroke();
      }
    });

    /* core */
    var cg = c.createRadialGradient(0, -4, 0, 0, -4, 11);
    cg.addColorStop(0, 'rgba(220,255,255,0.85)');
    cg.addColorStop(0.4, 'rgba(120,230,255,0.35)');
    cg.addColorStop(1, 'rgba(120,230,255,0)');
    c.fillStyle = cg;
    c.beginPath();
    c.arc(0, -4, 11, 0, TAU);
    c.fill();

    /* arms */
    [-1, 1].forEach(function (sg) {
      var g = c.createLinearGradient(sg * 16, -18, sg * 26, 10);
      g.addColorStop(0, sg < 0 ? '#c8dfec' : '#eaf7ff');
      g.addColorStop(1, '#1c2b35');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(sg * 15, -16);
      c.quadraticCurveTo(sg * 27, -10, sg * 25, 6);
      c.quadraticCurveTo(sg * 20, 10, sg * 16, 4);
      c.quadraticCurveTo(sg * 19, -6, sg * 13, -13);
      c.closePath();
      c.fill();
      /* fist */
      form(c, sg * 24, 7, 6, 5.4, '#e6f6ff', '#9dbccd', '#22333d');
      /* knuckle ice */
      c.fillStyle = 'rgba(230,250,255,0.85)';
      for (var f = 0; f < 3; f++) {
        c.beginPath();
        c.moveTo(sg * (22 + f * 1.6), 9);
        c.lineTo(sg * (23 + f * 1.6), 9);
        c.lineTo(sg * (22.5 + f * 1.6), 12.4);
        c.closePath();
        c.fill();
      }
    });

    /* shoulder spikes */
    [-1, 1].forEach(function (sg) {
      for (var sp = 0; sp < 3; sp++) {
        var bx = sg * (14 + sp * 2.4);
        var by = -20 - sp * 1.6;
        c.fillStyle = 'rgba(232,250,255,0.92)';
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(bx + sg * 6.4, by - 9.4 - sp * 2);
        c.lineTo(bx + sg * 2.2, by + 1.6);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(130,190,215,0.55)';
        c.beginPath();
        c.moveTo(bx + sg * 2.2, by + 1.6);
        c.lineTo(bx + sg * 6.4, by - 9.4 - sp * 2);
        c.lineTo(bx + sg * 3.4, by + 2.4);
        c.closePath();
        c.fill();
      }
    });

    /* head */
    form(c, 0, -26, 9, 8.4, '#eaf8ff', '#9fbccd', '#1e2e38');
    c.fillStyle = 'rgba(12,22,28,0.92)';
    c.beginPath();
    c.ellipse(0, -26, 6.6, 3.6, 0, 0, TAU);
    c.fill();
    [-3, 3].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -26, 0, ex, -26, 4);
      eg.addColorStop(0, 'rgba(230,255,255,1)');
      eg.addColorStop(0.4, 'rgba(140,240,255,0.5)');
      eg.addColorStop(1, 'rgba(140,240,255,0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -26, 4, 0, TAU);
      c.fill();
    });
    /* frozen crown */
    c.fillStyle = 'rgba(226,248,255,0.8)';
    for (var cr2 = -3; cr2 <= 3; cr2++) {
      c.beginPath();
      c.moveTo(cr2 * 2.6, -33);
      c.lineTo(cr2 * 2.6 + 1.2, -33);
      c.lineTo(cr2 * 2.6 + 0.6, -37 - Math.abs(cr2) * 0.8);
      c.closePath();
      c.fill();
    }

    /* frost mist at the base */
    var mg = c.createRadialGradient(0, 22, 1, 0, 22, 22);
    mg.addColorStop(0, 'rgba(210,245,255,0.3)');
    mg.addColorStop(1, 'rgba(210,245,255,0)');
    c.fillStyle = mg;
    c.beginPath();
    c.ellipse(0, 22, 22, 9, 0, 0, TAU);
    c.fill();

    rim(c, 0, -6, 21, 22, '#d9f8ff', 0.2, PI * 0.84, PI * 1.52, 2);

    return { cv: s.cv, size: sz };
  }

  var BOSS_BUILDERS = {
    warden: wardenSprite,
    tuskfather: tuskfatherSprite,
    dunereaper: reaperSprite,
    titan: titanSprite
  };

  /* ============================================================ decals */

  function bloodDecal(seed) {
    var sz = 44;
    var s = surface(sz, sz);
    var c = s.c;
    c.translate(sz / 2, sz / 2);
    var n = 5 + (seed % 4);
    for (var i = 0; i < n; i++) {
      var a = U.rand(TAU);
      var r = U.rand(1, 11);
      var rad = U.rand(2, 8);
      var g = c.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0,
        Math.cos(a) * r, Math.sin(a) * r, rad);
      var dark = i % 3 === 0 ? '#4a0d10' : '#6b1116';
      g.addColorStop(0, rgba(dark, 0.72));
      g.addColorStop(0.6, rgba(dark, 0.4));
      g.addColorStop(1, rgba(dark, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(Math.cos(a) * r, Math.sin(a) * r, rad, 0, TAU);
      c.fill();
    }
    /* spatter */
    for (var sp = 0; sp < 16; sp++) {
      var sa = U.rand(TAU);
      var sr = U.rand(8, 20);
      c.fillStyle = rgba('#5c1014', U.rand(0.2, 0.55));
      c.beginPath();
      c.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, U.rand(0.5, 1.6), 0, TAU);
      c.fill();
    }
    return { cv: s.cv, size: sz };
  }

  function scorchDecal() {
    var sz = 54;
    var s = surface(sz, sz);
    var c = s.c;
    c.translate(sz / 2, sz / 2);
    var g = c.createRadialGradient(0, 0, 1, 0, 0, sz * 0.5);
    g.addColorStop(0, 'rgba(10,8,6,0.55)');
    g.addColorStop(0.5, 'rgba(18,14,10,0.32)');
    g.addColorStop(1, 'rgba(18,14,10,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, sz * 0.5, 0, TAU);
    c.fill();
    for (var i = 0; i < 12; i++) {
      var a = U.rand(TAU);
      var r = U.rand(4, 20);
      c.strokeStyle = 'rgba(10,8,6,0.4)';
      c.lineWidth = U.rand(0.6, 1.6);
      c.beginPath();
      c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      c.lineTo(Math.cos(a) * (r + U.rand(3, 8)), Math.sin(a) * (r + U.rand(3, 8)));
      c.stroke();
    }
    return { cv: s.cv, size: sz };
  }

  /* a splash of blood lying on the ground: a pool built from overlapping lobes
     so its edge is never a circle, the ground soaked around it, a wet shine in
     the middle, and what was thrown clear of it lying further out */
  function stainSprite(seed) {
    var sz = 84;
    var s = surface(sz, sz);
    var c = s.c;
    c.translate(sz / 2, sz / 2);

    var i;
    var a;
    var r;

    /* the ground soaked around the splash */
    var halo = c.createRadialGradient(0, 0, 2, 0, 0, sz * 0.47);
    halo.addColorStop(0, 'rgba(52,7,12,0.58)');
    halo.addColorStop(0.5, 'rgba(44,6,10,0.26)');
    halo.addColorStop(1, 'rgba(38,5,9,0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(0, 0, sz * 0.47, 0, TAU);
    c.fill();

    /* the pool itself, from overlapping lobes */
    var lobes = 6 + (seed % 3) * 2;
    for (i = 0; i < lobes; i++) {
      a = (i / lobes) * TAU + U.rand(-0.35, 0.35);
      r = U.rand(1, sz * 0.15);
      var rad = U.rand(sz * 0.1, sz * 0.21);
      var cx = Math.cos(a) * r;
      var cy = Math.sin(a) * r;
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(78,11,16,0.88)');
      g.addColorStop(0.5, 'rgba(62,9,13,0.66)');
      g.addColorStop(0.82, 'rgba(46,7,10,0.24)');
      g.addColorStop(1, 'rgba(40,6,9,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, rad, 0, TAU);
      c.fill();
    }

    /* the wet shine of a pool that has not dried */
    var wet = c.createRadialGradient(-1.6, -1.4, 0, 0, 0, sz * 0.15);
    wet.addColorStop(0, 'rgba(128,24,30,0.5)');
    wet.addColorStop(0.6, 'rgba(108,18,24,0.18)');
    wet.addColorStop(1, 'rgba(108,18,24,0)');
    c.fillStyle = wet;
    c.beginPath();
    c.arc(0, 0, sz * 0.15, 0, TAU);
    c.fill();

    /* what was thrown clear: drops, smaller the further they went */
    for (i = 0; i < 24; i++) {
      a = U.rand(TAU);
      r = U.rand(sz * 0.13, sz * 0.47);
      var k = 1 - r / (sz * 0.56);
      c.fillStyle = 'rgba(62,9,13,' + U.rand(0.2, 0.72) + ')';
      c.beginPath();
      c.ellipse(Math.cos(a) * r, Math.sin(a) * r,
        Math.max(0.4, U.rand(0.5, 2.2) * k),
        Math.max(0.4, U.rand(0.5, 2.0) * k), a, 0, TAU);
      c.fill();
    }

    /* and a few strings of spatter thrown out by the blow */
    for (i = 0; i < 6; i++) {
      a = U.rand(TAU);
      var r0 = U.rand(sz * 0.14, sz * 0.26);
      var r1 = r0 + U.rand(sz * 0.07, sz * 0.2);
      var am = a + U.rand(-0.12, 0.12);
      c.strokeStyle = 'rgba(64,9,14,' + U.rand(0.2, 0.5) + ')';
      c.lineWidth = U.rand(0.8, 2.4);
      c.beginPath();
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      c.quadraticCurveTo(Math.cos(am) * (r0 + r1) * 0.5, Math.sin(am) * (r0 + r1) * 0.5,
        Math.cos(a) * r1, Math.sin(a) * r1);
      c.stroke();
    }

    return { cv: s.cv, size: sz };
  }


  /* ============================================================ ground */

  function noiseWash(g, w, h, colors, count, rMin, rMax, aMin, aMax) {
    for (var i = 0; i < count; i++) {
      var r = U.rand(rMin, rMax);
      g.globalAlpha = U.rand(aMin, aMax);
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      g.arc(U.rand(w), U.rand(h), r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function groundWoods(g, w, h, L, A) {
    var i;
    /* moss beds */
    for (i = 0; i < 70; i++) {
      var mx = U.rand(w), my = U.rand(h), mr = U.rand(50, 190);
      var mg = g.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, rgba(A[1] || '#173a24', 0.5));
      mg.addColorStop(1, rgba(A[1] || '#173a24', 0));
      g.fillStyle = mg;
      g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }
    /* leaf litter */
    var leafCols = ['#2b3a1d', '#3a2f1a', '#1e2c16', '#43351d', '#22301a'];
    for (i = 0; i < 1600; i++) {
      g.globalAlpha = U.rand(0.35, 0.85);
      g.fillStyle = leafCols[i % leafCols.length];
      g.save();
      g.translate(U.rand(w), U.rand(h));
      g.rotate(U.rand(TAU));
      g.beginPath();
      g.ellipse(0, 0, U.rand(1.6, 4.4), U.rand(0.7, 1.8), 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
    /* roots */
    for (i = 0; i < 90; i++) {
      var rx = U.rand(w), ry = U.rand(h);
      g.strokeStyle = rgba('#16261a', U.rand(0.25, 0.55));
      g.lineWidth = U.rand(1, 3.4);
      g.beginPath();
      g.moveTo(rx, ry);
      g.bezierCurveTo(rx + U.rand(-60, 60), ry + U.rand(-30, 30),
        rx + U.rand(-60, 60), ry + U.rand(-30, 30),
        rx + U.rand(-120, 120), ry + U.rand(-60, 60));
      g.stroke();
    }
    /* trees: canopy shadow, trunk, roots */
    for (i = 0; i < 38; i++) {
      var tx = U.rand(w), ty = U.rand(h), tr = U.rand(15, 32);
      var sg = g.createRadialGradient(tx, ty, tr * 0.4, tx, ty, tr * 6.5);
      sg.addColorStop(0, 'rgba(0,0,0,0.4)');
      sg.addColorStop(0.55, 'rgba(0,0,0,0.19)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sg;
      g.beginPath();
      g.arc(tx, ty, tr * 6.5, 0, TAU);
      g.fill();
      var tg = g.createLinearGradient(tx - tr * 0.5, ty - tr * 0.5, tx + tr * 0.5, ty + tr * 0.5);
      tg.addColorStop(0, '#31493a');
      tg.addColorStop(0.45, '#16261b');
      tg.addColorStop(1, '#060d09');
      g.fillStyle = tg;
      g.beginPath();
      g.ellipse(tx, ty, tr * 0.5, tr * 0.58, U.rand(TAU), 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(150,190,160,0.16)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(tx - tr * 0.12, ty - tr * 0.12, tr * 0.44, PI * 0.85, PI * 1.5);
      g.stroke();
      /* moss on the trunk */
      g.fillStyle = rgba('#2e5c32', 0.4);
      g.beginPath();
      g.ellipse(tx + tr * 0.1, ty + tr * 0.3, tr * 0.42, tr * 0.28, 0, 0, TAU);
      g.fill();
    }
    /* ferns */
    for (i = 0; i < 260; i++) {
      var fx = U.rand(w), fy = U.rand(h);
      g.strokeStyle = rgba('#274a28', U.rand(0.3, 0.7));
      g.lineWidth = 1.1;
      for (var f = 0; f < 5; f++) {
        var fa = -PI / 2 + (f - 2) * 0.4;
        g.beginPath();
        g.moveTo(fx, fy);
        g.quadraticCurveTo(fx + Math.cos(fa) * 9, fy + Math.sin(fa) * 9,
          fx + Math.cos(fa) * 16, fy + Math.sin(fa) * 16);
        g.stroke();
      }
    }
    /* stones */
    for (i = 0; i < 70; i++) {
      var sx2 = U.rand(w), sy2 = U.rand(h), sr = U.rand(3, 11);
      g.fillStyle = rgba('#26302a', 0.9);
      g.beginPath();
      g.ellipse(sx2, sy2, sr, sr * 0.72, U.rand(TAU), 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(190,210,195,0.1)';
      g.beginPath();
      g.ellipse(sx2 - sr * 0.2, sy2 - sr * 0.22, sr * 0.5, sr * 0.3, 0, 0, TAU);
      g.fill();
    }
  }

  function groundPlains(g, w, h, L, A) {
    var i;
    /* bare earth */
    for (i = 0; i < 46; i++) {
      var ex = U.rand(w), ey = U.rand(h), er = U.rand(60, 220);
      var eg = g.createRadialGradient(ex, ey, 0, ex, ey, er);
      eg.addColorStop(0, rgba('#4a3a1e', 0.34));
      eg.addColorStop(1, rgba('#4a3a1e', 0));
      g.fillStyle = eg;
      g.fillRect(ex - er, ey - er, er * 2, er * 2);
    }
    /* grass */
    var grassCols = ['#3f5c22', '#4d6b28', '#31491a', '#5a7a30', '#2a4016'];
    for (i = 0; i < 4200; i++) {
      var gx = U.rand(w), gy = U.rand(h);
      var lean = U.rand(-0.5, 0.5);
      var gl = U.rand(4, 12);
      g.strokeStyle = rgba(grassCols[i % grassCols.length], U.rand(0.35, 0.85));
      g.lineWidth = U.rand(0.7, 1.5);
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + lean * 4, gy - gl * 0.6, gx + lean * 9, gy - gl);
      g.stroke();
    }
    /* clumps with shadows */
    for (i = 0; i < 150; i++) {
      var cx = U.rand(w), cy = U.rand(h), cr = U.rand(16, 40);
      var cg = g.createRadialGradient(cx, cy, 0, cx, cy, cr);
      cg.addColorStop(0, 'rgba(0,0,0,0.22)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = cg;
      g.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
      for (var b = 0; b < 14; b++) {
        var ba = U.rand(TAU);
        var brr = U.rand(0, cr * 0.8);
        g.strokeStyle = rgba(grassCols[b % grassCols.length], U.rand(0.4, 0.85));
        g.lineWidth = U.rand(0.8, 1.8);
        g.beginPath();
        g.moveTo(cx + Math.cos(ba) * brr, cy + Math.sin(ba) * brr);
        g.lineTo(cx + Math.cos(ba) * (brr + U.rand(6, 16)), cy + Math.sin(ba) * (brr + U.rand(6, 16)) - 6);
        g.stroke();
      }
    }
    /* flowers */
    for (i = 0; i < 420; i++) {
      g.globalAlpha = U.rand(0.3, 0.75);
      g.fillStyle = i % 3 === 0 ? '#e9e2b8' : (i % 3 === 1 ? '#d8c88a' : '#c9d68f');
      g.beginPath();
      g.arc(U.rand(w), U.rand(h), U.rand(0.8, 1.8), 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    /* stones */
    for (i = 0; i < 60; i++) {
      var sx = U.rand(w), sy = U.rand(h), sr = U.rand(3, 12);
      g.fillStyle = 'rgba(74,74,58,0.9)';
      g.beginPath();
      g.ellipse(sx, sy, sr, sr * 0.7, U.rand(TAU), 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(230,240,210,0.14)';
      g.beginPath();
      g.ellipse(sx - sr * 0.2, sy - sr * 0.2, sr * 0.5, sr * 0.3, 0, 0, TAU);
      g.fill();
    }
  }

  function groundDesert(g, w, h, L, A) {
    var i;
    /* dune shadows */
    for (i = 0; i < 28; i++) {
      var dx = U.rand(w), dy = U.rand(h), dr = U.rand(140, 420);
      var dg = g.createLinearGradient(dx - dr, dy, dx + dr, dy + dr * 0.4);
      dg.addColorStop(0, 'rgba(0,0,0,0)');
      dg.addColorStop(0.5, 'rgba(0,0,0,0.2)');
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = dg;
      g.save();
      g.translate(dx, dy);
      g.rotate(U.rand(-0.5, 0.5));
      g.beginPath();
      g.ellipse(0, 0, dr, dr * 0.34, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    /* sand ripples */
    for (i = 0; i < 1500; i++) {
      var rx = U.rand(w), ry = U.rand(h);
      var rw = U.rand(24, 96);
      var lift = U.rand(4, 14);
      g.strokeStyle = i % 2 ? 'rgba(232,206,150,0.14)' : 'rgba(60,40,18,0.16)';
      g.lineWidth = U.rand(0.8, 2);
      g.beginPath();
      g.moveTo(rx, ry);
      g.quadraticCurveTo(rx + rw * 0.5, ry - lift, rx + rw, ry + U.rand(-3, 3));
      g.stroke();
    }
    /* cracked plates */
    for (i = 0; i < 70; i++) {
      var cx = U.rand(w), cy = U.rand(h);
      g.strokeStyle = 'rgba(30,20,8,0.35)';
      g.lineWidth = U.rand(0.7, 1.6);
      g.beginPath();
      g.moveTo(cx, cy);
      var px2 = cx, py2 = cy;
      for (var seg = 0; seg < 4; seg++) {
        px2 += U.rand(-40, 40);
        py2 += U.rand(-40, 40);
        g.lineTo(px2, py2);
      }
      g.stroke();
    }
    /* scattered grit */
    for (i = 0; i < 2600; i++) {
      g.globalAlpha = U.rand(0.05, 0.22);
      g.fillStyle = i % 2 ? '#f2dfae' : '#2a1a08';
      g.fillRect(U.rand(w), U.rand(h), U.rand(0.8, 2), U.rand(0.8, 2));
    }
    g.globalAlpha = 1;
    /* rock outcrops */
    for (i = 0; i < 54; i++) {
      var ox = U.rand(w), oy = U.rand(h), or = U.rand(8, 30);
      var og = g.createLinearGradient(ox - or, oy - or, ox + or, oy + or);
      og.addColorStop(0, '#7a6140');
      og.addColorStop(0.45, '#4a3a22');
      og.addColorStop(1, '#1c1408');
      g.fillStyle = og;
      g.beginPath();
      g.moveTo(ox - or, oy + or * 0.3);
      g.lineTo(ox - or * 0.3, oy - or * 0.7);
      g.lineTo(ox + or * 0.7, oy - or * 0.2);
      g.lineTo(ox + or * 0.4, oy + or * 0.5);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255,232,180,0.14)';
      g.beginPath();
      g.moveTo(ox - or * 0.3, oy - or * 0.7);
      g.lineTo(ox + or * 0.7, oy - or * 0.2);
      g.lineTo(ox + or * 0.1, oy - or * 0.1);
      g.closePath();
      g.fill();
      /* cast shadow */
      g.fillStyle = 'rgba(0,0,0,0.24)';
      g.beginPath();
      g.ellipse(ox + or * 0.4, oy + or * 0.7, or * 1.1, or * 0.36, 0.2, 0, TAU);
      g.fill();
    }
    /* bleached bones */
    for (i = 0; i < 70; i++) {
      var bx = U.rand(w), by = U.rand(h), bl = U.rand(4, 14);
      var ba = U.rand(TAU);
      g.strokeStyle = 'rgba(226,214,180,0.75)';
      g.lineWidth = U.rand(1.2, 2.6);
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl);
      g.stroke();
      g.fillStyle = 'rgba(236,226,196,0.8)';
      g.beginPath();
      g.arc(bx, by, 1.4, 0, TAU);
      g.arc(bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl, 1.4, 0, TAU);
      g.fill();
    }
  }

  function groundMountains(g, w, h, L, A) {
    var i;
    /* rock bed */
    for (i = 0; i < 60; i++) {
      var rx = U.rand(w), ry = U.rand(h), rr = U.rand(50, 220);
      var rg = g.createRadialGradient(rx, ry, 0, rx, ry, rr);
      rg.addColorStop(0, rgba('#2b3a48', 0.4));
      rg.addColorStop(1, rgba('#2b3a48', 0));
      g.fillStyle = rg;
      g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
    /* scree */
    for (i = 0; i < 2600; i++) {
      var sx = U.rand(w), sy = U.rand(h), sr = U.rand(1.2, 5.5);
      g.globalAlpha = U.rand(0.3, 0.85);
      g.fillStyle = i % 4 === 0 ? '#4a5c6b' : (i % 4 === 1 ? '#2a3743' : (i % 4 === 2 ? '#1b2530' : '#5c7180'));
      g.beginPath();
      g.moveTo(sx - sr, sy);
      g.lineTo(sx + U.rand(-sr, sr), sy - sr);
      g.lineTo(sx + sr, sy + sr * 0.5);
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
    /* snow drifts */
    for (i = 0; i < 90; i++) {
      var dx = U.rand(w), dy = U.rand(h), dw = U.rand(40, 170);
      var dg = g.createRadialGradient(dx, dy, 0, dx, dy, dw);
      dg.addColorStop(0, 'rgba(214,238,255,0.4)');
      dg.addColorStop(0.7, 'rgba(190,220,244,0.16)');
      dg.addColorStop(1, 'rgba(190,220,244,0)');
      g.fillStyle = dg;
      g.save();
      g.translate(dx, dy);
      g.beginPath();
      g.ellipse(0, 0, dw, dw * 0.46, U.rand(-0.3, 0.3), 0, TAU);
      g.fill();
      g.restore();
      /* blue underside shadow */
      g.fillStyle = 'rgba(30,60,90,0.16)';
      g.beginPath();
      g.ellipse(dx, dy + dw * 0.28, dw * 0.8, dw * 0.16, 0, 0, TAU);
      g.fill();
    }
    /* boulders */
    for (i = 0; i < 64; i++) {
      var bx = U.rand(w), by = U.rand(h), br = U.rand(10, 38);
      var bg = g.createLinearGradient(bx - br, by - br, bx + br, by + br);
      bg.addColorStop(0, '#5e7381');
      bg.addColorStop(0.4, '#33424e');
      bg.addColorStop(1, '#101820');
      g.fillStyle = bg;
      g.beginPath();
      g.moveTo(bx - br, by + br * 0.35);
      g.lineTo(bx - br * 0.45, by - br * 0.75);
      g.lineTo(bx + br * 0.55, by - br * 0.55);
      g.lineTo(bx + br, by + br * 0.3);
      g.lineTo(bx + br * 0.2, by + br * 0.8);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(200,230,250,0.2)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(bx - br * 0.45, by - br * 0.75);
      g.lineTo(bx + br * 0.55, by - br * 0.55);
      g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath();
      g.ellipse(bx + br * 0.2, by + br * 0.85, br * 1.05, br * 0.3, 0, 0, TAU);
      g.fill();
    }
    /* frozen pines */
    for (i = 0; i < 40; i++) {
      var px = U.rand(w), py = U.rand(h), ps = U.rand(40, 110);
      var psh = g.createRadialGradient(px, py, 0, px, py, ps * 2.4);
      psh.addColorStop(0, 'rgba(0,0,0,0.32)');
      psh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = psh;
      g.beginPath();
      g.arc(px, py, ps * 2.4, 0, TAU);
      g.fill();
      g.fillStyle = '#1b2833';
      for (var k = 0; k < 3; k++) {
        var ly = py - k * ps * 0.3;
        var lw = ps * (0.34 - k * 0.07);
        g.beginPath();
        g.moveTo(px - lw, ly);
        g.lineTo(px + lw, ly);
        g.lineTo(px, ly - ps * 0.42);
        g.closePath();
        g.fill();
      }
      g.fillStyle = 'rgba(220,240,255,0.28)';
      g.beginPath();
      g.moveTo(px - ps * 0.2, py - ps * 0.35);
      g.lineTo(px + ps * 0.05, py - ps * 0.62);
      g.lineTo(px + ps * 0.02, py - ps * 0.4);
      g.closePath();
      g.fill();
    }
  }

  /* ============================================================ photo textures */

  var photos = {};

  /* loads each land's scanned surface once; calls done() when all are in or failed */
  function preload(done) {
    var finished = false;
    var pending = 0;

    function finish() {
      if (finished) { return; }
      finished = true;
      done();
    }
    function step() {
      pending--;
      if (pending <= 0) { finish(); }
    }

    (G.LEVELS || []).forEach(function (lv) {
      if (!lv.texture || photos[lv.texture]) { return; }
      pending++;
      var img = new Image();
      img.onload = function () {
        photos[lv.texture] = img;
        step();
      };
      img.onerror = step;
      img.src = lv.texture;
    });

    if (pending === 0) { finish(); }
    /* never hold the title screen hostage to a slow network */
    setTimeout(finish, 8000);
  }

  function ground(level) {
    var w = level.world.w;
    var h = level.world.h;
    var cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    var g = cv.getContext('2d');
    var A = level.accent || ['#173a24', '#1b2b22', '#22402c'];

    var base = g.createLinearGradient(0, 0, w * 0.35, h);
    base.addColorStop(0, level.sky[0]);
    base.addColorStop(0.48, level.ground);
    base.addColorStop(1, level.sky[1]);

    var photo = photos[level.texture];
    if (photo) {
      /* a real scanned surface, tinted toward the land's palette */
      g.fillStyle = g.createPattern(photo, 'repeat');
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.4;
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    } else {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
    }

    /* broad tonal variation */
    for (var p = 0; p < 34; p++) {
      var px = U.rand(w), py = U.rand(h), pr = U.rand(w * 0.09, w * 0.32);
      var pg = g.createRadialGradient(px, py, 0, px, py, pr);
      pg.addColorStop(0, U.rgba(level.groundAlt, 0.45));
      pg.addColorStop(1, U.rgba(level.groundAlt, 0));
      g.fillStyle = pg;
      g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }

    /* multi-octave grain */
    noiseWash(g, w, h, ['#000000', level.groundAlt, '#ffffff'], 1100, 4, 34, 0.014, 0.05);

    if (level.id === 'woods') { groundWoods(g, w, h, level, A); }
    else if (level.id === 'plains') { groundPlains(g, w, h, level, A); }
    else if (level.id === 'desert') { groundDesert(g, w, h, level, A); }
    else { groundMountains(g, w, h, level, A); }

    /* directional light from the upper left */
    var lightG = g.createLinearGradient(0, 0, w * 0.7, h);
    lightG.addColorStop(0, 'rgba(255,255,255,0.09)');
    lightG.addColorStop(0.5, 'rgba(255,255,255,0)');
    lightG.addColorStop(1, 'rgba(0,0,0,0.2)');
    g.fillStyle = lightG;
    g.fillRect(0, 0, w, h);

    /* fine grit */
    for (var i = 0; i < w * h / 2200; i++) {
      g.globalAlpha = U.rand(0.03, 0.12);
      g.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
      g.fillRect(U.rand(w), U.rand(h), U.rand(0.8, 2.2), U.rand(0.8, 2.2));
    }
    g.globalAlpha = 1;

    var vig = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    return cv;
  }

  /* ============================================================ overlay */

  function overlay(level) {
    var w = level.world.w;
    var h = level.world.h;
    var s = 0.5;
    var cv = document.createElement('canvas');
    cv.width = Math.round(w * s);
    cv.height = Math.round(h * s);
    var g = cv.getContext('2d');
    g.scale(s, s);

    if (level.id === 'woods') {
      /* overhead canopy shadows */
      for (var i = 0; i < 60; i++) {
        var x = U.rand(w), y = U.rand(h), r = U.rand(90, 320);
        var gd = g.createRadialGradient(x, y, 0, x, y, r);
        gd.addColorStop(0, 'rgba(2,10,6,0.32)');
        gd.addColorStop(0.6, 'rgba(2,10,6,0.14)');
        gd.addColorStop(1, 'rgba(2,10,6,0)');
        g.fillStyle = gd;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      }
      /* a few branches reaching over */
      for (var b = 0; b < 26; b++) {
        var bx = U.rand(w), by = U.rand(h);
        g.strokeStyle = 'rgba(4,12,8,0.5)';
        g.lineWidth = U.rand(6, 16);
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + U.rand(-140, 140), by + U.rand(-140, 140), bx + U.rand(-260, 260), by + U.rand(-260, 260));
        g.stroke();
      }
    } else if (level.id === 'plains') {
      /* foreground grass tufts */
      for (var t = 0; t < 900; t++) {
        var gx = U.rand(w), gy = U.rand(h);
        g.strokeStyle = rgba('#3c5a1e', U.rand(0.25, 0.6));
        g.lineWidth = U.rand(1.4, 3.2);
        for (var f = 0; f < 4; f++) {
          var fa = -PI / 2 + (f - 1.5) * 0.35;
          g.beginPath();
          g.moveTo(gx, gy);
          g.quadraticCurveTo(gx + Math.cos(fa) * 14, gy + Math.sin(fa) * 14,
            gx + Math.cos(fa) * 30, gy + Math.sin(fa) * 30);
          g.stroke();
        }
      }
    } else if (level.id === 'desert') {
      /* drifting sand veils */
      for (var d = 0; d < 70; d++) {
        var dx = U.rand(w), dy = U.rand(h), dw = U.rand(160, 520);
        var dg = g.createLinearGradient(dx - dw, dy, dx + dw, dy);
        dg.addColorStop(0, 'rgba(226,196,136,0)');
        dg.addColorStop(0.5, 'rgba(226,196,136,0.12)');
        dg.addColorStop(1, 'rgba(226,196,136,0)');
        g.fillStyle = dg;
        g.beginPath();
        g.ellipse(dx, dy, dw, U.rand(18, 50), 0, 0, TAU);
        g.fill();
      }
    } else {
      /* foreground snow banks */
      for (var n = 0; n < 90; n++) {
        var nx = U.rand(w), ny = U.rand(h), nr = U.rand(60, 240);
        var ng = g.createRadialGradient(nx, ny, 0, nx, ny, nr);
        ng.addColorStop(0, 'rgba(214,238,255,0.14)');
        ng.addColorStop(1, 'rgba(214,238,255,0)');
        g.fillStyle = ng;
        g.beginPath();
        g.arc(nx, ny, nr, 0, TAU);
        g.fill();
      }
    }

    return cv;
  }

  /* ============================================================ cache + draw */

  var cache = {};

  function cached(key, build) {
    if (!cache[key]) {
      var sp = build();
      sp.sil = silhouetteOf(sp.cv);
      cache[key] = sp;
    }
    return cache[key];
  }

  function shadowSprite() {
    var sz = 64;
    var s = surface(sz, sz);
    var c = s.c;
    var g = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.8)');
    g.addColorStop(0.42, 'rgba(0,0,0,0.46)');
    g.addColorStop(0.75, 'rgba(0,0,0,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, sz, sz);
    return { cv: s.cv, size: sz };
  }

  function drawShadow(ctx, x, y, w, h, alpha) {
    var sp = cached('shadow', shadowSprite);
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 0.55 : alpha;
    ctx.drawImage(sp.cv, x - w / 2, y - h / 2, w, h);
    ctx.restore();
  }

  /* the rig paints eight frames for every gait cycle; the frame shown follows
     the ground the creature has actually covered, counted by the simulation so
     its feet stay planted and its walk cannot stall */
  function strideFrame(frames, e, cycle) {
    var gait = e.gait || 0;
    /* everything that rides on the cycle — the bob of a weight, the plant of a
       foot — reads the stride the simulation has already counted */
    e.stride = ((gait / cycle) % 1 + 1) % 1;
    var i = Math.floor((gait / cycle) * frames.length) % frames.length;
    if (i < 0) { i += frames.length; }
    /* a painted sheet usually opens with a standing pose, which has no part in
       a walk: the moving frames are the rest of them. A sheet of pure running
       poses says so, and keeps every frame. */
    if (frames[0] && frames[0].photo && frames.length > 1 && frames.standFirst !== false) {
      i = 1 + (i % (frames.length - 1));
    }
    return frames[i];
  }

  /* The weight of a body on its own legs. A walking figure is not a picture
     sliding along the ground: it drops onto each foot and lifts over it, leans
     the way it is going, and narrows and widens as it does. Two footfalls a
     cycle, so this rides at twice the stride. Standing, it only breathes. */
  function gaitMotion(e, t) {
    var s = (e.stride === undefined || isNaN(e.stride)) ? 0 : e.stride;
    var moving = !!e.moving;
    var plant = Math.abs(Math.sin(Math.PI * s * 2));
    return {
      plant: plant,
      bob: moving ? -plant * 1.7 : Math.sin(t * 1.7) * 0.45,
      lean: moving ? 0.052 : 0,
      sy: moving ? 1 + (plant - 0.5) * 0.05 : 1,
      sx: moving ? 1 - (plant - 0.5) * 0.035 : 1
    };
  }

  /* which way a creature faces: it keeps its last side until it has clearly
     turned, so nothing flickers as it walks; a real flip starts a short pivot
     that the drawing leans into */
  function faceOf(e) {
    var f = Math.cos(e.angle === undefined ? 0 : e.angle);
    var want = e.face === undefined ? 1 : e.face;
    if (f > 0.2) { want = 1; }
    else if (f < -0.2) { want = -1; }
    if (e.face !== undefined && want !== e.face) { e.turnT = 0.16; }
    e.face = want;
    return want;
  }

  /* a body narrows for a moment as it swings round */
  function turnSquash(t) {
    return t > 0 ? 1 - 0.34 * Math.min(1, t / 0.16) : 1;
  }

  function bossSprite(key) {
    return G.rig.actor('boss:' + key);
  }

  function tintOverlay(ctx, sp, color, alpha) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(sp.sil, -sp.w / 2, -sp.h + sp.oy, sp.w, sp.h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawEnemy(ctx, e) {
    var v = G.view;
    var cycle = e.kind === 'bird' ? e.r * 3.2 : e.r * 4.2;
    var frames = G.rig.actor(e.type);
    var bird = e.kind === 'bird';
    var sp;
    var wing = null;
    if (bird && frames[0] && frames[0].photo && frames.length > 1) {
      /* a bird beats its wings whether it is travelling or hanging in the air,
         so its frame follows the clock, not the ground it has covered */
      var beat = e.t * 18 + e.phase * 3;
      var wi = Math.floor(beat) % frames.length;
      if (wi < 0) { wi += frames.length; }
      sp = frames[wi];
      wing = Math.cos(TAU * (wi - 0.5) / frames.length);
      strideFrame(frames, e, cycle);
    } else {
      sp = strideFrame(frames, e, cycle);
    }
    /* birds beat their way above the ground; everything else walks on it */
    var lift = bird ? 20 + Math.sin(e.t * 7 + e.phase) * 4 : 0;
    var sx = v.sx(e.x);
    var sy = v.sy(e.y);
    var face = faceOf(e);
    var ds = v.ds(e.y);
    var breathe = 1 + Math.sin(e.t * 6.2 + e.phase) * 0.018;

    var z = v.zoom || 1;
    drawShadow(ctx, sx, sy, sp.w * (bird ? 0.5 : 0.72) * ds * z,
      sp.w * (bird ? 0.15 : 0.22) * ds * z, bird ? 0.26 : 0.46);

    /* it carries its own weight onto each foot as it walks; a bird's body
       rides up on the downstroke and sinks as the wings go over the top */
    var mot = gaitMotion(e, e.t);
    if (wing !== null) { mot = { bob: wing * 2, lean: 0, sy: 1, sx: 1 }; }
    ctx.save();
    ctx.translate(sx, sy - lift * ds * z + mot.bob * ds * z);
    ctx.scale(face * ds * z * turnSquash(e.turnT) * mot.sx, ds * z * breathe * mot.sy);
    ctx.drawImage(sp.cv, -sp.w / 2, -sp.h + sp.oy, sp.w, sp.h);
    if (e.hitFlash > 0) {
      tintOverlay(ctx, sp, '#ffffff', Math.min(0.8, e.hitFlash * 1.7));
    }
    if (e.slow > 0) {
      tintOverlay(ctx, sp, '#a8dcff', 0.26);
    }
    /* a bleeding creature is flushed dark, not on fire */
    if (e.burnT > 0) {
      tintOverlay(ctx, sp, '#8c1420', 0.18 + Math.sin(e.t * 12) * 0.05);
    }
    /* the tell: it swells and reddens before it strikes */
    if (e.wt > 0) {
      tintOverlay(ctx, sp, '#ffb3a0', 0.2 + 0.16 * Math.sin(e.t * 42));
    }
    ctx.restore();

    if (e.hp < e.maxHp && e.maxHp > 60) {
      var bw = Math.max(20, sp.w * 0.7 * ds * z);
      var by = sy - (lift + sp.h * 0.95 * ds) * z;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - bw / 2, by, bw, 3);
      ctx.fillStyle = '#d8483f';
      ctx.fillRect(sx - bw / 2, by, bw * (e.hp / e.maxHp), 3);
      ctx.fillStyle = 'rgba(255,180,150,0.5)';
      ctx.fillRect(sx - bw / 2, by, bw * (e.hp / e.maxHp), 1);
    }
  }

  /* How much ground one full walk cycle covers, in world units. The poses are
     picked from distance travelled rather than from time, so the feet keep up
     with him however fast he is going — and it is a little shorter than his
     real stride, so the cadence reads brisk rather than lazy. */
  var HUNTER_CYCLE = 130;

  function drawHunter(ctx, p, t) {
    var v = G.view;
    var sheet = G.rig.actor('hunter');

    /* The ground he has carried himself over is counted by the simulation, not
       measured here between two drawings: a screen that draws more than once per
       step, or once every other step, can then never stall the walk. */
    var clock = (p.poseClock === undefined) ? 0 : Math.max(0, t - p.poseClock);
    p.poseClock = t;
    var gait = p.gaitD || 0;
    var moving = !!p.walking;

    var body;
    if (sheet.length && sheet[0].photo) {
      /* A painted sheet brings poses, not a drawn cycle: the first is the
         standing pose and the rest are the walk, played in order and wrapped.
         One pose or none, and he simply holds the standing one. */
      var walkPoses = sheet.length - 1;
      if (moving && walkPoses > 0) {
        var ph = (gait / HUNTER_CYCLE) % 1;
        p.poseIdx = 1 + Math.floor(ph * walkPoses);
        p.poseHold = 0.16;
      } else if (p.poseHold > 0) {
        /* he finishes the step he was on before he comes to a stand */
        p.poseHold -= clock;
      } else {
        p.poseIdx = 0;
      }
      var idx = Math.min(sheet.length - 1, Math.max(0, p.poseIdx || 0));
      body = sheet[idx] || sheet[0];
      p.stride = moving ? (gait / HUNTER_CYCLE) % 1 : 0;
      p.moving = moving;
    } else {
      body = strideFrame(sheet, p, 175);
    }

    var gun = cached('rifle', rifleSprite);
    var blink = p.invuln > 0 && Math.sin(t * 40) > 0 ? 0.78 : 1;
    if (p.spectral) { blink = Math.min(0.76, p.life * 3); }
    var sx = v.sx(p.x);
    var sy = v.sy(p.y);

    /* he looks the way he is walking, and narrows as he swings round */
    var face = p.face || 1;
    var turn = turnSquash(p.turnT);

    /* the rifle turns in the plane of the screen, so the barrel points at
       whatever he is shooting at, wherever it stands on the ground */
    var aimA = Math.atan2(Math.sin(p.aim) * v.ys, Math.cos(p.aim));
    var z = v.zoom || 1;
    var handY = sy - (v.gunY || 30) * z;
    var ds = v.ds(p.y);

    drawShadow(ctx, sx, sy, 34 * ds * z, 11 * ds * z, 0.5);

    // Echoes follow the actual displacement, including jumps and wall limits.
    if (p.dashTime > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 4; i > 0; i--) {
        var f = i / 5;
        ctx.save();
        ctx.globalAlpha = (1 - f) * 0.42;
        ctx.translate(v.sx(U.lerp(p.x, p.dashStartX, f)), v.sy(U.lerp(p.y, p.dashStartY, f)));
        ctx.scale(face * ds * z, ds * z);
        ctx.drawImage(body.graded || body.cv, -body.w / 2, -body.h + body.oy, body.w, body.h);
        ctx.restore();
      }
      ctx.restore();
    }

    /* the soul lantern, lying on the ground under him */
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(z, z * v.ys);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.3;
    ctx.drawImage(U.glow('#8ef0c0'), -46, -46, 92, 92);
    ctx.restore();

    /* How his weight rides on his legs, and what the ground does to him: he
       sinks onto each foot, leans the way he is going, stretches as he leaves
       the ground and squashes when he lands on it */
    var mot = gaitMotion(p, t);
    var air = !p.onGround;
    var stretch = air ? U.clamp(Math.abs(p.vy) / 3000, 0, 0.13) : 0;
    var land = p.landT > 0 ? Math.min(1, p.landT / 0.2) : 0;
    var dashing = p.dashTime > 0 ? 1 : 0;
    var kick = p.muzzle > 0 ? p.muzzle * 2.4 : 0;

    var bodySX = turn * mot.sx * (1 + stretch + land * 0.14 + dashing * 0.07);
    var bodySY = mot.sy * (1 - stretch * 0.85 - land * 0.18);
    var lean = face * (mot.lean + dashing * 0.1);

    ctx.save();
    ctx.globalAlpha = blink;

    ctx.save();
    ctx.translate(sx - face * kick * z, sy + mot.bob * ds * z);
    ctx.rotate(lean);
    ctx.scale(face * ds * z * bodySX, ds * z * bodySY);
    ctx.shadowColor = dashing ? "#73fff9" : "#b0faff";
    ctx.shadowBlur = dashing ? 16 : 5;
    ctx.shadowOffsetX = -face * 1.5;
    ctx.drawImage(body.graded || body.cv, -body.w / 2, -body.h + body.oy, body.w, body.h);
    ctx.restore();

    /* the drawn rifle only stands in for a painting: when a photographic frame
       of the hunter is in use, the rifle is part of the picture */
    if (!body.photo) {
      ctx.save();
      ctx.translate(sx, handY);
      ctx.rotate(aimA + PI / 2);
      ctx.scale(z, z);
      var gw = gun.size;
      ctx.drawImage(gun.cv, -gw / 2, -gw / 2, gw, gw);
      ctx.restore();
    }

    ctx.restore();

    /* where the muzzle is: the end of the drawn barrel, or the one painted
       into the artwork */
    var mzx = sx + Math.cos(aimA) * 22 * z;
    var mzy = handY + Math.sin(aimA) * 22 * z;
    if (body.photo && body.muzzle) {
      mzx = sx - face * kick * z + face * body.muzzle.x * ds * z * bodySX;
      mzy = sy + mot.bob * ds * z - body.muzzle.y * ds * z * bodySY;
    }

    /* muzzle flash, out at the end of the barrel */
    if (p.muzzle > 0) {
      var mw = (10 + p.muzzle * 90) * z;
      var mx = mzx;
      var my = mzy;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, p.muzzle * 9) * blink;
      ctx.drawImage(U.glow('#ffe6a8'), mx - mw, my - mw, mw * 2, mw * 2);
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(mx, my, (2.4 + p.muzzle * 7) * z, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    /* the shield, a ring standing on the ground around him */
    if (p.shield > 0.5) {
      var frac = p.shield / Math.max(1, p.maxShield || 1);
      var ring = (22 + Math.sin(t * 4) * 1.2) * z;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(150,215,255,' + (0.3 + 0.45 * frac) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 6, ring, ring * v.ys, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.12 * frac;
      ctx.fillStyle = '#8fd4ff';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 6, ring, ring * v.ys, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss(ctx, b, t) {
    var v = G.view;
    var sp = strideFrame(G.rig.actor('boss:' + b.key), b, b.r * 2.6);
    var sx = v.sx(b.x);
    var sy = v.sy(b.y);
    var face = faceOf(b);
    var ds = v.ds(b.y);
    var z = v.zoom || 1;

    drawShadow(ctx, sx, sy, sp.w * 0.5 * ds * z, sp.w * 0.17 * ds * z, 0.62);

    /* its own light, spilled over the ground */
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(z, z * v.ys);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.15 + 0.05 * Math.sin(t * 2.2);
    ctx.drawImage(U.glow(b.eye), -b.r * 3, -b.r * 3, b.r * 6, b.r * 6);
    ctx.restore();

    if (b.state === 'windup' || b.state === 'charge') {
      ctx.save();
      var pulse = b.state === 'charge' ? 0.55 : 0.3 + 0.22 * Math.sin(t * 26);
      var warn = (b.r + 10 + Math.sin(t * 11) * 4) * z;
      ctx.strokeStyle = 'rgba(255,90,80,' + pulse + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(sx, sy, warn, warn * v.ys, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    var motB = gaitMotion(b, t);
    /* The camera cannot pull back for a boss, so the whole figure is fitted
       into the room above the floor: a boss painted taller than the screen is
       scaled down to stand in it, and its hit box follows the drawing. */
    var room = Math.max(40, (sy / z) * 0.96);
    var fit = sp.h > room ? room / sp.h : 1;
    if (Math.abs((b.top || 0) - sp.h * fit) > 0.5) { b.top = sp.h * fit; }
    ctx.save();
    ctx.translate(sx, sy + motB.bob * ds * z * 1.6);
    ctx.scale(face * ds * z * motB.sx * fit, ds * z * motB.sy * fit);
    var s2 = 1 + Math.sin(t * 2.2) * 0.01;
    ctx.scale(s2, s2);
    ctx.drawImage(sp.cv, -sp.w / 2, -sp.h + sp.oy, sp.w, sp.h);
    if (b.flash > 0) {
      tintOverlay(ctx, sp, '#ffffff', Math.min(0.65, b.flash * 1.5));
    }
    ctx.restore();
  }

  function soulSprite() {
    var sz = 36;
    var s = surface(sz, sz);
    var c = s.c;
    c.translate(sz / 2, sz / 2);
    var r = sz * 0.42;
    var g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.42, '#c9ffe6');
    g.addColorStop(1, '#3fbf92');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(r * 0.62, 0);
    c.lineTo(0, r);
    c.lineTo(-r * 0.62, 0);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.92)';
    c.beginPath();
    c.moveTo(0, -r * 0.6);
    c.lineTo(r * 0.2, -r * 0.05);
    c.lineTo(0, r * 0.28);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(230,255,245,0.55)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(r * 0.62, 0);
    c.stroke();
    return { cv: s.cv, size: sz };
  }

  function drawSoul(ctx, o, t) {
    var v = G.view;
    var pulse = 1 + Math.sin(t * 6 + o.seed) * 0.15;
    var r = o.r * pulse;
    var sp = cached('soul', soulSprite);
    var ds = v.ds(o.y);
    var z = v.zoom || 1;
    var w = r * 3.1 * ds * z;
    var x = v.sx(o.x);
    var y = v.sy(o.y) - (10 * ds + Math.sin(t * 2 + o.seed) * 2) * z;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55;
    ctx.drawImage(U.glow(o.glow || '#8ef0c0'),
      x - r * 5 * ds * z, y - r * 5 * ds * z, r * 10 * ds * z, r * 10 * ds * z);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 1.4 + o.seed);
    ctx.drawImage(sp.cv, -w / 2, -w / 2, w, w);
    ctx.restore();
  }

  function decal(kind) {
    if (kind === 'scorch') { return cached('decal:scorch', scorchDecal); }
    var i = U.randInt(0, 2);
    return cached('decal:blood' + i, function () { return bloodDecal(i * 5 + 3); });
  }

  /* the splash a drop leaves where it lands, in four different shapes */
  function stain(v) {
    var i = v || 0;
    return cached('stain' + i, function () { return stainSprite(i * 7 + 3); });
  }

  function prewarm(level) {
    for (var i = 0; i < level.mix.length; i++) {
      G.rig.actor(level.mix[i].type);
    }
    bossSprite(level.boss);
    G.rig.actor('hunter');
    cached('rifle', rifleSprite);
    cached('soul', soulSprite);
    cached('shadow', shadowSprite);
    decal('blood');
    decal('scorch');
    stain(0);
    stain(1);
    stain(2);
    stain(3);
  }

  /* the muzzle the shot leaves from, in world units from his feet: null while
     the rifle is being drawn, because it is drawn where it is aimed */
  function muzzle(p) {
    var frames = G.rig.actor('hunter');
    var sp = frames && frames[0];
    if (!sp || !sp.photo || !sp.muzzle) { return null; }
    return { x: sp.muzzle.x * (p.face || 1), y: sp.muzzle.y };
  }

  G.art = {
    drawHunter: drawHunter,
    muzzle: muzzle,
    drawEnemy: drawEnemy,
    drawBoss: drawBoss,
    drawSoul: drawSoul,
    ground: ground,
    overlay: overlay,
    decal: decal,
    stain: stain,
    shadow: drawShadow,
    prewarm: prewarm,
    preload: preload
  };
})(window.G);
