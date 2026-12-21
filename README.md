# Soul Hunter

Open [the game menu](http://localhost:8080/) after starting the server. Choose Ember Rising, Bellbound or Soul Harvest. Each title screen has an All games link.

For the 3D web game, run `npm ci --ignore-scripts` in the repository root, then `npm start` (requires Python 3 on PATH). On Windows you can also use `py -m http.server 8080 --bind 127.0.0.1` after installing the dependencies. Open [the hunt](http://localhost:8080/hunt.html) and check the renderer on the title screen.

Open **Graphics** on the title or pause screen to select Auto, Performance, Balanced or High and show FPS. Auto starts at Balanced, scales down after two slow sampling windows and scales up after six fast windows. Performance lowers resolution and particles and disables Babylon shadow maps. High allows up to 2560 × 1440. Preferences are stored separately from your campaign.

Babylon.js tries WebGPU then WebGL2. Use [forced WebGL2](http://localhost:8080/hunt.html?renderer=webgl2) for driver issues or [Lite](http://localhost:8080/hunt.html?renderer=lite) for the original renderer. Without local packages the page tries pinned CDN scripts before Lite. Target selection uses Rust/WebAssembly when available and JavaScript otherwise.

**Ember Rising · Web** runs at [localhost:8080/hunt.html](http://localhost:8080/hunt.html). Press B to open the Soul Forge. The Ash Wolf awards 4 souls, the Cinder Alpha awards 8 and the Keeper awards 12. Spend 4 then 8 per path to upgrade melee, health and dash recovery. Progress is local to this browser and origin. The Unreal project has its own campaign and save.

See the [Unreal Engine terrain prototype](unreal/README.md) for editor setup and current limitations.

## The Sunken Court · PC preview

Run `py -m http.server 8080` on Windows or `python3 -m http.server 8080` from the repository root. Open [the third-person encounter](http://localhost:8080/hunt.html) or choose Ember Rising at the server root, then select **Begin hunt**. Requires WebGL2 and a keyboard.

Use WASD to move, drag or use arrows to look, and press F to face the active target. Walk through three seals. After the first, face the Ash Wolf with F. Tap J to strike within 2.45 metres or dash out of its leap and counterattack. Enter the cyan gate to Ember Grove. Face a nearby amber-banded stone and press E to vault it. Vault and dash share a cooldown. Follow the white minimap waypoint and press F again at turns to navigate around stones. Interrupt the Cinder Alpha’s howl with J or escape the gold ring. Defeat the Alpha and Thorn Oracle, collect two seals and return through the northern gate. The optional violet shrine grants a one-hit shield that lasts until struck or the run ends. Tap Space just before each orb hits to send it back. A cyan ring gives you 1.65 seconds to land one bonus strike on the Keeper. Shift dashes out of marked ground. Escape pauses.

After a J hit, press K to sweep nearby enemies or J again after recovery for extra single-target damage. Hits and reflections build Focus. When injured at three Focus, press Q to heal. Upgrade Soul Mend in the Forge to refresh dash and heal more.

After the Keeper falls, follow the cyan gate to Glass Shoal. Sidestep the Glass Rays’ red lanes, then strike during recovery. When the Tide Crown sends out a ring, press Space just before contact and strike the exposed core with J. Repeat three times for 18 souls.

Select Story, Hunter or Eclipse on the title screen. Each has a separate local checkpoint and tracks clears and fewest deaths. Story gives two extra health and a 0.50-second guard. Hunter uses five base health and a 0.34-second guard. Eclipse starts at three health with a 0.24-second guard. Souls and Forge upgrades are shared. Reload in the same browser and origin to continue from Ember Grove, the Keeper, Glass Shoal or the Tide Crown with full health and the entry shield state. Mid-fight positions and Focus reset. Winning starts the next run at Sunken Court.

The menu also links to [Bellbound](http://localhost:8080/bell.html) and [Classic](http://localhost:8080/classic.html) with touch controls.

## Soul Harvest · Classic

A mobile-first survival game seen from the side, the way a hand-drawn side-on adventure is framed.
One thumb to walk, one to aim, and the gun keeps firing on its own. Four dying lands, escalating
hordes of the dead, a boss at the end of each one, and souls to spend on a deep upgrade list.

No build step and no dependencies: the world's surfaces are four CC0 photo textures scanned from
real ground and painted over with Canvas 2D, and every sound is a tiny WebAudio synth, so the whole
game is plain files served as they are.

## Play

Open `classic.html` (or press **Run** in the app).

- **Left thumb** — walk. A floating stick appears wherever you touch.
- **Right thumb** — aim and fire, up and down as well as along the ground. If you never touch it, the
  hunter auto-aims at the nearest thing in range and fires anyway.
- **He only shoots the way he faces.** The rifle is painted into his hands, so it never fires back
  across his own body: the gun finds the nearest thing in front of him. What is behind him is reached
  by turning — walking the other way, or steering the aim with the right thumb.
- **JUMP** button (right) — he leaves the ground and gravity brings him back.
- **DASH** button (below it) — short burst, untouchable while it lasts. Cooldown on the button.
- **Spirit guard** — Dash past danger to leave a marksman facing back along your path for 1.65 seconds. It fires up to two shots at 65% rifle damage each. A perfect dodge turns its ring gold and grants four shots.
- **Perfect dodge** — Dash when the warning above a nearby enemy turns gold. Timing it within the last 160 ms of a swing slows time briefly and halves the dash cooldown.
- **Pause** button (top right) opens the upgrade shop.
- **Sound** is synthesised, never downloaded. iOS keeps a page silent until it is touched, so the
  first tap or key anywhere unlocks it; the note button mutes, and the side switch must be off.
- On a computer the game is played with the keyboard: **A / D** or the arrows walk, **Space** or
  **W** jumps, **Shift** or **E** dashes, **P** pauses, **M** mutes. Aiming stays automatic, or
  drag with the mouse.
- **Esc always works**, whatever the layout says: fought land — it pauses; pause screen — it
  resumes; shop or keyboard layout — it goes back one screen. It is read in the capture phase, so
  nothing on the page can swallow it, and it can never be bound to anything else.
- **Every menu answers the keyboard too**: **Up / Down** (or **W / S**) move the highlight, **Left /
  Right** do the same, and it wraps round; **Enter** or **Space** presses the highlighted button.
  A purchase rebuilds the list, and the highlight goes back to the same upgrade.
- **Keyboard** button (title screen and pause menu) — the layout in force, and the place to change it:
  tap a key (or highlight it and press Enter), press the one you want, and it is remembered on the
  device. Two keys can share an action, and a key can only live in one place. Escape cancels.
  "Reset to defaults" restores the original layout.

## The run

| Land | Atmosphere | Boss |
| --- | --- | --- |
| I — The Dark Woods | fireflies, black pines, green dark | The Rotwood Warden |
| II — The Wild Green Plains | pollen, tall grass, golden haze | Tuskfather, the Great Boar |
| III — The Forgotten Deserts | blowing sand, dunes, bones | The Dune Reaper |
| IV — The Harsh Mountains | snow, stone, cold blue | Frostbound Titan |

Each land needs a set number of kills before its boss rises. Kill the boss and the land is cleared;
clear the fourth and the run is won — then you can go deeper, cycling the four lands with everything
stronger and the souls you already spent still in place.

Enemies arrive in a random mix of shamblers, runners, carrion birds, lunging wolves and charging
boars, and each land draws from its own pool. Everything gets tougher with depth, with kills inside
the level, and with each cycle.

## Souls and upgrades

Every kill drops soul orbs that drift toward you inside your pickup radius. Souls buy permanent
upgrades for the run, from the pause menu or from the "Spend Souls" button on the land-cleared
screen. Twenty upgrades, most of them stacking:

damage, fire rate, extra projectiles, piercing, bullet velocity, crit chance/damage, explosive
rounds, chill, bleed, movement speed, max health, regeneration, recharging shield, pickup radius,
soul gain, dash cooldown, dash invulnerability, lifesteal, an orbiting spirit familiar, and a chance
for double souls.

## Files

```
classic.html        canvas, HUD markup, every screen
style.css         mobile-first layout, safe-area aware
src/util.js       math, colour, storage, cached glow sprites
src/audio.js      WebAudio synth for every sound
src/rig.js        the character rig: a walk cycle per creature, eight frames each
src/sprites.js    painted character art from assets/art: cut out and loaded
src/artprompts.js the prompts that paint each creature, copied from the game
src/world.js      the land behind the fight: sky, parallax, the floor
src/art.js        decals, rifle, souls, shadows and the drawing of creatures
src/upgrades.js   base stats + the upgrade catalogue
src/levels.js     bestiary, four atmospheres, four bosses
src/entities.js   entity factories
src/input.js      twin-stick pointer + keyboard input
src/game.js       run state, spawning, combat, bosses, lighting, render loop
src/ui.js         HUD syncing, screens, shop wiring
src/main.js       boot
docs/AUDIT-001.md  the director's audit: architecture, systems, risks, backlog
docs/DECISION-004.md  the director's architecture blueprint: renderer, engine, budgets
docs/DECISION-006.md  the director's feasibility audit: PixiJS and Rust/WASM, benchmark plan
```

## Documents

- **[docs/AUDIT-001.md](docs/AUDIT-001.md)** — Director's Order 001: a full production and
  technical audit of the game as it stands. Architecture, gameplay systems, visual and platform support,
  performance and code quality, a prioritized backlog and a recommended roadmap. It is a read-only
  assessment of the code, not a description of the intent: every claim in it was checked against the
  source and labelled where it could not be, and no file was changed to produce it.
- **[docs/DECISION-003.md](docs/DECISION-003.md)** — Director's Order 003: the architecture evolution and
  technology strategy. It compares continuing with Canvas 2D against TypeScript + WebGL2, Rust + WebAssembly
  + WebGPU, Godot, Unity and Unreal, and recommends a hybrid migration: keep the simulation and the
  director layer, and replace only the renderer behind an interface, WebGL2 today and WebGPU later. Browser
  support in it was fetched from MDN, caniuse and the Godot documentation rather than recalled, and every
  assumption is labelled. It is a decision document, not implemented code.
- **[docs/DECISION-004.md](docs/DECISION-004.md)** — Director's Order 004: the architecture validation and
  production blueprint. It supersedes Order 003's custom renderer with TypeScript + PixiJS v8 (WebGPU
  core, WebGL2 fallback, selected by `autoDetectRenderer`), keeps the simulation, director, input, audio and
  HUD, and specifies the engine modules, animation system, asset pipeline, platform matrix, performance
  budgets, migration costs and a device-QA requirement. PixiJS v8's and Spine's licence facts in it were
  fetched, and every estimate and target is labelled as such. It is a decision document, not implemented code.
- **[docs/DECISION-006.md](docs/DECISION-006.md)** — Director's Order 006: the technical feasibility audit of
  PixiJS v8 and Rust/WASM against the actual source. It maps the real dependencies and cycles, finds no current
  system that justifies Rust/WASM, and proposes an isolated benchmark before any decision, with an atlas cook as the
  condition for PixiJS batching. Every performance figure is reasoned and labelled, never measured. It changes no
  file, installs nothing and replaces nothing.

## How it is drawn

The world is seen straight from the side, and from close: the camera is zoomed so the hunter stands
about a ninth of the screen tall — a figure you read, not a speck on a floor. A floor runs across the
screen at four-fifths of its height; the hunter walks and jumps on it, the horde walks in from the
wings, and only what flies leaves the ground.

Behind them the land is real ground and real depth: the sky carries stars, a low moon and the light it
lets down through the mist; the masses at each depth are built from the land's own photographed
surface — rock, leaf litter, sand, scree — painted into the shapes of trees, hills, mesas or peaks and
then washed toward the haze by how far away they are, so the far things fade and the near ones go nearly
black. The ground the fight happens on shows its photographed surface too, lit along the lip where the moon
catches it rather than going flat black. In front of the fight, closest to the camera, a dark fringe of
growth — grass, fern or broken rock — shows the sky through its ragged top.

Every creature is a walk cycle, not a pose. The rig paints eight frames per creature at 2x, each
one a fresh painting of the same body standing in profile with the legs, arms, robe, mane, tail or
wings moved on by an eighth of a step: tapered limbs shaded across their width, cloth folds that
travel with the swing, fur strands, blood, exposed bone and glowing eyes. Each finished frame is
then inked: the body sunk into its own shadow, and a cool rim cut from the silhouette itself, so a
creature reads as a lit shape rather than a flat drawing. The frame shown is chosen from the ground
the creature has actually covered, so the feet stay planted and the stride matches the speed.

## Impact

A blow has weight. Every hit stops the world for a moment — the picture moves, the fight does not —
and throws the camera, which settles back onto the hunter. A shot through the head holds it longer. A
kill stops it briefly; a boss felled stops it far longer and slows time itself, so the beast's death is
a moment rather than a tick, and the slow climbs back to full speed as he falls.

The hunter is painted finer than the dead — five canvas pixels to the painted unit, against two and a
half for everything else — and he is lit as one figure rather than a set of parts: a hooded head with a
sliver of face and one lit eye above a blood-red scarf, a leather vest stitched over an oilskin coat,
shells on a strap across his chest, a cuffed sleeve ending in a gloved hand closed round the grip of
the rifle, a belt carrying a pouch and bone charms, and boots with soles and instep straps that step
and lift. His legs stride under the coat, the coat and its tattered hem swing behind them, and the
moon runs down his back in one unbroken edge.

The simulation runs on a fixed 1/60 step with a clamped accumulator.

## Painted characters

A creature can be a photograph instead of a drawing. An image painted by an image model on a flat
magenta backdrop, dropped into `assets/art/` under the name the sprite list gives, is loaded when the
creature is first drawn: the magenta is cut out, the fringe around the figure is cleaned off, the
figure is trimmed, scaled to the world, and centred on its own feet, so it stands exactly where the
painted one stood. The furthest point to its right is taken as the muzzle, so a shot leaves the barrel
it is holding. The drawing stays underneath as a fallback — no image, no change.

**Character art** on the title screen is where those sheets are ordered from. Every creature is
listed with the file it wants and whether that file is already there, and a prompt for each can be
copied to the clipboard: the shared style, the nine-pose layout the game expects, the creature
itself, and the flat magenta background. There is a prompt for all sixteen at once as well.

The layout is read, not assumed. The loader finds the poses by looking for the empty magenta gutters
between them, so a strip of four, a grid of nine, or one still all work, and a sheet that comes back
with a row of five instead of three still animates with what it has. More poses is simply a smoother
walk: nine is the sweet spot, since a bigger grid shrinks each figure.

The bosses are painted as sheets of nine too, in the same reading order, so a boss walks rather than
slides: its own weight carried from one foot to the other, slow and heavy, with the land shaking under it.
A boss fills its cell almost completely, so a boss sheet wants the largest image the model will give.

**World art** sits under the character sheets on the same screen, with the same mechanism, and a land is
painted in four layers: `world_woods.jpg` — the panorama behind the fight; `near_woods.jpg` — the trees
and objects standing in it; `ground_woods.jpg` — the ground the fight happens on; `fore_woods.jpg` — the
growth at the very front of it. The other lands take the same four names with `plains`, `desert` and
`mountains` in place of `woods`, so there are sixteen prompts in all.
The three later lands ship with panoramas only. Add any extra layer names (near, ground, fore) to the corresponding artLayers array in src/levels.js when installing custom images. JPEG files load first, followed by PNG and JPEG files with the longer extension.

The panorama stands whole, as a background. The other three are cut out of their flat magenta backdrop,
trimmed to what is painted, and tiled along the floor: the trees and objects stand behind the fight at the
middle depth, the ground runs under it in place of the photographed surface, and the growth at the very
front shows the sky through its ragged top. Whatever is missing stays drawn, so a land can be painted one
layer at a time.

## Movement

A pose sheet is not an animation on its own, so every body is also moved by the simulation. A
walking creature is not a picture sliding along the ground: it carries its weight onto each foot and
lifts over it, bob twice a cycle, narrows and widens as it does, and leans the way it is going. The
hunter adds what the ground does to him — he stretches as he leaves it, folds as he lands, leans into
a dash, and kicks back on his heels with every shot, the muzzle flash riding the same transform so
the shot still leaves the barrel. Standing still, he breathes rather than freezing.

## Blood

Every creature has a body and a head, and they are what a shot is aimed at and what it hits — never
the ground it stands on. The gun aims at the body of most of them and at the head of every fifth, so
most shots land in the body and some go high. A shot through the head does 2.2× the damage, always
crits, and takes the head apart: bone, brain and a great deal of blood, thrown and falling.

Every hit opens the wound before anything dies: blood is thrown out along the shot — matte and
dark, never a glow — and every drop falls under gravity, so nothing hangs in the air. A drop that
reaches the floor leaves a splash lying on it and is gone from the air. The splashes are painted, not
drawn as ellipses: four different shapes, each a pool built from overlapping lobes so its edge is
never a circle, the ground soaked dark around it, a wet shine left in the middle and the rest of the
blow thrown out as drops and strings of spatter, then squashed onto the floor so it lies there
instead of facing the camera. With **Serrated Rounds** the cut stays open: a wounded creature keeps
dripping single drops from the wound while it bleeds out.

## Rust preview

Serve the project over HTTP and open [the targeting preview](./classic.html?targeting=rust). See [engine notes](engine/README.md) for build and test commands.
