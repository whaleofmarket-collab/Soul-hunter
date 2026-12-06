/* Soul Harvest — entity factories. The artwork lives in src/rig.js and src/art.js. */
(function (G) {
  'use strict';

  var U = G.util;
  var TAU = U.TAU;

  /* the rig's own dimensions for a creature, so a hitbox always matches what is
     actually painted: how tall the body rises above the line it stands on, and
     how wide it is */
  function spriteSize(id) {
    try {
      var sheet = G.rig ? G.rig.actor(id) : null;
      var sp = sheet ? sheet[0] : null;
      if (sp) {
        return { top: Math.max(10, sp.h - sp.oy), half: sp.w * 0.5 };
      }
    } catch (err) { /* the rig could not paint it */ }
    var d = (id && G.ENEMY_TYPES && G.ENEMY_TYPES[id]) || { r: 15 };
    return { top: Math.max(16, d.r * 3.2), half: d.r * 1.4 };
  }

  /* ============================================================ player */

  function mkPlayer(x, y) {
    return {
      x: x,
      y: y,
      hp: 100,
      shield: 0,
      shieldWait: 0,
      maxShield: 0,
      aim: -Math.PI / 2,
      bodyAngle: -Math.PI / 2,
      fireTimer: 0,
      muzzle: 0,
      kx: 0,
      ky: 0,
      walk: 0,
      dashCd: 0,
      dashTime: 0,
      dashDX: 1,
      dashDY: 0,
      invuln: 0,
      vy: 0,
      onGround: true,
      landT: 0,
      turnT: 0,
      faceDir: 1,
      r: 13,
      alive: true,
      hurtFlash: 0
    };
  }

  /* ============================================================ enemies */

  function mkEnemy(typeKey, x, y, o) {
    o = o || {};
    var d = G.ENEMY_TYPES[typeKey];
    var hp = d.hp * (o.hp || 1);
    /* where its body really is, taken from the rig's own sprite: the aim, the
       wound and what a shot hits all sit on the body, never at the boots */
    var size = spriteSize(typeKey);
    return {
      id: o.id || 0,
      type: typeKey,
      kind: d.kind,
      fly: !!d.fly,
      name: d.name,
      top: size.top,
      half: size.half,
      quad: d.kind === 'wolf' || d.kind === 'boar' || d.kind === 'bird',
      face: 1,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      kx: 0,
      ky: 0,
      hp: hp,
      maxHp: hp,
      r: d.r,
      speed: d.speed * U.rand(0.92, 1.12),
      touch: d.touch * (o.dmg || 1),
      souls: d.souls,
      mass: d.mass,
      body: d.body,
      dark: d.dark,
      eye: d.eye,
      t: U.rand(10),
      phase: U.rand(TAU),
      angle: U.rand(TAU),
      slow: 0,
      slowT: 0,
      burnT: 0,
      burnDps: 0,
      hitFlash: 0,
      /* the attack cycle: wind up, land it, recover */
      wt: 0,
      ct: U.rand(0.3, 1.1),
      turnT: 0,
      state: 'idle',
      stateT: U.rand(0.4, 1.2),
      dashDX: 0,
      dashDY: 0,
      dead: false
    };
  }

  /* ============================================================ boss */

  function mkBoss(key, x, y, scale) {
    var d = G.BOSSES[key];
    var s = scale || 1;
    var size = spriteSize('boss:' + key);
    return {
      key: key,
      name: d.name,
      top: size.top,
      half: size.half,
      quad: key === 'tuskfather',
      face: 1,
      x: x,
      y: y,
      r: d.radius,
      hp: d.hp * s,
      maxHp: d.hp * s,
      speed: d.speed,
      contact: d.contact * Math.min(1.9, s * 0.8 + 0.2),
      souls: Math.round(d.souls * (1 + (s - 1) * 0.6)),
      body: d.body,
      dark: d.dark,
      eye: d.eye,
      patterns: d.patterns.slice(),
      summon: d.summon,
      ringCount: d.ringCount,
      bulletDmg: d.bulletDmg * Math.min(2, s * 0.85 + 0.15),
      state: 'move',
      stateT: 1.2,
      action: null,
      lastAction: null,
      t: 0,
      angle: -Math.PI / 2,
      spin: 0,
      flash: 0,
      fired: 0,
      fireAcc: 0,
      dashDX: 0,
      dashDY: 0,
      dead: false
    };
  }

  G.mkPlayer = mkPlayer;
  G.mkEnemy = mkEnemy;
  G.mkBoss = mkBoss;
})(window.G);
