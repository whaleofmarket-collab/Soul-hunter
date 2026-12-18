/* Soul Harvest — the side-on world.
   Everything is seen from the side: a floor runs across the bottom of the
   screen, the horde walks on it, and behind them the land is built from real
   photographed surfaces, layered by depth: the masses are made of the land's own
   photographed ground, washed toward the haze by distance, and the nearest
   things are the darkest. The sky carries stars and a low moon, the ground shows
   its photographed surface, and a ragged fringe of growth stands in front of the
   fight, closest to the camera. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var U = G.util;
  var TAU = U.TAU;

  /* the shape language of each land, and the ink it is drawn in */
  var LOOKS = {
    woods: {
      kind: 'trunk',
      haze: '#1c5438', far: '#133b27', mid: '#08170f', near: '#020705',
      rim: '#8ef0c0', shapes: 26, star: 0.22
    },
    plains: {
      kind: 'hill',
      haze: '#4d6b28', far: '#3a4f20', mid: '#18230e', near: '#060b03',
      rim: '#d9f27a', shapes: 16, star: 0.3
    },
    desert: {
      kind: 'mesa',
      haze: '#7a5626', far: '#584226', mid: '#2b1e0e', near: '#0d0904',
      rim: '#ffd08a', shapes: 18, star: 0.14
    },
    mountains: {
      kind: 'peak',
      haze: '#3d5c74', far: '#2b4152', mid: '#131c25', near: '#05080c',
      rim: '#c9ecff', shapes: 16, star: 0.42
    }
  };

  function lookOf(level) { return LOOKS[level.id] || LOOKS.woods; }

  function surface(w, h) {
    var cv = document.createElement('canvas');
    cv.width = Math.max(2, Math.round(w));
    cv.height = Math.max(2, Math.round(h));
    var c = cv.getContext('2d');
    c.lineCap = 'round';
    c.lineJoin = 'round';
    return { cv: cv, c: c };
  }

  /* ---------------------------------------------------------------- layers */

  /* one silhouette, drawn in the land's own shape language */
  function shape(c, kind, x, base, w, h, tone) {
    c.fillStyle = tone;
    var i;

    if (kind === 'trunk') {
      /* a narrow trunk with limbs, under a canopy of overlapping masses */
      var tw = Math.max(2.5, w * 0.2);
      c.beginPath();
      c.moveTo(x - tw, base);
      c.quadraticCurveTo(x - tw * 0.7, base - h * 0.55, x - tw * 0.35, base - h * 0.88);
      c.lineTo(x + tw * 0.35, base - h * 0.88);
      c.quadraticCurveTo(x + tw * 0.7, base - h * 0.55, x + tw, base);
      c.closePath();
      c.fill();
      for (i = 0; i < 3; i++) {
        var by = base - h * (0.55 + i * 0.13);
        var dir = i % 2 ? 1 : -1;
        c.strokeStyle = tone;
        c.lineWidth = Math.max(1.6, tw * 0.9 - i * 0.4);
        c.beginPath();
        c.moveTo(x, by);
        c.quadraticCurveTo(x + dir * w * 0.55, by - h * 0.14, x + dir * w * 0.95, by - h * 0.3);
        c.stroke();
      }
      for (i = 0; i < 6; i++) {
        var cx2 = x + U.rand(-w * 0.85, w * 0.85);
        var cy2 = base - h * 0.9 + U.rand(-h * 0.16, h * 0.05);
        var cr = U.rand(w * 0.3, w * 0.62);
        c.beginPath();
        c.ellipse(cx2, cy2, cr, cr * 0.74, U.rand(-0.3, 0.3), 0, TAU);
        c.fill();
      }

    } else if (kind === 'hill') {
      c.beginPath();
      c.moveTo(x - w, base);
      c.quadraticCurveTo(x, base - h, x + w, base);
      c.closePath();
      c.fill();

    } else if (kind === 'mesa') {
      /* a flat-topped rock shelf with a sloping skirt */
      c.beginPath();
      c.moveTo(x - w, base);
      c.lineTo(x - w * 0.72, base - h);
      c.lineTo(x + w * 0.6, base - h * 0.94);
      c.lineTo(x + w, base);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.04)';
      c.beginPath();
      c.moveTo(x - w * 0.72, base - h);
      c.lineTo(x + w * 0.6, base - h * 0.94);
      c.lineTo(x + w * 0.4, base - h * 0.74);
      c.closePath();
      c.fill();

    } else {
      /* a peak, with a little snow on it */
      c.beginPath();
      c.moveTo(x - w, base);
      c.lineTo(x - w * 0.22, base - h);
      c.lineTo(x + w * 0.18, base - h * 0.72);
      c.lineTo(x + w, base);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(230,246,255,0.16)';
      c.beginPath();
      c.moveTo(x - w * 0.22, base - h);
      c.lineTo(x - w * 0.04, base - h * 0.82);
      c.lineTo(x - w * 0.3, base - h * 0.86);
      c.closePath();
      c.fill();
    }
  }

  /* The land's own photographed surface is painted into whatever was just
     drawn, so a mass is made of real rock, leaf litter, sand or scree instead
     of flat colour. Then the haze goes over it: the further the band, the more
     of its detail the air swallows. */
  function dressBand(c, look, photo, W, height, hazeAmount) {
    if (photo) {
      c.globalCompositeOperation = 'source-atop';
      c.globalAlpha = 0.62;
      c.fillStyle = c.createPattern(photo, 'repeat');
      c.fillRect(0, 0, W, height + 40);
      c.globalAlpha = 1;
    }
    c.globalCompositeOperation = 'source-atop';
    var wash = c.createLinearGradient(0, height, 0, 0);
    wash.addColorStop(0, U.rgba(look.haze, Math.min(0.9, hazeAmount + 0.28)));
    wash.addColorStop(0.55, U.rgba(look.haze, hazeAmount * 0.6));
    wash.addColorStop(1, U.rgba(look.haze, hazeAmount * 0.2));
    c.fillStyle = wash;
    c.fillRect(0, 0, W, height + 40);
    c.globalCompositeOperation = 'source-over';
  }

  /* a band of silhouettes at one depth, with the haze gathering behind */
  function layer(level, look, tone, count, height, hazeAmount, photo) {
    var W = Math.round(level.world.w);
    /* painted at half size and drawn back up: these bands are mostly shape, so
       a canvas twice as wide is four times the memory for little more */
    var s = surface(W / 2, (height + 40) / 2);
    var c = s.c;
    c.scale(0.5, 0.5);

    var i;
    for (i = 0; i < count; i++) {
      var x = U.rand(-40, W + 40);
      var w = U.rand(height * 0.1, height * 0.3);
      var h = U.rand(height * 0.42, height * 0.95);
      shape(c, look.kind, x, height + U.rand(-6, 10), w, h, tone);
      /* shapes that run off one edge come back on the other, so the band
         wraps without a seam when it is tiled */
      if (x - w < 0) { shape(c, look.kind, x + W, height, w, h, tone); }
      if (x + w > W) { shape(c, look.kind, x - W, height, w, h, tone); }
    }

    /* the land's own surface inside the shapes, then the air over it */
    dressBand(c, look, photo, W, height, hazeAmount);

    /* the mist sitting in the bottom of the band */
    var mist = c.createLinearGradient(0, height, 0, height * 0.25);
    mist.addColorStop(0, U.rgba(look.haze, hazeAmount));
    mist.addColorStop(0.55, U.rgba(look.haze, hazeAmount * 0.35));
    mist.addColorStop(1, U.rgba(look.haze, 0));
    c.fillStyle = mist;
    c.fillRect(0, 0, W, height + 40);

    /* a soft dark foot where the band meets the floor */
    var foot = c.createLinearGradient(0, height - 30, 0, height + 40);
    foot.addColorStop(0, 'rgba(0,0,0,0)');
    foot.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = foot;
    c.fillRect(0, height - 30, W, 70);

    return { cv: s.cv, h: height + 40, w: W, base: height };
  }

  /* the lip of the ground the fight happens on: the real photographed surface,
     lit at its edge and darkening into depth instead of going flat black */
  function floorStrip(level, look, photo) {
    var W = Math.round(level.world.w);
    var H = 200;
    var s = surface(W / 2, H / 2);
    var c = s.c;
    c.scale(0.5, 0.5);

    if (photo) {
      c.fillStyle = c.createPattern(photo, 'repeat');
      c.fillRect(0, 0, W, H);
    } else {
      c.fillStyle = level.ground;
      c.fillRect(0, 0, W, H);
    }

    /* it still sits under the silhouettes, but the surface stays readable: the
       real ground the fight is happening on */
    c.globalCompositeOperation = 'multiply';
    var dark = c.createLinearGradient(0, 0, 0, H);
    dark.addColorStop(0, U.rgba(look.haze, 0.2));
    dark.addColorStop(0.22, 'rgba(12,20,14,0.5)');
    dark.addColorStop(0.7, 'rgba(6,11,8,0.8)');
    dark.addColorStop(1, 'rgba(3,6,4,0.92)');
    c.fillStyle = dark;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';

    /* the lip itself, where the moon catches the wet ground */
    if (photo) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, 9);
      c.clip();
      c.drawImage(photo, 0, 0, W, H);
      c.restore();
    }
    c.fillStyle = U.rgba(look.rim, 0.22);
    c.fillRect(0, 0, W, 2);
    c.fillStyle = U.rgba(look.rim, 0.08);
    c.fillRect(0, 2, W, 5);

    /* grain so it does not look like a flat band */
    for (var i = 0; i < W * 1.2; i++) {
      c.globalAlpha = U.rand(0.03, 0.12);
      c.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
      c.fillRect(U.rand(W), U.rand(H), U.rand(1, 2.4), U.rand(1, 2.4));
    }
    c.globalAlpha = 1;

    return { cv: s.cv, h: H, w: W };
  }

  /* the nearest thing to the camera: real growth, out of focus and nearly
     black, with the sky showing through the ragged top of it */
  function frontStrip(level, look, photo) {
    var W = Math.round(level.world.w);
    var H = 130;
    var s = surface(W / 2, H / 2);
    var c = s.c;
    c.scale(0.5, 0.5);

    if (photo) {
      c.fillStyle = c.createPattern(photo, 'repeat');
      c.fillRect(0, 0, W, H);
    } else {
      c.fillStyle = look.near;
      c.fillRect(0, 0, W, H);
    }
    /* out of focus and nearly black, because it is at the lens */
    c.fillStyle = 'rgba(2,5,4,0.84)';
    c.fillRect(0, 0, W, H);

    /* a ragged top edge: grass, fern or broken rock, in silhouette */
    c.globalCompositeOperation = 'destination-out';
    var x = 0;
    while (x < W) {
      var bw = U.rand(5, 16);
      var bh = U.rand(6, 44);
      var lean = U.rand(-12, 12);
      c.beginPath();
      c.moveTo(x - bw, 0);
      c.quadraticCurveTo(x + lean, bh * 0.62, x + lean, bh);
      c.lineTo(x + lean + bw * 0.5, bh * 0.5);
      c.lineTo(x + bw, 0);
      c.closePath();
      c.fill();
      x += bw * U.rand(0.5, 1.1);
    }
    c.globalCompositeOperation = 'source-over';

    return { cv: s.cv, h: H, w: W };
  }

  /* ------------------------------------------------------------------ cache */

  var cache = {};
  var photos = {};
  /* the painted scenery of a land, layer by layer: the panorama behind it, the
     trees and objects standing in it, the ground under it, and the growth at
     the very front of it */
  var layers = {};
  var asking = {};

  /* Strip the flat magenta backdrop out of a painted thing and trim it to what
     is left, so a tree, a strip of ground or a clump of ferns stands on its
     own with nothing square about it. */
  function cutOut(img) {
    var cv = document.createElement('canvas');
    cv.width = img.width;
    cv.height = img.height;
    var c = cv.getContext('2d');
    c.drawImage(img, 0, 0);
    var pic;
    try {
      pic = c.getImageData(0, 0, cv.width, cv.height);
    } catch (e) {
      return cv;
    }
    var d = pic.data;
    var x0 = cv.width;
    var y0 = cv.height;
    var x1 = -1;
    var y1 = -1;
    var w = cv.width;
    var h = cv.height;
    var x;
    var y;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        var r = d[i];
        var g = d[i + 1];
        var b = d[i + 2];
        var m = Math.min(r, b) - g;
        if ((m > 80 && r > 110 && b > 110) || (r > 244 && g > 244 && b > 244)) {
          d[i + 3] = 0;
          continue;
        }
        if (m > 28) {
          /* the fringe the magenta leaves behind goes too, or it hangs over the
             surface as a soft purple haze instead of a clean edge */
          d[i + 3] = 0;
          continue;
        }
        if (d[i + 3] > 90) {
          if (x < x0) { x0 = x; }
          if (x > x1) { x1 = x; }
          if (y < y0) { y0 = y; }
          if (y > y1) { y1 = y; }
        }
      }
    }
    if (x1 < 0) { return null; }
    c.putImageData(pic, 0, 0);
    var out = document.createElement('canvas');
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  /* A painted row of things is cut into the things themselves: every band of
     columns with something in it is one object, trimmed to itself, so a stump
     and a pine can stand at their own sizes instead of repeating as one strip. */
  function splitRow(cv) {
    var w = cv.width;
    var h = cv.height;
    var c = cv.getContext('2d');
    var pic;
    try {
      pic = c.getImageData(0, 0, w, h);
    } catch (e) {
      return [{ cv: cv, w: w, h: h }];
    }
    var d = pic.data;
    var cols = new Array(w);
    var x;
    var y;
    for (x = 0; x < w; x++) { cols[x] = 0; }
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 24) { cols[x]++; }
      }
    }
    var minGap = Math.max(3, Math.round(w * 0.015));
    var bands = [];
    var start = -1;
    var gap = 0;
    for (x = 0; x < w; x++) {
      if (cols[x] > 1) {
        if (start < 0) { start = x; }
        gap = 0;
      } else if (start >= 0) {
        gap++;
        if (gap >= minGap) {
          bands.push([start, x - gap]);
          start = -1;
          gap = 0;
        }
      }
    }
    if (start >= 0) { bands.push([start, w - 1]); }

    var out = [];
    for (var i = 0; i < bands.length; i++) {
      var x0 = bands[i][0];
      var x1 = bands[i][1];
      var y0 = h;
      var y1 = -1;
      for (y = 0; y < h; y++) {
        for (x = x0; x <= x1; x++) {
          if (d[(y * w + x) * 4 + 3] > 24) {
            if (y < y0) { y0 = y; }
            y1 = y;
            break;
          }
        }
      }
      if (y1 < 0) { continue; }
      var ow = x1 - x0 + 1;
      var oh = y1 - y0 + 1;
      var one = document.createElement('canvas');
      one.width = ow;
      one.height = oh;
      one.getContext('2d').drawImage(cv, x0, y0, ow, oh, 0, 0, ow, oh);
      out.push({ cv: one, w: ow, h: oh });
    }
    return out.length ? out : [{ cv: cv, w: w, h: h }];
  }

  /* a soft copy of a painted thing, made once, so the row at the lens can be
     out of focus without blurring it again every frame */
  function blurOf(cv) {
    var out = document.createElement('canvas');
    out.width = cv.width;
    out.height = cv.height;
    var c = out.getContext('2d');
    try {
      c.filter = 'blur(' + Math.max(2, Math.round(cv.width / 70)) + 'px)';
    } catch (e) { /* no filter in this engine: it stays sharp */ }
    c.drawImage(cv, 0, 0);
    return out;
  }

  function landArt(id) {
    if (!layers[id]) { layers[id] = {}; }
    return layers[id];
  }

  /* One layer's file, tried as jpg, png and jpeg, asked for once. The panorama
     is a background and stays whole; the rest is cut out of its magenta. */
  function loadLayer(land, kind, cb) {
    var store = landArt(land);
    if (store[kind] !== undefined) {
      if (cb) { cb(store[kind]); }
      return;
    }
    var key = land + ':' + kind;
    if (asking[key]) {
      if (cb) { asking[key].push(cb); }
      return;
    }
    asking[key] = cb ? [cb] : [];

    var prefix = kind === 'sky' ? 'world' : kind;
    var stem = 'assets/art/' + prefix + '_' + land;
    var tries = [stem + '.jpg', stem + '.png', stem + '.jpeg'];
    var at = 0;

    function settle(img) {
      var out = null;
      if (img) {
        try {
          if (kind === 'sky') {
            out = img;
          } else {
            var cut = cutOut(img);
            /* the trees and objects come as a row: they are cut apart so each
               one can stand at its own size and its own distance */
            out = (kind === 'near' && cut) ? splitRow(cut) : cut;
            if (kind === 'near' && out && out.length) {
              for (var q = 0; q < out.length; q++) { out[q].soft = blurOf(out[q].cv); }
            }
          }
        } catch (e) {
          if (window.console) { window.console.error('world art', e); }
        }
      }
      store[kind] = out || null;
      var list = asking[key] || [];
      asking[key] = null;
      for (var i = 0; i < list.length; i++) { list[i](store[kind]); }
    }

    function next() {
      if (at >= tries.length) { settle(null); return; }
      var url = tries[at];
      at++;
      var img = new Image();
      img.onload = function () { settle(img); };
      img.onerror = next;
      img.src = url;
    }
    next();
  }

  /* is this layer of this land painted? */
  function check(id, cb) {
    var at = id.indexOf(':');
    var land = at > 0 ? id.slice(0, at) : id;
    var kind = at > 0 ? id.slice(at + 1) : 'sky';
    loadLayer(land, kind, function (img) { if (cb) { cb(!!img); } });
  }

  function makeStars(look) {
    var out = [];
    var n = Math.round(46 + look.star * 70);
    for (var i = 0; i < n; i++) {
      out.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        r: U.rand(0.5, 1.7),
        a: U.rand(0.14, 0.72) * (0.4 + look.star)
      });
    }
    return out;
  }

  function build(level) {
    if (cache[level.id]) { return cache[level.id]; }
    var look = lookOf(level);
    var photo = photos[level.texture];
    var b = {
      look: look,
      photo: !!photo,
      stars: makeStars(look),
      far: layer(level, look, look.far, look.shapes, 520, 0.5, photo),
      mid: layer(level, look, look.mid, Math.round(look.shapes * 0.7), 360, 0.4, photo),
      near: layer(level, look, look.near, Math.round(look.shapes * 0.5), 190, 0.25, photo),
      floor: floorStrip(level, look, photo),
      front: frontStrip(level, look, photo),
      painted: (layers[level.id] || {}).sky || null,
      nearArt: (layers[level.id] || {}).near || null,
      groundArt: (layers[level.id] || {}).ground || null,
      foreArt: (layers[level.id] || {}).fore || null
    };
    cache[level.id] = b;
    return b;
  }

  /* rebuild once the surface photos land */
  function rebuild(level) {
    delete cache[level.id];
    return build(level);
  }

  /* one land's surface at a time: four big photos decoded at once is more
     memory than a phone wants to give a page */
  function preload(level, done) {
    if (!level) { if (done) { done(); } return; }
    var kinds = level.artLayers || ["sky", "near", "ground", "fore"];
    var left = 1 + kinds.length;
    var finished = false;
    function finish() {
      left--;
      if (finished || left > 0) { return; }
      finished = true;
      if (done) { done(); }
    }

    /* the photographed surface of the ground */
    if (!level.texture || photos[level.texture]) {
      finish();
    } else {
      var src = level.texture;
      var img = new Image();
      img.onload = function () {
        photos[src] = img;
        finish();
      };
      img.onerror = finish;
      img.src = src;
      setTimeout(finish, 8000);
    }

    /* and the land painted behind it, if any of it has been ordered */
    for (var k = 0; k < kinds.length; k++) {
      (function (kind) {
        loadLayer(level.id, kind, function () { finish(); });
      })(kinds[k]);
    }
  }

  /* ------------------------------------------------------------------- draw */

  /* one band of silhouettes, drawn at the camera's scale and wrapped across
     the screen */
  function bandDraw(ctx, band, offset, floorY, z, vw) {
    var W = band.w * z;
    var H = band.h * z;
    var top = floorY - band.base * z;
    var start = -((((offset * z) % W) + W) % W);
    for (var x = start; x < vw; x += W) {
      ctx.drawImage(band.cv, Math.round(x), Math.round(top), Math.ceil(W), Math.ceil(H));
    }
  }

  /* a deterministic hash, so the same place along the land always gets the same
     tree, and the row does not change from one frame to the next */
  function hash(n, salt) {
    var x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* The painted trees and objects, stood along the floor the way a wood stands:
     each place along the land gets its own size, a little jitter in where it
     stands, sometimes a mirror, and some places stay empty. Smaller ones are
     further off and fainter, so depth reads in the row. The bases sit on the
     floor line. */
  function scatter(ctx, items, S, vw, floorY, parallax, sparse) {
    if (!items || !items.length) { return; }
    var z = S.zoom || 1;
    var vh = S.vh;
    var tallest = 1;
    var i;
    for (i = 0; i < items.length; i++) {
      if (items[i].h > tallest) { tallest = items[i].h; }
    }
    var baseH = vh * 0.24;
    var spacing = baseH * 1.5;
    var cam = S.cam.x * z * parallax;
    var shift = ((cam % spacing) + spacing) % spacing;
    var first = Math.floor(cam / spacing);
    for (var k = -2; k <= Math.ceil(vw / spacing) + 2; k++) {
      var kw = k + first;
      if (hash(kw, 1) < sparse) { continue; }
      var pick = items[Math.floor(hash(kw, 5) * items.length) % items.length];
      var s = 0.6 + 0.5 * hash(kw, 2);
      var h = baseH * s * (pick.h / tallest);
      var w = h * (pick.w / pick.h);
      var cx = k * spacing - shift + spacing * 0.5 + (hash(kw, 3) - 0.5) * spacing * 0.35;
      var top = floorY - h + h * 0.03;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.4 * ((s - 0.6) / 0.5);
      ctx.translate(cx, top);
      if (hash(kw, 4) > 0.5) { ctx.scale(-1, 1); }
      ctx.drawImage(pick.cv, -w / 2, 0, w, h);
      ctx.restore();
    }
  }

  /* sky, distance and ground: everything behind the fight */
  function draw(ctx, S) {
    var level = S.level;
    if (!level) { return; }
    var d = build(level);
    var look = d.look;
    var vw = S.vw;
    var vh = S.vh;
    var z = S.zoom || 1;
    var floorY = Math.round(vh * 0.8);

    /* the dark sky the land is seen through, paling into its mist */
    var sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, U.shade(look.haze, -0.9));
    sky.addColorStop(0.55, U.shade(look.haze, -0.55));
    sky.addColorStop(1, U.rgba(look.haze, 0.72));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, floorY);

    var painting = d.painted;
    if (painting) {
      /* The land as it was painted, standing at the floor and reaching up into
         the sky. It is a little wider than the screen and pans with him, so the
         whole land is crossed rather than one picture pinned to the glass. */
      var ratio = painting.width / Math.max(1, painting.height);
      /* cover, not contain: the land reaches the whole height of the sky and is
         never narrower than the screen, so a phone and a wide monitor both fill */
      var fullScene = !!level.artLayers;
      var drawH = fullScene ? vh : floorY * 1.04;
      var drawW = drawH * ratio;
      if (drawW < vw * 1.1) {
        drawW = vw * 1.1;
        drawH = drawW / ratio;
      }
      var paintTop = (fullScene ? vh : floorY) - drawH;
      var span = Math.max(0, drawW - vw);
      var across = 0.5;
      if (level.world.w > S.visW + 1) {
        across = U.clamp(S.cam.x / (level.world.w - S.visW), 0, 1);
      }
      ctx.drawImage(painting, -span * across, paintTop, drawW, drawH);

      /* its top edge is dissolved into the sky rather than cut off square */
      if (paintTop > 2) {
        var edge = ctx.createLinearGradient(0, paintTop - drawH * 0.3, 0, paintTop + drawH * 0.1);
        edge.addColorStop(0, U.rgba(look.haze, 0.95));
        edge.addColorStop(0.7, U.rgba(look.haze, 0.45));
        edge.addColorStop(1, U.rgba(look.haze, 0));
        ctx.fillStyle = edge;
        ctx.fillRect(0, paintTop - drawH * 0.3, vw, drawH * 0.4);
      }

      /* the mist of the land still gathers along its bottom, and stops at the floor
         line so the ground under the fight keeps its own colour */
      var landMist = ctx.createLinearGradient(0, floorY - drawH * 0.3, 0, floorY - 2);
      landMist.addColorStop(0, U.rgba(look.haze, 0));
      landMist.addColorStop(1, U.rgba(look.haze, 0.26));
      ctx.fillStyle = landMist;
      ctx.fillRect(0, floorY - drawH * 0.3, vw, drawH * 0.3 - 2);
    } else {
      /* the stars, thinned by the mist gathering low */
      var i;
      for (i = 0; i < d.stars.length; i++) {
        var st = d.stars[i];
        var fade = 1 - st.y * 0.9;
        ctx.globalAlpha = st.a * fade;
        ctx.fillStyle = '#eaf6ff';
        ctx.beginPath();
        ctx.arc(st.x * vw, st.y * floorY, st.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      /* the moon, low and faint behind the mist */
      var mx = vw * 0.74;
      var my = vh * 0.17;
      var halo = ctx.createRadialGradient(mx, my, 0, mx, my, vh * 0.2);
      halo.addColorStop(0, U.rgba(look.rim, 0.62));
      halo.addColorStop(0.12, U.rgba(look.rim, 0.22));
      halo.addColorStop(1, U.rgba(look.rim, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, vw, floorY);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = U.rgba(look.rim, 0.5);
      ctx.beginPath();
      ctx.arc(mx, my, vh * 0.032, 0, TAU);
      ctx.fill();
      ctx.restore();

      /* the light the moon lets down through the mist */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var shaft = ctx.createLinearGradient(mx, my, mx - vw * 0.1, floorY);
      shaft.addColorStop(0, U.rgba(look.rim, 0.1));
      shaft.addColorStop(1, U.rgba(look.rim, 0));
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(mx - vw * 0.03, my);
      ctx.lineTo(mx + vw * 0.03, my);
      ctx.lineTo(mx + vw * 0.3, floorY);
      ctx.lineTo(mx - vw * 0.16, floorY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      /* the two depths behind the fight */
      bandDraw(ctx, d.far, S.cam.x * 0.22, floorY, z, vw);
      bandDraw(ctx, d.mid, S.cam.x * 0.48, floorY, z, vw);
    }

    /* the ground itself: painted if that land's ground has been, otherwise the
       photographed surface it was built from */
    if (d.groundArt) {
      var ga = d.groundArt;
      /* the painted soil fills everything under the floor line, down to the bottom
         of the screen, and its own mossy edge is the line the feet stand on. It
         starts exactly at the floor line — nothing haze-coloured is laid under it */
      var gtop = floorY;
      var gh = (vh - gtop) + 4;
      var gw = gh * (ga.width / Math.max(1, ga.height));
      var gstart = -((((S.cam.x * z) % gw) + gw) % gw);
      for (var gx2 = gstart; gx2 < vw; gx2 += gw) {
        ctx.drawImage(ga, Math.round(gx2), gtop, Math.ceil(gw), Math.ceil(gh));
      }

      /* the soil is left exactly as painted, all the way down. No dark gradient
         is laid over it: that gradient met the foreground at another line and
         left a gap between the photographed ground and the painted dark one */
    } else {
      ctx.save();
      if (painting && fullScene) { ctx.globalAlpha = 0.22; }
      var fs = d.floor;
      var fw = fs.w * z;
      var fstart = -((((S.cam.x * z) % fw) + fw) % fw);
      for (var x = fstart; x < vw; x += fw) {
        ctx.drawImage(fs.cv, Math.round(x), floorY, Math.ceil(fw), Math.ceil(fs.h * z));
      }
      ctx.restore();
    }

    /* the trees and objects standing in it: painted, or the drawn masses. They
       are faded by their own tone in the drawing, not by a haze wash laid over
       the land afterwards — that wash was the flat green band the feet stood on */
    if (d.nearArt) {
      scatter(ctx, d.nearArt, S, vw, floorY, 0.86, 0.3);
    } else {
      if (painting && fullScene) { return; }
      /* the near mass sits in front of the fighters */
      bandDraw(ctx, d.near, S.cam.x * 0.95, floorY, z, vw);
    }
  }

  /* the dark foreground the camera looks through */
  function drawFront(ctx, S) {
    var level = S.level;
    if (!level) { return; }
    var d = build(level);
    var vw = S.vw;
    var vh = S.vh;
    var z = S.zoom || 1;

    /* growth at the lens: painted if that land's front has been. It is laid in two
       passes at different sizes and offsets, so the same clump never repeats at
       the same height, and it stays low so the fighters are never hidden */
    /* growth at the lens: the painted fringe is no longer laid across the ground.
       It was the band of green the feet stood on: the soil under the fight has to
       stay visible, so the front is left to the blurred trees alone */
    if (d.foreArt && false) {
      var fa = d.foreArt;
      var ph = vh * 0.09;
      var pw = ph * (fa.width / Math.max(1, fa.height));
      var pstart = -((((S.cam.x * z * 1.15) % pw) + pw) % pw);
      for (var px = pstart; px < vw; px += pw) {
        ctx.drawImage(fa, Math.round(px), Math.round(vh - ph), Math.ceil(pw), Math.ceil(ph));
      }
    } else if (false) {
      /* the drawn fringe sits at the very bottom of the frame, so it frames the
         ground rather than covering it */
      var fr = d.front;
      var fh = vh * 0.12;
      var fw = fh * (fr.w / Math.max(1, fr.h));
      var start = -((((S.cam.x * z * 1.12) % fw) + fw) % fw);
      for (var x = start; x < vw; x += fw) {
        ctx.drawImage(fr.cv, Math.round(x), Math.round(vh - fh), Math.ceil(fw), Math.ceil(fh));
      }
    }

    /* trees at the lens: the same painted row, large and out of focus, so the
       fight is watched through the wood rather than in front of a photograph */
    if (!d.foreArt && d.nearArt && d.nearArt.length) {
      var tallest = 1;
      var ti;
      for (ti = 0; ti < d.nearArt.length; ti++) {
        if (d.nearArt[ti].h > tallest) { tallest = d.nearArt[ti].h; }
      }
      var bigH = vh * 0.46;
      var gap2 = bigH * 1.5;
      var cam2 = S.cam.x * z * 1.25;
      var shift2 = ((cam2 % gap2) + gap2) % gap2;
      var first2 = Math.floor(cam2 / gap2);
      ctx.save();
      ctx.globalAlpha = 0.7;
      for (var k2 = -1; k2 <= Math.ceil(vw / gap2) + 1; k2++) {
        var kw2 = k2 + first2;
        var pick2 = d.nearArt[Math.floor(hash(kw2, 7) * d.nearArt.length) % d.nearArt.length];
        var hh2 = bigH * (pick2.h / tallest) * (0.85 + 0.3 * hash(kw2, 8));
        var ww2 = hh2 * (pick2.w / pick2.h);
        var cx2 = k2 * gap2 - shift2 + gap2 * 0.5;
        ctx.drawImage(pick2.soft || pick2.cv,
          Math.round(cx2 - ww2 / 2), Math.round(vh - hh2), Math.ceil(ww2), Math.ceil(hh2));
      }
      ctx.restore();
    }

    /* no band of shadow is laid over the bottom of the frame: it darkened the
       painted ground the feet stand on, and the ground the fight happens on is
       meant to read all the way down */

    /* the mist drifts above the ground line and never over the ground itself:
       laid across the floor it turned the painted soil into a flat green band */
    var floorY = Math.round(vh * 0.8);
    var mistTop = floorY - vh * 0.22;
    var mist = ctx.createLinearGradient(0, mistTop, 0, floorY - 2);
    mist.addColorStop(0, U.rgba(d.look.haze, 0));
    mist.addColorStop(0.55, U.rgba(d.look.haze, 0.14));
    mist.addColorStop(1, U.rgba(d.look.haze, 0));
    ctx.fillStyle = mist;
    ctx.fillRect(0, mistTop, vw, floorY - 2 - mistTop);
  }

  G.backdrop = {
    build: build,
    rebuild: rebuild,
    preload: preload,
    check: check,
    draw: draw,
    drawFront: drawFront
  };
})(window.G);
