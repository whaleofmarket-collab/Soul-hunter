/* Soul Harvest — the prompts that paint the character art.
   One entry per creature: the file the game looks for in assets/art and the
   words that produce it. They are shown and copied from the Character art
   screen, so the artwork for every creature can be ordered from inside the
   game without hunting for a document. */
(function (G) {
  'use strict';

  var STYLE = 'Photorealistic painted game art of the highest quality, like a AAA character ' +
    'render: real fabric weave, wet leather, dirt and wear, subsurface skin. Dim moonlit night, ' +
    'one soft key light from the upper left and a faint cold rim light on the silhouette. ' +
    'Not cartoon, not cel-shaded, not anime, no outline.';

  var BACKGROUND = 'Flat solid magenta #FF00FF behind every figure, with no shadow, no gradient, ' +
    'no floor, no text, no labels, no numbers and no border.';

  var LAYOUT = {
    sheet: 'A 3 by 3 grid of nine poses: nine equal cells, the same character in every one, full ' +
      'body, side view, facing RIGHT, feet on the bottom edge of its cell and centred in it, the ' +
      'same size and the same costume in all nine. Leave a clear gap of flat magenta between the ' +
      'cells, and no dividing lines.\n' +
      'In reading order the nine cells are: 1 standing still; 2 starting to walk, front heel down; ' +
      '3 mid-stride, front leg planted, back leg lifting; 4 mid-stride, back leg swinging through; ' +
      '5 passing pose, feet close together; 6 mid-stride, the opposite leg forward; 7 pushing off ' +
      'on the back foot; 8 a long low stride; 9 pulling up, weight coming back over the feet.',
    bird: 'A 3 by 3 grid of nine poses: nine equal cells, the same bird in every one, full body, ' +
      'side view, facing RIGHT, centred in its cell, the same size each time. A clear gap of flat ' +
      'magenta between cells, no dividing lines.\n' +
      'In reading order: 1 wings fully raised; 2 wings raised; 3 wings level, gliding; 4 wings ' +
      'level, banking; 5 wings starting down; 6 wings fully down; 7 wings folded, gliding fast; ' +
      '8 diving; 9 pulling up.',
    /* a boss is drawn far bigger than the horde, so each pose fills its cell */
    boss: 'A 3 by 3 grid of nine poses: nine equal cells, the same huge creature in every one, ' +
      'full body, side view, facing RIGHT, standing on the bottom edge of its cell and filling it ' +
      'almost completely, the same size and the same detail in all nine. A clear gap of flat magenta ' +
      'between the cells, and no dividing lines.\n' +
      'In reading order the nine cells are: 1 standing heavy and still; 2 starting to walk, front ' +
      'heel down with the ground shaking under it; 3 mid-stride, front leg planted, back leg lifting; ' +
      '4 mid-stride, back leg swinging through; 5 passing pose, weight over the planted feet; ' +
      '6 mid-stride, the opposite leg forward; 7 pushing off on the back foot; 8 a long low heavy ' +
      'stride; 9 pulling up, its weight coming back over its feet and its body rearing.',
    single: 'One full-body character, side view facing RIGHT, standing on the bottom edge of the ' +
      'image and centred in it, filling about 90 percent of the image height.'
  };

  var CREATURES = [
    {
      id: 'hunter', name: 'The hunter', file: 'hunter_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A survival hunter in a long dark moss-green oilskin coat with a torn wet hem, a hood ' +
        'pulled up with the face in shadow and one faint green glowing eye, a red wool scarf over ' +
        'the mouth, a leather vest with brass cartridge shells on a chest strap, a belt with a ' +
        'leather pouch and small bone charms, worn dark trousers in scuffed leather boots, holding ' +
        'a bolt-action rifle with a scope and wooden stock in gloved hands.'
    },
    {
      id: 'zombie', name: 'Shambler', file: 'zombie_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A reanimated corpse of a farmer: grey-green rotting skin with dark veins, sunken ' +
        'cheeks, jaw hanging open with broken teeth, one milky eye, dried dark blood on the chest ' +
        'and hands, a torn wool coat and trousers, hunched forward with both arms reaching out.'
    },
    {
      id: 'runner', name: 'Runner', file: 'runner_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A fast reanimated corpse, thin and pale grey, bare feet, shredded clothing, long ' +
        'matted hair flying back, mouth wide open, leaning forward as it runs.'
    },
    {
      id: 'crow', name: 'Carrion bird', file: 'crow_sheet.png', kind: 'sheet', layout: 'bird',
      body: 'A carrion crow with black feathers and a faint blue sheen, a pale grey beak with ' +
        'dried blood on it, one orange eye.'
    },
    {
      id: 'wolf', name: 'Starving wolf', file: 'wolf_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A starving grey wolf, low and thin, ribs showing under matted fur, one torn ear, ' +
        'dried blood on the muzzle, teeth bared, standing on all four legs.'
    },
    {
      id: 'boar', name: 'Mad boar', file: 'boar_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A huge feral boar with bristled dark brown fur and old scars, long curved tusks with ' +
        'dried blood, small red-brown eyes, standing on all four legs.'
    },
    {
      id: 'hyena', name: 'Dune hyena', file: 'hyena_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A dune hyena, sandy coat with dark spots and a ragged mane, heavy jaw, one ear ' +
        'notched, standing on all four legs with its head low.'
    },
    {
      id: 'vulture', name: 'Vulture', file: 'vulture_sheet.png', kind: 'sheet', layout: 'bird',
      body: 'A vulture with a bare wrinkled neck, dark brown wings with pale edges and a hooked ' +
        'pale beak, one yellow eye.'
    },
    {
      id: 'scarab', name: 'Grave scarab', file: 'scarab_sheet.png', kind: 'sheet', layout: 'bird',
      body: 'A giant grave scarab beetle, bronze-gold carapace with a hard chitinous sheen, ' +
        'translucent wings, heavy mandibles, one glowing amber eye.'
    },
    {
      id: 'shade', name: 'Shade', file: 'shade_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A drift of a shade: a hooded robe of dark violet mist with no feet, tattered edges ' +
        'trailing away, hands emerging from the sleeves, one pale violet light where the face ' +
        'should be.'
    },
    {
      id: 'yeti', name: 'Rime brute', file: 'yeti_sheet.png', kind: 'sheet', layout: 'sheet',
      body: 'A huge rime brute: a shaggy white-blue beast with frost in its fur, ice-crusted ' +
        'shoulders, heavy forearms, small cold-blue eyes, standing on four heavy limbs.'
    },
    {
      id: 'boss:warden', name: 'Rotwood Warden', file: 'boss_warden_sheet.png',
      kind: 'sheet', layout: 'boss',
      body: 'The Rotwood Warden: a huge rotten tree monster of bark plates, cracked and mossy, a ' +
        'hollow chest glowing sickly green, a jaw of root teeth, arms of branches ending in twigs.'
    },
    {
      id: 'boss:tuskfather', name: 'Tuskfather', file: 'boss_tuskfather_sheet.png',
      kind: 'sheet', layout: 'boss',
      body: 'Tuskfather, the Great Boar: an enormous scarred boar with a black bristled mane, huge ' +
        'curved ivory tusks, steam rising from the snout, old wounds across the hide.'
    },
    {
      id: 'boss:dunereaper', name: 'Dune Reaper', file: 'boss_dunereaper_sheet.png',
      kind: 'sheet', layout: 'boss',
      body: 'The Dune Reaper: a tall desiccated figure in a torn bandaged robe and hood, dry skin ' +
        'stretched over bone, one glowing pale eye, holding a long curved scythe with a dim ' +
        'glowing blade.'
    },
    {
      id: 'boss:titan', name: 'Frostbound Titan', file: 'boss_titan_sheet.png',
      kind: 'sheet', layout: 'boss',
      body: 'The Frostbound Titan: a giant of frozen stone plates with cracks glowing cyan, ' +
        'icicles hanging from its shoulders, frost breath at its feet.'
    }
  ];

  var byId = {};
  for (var i = 0; i < CREATURES.length; i++) { byId[CREATURES[i].id] = CREATURES[i]; }

  /* --------------------------------------------------------------- worlds */

  var WORLD_STYLE = 'Photorealistic matte painting, the scenery of a AAA side-scrolling game: ' +
    'filmed light, real atmosphere, hand-finished detail. No characters, no creatures, no text, ' +
    'no border, no frame.';

  var MAGENTA = 'Everything that is not the scenery is a flat solid magenta #FF00FF, with no ' +
    'gradient in it, no shadow cast onto it and no line drawn on it.';

  var WORLD_LAYOUT = {
    sky: 'One wide panorama, 16 by 9, full bleed edge to edge, seen from the side. The sky and ' +
      'its moon or haze fill the top half, the country rolls away into the middle distance with ' +
      'each depth fading into the air, and the bottom fifth is the ground it all stands on, crossed ' +
      'by nothing. It wraps behind a whole land, so it has no left or right edge.',
    near: 'One wide strip, 16 by 9, seen from the side: the things stand in a row along the ' +
      'bottom edge of the image, clear of each other with a gap of empty background between them, ' +
      'and all of each thing is inside the image. ' + MAGENTA,
    ground: 'One wide strip, 16 by 9, of the ground itself seen from the side: it fills the ' +
      'bottom of the image and its own top edge is the rough surface, crossing the whole strip ' +
      'without a straight line in it. ' + MAGENTA,
    fore: 'One wide strip, 16 by 9, of the growth at the very front of the picture, seen from ' +
      'the side and standing on the bottom edge: nearly black, out of focus, taller than it is ' +
      'wide, with gaps between the clumps. ' + MAGENTA
  };

  /* the land itself, told four times: the country behind it, the things standing
     in it, the ground under it, and the growth at the very front */
  var LANDS = [
    {
      id: 'woods',
      name: 'The Dark Woods',
      material: {
        sky: 'A dying black pine forest at night: black trunks and low branches going back into ' +
          'green mist, a low moon behind them, fireflies and cold mist lying between the trunks, ' +
          'wet leaf litter along the ground at the bottom.',
        near: 'Black pines with bare lower trunks and dead branches, one old broken stump and a ' +
          'fallen trunk, a few roots standing out of the litter, all in the same wet green dark.',
        ground: 'Wet forest floor in the side view: leaf litter, moss, exposed roots, fallen ' +
          'branches, a little standing water catching the moon.',
        fore: 'Dark ferns, tall grass and the foot of a pine, nearly black, wet, out of focus.'
      }
    },
    {
      id: 'plains',
      name: 'The Wild Green Plains',
      material: {
        sky: 'Wide dying plains at dusk: tall golden grass rolling away in the wind, low hills ' +
          'behind it fading into a warm haze, scattered dead trees, pollen drifting in the last ' +
          'light, dry grass along the ground at the bottom.',
        near: 'A dead tree with bare branches, tall dry grass in clumps, a leaning fence post, a ' +
          'few stones, all in the same dusty gold.',
        ground: 'Dry plains in the side view: cracked earth, clumps of dead grass, small stones, ' +
          'the top edge broken by tufts.',
        fore: 'Dark tall grass and the dry heads of seed stalks, nearly black, out of focus.'
      }
    },
    {
      id: 'desert',
      name: 'The Forgotten Deserts',
      material: {
        sky: 'A dead desert: long dunes running away into a dusty brown haze, flat-topped mesas ' +
          'and broken pillars behind them, sand blowing off the crests, cracked dry ground along ' +
          'the bottom.',
        near: 'A broken stone pillar, a bleached rib cage half out of the sand, a dead thorn ' +
          'tree, drifted sand, all in the same dry ochre.',
        ground: 'Desert ground in the side view: fine sand drifted into ripples, cracked plates ' +
          'of dry earth, sun-bleached bones half buried.',
        fore: 'Dark dry brush and the ribbed sand of a dune crest, nearly black, out of focus.'
      }
    },
    {
      id: 'mountains',
      name: 'The Harsh Mountains',
      material: {
        sky: 'Hard frozen mountains: jagged snow-covered peaks going back into cold blue mist, ' +
          'snow falling and blowing across the faces, ice and black rock in bands, scree and packed ' +
          'snow along the ground at the bottom.',
        near: 'Jagged black rock with snow on its ledges, a dead wind-bent pine, a fallen boulder, ' +
          'icicles hanging from a shelf, all in the same cold blue.',
        ground: 'Mountain ground in the side view: scree, packed snow, shards of ice, black rock ' +
          'showing through.',
        fore: 'Dark wind-bent pines and frozen grass, nearly black, out of focus.'
      }
    }
  ];

  var LAYERS = [
    { key: 'sky', name: 'panorama', prefix: 'world' },
    { key: 'near', name: 'trees and objects', prefix: 'near' },
    { key: 'ground', name: 'ground', prefix: 'ground' },
    { key: 'fore', name: 'foreground', prefix: 'fore' }
  ];

  var WORLDS = [];
  var worldById = {};
  var li;
  var lj;
  for (li = 0; li < LANDS.length; li++) {
    for (lj = 0; lj < LAYERS.length; lj++) {
      var land = LANDS[li];
      var lay = LAYERS[lj];
      var w = {
        id: lay.key === 'sky' ? land.id : land.id + ':' + lay.key,
        land: land.id,
        kind: lay.key,
        name: land.name + ' \u2014 ' + lay.name,
        file: lay.prefix + '_' + land.id + '.png',
        body: land.material[lay.key]
      };
      WORLDS.push(w);
      worldById[w.id] = w;
    }
  }

  function worldPrompt(w) {
    if (!w) { return ''; }
    return WORLD_STYLE + '\n\n' + WORLD_LAYOUT[w.kind] + '\n\n' + w.body;
  }

  function worldAll() {
    var out = [];
    for (var k = 0; k < WORLDS.length; k++) {
      out.push('--- ' + WORLDS[k].name + '  (' + WORLDS[k].file + ') ---\n' +
        worldPrompt(WORLDS[k]));
    }
    return out.join('\n\n\n');
  }

  /* the whole prompt for one creature, ready to paste */
  function forCreature(c) {
    if (!c) { return ''; }
    var layout = c.kind === 'single' ? LAYOUT.single : (LAYOUT[c.layout] || LAYOUT.sheet);
    return STYLE + '\n\n' + layout + '\n\n' + c.body + '\n\n' + BACKGROUND;
  }

  /* every prompt at once, with the file each one is saved as */
  function all() {
    var out = [];
    for (var k = 0; k < CREATURES.length; k++) {
      out.push('--- ' + CREATURES[k].name + '  (' + CREATURES[k].file + ') ---\n' +
        forCreature(CREATURES[k]));
    }
    return out.join('\n\n\n');
  }

  G.artPrompts = {
    list: function () { return CREATURES; },
    get: function (id) { return byId[id] || null; },
    forCreature: forCreature,
    all: all,
    worlds: function () { return WORLDS; },
    world: function (id) { return worldById[id] || null; },
    worldPrompt: worldPrompt,
    worldAll: worldAll
  };
})(window.G);
