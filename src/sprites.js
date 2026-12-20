/* Soul Harvest — painted character art.
   The figures in assets/art are painted by an image model on a flat magenta
   backdrop: one image holds a grid of poses. This file loads a sheet, cuts the
   backdrop out, trims each pose, scales them all to the same size, centres each
   on its own feet and reads where the barrel points, then hands the result to
   the rig as a walk cycle. A single-pose file works too. If nothing has been
   painted for a creature, the painted rig keeps it and nothing changes. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var DIR = 'assets/art/';
  /* canvas pixels baked per world unit, close to what the rig uses for the
     hunter, so a photograph is as sharp as the painting it replaces */
  var SCALE = 5.7;
  var ALPHA = 24;

  /* What can exist, per creature:
       sheet       the file in assets/art, holding every pose in a grid
       grid        how many poses across and down the sheet
       cells       which cells make the walk cycle, in order, as [column, row]
       name        a file per pose, instead of a sheet ('{n}' is 1, 2, ...)
       frames      how many of those numbered files there are
       height      the world height of the figure; by default the painted one
       muzzle      'auto' takes the furthest point to the right as the barrel,
                   or { x:, y: } in world units from the feet, or null
       muzzleFrom  which pose the barrel is read from
     A file that is not there is simply skipped: the drawing stays. */
  var FILES = {
    hunter: {
      sheet: 'hunter_sheet.jpg',
      order: 'poses',
      /* the painted hunter stands 52 units tall inside its 64-unit box */
      height: 52,
      muzzleFrom: 0,
      muzzle: 'auto'
    },
    zombie: { sheet: 'zombie_sheet.jpg', order: 'poses', muzzleFrom: 1, muzzle: 'auto' },
    runner: {
      sheet: 'runner_sheet.jpg',
      order: 'poses',
      /* every pose on this sheet is already running: there is no standing one
         to leave out of the cycle */
      standFirst: false,
      muzzleFrom: 1,
      muzzle: 'auto'
    },
    crow: {
      sheet: 'crow_sheet.jpg',
      order: 'poses',
      /* a flap is hung on the head, and only the first six poses are the loop:
         the folded glide, the dive and the pull-up are left for later */
      hang: 'head',
      keep: 6,
      standFirst: false,
      muzzle: null
    },
    // The paws touch adjacent poses. Color gutters can merge an entire row.
    wolf: { sheet: 'wolf_sheet.jpg', layout: 'grid', grid: { cols: 3, rows: 4 },
      cells: [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[0,3],[1,3],[2,3]], muzzleFrom: 1, muzzle: 'auto' },
    boar: { sheet: 'boar_sheet.jpg', order: 'poses', muzzleFrom: 1, muzzle: 'auto' },
    hyena: { sheet: 'hyena_sheet.jpg', layout: 'grid', grid: { cols: 3, rows: 4 },
      cells: [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[0,3],[1,3],[2,3]], muzzleFrom: 1, muzzle: 'auto' },
    vulture: { sheet: 'vulture_sheet.jpg', order: 'poses', hang: 'head', keep: 6, standFirst: false, muzzle: null },
    scarab: { sheet: 'scarab_sheet.jpg', order: 'poses', hang: 'head', keep: 6, standFirst: false, muzzle: null },
    shade: { sheet: 'shade_sheet.jpg', order: 'poses', muzzleFrom: 1, muzzle: 'auto' },
    yeti: { sheet: 'yeti_sheet.jpg', order: 'poses', muzzleFrom: 1, muzzle: 'auto' },
    /* A boss sheet is painted as nine equal cells in three rows, and its figures
       are so big that the rows nearly touch: the cells are given here rather than
       read from the gutters, so a leg reaching down can never hold two figures in
       one pose. The order is reading order, standing pose first. */
    'boss:warden': {
      sheet: 'boss_warden_sheet.jpg',
      layout: 'grid',
      grid: { cols: 3, rows: 3 },
      cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
      height: 185,
      muzzle: null
    },
    'boss:tuskfather': {
      sheet: 'boss_tuskfather_sheet.jpg',
      layout: 'grid',
      grid: { cols: 3, rows: 3 },
      cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
      height: 165,
      muzzle: null
    },
    'boss:dunereaper': {
      sheet: 'boss_dunereaper_sheet.jpg',
      layout: 'grid',
      grid: { cols: 3, rows: 3 },
      cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
      height: 200,
      muzzle: null
    },
    'boss:titan': {
      sheet: 'boss_titan_sheet.jpg',
      layout: 'grid',
      grid: { cols: 3, rows: 3 },
      cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
      height: 215,
      muzzle: null
    }
  };

  var asked = {};

  function load(url, cb) {
    var img = new Image();
    img.onload = function () { cb(img); };
    img.onerror = function () { cb(null); };
    img.src = url;
  }

  /* A sheet may have been saved as PNG, JPG or JPEG — an image model hands back
     whichever it likes — so a name given as .png is tried in every form before
     it is given up on. */
  function loadArt(name, cb) {
    var stem = name.replace(/\.(png|jpe?g)$/i, '');
    var tries = [name];
    if (/\.png$/i.test(name)) {
      tries.push(stem + '.jpg', stem + '.jpeg');
    } else if (/\.jpe?g$/i.test(name)) {
      tries.push(stem + '.png');
    } else {
      tries.push(name + '.png', name + '.jpg');
    }
    var at = 0;
    var next = function () {
      if (at >= tries.length) { cb(null); return; }
      var url = DIR + tries[at];
      at++;
      load(url, function (img) {
        if (img) { cb(img); } else { next(); }
      });
    };
    next();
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

  /* one cell of a sheet, as a canvas of its own */
  function cellOf(img, col, row, cols, rows) {
    var cw = Math.floor(img.width / cols);
    var ch = Math.floor(img.height / rows);
    if (cw < 8 || ch < 8) { return null; }
    return rectOf(img, { x: col * cw, y: row * ch, w: cw, h: ch });
  }

  function rectOf(img, r) {
    if (r.w < 8 || r.h < 8) { return null; }
    var cv = document.createElement('canvas');
    cv.width = r.w;
    cv.height = r.h;
    cv.getContext('2d').drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    return cv;
  }

  /* runs of "on" bands, with any gap smaller than minGap closed up, so a figure
     is never split in two by a sliver of background */
  function bands(counts, minGap, minCount) {
    var out = [];
    var start = -1;
    var gap = 0;
    for (var i = 0; i < counts.length; i++) {
      if (counts[i] > minCount) {
        if (start < 0) { start = i; }
        gap = 0;
      } else if (start >= 0) {
        gap++;
        if (gap >= minGap) {
          out.push([start, i - gap]);
          start = -1;
          gap = 0;
        }
      }
    }
    if (start >= 0) { out.push([start, counts.length - 1]); }
    return out;
  }

  /* Find the poses in a sheet from the empty magenta between them, so a strip of
     four, a grid of nine or a single still all work without being told which it
     is. Flow does not promise a layout, so the layout is read, not assumed. */
  function detectRects(img) {
    var full = { x: 0, y: 0, w: img.width, h: img.height };
    var cv = rectOf(img, full);
    if (!cv) { return [full]; }
    var c = cv.getContext('2d');
    var w = cv.width;
    var h = cv.height;
    var pic = c.getImageData(0, 0, w, h);
    var d = pic.data;
    var i, x, y, r, g, b, m, k, lift;

    for (i = 0; i < d.length; i += 4) {
      r = d[i];
      g = d[i + 1];
      b = d[i + 2];
      m = Math.min(r, b) - g;
      if (r > 244 && g > 244 && b > 244) {
        /* a sheet that was ruled off in white: the rule is not part of a pose */
        d[i + 3] = 0;
      } else if (m > 80 && r > 110 && b > 110) {
        d[i + 3] = 0;
      } else if (m > 28) {
        k = (m - 28) / 52;
        if (k > 1) { k = 1; }
        d[i + 3] = Math.round(d[i + 3] * (1 - k * 0.9));
      }
    }

    var colCount = new Array(w);
    var rowCount = new Array(h);
    for (x = 0; x < w; x++) { colCount[x] = 0; }
    for (y = 0; y < h; y++) { rowCount[y] = 0; }
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > ALPHA) {
          colCount[x]++;
          rowCount[y]++;
        }
      }
    }

    var rowBands = bands(rowCount, Math.max(3, Math.round(h * 0.012)),
      Math.max(2, Math.round(w * 0.004)));

    /* a rule or a stray hair makes a band of its own; a pose is never that thin */
    var minRowH = Math.max(4, Math.round(h * 0.03));
    var rows = [];
    for (r = 0; r < rowBands.length; r++) {
      if (rowBands[r][1] - rowBands[r][0] + 1 >= minRowH) { rows.push(rowBands[r]); }
    }
    if (!rows.length) { return [full]; }
    rowBands = rows;

    /* The columns are found inside each row on its own. Projecting every row
       onto one set of columns would merge two neighbours whenever a stretched
       arm in one row reaches the figure in the next column of another. */
    var minGapX = Math.max(3, Math.round(w * 0.012));
    var minColCount = Math.max(2, Math.round(h * 0.004));
    var rects = [];
    for (var row = 0; row < rowBands.length; row++) {
      var y0 = rowBands[row][0];
      var y1 = rowBands[row][1];
      var inRow = new Array(w);
      for (x = 0; x < w; x++) { inRow[x] = 0; }
      for (y = y0; y <= y1; y++) {
        for (x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > ALPHA) { inRow[x]++; }
        }
      }
      var cols = bands(inRow, minGapX, minColCount);
      /* and the same for what is too narrow to be a figure */
      var minColW = Math.max(4, Math.round(w * 0.03));
      var keep = [];
      for (var cc = 0; cc < cols.length; cc++) {
        if (cols[cc][1] - cols[cc][0] + 1 >= minColW) { keep.push(cols[cc]); }
      }
      cols = keep;
      for (var col = 0; col < cols.length; col++) {
        rects.push({
          x: cols[col][0],
          y: y0,
          w: cols[col][1] - cols[col][0] + 1,
          h: y1 - y0 + 1
        });
      }
    }
    /* one blob on the sheet is one pose, not a grid */
    return rects.length ? rects : [full];
  }

  /* cut the magenta out and find the figure inside the cell */
  function measure(cv) {
    var c = cv.getContext('2d');
    var w = cv.width;
    var h = cv.height;
    var pic = c.getImageData(0, 0, w, h);
    var d = pic.data;
    var i, x, y, r, g, b, m, k, lift;

    /* the flat magenta backdrop, and the fringe it leaves on the figure's edge */
    for (i = 0; i < d.length; i += 4) {
      r = d[i];
      g = d[i + 1];
      b = d[i + 2];
      m = Math.min(r, b) - g;
      if (m > 80 && r > 110 && b > 110) {
        d[i + 3] = 0;
      } else if (m > 28) {
        k = (m - 28) / 52;
        if (k > 1) { k = 1; }
        d[i + 3] = Math.round(d[i + 3] * (1 - k * 0.9));
        lift = Math.round(m * 0.5);
        d[i + 1] = g + lift > 255 ? 255 : g + lift;
      }
    }

    var x0 = w;
    var y0 = h;
    var x1 = -1;
    var y1 = -1;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > ALPHA) {
          if (x < x0) { x0 = x; }
          if (x > x1) { x1 = x; }
          if (y < y0) { y0 = y; }
          if (y > y1) { y1 = y; }
        }
      }
    }
    if (x1 < 0 || y1 < 0) { return null; }

    var bw = x1 - x0 + 1;
    var bh = y1 - y0 + 1;

    /* where it stands: the middle of the boots, in the last few rows */
    var footFrom = y1 - Math.max(2, Math.round(bh * 0.06));
    var sum = 0;
    var n = 0;
    for (y = footFrom; y <= y1; y++) {
      for (x = x0; x <= x1; x++) {
        if (d[(y * w + x) * 4 + 3] > ALPHA) { sum += x; n++; }
      }
    }

    /* the furthest point to the right: the barrel of a figure facing right */
    var bestX = -1;
    var bestY = 0;
    for (y = y0; y <= y1; y++) {
      for (x = x1; x >= x0; x--) {
        if (d[(y * w + x) * 4 + 3] > ALPHA) {
          if (x > bestX) { bestX = x; bestY = y; }
          break;
        }
      }
    }

    /* Where to hang the pose. Not the boots — a stride throws them forward and
       back, so aligning on them makes the whole figure wobble — and not the
       bounding box, which the rifle lengthens and shortens. The head and
       shoulders stay put in every pose, so their centre is the anchor. */
    var topTo = y0 + Math.max(1, bh * 0.32);
    var ax = 0;
    var aw = 0;
    var row;
    for (y = y0; y <= topTo; y++) {
      row = y * w;
      for (x = x0; x <= x1; x++) {
        if (d[(row + x) * 4 + 3] > ALPHA) { ax += x; aw++; }
      }
    }
    var anchor = aw ? ax / aw : (n ? sum / n : (x0 + x1) / 2);

    /* the head of a figure facing right: the front fifth of it. A bird's body
       swings up and down against its wings, but its head hardly moves, so a
       flap cycle is hung on this rather than on the boots or the box */
    var hx = 0;
    var hy = 0;
    var hn = 0;
    var headFrom = x1 - Math.max(2, bw * 0.2);
    for (y = y0; y <= y1; y++) {
      row = y * w;
      for (x = Math.floor(headFrom); x <= x1; x++) {
        if (d[(row + x) * 4 + 3] > ALPHA) { hx += x; hy += y; hn++; }
      }
    }

    return {
      cv: cv,
      pic: pic,
      x0: x0, y0: y0, x1: x1, y1: y1,
      bw: bw, bh: bh,
      feet: n ? sum / n : (x0 + x1) / 2,
      anchor: anchor,
      headX: hn ? hx / hn : x1,
      headY: hn ? hy / hn : y0 + bh * 0.4,
      rightX: bestX, rightY: bestY
    };
  }

  /* a measured figure, scaled to the world and hung on its anchor, so it stands
     exactly where the painted one stood. With a vertical frame the figure is
     hung on its head instead of its base, and every pose shares one height. */
  function build(part, scale, vf) {
    part.cv.getContext('2d').putImageData(part.pic, 0, 0);

    var anchor = (part.anchor === undefined) ? part.feet : part.anchor;
    var half = Math.max(anchor - part.x0, part.x1 - anchor, 1);
    var span = vf ? (vf.above + vf.below) : part.bh;
    var unitsH = span * scale;
    var unitsW = half * 2 * scale;
    var out = document.createElement('canvas');
    out.width = Math.max(4, Math.round(unitsW * SCALE));
    out.height = Math.max(4, Math.round(unitsH * SCALE));
    var c = out.getContext('2d');
    if (c.imageSmoothingQuality) { c.imageSmoothingQuality = 'high'; }
    var pr = out.height / span;
    var dy = vf ? (part.y0 - (part.headY - vf.above)) * pr : 0;
    c.drawImage(part.cv, part.x0, part.y0, part.bw, part.bh,
      out.width / 2 - (anchor - part.x0) * pr, dy, part.bw * pr, part.bh * pr);

    return {
      cv: out,
      w: unitsW,
      h: unitsH,
      oy: 0,
      photo: true,
      anchorX: (anchor - part.x0) * scale,
      sil: silhouetteOf(out)
    };
  }

  /* the poses of one load, scaled against each other so the figure is the same
     size in every frame, each standing on its own feet */
  function assemble(parts, targetH, spec) {
    var i;
    var j;
    var maxBh = 0;

    /* a sheet can carry poses that are not part of the loop — a dive, a landing
       — and they are left off the end */
    if (spec.keep && parts.length > spec.keep) { parts = parts.slice(0, spec.keep); }

    for (i = 0; i < parts.length; i++) {
      if (!parts[i]) { continue; }
      if (parts[i].bh > maxBh) { maxBh = parts[i].bh; }
    }
    if (!maxBh) { return null; }

    var vf = null;
    var scale = targetH / maxBh;
    if (spec.hang === 'head') {
      var above = 0;
      var below = 0;
      var widths = [];
      for (i = 0; i < parts.length; i++) {
        if (!parts[i]) { continue; }
        above = Math.max(above, parts[i].headY - parts[i].y0);
        below = Math.max(below, parts[i].y1 - parts[i].headY);
        widths.push(parts[i].bw);
      }
      widths.sort(function (a, b) { return a - b; });
      var refW = widths[Math.floor(widths.length / 2)] || 1;
      /* the head sits in front of the body: put the body, not the beak, over
         the creature's position */
      for (i = 0; i < parts.length; i++) {
        if (parts[i]) { parts[i].anchor = parts[i].headX - 0.3 * refW; }
      }
      vf = { above: above, below: below };
      scale = targetH / (above + below);
    }

    var frames = [];
    for (i = 0; i < parts.length; i++) {
      if (parts[i]) { frames.push(build(parts[i], scale, vf)); }
    }
    if (!frames.length) { return null; }

    /* the barrel, read from one pose and set on them all, so the muzzle never
       jumps around as he walks */
    var from = parts[spec.muzzleFrom || 0] || parts[0];
    var mz = null;
    if (spec.muzzle === 'auto' && from && from.rightX >= 0) {
      var fx = (from.anchor === undefined) ? from.feet : from.anchor;
      mz = { x: (from.rightX - fx) * scale, y: (from.y1 - from.rightY) * scale };
    } else if (spec.muzzle && spec.muzzle.x !== undefined) {
      mz = { x: spec.muzzle.x, y: spec.muzzle.y };
    }
    for (j = 0; j < frames.length; j++) { frames[j].muzzle = mz; }

    /* whether the first pose is a standing one, left out of the walk */
    frames.standFirst = spec.standFirst !== false;

    return frames;
  }

  /* ask for one creature's art; when it has arrived the frames are handed back
     and the rig swaps them in. Nothing is asked for twice. */
  function use(id, painted, done) {
    var spec = FILES[id];
    if (!spec || asked[id] || !painted || !painted.length) { return false; }
    asked[id] = true;

    /* the painted figure's own height by default, so hit boxes never move when
       the photograph takes over */
    var targetH = spec.height || Math.max(8, painted[0].h - (painted[0].oy || 0));

    function finish(parts) {
      var frames = null;
      try {
        frames = assemble(parts, targetH, spec);
      } catch (e) {
        if (window.console && window.console.error) { window.console.error('art', e); }
      }
      if (frames && frames.length && done) { done(frames); }
    }

    if (spec.name) {
      var count = spec.frames || 1;
      var list = [];
      var k = 0;
      var nextFile = function () {
        if (k >= count) { finish(list); return; }
        var at = k;
        var name = count > 1 ? spec.name.replace('{n}', String(at + 1)) : spec.name;
        k++;
        loadArt(name, function (img) {
          if (img) {
            try {
              var m = measure(cellOf(img, 0, 0, 1, 1));
              if (m) { list[at] = m; }
            } catch (e) {
              if (window.console && window.console.error) { window.console.error('art', e); }
            }
          }
          nextFile();
        });
      };
      nextFile();
      return true;
    }

    loadArt(spec.sheet, function (img) {
      if (!img) { return finish([]); }
      var cols = (spec.grid && spec.grid.cols) || 1;
      var rows = (spec.grid && spec.grid.rows) || 1;
      var cells = spec.cells || [[0, 0]];
      var parts = [];
      try {
        /* where the sheet came from tells how to cut it up: an explicit grid is
           trusted, anything else is found from the gaps in the sheet itself */
        if (spec.layout === 'grid') {
          for (var i = 0; i < cells.length; i++) {
            var m = measure(cellOf(img, cells[i][0], cells[i][1], cols, rows));
            if (m) { parts[i] = m; }
          }
        } else {
          var rects = detectRects(img);
          if (spec.order === 'single') {
            var singleCv = rectOf(img, rects.length === 1 ? rects[0] : {
              x: 0, y: 0, w: img.width, h: img.height
            });
            var single = singleCv ? measure(singleCv) : null;
            if (single) { parts[0] = single; }
          } else {
            /* Read them the way they were drawn: gather the poses into rows,
               then take each row left to right. Sorting on a tolerance alone is
               not a stable order once there are nine of them. */
            rects.sort(function (a, b) { return a.y - b.y; });
            var rowTol = Math.max(8, img.height * 0.06);
            var lines = [];
            var line = null;
            var q;
            for (q = 0; q < rects.length; q++) {
              var rr = rects[q];
              if (!line || Math.abs(rr.y - line.y) > rowTol) {
                line = { y: rr.y, items: [] };
                lines.push(line);
              }
              line.items.push(rr);
            }
            var ordered = [];
            var li;
            var lj;
            for (li = 0; li < lines.length; li++) {
              lines[li].items.sort(function (a, b) { return a.x - b.x; });
              for (lj = 0; lj < lines[li].items.length; lj++) {
                ordered.push(lines[li].items[lj]);
              }
            }
            for (q = 0; q < ordered.length; q++) {
              var pm = measure(rectOf(img, ordered[q]));
              if (pm) { parts.push(pm); }
            }
          }
        }
      } catch (e) {
        if (window.console && window.console.error) { window.console.error('art', e); }
      }
      finish(parts);
    });
    return true;
  }

  /* Does the artwork for this creature exist, and how many poses did it really
     give? Asked once, then answered from the browser's own cache — the sheet it
     finds is the one the rig will use, cut the same way. -1 means no artwork. */
  var checked = {};

  function check(id, cb) {
    var spec = FILES[id];
    if (!spec) { cb(-1); return; }
    if (checked[id] !== undefined) { cb(checked[id]); return; }
    var file = spec.sheet ||
      (spec.frames > 1 ? spec.name.replace('{n}', '1') : spec.name);
    loadArt(file, function (img) {
      if (!img) { checked[id] = -1; cb(-1); return; }
      var n = 1;
      try {
        if (spec.layout === 'grid') {
          n = (spec.cells && spec.cells.length) || 1;
        } else {
          var rects = detectRects(img);
          if (spec.keep && rects.length > spec.keep) { rects = rects.slice(0, spec.keep); }
          n = Math.max(1, rects.length);
        }
      } catch (e) {
        if (window.console && window.console.error) { window.console.error('art', e); }
      }
      checked[id] = n;
      cb(n);
    });
  }

  /* A cool grade for a figure that has to read against a green land: the greens
     are pulled toward blue-grey so the silhouette separates from the grass
     around it, and a faint light is laid along its edge. It is made once per
     frame, and only the hunter is graded, so no creature is changed. */
  function gradeCool(sp) {
    var W = sp.cv.width;
    var H = sp.cv.height;
    var out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    var c = out.getContext('2d');
    c.drawImage(sp.cv, 0, 0);
    var pic = c.getImageData(0, 0, W, H);
    var d = pic.data;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) { continue; }
      var r = d[i];
      var g = d[i + 1];
      var b = d[i + 2];
      /* only the greener excess over red and blue is moved: it is pulled out of
         the green and into blue-grey, so the greens of his coat go cool */
      var excess = Math.max(0, g - (r + b) * 0.5);
      g = g - excess * 0.55;
      b = b + excess * 0.35;
      d[i] = Math.min(255, r * 1.04 + 4);
      d[i + 1] = Math.min(255, g * 1.02 + 3);
      d[i + 2] = Math.min(255, b * 1.08 + 6);
    }
    c.putImageData(pic, 0, 0);
    /* a faint cool light laid over the figure only, not the transparent around it */
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.16;
    c.fillStyle = '#cfe9ff';
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    return out;
  }

  G.gradeCool = gradeCool;
  G.sprites = { use: use, check: check, files: FILES };
})(window.G);
