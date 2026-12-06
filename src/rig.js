/* Soul Harvest — the character rig, painted standing on the ground.
   The camera stands behind and above the hunter at a three-quarter angle, so
   every creature is painted standing on the ground, seen in profile: its feet on
   the bottom edge of the sprite, its body rising above them. Eight frames make
   one walk cycle, each one a fresh painting of the same body with the legs,
   arms, cloak, mane, tail or wings moved on by an eighth of a step. Tapered
   limbs are shaded across their width, the lit edge carries a rim light, cloth
   folds travel with the swing, and blood, bone and glowing eyes are painted in.
   Colours come from the bestiary, so every creature is lit by its land. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var U = G.util;
  var TAU = U.TAU;
  var PI = Math.PI;
  var SS = 2.6;
  var N = 8;
  var PAD = 3;

  /* ============================================================== canvas */

  /* ss is how many canvas pixels one painted unit is baked into: the creatures
     use SS, and the hunter is baked finer still, because he is the one figure
     the camera stands close to */
  function surface(w, h, ss) {
    var k = ss || SS;
    var cv = document.createElement('canvas');
    cv.width = Math.max(4, Math.round(w * k));
    cv.height = Math.max(4, Math.round(h * k));
    var c = cv.getContext('2d');
    c.scale(k, k);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    return { cv: cv, c: c, ss: k };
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

  /* ============================================================= shading */

  function rgba(hex, a) { return U.rgba(hex, a); }
  function shade(hex, a) { return U.shade(hex, a); }

  function form(c, x, y, rx, ry, lit, mid, edge) {
    var g = c.createRadialGradient(
      x - rx * 0.36, y - ry * 0.44, Math.min(rx, ry) * 0.05,
      x, y, Math.max(rx, ry) * 1.08
    );
    g.addColorStop(0, lit);
    g.addColorStop(0.46, mid);
    g.addColorStop(0.86, edge);
    g.addColorStop(1, edge);
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  /* contact shadow where one part meets another */
  function occl(c, x, y, rx, ry, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')');
    g.addColorStop(0.58, 'rgba(0,0,0,' + (a * 0.38) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  function rim(c, x, y, rx, ry, color, alpha, a0, a1, lw) {
    c.strokeStyle = rgba(color, alpha);
    c.lineWidth = lw || 1.2;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, a0, a1);
    c.stroke();
  }

  /* an articulated limb between joints, tapered and shaded across its width */
  function limb(c, pts, w0, w1, lit, mid, dark) {
    var n = pts.length;
    var i;
    var L = [];
    var R = [];
    var x0 = 1e9;
    var y0 = 1e9;
    var x1 = -1e9;
    var y1 = -1e9;

    for (i = 0; i < n; i++) {
      var pa = pts[i > 0 ? i - 1 : i];
      var pb = pts[i < n - 1 ? i + 1 : i];
      var dx = pb[0] - pa[0];
      var dy = pb[1] - pa[1];
      var dl = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / dl;
      var ny = dx / dl;
      var w = n === 1 ? w0 : w0 + (w1 - w0) * (i / (n - 1));
      var ax = pts[i][0] + nx * w;
      var ay = pts[i][1] + ny * w;
      var bx = pts[i][0] - nx * w;
      var by = pts[i][1] - ny * w;
      L.push([ax, ay]);
      R.push([bx, by]);
      x0 = Math.min(x0, ax, bx);
      y0 = Math.min(y0, ay, by);
      x1 = Math.max(x1, ax, bx);
      y1 = Math.max(y1, ay, by);
    }

    c.save();
    c.beginPath();
    c.moveTo(L[0][0], L[0][1]);
    for (i = 1; i < n; i++) { c.lineTo(L[i][0], L[i][1]); }
    for (i = n - 1; i >= 0; i--) { c.lineTo(R[i][0], R[i][1]); }
    c.closePath();
    c.clip();

    var g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, lit);
    g.addColorStop(0.5, mid);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.fillRect(x0 - 3, y0 - 3, (x1 - x0) + 6, (y1 - y0) + 6);

    var o = c.createLinearGradient(x0, y1, x1, y0);
    o.addColorStop(0, 'rgba(0,0,0,0.32)');
    o.addColorStop(0.5, 'rgba(0,0,0,0)');
    c.fillStyle = o;
    c.fillRect(x0 - 3, y0 - 3, (x1 - x0) + 6, (y1 - y0) + 6);
    c.restore();

    c.fillStyle = mid;
    c.beginPath();
    c.arc(pts[0][0], pts[0][1], w0, 0, TAU);
    c.arc(pts[n - 1][0], pts[n - 1][1], w1, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(255,255,255,0.15)';
    c.lineWidth = Math.max(0.5, w1 * 0.26);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < n; i++) { c.lineTo(pts[i][0], pts[i][1]); }
    c.stroke();
  }

  /* ------------------------------------------------------------------ fur */

  function strands(c, count, x, y, r0, r1, color, aMin, aMax, len) {
    for (var i = 0; i < count; i++) {
      var a = U.rand(TAU);
      var rr = U.rand(r0, r1);
      var sx = x + Math.cos(a) * rr;
      var sy = y + Math.sin(a) * rr;
      c.strokeStyle = rgba(color, U.rand(aMin, aMax));
      c.lineWidth = U.rand(0.4, 0.9);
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

  function weave(c, x, y, rx, ry, count, color, aMin, aMax) {
    for (var i = 0; i < count; i++) {
      var a = U.rand(TAU);
      var r = Math.sqrt(Math.random());
      var sx = x + Math.cos(a) * rx * r;
      var sy = y + Math.sin(a) * ry * r;
      c.strokeStyle = rgba(color, U.rand(aMin, aMax));
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(sx - 1.2, sy);
      c.lineTo(sx + 1.2, sy);
      c.moveTo(sx, sy - 1.1);
      c.lineTo(sx, sy + 1.1);
      c.stroke();
    }
  }

  function drips(c, count, x, y, spread, color, len) {
    for (var i = 0; i < count; i++) {
      var sx = x + U.rand(-spread, spread);
      var sy = y + U.rand(-2, 2);
      var l = U.rand(len * 0.4, len);
      c.strokeStyle = rgba(color, U.rand(0.3, 0.66));
      c.lineWidth = U.rand(0.6, 1.5);
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo(sx + U.rand(-1.2, 1.2), sy + l * 0.55, sx + U.rand(-0.8, 0.8), sy + l);
      c.stroke();
    }
  }

  function sheen(c, x, y, rx, ry, alpha) {
    var g = c.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(255,255,255,' + alpha + ')');
    g.addColorStop(0.5, 'rgba(255,255,255,' + (alpha * 0.3) + ')');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  function clipped(c, path, paint) {
    c.save();
    path(c);
    c.clip();
    paint(c);
    c.restore();
  }

  /* ============================================================= palettes */

  function humPal(base, dark, eye) {
    return {
      skin: base,
      skinLight: shade(base, 0.26),
      skinDark: shade(dark, 0.06),
      cloth: shade(dark, 0.24),
      clothLight: shade(dark, 0.44),
      clothDark: shade(dark, -0.28),
      bone: '#d8cfae',
      eye: eye,
      blood: '#5c1116',
      hair: shade(dark, 0.14)
    };
  }

  function birdPal(base, dark, eye) {
    return {
      body: base,
      bodyLight: shade(base, 0.28),
      bodyDark: shade(dark, -0.1),
      feather: shade(dark, 0.16),
      beak: shade(base, 0.6),
      beakDark: shade(dark, 0.2),
      eye: eye,
      talon: '#c8b988'
    };
  }

  function quadPal(base, dark, eye) {
    return {
      coat: base,
      coatLight: shade(base, 0.18),
      coatDark: shade(dark, -0.08),
      belly: shade(base, 0.1),
      eye: eye,
      fang: '#f4eedb',
      claw: '#cfc7a8'
    };
  }

  /* ============================================================ humanoid */

  /* one leg of somebody standing in profile: hip down to the ground */
  function legSide(c, cfg, hipX, hipY, step, lift, far) {
    var kneeX = hipX + step * 0.5 + 1;
    var kneeY = hipY + 9.4 - lift * 0.32;
    var footX = hipX + step;
    var footY = -lift;

    if (lift < 1.6) {
      c.fillStyle = 'rgba(0,0,0,' + (0.4 - lift * 0.14) + ')';
      c.beginPath();
      c.ellipse(footX + 1.6, 0, 5, 1.8, 0, 0, TAU);
      c.fill();
    }

    limb(c, [[hipX, hipY], [kneeX, kneeY], [footX + 1.2, footY - 2]],
      3.3, 2.2,
      far ? shade(cfg.cloth, -0.08) : cfg.clothLight,
      far ? shade(cfg.cloth, -0.42) : cfg.cloth,
      cfg.clothDark);

    /* the boot, pointing the way it walks */
    c.fillStyle = far ? shade(cfg.clothDark, -0.14) : '#14110d';
    c.beginPath();
    c.moveTo(footX - 2.4, footY - 3.6);
    c.lineTo(footX + 2, footY - 3.4);
    c.quadraticCurveTo(footX + 5.6, footY - 2.6, footX + 5, footY - 0.4);
    c.lineTo(footX - 2.6, footY - 0.4);
    c.closePath();
    c.fill();
    c.fillStyle = far ? 'rgba(190,220,205,0.05)' : 'rgba(214,228,214,0.22)';
    c.beginPath();
    c.ellipse(footX + 1.4, footY - 2.6, 2.6, 0.9, -0.1, 0, TAU);
    c.fill();
    /* the ankle wrap */
    c.strokeStyle = far ? 'rgba(0,0,0,0.42)' : 'rgba(216,202,168,0.34)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(footX - 2, footY - 3.8);
    c.quadraticCurveTo(footX + 1.4, footY - 4.4, footX + 3.2, footY - 3.4);
    c.stroke();
  }

  function armSide(c, cfg, shoulderX, shoulderY, handX, handY, far) {
    var ex = shoulderX + (handX - shoulderX) * 0.5 + 1;
    var ey = shoulderY + (handY - shoulderY) * 0.5 + 0.6;

    limb(c, [[shoulderX, shoulderY], [ex, ey], [handX, handY]], 2.7, 1.8,
      far ? shade(cfg.skin, -0.2) : cfg.skinLight,
      far ? shade(cfg.skin, -0.44) : cfg.skin,
      cfg.skinDark);

    if (cfg.boneArm && far) {
      c.strokeStyle = cfg.bone;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(shoulderX + 1.2, shoulderY + 1.4);
      c.quadraticCurveTo(ex, ey, handX, handY - 1.4);
      c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(handX - 1, handY - 2.4);
      c.lineTo(handX + 1.2, handY - 1);
      c.stroke();
    }

    var fa = Math.atan2(handY - ey, handX - ex);
    c.fillStyle = far ? shade(cfg.skin, -0.3) : cfg.skinLight;
    c.beginPath();
    c.arc(handX, handY, 1.9, 0, TAU);
    c.fill();
    c.strokeStyle = far ? shade(cfg.skin, -0.45) : cfg.skinDark;
    c.lineWidth = 0.85;
    for (var i = -1; i <= 1; i++) {
      var a2 = fa + i * 0.4;
      c.beginPath();
      c.moveTo(handX, handY);
      c.lineTo(handX + Math.cos(a2) * 2.9, handY + Math.sin(a2) * 2.9);
      c.stroke();
    }
  }

  /* a head seen in profile: brow and jaw at the front, skull at the back */
  function skullSide(c, cfg) {
    var r = cfg.headR;

    occl(c, -1.2, r * 0.92, r * 0.8, r * 0.42, 0.5);
    form(c, 0, 0, r, r * 0.92, cfg.skinLight, cfg.skin, cfg.skinDark);
    form(c, r * 0.42, r * 0.06, r * 0.6, r * 0.58, cfg.skinLight, cfg.skin, cfg.skinDark);

    /* the jaw, hanging loose and forward */
    if (cfg.jaw) {
      c.fillStyle = 'rgba(12,10,8,0.82)';
      c.beginPath();
      c.ellipse(r * 0.6, r * 0.7, r * 0.58, r * 0.28, 0.26, 0, TAU);
      c.fill();
      c.fillStyle = cfg.bone;
      for (var i = 0; i < 5; i++) {
        var tx = r * 0.16 + i * r * 0.2;
        c.beginPath();
        c.moveTo(tx, r * 0.46);
        c.lineTo(tx + r * 0.1, r * 0.46);
        c.lineTo(tx + r * 0.05, r * 0.68);
        c.closePath();
        c.fill();
      }
      c.fillStyle = rgba(cfg.blood, 0.5);
      c.beginPath();
      c.ellipse(r * 0.58, r * 0.86, r * 0.3, r * 0.12, 0, 0, TAU);
      c.fill();
    }

    /* the eye, sunk in, still burning */
    var ex = r * 0.44;
    var ey = -r * 0.18;
    var g = c.createRadialGradient(ex, ey, r * 0.02, ex, ey, r * 0.4);
    g.addColorStop(0, 'rgba(0,0,0,0.96)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.8)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(ex, ey, r * 0.4, r * 0.32, 0, 0, TAU);
    c.fill();

    var eg = c.createRadialGradient(ex, ey, 0, ex, ey, r * 0.26);
    eg.addColorStop(0, rgba(cfg.eye, 0.95));
    eg.addColorStop(0.42, rgba(cfg.eye, 0.3));
    eg.addColorStop(1, rgba(cfg.eye, 0));
    c.fillStyle = eg;
    c.beginPath();
    c.arc(ex, ey, r * 0.26, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(ex, ey, 0.65, 0, TAU);
    c.fill();

    /* brow and cheekbone */
    c.strokeStyle = rgba(cfg.skinDark, 0.55);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(ex - r * 0.5, ey - r * 0.36);
    c.quadraticCurveTo(ex + r * 0.2, ey - r * 0.54, ex + r * 0.52, ey - r * 0.22);
    c.stroke();

    /* a torn ear */
    c.fillStyle = rgba(cfg.skin, 0.9);
    c.beginPath();
    c.ellipse(-r * 0.78, -r * 0.02, r * 0.22, r * 0.32, -0.2, 0, TAU);
    c.fill();

    if (cfg.hair) {
      strands(c, 22, -r * 0.4, -r * 0.2, r * 0.2, r * 0.9, '#241f1a', 0.14, 0.42, 4.4);
    }
    if (cfg.ribs) {
      c.fillStyle = 'rgba(6,5,4,0.72)';
      c.beginPath();
      c.ellipse(-r * 0.52, -r * 0.06, r * 0.34, r * 0.3, 0.3, 0, TAU);
      c.fill();
    }

    sheen(c, -r * 0.2, -r * 0.52, r * 0.4, r * 0.22, 0.18);
    rim(c, 0, 0, r * 0.98, r * 0.9, '#d9ffd0', 0.22, PI * 0.9, PI * 1.5, 1.1);
  }

  function paintHumanoid(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var hunch = cfg.hunch;
    var hipY = -19;
    var chestY = -31 + hunch * 1.4;
    var lean = sA * 0.9;
    var nearStep = sA * 6.2;
    var farStep = -sA * 6.2;
    var nearLift = Math.max(0, cA) * 3.4;
    var farLift = Math.max(0, -cA) * 3.4;
    var reach = cfg.arms === 'reach';

    /* the far side first, behind the body */
    legSide(c, cfg, -0.9, hipY, farStep, farLift, true);

    var farHandX = reach ? 9 + sA * 1.8 : -2.6 - sA * 3.6;
    var farHandY = reach ? chestY + 5 + cA * 1.4 : -21 + cA * 2.4;
    armSide(c, cfg, -0.8, chestY - 2.4, farHandX, farHandY, true);

    legSide(c, cfg, 0.9, hipY, nearStep, nearLift, false);

    /* the torso, bent forward over the step */
    var torso = function (cc) {
      cc.beginPath();
      cc.moveTo(-5.2 + lean * 0.5, hipY + 1.4);
      cc.quadraticCurveTo(-7.6 + lean, chestY + 4, -5.4 + lean, chestY - 1.6);
      cc.quadraticCurveTo(-3.6 + hunch, chestY - 6.8, 1.6 + hunch * 1.8, chestY - 6.2 - hunch * 0.8);
      cc.quadraticCurveTo(7.2 + hunch, chestY - 3.6, 7.4 + hunch, chestY + 2.4);
      cc.quadraticCurveTo(6.4, hipY - 2, 2.6, hipY + 1.2);
      cc.quadraticCurveTo(-1.2, hipY + 3.2, -5.2 + lean * 0.5, hipY + 1.4);
      cc.closePath();
    };
    clipped(c, torso, function (cc) {
      var g = cc.createLinearGradient(-8, chestY - 7, 9, hipY + 1);
      g.addColorStop(0, cfg.clothLight);
      g.addColorStop(0.44, cfg.cloth);
      g.addColorStop(1, cfg.clothDark);
      cc.fillStyle = g;
      cc.fillRect(-12, chestY - 12, 24, (hipY + 6) - (chestY - 12));

      var v = cc.createRadialGradient(-2, chestY - 3, 1, -1, chestY - 1, 12);
      v.addColorStop(0, 'rgba(255,255,255,0.16)');
      v.addColorStop(1, 'rgba(255,255,255,0)');
      cc.fillStyle = v;
      cc.fillRect(-12, chestY - 12, 24, (hipY + 6) - (chestY - 12));

      var o = cc.createLinearGradient(0, hipY - 3, 0, hipY + 5);
      o.addColorStop(0, 'rgba(0,0,0,0)');
      o.addColorStop(1, 'rgba(0,0,0,0.5)');
      cc.fillStyle = o;
      cc.fillRect(-12, chestY - 12, 24, (hipY + 6) - (chestY - 12));

      /* rents in the cloth, running with the body */
      for (var i = 0; i < 5; i++) {
        var rx = U.rand(-4.4, 6.6);
        var ry = U.rand(chestY - 4, hipY - 2);
        cc.strokeStyle = 'rgba(0,0,0,0.55)';
        cc.lineWidth = U.rand(0.7, 1.6);
        cc.beginPath();
        cc.moveTo(rx, ry);
        cc.lineTo(rx + U.rand(-2, 2.6), ry + U.rand(3, 7));
        cc.stroke();
      }
      speckle(cc, 22, 0, (chestY + hipY) * 0.5, 5.4, 8, '#000000', 0.04, 0.18, 1.4);
      weave(cc, 0, (chestY + hipY) * 0.5, 5, 8, 26, '#ffffff', 0.03, 0.1);
      speckle(cc, 10, 2, chestY, 4.6, 6, cfg.blood, 0.1, 0.34, 1.5);
    });

    /* exposed ribs through the rent cloth */
    if (cfg.ribs) {
      c.save();
      torso(c);
      c.clip();
      c.strokeStyle = rgba(cfg.bone, 0.5);
      c.lineWidth = 1;
      for (var r = 0; r < 3; r++) {
        var ry2 = chestY - 1 + r * 2.2;
        c.beginPath();
        c.moveTo(-4.4, ry2);
        c.quadraticCurveTo(1, ry2 + 1.6, 6, ry2 - 0.6);
        c.stroke();
      }
      c.fillStyle = 'rgba(70,10,12,0.5)';
      c.beginPath();
      c.ellipse(1.4, chestY + 1, 3.6, 3.4, 0.2, 0, TAU);
      c.fill();
      c.restore();
    }

    drips(c, 5, 2, hipY - 1, 3.6, cfg.blood, 5);

    /* belt, pouches and the tatters that swing below them */
    c.fillStyle = '#1a140d';
    c.fillRect(-5 + lean * 0.4, hipY + 0.6, 12.4, 2.2);
    c.fillStyle = 'rgba(255,220,160,0.2)';
    c.fillRect(-5 + lean * 0.4, hipY + 0.6, 12.4, 0.7);
    c.fillStyle = '#33261a';
    c.beginPath();
    c.ellipse(4.6, hipY + 2.4, 2.2, 2.6, 0, 0, TAU);
    c.fill();
    c.strokeStyle = cfg.clothDark;
    c.lineWidth = 1.5;
    for (var t = 0; t < 4; t++) {
      var tx = -4.4 + t * 3;
      c.beginPath();
      c.moveTo(tx, hipY + 2.6);
      c.lineTo(tx + lean * 1.4 + U.rand(-0.6, 0.6), hipY + U.rand(7, 10));
      c.stroke();
    }

    /* the head, leaning out over the stride */
    c.save();
    c.translate(1.8 + hunch * 2.6 + lean * 0.6, chestY - 10.4);
    c.rotate(sA * 0.04 + hunch * 0.1);
    skullSide(c, cfg);
    c.restore();

    /* the near arm, over the chest, reaching with the step */
    var nearHandX = reach ? 10 + sA * 1.8 : -2 + sA * 3.6;
    var nearHandY = reach ? chestY + 4.4 - cA * 1.4 : -20 - cA * 2.4;
    armSide(c, cfg, 1.2, chestY - 2.4, nearHandX, nearHandY, false);

    /* skin and cloth texture over the whole figure */
    strands(c, 24, 0, chestY + 2, 2, 9, cfg.skinDark, 0.05, 0.15, 2.2);
    sheen(c, -2.4, chestY - 4, 3, 2, 0.1);
  }

  /* ============================================================== shade */

  function paintShade(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var bob = sA * 1.6;
    var drift = cA * 2;

    /* a robe with no legs, turning over the ground */
    var robe = function (cc) {
      cc.beginPath();
      cc.moveTo(-6.4, -30 + bob);
      cc.quadraticCurveTo(-13.4, -18, -10.6 + sA * 2.4, -5 + bob);
      cc.quadraticCurveTo(-6, -0.6 + bob, -2.4 + drift, -4 + bob);
      cc.quadraticCurveTo(0, -1.4 + bob, 2.6 + drift, -4 + bob);
      cc.quadraticCurveTo(6.6, -0.6 + bob, 10.6 + sA * 2.4, -5 + bob);
      cc.quadraticCurveTo(13.4, -18, 6.4, -30 + bob);
      cc.quadraticCurveTo(0, -35 + bob, -6.4, -30 + bob);
      cc.closePath();
    };
    clipped(c, robe, function (cc) {
      var g = cc.createLinearGradient(-12, -30, 12, -2);
      g.addColorStop(0, cfg.clothLight);
      g.addColorStop(0.42, cfg.cloth);
      g.addColorStop(1, cfg.clothDark);
      cc.fillStyle = g;
      cc.fillRect(-18, -38, 36, 40);

      for (var i = 0; i < 9; i++) {
        var fx = -10 + i * 2.4;
        cc.strokeStyle = i % 2 ? 'rgba(0,0,0,0.42)' : 'rgba(190,170,255,0.1)';
        cc.lineWidth = U.rand(0.7, 1.7);
        cc.beginPath();
        cc.moveTo(fx * 0.5, -28 + bob);
        cc.quadraticCurveTo(fx * 0.9 + sA, -14, fx + sA * 2.6, -3 + bob);
        cc.stroke();
      }

      var hg = cc.createLinearGradient(0, -12, 0, 0);
      hg.addColorStop(0, 'rgba(0,0,0,0)');
      hg.addColorStop(1, 'rgba(0,0,0,0.7)');
      cc.fillStyle = hg;
      cc.fillRect(-18, -38, 36, 40);
      weave(cc, 0, -16, 9, 12, 26, '#ffffff', 0.03, 0.1);
    });

    /* the hood, and the dark inside it */
    var hood = function (cc) {
      cc.beginPath();
      cc.moveTo(-5.6, -28 + bob);
      cc.quadraticCurveTo(-7.4, -40 + bob, 0.6, -41.6 + bob);
      cc.quadraticCurveTo(8.4, -40 + bob, 7, -27 + bob);
      cc.quadraticCurveTo(1, -24 + bob, -5.6, -28 + bob);
      cc.closePath();
    };
    clipped(c, hood, function (cc) {
      var g = cc.createLinearGradient(-7, -41, 7, -25);
      g.addColorStop(0, cfg.clothLight);
      g.addColorStop(1, cfg.clothDark);
      cc.fillStyle = g;
      cc.fillRect(-9, -44, 18, 20);
      var v = cc.createRadialGradient(2, -32 + bob, 0.4, 2, -31 + bob, 5);
      v.addColorStop(0, 'rgba(0,0,0,0.95)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      cc.fillStyle = v;
      cc.fillRect(-9, -44, 18, 20);
    });

    [1, 4.6].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -32 + bob, 0, ex, -32 + bob, 3);
      eg.addColorStop(0, rgba(cfg.eye, 1));
      eg.addColorStop(0.36, rgba(cfg.eye, 0.6));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -32 + bob, 3, 0, TAU);
      c.fill();
    });

    /* a bony hand out of the sleeve */
    c.strokeStyle = cfg.bone;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(6, -22 + bob);
    c.quadraticCurveTo(11 + drift, -20, 10.4 + drift * 1.4, -14 + bob);
    c.stroke();
    c.fillStyle = '#d8d2c0';
    c.beginPath();
    c.arc(10.4 + drift * 1.4, -14 + bob, 1.5, 0, TAU);
    c.fill();
    c.strokeStyle = '#e4dfd0';
    c.lineWidth = 0.8;
    for (var f = 0; f < 3; f++) {
      var fa = -2 + f * 0.5;
      c.beginPath();
      c.moveTo(10.4 + drift * 1.4, -14 + bob);
      c.lineTo(10.4 + drift * 1.4 + Math.cos(fa) * 2.4, -14 + bob + Math.sin(fa) * 2.4);
      c.stroke();
    }

    /* mist where the hem meets the ground */
    var mg = c.createRadialGradient(0, -1, 1, 0, -1, 13);
    mg.addColorStop(0, rgba(cfg.eye, 0.26));
    mg.addColorStop(1, rgba(cfg.eye, 0));
    c.fillStyle = mg;
    c.beginPath();
    c.ellipse(0, -1, 13, 4, 0, 0, TAU);
    c.fill();

    rim(c, 0.6, -33 + bob, 8, 8.6, cfg.eye, 0.3, PI * 0.8, PI * 1.5, 1.2);
  }

  /* =========================================================== quadruped */

  function legQuad(c, cfg, hipX, hipY, step, lift, far, thick) {
    var kneeX = hipX + step * 0.5 + 1.4;
    var kneeY = hipY + 8.6 - lift * 0.4;
    var footX = hipX + step + 1;

    if (lift < 1.4) {
      c.fillStyle = 'rgba(0,0,0,' + (0.34 - lift * 0.1) + ')';
      c.beginPath();
      c.ellipse(footX, 0, thick + 1.4, 1.6, 0, 0, TAU);
      c.fill();
    }

    limb(c, [[hipX, hipY], [kneeX, kneeY], [footX, -lift - 1]],
      thick, thick * 0.66,
      far ? shade(cfg.coat, -0.14) : cfg.coatLight,
      far ? shade(cfg.coat, -0.42) : cfg.coat,
      cfg.coatDark);

    /* the paw */
    c.fillStyle = far ? shade(cfg.coat, -0.34) : cfg.coatDark;
    c.beginPath();
    c.ellipse(footX + 1.4, -lift - 0.8, thick * 0.98, thick * 0.62, 0, 0, TAU);
    c.fill();
    if (cfg.tusk) {
      c.fillStyle = far ? shade(cfg.claw, -0.3) : cfg.claw;
      c.beginPath();
      c.ellipse(footX + 1.6, -lift - 0.4, thick * 0.6, thick * 0.3, 0, 0, TAU);
      c.fill();
    } else {
      c.strokeStyle = far ? shade(cfg.claw, -0.34) : cfg.claw;
      c.lineWidth = 0.9;
      for (var i = -1; i <= 1; i++) {
        c.beginPath();
        c.moveTo(footX + 1.4 + i * thick * 0.4, -lift - 1.2);
        c.lineTo(footX + 2.2 + i * thick * 0.4, -lift + 0.2);
        c.stroke();
      }
    }
  }

  function quadHeadSide(c, cfg) {
    var wide = cfg.wide;

    occl(c, -2, -1, 4, 3, 0.5);
    form(c, 0, 0, 4.6 * wide, 4.2, cfg.coatLight, cfg.coat, cfg.coatDark);
    form(c, 4.4 * wide, 1.4, 3 * wide, 2.4, cfg.coatLight, cfg.coat, cfg.coatDark);

    /* the nose */
    c.fillStyle = '#120d0a';
    c.beginPath();
    c.ellipse(6.9 * wide, 1.2, 0.9, 0.7, 0, 0, TAU);
    c.fill();

    /* a torn ear */
    c.fillStyle = cfg.coatDark;
    c.beginPath();
    c.moveTo(-1.4, -3.4);
    c.lineTo(-2.4, -8.6);
    c.lineTo(0.6, -4.4);
    c.closePath();
    c.fill();

    if (cfg.fang) {
      c.fillStyle = cfg.fang;
      [1.6, 4].forEach(function (fx) {
        c.beginPath();
        c.moveTo(fx * wide, 2.6);
        c.lineTo(fx * wide + 0.9, 2.6);
        c.lineTo(fx * wide + 0.45, 4.8);
        c.closePath();
        c.fill();
      });
    }

    if (cfg.tusk) {
      c.strokeStyle = cfg.fang;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(4.4 * wide, 2);
      c.quadraticCurveTo(8.4 * wide, 0.4, 7.6 * wide, -4);
      c.stroke();
    }

    /* the eye */
    var ex = 2.2 * wide;
    var eg = c.createRadialGradient(ex, -1.2, 0, ex, -1.2, 2.2);
    eg.addColorStop(0, rgba(cfg.eye, 0.95));
    eg.addColorStop(0.45, rgba(cfg.eye, 0.3));
    eg.addColorStop(1, rgba(cfg.eye, 0));
    c.fillStyle = eg;
    c.beginPath();
    c.arc(ex, -1.2, 2.2, 0, TAU);
    c.fill();
    c.fillStyle = '#0d0805';
    c.beginPath();
    c.arc(ex, -1.2, 1, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(ex - 0.3, -1.5, 0.36, 0, TAU);
    c.fill();

    /* blood on the muzzle */
    c.fillStyle = rgba('#5c1116', 0.42);
    c.beginPath();
    c.ellipse(4.6 * wide, 2.8, 1.8, 0.8, 0, 0, TAU);
    c.fill();

    rim(c, 0, 0, 4.8 * wide, 4.4, '#dff0ff', 0.16, PI * 0.85, PI * 1.5, 1.1);
  }

  function paintQuad(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var len = cfg.len;
    var wide = cfg.wide;
    var bodyY = -20 * wide - 2;
    var roll = sA * 0.8;
    var frontX = 11 * len;
    var backX = -12 * len;

    /* the far legs first, then the near ones over them */
    legQuad(c, cfg, frontX, bodyY + 7, -cA * 4.6, Math.max(0, sA) * 2.6, true, 2.6 * wide);
    legQuad(c, cfg, backX, bodyY + 7, cA * 4.6, Math.max(0, -sA) * 2.6, true, 2.8 * wide);

    /* the tail, swinging behind */
    c.strokeStyle = cfg.coatDark;
    c.lineWidth = 2.6 * wide;
    c.beginPath();
    c.moveTo(-16 * len, bodyY - 2);
    c.quadraticCurveTo(-24 * len + roll, bodyY - 8, -25 * len + roll * 1.6, bodyY - 15 + sA * 1.6);
    c.stroke();
    c.strokeStyle = rgba(cfg.coatLight, 0.24);
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-16 * len, bodyY - 2.6);
    c.quadraticCurveTo(-23 * len + roll, bodyY - 8.6, -24 * len + roll * 1.6, bodyY - 14.6 + sA * 1.6);
    c.stroke();

    /* the ribcage */
    var body = function (cc) {
      cc.beginPath();
      cc.ellipse(roll * 0.4, bodyY, 16 * len, 8.4 * wide, 0, 0, TAU);
    };
    clipped(c, body, function (cc) {
      var g = cc.createLinearGradient(-14, bodyY - 10, 14, bodyY + 9);
      g.addColorStop(0, cfg.coatLight);
      g.addColorStop(0.45, cfg.coat);
      g.addColorStop(1, cfg.coatDark);
      cc.fillStyle = g;
      cc.fillRect(-20, bodyY - 12, 40, 24);

      var sp = cc.createLinearGradient(0, bodyY - 9, 0, bodyY + 9);
      sp.addColorStop(0, 'rgba(255,255,255,0.1)');
      sp.addColorStop(0.4, 'rgba(0,0,0,0.05)');
      sp.addColorStop(1, 'rgba(0,0,0,0.46)');
      cc.fillStyle = sp;
      cc.fillRect(-20, bodyY - 12, 40, 24);

      cc.fillStyle = rgba(cfg.belly, 0.32);
      cc.beginPath();
      cc.ellipse(0, bodyY + 5, 12 * len, 3.4 * wide, 0, 0, TAU);
      cc.fill();

      cc.strokeStyle = 'rgba(255,255,255,0.07)';
      cc.lineWidth = 0.9;
      for (var r = 0; r < 4; r++) {
        cc.beginPath();
        cc.arc(0, bodyY + 1.6 + r * 1.8, 7 * len - r * 0.6, PI * 1.1, PI * 1.9);
        cc.stroke();
      }
      weave(cc, 0, bodyY, 11, 6, 22, '#ffffff', 0.03, 0.1);
    });

    /* the coat: fur over the whole animal */
    for (var f = 0; f < 46; f++) {
      var fy = bodyY + U.rand(-8, 8) * wide;
      var fx = U.rand(-15, 15) * len;
      c.strokeStyle = rgba(Math.random() < 0.5 ? cfg.coatDark : cfg.coatLight, U.rand(0.08, 0.28));
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(fx + U.rand(-2.4, 2.4) - 1.2, fy + U.rand(-1.4, 1.4));
      c.stroke();
    }

    /* the shoulders and the neck */
    form(c, roll * 0.4, bodyY - 5, 6.4 * len, 5, cfg.coatLight, cfg.coat, cfg.coatDark);

    /* the near legs, over the ribcage */
    legQuad(c, cfg, frontX, bodyY + 7, cA * 4.6, Math.max(0, -sA) * 2.6, false, 2.7 * wide);
    legQuad(c, cfg, backX, bodyY + 7, -cA * 4.6, Math.max(0, sA) * 2.6, false, 2.9 * wide);

    /* the head, carried low and bobbing with the trot */
    c.save();
    c.translate(19 * len + roll * 1.2, bodyY - 3 + Math.abs(cA) * 0.5);
    c.rotate(sA * 0.05);
    quadHeadSide(c, cfg);
    c.restore();

    rim(c, roll * 0.4, bodyY, 16 * len, 8.4 * wide, '#dff0ff', 0.14, PI * 0.9, PI * 1.55, 1.2);
  }

  /* ================================================================= bird */

  function wingSide(c, cfg, flap, near) {
    var g = c.createLinearGradient(0, -30, -16, -14);
    g.addColorStop(0, near ? cfg.bodyLight : cfg.bodyDark);
    g.addColorStop(1, cfg.feather);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-1.6, -26 + flap * 1.6);
    c.quadraticCurveTo(-12, -32 - flap * 5, -21, -25 - flap * 9);
    c.quadraticCurveTo(-15, -19 - flap * 3, -6, -19);
    c.closePath();
    c.fill();
    for (var i = 0; i < 6; i++) {
      c.strokeStyle = rgba(cfg.feather, 0.4);
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(-5 - i * 2.4, -25 - flap * 3 + i * 0.8);
      c.lineTo(-8 - i * 2.6, -28 - flap * 6 + i * 1.4);
      c.stroke();
    }
  }

  function paintBird(c, cfg, ph) {
    var a = ph * TAU;
    var flap = Math.sin(a);
    var bob = -Math.cos(a) * 1.2;

    /* the far wing, under the body */
    wingSide(c, cfg, -flap, true);

    /* the tail feathers */
    c.fillStyle = cfg.feather;
    for (var i = -1; i <= 1; i++) {
      c.beginPath();
      c.moveTo(-7, -22);
      c.quadraticCurveTo(-14, -24 + i * 2, -19, -22 + i * 3 + flap);
      c.quadraticCurveTo(-14, -20 + i * 2, -7, -19);
      c.closePath();
      c.fill();
    }

    /* the body */
    var g = c.createLinearGradient(-2, -30, 4, -16);
    g.addColorStop(0, cfg.bodyLight);
    g.addColorStop(0.5, cfg.body);
    g.addColorStop(1, cfg.bodyDark);
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, -21, 9.4, 6.6, -0.1, 0, TAU);
    c.fill();
    sheen(c, -2.4, -24.4, 4.4, 2.6, 0.16);

    /* the neck and head, nodding with the beat */
    c.save();
    c.translate(8 + flap * 0.4, -26 + bob);
    c.rotate(flap * 0.05);
    form(c, 0, 0, 3.6, 3.2, cfg.bodyLight, cfg.body, cfg.bodyDark);
    /* the beak */
    var bg = c.createLinearGradient(0, 3, 0, -1);
    bg.addColorStop(0, cfg.beak);
    bg.addColorStop(1, cfg.beakDark);
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(3.4, 0.2);
    c.lineTo(8.4, -0.4);
    c.lineTo(3.6, -1.8);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.38)';
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(3.6, -0.8);
    c.lineTo(8, -0.5);
    c.stroke();
    var eg = c.createRadialGradient(1.4, -1, 0, 1.4, -1, 1.8);
    eg.addColorStop(0, rgba(cfg.eye, 0.95));
    eg.addColorStop(1, rgba(cfg.eye, 0));
    c.fillStyle = eg;
    c.beginPath();
    c.arc(1.4, -1, 1.8, 0, TAU);
    c.fill();
    c.fillStyle = '#120c08';
    c.beginPath();
    c.arc(1.4, -1, 0.8, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(1.3, -1.3, 0.3, 0, TAU);
    c.fill();
    c.restore();

    /* the near wing, over the body */
    wingSide(c, cfg, flap, false);

    /* the legs, tucked and swinging */
    c.strokeStyle = cfg.talon;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(1, -16);
    c.quadraticCurveTo(2 + flap * 0.6, -13, 4, -12);
    c.stroke();

    strands(c, 22, 0, -21, 2, 8, cfg.feather, 0.1, 0.32, 2.2);
    rim(c, 0, -22, 9.4, 6.6, '#dff0ff', 0.18, PI * 0.9, PI * 1.5, 1.1);
  }

  /* =============================================================== bosses */

  function paintWarden(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var bob = Math.abs(cA) * 1.6;

    /* the root legs, stepping */
    [[-8, 1], [6, -1]].forEach(function (lg) {
      var step = (lg[1] > 0 ? sA : -sA) * 5;
      var lift = Math.max(0, lg[1] > 0 ? cA : -cA) * 3;
      limb(c, [[lg[0], -26], [lg[0] + step * 0.4, -13], [lg[0] + step, -lift - 1]],
        4.6, 3,
        shade(cfg.body, 0.16), cfg.body, cfg.dark);
      c.fillStyle = 'rgba(0,0,0,0.42)';
      c.beginPath();
      c.ellipse(lg[0] + step, 0, 6.4, 2.4, 0, 0, TAU);
      c.fill();
      /* toes of root */
      c.strokeStyle = cfg.dark;
      c.lineWidth = 1.8;
      for (var t = -1; t <= 1; t++) {
        c.beginPath();
        c.moveTo(lg[0] + step, -1.6);
        c.lineTo(lg[0] + step + t * 3.4, 0.6);
        c.stroke();
      }
    });

    /* the trunk */
    var trunk = function (cc) {
      cc.beginPath();
      cc.moveTo(-12, -24);
      cc.quadraticCurveTo(-16 + sA * 1.4, -40, -9 + sA, -52);
      cc.quadraticCurveTo(0, -58, 9 + sA, -52);
      cc.quadraticCurveTo(16 + sA * 1.4, -40, 12, -24);
      cc.quadraticCurveTo(0, -18 + bob, -12, -24);
      cc.closePath();
    };
    clipped(c, trunk, function (cc) {
      var g = cc.createLinearGradient(-15, -56, 15, -20);
      g.addColorStop(0, shade(cfg.body, 0.3));
      g.addColorStop(0.4, cfg.body);
      g.addColorStop(1, cfg.dark);
      cc.fillStyle = g;
      cc.fillRect(-22, -60, 44, 44);

      for (var i = 0; i < 20; i++) {
        cc.fillStyle = rgba('#0c150d', U.rand(0.12, 0.4));
        cc.beginPath();
        cc.ellipse(U.rand(-12, 12), U.rand(-56, -20), U.rand(1.6, 4.6), U.rand(2.4, 7),
          U.rand(-0.4, 0.4), 0, TAU);
        cc.fill();
      }
      for (var v = 0; v < 10; v++) {
        var gx = -10 + v * 2.4;
        cc.strokeStyle = v % 2 ? 'rgba(0,0,0,0.4)' : 'rgba(190,220,160,0.09)';
        cc.lineWidth = U.rand(0.8, 2);
        cc.beginPath();
        cc.moveTo(gx * 0.8 + sA, -54);
        cc.quadraticCurveTo(gx * 1.1, -38, gx, -22);
        cc.stroke();
      }
      var mg = cc.createLinearGradient(0, -30, 0, -18);
      mg.addColorStop(0, 'rgba(46,92,50,0)');
      mg.addColorStop(1, 'rgba(46,92,50,0.7)');
      cc.fillStyle = mg;
      cc.fillRect(-22, -60, 44, 44);
      speckle(cc, 34, 0, -30, 11, 12, '#2e5c32', 0.14, 0.48, 2.2);
    });

    /* the hollow chest, and the sap light turning in it */
    var hg = c.createRadialGradient(0, -36, 0.5, 0, -36, 11);
    hg.addColorStop(0, 'rgba(0,0,0,0.95)');
    hg.addColorStop(0.7, 'rgba(4,10,6,0.9)');
    hg.addColorStop(1, 'rgba(4,10,6,0)');
    c.fillStyle = hg;
    c.beginPath();
    c.ellipse(sA * 0.6, -36, 8, 9.4, 0, 0, TAU);
    c.fill();

    var glow = c.createRadialGradient(0, -36, 0, 0, -36, 9 + Math.abs(sA) * 1.4);
    glow.addColorStop(0, rgba(cfg.eye, 0.6));
    glow.addColorStop(0.45, rgba(cfg.eye, 0.22));
    glow.addColorStop(1, rgba(cfg.eye, 0));
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, -36, 9 + Math.abs(sA) * 1.4, 0, TAU);
    c.fill();

    /* the eyes */
    [-2.6, 2.8].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -45, 0, ex, -45, 3);
      eg.addColorStop(0, rgba(cfg.eye, 1));
      eg.addColorStop(0.4, rgba(cfg.eye, 0.55));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -45, 3, 0, TAU);
      c.fill();
      c.fillStyle = '#f2ffdc';
      c.beginPath();
      c.arc(ex, -45, 1, 0, TAU);
      c.fill();
    });

    /* gnashing bark teeth */
    c.fillStyle = '#d8d2ae';
    for (var t2 = -2; t2 <= 2; t2++) {
      c.beginPath();
      c.moveTo(t2 * 2.4 - 0.8, -39);
      c.lineTo(t2 * 2.4 + 0.8, -39);
      c.lineTo(t2 * 2.4, -35.4);
      c.closePath();
      c.fill();
    }

    /* the branch arms, swinging with the stride */
    [-1, 1].forEach(function (sg) {
      var lift = (sg > 0 ? cA : -cA) * 4;
      limb(c, [[sg * 11, -45], [sg * 20, -36 - lift * 0.4], [sg * 23, -26 - lift]],
        3.4, 2.2, shade(cfg.body, 0.2), cfg.body, cfg.dark);
      c.strokeStyle = cfg.dark;
      c.lineWidth = 1.8;
      for (var f = 0; f < 3; f++) {
        c.beginPath();
        c.moveTo(sg * 23, -26 - lift);
        c.lineTo(sg * (22 + f * 2), -30 - f * 2.4 - lift);
        c.stroke();
      }
      c.fillStyle = 'rgba(150,220,120,0.3)';
      c.beginPath();
      c.ellipse(sg * 20, -34 - lift * 0.6, 2.6, 1.2, sg * 0.6, 0, TAU);
      c.fill();
    });

    /* the crown of broken branches */
    c.strokeStyle = shade(cfg.dark, 0.16);
    c.lineWidth = 2.4;
    for (var b = -3; b <= 3; b++) {
      c.beginPath();
      c.moveTo(b * 3.4 + sA, -55);
      c.lineTo(b * 4.4 + sA * 1.4, -62 - Math.abs(b) * 0.8);
      c.stroke();
    }

    /* hanging vines */
    for (var vv = 0; vv < 6; vv++) {
      var vx = U.rand(-11, 11);
      var vy = U.rand(-46, -24) + bob * 0.4;
      c.strokeStyle = 'rgba(58,110,66,0.5)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(vx, vy);
      c.quadraticCurveTo(vx + 2 + sA, vy + 5, vx - 1, vy + 9);
      c.stroke();
    }

    rim(c, 0, -38, 13, 20, '#b6ff9a', 0.18, PI * 0.85, PI * 1.5, 1.8);
  }

  function paintTuskfather(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var bodyY = -26;
    var roll = sA * 1.2;

    /* four heavy legs, the trot of a boar */
    [[18, 1], [-14, -1]].forEach(function (lg) {
      var step = (lg[1] > 0 ? cA : -cA) * 5.4;
      var lift = Math.max(0, lg[1] > 0 ? -sA : sA) * 3;
      limb(c, [[lg[0], bodyY + 9], [lg[0] + step * 0.4, -12], [lg[0] + step, -lift - 1]],
        5, 3.4, shade(cfg.body, 0.16), cfg.body, cfg.dark);
      c.fillStyle = '#1b1108';
      c.beginPath();
      c.ellipse(lg[0] + step, -lift - 0.6, 5.6, 2.6, 0, 0, TAU);
      c.fill();
    });

    /* the body */
    var body = function (cc) {
      cc.beginPath();
      cc.ellipse(roll * 0.4, bodyY, 27, 14, 0, 0, TAU);
    };
    clipped(c, body, function (cc) {
      var g = cc.createLinearGradient(-24, bodyY - 14, 24, bodyY + 14);
      g.addColorStop(0, shade(cfg.body, 0.24));
      g.addColorStop(0.42, cfg.body);
      g.addColorStop(1, cfg.dark);
      cc.fillStyle = g;
      cc.fillRect(-32, bodyY - 18, 64, 36);

      var o = cc.createLinearGradient(0, bodyY + 4, 0, bodyY + 14);
      o.addColorStop(0, 'rgba(0,0,0,0)');
      o.addColorStop(1, 'rgba(0,0,0,0.5)');
      cc.fillStyle = o;
      cc.fillRect(-32, bodyY - 18, 64, 36);

      for (var i = 0; i < 7; i++) {
        cc.strokeStyle = 'rgba(40,24,12,0.5)';
        cc.lineWidth = U.rand(1, 2.4);
        cc.beginPath();
        var sx = U.rand(-22, 22);
        var sy = bodyY + U.rand(-10, 10);
        cc.moveTo(sx, sy);
        cc.lineTo(sx + U.rand(-6, 6), sy + U.rand(3, 9));
        cc.stroke();
      }
      speckle(cc, 46, 0, bodyY, 24, 11, '#2b1d0e', 0.08, 0.3, 3);
      weave(cc, 0, bodyY, 21, 11, 36, '#ffffff', 0.03, 0.09);
    });

    /* the bristled mane down the spine */
    for (var b = 0; b < 80; b++) {
      var bx = -24 + b * 0.6;
      var by = bodyY - 12 + Math.sin(b * 0.4) * 1.4;
      c.strokeStyle = rgba(cfg.dark, U.rand(0.2, 0.6));
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx - U.rand(-2, 2), by - U.rand(3, 7));
      c.stroke();
    }

    /* the great head */
    c.save();
    c.translate(28 + roll, bodyY - 2 + Math.abs(cA) * 0.6);
    c.rotate(sA * 0.06);
    form(c, 0, 0, 11, 9.4, shade(cfg.body, 0.28), cfg.body, cfg.dark);
    form(c, 8, 5, 6.4, 4.6, shade(cfg.body, 0.2), cfg.body, cfg.dark);

    /* steam out of the snout */
    c.fillStyle = 'rgba(230,210,180,0.1)';
    c.beginPath();
    c.ellipse(6, 10, 5, 3 + Math.abs(sA) * 0.6, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#120c07';
    [4, 9].forEach(function (nx) {
      c.beginPath();
      c.ellipse(nx, 5.4, 1.2, 0.9, 0, 0, TAU);
      c.fill();
    });

    /* the tusks */
    [2, 8].forEach(function (tx, i) {
      c.strokeStyle = cfg.eye;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(tx, 6);
      c.quadraticCurveTo(tx + 8, 3, tx + 6 + i * 2, -6);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(tx + 0.4, 5.6);
      c.quadraticCurveTo(tx + 7.4, 2.6, tx + 5.6 + i * 2, -5.6);
      c.stroke();
    });

    /* the eyes */
    [4, 9.4].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -1, 0, ex, -1, 3.4);
      eg.addColorStop(0, rgba(cfg.eye, 1));
      eg.addColorStop(0.4, rgba(cfg.eye, 0.5));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -1, 3.4, 0, TAU);
      c.fill();
      c.fillStyle = '#fff4d8';
      c.beginPath();
      c.arc(ex, -1, 0.9, 0, TAU);
      c.fill();
    });

    /* a torn ear */
    c.fillStyle = shade(cfg.dark, 0.16);
    c.beginPath();
    c.moveTo(-2, -7);
    c.lineTo(-6, -14);
    c.lineTo(1, -9);
    c.closePath();
    c.fill();
    c.restore();

    rim(c, roll * 0.4, bodyY, 27, 14, '#ffd9a0', 0.16, PI * 0.9, PI * 1.55, 2);
  }

  function paintReaper(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var float = 3 + sA * 1.6;

    /* a ring of sand turning under the hood */
    for (var i = 0; i < 24; i++) {
      var ang = (i / 24) * TAU + a * 0.4;
      var rr = 17 + Math.sin(i * 1.7 + a) * 2.6;
      c.fillStyle = 'rgba(226,196,136,' + U.rand(0.1, 0.32) + ')';
      c.beginPath();
      c.ellipse(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.34,
        U.rand(1.6, 3.4), U.rand(1, 2), ang, 0, TAU);
      c.fill();
    }

    /* the robe, hanging in the air with no feet */
    var robe = function (cc) {
      cc.beginPath();
      cc.moveTo(-11, -40);
      cc.quadraticCurveTo(-19 + sA * 2.4, -22, -14 + sA * 3.4, -8 + float);
      cc.quadraticCurveTo(-7, -3 + float, -2 + cA * 1.4, -7 + float);
      cc.quadraticCurveTo(2, -2.4 + float, 7 + cA * 1.4, -7 + float);
      cc.quadraticCurveTo(13, -3 + float, 15 + sA * 3.4, -8 + float);
      cc.quadraticCurveTo(20 + sA * 2.4, -22, 12, -40);
      cc.quadraticCurveTo(0, -48, -11, -40);
      cc.closePath();
    };
    clipped(c, robe, function (cc) {
      var g = cc.createLinearGradient(-18, -44, 18, -4);
      g.addColorStop(0, shade(cfg.body, 0.26));
      g.addColorStop(0.45, cfg.body);
      g.addColorStop(1, cfg.dark);
      cc.fillStyle = g;
      cc.fillRect(-26, -50, 52, 52);

      for (var w = 0; w < 12; w++) {
        var wy = U.rand(-40, -10);
        var wx = U.rand(-14, 14);
        cc.strokeStyle = 'rgba(240,228,190,' + U.rand(0.08, 0.24) + ')';
        cc.lineWidth = U.rand(1.2, 3);
        cc.beginPath();
        cc.moveTo(wx - 8, wy);
        cc.quadraticCurveTo(wx, wy + U.rand(-3, 3) + sA, wx + 8, wy + U.rand(-2, 2));
        cc.stroke();
      }
      for (var f = 0; f < 8; f++) {
        var fx = -12 + f * 3.2;
        cc.strokeStyle = f % 2 ? 'rgba(0,0,0,0.4)' : 'rgba(255,240,200,0.08)';
        cc.lineWidth = U.rand(0.8, 1.8);
        cc.beginPath();
        cc.moveTo(fx * 0.5, -42);
        cc.quadraticCurveTo(fx * 0.9 + sA * 2, -22, fx + sA * 3.4, -7 + float);
        cc.stroke();
      }
      var hg = cc.createLinearGradient(0, -16, 0, 0);
      hg.addColorStop(0, 'rgba(0,0,0,0)');
      hg.addColorStop(1, 'rgba(0,0,0,0.7)');
      cc.fillStyle = hg;
      cc.fillRect(-26, -50, 52, 52);
    });

    /* the hood */
    var hood = function (cc) {
      cc.beginPath();
      cc.moveTo(-8.4, -40);
      cc.quadraticCurveTo(-10.4, -56, 0, -58);
      cc.quadraticCurveTo(10.4, -56, 8.4, -40);
      cc.quadraticCurveTo(0, -36, -8.4, -40);
      cc.closePath();
    };
    clipped(c, hood, function (cc) {
      var g = cc.createLinearGradient(-9, -57, 9, -37);
      g.addColorStop(0, shade(cfg.body, 0.3));
      g.addColorStop(1, cfg.dark);
      cc.fillStyle = g;
      cc.fillRect(-12, -60, 24, 26);
      var v = cc.createRadialGradient(2, -47, 0.5, 2, -46, 7);
      v.addColorStop(0, 'rgba(0,0,0,0.96)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      cc.fillStyle = v;
      cc.fillRect(-12, -60, 24, 26);
    });

    [1, 5.4].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -47, 0, ex, -47, 4);
      eg.addColorStop(0, rgba(cfg.eye, 1));
      eg.addColorStop(0.35, rgba(cfg.eye, 0.55));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -47, 4, 0, TAU);
      c.fill();
    });

    /* the scythe, held out and turning with the stride */
    c.save();
    c.translate(13, -34 + float * 0.4);
    c.rotate(-0.4 + sA * 0.2);
    c.strokeStyle = cfg.dark;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, 12);
    c.lineTo(0, -24);
    c.stroke();
    c.strokeStyle = shade(cfg.eye, -0.1);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -22);
    c.quadraticCurveTo(-14, -28, -19, -17);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(0, -23);
    c.quadraticCurveTo(-13, -29, -18, -18);
    c.stroke();
    c.restore();

    /* a bony hand */
    c.strokeStyle = cfg.dark;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(8, -34 + float * 0.4);
    c.quadraticCurveTo(12 + sA, -30, 13, -26 + float * 0.4);
    c.stroke();
    c.fillStyle = '#e6dfc8';
    c.beginPath();
    c.arc(13, -26 + float * 0.4, 2, 0, TAU);
    c.fill();

    rim(c, 0, -46, 9, 12, cfg.eye, 0.26, PI * 0.8, PI * 1.5, 1.6);
  }

  function paintTitan(c, cfg, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);
    var bob = Math.abs(cA) * 1.6;

    /* heavy legs, each one planted with a stomp */
    [[-6, 1], [6, -1]].forEach(function (lg) {
      var step = (lg[1] > 0 ? sA : -sA) * 4.4;
      var lift = Math.max(0, lg[1] > 0 ? cA : -cA) * 3;
      limb(c, [[lg[0], -26], [lg[0] + step * 0.4, -13], [lg[0] + step, -lift - 1]],
        6, 4.4, shade(cfg.body, 0.24), cfg.body, cfg.dark);
      c.fillStyle = '#16242e';
      c.beginPath();
      c.ellipse(lg[0] + step, -lift - 0.6, 6.6, 3, 0, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(214,246,255,0.35)';
      c.beginPath();
      c.ellipse(lg[0] + step - 1.4, -lift - 2, 3, 1.2, -0.3, 0, TAU);
      c.fill();
    });

    /* the trunk */
    var body = function (cc) {
      cc.beginPath();
      cc.moveTo(-11, -24);
      cc.quadraticCurveTo(-16, -40, -9 + sA, -50);
      cc.quadraticCurveTo(0, -55, 9 + sA, -50);
      cc.quadraticCurveTo(16, -40, 11, -24);
      cc.quadraticCurveTo(0, -19 + bob, -11, -24);
      cc.closePath();
    };
    clipped(c, body, function (cc) {
      var g = cc.createLinearGradient(-15, -54, 15, -20);
      g.addColorStop(0, shade(cfg.body, 0.34));
      g.addColorStop(0.45, cfg.body);
      g.addColorStop(1, cfg.dark);
      cc.fillStyle = g;
      cc.fillRect(-22, -58, 44, 42);

      /* plates of ice, each with a lit edge */
      for (var i = 0; i < 12; i++) {
        var px = U.rand(-10, 10);
        var py = U.rand(-50, -24);
        var pw = U.rand(3, 6);
        var ph2 = U.rand(2, 5);
        cc.fillStyle = 'rgba(224,248,255,0.22)';
        cc.beginPath();
        cc.moveTo(px, py);
        cc.lineTo(px + pw, py + ph2 * 0.4);
        cc.lineTo(px + pw * 0.6, py + ph2);
        cc.closePath();
        cc.fill();
        cc.strokeStyle = 'rgba(255,255,255,0.35)';
        cc.lineWidth = 0.6;
        cc.stroke();
      }
      /* the seams that glow from inside */
      cc.strokeStyle = rgba(cfg.eye, 0.4);
      cc.lineWidth = 1.2;
      for (var s = 0; s < 5; s++) {
        var sx = U.rand(-9, 9);
        var sy = U.rand(-46, -26);
        cc.beginPath();
        cc.moveTo(sx, sy);
        cc.lineTo(sx + U.rand(-5, 5), sy + U.rand(2, 7));
        cc.lineTo(sx + U.rand(-7, 7), sy + U.rand(6, 11));
        cc.stroke();
      }
      var o = cc.createLinearGradient(0, -28, 0, -18);
      o.addColorStop(0, 'rgba(0,0,0,0)');
      o.addColorStop(1, 'rgba(0,0,0,0.55)');
      cc.fillStyle = o;
      cc.fillRect(-22, -58, 44, 42);
    });

    /* the core burning through the ice */
    var cg = c.createRadialGradient(0, -38, 0, 0, -38, 9 + bob);
    cg.addColorStop(0, rgba(cfg.eye, 0.7));
    cg.addColorStop(0.5, rgba(cfg.eye, 0.24));
    cg.addColorStop(1, rgba(cfg.eye, 0));
    c.fillStyle = cg;
    c.beginPath();
    c.arc(0, -38, 9 + bob, 0, TAU);
    c.fill();

    /* the arms, huge and slow */
    [-1, 1].forEach(function (sg) {
      var swing = (sg > 0 ? cA : -cA) * 4;
      limb(c, [[sg * 11, -48], [sg * 18, -38 + swing], [sg * 17, -24 + swing]],
        4.8, 3.6, shade(cfg.body, 0.3), cfg.body, cfg.dark);
      c.fillStyle = shade(cfg.body, 0.1);
      c.beginPath();
      c.arc(sg * 17, -23 + swing, 4, 0, TAU);
      c.fill();
      c.strokeStyle = '#eafaff';
      c.lineWidth = 1.4;
      for (var f = 0; f < 3; f++) {
        c.beginPath();
        c.moveTo(sg * (15 + f * 1.6), -21 + swing);
        c.lineTo(sg * (15 + f * 1.6) + sg * 1.2, -18 + swing);
        c.stroke();
      }
      /* icicles hanging from the shoulder */
      c.fillStyle = 'rgba(214,246,255,0.85)';
      c.beginPath();
      c.moveTo(sg * 9, -50);
      c.lineTo(sg * 13, -60 - swing * 0.4);
      c.lineTo(sg * 13, -49);
      c.closePath();
      c.fill();
    });

    /* the head */
    c.save();
    c.translate(sA * 1.2, -52 + bob * 0.5);
    form(c, 0, 0, 7.6, 7, shade(cfg.body, 0.36), cfg.body, cfg.dark);
    c.fillStyle = 'rgba(18,30,40,0.7)';
    c.beginPath();
    c.ellipse(0, -3, 6.4, 2.4, 0, 0, TAU);
    c.fill();
    [-2.8, 2.8].forEach(function (ex) {
      var eg = c.createRadialGradient(ex, -0.6, 0, ex, -0.6, 3.6);
      eg.addColorStop(0, rgba(cfg.eye, 1));
      eg.addColorStop(0.4, rgba(cfg.eye, 0.5));
      eg.addColorStop(1, rgba(cfg.eye, 0));
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, -0.6, 3.6, 0, TAU);
      c.fill();
      c.fillStyle = '#f4ffff';
      c.beginPath();
      c.arc(ex, -0.6, 1, 0, TAU);
      c.fill();
    });
    c.fillStyle = 'rgba(14,24,32,0.8)';
    c.beginPath();
    c.ellipse(0, 4, 4, 2, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#f0feff';
    for (var t2 = -2; t2 <= 2; t2++) {
      c.beginPath();
      c.moveTo(t2 * 1.5, 3);
      c.lineTo(t2 * 1.5 + 0.9, 3);
      c.lineTo(t2 * 1.5 + 0.45, 6);
      c.closePath();
      c.fill();
    }
    /* the crown of ice */
    c.fillStyle = 'rgba(226,248,255,0.9)';
    for (var k = -2; k <= 2; k++) {
      c.beginPath();
      c.moveTo(k * 3, -5);
      c.lineTo(k * 3.8, -11 - Math.abs(k) * 1.2);
      c.lineTo(k * 2, -5.6);
      c.closePath();
      c.fill();
    }
    c.restore();

    /* frost at the feet */
    c.fillStyle = 'rgba(214,240,255,0.1)';
    c.beginPath();
    c.ellipse(0, 0, 20, 4, 0, 0, TAU);
    c.fill();

    rim(c, 0, -36, 14, 19, '#d9f6ff', 0.2, PI * 0.85, PI * 1.5, 2);
  }

  /* =============================================================== hunter */

  /* The hunter's palette: oilskin green-black, worn leather, and the one warm
     note of a blood-red scarf. Every tone belongs to the same hour of moonlight,
     so the figure reads as one lit object rather than a set of parts. */
  var HUNT = {
    coat: '#2b5040',
    coatLit: '#4b8a6d',
    coatMid: '#1d3a2e',
    coatDark: '#0a1712',
    coatDeep: '#040b08',
    leather: '#4a3320',
    leatherLit: '#8b6238',
    leatherDark: '#170f07',
    trouser: '#2b312a',
    trouserLit: '#49523f',
    trouserDark: '#0b0e0a',
    boot: '#1b140e',
    bootLit: '#4a3724',
    skin: '#b89b78',
    skinLit: '#e9cca2',
    skinDark: '#3d2f20',
    metal: '#9aa5aa',
    scarf: '#7a2622',
    scarfLit: '#a9493c',
    scarfDark: '#280a0a',
    bone: '#ded3b0',
    eye: '#a6ffc8'
  };

  /* one boot planted on the ground, toe forward: a sole, an instep catching the
     light, and the leather going dark where it turns under */
  function hunterBoot(c, x, y, far) {
    var shape = function (cc) {
      cc.beginPath();
      cc.moveTo(x - 3.2, y - 0.1);
      cc.lineTo(x + 6.6, y - 0.1);
      cc.quadraticCurveTo(x + 7.4, y - 1.7, x + 5.4, y - 2.8);
      cc.lineTo(x + 1.8, y - 3.6);
      cc.lineTo(x - 0.4, y - 5.6);
      cc.quadraticCurveTo(x - 2.9, y - 5.8, x - 3.2, y - 3.2);
      cc.closePath();
    };

    c.fillStyle = far ? shade(HUNT.boot, -0.35) : HUNT.boot;
    shape(c);
    c.fill();

    c.save();
    shape(c);
    c.clip();
    var g = c.createLinearGradient(x - 2, y - 6.4, x + 5, y - 1);
    g.addColorStop(0, far ? 'rgba(150,190,170,0.05)' : 'rgba(255,236,204,0.26)');
    g.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = g;
    c.fillRect(x - 4, y - 7, 13, 8);
    /* the sole, sunk in shadow */
    c.fillStyle = 'rgba(0,0,0,0.72)';
    c.fillRect(x - 4, y - 1.1, 12, 1.3);
    /* the strap across the instep */
    c.strokeStyle = far ? 'rgba(0,0,0,0.5)' : rgba(HUNT.leatherLit, 0.65);
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(x + 0.2, y - 3.1);
    c.lineTo(x + 1.8, y - 4.6);
    c.stroke();
    c.restore();
  }

  /* one leg walking: hip to knee to ankle, then the boot */
  function hunterLeg(c, hipX, hipY, phase, far) {
    var s = Math.sin(phase);
    var k = Math.cos(phase);
    var lift = Math.max(0, k) * 3.2;
    var footX = hipX + s * 6.4;
    var footY = -lift;
    var kneeX = hipX + s * 3.2 + 1.6 + lift * 0.3;
    var kneeY = -14.4 - lift * 0.4;

    var trouLit = far ? shade(HUNT.trouserLit, -0.34) : HUNT.trouserLit;
    var trou = far ? shade(HUNT.trouser, -0.3) : HUNT.trouser;
    var trouDark = far ? shade(HUNT.trouserDark, -0.25) : HUNT.trouserDark;

    /* the ground takes its weight */
    if (lift < 1.8) {
      occl(c, footX + 2.2, -0.2, 6, 1.9, 0.55 - lift * 0.2);
    }

    limb(c, [[hipX, hipY], [kneeX, kneeY]], 3.5, 2.6, trouLit, trou, trouDark);
    limb(c, [[kneeX, kneeY], [footX + 0.4, footY - 3.4]], 2.5, 1.8, trouLit, trou, trouDark);

    /* the leather knee guard */
    c.strokeStyle = far ? 'rgba(0,0,0,0.5)' : rgba(HUNT.leatherLit, 0.55);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(kneeX - 1.4, kneeY - 1.7);
    c.lineTo(kneeX + 1.7, kneeY - 2.3);
    c.stroke();

    hunterBoot(c, footX, footY, far);
  }

  /* one arm: a sleeve with a cuff, ending in a gloved hand */
  function hunterArm(c, shX, shY, handX, handY, far) {
    var ex = shX + (handX - shX) * 0.45 + 1.7;
    var ey = shY + (handY - shY) * 0.58 + 0.4;

    var lit = far ? shade(HUNT.coatMid, -0.28) : HUNT.coat;
    var mid = far ? shade(HUNT.coatDark, -0.08) : HUNT.coatMid;
    var dark = HUNT.coatDeep;

    limb(c, [[shX, shY], [ex, ey], [handX, handY]], 2.9, 2.0, lit, mid, dark);

    var ca = Math.atan2(handY - ey, handX - ex);
    var nx = -Math.sin(ca);
    var ny = Math.cos(ca);

    /* the cuff */
    c.strokeStyle = far ? 'rgba(0,0,0,0.45)' : rgba(HUNT.leatherLit, 0.55);
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(handX - Math.cos(ca) * 1.7 + nx * 1.9, handY - Math.sin(ca) * 1.7 + ny * 1.9);
    c.lineTo(handX - Math.cos(ca) * 1.7 - nx * 1.9, handY - Math.sin(ca) * 1.7 - ny * 1.9);
    c.stroke();

    /* the gloved hand closed round the weapon */
    c.fillStyle = far ? shade(HUNT.leatherDark, -0.2) : HUNT.leather;
    c.beginPath();
    c.ellipse(handX, handY, 2.2, 1.9, ca, 0, TAU);
    c.fill();
    c.fillStyle = far ? 'rgba(0,0,0,0.4)' : rgba(HUNT.leatherLit, 0.7);
    c.beginPath();
    c.ellipse(handX - 0.3, handY - 0.7, 1.4, 0.75, ca, 0, TAU);
    c.fill();
  }

  /* the head, seen from the side: a dark hood with the moon on its crown, and
     inside the opening a lit profile — brow, nose, chin — one glowing eye and
     the scarf pulled up over the mouth */
  function hunterHead(c, x, y, tilt) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);

    var hood = function (cc) {
      cc.beginPath();
      cc.moveTo(-4.0, 3.2);
      cc.quadraticCurveTo(-5.8, 0.4, -4.8, -3.4);
      cc.quadraticCurveTo(-3.0, -6.0, 0.6, -5.8);
      cc.quadraticCurveTo(3.8, -5.6, 4.8, -2.2);
      cc.quadraticCurveTo(5.2, 0.8, 3.4, 2.8);
      cc.quadraticCurveTo(0, 4.0, -4.0, 3.2);
      cc.closePath();
    };

    clipped(c, hood, function (cc) {
      var i;
      /* felt, nearly black: the head is a shape, and the face is the light */
      var g = cc.createLinearGradient(-4, -6, 5, 4);
      g.addColorStop(0, '#263d31');
      g.addColorStop(0.42, '#13221b');
      g.addColorStop(1, '#040907');
      cc.fillStyle = g;
      cc.fillRect(-8, -8, 16, 14);

      /* the opening, hollowed back into the hood */
      var og = cc.createRadialGradient(3.4, -0.8, 0.4, 2.6, -0.2, 5.4);
      og.addColorStop(0, 'rgba(2,4,3,0.96)');
      og.addColorStop(0.62, 'rgba(3,6,4,0.8)');
      og.addColorStop(1, 'rgba(3,6,4,0)');
      cc.fillStyle = og;
      cc.fillRect(-8, -8, 16, 14);

      /* the face: a lit profile from brow to chin */
      var face = function (q) {
        q.beginPath();
        q.moveTo(2.9, -3.2);
        q.lineTo(4.7, -1.4);
        q.lineTo(4.2, -0.5);
        q.lineTo(4.6, 0.3);
        q.lineTo(3.8, 0.9);
        q.lineTo(3.7, 2.1);
        q.quadraticCurveTo(2.1, 2.4, 1.8, -0.8);
        q.closePath();
      };
      var fg = cc.createLinearGradient(1.8, -3.2, 4.8, 2.4);
      fg.addColorStop(0, '#e4c69c');
      fg.addColorStop(0.5, '#b18c63');
      fg.addColorStop(1, '#5e472e');
      cc.fillStyle = fg;
      face(cc);
      cc.fill();

      /* the socket, sunk into shadow so the eye is the only light in it */
      cc.fillStyle = 'rgba(7,9,7,0.78)';
      cc.beginPath();
      cc.ellipse(3.1, -1.8, 1.5, 0.85, -0.16, 0, TAU);
      cc.fill();
      var eg = cc.createRadialGradient(3.4, -1.8, 0, 3.4, -1.8, 1.5);
      eg.addColorStop(0, 'rgba(228,255,242,0.96)');
      eg.addColorStop(0.32, rgba(HUNT.eye, 0.6));
      eg.addColorStop(1, rgba(HUNT.eye, 0));
      cc.fillStyle = eg;
      cc.beginPath();
      cc.arc(3.4, -1.8, 1.5, 0, TAU);
      cc.fill();
      cc.fillStyle = '#f4fffa';
      cc.beginPath();
      cc.ellipse(3.5, -1.8, 0.55, 0.4, 0, 0, TAU);
      cc.fill();

      /* the scarf over the mouth, folded and caught by the light */
      cc.fillStyle = HUNT.scarf;
      cc.beginPath();
      cc.moveTo(0.4, 1.0);
      cc.quadraticCurveTo(2.4, 0.7, 4.5, 1.2);
      cc.quadraticCurveTo(4.1, 2.9, 2.6, 3.4);
      cc.quadraticCurveTo(0.8, 3.5, 0, 2.6);
      cc.closePath();
      cc.fill();
      cc.strokeStyle = rgba(HUNT.scarfDark, 0.75);
      cc.lineWidth = 0.6;
      for (i = 0; i < 3; i++) {
        cc.beginPath();
        cc.moveTo(0.2 + i * 0.5, 1.6 + i * 0.5);
        cc.quadraticCurveTo(2.2, 1.2 + i * 0.6, 4.2, 1.7 + i * 0.5);
        cc.stroke();
      }
      cc.fillStyle = rgba(HUNT.scarfLit, 0.45);
      cc.beginPath();
      cc.ellipse(3.2, 1.6, 1.0, 0.45, 0.2, 0, TAU);
      cc.fill();

      /* the hood's own folds, falling back over the skull */
      for (i = 0; i < 5; i++) {
        cc.strokeStyle = i % 2 ? 'rgba(0,0,0,0.4)' : 'rgba(150,225,195,0.08)';
        cc.lineWidth = U.rand(0.5, 1.2);
        cc.beginPath();
        cc.moveTo(-4.0 + i * 0.9, -4.8 + i * 0.7);
        cc.quadraticCurveTo(-1.8 + i * 1.1, -2.0, -0.8 + i * 0.7, 1.8);
        cc.stroke();
      }
    });

    /* the moon on the crown */
    c.strokeStyle = 'rgba(210,242,255,0.32)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-3.8, 2.2);
    c.quadraticCurveTo(-5.4, -0.4, -4.4, -3.4);
    c.quadraticCurveTo(-2.6, -5.8, 0.6, -5.6);
    c.stroke();

    c.restore();
  }

  function paintHunter(c, ph) {
    var a = ph * TAU;
    var sA = Math.sin(a);
    var cA = Math.cos(a);

    var hipY = -25;
    var dip = Math.abs(sA) * 0.9;
    var lean = sA * 0.45;
    var sway = sA * 1.2;
    var chestY = -37 + dip;
    var shY = -40.4 + dip;
    var headY = -46.2 + dip;
    var hem = sA * 2.6;
    var i;

    /* the far arm first: it is behind the body, reaching for the weapon */
    hunterArm(c, -1.2, shY + 1.6, -0.6, -30.4, true);

    /* the coat, hanging behind him and swinging with the stride */
    var coat = function (cc) {
      cc.beginPath();
      cc.moveTo(-2.6, shY + 2);
      cc.quadraticCurveTo(-8.4 + sway, chestY + 6, -10.2 + hem, -7.5);
      cc.lineTo(-7.8 + hem, -4.4);
      cc.lineTo(-6.0 + hem * 0.85, -8.6);
      cc.lineTo(-3.4 + hem * 0.6, -4.0);
      cc.quadraticCurveTo(-0.6, hipY + 2.4, 2.2, hipY + 1.4);
      cc.quadraticCurveTo(5.4, chestY + 5, 4.6, shY + 2);
      cc.closePath();
    };
    clipped(c, coat, function (cc) {
      var j;
      var g = cc.createLinearGradient(-9, shY, 6, -4);
      g.addColorStop(0, HUNT.coatMid);
      g.addColorStop(0.42, HUNT.coat);
      g.addColorStop(1, HUNT.coatDeep);
      cc.fillStyle = g;
      cc.fillRect(-18, shY - 6, 32, 50);

      /* folds travelling down with the swing */
      for (j = 0; j < 9; j++) {
        var fx = -8 + j * 1.8;
        cc.strokeStyle = j % 2 ? 'rgba(0,0,0,0.34)' : 'rgba(150,220,190,0.08)';
        cc.lineWidth = U.rand(0.7, 1.9);
        cc.beginPath();
        cc.moveTo(fx * 0.35 + 1, shY + 1);
        cc.quadraticCurveTo(fx * 0.85 + sway, chestY + 8, fx + hem, -5);
        cc.stroke();
      }
      /* it darkens to the hem, where the night gets in */
      var hg = cc.createLinearGradient(0, -15, 0, -3);
      hg.addColorStop(0, 'rgba(0,0,0,0)');
      hg.addColorStop(1, 'rgba(0,0,0,0.62)');
      cc.fillStyle = hg;
      cc.fillRect(-18, -15, 32, 13);
      weave(cc, -3, chestY + 9, 5, 10, 26, '#ffffff', 0.02, 0.07);
      speckle(cc, 20, -5, chestY + 10, 5, 11, '#000000', 0.05, 0.2, 1.4);
    });

    /* the far leg, behind the near one */
    hunterLeg(c, 0, hipY, a + PI, true);

    /* the body of the coat: shoulders, chest, waist */
    var torso = function (cc) {
      cc.beginPath();
      cc.moveTo(-4.2 + lean * 0.4, hipY + 1.2);
      cc.quadraticCurveTo(-6.2, chestY + 3, -5.4 + lean, shY + 2.2);
      cc.quadraticCurveTo(-4.4, shY - 1.0, -0.8, shY - 1.4);
      cc.quadraticCurveTo(3.4, shY - 1.2, 5.2 + lean, shY + 2.6);
      cc.quadraticCurveTo(6.4, chestY + 7, 5.0 + lean * 0.5, hipY + 0.4);
      cc.quadraticCurveTo(1.2, hipY + 2.8, -4.2 + lean * 0.4, hipY + 1.2);
      cc.closePath();
    };
    clipped(c, torso, function (cc) {
      var j;
      var g = cc.createLinearGradient(-6, shY - 1, 6, hipY + 1);
      g.addColorStop(0, HUNT.coatLit);
      g.addColorStop(0.4, HUNT.coat);
      g.addColorStop(1, HUNT.coatDeep);
      cc.fillStyle = g;
      cc.fillRect(-9, shY - 4, 18, (hipY + 4) - (shY - 4));

      /* the leather vest over the front of it */
      var vg = cc.createLinearGradient(0, chestY - 4, 6, hipY);
      vg.addColorStop(0, HUNT.leatherLit);
      vg.addColorStop(0.45, HUNT.leather);
      vg.addColorStop(1, HUNT.leatherDark);
      cc.fillStyle = vg;
      cc.beginPath();
      cc.moveTo(-1.6, shY + 1.4);
      cc.quadraticCurveTo(4.6, shY + 0.6, 5.6, chestY + 2);
      cc.quadraticCurveTo(6.0, hipY + 5, 4.4, hipY + 0.6);
      cc.quadraticCurveTo(1.0, hipY + 2.6, -1.2, hipY + 1.4);
      cc.closePath();
      cc.fill();

      /* stitching down the vest edge */
      cc.strokeStyle = 'rgba(240,214,170,0.25)';
      cc.lineWidth = 0.5;
      for (j = 0; j < 9; j++) {
        var sy = shY + 2 + j * 1.9;
        cc.beginPath();
        cc.moveTo(-0.6 + j * 0.35, sy);
        cc.lineTo(0.6 + j * 0.35, sy + 0.5);
        cc.stroke();
      }
      weave(cc, 1, chestY + 4, 3.4, 4.4, 22, '#ffffff', 0.02, 0.08);
    });

    /* shells on a strap across the chest */
    c.strokeStyle = '#191009';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(-3.6 + lean, shY + 1.8);
    c.lineTo(4.8, chestY + 5.5);
    c.stroke();
    for (i = 0; i < 5; i++) {
      var t = (i + 0.5) / 5;
      var bx = (-3.6 + lean) + (4.8 - (-3.6 + lean)) * t;
      var by = (shY + 1.8) + ((chestY + 5.5) - (shY + 1.8)) * t;
      c.fillStyle = i % 2 ? '#b8873f' : '#8f6529';
      c.beginPath();
      c.ellipse(bx, by, 0.9, 1.7, -0.5, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,232,180,0.5)';
      c.beginPath();
      c.ellipse(bx - 0.3, by - 0.7, 0.4, 0.6, -0.5, 0, TAU);
      c.fill();
    }

    /* the belt, its buckle, and the pouch on his hip */
    c.fillStyle = '#120c07';
    c.beginPath();
    c.moveTo(-4.6 + lean * 0.4, hipY + 0.4);
    c.quadraticCurveTo(0, hipY + 2.6, 5.2, hipY + 0.2);
    c.lineTo(5.2, hipY + 2.0);
    c.quadraticCurveTo(0, hipY + 4.6, -4.6 + lean * 0.4, hipY + 2.4);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(198,156,94,0.55)';
    c.fillRect(1.6, hipY + 1.0, 1.8, 1.9);
    c.fillStyle = HUNT.leatherDark;
    c.beginPath();
    c.ellipse(-1.4, hipY + 3.6, 2.4, 2.8, 0.1, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(220,180,120,0.22)';
    c.beginPath();
    c.ellipse(-1.6, hipY + 2.6, 1.8, 0.8, 0.1, 0, TAU);
    c.fill();
    /* bone charms hanging from it */
    c.fillStyle = 'rgba(226,216,180,0.8)';
    c.beginPath();
    c.arc(2.6, hipY + 3.4, 0.85, 0, TAU);
    c.arc(3.5, hipY + 4.6, 0.65, 0, TAU);
    c.fill();

    /* the near leg */
    hunterLeg(c, 0, hipY, a, false);

    /* the near arm, closed round the grip */
    hunterArm(c, 1.2, shY + 2.2, 1.4, -30.0, false);

    /* the shoulder cape, which the hood sits into */
    var mantle = function (cc) {
      cc.beginPath();
      cc.moveTo(-5.2 + sway * 0.4, shY + 1.6);
      cc.quadraticCurveTo(-4.2, shY - 2.4, 0.2, shY - 2.6);
      cc.quadraticCurveTo(4.4, shY - 2.2, 5.8 + sway * 0.3, shY + 2.2);
      cc.quadraticCurveTo(2.0, shY + 4.6, -1.6, shY + 4.0);
      cc.quadraticCurveTo(-4.4, shY + 3.4, -5.2 + sway * 0.4, shY + 1.6);
      cc.closePath();
    };
    c.fillStyle = HUNT.coatDark;
    mantle(c);
    c.fill();
    c.strokeStyle = 'rgba(160,235,200,0.22)';
    c.lineWidth = 0.8;
    c.stroke();
    /* the fur trim, kept inside the cape */
    clipped(c, mantle, function (cc) {
      strands(cc, 22, 0.4, shY - 1.8, 0.5, 3.6, '#6f7d68', 0.12, 0.42, 1.4);
    });

    /* the head, with a little weight on the shoulders as he walks */
    hunterHead(c, 0.9 + lean * 0.6, headY, sA * 0.035);

    /* the moon down his back */
    c.strokeStyle = 'rgba(198,236,255,0.3)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-5.6, shY + 1.0);
    c.quadraticCurveTo(-8.6 + sway, chestY + 6, -10.2 + hem, -7.5);
    c.stroke();

    sheen(c, -1.4, shY - 1.6, 4.2, 2.2, 0.1);
  }

  /* ============================================================== builder */

  /* the rig paints in a box whose bottom edge is the ground: the origin sits
     between the feet, just above that edge, and everything rises above it */
  function actorFrame(size, aspect, units, paint, ss) {
    var w = Math.max(6, Math.round(size * aspect));
    var h = Math.max(6, Math.round(size));
    var s = surface(w, h, ss);
    var c = s.c;
    c.translate(w / 2, h - PAD);
    c.scale(size / units, size / units);
    paint(c);
    return { cv: s.cv, w: w, h: h, oy: PAD, ss: s.ss };
  }

  function enemyFrame(type, ph) {
    var d = G.ENEMY_TYPES[type] || G.ENEMY_TYPES.zombie;
    var kind = d.kind;

    if (kind === 'bird') {
      var bcfg = birdPal(d.body, d.dark, d.eye);
      return actorFrame(Math.round(d.r * 2.7 + 5), 1.5, 48, function (c) {
        paintBird(c, bcfg, ph);
      });
    }

    if (kind === 'wolf' || kind === 'boar') {
      var qcfg = quadPal(d.body, d.dark, d.eye);
      qcfg.len = kind === 'boar' ? 1.1 : 1;
      qcfg.wide = d.r > 20 ? 1.24 : 0.96;
      qcfg.tusk = kind === 'boar';
      qcfg.fang = true;
      return actorFrame(Math.round(d.r * 2.6 + 14), 1.72, 48, function (c) {
        paintQuad(c, qcfg, ph);
      });
    }

    var cfg = humPal(d.body, d.dark, d.eye);
    cfg.hunch = kind === 'runner' ? 0.9 : 0.65;
    cfg.headR = d.r * 0.4;
    cfg.arms = kind === 'runner' ? 'swing' : 'reach';
    cfg.boneArm = type === 'zombie';
    cfg.ribs = type === 'zombie';
    cfg.jaw = kind !== 'runner';
    cfg.hair = kind === 'runner';

    if (type === 'shade') {
      return actorFrame(Math.round(d.r * 4.6), 0.76, 48, function (c) {
        paintShade(c, cfg, ph);
      });
    }

    return actorFrame(Math.round(d.r * 4.2), 0.64, 48, function (c) {
      paintHumanoid(c, cfg, ph);
    });
  }

  var BOSS_SIZE = { warden: 172, tuskfather: 152, dunereaper: 180, titan: 204 };
  var BOSS_ASPECT = { warden: 1.05, tuskfather: 1.62, dunereaper: 0.84, titan: 1.02 };

  function bossFrame(key, ph) {
    var d = G.BOSSES[key] || G.BOSSES.warden;
    var size = BOSS_SIZE[key] || 172;
    var aspect = BOSS_ASPECT[key] || 1;
    var cfg = { body: d.body, dark: d.dark, eye: d.eye };

    return actorFrame(size, aspect, 64, function (c) {
      if (key === 'tuskfather') { paintTuskfather(c, cfg, ph); }
      else if (key === 'dunereaper') { paintReaper(c, cfg, ph); }
      else if (key === 'titan') { paintTitan(c, cfg, ph); }
      else { paintWarden(c, cfg, ph); }
    });
  }

  function hunterFrame(ph) {
    /* one painted unit is one world unit, and the sheet is baked at five canvas
       pixels to the unit so the figure stays sharp when the camera stands close.
       The box is a little taller than the figure so the hood is never cut off. */
    return actorFrame(64, 0.6, 64, function (c) {
      paintHunter(c, ph);
    }, 5);
  }

  function build(id, ph) {
    if (id === 'hunter') { return hunterFrame(ph); }
    if (id.indexOf('boss:') === 0) { return bossFrame(id.slice(5), ph); }
    return enemyFrame(id, ph);
  }

  /* ================================================================ sheets */

  var sheets = {};

  /* the finished look: the body sunk deeper into its own shadow, and a cool rim
     cut from the silhouette itself, so every creature reads as an inked shape
     with a lit edge instead of a flat drawing */
  function inkPass(sp, dark, rimAlpha) {
    var W = sp.cv.width;
    var H = sp.cv.height;
    var c = sp.cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);

    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(8,14,18,' + (dark === undefined ? 0.3 : dark) + ')';
    c.fillRect(0, 0, W, H);

    /* the silhouette shifted, minus the silhouette, is the lit edge, and the
       edge is about one painted unit wide whatever the sheet was baked at, so a
       sprite of any resolution gets the same weight of light */
    var edge = Math.max(2, Math.round((W / Math.max(1, sp.w)) * 1.15));
    var rim = document.createElement('canvas');
    rim.width = W;
    rim.height = H;
    var rc = rim.getContext('2d');
    rc.drawImage(sp.sil, -edge, -edge);
    rc.globalCompositeOperation = 'destination-out';
    rc.drawImage(sp.sil, 0, 0);
    rc.globalCompositeOperation = 'source-in';
    rc.fillStyle = '#dff4ff';
    rc.fillRect(0, 0, W, H);

    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = rimAlpha === undefined ? 0.22 : rimAlpha;
    c.drawImage(rim, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  /* the eight frames of one walk cycle, each with its own silhouette so that
     hit flash, chill and burn can still be tinted over the right shape */
  function actor(id) {
    if (sheets[id]) { return sheets[id]; }
    var frames = [];
    for (var i = 0; i < N; i++) {
      var sp = build(id, i / N);
      sp.sil = silhouetteOf(sp.cv);
      /* the hunter is lit harder than the dead: his own painting carries the
         shadow, and the moon only cuts his edge, thinly */
      inkPass(sp, id === 'hunter' ? 0.06 : 0.3, id === 'hunter' ? 0.15 : 0.22);
      frames.push(sp);
    }
    sheets[id] = frames;
    /* if a painted photograph of this creature has been dropped into
       assets/art, it takes over as soon as it has loaded, and the painted
       frames are used until then (or for good, if it never arrives) */
    if (G.sprites) {
      try {
        G.sprites.use(id, frames, function (photo) {
          /* the hunter is graded to read against the green land: his greens go
             cool and a faint light runs along his edge. Each frame is graded once,
             here, and the drawing picks the graded copy up. Nothing else changes. */
          if (id === 'hunter' && G.gradeCool) {
            for (var gi = 0; gi < photo.length; gi++) {
              photo[gi].graded = G.gradeCool(photo[gi]);
            }
          }
          sheets[id] = photo;
        });
      } catch (e) {
        if (window.console && window.console.error) { window.console.error('art', e); }
      }
    }
    return sheets[id];
  }

  G.rig = {
    actor: actor,
    frames: N
  };
})(window.G);
