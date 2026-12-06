/* Soul Harvest — base stats and the upgrade catalogue */
(function (G) {
  'use strict';

  function baseStats() {
    return {
      damage: 11,
      fireDelay: 0.34,
      bulletSpeed: 660,
      bulletLife: 0.85,
      projectiles: 1,
      spread: 0.13,
      pierce: 0,
      critChance: 0.05,
      critMult: 2,
      explode: 0,
      slow: 0,
      burn: 0,
      burnDps: 0,
      speed: 208,
      maxHp: 100,
      regen: 0,
      shieldMax: 0,
      shieldRegen: 1.8,
      magnet: 92,
      soulMult: 1,
      doubleSoul: 0,
      dashCd: 3.0,
      dashInvuln: 0.26,
      lifesteal: 0,
      familiars: 0,
      knock: 1
    };
  }

  /* Each entry: apply(stats, levelOwned). Costs grow geometrically. */
  var UPGRADES = [
    {
      id: 'damage', name: 'Stopping Power', glyph: '✦', max: 12, cost: 5, grow: 1.42,
      desc: '+9% bullet damage', apply: function (s, l) { s.damage *= Math.pow(1.09, l); }
    },
    {
      id: 'firerate', name: 'Trigger Discipline', glyph: '»', max: 12, cost: 6, grow: 1.44,
      desc: '-6% time between shots', apply: function (s, l) { s.fireDelay *= Math.pow(0.94, l); }
    },
    {
      id: 'multishot', name: 'Twin Barrels', glyph: '⧉', max: 5, cost: 16, grow: 1.85,
      desc: '+1 bullet per shot (wider spread)', apply: function (s, l) {
        s.projectiles += l;
        s.spread += 0.045 * l;
      }
    },
    {
      id: 'pierce', name: 'Piercing Rounds', glyph: '➤', max: 5, cost: 14, grow: 1.7,
      desc: 'Bullets pass through +1 enemy', apply: function (s, l) { s.pierce += l; }
    },
    {
      id: 'velocity', name: 'Rifling', glyph: '⟶', max: 6, cost: 6, grow: 1.38,
      desc: '+15% bullet speed and range', apply: function (s, l) {
        s.bulletSpeed *= Math.pow(1.15, l);
        s.bulletLife *= Math.pow(1.08, l);
      }
    },
    {
      id: 'crit', name: 'Hollow Points', glyph: '✸', max: 8, cost: 9, grow: 1.46,
      desc: '+6% crit chance, +25% crit damage', apply: function (s, l) {
        s.critChance += 0.06 * l;
        s.critMult += 0.25 * l;
      }
    },
    {
      id: 'explode', name: 'Volatile Rounds', glyph: '◉', max: 5, cost: 18, grow: 1.72,
      desc: 'Bullets burst for 55% damage', apply: function (s, l) { s.explode = 0.55 * l; }
    },
    {
      id: 'slow', name: 'Frostbite', glyph: '❅', max: 4, cost: 12, grow: 1.6,
      desc: 'Hits chill enemies by 20%', apply: function (s, l) { s.slow = 0.2 * l; }
    },
    {
      id: 'burn', name: 'Serrated Rounds', glyph: '✷', max: 6, cost: 12, grow: 1.55,
      desc: '+5 bleed damage per second', apply: function (s, l) { s.burn = 3 + 0.6 * l; s.burnDps = 5 * l; }
    },
    {
      id: 'speed', name: 'Fleet Feet', glyph: '⌁', max: 8, cost: 7, grow: 1.4,
      desc: '+8% movement speed', apply: function (s, l) { s.speed *= Math.pow(1.08, l); }
    },
    {
      id: 'hp', name: 'Thick Hide', glyph: '✚', max: 10, cost: 6, grow: 1.34,
      desc: '+20 max health', apply: function (s, l) { s.maxHp += 20 * l; }
    },
    {
      id: 'regen', name: 'Slow Knitting', glyph: '✜', max: 8, cost: 10, grow: 1.5,
      desc: '+0.6 health per second', apply: function (s, l) { s.regen += 0.6 * l; }
    },
    {
      id: 'shield', name: 'Bone Ward', glyph: '⬡', max: 6, cost: 12, grow: 1.5,
      desc: '+18 shield that recharges', apply: function (s, l) { s.shieldMax += 18 * l; s.shieldRegen += 1.2 * l; }
    },
    {
      id: 'magnet', name: 'Soul Magnet', glyph: '◎', max: 6, cost: 6, grow: 1.4,
      desc: '+45% soul pickup radius', apply: function (s, l) { s.magnet *= Math.pow(1.45, l); }
    },
    {
      id: 'harvest', name: 'Soul Harvest', glyph: '❖', max: 8, cost: 8, grow: 1.5,
      desc: '+18% souls from every kill', apply: function (s, l) { s.soulMult += 0.18 * l; }
    },
    {
      id: 'dashcd', name: 'Quickstep', glyph: '⇢', max: 6, cost: 8, grow: 1.5,
      desc: '-12% dash cooldown', apply: function (s, l) { s.dashCd *= Math.pow(0.88, l); }
    },
    {
      id: 'dashinv', name: 'Phantom Step', glyph: '⌾', max: 4, cost: 10, grow: 1.6,
      desc: 'Dashes are untouchable for longer', apply: function (s, l) { s.dashInvuln += 0.09 * l; }
    },
    {
      id: 'lifesteal', name: 'Leech', glyph: '♺', max: 6, cost: 14, grow: 1.65,
      desc: 'Heal 2 health for every kill', apply: function (s, l) { s.lifesteal += 2 * l; }
    },
    {
      id: 'familiar', name: 'Spirit Familiar', glyph: '✧', max: 3, cost: 30, grow: 2.1,
      desc: 'A bound spirit circles you and fires', apply: function (s, l) { s.familiars += l; }
    },
    {
      id: 'omen', name: 'Black Omen', glyph: '✹', max: 5, cost: 10, grow: 1.55,
      desc: '+15% chance of double souls', apply: function (s, l) { s.doubleSoul += 0.15 * l; }
    }
  ];

  function costFor(upgrade, ownedLevel) {
    return Math.round(upgrade.cost * Math.pow(upgrade.grow, ownedLevel));
  }

  function buildStats(owned) {
    var s = baseStats();
    for (var i = 0; i < UPGRADES.length; i++) {
      var u = UPGRADES[i];
      var l = owned[u.id] || 0;
      if (l > 0) { u.apply(s, l); }
    }
    return s;
  }

  G.baseStats = baseStats;
  G.UPGRADES = UPGRADES;
  G.costFor = costFor;
  G.buildStats = buildStats;
})(window.G);
