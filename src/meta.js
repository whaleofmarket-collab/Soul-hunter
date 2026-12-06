/* Soul Harvest — the director's layer.
   Everything that makes a run feel like a run and not a loop of kills lives here:
   a combo that rewards keeping the kills coming, streak callouts for the big
   moments, challenges the player is set at the start of each land, achievements
   kept on the device, and wave modifiers that change how a land plays each time.
   The combat code only reports what happened (a kill, a hit, a headshot, damage
   taken, a land cleared); this module decides what it is worth and says so.
   Nothing here draws or moves anything in the world, so it can be read on its own. */
(function (G) {
  'use strict';

  var U = G.util;

  /* ============================================================ combo */

  /* A combo is kills in quick succession. Each kill adds to it, the window for
     the next kill is a few seconds, and the multiplier rises with the count in
     steps. Taking damage breaks it, so the combo is a reward for skilled play. */
  var COMBO_WINDOW = 3.2;
  var COMBO_TIERS = [
    { at: 0, mult: 1, name: '' },
    { at: 5, mult: 1.5, name: 'COMBO' },
    { at: 12, mult: 2, name: 'FRENZY' },
    { at: 22, mult: 3, name: 'RAMPAGE' },
    { at: 35, mult: 4, name: 'UNSTOPPABLE' },
    { at: 55, mult: 5, name: 'HARVEST' }
  ];

  var combo = { count: 0, timer: 0, best: 0, tier: 0 };

  function comboMult() {
    var m = 1;
    for (var i = 0; i < COMBO_TIERS.length; i++) {
      if (combo.count >= COMBO_TIERS[i].at) { m = COMBO_TIERS[i].mult; }
    }
    return m;
  }

  function comboTier() {
    var t = 0;
    for (var i = 0; i < COMBO_TIERS.length; i++) {
      if (combo.count >= COMBO_TIERS[i].at) { t = i; }
    }
    return t;
  }

  /* a kill extends the combo; returns the multiplier the kill is worth now */
  function noteKill() {
    combo.count++;
    combo.timer = COMBO_WINDOW;
    if (combo.count > combo.best) { combo.best = combo.count; }
    var t = comboTier();
    var announce = null;
    if (t > combo.tier) {
      combo.tier = t;
      announce = COMBO_TIERS[t].name;
    }
    return { mult: comboMult(), announce: announce, count: combo.count };
  }

  /* the player was hurt: the combo is broken, the best of it is kept */
  function breakCombo() {
    combo.count = 0;
    combo.timer = 0;
    combo.tier = 0;
  }

  /* run once a frame: the window only stays open while kills keep coming */
  function tickCombo(dt) {
    if (combo.count <= 0) { return; }
    combo.timer -= dt;
    if (combo.timer <= 0) { breakCombo(); }
  }

  /* ============================================================ streaks */

  /* the callouts that mark a fight going well: the first headshot, a head
     streak, a kill with nothing between it and the last, a boss down clean */
  var streak = { heads: 0, clean: 0, lastKillAt: -10 };

  function noteHeadshot() {
    streak.heads++;
    if (streak.heads === 1) { return 'FIRST HEAD'; }
    if (streak.heads === 5) { return 'HEAD HUNTER'; }
    if (streak.heads === 10) { return 'BUTCHER'; }
    return null;
  }

  function noteBodyHit() {
    /* a body shot between head shots breaks a head streak, as it should */
    streak.heads = 0;
  }

  /* ============================================================ challenges */

  /* Each land sets three challenges at its start. They are simple to read and
     they ask for different things, so the player has a reason to play the
     land a second way. Completing one pays souls and is announced once. */
  var CHALLENGE_POOL = [
    { id: 'kills', text: 'Harvest {n} the dead', make: function () { return { need: 24 + Math.floor(Math.random() * 16) }; }, metric: 'kills', reward: 40 },
    { id: 'heads', text: 'Take {n} headshots', make: function () { return { need: 3 + Math.floor(Math.random() * 4) }; }, metric: 'heads', reward: 35 },
    { id: 'combo', text: 'Reach a {n} combo', make: function () { return { need: 12 + Math.floor(Math.random() * 10) }; }, metric: 'combo', reward: 45 },
    { id: 'untouched', text: 'Make {n} kills without taking a hit', make: function () { return { need: 10 + Math.floor(Math.random() * 8) }; }, metric: 'clean', reward: 50 },
    { id: 'dash', text: 'Dash through {n} enemies', make: function () { return { need: 4 + Math.floor(Math.random() * 4) }; }, metric: 'dashes', reward: 30 },
    { id: 'boss', text: 'Bring the boss down without a hit', make: function () { return { need: 1 }; }, metric: 'bossclean', reward: 80 }
  ];

  var challenges = [];
  var progress = { kills: 0, heads: 0, combo: 0, clean: 0, dashes: 0, bossclean: 0, hitThisBoss: false };

  function pickChallenges(depth) {
    var pool = CHALLENGE_POOL.slice();
    var pick = [];
    /* the boss challenge is always one of them, so the fight at the end of a
       land is never only a fight */
    var bossIdx = -1;
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].id === 'boss') { bossIdx = i; }
    }
    if (bossIdx >= 0) { pick.push(pool.splice(bossIdx, 1)[0]); }
    while (pick.length < 3 && pool.length) {
      var j = Math.floor(Math.random() * pool.length);
      pick.push(pool.splice(j, 1)[0]);
    }
    challenges = [];
    for (var k = 0; k < pick.length; k++) {
      var spec = pick[k].make();
      challenges.push({
        id: pick[k].id,
        text: pick[k].text.replace('{n}', String(spec.need)),
        need: spec.need,
        metric: pick[k].metric,
        reward: pick[k].reward,
        done: false
      });
    }
    progress = { kills: 0, heads: 0, combo: 0, clean: 0, dashes: 0, bossclean: 0, hitThisBoss: false };
    return challenges;
  }


  /* ticks a challenge's counter and returns the ones it has just completed */
  function advance(metric, amount) {
    var done = [];
    for (var i = 0; i < challenges.length; i++) {
      var c = challenges[i];
      if (c.done || c.metric !== metric) { continue; }
      var have = progress[metric] || 0;
      if (have >= c.need) {
        c.done = true;
        done.push(c);
      }
    }
    return done;
  }

  /* the metric tracking, called from the combat hooks */
  function track(metric, value) {
    if (metric === 'combo') {
      progress.combo = Math.max(progress.combo, value);
    } else if (metric === 'clean') {
      progress.clean = streak.clean;
    } else if (metric === 'bossclean') {
      if (!progress.hitThisBoss) { progress.bossclean = 1; }
    } else {
      progress[metric] = (progress[metric] || 0) + (value || 1);
    }
    return advance(metric);
  }

  /* ============================================================ achievements */

  /* achievements are things a person can be proud of across many runs; they are
     kept on the device with the best score and never reset by a new run */
  var ACHIEVEMENTS = [
    { id: 'first_blood', name: 'First Blood', desc: 'Harvest your first soul', test: function (s) { return s.kills >= 1; } },
    { id: 'marksman', name: 'Marksman', desc: '100 headshots in total', test: function (s) { return s.heads >= 100; } },
    { id: 'harvester', name: 'Harvester', desc: '1,000 kills in total', test: function (s) { return s.kills >= 1000; } },
    { id: 'frenzy', name: 'Frenzy', desc: 'Reach a 22 combo', test: function (s) { return s.bestCombo >= 22; } },
    { id: 'untouchable', name: 'Untouchable', desc: 'Clear a land without taking a hit', test: function (s) { return s.cleanLands >= 1; } },
    { id: 'warden_down', name: 'Root Breaker', desc: 'Defeat the Rotwood Warden', test: function (s) { return s.boss.warden >= 1; } },
    { id: 'boar_down', name: 'Tusk Breaker', desc: 'Defeat the Tuskfather', test: function (s) { return s.boss.tuskfather >= 1; } },
    { id: 'reaper_down', name: 'Scythe Breaker', desc: 'Defeat the Dune Reaper', test: function (s) { return s.boss.dunereaper >= 1; } },
    { id: 'titan_down', name: 'Ice Breaker', desc: 'Defeat the Frostbound Titan', test: function (s) { return s.boss.titan >= 1; } },
    { id: 'deeper', name: 'Deeper', desc: 'Go a full cycle past the fourth land', test: function (s) { return s.cycles >= 1; } },
    { id: 'challenger', name: 'Challenger', desc: 'Complete 10 challenges', test: function (s) { return s.challenges >= 10; } }
  ];

  var STORE_KEY = 'meta';
  var lifetime = U.store.get(STORE_KEY, null) || {
    kills: 0, heads: 0, bestCombo: 0, cleanLands: 0, cycles: 0, challenges: 0,
    boss: { warden: 0, tuskfather: 0, dunereaper: 0, titan: 0 },
    unlocked: {}
  };
  if (!lifetime.boss) { lifetime.boss = { warden: 0, tuskfather: 0, dunereaper: 0, titan: 0 }; }
  if (!lifetime.unlocked) { lifetime.unlocked = {}; }

  var runClean = true;
  var pendingUnlocks = [];

  function save() { U.store.set(STORE_KEY, lifetime); }

  /* checks every achievement against the lifetime record, and queues the new ones */
  function checkAchievements() {
    var fresh = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      if (lifetime.unlocked[a.id]) { continue; }
      if (a.test(lifetime)) {
        lifetime.unlocked[a.id] = Date.now();
        fresh.push(a);
      }
    }
    if (fresh.length) {
      for (var k = 0; k < fresh.length; k++) { pendingUnlocks.push(fresh[k]); }
      save();
    }
    return fresh;
  }

  /* the player reads the queued unlocks one at a time, so none is missed */
  function nextUnlock() {
    return pendingUnlocks.length ? pendingUnlocks.shift() : null;
  }

  function noteKillLife() {
    lifetime.kills++;
    checkAchievements();
  }

  function noteHeadLife() {
    lifetime.heads++;
    checkAchievements();
  }

  function noteComboLife(c) {
    if (c > lifetime.bestCombo) {
      lifetime.bestCombo = c;
      checkAchievements();
    }
  }

  function noteBossLife(key) {
    if (lifetime.boss[key] !== undefined) {
      lifetime.boss[key]++;
      checkAchievements();
    }
  }

  function noteLandClear(hadHit) {
    if (!hadHit) {
      lifetime.cleanLands++;
      checkAchievements();
    }
  }

  function noteChallengeLife() {
    lifetime.challenges++;
    checkAchievements();
  }

  function noteCycle() {
    lifetime.cycles++;
    checkAchievements();
  }

  /* ============================================================ modifiers */

  /* A land is played differently each time: one modifier is rolled at its start.
     They change the rules a little rather than the land, so the same land is
     a new fight on a second visit. Each one is a number the game reads. */
  var MODIFIERS = [
    { id: 'none', name: '', text: '', hordeMult: 1, hpMult: 1, dmgMult: 1, speedMult: 1, soulMult: 1 },
    { id: 'blood_moon', name: 'Blood Moon', text: 'The dead are hungrier — more of them, and quicker', hordeMult: 1.35, hpMult: 1, dmgMult: 1, speedMult: 1.12, soulMult: 1 },
    { id: 'swarm', name: 'Swarm', text: 'Smaller dead, in greater numbers', hordeMult: 1.7, hpMult: 0.7, dmgMult: 1, speedMult: 1, soulMult: 0.8 },
    { id: 'iron_hide', name: 'Iron Hide', text: 'They take more punishment, and pay better', hordeMult: 0.85, hpMult: 1.5, dmgMult: 1, speedMult: 1, soulMult: 1.35 },
    { id: 'thin_air', name: 'Thin Air', text: 'Every blow lands harder — yours and theirs', hordeMult: 1, hpMult: 1, dmgMult: 1.3, speedMult: 1, soulMult: 1.15 },
    { id: 'plenty', name: 'Plenty', text: 'The land is generous with its souls', hordeMult: 1, hpMult: 1, dmgMult: 1, speedMult: 1, soulMult: 1.6 }
  ];

  var modifier = MODIFIERS[0];

  /* a land rolls one modifier when it begins; the first land of a run is plain,
     so a new player is not met with a rule before they know the game */
  function rollModifier(depth, loop) {
    if (depth === 0 && (loop || 0) === 0) { modifier = MODIFIERS[0]; return modifier; }
    var pool = MODIFIERS.slice(1);
    modifier = pool[Math.floor(Math.random() * pool.length)];
    return modifier;
  }

  function currentModifier() { return modifier; }

  /* ============================================================ run */

  /* the director's view of a run: called once when a run begins */
  function startRun() {
    breakCombo();
    streak.heads = 0;
    streak.clean = 0;
    runClean = true;
    pendingUnlocks = [];
  }

  /* called when a land begins: a new set of challenges and a modifier */
  function startLand(depth, loop) {
    breakCombo();
    streak.clean = 0;
    runClean = true;
    progress.hitThisBoss = false;
    rollModifier(depth, loop);
    return { challenges: pickChallenges(depth), modifier: modifier };
  }

  /* the boss has just risen: only a hit taken from here on breaks its challenge */
  function startBoss() {
    progress.hitThisBoss = false;
    progress.bossclean = 0;
  }

  /* the player was hit: nothing sets them back faster than a clean streak
     ending, so both the combo and the clean-kill count are broken */
  function noteHurt() {
    breakCombo();
    streak.clean = 0;
    runClean = false;
    progress.hitThisBoss = true;
    noteBodyHit();
  }


  /* a kill, reported by the combat code with what it was worth */
  function noteKillEvent(headshot) {
    var k = noteKill();
    streak.clean++;
    var callouts = [];
    if (k.announce) { callouts.push(k.announce); }
    var head = null;
    if (headshot) {
      head = noteHeadshot();
      track('heads', 1);
      noteHeadLife();
    } else {
      noteBodyHit();
    }
    if (head) { callouts.push(head); }
    if (streak.clean === 10) { callouts.push('UNTOUCHED'); }
    track('kills', 1);
    track('clean', 1);
    noteKillLife();
    noteComboLife(combo.count);
    track('combo', combo.count);
    return { mult: k.mult, callouts: callouts, count: k.count };
  }

  /* a boss went down: its own milestone, the clean-boss challenge, and the land */
  function noteBossKill(key) {
    noteBossLife(key);
    return track('bossclean', 1);
  }

  /* a dash that went through enemies counts toward its challenge */
  function noteDashThrough(count) {
    if (count > 0) { return track('dashes', count); }
    return [];
  }

  /* the land is over: the challenges are settled and paid */
  function settleLand(hadHit) {
    var paid = 0;
    var done = [];
    for (var i = 0; i < challenges.length; i++) {
      if (challenges[i].done) {
        paid += challenges[i].reward;
        done.push(challenges[i]);
        noteChallengeLife();
      }
    }
    noteLandClear(!hadHit);
    return { paid: paid, done: done };
  }

  /* kills a land has taken so far, as a fraction of its challenge */
  function progressOf(c) {
    if (!c) { return 0; }
    var have = 0;
    if (c.metric === 'clean') { have = streak.clean; }
    else if (c.metric === 'combo') { have = combo.best > 0 ? Math.max(combo.count, progress.combo) : 0; }
    else if (c.metric === 'bossclean') { have = progress.bossclean; }
    else { have = progress[c.metric] || 0; }
    return Math.min(1, have / Math.max(1, c.need));
  }

  function comboName(tier) {
    var t = COMBO_TIERS[tier];
    return t ? t.name : '';
  }

  G.meta = {
    comboName: comboName,
    startRun: startRun,
    startLand: startLand,
    noteHurt: noteHurt,
    startBoss: startBoss,
    noteKill: noteKillEvent,
    noteBossKill: noteBossKill,
    noteDashThrough: noteDashThrough,
    noteCycle: noteCycle,
    settleLand: settleLand,
    tickCombo: tickCombo,
    combo: function () { return combo; },
    comboMult: comboMult,
    comboTier: comboTier,
    challenges: function () { return challenges; },
    progressOf: progressOf,
    modifier: currentModifier,
    nextUnlock: nextUnlock,
    lifetime: function () { return lifetime; },
    achievements: function () { return ACHIEVEMENTS; },
    unlockedCount: function () {
      var n = 0;
      for (var k in lifetime.unlocked) {
        if (Object.prototype.hasOwnProperty.call(lifetime.unlocked, k)) { n++; }
      }
      return n;
    }
  };
})(window.G);
