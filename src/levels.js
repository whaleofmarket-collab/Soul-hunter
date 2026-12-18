/* Soul Harvest — bestiary, the four lands and their bosses. */
(function (G) {
  'use strict';

  /* kind: walker (slow shambler) | runner (fast) | bird (flyer) | wolf (lunger) | boar (charger) */
  var ENEMY_TYPES = {
    zombie: {
      kind: 'walker', hp: 26, speed: 54, r: 15, touch: 9, souls: 1, mass: 1,
      body: '#5f9159', dark: '#1f3d1e', eye: '#e8ffb0', name: 'shambler'
    },
    runner: {
      kind: 'runner', hp: 18, speed: 108, r: 12, touch: 7, souls: 1, mass: 0.8,
      body: '#7cab5e', dark: '#2a4a22', eye: '#ffe9a8', name: 'runner'
    },
    crow: {
      kind: 'bird', fly: true, hp: 15, speed: 172, r: 11, touch: 7, souls: 1, mass: 0.55,
      body: '#3b3b52', dark: '#141422', eye: '#ff8a5c', name: 'carrion bird'
    },
    wolf: {
      kind: 'wolf', hp: 44, speed: 136, r: 16, touch: 12, souls: 2, mass: 1,
      body: '#6d6a77', dark: '#26242f', eye: '#ffd166', name: 'starving wolf'
    },
    boar: {
      kind: 'boar', hp: 96, speed: 78, r: 22, touch: 17, souls: 3, mass: 1.6,
      body: '#7a5c46', dark: '#33241a', eye: '#ff7043', name: 'mad boar'
    },
    scarab: {
      kind: 'bird', fly: true, hp: 22, speed: 156, r: 10, touch: 8, souls: 1, mass: 0.5,
      body: '#c2913f', dark: '#3a2a10', eye: '#ffe08a', name: 'grave scarab'
    },
    vulture: {
      kind: 'bird', fly: true, hp: 28, speed: 148, r: 13, touch: 9, souls: 2, mass: 0.8,
      body: '#8a6a4a', dark: '#2c1f14', eye: '#ffb35c', name: 'vulture'
    },
    hyena: {
      kind: 'wolf', hp: 52, speed: 142, r: 15, touch: 13, souls: 2, mass: 0.95,
      body: '#a08a5c', dark: '#3a2e18', eye: '#ffe066', name: 'dune hyena'
    },
    shade: {
      kind: 'runner', fly: true, hp: 40, speed: 122, r: 14, touch: 11, souls: 2, mass: 0.9,
      body: '#4a4a6b', dark: '#16162a', eye: '#c9a6ff', name: 'shade'
    },
    yeti: {
      kind: 'boar', hp: 128, speed: 86, r: 24, touch: 20, souls: 3, mass: 1.8,
      body: '#9fb8c9', dark: '#2b3a45', eye: '#9ef0ff', name: 'rime brute'
    }
  };

  var LEVELS = [
    {
      id: 'woods',
      name: 'The Dark Woods',
      short: 'Dark Woods',
      roman: 'I',
      tagline: 'the trees remember your name',
      sky: ['#06120c', '#0d2517'],
      ground: '#0a1a11',
      groundAlt: '#0e2417',
      texture: 'assets/textures/woods_floor.jpg',
      accent: ['#123020', '#173a24', '#1b2b22'],
      /* the light of the land: a warm grey moon in cloud, not a green — the
         ambient is multiplied over everything, so a green one tinted the painted
         soil under the feet as green as the sky */
      ambient: '#b3ada0',
      torch: { color: '#ffd9a0', radius: 320, alpha: 0.92 },
      fog: '#1c5438',
      fogAlpha: 0.5,
      moteKind: 'firefly',
      moteColor: '#8cf0b0',
      floor: 720,
      world: { w: 1600, h: 1600 },
      spawn: { interval: 1.5, batch: 1, maxAlive: 8 },
      killsForBoss: 26,
      mix: [
        { type: 'zombie', w: 6 },
        { type: 'runner', w: 2 },
        { type: 'crow', w: 2 },
        { type: 'wolf', w: 1 }
      ],
      boss: 'warden'
    },
    {
      id: 'plains',
      artLayers: ['sky'],
      name: 'The Wild Green Plains',
      short: 'Wild Plains',
      roman: 'II',
      tagline: 'the grass is too tall to see them coming',
      sky: ['#1a2410', '#2c3b1a'],
      ground: '#1d2a12',
      groundAlt: '#263618',
      texture: 'assets/textures/plains_ground.jpg',
      accent: ['#3b5220', '#2f4620', '#3a4030'],
      ambient: '#bcc09f',
      torch: { color: '#fff2cc', radius: 300, alpha: 0.4 },
      fog: '#4d6b28',
      fogAlpha: 0.34,
      moteKind: 'pollen',
      moteColor: '#d9f27a',
      floor: 720,
      world: { w: 1720, h: 1720 },
      spawn: { interval: 1.35, batch: 1.1, maxAlive: 10 },
      killsForBoss: 34,
      mix: [
        { type: 'zombie', w: 4 },
        { type: 'runner', w: 3 },
        { type: 'wolf', w: 3 },
        { type: 'crow', w: 2 },
        { type: 'boar', w: 2 }
      ],
      boss: 'tuskfather'
    },
    {
      id: 'desert',
      artLayers: ['sky'],
      name: 'The Forgotten Deserts',
      short: 'Forgotten Deserts',
      roman: 'III',
      tagline: 'nothing buried here stays buried',
      sky: ['#2a1c0e', '#4a3318'],
      ground: '#3a2a18',
      groundAlt: '#4a3620',
      texture: 'assets/textures/desert_sand.jpg',
      accent: ['#4d3a22', '#5a4329', '#6b573a'],
      ambient: '#c9b795',
      torch: { color: '#fff6dc', radius: 340, alpha: 0.38 },
      fog: '#7a5626',
      fogAlpha: 0.32,
      moteKind: 'dust',
      moteColor: '#ffd08a',
      floor: 720,
      world: { w: 1840, h: 1840 },
      spawn: { interval: 1.2, batch: 1.2, maxAlive: 12 },
      killsForBoss: 40,
      mix: [
        { type: 'runner', w: 3 },
        { type: 'vulture', w: 3 },
        { type: 'scarab', w: 3 },
        { type: 'boar', w: 2 },
        { type: 'shade', w: 2 },
        { type: 'hyena', w: 2 }
      ],
      boss: 'dunereaper'
    },
    {
      id: 'mountains',
      artLayers: ['sky'],
      name: 'The Harsh Mountains',
      short: 'Harsh Mountains',
      roman: 'IV',
      tagline: 'the wind eats the breath from your lungs',
      sky: ['#0d1620', '#1e2c3a'],
      ground: '#1b2430',
      groundAlt: '#243040',
      texture: 'assets/textures/mountain_rock.jpg',
      accent: ['#22303c', '#2e3d4d', '#233240'],
      ambient: '#9fb2c4',
      torch: { color: '#cfe8ff', radius: 330, alpha: 0.72 },
      fog: '#3d5c74',
      fogAlpha: 0.4,
      moteKind: 'snow',
      moteColor: '#c9ecff',
      floor: 720,
      world: { w: 1900, h: 1900 },
      spawn: { interval: 1.05, batch: 1.3, maxAlive: 14 },
      killsForBoss: 46,
      mix: [
        { type: 'yeti', w: 3 },
        { type: 'shade', w: 3 },
        { type: 'wolf', w: 3 },
        { type: 'crow', w: 2 },
        { type: 'zombie', w: 2 },
        { type: 'boar', w: 2 }
      ],
      boss: 'titan'
    }
  ];

  var BOSSES = {
    warden: {
      name: 'The Rotwood Warden',
      hp: 720, radius: 44, speed: 74, contact: 20, souls: 55,
      body: '#4f9a5f', dark: '#12301c', eye: '#c8ff7a',
      patterns: ['charge', 'summon', 'ring'], summon: 'crow', ringCount: 10, bulletDmg: 13
    },
    tuskfather: {
      name: 'Tuskfather, the Great Boar',
      hp: 1150, radius: 52, speed: 88, contact: 26, souls: 75,
      body: '#a97c4f', dark: '#3a2513', eye: '#ffb03a',
      patterns: ['charge', 'ring', 'summon'], summon: 'boar', ringCount: 12, bulletDmg: 16
    },
    dunereaper: {
      name: 'The Dune Reaper',
      hp: 1550, radius: 46, speed: 96, contact: 24, souls: 95,
      body: '#c9a04a', dark: '#3b2a10', eye: '#fff2a8',
      patterns: ['spiral', 'ring', 'summon'], summon: 'scarab', ringCount: 14, bulletDmg: 18
    },
    titan: {
      name: 'Frostbound Titan',
      hp: 2100, radius: 58, speed: 70, contact: 30, souls: 140,
      body: '#7fb6d8', dark: '#1d3242', eye: '#c9f6ff',
      patterns: ['charge', 'spiral', 'ring', 'summon'], summon: 'yeti', ringCount: 16, bulletDmg: 20
    }
  };

  G.ENEMY_TYPES = ENEMY_TYPES;
  G.LEVELS = LEVELS;
  G.BOSSES = BOSSES;
})(window.G);
