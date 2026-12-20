/* Soul Harvest — run state, spawning, combat, bosses, camera, rendering */
(function (G) {
  'use strict';

  var U = G.util;
  var TAU = U.TAU;
  var STEP = 1 / 60;
  /* how long a pivot from one side to the other takes to play out */
  var TURN_TIME = 0.16;
  /* a shot through the head does far more than a shot through the body */
  var HEADSHOT_MULT = 2.2;
  /* every fifth creature is aimed at the head; the rest are aimed at the body */
  var HEAD_AIM_EVERY = 5;

  /* the projection lives with the utilities; if an older copy of them is what
     loaded, it is made here, zoom and all, so the game still stands up */
  if (!G.view) {
    G.view = {
      x: 0,
      y: 0,
      zoom: 1,
      ys: 1,
      refY: 0,
      sx: function (x) { return (x - G.view.x) * G.view.zoom; },
      sy: function (y) { return (y - G.view.y) * G.view.zoom; },
      ds: function () { return 1; }
    };
  }

  /* the side-on projection: one world unit is one pixel in both directions,
     and the floor the fight happens on sits this far down the screen */
  var YS = G.view.ys;
  var FLOOR_SCREEN = 0.8;

  var S = {
    canvas: null,
    ctx: null,
    dpr: 1,
    vw: 360,
    vh: 640,
    bg: null,
    overlay: null,
    decals: [],
    stains: [],
    light: null,
    lctx: null,
    lightScale: 0.5,
    state: 'title',
    loop: 0,
    depth: 0,
    level: null,
    world: { w: 1600, h: 1600 },
    floorY: 720,
    cam: { x: 0, y: 0 },
    shake: 0,
    /* the weight of a blow: the world holds its breath for a moment, the camera
       is thrown, and time itself slows if something big dies */
    hitStop: 0,
    slow: 1,
    slowT: 0,
    kick: 0,
    kickA: 0,
    t: 0,
    player: null,
    stats: null,
    owned: {},
    souls: 0,
    killsLevel: 0,
    killsRun: 0,
    soulsCollected: 0,
    enemies: [],
    bullets: [],
    ebullets: [],
    orbs: [],
    parts: [],
    texts: [],
    fams: [],
    boss: null,
    bossPending: false,
    bossTimer: 0,
    spawnTimer: 0,
    introT: 0,
    clearTimer: 0,
    deathTimer: 0,
    nextId: 1,
    motes: [],
    best: U.store.get('best', 0),
    shopReturn: 'pause'
  };

  /* ------------------------------------------------------------------ geometry */

  function segDist2(px, py, ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    var l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    var qx = ax + dx * t - px;
    var qy = ay + dy * t - py;
    return qx * qx + qy * qy;
  }

  function ui() { return G.ui; }

  /* ------------------------------------------------------------------ setup */

  function init(canvas) {
    S.canvas = canvas;
    S.ctx = canvas.getContext('2d', { alpha: false });
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () {
      setTimeout(resize, 200);
    });

    /* a backdrop for the title screen */
    S.level = G.LEVELS[0];
    S.world = { w: S.level.world.w, h: S.level.world.h };
    S.floorY = S.level.floor || 720;
    S.backdrop = G.backdrop.build(S.level);
    initMotes();
    S.stats = G.buildStats(S.owned);
    S.cam.x = Math.max(0, S.world.w / 2 - S.visW / 2);
    S.cam.y = S.floorY - (S.vh * FLOOR_SCREEN) / S.zoom;
  }

  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth;
    var h = window.innerHeight;
    S.dpr = dpr;
    S.vw = w;
    S.vh = h;
    /* the camera stands close: the hunter is about a ninth of the screen tall */
    var zoom = U.clamp(h / 620, 1.4, 3.4);
    S.zoom = zoom;
    G.view.zoom = zoom;
    S.visW = w / zoom;
    S.visH = h / zoom;
    S.canvas.width = Math.round(w * dpr);
    S.canvas.height = Math.round(h * dpr);
    S.canvas.style.width = w + 'px';
    S.canvas.style.height = h + 'px';
    if (S.level && S.state === 'title') {
      S.cam.x = Math.max(0, S.world.w / 2 - S.visW / 2);
      S.cam.y = S.floorY - (S.vh * FLOOR_SCREEN) / S.zoom;
    }
  }

  function rebuildGround() {
    if (!S.level) { return; }
    S.backdrop = G.backdrop.rebuild(S.level);
  }

  function initMotes() {
    var kind = S.level ? S.level.moteKind : 'firefly';
    var n = kind === 'snow' ? 90 : (kind === 'dust' ? 72 : 48);
    S.motes = [];
    for (var i = 0; i < n; i++) {
      S.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: U.rand(-0.012, 0.012),
        vy: U.rand(-0.01, 0.01),
        r: U.rand(1.1, 3.2),
        ph: U.rand(TAU),
        sp: U.rand(0.5, 1.8)
      });
    }
  }

  /* ------------------------------------------------------------------ run flow */

  function startRun() {
    G.input.reset();
    S.owned = {};
    S.souls = 0;
    S.hitStop = 0;
    S.slow = 1;
    S.slowT = 0;
    S.kick = 0;
    S.killsRun = 0;
    S.soulsCollected = 0;
    S.loop = 0;
    S.stats = G.buildStats(S.owned);
    S.player = G.mkPlayer(0, 0);
    S.player.hp = S.stats.maxHp;
    S.player.maxShield = S.stats.shieldMax;
    loadLevel(0, true);
    S.state = 'playing';
    G.audio.play('level');
    if (ui()) { ui().hideAll(); ui().showHud(true); }
  }

  function loadLevel(index, isNewRun) {
    S.depth = index;
    S.level = G.LEVELS[index];
    S.world = { w: S.level.world.w, h: S.level.world.h };
    S.floorY = S.level.floor || 720;
    /* the director sets this land's challenges and rolls its modifier */
    if (G.meta) {
      if (isNewRun) { G.meta.startRun(); }
      G.meta.startLand(index, S.loop);
    }
    S.backdrop = G.backdrop.build(S.level);
    /* the land's own surface is read while the first wave arrives */
    G.backdrop.preload(S.level, function () {
      if (S.level && S.backdrop && !S.backdrop.photo) {
        S.backdrop = G.backdrop.rebuild(S.level);
      }
    });
    /* if a creature cannot be painted up front the run still starts */
    try { G.art.prewarm(S.level); } catch (err) {
      if (window.console) { window.console.error(err); }
    }
    S.decals = [];
    S.stains = [];
    S.enemies = [];
    S.bullets = [];
    S.echo = null;
    S.ebullets = [];
    S.orbs = [];
    S.parts = [];
    S.texts = [];
    S.fams = [];
    S.boss = null;
    S.bossPending = false;
    S.bossTimer = 0;
    S.clearTimer = 0;
    S.killsLevel = 0;
    S.spawnTimer = 1.4;
    S.introT = 3.0;
    S.shake = 0;
    /* a new land starts at full speed, with nothing left over from the last */
    S.hitStop = 0;
    S.slow = 1;
    S.slowT = 0;
    S.kick = 0;
    initMotes();

    if (ui()) { ui().hideBoss(); ui().showHud(true); }
    /* the land's rule and its challenges, announced once as it begins */
    if (G.meta && ui() && ui().showLandBanner) {
      ui().showLandBanner(S.level.name, G.meta.modifier(), G.meta.challenges());
    }

    var p = S.player;
    if (!p || !p.alive) {
      p = G.mkPlayer(S.world.w / 2, S.floorY);
      p.hp = S.stats.maxHp;
      S.player = p;
    }
    p.x = S.world.w / 2;
    p.y = S.floorY;
    p.vy = 0;
    p.onGround = true;
    p.kx = 0;
    p.ky = 0;
    p.dashTime = 0;
    p.dashCd = 0;
    p.jumpBuffer = p.dashBuffer = 0;
    p.invuln = 1.4;
    if (!isNewRun) { p.hp = Math.min(S.stats.maxHp, p.hp + S.stats.maxHp * 0.3); }
    p.maxShield = S.stats.shieldMax;
    p.shield = Math.min(S.stats.shieldMax, p.shield);

    S.cam.x = U.clamp(S.world.w / 2 - S.visW / 2, 0, Math.max(0, S.world.w - S.visW));
    S.cam.y = S.floorY - (S.vh * FLOOR_SCREEN) / S.zoom;
  }

  function nextLevel() {
    if (S.depth + 1 >= G.LEVELS.length) {
      S.state = 'victory';
      if (ui()) ui().showVictory();
      return;
    }
    loadLevel(S.depth + 1, false);
    S.state = 'playing';
    G.audio.play('level');
    if (ui()) { ui().hideAll(); ui().showHud(true); }
  }

  function continueDeeper() {
    S.loop++;
    S.depth = 0;
    loadLevel(0, false);
    S.state = 'playing';
    G.audio.play('level');
    if (ui()) { ui().hideAll(); ui().showHud(true); }
  }

  function levelCleared() {
    /* the director settles the land: its challenges pay out and the clear
       screen shows what was earned */
    if (G.meta) {
      var settled = G.meta.settleLand(false);
      if (settled.paid > 0) {
        S.souls += settled.paid;
        S.soulsCollected += settled.paid;
        addText(S.player.x, S.player.y - 80, '+' + settled.paid + ' FROM CHALLENGES', '#f2f9c2', 14);
      }
    }
    saveBest();
    if (S.depth >= G.LEVELS.length - 1) {
      S.state = 'victory';
      if (ui()) ui().showVictory();
    } else {
      S.state = 'levelclear';
      if (ui()) ui().showClear();
    }
    G.audio.play('level');
  }

  function saveBest() {
    var reached = S.loop * G.LEVELS.length + S.depth + 1;
    if (reached > S.best) {
      S.best = reached;
      U.store.set('best', S.best);
    }
  }

  function pause() {
    if (S.state !== 'playing') { return; }
    S.state = 'paused';
    /* a pause ends any impact in flight, so nothing resumes mid-breath */
    S.hitStop = 0;
    S.slow = 1;
    S.slowT = 0;
    S.kick = 0;
    G.input.reset();
    if (ui()) ui().showPause();
  }

  function resume() {
    if (S.state !== 'paused') { return; }
    S.state = 'playing';
    G.input.reset();
    if (ui()) ui().hideAll();
  }

  function abandon() {
    S.state = 'title';
    S.player = null;
    G.input.reset();
    S.enemies = [];
    S.bullets = [];
    S.echo = null;
    S.ebullets = [];
    S.orbs = [];
    S.parts = [];
    S.texts = [];
    S.fams = [];
    S.boss = null;
    S.bossPending = false;
    S.introT = 0;
    S.cam.x = Math.max(0, S.world.w / 2 - S.visW / 2);
    S.cam.y = S.floorY - (S.vh * FLOOR_SCREEN) / S.zoom;
    if (ui()) { ui().showTitle(); ui().hideBoss(); ui().showHud(false); }
  }

  function openShop(back) {
    S.shopReturn = back || 'pause';
    if (S.state === 'playing') { S.state = 'paused'; }
    G.input.reset();
    if (ui()) ui().showShop();
  }

  function closeShop() {
    if (S.shopReturn === 'clear') {
      if (ui()) ui().showClear();
    } else if (S.state === 'gameover') {
      if (ui()) ui().showOver();
    } else {
      if (ui()) ui().showPause();
    }
  }

  function buy(id) {
    var u = null;
    for (var i = 0; i < G.UPGRADES.length; i++) {
      if (G.UPGRADES[i].id === id) { u = G.UPGRADES[i]; break; }
    }
    if (!u) { return false; }
    var lvl = S.owned[id] || 0;
    if (lvl >= u.max) { return false; }
    var cost = G.costFor(u, lvl);
    if (S.souls < cost) { return false; }
    S.souls -= cost;
    S.owned[id] = lvl + 1;
    recalc();
    G.audio.play('upgrade');
    return true;
  }

  function recalc() {
    var oldMax = S.stats ? S.stats.maxHp : 0;
    S.stats = G.buildStats(S.owned);
    if (S.player) {
      var gain = S.stats.maxHp - oldMax;
      if (gain > 0) { S.player.hp += gain; }
      S.player.hp = Math.min(S.player.hp, S.stats.maxHp);
      S.player.maxShield = S.stats.shieldMax;
      S.player.shield = Math.min(S.player.shield, S.stats.shieldMax);
    }
  }

  /* ------------------------------------------------------------------ update */

  function update(dt) {
    S.t += dt;
    S.shake = Math.max(0, S.shake - dt * 40);
    /* an achievement just earned is announced once, over his head */
    if (G.meta && S.player && S.player.alive) {
      var un = G.meta.nextUnlock();
      if (un) {
        addText(S.player.x, S.player.y - 128, 'UNLOCKED \u00b7 ' + un.name, '#ffe28a', 15);
        G.audio.play('level');
      }
    }
    updateParticles(dt);
    updateTexts(dt);

    if (S.state === 'playing') {
      S.introT = Math.max(0, S.introT - dt);
      G.meta.tickCombo(dt);
      updatePlayer(dt);
      updateEcho(dt);
      updateFamiliars(dt);
      updateBullets(dt);
      updateEnemies(dt);
      updateBoss(dt);
      updateEBullets(dt);
      updateOrbs(dt);
      spawnLoop(dt);
      checkProgress(dt);
      updateCamera(dt);
    } else if (S.state === 'dying') {
      S.deathTimer -= dt;
      S.shake = Math.max(0, S.shake - dt * 10);
      updateOrbs(dt);
      if (S.deathTimer <= 0) {
        S.state = 'gameover';
        if (ui()) ui().showOver();
      }
    } else if (S.state === 'clearing') {
      S.clearTimer -= dt;
      updateOrbs(dt);
      updateEBullets(dt);
      if (S.clearTimer <= 0) { levelCleared(); }
    }
  }

  function updateCamera(dt) {
    var p = S.player;
    if (!p) { return; }
    var tx = U.clamp(p.x - S.visW / 2, 0, Math.max(0, S.world.w - S.visW));
    /* the floor holds its place low on the screen; the camera only walks */
    var ty = S.floorY - (S.vh * FLOOR_SCREEN) / S.zoom;
    var k = 1 - Math.pow(0.0015, dt);
    S.cam.x = U.lerp(S.cam.x, tx, k);
    S.cam.y = U.lerp(S.cam.y, ty, k);
  }

  /* the nearest thing in front of him when a side is given: the rifle is painted
     in his hands, so it can only point the way he is facing */
  function nearestEnemy(x, y, maxDist, dir) {
    if (G.targeting && G.targeting.select) {
      var selected = G.targeting.select(S, x, y, maxDist, dir);
      if (selected !== undefined) { return selected; }
    }
    var best = null;
    var bd = maxDist * maxDist;
    var i;
    for (i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.dead) { continue; }
      /* measured to the body, not the boots: that is what the gun points at */
      var at = hitBody(e).chest;
      if (dir && (at.x - x) * dir < -10) { continue; }
      var d = U.dist2(x, y, at.x, at.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (S.boss && !S.boss.dead) {
      var bat = hitBody(S.boss).chest;
      if (!dir || (bat.x - x) * dir >= -10) {
        var db = U.dist2(x, y, bat.x, bat.y);
        if (db < bd) { best = S.boss; }
      }
    }
    return best;
  }

  /* where a creature's body and head really are. Its y is the line it stands on
     (the floor for what walks, its own line for what flies), so the body rises
     above that line: upright bodies are a stack of circles up the trunk, what runs
     on four legs is a pair of circles along its back with the head out in front */
  function hitBody(e) {
    var top = e.top || e.r * 3.2;
    var face = e.face || 1;
    if (e.quad) {
      var backY = e.y - top * 0.46;
      return {
        parts: [
          { x: e.x - e.half * 0.5, y: backY, r: e.r * 0.95 },
          { x: e.x + e.half * 0.5, y: backY, r: e.r * 0.95 }
        ],
        chest: { x: e.x + face * e.half * 0.35, y: backY },
        head: {
          x: e.x + face * e.half * 0.92,
          y: e.y - top * 0.56,
          r: Math.max(5, e.r * 0.62)
        }
      };
    }
    return {
      parts: [
        { x: e.x, y: e.y - top * 0.26, r: e.r * 1.1 },
        { x: e.x, y: e.y - top * 0.62, r: e.r * 1.05 }
      ],
      chest: { x: e.x, y: e.y - top * 0.62 },
      head: {
        x: e.x,
        y: e.y - top * 0.88,
        r: Math.max(5, Math.min(top * 0.15, e.r * 0.6))
      }
    };
  }

  /* the point he aims at: the body of most of them, and the head of every fifth,
     so most shots land on the body and some blow a head apart */
  function aimPoint(e) {
    var body = hitBody(e);
    if (e.id !== undefined && e.id !== null && e.id % HEAD_AIM_EVERY === 0) {
      return body.head;
    }
    return body.chest;
  }

  function updatePlayer(dt) {
    var p = S.player;
    var st = S.stats;
    if (!p || !p.alive) { return; }

    p.fireTimer = Math.max(0, p.fireTimer - dt);
    p.muzzle = Math.max(0, p.muzzle - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.landT = Math.max(0, (p.landT || 0) - dt);

    if (st.regen > 0 && p.hp < st.maxHp) {
      p.hp = Math.min(st.maxHp, p.hp + st.regen * dt);
    }
    if (p.shieldWait > 0) {
      p.shieldWait -= dt;
    } else if (p.shield < st.shieldMax) {
      p.shield = Math.min(st.shieldMax, p.shield + st.shieldRegen * dt);
    }
    p.maxShield = st.shieldMax;

    // Keep an early press through the last few frames of recovery.
    p.dashBuffer = G.input.consumeDash() ? 0.12 : Math.max(0, p.dashBuffer - dt);
    if (p.dashBuffer && !p.dashCd && p.dashTime <= 0) {
      p.dashBuffer = 0;
      dash();
    }

    var mv = G.input.moveVec();
    var mvLen = Math.abs(mv.x);
    var wasX = p.x;
    if (p.dashTime > 0) {
      p.dashTime -= dt;
      p.x += p.dashDX * 1250 * dt;
      p.y += p.dashDY * 900 * dt;
      if (Math.random() < dt * 70) {
        burst(p.x - p.dashDX * 10, p.y - p.dashDY * 8, 1, '#8ef0c0', 40, 0.35, 2.4);
      }
    } else if (mvLen > 0.02) {
      p.x += (mv.x > 0 ? 1 : -1) * st.speed * dt * Math.min(1, mvLen);
      p.walk += dt * 10 * Math.min(1, mvLen);
    } else {
      p.walk += dt * 1.8;
    }

    /* he is on the ground now: gravity holds him there and he can leave it */
    p.jumpBuffer = G.input.consumeJump() ? 0.12 : Math.max(0, p.jumpBuffer - dt);
    if (p.jumpBuffer && p.onGround) {
      p.jumpBuffer = 0;
      p.vy = -820;
      p.onGround = false;
      puff(p.x, S.floorY, 4, 1.2);
      G.audio.play('dash');
    }
    p.vy += 2400 * dt;
    p.y += p.vy * dt;
    if (p.y >= S.floorY) {
      /* how hard he comes down decides how much he folds on landing */
      if (!p.onGround) {
        p.landT = p.vy > 700 ? 0.24 : 0.15;
        if (p.vy > 340) { puff(p.x, S.floorY, 3, 1.2); }
      }
      p.y = S.floorY;
      p.vy = 0;
      p.onGround = true;
    }
    if (p.y < S.floorY - 340) { p.y = S.floorY - 340; p.vy = Math.max(0, p.vy); }

    /* his boots throw up the ground he is crossing */
    p.dustT = (p.dustT === undefined ? 0 : p.dustT) - dt;
    if (mvLen > 0.08 && p.onGround && p.dustT <= 0) {
      p.dustT = p.dashTime > 0 ? 0.05 : 0.17;
      puff(p.x - (mv.x > 0 ? 7 : -7), S.floorY, p.dashTime > 0 ? 3 : 1, 1);
    }

    p.x += p.kx * dt;
    p.y += p.ky * dt;
    var damp = Math.pow(0.0009, dt);
    p.kx *= damp;
    p.ky *= damp;

    p.x = U.clamp(p.x, 22, S.world.w - 22);

    /* the ground he has actually carried himself over, counted on the fixed step
       rather than between two drawings — the walk is played on this, so it cannot
       stall when the screen and the step do not line up */
    var travelled = Math.abs(p.x - wasX);
    p.gaitD = (p.gaitD || 0) + travelled;
    p.walking = travelled > 0.25;

    var av = G.input.aimVec();
    var reach = Math.min(900, st.bulletSpeed * st.bulletLife * 0.85);
    /* he aims from the muzzle, not his feet, so the barrel and the shot agree */
    var gx = p.x;
    var gy = p.y - G.view.gunY;

    /* What he is facing: the hand turns him when it is steering him sideways,
       otherwise his feet take him. Turning is a beat, not an instant swap. */
    var faceNow = p.face || 1;
    if (av && Math.abs(av.x) > 0.3) { faceNow = av.x > 0 ? 1 : -1; }
    else if (mvLen > 0.02) { faceNow = mv.x > 0 ? 1 : -1; }
    if (faceNow !== p.faceDir) {
      p.turnT = TURN_TIME;
      p.faceDir = faceNow;
    }
    p.face = faceNow;
    p.bodyAngle = faceNow > 0 ? 0 : Math.PI;
    if (p.turnT > 0) { p.turnT = Math.max(0, p.turnT - dt); }

    /* The rifle is painted in his hands, so it points only the way he faces: he
       shoots the nearest thing in front of him, and never across his own body. */
    var tgt = nearestEnemy(gx, gy, reach, faceNow);
    if (av) {
      p.aim = Math.atan2(av.y, av.x);
    } else if (tgt) {
      /* the gun points at a body, or now and then at a head */
      var aimAt = aimPoint(tgt);
      p.aim = U.angTo(gx, gy, aimAt.x, aimAt.y);
    } else {
      p.aim = faceNow > 0 ? 0 : Math.PI;
    }
    /* and it is never turned back into his own body */
    if (Math.cos(p.aim) * faceNow < 0) {
      p.aim = faceNow > 0 ? 0 : Math.PI;
    }

    if (av || tgt) { fire(); }
  }

  /* the rule a land is played by can make every blow land harder, mine and the
     dead's alike. It is read once per blow and multiplied in exactly once: at the
     shot as it leaves the barrel, or at the beast as it is made. A crit, a
     headshot or a burst then multiplies on top of that number, never over it a
     second time. */
  function blowMult() {
    var mod = G.meta ? G.meta.modifier() : null;
    return mod ? mod.dmgMult : 1;
  }

  function fire() {
    var p = S.player;
    var st = S.stats;
    if (!p || !p.alive || p.fireTimer > 0) { return; }
    p.fireTimer = st.fireDelay;

    var n = Math.max(1, Math.round(st.projectiles));
    var total = st.spread * (n - 1);
    var blow = blowMult();
    /* every shot leaves from the barrel's mouth: the end of the drawn rifle,
       or the one painted into the hunter's artwork */
    var mz = G.art.muzzle ? G.art.muzzle(p) : null;
    var bx = mz ? p.x + mz.x : p.x + Math.cos(p.aim) * 22;
    var by = mz ? p.y - mz.y : (p.y - G.view.gunY) + Math.sin(p.aim) * 22;
    for (var i = 0; i < n; i++) {
      var a = p.aim + (n > 1 ? -total / 2 + (total / (n - 1)) * i : 0) + U.rand(-0.02, 0.02);
      var crit = Math.random() < st.critChance;
      S.bullets.push({
        x: bx,
        y: by,
        vx: Math.cos(a) * st.bulletSpeed,
        vy: Math.sin(a) * st.bulletSpeed,
        life: st.bulletLife,
        r: 3.2,
        dmg: st.damage * (crit ? st.critMult : 1) * blow,
        crit: crit,
        pierce: st.pierce,
        explode: st.explode,
        hit: [],
        hitBoss: false,
        fam: false
      });
    }
    p.muzzle = 0.09;
    G.audio.play('shoot');
    S.shake = Math.min(2.5, S.shake + 0.7);
  }

  function inDodgeWindow(e, p) {
    var reach = e.r + p.r + 18;
    return e.wt > 0 && e.wt <= 0.16 && e.hp > 0 &&
      U.dist2(e.x, e.y, p.x, p.y) < reach * reach;
  }

  function updateEcho(dt) {
    var q = S.echo;
    if (!q) { return; }
    q.life -= dt;
    if (q.life <= 0) { S.echo = null; return; }
    q.muzzle = Math.max(0, q.muzzle - dt);
    q.fireTimer -= dt;
    if (!q.shots || q.fireTimer > 0) { return; }
    var st = S.stats;
    var reach = Math.min(900, st.bulletSpeed * st.bulletLife * 0.85);
    var target = nearestEnemy(q.x, q.y - G.view.gunY, reach, q.face);
    if (!target) { q.fireTimer = 0.08; return; }
    var at = hitBody(target).chest;
    var tip = G.art.muzzle(q) || { x: 22, y: G.view.gunY };
    // Keep point-blank targets between the origin and the end of the shot.
    var x = q.x + q.face * Math.min(Math.abs(tip.x), Math.abs(at.x - q.x) * 0.5);
    var y = q.y - tip.y;
    q.aim = U.angTo(x, y, at.x, at.y);
    q.shots--;
    q.fireTimer = 0.36;
    q.muzzle = 0.09;
    S.bullets.push({
      x: x, y: y, vx: Math.cos(q.aim) * st.bulletSpeed, vy: Math.sin(q.aim) * st.bulletSpeed,
      life: st.bulletLife, r: 3.2, dmg: st.damage * 0.65 * blowMult(),
      crit: false, pierce: 0, explode: 0, hit: [], hitBoss: false, spectral: true
    });
    G.audio.play('shoot');
  }

  // Shafts drift more slowly than the actors, behind the playable plane.
  function drawCanopyLight(ctx) {
    if (!S.level || S.level !== G.LEVELS[0]) { return; }
    var w = S.vw;
    var h = S.vh;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.transform(1, 0, -0.46, 1, w * 0.6 - (S.cam.x - S.world.w / 2) * 0.06 + 12 * Math.sin(S.t * 0.35), 0);
    var beam = ctx.createLinearGradient(0, 0, 0, h);
    beam.addColorStop(0, 'rgba(170,232,218,0.12)');
    beam.addColorStop(0.79, 'rgba(105,204,192,0)');
    ctx.fillStyle = beam;
    for (var i = 0; i < 36; i++) {
      var offset = Math.sin(i * 83) * w * 0.17;
      ctx.globalAlpha = 0.13 + 0.1 * Math.sin(i + S.t * 0.44);
      ctx.fillRect(offset, 0, 6 + (i % 5) * 9, h);
    }
    ctx.restore();
  }

  function drawEcho(ctx) {
    var q = S.echo;
    if (!q || !S.player || !S.player.alive) { return; }
    var v = G.view;
    var tint = q.empowered ? '#ffbe55' : '#40cbff';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(v.sx(q.x), v.sy(q.y));
    ctx.scale(S.zoom, S.zoom);
    ctx.globalAlpha = Math.min(1, q.life * 4);
    ctx.drawImage(U.glow(tint), -48, -83, 96, 105);
    ctx.strokeStyle = tint;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = tint;
    for (var i = 0; i < 16; i++) {
      var phase = (S.t * 0.85 + i * 0.618) % 1;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * Math.min(1, q.life * 4);
      ctx.fillRect(Math.sin(i * 42 + phase) * 23, -phase * 82, 1, 4);
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    G.art.drawHunter(ctx, q, S.t);
    ctx.restore();
  }

  function dash() {
    var p = S.player;
    if (!p || !p.alive || S.state !== 'playing') { return; }
    if (p.dashCd > 0 || p.dashTime > 0) { return; }
    var mv = G.input.moveVec();
    /* the burst carries him along the floor, or the way he is facing */
    var dx = Math.abs(mv.x) > 0.12 ? (mv.x > 0 ? 1 : -1) : (Math.cos(p.aim) >= 0 ? 1 : -1);
    var dy = 0;
    p.dashStartX = p.x;
    p.dashStartY = p.y;
    p.dashDX = dx;
    p.dashDY = dy;
    p.dashTime = 0.15;
    p.dashCd = S.stats.dashCd;
    // A single stationary reflection covers the side the hunter left exposed.
    S.echo = Object.assign({}, p, {
      face: -dx, aim: dx > 0 ? Math.PI : 0, spectral: true,
      walking: false, dashTime: 0, muzzle: 0, turnT: 0, invuln: 0,
      vy: 0, landT: 0, fireTimer: 0.16, life: 1.65, shots: 2
    });
    // Award one refund per dash, even when several swings overlap.
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (!inDodgeWindow(e, p)) { continue; }
      p.dashCd *= 0.5;
      S.echo.empowered = true;
      S.echo.shots = 4;
      slowmo(0.42, 0.36);
      burst(p.x, p.y - 22, 18, '#ffe2a1', 180, 0.42, 2);
      addText(p.x, p.y - 46, 'PERFECT DODGE', '#ffe4a4', 11);
      break;
    }
    p.invuln = Math.max(p.invuln, S.stats.dashInvuln + 0.15);
    burst(p.x, p.y, 9, '#8ef0c0', 130, 0.4, 3);
    G.audio.play('dash');
  }

  /* ------------------------------------------------------------------ bullets */

  function updateBullets(dt) {
    var bs = S.bullets;
    for (var i = bs.length - 1; i >= 0; i--) {
      var b = bs[i];
      var px = b.x;
      var py = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      var dead = b.life <= 0 ||
        b.x < 0 || b.y < 0 || b.x > S.world.w || b.y > S.world.h;

      if (!dead) {
        for (var j = 0; j < S.enemies.length; j++) {
          var e = S.enemies[j];
          if (e.dead || b.hit.indexOf(e.id) >= 0) { continue; }
          /* the head first, then the trunk: a shot on the body is the ordinary
             case, and a shot on the head is what happens when it goes high */
          var shape = hitBody(e);
          var headHit = segDist2(shape.head.x, shape.head.y, px, py, b.x, b.y) <=
            (shape.head.r + b.r) * (shape.head.r + b.r);
          var partHit = null;
          if (!headHit) {
            for (var c = 0; c < shape.parts.length; c++) {
              var pc = shape.parts[c];
              if (segDist2(pc.x, pc.y, px, py, b.x, b.y) <= (pc.r + b.r) * (pc.r + b.r)) {
                partHit = pc;
                break;
              }
            }
          }
          if (!headHit && !partHit) { continue; }
          b.hit.push(e.id);
          if (headHit) {
            damageEnemy(e, b.dmg * HEADSHOT_MULT, true, b, shape.head.x, shape.head.y, true);
          } else {
            damageEnemy(e, b.dmg, b.crit, b, partHit.x, partHit.y, false);
          }
          if (b.explode > 0) { explodeBall(b.x, b.y, b.dmg * b.explode); }
          if (b.pierce > 0) { b.pierce--; } else { dead = true; break; }
        }
      }

      if (!dead && S.boss && !S.boss.dead && !b.hitBoss) {
        var bb = S.boss;
        var bshape = hitBody(bb);
        var bossHead = segDist2(bshape.head.x, bshape.head.y, px, py, b.x, b.y) <=
          (bshape.head.r + b.r) * (bshape.head.r + b.r);
        var bossBody = false;
        for (var bc = 0; bc < bshape.parts.length; bc++) {
          var bp = bshape.parts[bc];
          if (segDist2(bp.x, bp.y, px, py, b.x, b.y) <= (bp.r + b.r) * (bp.r + b.r)) {
            bossBody = true;
            break;
          }
        }
        if (bossHead || bossBody) {
          b.hitBoss = true;
          damageBoss(bb, bossHead ? b.dmg * HEADSHOT_MULT : b.dmg, bossHead || b.crit, b, bossHead);
          if (b.explode > 0) { explodeBall(b.x, b.y, b.dmg * b.explode); }
          if (b.pierce > 0) { b.pierce--; } else { dead = true; }
        }
      }

      if (dead) {
        spark(b.x, b.y, '#b9f7d3', 2, 60);
        bs.splice(i, 1);
      }
    }
  }

  function explodeBall(x, y, dmg) {
    var radius = 48;
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.dead) { continue; }
      if (U.dist2(x, y, e.x, e.y) < (radius + e.r) * (radius + e.r)) {
        damageEnemy(e, dmg, false, null);
      }
    }
    if (S.boss && !S.boss.dead) {
      if (U.dist2(x, y, S.boss.x, S.boss.y) < (radius + S.boss.r) * (radius + S.boss.r)) {
        damageBoss(S.boss, dmg, false, null);
      }
    }
    burst(x, y, 6, '#ffd08a', 150, 0.35, 3);
  }

  function damageEnemy(e, dmg, crit, b, hitX, hitY, head) {
    if (e.dead) { return; }
    e.hp -= dmg;
    e.hitFlash = 0.6;
    var st = S.stats;
    if (st.slow > 0) { e.slow = Math.max(e.slow, st.slow); e.slowT = 1.4; }
    if (st.burnDps > 0) { e.burnT = 2.4; e.burnDps = st.burnDps; }
    if (b) {
      var pushA = Math.atan2(b.vy, b.vx);
      e.kx = (e.kx || 0) + Math.cos(pushA) * 90 / Math.max(0.4, e.mass);
      e.ky = (e.ky || 0) + Math.sin(pushA) * 90 / Math.max(0.4, e.mass);
    }

    var top = e.top || e.r * 3.2;
    var wx = (hitX === undefined || hitX === null) ? e.x : hitX;
    var wy = (hitY === undefined || hitY === null) ? e.y - top * 0.62 : hitY;
    var hitAng = b ? Math.atan2(b.vy, b.vx) : null;

    if (crit) {
      addText(e.x + U.rand(-6, 6), wy - 12, Math.round(dmg), '#ffe28a', 12);
      G.audio.play('crit');
    } else if (Math.random() < 0.25) {
      G.audio.play('hit');
    }
    spark(wx, wy, e.eye, 2, 110);

    /* every hit opens it, before anything dies: blood leaves the wound along
       the shot, in the air and on the floor */
    bloodSpray(wx, wy, hitAng,
      Math.max(2, Math.min(9, Math.round(dmg / 8))), 1);
    /* the ground takes a splash, but not from every shot */
    if (Math.random() < 0.4) { addStain(e.x, S.floorY, e.r * 0.55); }

    /* a shot through the head takes it apart: bone, brain, and a lot of blood */
    if (head) {
      /* a shot through the head holds the world longer, and throws it harder */
      hitStop(0.085);
      kick(10, hitAng === null ? U.rand(TAU) : hitAng);
      bloodSpray(wx, wy, hitAng, 24, 1.7);
      bloodSpray(wx, wy, null, 14, 1.3);
      gore(wx, wy, '#d6c9ab', 7);
      gore(wx, wy, '#6d1019', 7);
      addStain(e.x, S.floorY, e.r * 1.7);
      addDecal(e.x, e.y, 'blood', e.r * 2.4);
      addText(e.x, e.y - top - 14, 'HEADSHOT', '#ffd8c8', 12);
      S.shake = Math.min(20, S.shake + 5);
      G.audio.play('crit');
      e.lastHeadshot = true;
    }

    if (e.hp <= 0) { killEnemy(e); }
  }

  /* the first thing a hit reports to the director: the combo is broken by it,
     the clean streak ends, and the boss challenge is lost for this fight */
  function reportHit() {
    if (G.meta) { G.meta.noteHurt(); }
  }

  function killEnemy(e) {
    if (e.dead) { return; }
    e.dead = true;
    e.hp = 0;
    S.killsLevel++;
    S.killsRun++;
    /* the director scores the kill: its combo, its callouts, its challenges */
    var kc = G.meta.noteKill(e.lastHeadshot === true);
    e.lastHeadshot = false;
    for (var ci = 0; ci < kc.callouts.length; ci++) {
      addText(e.x, e.y - (e.top || e.r * 3) - 26 - ci * 16, kc.callouts[ci], '#f2f9c2', 13);
    }
    burst(e.x, e.y, 8, e.body, 150, 0.55, 4);
    burst(e.x, e.y, 4, e.eye, 110, 0.4, 3);
    /* the body lets go of everything it was holding */
    bloodSpray(e.x, e.y - e.r * 1.1, null, 14, 1.15);
    bloodSpray(e.x, e.y - e.r * 0.7, -Math.PI / 2, 6, 0.75);
    addStain(e.x, S.floorY, e.r * 1.2);
    addDecal(e.x, e.y, 'blood', e.r * 3.1);
    if (Math.random() < 0.22) { addDecal(e.x, e.y, 'scorch', e.r * 2.4); }
    var souls = soulValue(e.souls);
    var soulMod = G.meta && G.meta.modifier() ? G.meta.modifier().soulMult : 1;
    dropSouls(e.x, e.y, Math.max(1, Math.round(souls * soulMod)), Math.max(1, Math.min(4, e.souls)));
    if (S.stats.lifesteal > 0 && S.player && S.player.alive) {
      S.player.hp = Math.min(S.stats.maxHp, S.player.hp + S.stats.lifesteal);
    }
    G.audio.play('kill');
    S.shake = Math.min(14, S.shake + 1.4);
    /* a kill has weight: a breath of stillness, and a small throw of the camera */
    hitStop(0.035);
    kick(5, U.rand(TAU));
  }

  function damageBoss(b, dmg, crit, src, head) {
    if (b.dead) { return; }
    b.hp -= dmg;
    b.flash = 0.6;
    var shape = hitBody(b);
    var at = head ? shape.head : shape.chest;
    var ang = src ? Math.atan2(src.vy, src.vx) : null;
    bloodSpray(at.x, at.y, ang, head ? 22 : 4 + Math.round(Math.min(9, dmg / 24)),
      head ? 1.6 : 1.2);
    if (head) {
      gore(at.x, at.y, '#d6c9ab', 6);
      gore(at.x, at.y, '#6d1019', 6);
      addText(b.x, b.y - (b.top || b.r * 3) - 10, 'HEADSHOT', '#ffd8c8', 12);
      S.shake = Math.min(22, S.shake + 6);
    }
    if (crit) {
      addText(b.x + U.rand(-16, 16), b.y - b.r * 0.7, Math.round(dmg), '#ffe28a', 13);
      G.audio.play('crit');
    }
    if (b.hp <= 0) { killBoss(b); }
  }

  function killBoss(b) {
    if (b.dead) { return; }
    b.dead = true;
    S.shake = 26;
    /* the beast fells the world with it: everything slows, and the camera is
       thrown hard, so its death is a moment rather than a tick */
    hitStop(0.2);
    slowmo(0.3, 2.0);
    kick(18, U.rand(TAU));
    burst(b.x, b.y, 46, b.body, 280, 1.1, 6);
    burst(b.x, b.y, 30, b.eye, 210, 0.9, 5);
    bloodSpray(b.x, b.y - b.r * 0.9, null, 30, 1.5);
    bloodSpray(b.x, b.y - b.r * 0.6, -Math.PI / 2, 16, 1.1);
    addStain(b.x, S.floorY, b.r * 1.6);
    addDecal(b.x, b.y, 'blood', b.r * 4.4);
    addDecal(b.x + U.rand(-40, 40), b.y + U.rand(-40, 40), 'blood', b.r * 3.2);
    addDecal(b.x, b.y, 'scorch', b.r * 3);
    dropSouls(b.x, b.y, soulValue(b.souls), 8);
    S.ebullets = [];
    S.boss = null;
    S.state = 'clearing';
    S.clearTimer = 2.2;
    G.audio.play('bossKill');
    /* the director: the boss is recorded, and its clean-kill challenge is scored */
    if (G.meta) { G.meta.noteBossKill(b.key); }
    saveBest();
    if (ui()) ui().hideBoss();
    addText(b.x, b.y - 40, 'BOSS SLAIN', '#ffd0c0', 17);
  }

  /* ------------------------------------------------------------------ enemies */

  function spawnLoop(dt) {
    if (S.boss || S.bossPending) { return; }
    S.spawnTimer -= dt;
    if (S.spawnTimer > 0) { return; }

    var lv = S.level;
    var prog = U.clamp(S.killsLevel / lv.killsForBoss, 0, 1);
    S.spawnTimer = (lv.spawn.interval * (1 - 0.34 * prog)) / (1 + 0.16 * S.loop) * U.rand(0.78, 1.24);

    if (S.enemies.length >= lv.spawn.maxAlive) { return; }
    var mod = G.meta ? G.meta.modifier() : null;
    var hordeMult = mod ? mod.hordeMult : 1;
    var batch = Math.round((lv.spawn.batch + prog * 1.4 + S.loop * 0.6) * hordeMult);
    for (var i = 0; i < batch; i++) {
      var type = pickFromMix(lv.mix);
      var pos = spawnPoint(type);
      spawnEnemyAt(type, pos.x, pos.y);
    }
  }

  function pickFromMix(mix) {
    var total = 0;
    var i;
    for (i = 0; i < mix.length; i++) { total += mix[i].w; }
    var r = Math.random() * total;
    for (i = 0; i < mix.length; i++) {
      r -= mix[i].w;
      if (r <= 0) { return mix[i].type; }
    }
    return mix[0].type;
  }

  /* they come in from the wings: on the floor, or in the air for what flies */
  function spawnPoint(type) {
    var p = S.player;
    var d = G.ENEMY_TYPES[type];
    var fly = !!(d && d.fly);
    var side = Math.random() < 0.5 ? -1 : 1;
    var dist = S.visW * 0.62 + U.rand(40, 200);
    var x = U.clamp(p.x + side * dist, 46, S.world.w - 46);
    if (Math.abs(x - p.x) < S.visW * 0.46) {
      x = U.clamp(p.x - side * dist, 46, S.world.w - 46);
    }
    var y = fly ? S.floorY - U.rand(90, 280) : S.floorY;
    return { x: x, y: y };
  }

  function spawnEnemyAt(type, x, y) {
    var hpScale = Math.min(2.8, 1 + 0.2 * S.depth + 0.01 * S.killsLevel) * (1 + 1.15 * S.loop);
    var dmgScale = Math.min(2.4, (1 + 0.07 * S.depth) * (1 + 0.35 * S.loop));
    /* the land's modifier changes how strong the dead are this time round */
    var mod = G.meta ? G.meta.modifier() : null;
    if (mod) {
      hpScale *= mod.hpMult;
      dmgScale *= mod.dmgMult;
    }
    var e = G.mkEnemy(type, x, y, { hp: hpScale, dmg: dmgScale, id: S.nextId++ });
    if (mod && mod.speedMult !== 1) { e.speed *= mod.speedMult; }
    S.enemies.push(e);
    return e;
  }

  function updateEnemies(dt) {
    var p = S.player;

    /* clear out corpses */
    var alive = [];
    for (var c = 0; c < S.enemies.length; c++) {
      if (!S.enemies[c].dead) { alive.push(S.enemies[c]); }
    }
    S.enemies = alive;

    var list = S.enemies;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      e.t += dt;
      /* the ground it has carried itself over, counted on the fixed step so its
         walk cannot stall when the screen and the step do not line up */
      if (e.px !== undefined) {
        var gdx = e.x - e.px;
        var gdy = e.y - e.py;
        var gd = Math.sqrt(gdx * gdx + gdy * gdy);
        e.gait = (e.gait || 0) + gd;
        e.moving = gd > 0.25;
      }
      e.px = e.x;
      e.py = e.y;
      if (e.hitFlash > 0) { e.hitFlash -= dt * 3.2; }
      if (e.slowT > 0) {
        e.slowT -= dt;
        if (e.slowT <= 0) { e.slow = 0; }
      }
      if (e.burnT > 0) {
        e.burnT -= dt;
        e.hp -= e.burnDps * dt;
        /* the cut stays open: drops keep leaving the wound until it drops */
        if (Math.random() < dt * 14) {
          bleedDrip(e.x + U.rand(-e.r * 0.5, e.r * 0.5), e.y - U.rand(e.r * 0.3, e.r * 1.4));
        }
        if (e.hp <= 0) { killEnemy(e); continue; }
      }
      if (!p || !p.alive) { continue; }

      /* what walks turns left or right; what flies comes straight at him */
      var a = e.fly ? U.angTo(e.x, e.y, p.x, p.y) : (p.x >= e.x ? 0 : Math.PI);
      var d = U.dist(e.x, e.y, p.x, p.y);
      var sp = e.speed * (1 - e.slow);
      var vx = 0;
      var vy = 0;

      if (e.kind === 'walker') {
        vx = Math.cos(a) * sp;
        vy = Math.sin(a) * sp;
        e.angle = a;
      } else if (e.kind === 'runner') {
        var wob = Math.sin(e.t * 5 + e.phase) * 0.55;
        vx = Math.cos(a + wob) * sp;
        vy = Math.sin(a + wob) * sp;
        e.angle = a;
      } else if (e.kind === 'bird') {
        e.stateT -= dt;
        if (e.state === 'dive') {
          vx = Math.cos(a) * sp * 1.75;
          vy = Math.sin(a) * sp * 1.75;
          e.angle = a;
          if (e.stateT <= 0 || d < 24) { e.state = 'idle'; e.stateT = U.rand(0.9, 1.9); }
        } else {
          var orb = e.phase + e.t * 1.5;
          var tx = p.x + Math.cos(orb) * 150;
          var ty = p.y + Math.sin(orb) * 150;
          var ta = U.angTo(e.x, e.y, tx, ty);
          vx = Math.cos(ta) * sp;
          vy = Math.sin(ta) * sp;
          e.angle = ta;
          if (e.stateT <= 0) { e.state = 'dive'; e.stateT = 0.9; }
        }
      } else if (e.kind === 'wolf') {
        e.stateT -= dt;
        if (e.state === 'lunge') {
          vx = e.dashDX * sp * 3.1;
          vy = e.dashDY * sp * 3.1;
          e.angle = Math.atan2(e.dashDY, e.dashDX);
          if (e.stateT <= 0) { e.state = 'idle'; e.stateT = U.rand(0.5, 1.1); }
        } else if (e.state === 'windup') {
          e.angle = a;
          if (e.stateT <= 0) {
            e.state = 'lunge';
            e.stateT = 0.42;
            e.dashDX = Math.cos(a);
            e.dashDY = Math.sin(a);
          }
        } else {
          vx = Math.cos(a) * sp * 0.9;
          vy = Math.sin(a) * sp * 0.9;
          e.angle = a;
          if (e.stateT <= 0 && d < 320) { e.state = 'windup'; e.stateT = 0.3; }
        }
      } else if (e.kind === 'boar') {
        e.stateT -= dt;
        if (e.state === 'charge') {
          vx = e.dashDX * sp * 3.6;
          vy = e.dashDY * sp * 3.6;
          if (Math.random() < dt * 24) { spark(e.x, e.y + e.r * 0.4, e.body, 1, 40); }
          if (e.stateT <= 0) { e.state = 'recover'; e.stateT = 0.8; }
        } else if (e.state === 'windup') {
          e.angle = a;
          if (e.stateT <= 0) {
            e.state = 'charge';
            e.stateT = Math.min(0.9, d / (sp * 3.6) + 0.2);
            e.dashDX = Math.cos(a);
            e.dashDY = Math.sin(a);
          }
        } else if (e.state === 'recover') {
          if (e.stateT <= 0) { e.state = 'idle'; e.stateT = U.rand(0.6, 1.2); }
        } else {
          vx = Math.cos(a) * sp * 0.7;
          vy = Math.sin(a) * sp * 0.7;
          e.angle = a;
          if (e.stateT <= 0 && d < 360) { e.state = 'windup'; e.stateT = 0.55; }
        }
      }

      if (e.wt > 0) { vx *= 0.12; vy *= 0.12; }

      e.x += (vx + (e.kx || 0)) * dt;
      e.y += (vy + (e.ky || 0)) * dt;
      e.kx = (e.kx || 0) * Math.pow(0.0004, dt);
      e.ky = (e.ky || 0) * Math.pow(0.0004, dt);

      var nx = U.clamp(e.x, e.r, S.world.w - e.r);
      /* nothing walks off the floor; what flies keeps to the air above it */
      var ny = e.fly
        ? U.clamp(e.y, S.floorY - 300, S.floorY - 26)
        : S.floorY;
      if (nx !== e.x || ny !== e.y) {
        e.x = nx;
        e.y = ny;
        if (e.state === 'charge') { e.state = 'recover'; e.stateT = 0.7; }
      }

      /* a blow has to be wound up before it lands, so it can be read and
         stepped out of; after it, the creature recoils and recovers */
      if (e.turnT > 0) { e.turnT = Math.max(0, e.turnT - dt); }
      if (e.ct > 0) { e.ct -= dt; }

      if (e.wt > 0) {
        e.wt -= dt;
        if (e.wt <= 0) {
          var swing = e.r + p.r + 18;
          if (U.dist2(e.x, e.y, p.x, p.y) < swing * swing) {
            var struck = hurtPlayer(e.touch);
            if (struck) {
              var ka = U.angTo(e.x, e.y, p.x, p.y);
              p.kx += Math.cos(ka) * 240;
              p.ky += Math.sin(ka) * 240;
            }
          }
          e.ct = 0.85 + Math.random() * 0.5;
          var back = U.angTo(p.x, p.y, e.x, e.y);
          e.kx = Math.cos(back) * 210;
          e.ky = Math.sin(back) * 210;
        }
      } else if (e.ct <= 0) {
        var near = e.r + p.r + 12;
        if (U.dist2(e.x, e.y, p.x, p.y) < near * near) {
          e.wt = e.kind === 'bird' ? 0.26 : 0.34;
        }
      }
    }

    /* keep the horde from stacking into one creature */
    for (var m = 0; m < list.length; m++) {
      var a1 = list[m];
      for (var n = m + 1; n < list.length; n++) {
        var b1 = list[n];
        var dx = b1.x - a1.x;
        var dy = b1.y - a1.y;
        /* they stand shoulder to shoulder rather than sharing one spot */
        var min = (a1.r + b1.r) * 1.9;
        var dd = dx * dx + dy * dy;
        if (dd > 0.001 && dd < min * min) {
          var dl = Math.sqrt(dd);
          var push = (min - dl) / dl * 0.45;
          /* on the ground they shoulder past each other side by side */
          if (!a1.fly && !b1.fly) {
            a1.x -= dx * push;
            b1.x += dx * push;
          } else {
            a1.x -= dx * push;
            a1.y -= dy * push;
            b1.x += dx * push;
            b1.y += dy * push;
          }
        }
      }
    }

    /* the floor claims them again after any shoving */
    for (var q = 0; q < list.length; q++) {
      if (!list[q].fly) { list[q].y = S.floorY; }
    }
  }

  function hurtPlayer(dmg) {
    var p = S.player;
    if (!p || !p.alive || p.invuln > 0 || p.dashTime > 0) { return false; }
    var d = dmg;
    if (p.shield > 0) {
      var absorbed = Math.min(p.shield, d);
      p.shield -= absorbed;
      d -= absorbed;
      p.shieldWait = 3.6;
    }
    p.hp -= d;
    p.hurtFlash = 0.45;
    p.invuln = 0.5;
    S.shake = Math.min(18, S.shake + 7);
    /* being hit stops the world too, and throws the camera back the way the blow
       came from */
    hitStop(0.07);
    kick(9, p.face > 0 ? Math.PI : 0);
    G.audio.play('hurt');
    reportHit();
    if (ui()) ui().flash();
    burst(p.x, p.y, 5, '#e4515f', 120, 0.4, 3);
    bloodSpray(p.x, p.y - 26, null, 6, 0.85);
    if (p.hp <= 0) { die(); }
    return true;
  }

  function die() {
    var p = S.player;
    if (!p || !p.alive) { return; }
    p.alive = false;
    p.hp = 0;
    S.state = 'dying';
    S.deathTimer = 1.3;
    S.shake = 24;
    slowmo(0.3, 1.6);
    hitStop(0.12);
    burst(p.x, p.y, 34, '#8ef0c0', 230, 1.0, 5);
    bloodSpray(p.x, p.y - 26, null, 20, 1.3);
    bloodSpray(p.x, p.y - 18, -Math.PI / 2, 10, 0.9);
    addStain(p.x, S.floorY, 24);
    G.audio.play('die');
    saveBest();
  }

  /* ------------------------------------------------------------------ boss */

  function checkProgress(dt) {
    if (S.state !== 'playing') { return; }
    if (S.boss || S.bossPending) {
      if (S.bossPending) {
        S.bossTimer -= dt;
        if (S.bossTimer <= 0) { spawnBossNow(); }
      }
      return;
    }
    if (S.killsLevel >= S.level.killsForBoss) {
      S.bossPending = true;
      S.bossTimer = 1.9;
      addText(S.player.x, S.player.y - 74, 'SOMETHING STIRS', '#ff9c8a', 15);
      G.audio.play('boss');
      S.shake = 10;
    }
  }

  function spawnBossNow() {
    var p = S.player;
    var side = Math.random() < 0.5 ? -1 : 1;
    var dist = Math.min(360, S.visW * 0.58);
    var x = U.clamp(p.x + side * dist, 160, S.world.w - 160);
    var y = S.floorY;
    var scale = 1 + 0.6 * S.loop;
    S.boss = G.mkBoss(S.level.boss, x, y, scale);
    /* the rule holds for the beast too: the blow it lands with is made harder
       here, once, so its touch, its ring and what it calls up all carry it, and
       none of them is scaled twice */
    var beastBlow = blowMult();
    S.boss.contact *= beastBlow;
    S.boss.bulletDmg *= beastBlow;
    S.bossPending = false;
    S.shake = 22;
    if (G.meta) { G.meta.startBoss(); }
    burst(x, y, 26, S.boss.eye, 220, 0.9, 5);
    if (ui()) ui().showBoss(S.boss.name);
    G.audio.play('boss');
  }

  function bossShootAngle(b, a, speed) {
    S.ebullets.push({
      x: b.x + Math.cos(a) * b.r * 0.7,
      y: b.y + Math.sin(a) * b.r * 0.7,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: 7,
      life: 4.5,
      dmg: b.bulletDmg,
      t: 0,
      color: b.eye
    });
  }

  function startBossAction(b, toP, rage) {
    if (b.action === 'charge') {
      b.state = 'charge';
      b.stateT = 0.72;
      b.dashDX = Math.cos(toP);
      b.dashDY = Math.sin(toP);
      S.shake = Math.min(14, S.shake + 5);
    } else if (b.action === 'ring') {
      var n = b.ringCount;
      var base = b.angle * 0.3;
      for (var i = 0; i < n; i++) {
        bossShootAngle(b, base + (i / n) * TAU, 200 + 60 * (rage - 1) + 70);
      }
      b.state = 'move';
      b.stateT = 0.85 / rage;
      S.shake = Math.min(12, S.shake + 4);
    } else if (b.action === 'spiral') {
      b.state = 'spiral';
      b.stateT = 1.7;
      b.spin = toP;
      b.fireAcc = 0;
    } else if (b.action === 'summon') {
      var count = 3 + Math.round(S.loop);
      for (var k = 0; k < count; k++) {
        var ang = U.rand(TAU);
        var rad = b.r + U.rand(50, 120);
        spawnEnemyAt(b.summon, b.x + Math.cos(ang) * rad, b.y + Math.sin(ang) * rad);
      }
      b.state = 'move';
      b.stateT = 1.1;
    } else {
      b.state = 'move';
      b.stateT = 1.0;
    }
  }

  function updateBoss(dt) {
    var b = S.boss;
    if (!b) { return; }
    var p = S.player;
    if (!p || !p.alive) { return; }

    b.t += dt;
    /* the ground it has carried itself over, counted on the fixed step */
    if (b.px !== undefined) {
      var bdx = b.x - b.px;
      var bdy = b.y - b.py;
      var bd = Math.sqrt(bdx * bdx + bdy * bdy);
      b.gait = (b.gait || 0) + bd;
      b.moving = bd > 0.25;
    }
    b.px = b.x;
    b.py = b.y;
    b.flash = Math.max(0, b.flash - dt * 3.5);
    b.stateT -= dt;

    var rage = (b.hp / b.maxHp) < 0.42 ? 1.45 : 1;
    /* it walks on the ground, so it only ever turns left or right */
    var toP = p.x >= b.x ? 0 : Math.PI;
    var d = U.dist(b.x, b.y, p.x, p.y);

    if (b.state === 'move') {
      b.angle = toP;
      var drive = d > 300 ? 1 : (d < 180 ? -0.5 : 0.12);
      b.x += Math.cos(toP) * b.speed * drive * dt;
      b.y += Math.sin(toP) * b.speed * drive * dt;
      if (b.stateT <= 0) {
        var pickIdx = U.randInt(0, b.patterns.length - 1);
        var pick = b.patterns[pickIdx];
        if (pick === b.lastAction && b.patterns.length > 1) {
          pick = b.patterns[(pickIdx + 1) % b.patterns.length];
        }
        b.lastAction = pick;
        b.action = pick;
        b.state = 'windup';
        b.stateT = pick === 'charge' ? 0.62 : 0.45;
      }
    } else if (b.state === 'windup') {
      b.angle = U.lerp(b.angle, toP, 0.1);
      if (b.stateT <= 0) { startBossAction(b, toP, rage); }
    } else if (b.state === 'charge') {
      b.x += b.dashDX * 620 * rage * dt;
      b.y += b.dashDY * 620 * rage * dt;
      if (Math.random() < dt * 22) { puff(b.x - b.dashDX * b.r * 0.5, b.y - b.dashDY * b.r * 0.5, 2, 1.8); }
      if (Math.random() < dt * 34) { spark(b.x, b.y, b.body, 1, 50); }
      if (b.stateT <= 0) { b.state = 'move'; b.stateT = U.rand(0.55, 1.05) / rage; }
    } else if (b.state === 'spiral') {
      b.spin += dt * 3.6 * rage;
      b.fireAcc = (b.fireAcc || 0) - dt;
      if (b.fireAcc <= 0) {
        b.fireAcc = 0.115;
        bossShootAngle(b, b.spin, 235);
        bossShootAngle(b, b.spin + Math.PI, 235);
        if (rage > 1) {
          bossShootAngle(b, b.spin + Math.PI * 0.5, 235);
          bossShootAngle(b, b.spin - Math.PI * 0.5, 235);
        }
      }
      if (b.stateT <= 0) { b.state = 'move'; b.stateT = 0.7; }
    }

    var margin = b.r + 10;
    var cx = U.clamp(b.x, margin, S.world.w - margin);
    var cy = S.floorY;
    if (cx !== b.x || cy !== b.y) {
      b.x = cx;
      b.y = cy;
      if (b.state === 'charge') {
        b.state = 'move';
        b.stateT = 0.8;
        S.shake = Math.min(16, S.shake + 8);
        burst(b.x, b.y, 8, b.body, 160, 0.5, 4);
      }
    }

    var rr = b.r + p.r;
    if (U.dist2(b.x, b.y, p.x, p.y) < rr * rr) {
      if (hurtPlayer(b.contact * (b.state === 'charge' ? 1.2 : 0.8))) {
        var ka = U.angTo(b.x, b.y, p.x, p.y);
        p.kx += Math.cos(ka) * 330;
        p.ky += Math.sin(ka) * 330;
      }
    }
  }

  function updateEBullets(dt) {
    var p = S.player;
    for (var i = S.ebullets.length - 1; i >= 0; i--) {
      var b = S.ebullets[i];
      b.t += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      var dead = b.life <= 0 || b.x < 0 || b.y < 0 || b.x > S.world.w || b.y > S.world.h;
      if (!dead && p && p.alive) {
        var rr = b.r + p.r;
        if (U.dist2(b.x, b.y, p.x, p.y) < rr * rr) {
          hurtPlayer(b.dmg);
          dead = true;
        }
      }
      if (dead) {
        burst(b.x, b.y, 3, b.color || '#ff8a7a', 90, 0.3, 2.5);
        S.ebullets.splice(i, 1);
      }
    }
  }

  /* ------------------------------------------------------------------ souls */

  function soulValue(base) {
    var st = S.stats;
    var mult = st.soulMult * (Math.random() < st.doubleSoul ? 2 : 1);
    return base * mult;
  }

  function dropSouls(x, y, total, count) {
    if (total <= 0) { return; }
    var n = Math.max(1, Math.min(8, count));
    for (var i = 0; i < n; i++) {
      var a = U.rand(TAU);
      var sp = U.rand(40, 140);
      S.orbs.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: total / n >= 3 ? 4.4 : 3.4,
        val: total / n,
        life: 26,
        seed: U.rand(TAU),
        big: total / n >= 3,
        glow: '#8ef0c0',
        t: 0
      });
    }
  }

  function updateOrbs(dt) {
    var p = S.player;
    if (!p) { return; }
    var mag = S.stats.magnet;
    for (var i = S.orbs.length - 1; i >= 0; i--) {
      var o = S.orbs[i];
      o.t += dt;
      o.life -= dt;
      var dx = p.x - o.x;
      var dy = p.y - o.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
      if (d < mag + 40 && p.alive) {
        var pull = (1 - Math.min(1, d / (mag + 40))) * 2100 + 300;
        o.vx += (dx / d) * pull * dt;
        o.vy += (dy / d) * pull * dt;
      }
      var damp = Math.pow(0.0016, dt);
      o.vx *= damp;
      o.vy *= damp;
      o.x += o.vx * dt;
      o.y += o.vy * dt;

      if (d < 15 && p.alive) {
        S.souls += o.val;
        S.soulsCollected += o.val;
        if (Math.random() < 0.5) { G.audio.play('soul'); }
        spark(o.x, o.y, '#8ef0c0', 2, 70);
        S.orbs.splice(i, 1);
        continue;
      }
      if (o.life <= 0) { S.orbs.splice(i, 1); }
    }
  }

  /* ------------------------------------------------------------------ familiars */

  function updateFamiliars(dt) {
    var want = Math.round(S.stats.familiars);
    while (S.fams.length < want) {
      S.fams.push({ a: U.rand(TAU), cd: U.rand(0.3, 1.0), x: S.player.x, y: S.player.y, r: 7 });
    }
    while (S.fams.length > want) { S.fams.pop(); }
    if (!S.player) { return; }

    for (var i = 0; i < S.fams.length; i++) {
      var f = S.fams[i];
      f.a += dt * 1.5;
      var rad = 74 + i * 10;
      f.x = S.player.x + Math.cos(f.a) * rad;
      f.y = S.player.y + Math.sin(f.a) * rad;
      f.cd -= dt;
      if (f.cd <= 0) {
        var tgt = nearestEnemy(f.x, f.y, 560);
        if (tgt) {
          var famAim = aimPoint(tgt);
          var ang = U.angTo(f.x, f.y, famAim.x, famAim.y);
          S.bullets.push({
            x: f.x, y: f.y,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            life: 0.9,
            r: 2.8,
            dmg: S.stats.damage * 0.55 * blowMult(),
            crit: false,
            pierce: 0,
            explode: 0,
            hit: [],
            hitBoss: false,
            fam: true
          });
          f.cd = 0.95;
          G.audio.play('shoot');
        } else {
          f.cd = 0.4;
        }
      }
    }
  }

  /* ---------------------------------------------------------------- impact */

  /* the world stops for a few frames on a blow: the frame is still drawn, but
     nothing steps, so a hit is felt rather than merely seen */
  function hitStop(seconds) {
    if (seconds > S.hitStop) { S.hitStop = seconds; }
  }

  /* the camera is thrown by a blow and settles back onto him */
  function kick(amount, angle) {
    if (amount > S.kick) { S.kick = amount; }
    if (angle !== undefined) { S.kickA = angle; }
  }

  /* time itself is slowed while something big dies, then comes back */
  function slowmo(scale, seconds) {
    S.slow = Math.min(S.slow, scale);
    S.slowT = Math.max(S.slowT, seconds);
  }

  /* ------------------------------------------------------------------ fx */

  /* blood: thrown out of a wound, falling, and left on the floor where it lands */

  /* blood leaves a wound the way blood does: thrown out along the shot, then
     pulled down, and it stops on the floor. It is never a glow and it never
     hangs where it was spilt. */
  function bloodSpray(x, y, ang, n, power) {
    var pw = power || 1;
    for (var i = 0; i < n; i++) {
      if (S.parts.length > 380) { return; }
      var a = (ang === null || ang === undefined) ? U.rand(TAU) : ang + U.rand(-0.55, 0.55);
      var sp = U.rand(50, 190) * pw;
      var shade = Math.random();
      S.parts.push({
        x: x + U.rand(-4, 4),
        y: y + U.rand(-6, 6),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - U.rand(15, 80) * pw,
        life: U.rand(0.7, 1.5),
        max: 1.5,
        size: U.rand(1.5, 3.2),
        color: shade < 0.4 ? '#8c1320' : (shade < 0.78 ? '#ad1d29' : '#c9303a'),
        drag: 0.05,
        grav: 1150,
        blood: true
      });
    }
  }

  /* a cut that stays open: single drops leaving the wound until it drops */
  function bleedDrip(x, y) {
    if (S.parts.length > 380) { return; }
    S.parts.push({
      x: x, y: y,
      vx: U.rand(-20, 20),
      vy: U.rand(0, 26),
      life: 1.6,
      max: 1.6,
      size: U.rand(1.2, 2.4),
      color: '#7e111d',
      drag: 0.05,
      grav: 1300,
      blood: true
    });
  }

  /* what a drop leaves behind where it lands, lying flat on the ground */
  function addStain(x, y, size) {
    var s = size || 8;
    S.stains.push({
      x: x + U.rand(-5, 5),
      y: y + U.rand(-2, 2),
      r: U.rand(s * 0.4, s * 1.05),
      a: U.rand(0.5, 0.9),
      v: U.randInt(0, 3)
    });
    while (S.stains.length > 220) { S.stains.shift(); }
  }

  /* bone, skull and what was inside it: thrown, then falling, then gone */
  function gore(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      if (S.parts.length > 380) { return; }
      var a = U.rand(TAU);
      var sp = U.rand(90, 300);
      S.parts.push({
        x: x + U.rand(-3, 3),
        y: y + U.rand(-3, 3),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - U.rand(30, 130),
        life: U.rand(0.8, 1.5),
        max: 1.5,
        size: U.rand(2, 4.4),
        color: color,
        drag: 0.06,
        grav: 1300,
        blood: true,
        chip: true
      });
    }
  }

  /* dust kicked up where feet meet the ground: drawn flat, so it reads as
     lying on the ground plane rather than hanging in the air */
  function puff(x, y, n, spread) {
    var lv = S.level;
    if (!lv) { return; }
    var color = lv.groundAlt || lv.ground || '#6b5a3a';
    for (var i = 0; i < n; i++) {
      if (S.parts.length > 340) { return; }
      var a = U.rand(TAU);
      var sp = U.rand(10, 40) * (spread || 1);
      S.parts.push({
        x: x + U.rand(-4, 4),
        y: y + U.rand(-3, 3),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.6,
        life: U.rand(0.3, 0.62),
        max: 0.62,
        size: U.rand(3.5, 7.5),
        color: color,
        drag: 5.5,
        flat: true
      });
    }
  }

  function addDecal(x, y, kind, size) {
    var sp = G.art.decal(kind);
    S.decals.push({
      sp: sp,
      x: x + U.rand(-9, 9),
      y: y + U.rand(-7, 7),
      rot: U.rand(TAU),
      size: size || 40,
      alpha: U.rand(0.4, 0.82)
    });
    while (S.decals.length > 110) { S.decals.shift(); }
  }

  function spark(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      if (S.parts.length > 300) { return; }
      var a = U.rand(TAU);
      var sp = U.rand(speed * 0.3, speed);
      S.parts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: U.rand(0.2, 0.5),
        max: 0.5,
        size: U.rand(1.2, 2.8),
        color: color,
        drag: 3.2,
        glow: true
      });
    }
  }

  function burst(x, y, n, color, speed, life, size) {
    for (var i = 0; i < n; i++) {
      if (S.parts.length > 340) { return; }
      var a = U.rand(TAU);
      var sp = U.rand(speed * 0.35, speed);
      S.parts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: U.rand(life * 0.5, life),
        max: life,
        size: U.rand((size || 2.4) * 0.6, (size || 2.4) * 1.4),
        color: color,
        drag: U.rand(1.6, 3.4),
        glow: true
      });
    }
  }

  function updateParticles(dt) {
    for (var i = S.parts.length - 1; i >= 0; i--) {
      var q = S.parts[i];
      q.life -= dt;
      if (q.life <= 0) { S.parts.splice(i, 1); continue; }
      var damp = Math.pow(0.02, dt * q.drag);
      q.vx *= damp;
      q.vy *= damp;
      /* anything heavy enough to fall is pulled down at its own rate */
      if (q.grav) { q.vy += q.grav * dt; }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      /* what falls comes to rest on the floor: blood stays there as a stain, and
         a chip of bone or brain is simply gone */
      if ((q.blood || q.chip) && q.y >= S.floorY) {
        if (q.blood && !q.chip && Math.random() < 0.34) {
          addStain(q.x, S.floorY, q.size * 1.7);
        }
        S.parts.splice(i, 1);
      }
    }
  }

  function addText(x, y, txt, color, size) {
    if (S.texts.length > 26) { return; }
    // Separate simultaneous hit labels before they start drifting.
    for (var i = 0; i < S.texts.length; i++) {
      var other = S.texts[i];
      if (Math.abs(other.x - x) < 70 && Math.abs(other.y - y) < 16) {
        y = other.y - 17;
        i = -1;
      }
    }
    S.texts.push({ x: x, y: y, txt: txt, color: color, size: size || 12, life: 0.85, max: 0.85 });
  }

  function updateTexts(dt) {
    for (var i = S.texts.length - 1; i >= 0; i--) {
      var t = S.texts[i];
      t.life -= dt;
      t.y -= dt * 26;
      if (t.life <= 0) { S.texts.splice(i, 1); }
    }
  }

  /* ------------------------------------------------------------------ drawing */

  function updateMotes(dt) {
    if (!S.motes.length) { return; }
    var kind = S.level ? S.level.moteKind : 'firefly';
    for (var i = 0; i < S.motes.length; i++) {
      var m = S.motes[i];
      if (kind === 'snow') {
        m.y += (m.vy * 4 + 0.055) * dt;
        m.x += (m.vx + 0.02) * dt;
      } else if (kind === 'dust') {
        m.x += (m.vx + 0.05) * dt;
        m.y += (m.vy - 0.006) * dt;
      } else if (kind === 'pollen') {
        m.x += (m.vx + 0.012) * dt;
        m.y += (m.vy + Math.sin(S.t * m.sp + m.ph) * 0.02) * dt;
      } else {
        m.x += (m.vx + Math.sin(S.t * m.sp + m.ph) * 0.02) * dt;
        m.y += (m.vy + Math.cos(S.t * m.sp * 0.8 + m.ph) * 0.02) * dt;
      }
      if (m.x < -0.05) { m.x += 1.1; }
      if (m.x > 1.05) { m.x -= 1.1; }
      if (m.y < -0.05) { m.y += 1.1; }
      if (m.y > 1.05) { m.y -= 1.1; }
    }
  }

  function drawAtmosphere(ctx) {
    var lv = S.level;
    if (!lv) { return; }
    var color = lv.moteColor;

    /* drifting atmosphere */
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < S.motes.length; i++) {
      var m = S.motes[i];
      var x = m.x * S.vw;
      var y = m.y * S.vh;
      var pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(S.t * m.sp * 2 + m.ph));
      var rad = m.r * 5;
      ctx.globalAlpha = 0.5 * pulse;
      ctx.drawImage(U.glow(color), x - rad, y - rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* heavy fog wash, only over the air: laid over the whole frame it washed the
       ground the feet stand on the same green as the sky */
    var fogFloor = Math.round(S.vh * 0.8);
    ctx.globalAlpha = lv.fogAlpha * 0.32;
    ctx.fillStyle = lv.fog;
    ctx.fillRect(0, 0, S.vw, fogFloor);
    ctx.globalAlpha = 1;

    /* the far end of the ground dissolves into the land's haze */
    var haze = ctx.createLinearGradient(0, 0, 0, S.vh * 0.42);
    haze.addColorStop(0, U.rgba(lv.fog, 0.34));
    haze.addColorStop(0.55, U.rgba(lv.fog, 0.1));
    haze.addColorStop(1, U.rgba(lv.fog, 0));
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, S.vw, S.vh * 0.42);

    /* the ground runs off into the dark further away */
    if (!S.farHaze || S.farH !== S.vh || S.farFog !== lv.fog) {
      S.farFog = lv.fog;
      S.farH = S.vh;
      var fg = ctx.createLinearGradient(0, 0, 0, S.vh * 0.6);
      fg.addColorStop(0, U.rgba(lv.fog, 0.72));
      fg.addColorStop(1, U.rgba(lv.fog, 0));
      S.farHaze = fg;
    }
    ctx.fillStyle = S.farHaze;
    ctx.fillRect(0, 0, S.vw, S.vh * 0.6);

    /* screen edges sit in shadow */
    if (!S.vig || S.vigW !== S.vw || S.vigH !== S.vh) {
      S.vigW = S.vw;
      S.vigH = S.vh;
      var g = ctx.createRadialGradient(
        S.vw / 2, S.vh / 2, Math.min(S.vw, S.vh) * 0.32,
        S.vw / 2, S.vh / 2, Math.max(S.vw, S.vh) * 0.78
      );
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.42)');
      S.vig = g;
    }
    ctx.fillStyle = S.vig;
    ctx.fillRect(0, 0, S.vw, S.vh);

    /* hurt vignette */
    if (S.player && S.player.hurtFlash > 0) {
      ctx.globalAlpha = Math.min(0.6, S.player.hurtFlash);
      ctx.fillStyle = '#e4515f';
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(0, 0, S.vw, S.vh);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
  }

  function drawBullets(ctx) {
    var v = G.view;
    var z = v.zoom || 1;
    ctx.globalCompositeOperation = 'lighter';
    var i;
    for (i = 0; i < S.bullets.length; i++) {
      var b = S.bullets[i];
      var bx = v.sx(b.x);
      /* the shot is drawn exactly where it is: it already leaves at barrel
         height, so nothing lifts it off the gun */
      var by = v.sy(b.y);
      var len = 16 * z;
      var nx = b.vx;
      var ny = b.vy * v.ys;
      var nl = Math.sqrt(nx * nx + ny * ny) || 1;
      var col = b.spectral ? '70,202,255,' : b.fam ? '180,220,255,' : '200,255,225,';
      ctx.strokeStyle = 'rgba(' + col + '0.26)';
      ctx.lineWidth = (b.crit ? 7.5 : 6.5) * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - (nx / nl) * len, by - (ny / nl) * len);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(' + col + '0.95)';
      ctx.lineWidth = (b.crit ? 3 : 2) * z;
      ctx.beginPath();
      ctx.moveTo(bx - (nx / nl) * len * 0.8, by - (ny / nl) * len * 0.8);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.globalAlpha = 0.5;
      ctx.drawImage(U.glow(b.fam ? '#bfe6ff' : '#d8ffe8'), bx - 14 * z, by - 14 * z, 28 * z, 28 * z);
      ctx.globalAlpha = 1;
    }
    for (i = 0; i < S.ebullets.length; i++) {
      var e = S.ebullets[i];
      var ex = v.sx(e.x);
      var ey = v.sy(e.y);
      ctx.globalAlpha = 0.5;
      ctx.drawImage(U.glow(e.color || '#ff8a7a'), ex - 22 * z, ey - 22 * z, 44 * z, 44 * z);
      ctx.globalAlpha = 1;
      ctx.fillStyle = e.color || '#ffb3a0';
      ctx.beginPath();
      ctx.arc(ex, ey, e.r * z, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawParticles(ctx) {
    var v = G.view;
    var i;
    /* dust lies on the ground: squashed by the projection and never glowing */
    for (i = 0; i < S.parts.length; i++) {
      var d = S.parts[i];
      if (!d.flat) { continue; }
      var da = Math.max(0, d.life / d.max);
      ctx.globalAlpha = da * 0.34;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(v.sx(d.x), v.sy(d.y) - 1,
        d.size * S.zoom * (1.5 - da * 0.5), d.size * S.zoom * v.ys * (1 - da * 0.3), 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* blood is matte and thrown, not lit: each drop is a short streak along the
       way it is falling */
    for (i = 0; i < S.parts.length; i++) {
      var bl = S.parts[i];
      if (!bl.blood && !bl.chip) { continue; }
      var ba = Math.max(0, bl.life / bl.max);
      var bs = Math.sqrt(bl.vx * bl.vx + bl.vy * bl.vy);
      var ux = bs > 1 ? bl.vx / bs : 0;
      var uy = bs > 1 ? bl.vy / bs : 1;
      var reach = Math.min(16, bs * 0.026);
      var bx = v.sx(bl.x);
      var by = v.sy(bl.y);
      ctx.globalAlpha = Math.min(1, 0.4 + ba * 0.7);
      ctx.strokeStyle = bl.color;
      ctx.lineWidth = Math.max(1, bl.size * S.zoom * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - ux * reach * S.zoom, by - uy * reach * S.zoom);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < S.parts.length; i++) {
      var q = S.parts[i];
      if (q.flat || q.blood || q.chip) { continue; }
      var a = Math.max(0, q.life / q.max);
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(v.sx(q.x), v.sy(q.y) - 8, q.size * S.zoom * (0.4 + a * 0.8), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawTexts(ctx) {
    var v = G.view;
    var z = v.zoom || 1;
    ctx.textAlign = 'center';
    for (var i = 0; i < S.texts.length; i++) {
      var t = S.texts[i];
      var a = Math.min(1, t.life / t.max * 1.6);
      ctx.globalAlpha = a;
      ctx.fillStyle = t.color;
      ctx.font = '700 ' + (t.size * z) + 'px "Avenir Next", system-ui, sans-serif';
      var label = String(t.txt);
      var margin = ctx.measureText(label).width / 2 + 5;
      var y = v.sy(t.y) - 26 * z;
      // Fade high labels before they cross the health and pause controls.
      ctx.globalAlpha *= U.clamp((y - 84) / 28, 0, 1);
      var controls = y > S.vh - 200 ? 86 : 0;
      var x = U.clamp(v.sx(t.x), margin, S.vw - margin - controls);
      ctx.strokeStyle = '#041014';
      ctx.lineWidth = 3;
      ctx.strokeText(label, x, y);
      ctx.fillText(label, x, y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawFamiliars(ctx) {
    var v = G.view;
    var z = v.zoom || 1;
    for (var i = 0; i < S.fams.length; i++) {
      var f = S.fams[i];
      var fx = v.sx(f.x);
      var fy = v.sy(f.y) - 24 * z;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.65;
      ctx.drawImage(U.glow('#bfe6ff'), fx - 22 * z, fy - 22 * z, 44 * z, 44 * z);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#eaf9ff';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.6 * z, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  /* one low-res light map multiplied over the world: torchlight, souls, fire */
  function drawLighting(ctx) {
    var lv = S.level;
    if (!lv) { return; }

    if (!S.light) {
      S.light = document.createElement('canvas');
      S.lctx = S.light.getContext('2d');
    }
    var s = S.lightScale;
    var lw = Math.max(2, Math.ceil(S.vw * s));
    var lh = Math.max(2, Math.ceil(S.vh * s));
    if (S.light.width !== lw || S.light.height !== lh) {
      S.light.width = lw;
      S.light.height = lh;
    }
    var lc = S.lctx;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'source-over';
    lc.fillStyle = lv.ambient || '#8a9a90';
    lc.fillRect(0, 0, lw, lh);
    lc.globalCompositeOperation = 'lighter';

    function add(x, y, radius, color, alpha) {
      var gx = (x - S.cam.x) * S.zoom * s;
      var gy = (y - S.cam.y) * S.zoom * s;
      var gr = radius * S.zoom * s;
      if (gx < -gr || gy < -gr || gx > lw + gr || gy > lh + gr) { return; }
      var g = lc.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, U.rgba(color, alpha));
      g.addColorStop(0.45, U.rgba(color, alpha * 0.52));
      g.addColorStop(0.76, U.rgba(color, alpha * 0.16));
      g.addColorStop(1, U.rgba(color, 0));
      lc.fillStyle = g;
      lc.beginPath();
      lc.arc(gx, gy, gr, 0, TAU);
      lc.fill();
    }

    var torch = lv.torch || { color: '#ffd9a0', radius: 300, alpha: 0.9 };
    var flick = 0.94 + Math.sin(S.t * 9.3) * 0.03 + Math.sin(S.t * 21.7) * 0.025;

    if (S.player && S.player.alive) {
      add(S.player.x, S.player.y - 26, 132, '#b6eaff', 0.72);
      add(S.player.x, S.player.y, torch.radius * flick, torch.color, torch.alpha);
      if (S.player.muzzle > 0) {
        var mx = S.player.x + Math.cos(S.player.aim) * 24;
        var my = S.player.y + Math.sin(S.player.aim) * 24;
        add(mx, my, 210, '#ffeab6', Math.min(0.95, S.player.muzzle * 9));
      }
    } else {
      /* the title screen gets moonlight instead of a lantern */
      add(S.cam.x + S.vw / 2, S.cam.y + (S.vh / YS) * 0.42,
        Math.max(S.vw, S.vh) * 0.62, '#cfe6ff', 0.5);
    }

    var orbLimit = Math.min(S.orbs.length, 16);
    for (var i = 0; i < orbLimit; i++) {
      add(S.orbs[i].x, S.orbs[i].y, 64, '#8ef0c0', 0.55);
    }

    // Lift nearby silhouettes against the dark floor without lighting the sky.
    for (var j = 0; j < S.enemies.length; j++) {
      var enemy = S.enemies[j];
      add(enemy.x, enemy.y - 20, 72, '#ffe4d5', enemy.wt > 0 ? 0.8 : 0.28);
    }
    if (S.boss) { add(S.boss.x, S.boss.y, S.boss.r * 3.2, S.boss.eye, 0.5); }

    var shotLimit = Math.min(S.ebullets.length, 12);
    for (var k = 0; k < shotLimit; k++) {
      add(S.ebullets[k].x, S.ebullets[k].y, 58, S.ebullets[k].color || '#ff8a7a', 0.42);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(S.light, 0, 0, lw, lh, 0, 0, S.vw, S.vh);
    ctx.restore();
  }

  function drawWarnings(ctx) {
    var p = S.player;
    if (!p || !p.alive) { return; }
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (!(e.wt > 0)) { continue; }
      var x = G.view.sx(e.x), y = G.view.sy(e.y) - (e.fly ? 36 : 62) * S.zoom;
      var ready = !p.dashCd && inDodgeWindow(e, p);
      ctx.fillStyle = '#130a09';
      ctx.strokeStyle = ready ? '#fff1aa' : '#ff6745';
      ctx.lineWidth = ready ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.textAlign = 'center';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('!', x, y + 5);
    }
  }

  function drawDepth(ctx) {
    var w = S.vw, h = S.vh, floor = (S.floorY - S.cam.y) * S.zoom;
    ctx.save();
    if (S.level && S.level.id === 'woods') {
      // Soft diagonal moonbeams drift behind actors, anchored to the distant trees.
      var drift = Math.sin(S.t * 0.25) * 0.025 - S.cam.x * 0.00006;
      ctx.save();
      ctx.transform(1, 0, -0.46, 1, w * drift, 0);
      var shafts = ctx.createLinearGradient(0, 0, w, 0);
      var clear = 'rgba(147,222,255,0)';
      shafts.addColorStop(0.28, clear);
      shafts.addColorStop(0.43, 'rgba(147,222,255,.09)');
      shafts.addColorStop(0.47, clear);
      shafts.addColorStop(0.5, 'rgba(147,222,255,.14)');
      shafts.addColorStop(0.63, clear);
      shafts.addColorStop(0.77, 'rgba(147,222,255,.09)');
      shafts.addColorStop(0.81, clear);
      ctx.fillStyle = shafts;
      ctx.fillRect(0, 0, w, floor);
      ctx.restore();
    }
    var soil = ctx.createLinearGradient(0, floor - 12, 0, Math.max(floor + 1, h));
    soil.addColorStop(0, 'rgba(3,10,16,0)');
    soil.addColorStop(0.45, 'rgba(3,10,16,.47)');
    soil.addColorStop(1, 'rgba(2,7,12,.95)');
    ctx.fillStyle = soil;
    ctx.fillRect(0, floor - 12, w, h);
    ctx.restore();
  }

  function render() {
    var ctx = S.ctx;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.clearRect(0, 0, S.vw, S.vh);

    var lv = S.level;
    ctx.fillStyle = lv ? lv.sky[0] : '#050c08';
    ctx.fillRect(0, 0, S.vw, S.vh);

    var sx = Math.cos(S.kickA) * S.kick;
    var sy = Math.sin(S.kickA) * S.kick;
    if (S.shake > 0.2) {
      sx += U.rand(-S.shake, S.shake) * 0.5;
      sy += U.rand(-S.shake, S.shake) * 0.5;
    }

    ctx.save();
    if (sx !== 0 || sy !== 0) { ctx.translate(sx, sy); }

    /* the land behind the fight: sky, distance, the floor, the near mass */
    G.backdrop.draw(ctx, S);
    drawDepth(ctx);
    drawCanopyLight(ctx);

    /* everything that has already bled here, lying on the floor */
    for (var d = 0; d < S.decals.length; d++) {
      var dc = S.decals[d];
      ctx.save();
      ctx.globalAlpha = dc.alpha;
      ctx.translate((dc.x - S.cam.x) * S.zoom, (dc.y - S.cam.y) * S.zoom);
      ctx.rotate(dc.rot * 0.25);
      ctx.drawImage(dc.sp.cv,
        -dc.size * 0.4 * S.zoom, -dc.size * 0.17 * S.zoom,
        dc.size * 0.8 * S.zoom, dc.size * 0.34 * S.zoom);
      ctx.restore();
    }

    /* what the blood left on the ground where it landed: a painted splash,
       squashed onto the floor so it lies there instead of facing the camera */
    for (var g = 0; g < S.stains.length; g++) {
      var sn = S.stains[g];
      var spr = G.art.stain(sn.v);
      var sw = sn.r * 2.4 * S.zoom;
      ctx.globalAlpha = sn.a;
      ctx.drawImage(spr.cv,
        (sn.x - S.cam.x) * S.zoom - sw / 2,
        (sn.y - S.cam.y) * S.zoom - sw * 0.2,
        sw, sw * 0.4);
    }
    ctx.globalAlpha = 1;

    /* what stands on the ground */
    G.view.x = S.cam.x;
    G.view.y = S.cam.y;
    G.view.refY = (S.player && S.player.alive)
      ? S.player.y
      : S.cam.y + (S.vh / YS) * 0.62;

    var i;
    for (i = 0; i < S.orbs.length; i++) { G.art.drawSoul(ctx, S.orbs[i], S.t); }

    /* in a side view everyone stands on the same line, so the order is: what
       flies, then what walks, and the hunter last so he is never lost behind
       the horde */
    drawEcho(ctx);
    var cast = [];
    for (i = 0; i < S.enemies.length; i++) { cast.push(S.enemies[i]); }
    if (S.boss) { cast.push(S.boss); }
    if (S.player && S.player.alive) { cast.push(S.player); }
    cast.sort(function (a, b) {
      if (a === S.player) { return 1; }
      if (b === S.player) { return -1; }
      var fa = a.fly ? 0 : 1;
      var fb = b.fly ? 0 : 1;
      if (fa !== fb) { return fa - fb; }
      return a.x - b.x;
    });
    for (i = 0; i < cast.length; i++) {
      var who = cast[i];
      if (who === S.boss) { G.art.drawBoss(ctx, who, S.t); }
      else if (who === S.player) { G.art.drawHunter(ctx, who, S.t); }
      else { G.art.drawEnemy(ctx, who); }
    }

    drawFamiliars(ctx);
    drawBullets(ctx);
    drawParticles(ctx);


    /* the dark foreground the camera looks through */
    G.backdrop.drawFront(ctx, S);

    ctx.restore();

    drawLighting(ctx);
    drawAtmosphere(ctx);
    ctx.save();
    drawWarnings(ctx);
    drawTexts(ctx);
    ctx.restore();
    G.input.drawSticks(ctx);

    if (ui()) { ui().sync(S); }
  }

  /* ------------------------------------------------------------------ loop */

  var lastTs = 0;
  var acc = 0;

  function frame(ts) {
    var dt = lastTs ? (ts - lastTs) / 1000 : STEP;
    lastTs = ts;
    if (dt > 0.25) { dt = 0.25; }

    // The title illustration is opaque. Avoid drawing a hidden world at 60 Hz.
    if (S.state === 'title' && document.querySelector('#scr-title:not(.hidden)')) {
      return;
    }
    updateMotes(dt);
    S.kick *= Math.pow(0.0001, dt);
    /* when time has been slowed by a death, it climbs back to full speed, in any
       state at all, so a slow death never leaks into the menus */
    if (S.slowT > 0) {
      S.slowT -= dt;
      if (S.slowT <= 0) { S.slow = 1; }
      else { S.slow = U.approach(S.slow, 1, dt * 1.1); }
    }
    /* an impact stops the world for a breath: the frame is still drawn and the
       fight is not stepped, so a blow lands with weight */
    if (S.hitStop > 0) {
      S.hitStop = Math.max(0, S.hitStop - dt);
      render();
      return;
    }
    acc += dt * S.slow;
    var guard = 0;
    while (acc >= STEP && guard < 5) {
      if (S.state === 'playing' || S.state === 'dying' || S.state === 'clearing') {
        update(STEP);
      } else {
        S.t += STEP;
        S.shake = Math.max(0, S.shake - STEP * 40);
        updateParticles(STEP);
        updateTexts(STEP);
      }
      acc -= STEP;
      guard++;
    }
    if (guard >= 5) { acc = 0; }

    render();
  }

  G.gameState = S;
  G.game = {
    init: init,
    frame: frame,
    rebuildGround: rebuildGround,
    startRun: startRun,
    loadLevel: loadLevel,
    nextLevel: nextLevel,
    continueDeeper: continueDeeper,
    pause: pause,
    resume: resume,
    abandon: abandon,
    openShop: openShop,
    closeShop: closeShop,
    buy: buy,
    dash: dash,
    goTitle: function () { abandon(); }
  };
})(window.G);
