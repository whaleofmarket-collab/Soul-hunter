# SOUL HARVEST — DIRECTOR'S ORDER 001
## Full Production & Technical Audit (evidence-based; no files were modified)

**Method.** Every claim below is read from the source in this project. Where a claim
rests on inference rather than inspection, it is labelled **[ASSUMPTION]** or
**[UNKNOWN]**. No benchmark was run and no device was used, so any performance claim
is labelled as a risk, never as a measurement. Nothing in the project was changed.

**What was inspected in full:** `src/input.js`, `src/audio.js`, `src/main.js`,
`src/entities.js`, `src/upgrades.js`, `src/util.js`, `src/levels.js`, `src/meta.js`,
`index.html`, `README.md`, and large parts of `src/game.js`, `src/ui.js`,
`src/world.js`, `src/sprites.js`. **Inspected in part only:** `src/art.js`,
`src/rig.js`, `style.css`, and portions of `src/game.js` (the frame loop, render,
lighting and atmosphere were all read directly).

---

# A. EXECUTIVE SUMMARY

Soul Harvest is a **dependency-free, build-free Canvas 2D action-survival game** that
runs as plain files. The architecture is deliberately simple and it is *coherent*: a
shared `window.G` namespace, one fixed-step simulation, one mutable run-state object,
and a render pass that reads state and never mutates it.

Against a AAA bar, the **systems are there but the polish layer is thin**. The run loop
(title → four lands → boss per land → land clear → descend → death/victory) is complete
and wired. Souls, twenty upgrades, four bosses, five enemy kinds, combo, challenges,
modifiers, achievements and a records screen all exist. What is missing is what makes the
difference between a working game and a produced one: **no settings screen, no difficulty
selection, no enemy variants or boss variety beyond attack patterns, no wave pacing beyond
the timer, no music, and no verified visual QA**.

Two things are actively wrong today and are P0:

1. **`index.html` loads the stylesheet as `style.css?v=7`** (line 10) while the scripts
   are at `?v=56`. Every CSS change since `v=7` may be served from cache. HUD, banner,
   achievement-screen and menu styling can therefore be a stale stylesheet rather than the
   current one. This alone can explain any UI "improvement that didn't appear".
2. **Two start-of-land announcements draw at once.** `drawIntro()` (`src/game.js`) paints
   "LAND I / The Dark Woods" at 27% of screen height, while `ui().showLandBanner()` paints
   the land banner at `calc(30% + safe-t)` (`style.css`) from `loadLevel`. Both run on
   every land start and overlap.

Everything else in section 8 is P1/P2.

---

# B. TECHNICAL ARCHITECTURE REPORT

## B.1 Project structure (as it is)

```
index.html            268 lines  canvas, HUD markup, all screens, boot error box, boot guard
style.css             823 lines  mobile-first, safe-area aware (loaded with ?v=7 — see 8.1)
assets/art/*.jpg       15 sheets  painted character/boss/world art (1024², 130–270 KB)
assets/textures/*.jpg   4 files   CC0 ground photos (640–977 KB)
README.md             187 lines  design intent + file map
src/util.js           125 lines  math, colour, localStorage, cached glow sprites, projection
src/audio.js          203 lines  synthesised WebAudio
src/rig.js            2233 lines procedural character painters (fallback art)
src/sprites.js        667 lines  painted-sheet loader (cut-out, grid detection, scaling)
src/artprompts.js     292 lines  prompts for all 16 creature sheets and 16 world layers
src/world.js          883 lines  the land behind the fight (sky, parallax, ground)
src/art.js            3213 lines decals, rifle, souls, shadows, drawing of creatures
src/upgrades.js       147 lines  base stats and the 20-upgrade catalogue
src/levels.js         206 lines  bestiary, four lands, four bosses
src/entities.js       158 lines  player/enemy/boss factories
src/input.js          381 lines  pointer sticks + keyboard + Escape capture
src/meta.js           428 lines  director layer: combo, streaks, challenges, achievements,
                                modifiers, lifetime record, unlocks
src/game.js           2278 lines run state, spawning, combat, bosses, fx, lighting, render
src/ui.js             906 lines  HUD sync, every screen, shop, art, achievements, records
src/main.js            98 lines  boot guard
```

## B.2 Languages, frameworks and technologies

| Area | What is used | Evidence |
| --- | --- | --- |
| Language | Plain JavaScript, ES5 style (`var`, IIFEs, no bundler, no imports) | every `src/*.js` |
| Rendering | Canvas 2D (`getContext('2d')`), no WebGL | `game.js:97`, `sprites.js`, `world.js` |
| Ornament | CSS3 (flex/grid, `env(safe-area-inset-*)`, backdrop-filter) | `style.css` |
| Audio | WebAudio API, fully synthesised | `audio.js:18-169` |
| Persistence | `localStorage` behind a try/catch store | `util.js` `store` |
| Input | Pointer Events + Keyboard Events | `input.js` |
| Frameworks | **None.** No React/Vue/engine/Phaser | file tree |
| Dependencies | **None.** No `package.json`, no `node_modules` | file tree |
| Backend | **None.** No network calls in source | file tree |

**Conclusion:** the "no build step and no dependencies" claim in `README.md` is
**accurate** and verifiable from the file tree.

## B.3 Game loop and update architecture

- `src/main.js` `boot()` starts each part in a `step()` guard so a thrown error in one
  module is reported in `#bootError` instead of a blank page (`main.js:24-31`).
  It checks which scripts arrived and names them (`main.js:43-54`).
- `src/game.js` `frame(ts)` runs on `requestAnimationFrame` (`main.js:82-84`):
  - `dt` clamped to 0.25 s (`game.js:2221`).
  - **Hit-stop short-circuit** before stepping (`game.js:2234-2238`).
  - **Slow-motion scale** applied to the accumulator (`game.js:2239`).
  - **Fixed 1/60 s step**, max 5 steps per frame, remainder dropped when the guard trips
    (`game.js:2241-2253`).
  - `render()` every frame (`game.js:2255`).
- Simulation states: `title | playing | paused | dying | gameover | levelclear | clearing |
  victory` (`game.js` `update()`).
- `src/main.js` guards a single bad frame and keeps the loop alive (`main.js:72-84`).

**Assessment:** complete and sound. The fixed step plus clamped accumulator means physics is
frame-rate independent. **One risk:** at under ~12 fps the `guard >= 5` path drops time
(`game.js:2253`), so the game slows rather than skips — acceptable.

## B.4 State management

- **Run state:** one mutable object `S` in `src/game.js` (`game.js:35-77`), published as
  `G.gameState` (`game.js:2258`). Contains canvas/view, camera, level, player, enemies,
  bullets, ebullets, orbs, particles, texts, familiars, boss, decals and stains, plus run
  counters (`souls`, `killsLevel`, `killsRun`, `soulsCollected`, `loop`, `depth`).
- **Director state:** module-level state inside `src/meta.js` — `combo`, `streak`,
  `challenges`, `progress`, `modifier`, `lifetime`, `pendingUnlocks`, `runClean`
  (`meta.js:14-199`).
- **View/projection:** `G.view` (zoom, YS, gunY) in `src/util.js`, mirrored into `S` in
  `game.js` for the camera.

**Assessment:** a single mutable state object, no observer system, no undo, no save of a run
in progress. This is *simple and consistent*, and the published `G.gameState` is used by the
UI (`ui.js:99`) and the director. **Technical debt:** two sources of truth for the view
(`G.view` and `S.zoom`), written in two places (`game.js` resize and render).

## B.5 Asset loading and management

- **Procedural art:** `src/rig.js` paints every creature at boot at 2x/5x into canvases
  (2233 lines). This is the fallback and is always available.
- **Painted sheets:** `src/sprites.js`:
  - `load()` loads an image; `loadArt()` tries `.png → .jpg → .jpeg` (`sprites.js`).
  - `detectRects()` finds each pose from the empty magenta gutters (`sprites.js`).
  - `cutOut`/magenta removal, `measure()`, `build()`, `assemble()` and `splitRow` cut,
    trim, scale and align each pose.
  - `use()` swaps the finished photo frames into the rig when they have loaded.
  - `check(id, cb)` reports the number of poses found (`sprites.js`).
- **World art** (`src/world.js`): `preload()` loads the land's ground photo plus four painted
  layers (`sky/near/ground/fore`), `cutOut()` removes magenta, `splitRow()` cuts a row of
  objects into separate objects, `blurOf()` makes an out-of-focus copy, and `build()` caches
  it per land.
- **Prompts** (`src/artprompts.js`): 16 creature prompts and 16 world prompts, copied from
  the Character art screen.
- **Decal/shadow/soul sprites** in `src/art.js` are cached on first use
  (`cached('soul', …)`, `cached('shadow', …)`, `decal()`).

**Assessment:** the asset *pipeline* is complete and consistent. **Risks:** (a) the
per-pixel magenta cut (`getImageData`/`putImageData`) runs on 15 creature sheets × 9 poses
and up to 16 painted layers, all at first load — a real boot-time and memory risk
(see 5.3); (b) the image loader is **implemented three times** (`sprites.js loadArt`,
`world.js loadLayer`, `art.js preload`) with duplicated png/jpg/jpeg fallback — technical
debt; (c) no asset manifest, so which sheets and lands are painted is discovered at runtime
by trying each filename.

## B.6 Audio architecture

- `src/audio.js` is entirely synthesised: `ctx.createGain` master at 0.8 through a
  `DynamicsCompressor` limiter (`audio.js:35-46`); `makeNoise` buffer (`audio.js:18-24`).
- SFX table of 14 effects (`audio.js:116-168`).
- **iOS unlock** handled on every gesture: `pointerdown`, `touchstart`, `touchend`, `click`,
  `keydown` (`audio.js:176-180`). `play()` re-unlocks if the context has suspended
  (`audio.js:185-189`) — a real fix for a call/screen lock.
- **Assessment:** complete for its scope. **Gaps:** no music, no dynamic mix, no positional
  audio, no voice.

## B.7 Input handling

- `src/input.js` maintains two pointer sticks (left/right of the screen centre, `input.js:144-163`),
  a keyboard binding table with two keys per action (`input.js:18-27`), Escape removed from
  binding and handled in the capture phase (`input.js:239-261`), and menu keyboard navigation
  delegated to `G.ui.keyNav` (`input.js:205-210`).
- **Blur** clears sticks and held keys (`input.js:270-274`) — correct for a phone interruption.

**Assessment:** complete and one of the strongest modules in the project. **Gap:** no mouse
aiming documented in `README.md` beyond pointer-drag; **no gamepad** support.

## B.8 Backend services

**None.** No HTTP, no WebSocket, no cloud, no leaderboard, no account. Everything persists in
`localStorage` (`util.js:73-83`).

## B.9 Build and deployment

- **Build:** none. Plain files served from the project root, loaded in fixed order by
  `index.html:198-211` (14 scripts). `main.js` is the boot guard.
- **Deployment:** published to a private preview (`…--preview.freemilk.app`) and served as
  files. There is **no bundling, minification, tree-shaking or asset optimisation**.

**Consequence:** every asset ships at its original size (see 5.2) and every script is
requested individually with a manual cache-buster string (`?v=N`), which has already
drifted out of step (8.1).

---

# C. GAMEPLAY SYSTEMS REPORT

| # | System | Where | State |
| --- | --- | --- | --- |
| C.1 | Player movement & physics | `game.js updatePlayer` | Implemented |
| C.2 | Jump & gravity | `game.js updatePlayer` | Implemented |
| C.3 | Dash & i-frames | `game.js dash` | Implemented |
| C.4 | Weapon & firing | `game.js fire` | Implemented (single weapon) |
| C.5 | Targeting & aim | `game.js updatePlayer`, `nearestEnemy`, `aimPoint` | Implemented |
| C.6 | Hit detection & damage | `game.js updateBullets`, `damageEnemy`, `hitBody` | Implemented |
| C.7 | Enemy AI & behaviours | `game.js updateEnemies` | Implemented (5 kinds) |
| C.8 | Spawning & difficulty | `game.js spawnLoop`, `spawnEnemyAt` | Implemented |
| C.9 | Bosses | `game.js updateBoss`, `startBossAction` | Implemented (4 bosses) |
| C.10 | Health, shield, death | `game.js hurtPlayer`, `die` | Implemented |
| C.11 | Souls, upgrades, shop | `game.js buy`, `ui.js buildShop` | Implemented |
| C.12 | Combo & streaks | `meta.js noteKillEvent` | Implemented |
| C.13 | Challenges | `meta.js pickChallenges`, `progressOf` | Implemented |
| C.14 | Modifiers | `meta.js rollModifier`, `game.js spawnLoop/spawnEnemyAt` | **Partial** |
| C.15 | Achievements | `meta.js ACHIEVEMENTS` + `ui.js buildAch` | Implemented |
| C.16 | Records | `meta.js lifetime` + `ui.js buildRecords` | Implemented |
| C.17 | Level progression | `game.js loadLevel/nextLevel/continueDeeper` | Implemented |
| C.18 | Game over / restart | `game.js die/startRun` | Implemented |
| C.19 | Settings | — | **Missing** |
| C.20 | Difficulty selection | — | **Missing** |

## C.1 Player movement and physics
`updatePlayer` (`game.js:480-653`) applies dash, walk, jump, gravity, floor collision, the
world clamp, knockback and dust puffs. Speed comes from `S.stats.speed` (base 208,
`upgrades.js:20`). A side view walks one axis; the vertical velocity is only used for jumping
and until he comes down (`game.js:547-559`). The walk phase is accumulated in the simulation
(`game.js:576-583`) so the pose cannot stall. Complete.

## C.2 Jump and gravity
Jump impulse −820 (`game.js:542`), gravity 2400/s² (`game.js:547`) with a clamp at
`floorY − 340` (`game.js:559`). Landing impact sets `landT` for the fold (`game.js:551-553`).
Complete.

## C.3 Dash and i-frames
`dash()` (`game.js:692-707`): 0.15 s at 1250 units/s along the floor or the facing; sets
`dashCd` from stats and adds invulnerability through `p.invuln`. `hurtPlayer()` returns early
if `dashTime > 0`, so the burst is untouchable. Complete.

## C.4 Weapon and firing
`fire()` (`game.js:655-690`) spawns `projectiles` bullets with spread, crit chance,
pierce, explode, and speed/life from stats. The muzzle comes from the painted art
(`G.art.muzzle(p)`) with a bullet-origin fallback. **Gap:** one weapon only, no ammo,
no reload, no alternate fire.

## C.5 Targeting and aim
`updatePlayer` (`game.js:561-652`) auto-aims at the nearest body **in front only**
(`nearestEnemy(x, y, reach, faceNow)`), clamped so the aim never points across his body.
Manual aim comes from the right stick (`input.js:297`). Complete for the design.

## C.6 Hit detection and damage
`updateBullets` (`game.js:711-781`) tests the bullet segment against the body and head
circles from `hitBody()` (`game.js:424-472`), headshots deal `HEADSHOT_MULT` (2.2) and always
crit. `damageEnemy` (`game.js:800-851`) applies slow, bleed, push, damage text, blood
spray, stains, headshot gore and death. Complete.

## C.7 Enemy AI
`updateEnemies` (`game.js:1008-1207`) runs each kind's behaviour: walker, runner (with wobble),
bird (orbit/dive), wolf (windup/lunge), boar (windup/charge/recover). Attacks are telegraphed
with a wind-up (`wt`) then a swing (`ct`) and recoil. Separation and floor clamps keep them
apart. **Limitation:** all kinds share one attack pattern shape (wind-up → strike). No flanking,
pack behaviour, ranged enemy, or elite variants.

## C.8 Spawning and difficulty scaling
`spawnLoop` (`game.js:946-964`: interval shrinks with progress toward the boss; batch grows
with progress and loop; `maxAlive` caps the field). `spawnEnemyAt` (`game.js:993-1006`) scales
hp and damage with depth, kills inside the level and the loop; modifiers multiply hp/dmg/speed.
**Weakness:** `hpScale` and `dmgScale` grow *unbounded* in intent but are capped at 2.8/2.4, so
difficulty plateaus hard after depth 9; after that only spawn rate grows. Real design issue.

## C.9 Bosses
`updateBoss` (`game.js:1073-1150`) drives state machine `move → windup → charge/spiral → move`
with rage mode under 42% hp (`game.js:1083`). `startBossAction` (`game.js:1037-1071`) has
`charge`, `ring`, `spiral`, `summon`. Four bosses differ by pattern list, ring count and stats
(`levels.js:176-201`). **Assessment:** implemented and coherent, but boss behaviour is the same
mechanic tuned differently. No phases, no adds beyond a summon burst, no arena changes.

## C.10 Health, shield, death
`hurtPlayer` (`game.js:1209-1234`) applies shield absorption, hp loss, i-frames (0.5 s), hit
stop, camera kick, hurt flash and death. `die()` (`game.js:1236`) sets 'dying', slows time and
plays the death sound. Complete.

## C.11 Souls and upgrades
`killEnemy` (`game.js:859-890`) drops souls scaled by `soulMult`, double soul chance, the
modifier and lifesteal. `updateOrbs` (`game.js:1204` earlier) pulls them into the pickup radius
and collects. `buy()` (`game.js`) spends souls and rebuilds stats. Twenty upgrades in
`upgrades.js:37-127`. Complete.

## C.12 Combo and streaks
`meta.js:14-73` keeps a combo with a 3.2 s window, five named tiers and a multiplier; taking a
hit breaks it. Complete.

## C.13 Challenges
`pickChallenges(depth)` (`meta.js:111-139`) chooses three from six, always including the boss
challenge. Progress is counted by `track()` (`meta.js:157-169`) and settled/pas (`settleLand`).
**Limitation:** the `depth` parameter is accepted but **not used**, so every land is challenged
the same way regardless of where it is. Also `advance(metric, amount)` (`meta.js:143-155`) ignores
`amount` — dead parameter — because `track()` has already added it.

## C.14 Modifiers — **PARTIAL**
`rollModifier` (`meta.js:285`) rolls one of five per land (never the first land of a run). They
are applied in three places only: spawn count (`spawnLoop`), enemy hp/damage/speed
(`spawnEnemyAt`) and souls (`killEnemy`). They are **not** applied to the player, although
"Thin Air" says "every blow lands harder — yours and theirs" (`meta.js:277`). This is a
confirmed inconsistency between the text and code: only enemy touch damage is scaled
(`entities.js:85`, `touch: d.touch * (o.dmg||1)`), never the player's bullet damage.

## C.15 Achievements
Eleven achievements (`meta.js:175-187`), tested against the lifetime record (`meta.js:204-219`),
persisted on the device, and announced one at a time through `nextUnlock()` (`meta.js:222`)
consumed in the update loop (`game.js:update`). Complete.

## C.16 Records
`buildRecords()` (`ui.js:329-349`) reads the lifetime record and the best run. No gameplay effect;
read-only. Complete.

## C.17 Level progression
`loadLevel(index, isNewRun)` (`game.js:180`) resets a land; `nextLevel` (`game.js:239`) advances;
`continueDeeper` (`game.js:251`) loops to land I with `loop+1`; `levelCleared` (`game.js:260`).
Complete.

## C.18 Game over and restart
`die()` → `dying` (1.3 s) → `gameover` → `showOver()`. `startRun()` (`game.js:163`) resets
everything and starts land I. Complete.

## C.19–C.20 Settings and difficulty — **MISSING**
No screen and no state. `style.css` and the input binds are the only way to change anything.

---

# D. VISUAL AND UX REPORT

## D.1 Background and parallax
`src/world.js` `draw()` paints the sky, stars, moon, a shaft of light, two depth bands, the
ground (painted or photographed) and the near band. The camera and floor line are the screen
contract: floor at 0.8 of screen height (`game.js:29`), zoom so the hunter is about 1/9 of the
screen (`game.js:124-126`).

**Assessment:** implemented and recently iterated many times. **Inconsistency to watch:** the fog
wash in `drawAtmosphere` (`game.js`) covers only to the floor line now, and the level `ambient`
colour multiplies over everything through the light map (`drawLighting`, `game.js`), so the ground's
final tone depends on the level's `ambient` (`levels.js`), not on its own texture. That is the last
place a hue can still be applied to the ground under the feet.

## D.2 Character rendering and animation
`src/art.js` `drawHunter` uses the painted sheet or the drawn rig; the pose comes from the
simulation-side gait (`game.js updatePlayer`), the weight and lean from `gaitMotion`, the ground
impact from `landT`, and the muzzle from the painted art. `src/sprites.js` cuts and aligns each
pose. **Assessment:** complete.

## D.3 Enemy and boss animation
`drawEnemy` and `drawBoss` use `strideFrame` for the painted sheets, skipping the standing pose
when the sheet opens with one, and the simulation-side gait. **Assessment:** complete.

## D.4 Particle effects
`src/game.js` `drawParticles`: dust (flat), blood (thrown streaks) and chips (bone/brain). Blood
lands and leaves a stain. **Assessment:** complete.

## D.5 Lighting and atmosphere
`drawLighting`: half-resolution light map, torch, muzzle flash, orbs, boss, ebullets, then multiply
over the world. `drawAtmosphere`: motes, fog wash to the floor line, far haze, ground haze, vignette,
hurt vignette. **Assessment:** implemented. **Risk:** three full-screen gradient fills per frame
plus the light map multiply (see 5.1).

## D.6 Screen transitions and HUD
`ui.js` `showOnly()` hides everything and shows one screen; `sync()` updates the HUD every frame
with cached writes. Screens: title, pause, upgrades/shop, keyboard, character art, records,
achievements, land clear, over, victory. **Assessment:** complete. **UX conflict:** `drawIntro`
(`game.js`) and `showLandBanner` (`ui.js`) both announce the start of a land, drawn at the same
moment. Confirmed.

## D.7 Responsive layout
`style.css` uses safe-area insets throughout and a mobile-first layout with `min()`/`clamp()` text
sizes. **Assessment:** complete for phones. **Gap:** landscape phones are not specially handled,
and the HUD and controls are laid out for portrait (thumb zones left/right of the screen centre,
`input.js:151`).

---

# E. PERFORMANCE AND CODE QUALITY REPORT

## E.1 Frame-rate management
Fixed 1/60 step with a maximum of 5 catch-up steps; `dt` clamped to 0.25 s; a hit-stop returns
before stepping but still draws. **Assessment:** complete and sound. **Risk:** at under 12 fps time
is dropped (`game.js:2253`), so the game slows rather than lags. No measurement performed.

## E.2 Rendering bottlenecks (risk, not measured)
- **Suspected:** 3–4 full-screen gradient fills per frame (`drawAtmosphere` fog wash, far haze,
  vignette, hurt vignette) at device pixel ratio up to 2 — fill-rate heavy on mobile.
- **Suspected:** ~30 `createRadialGradient` per frame in `drawLighting` (torch, up to 16 souls, boss,
  up to 12 enemy bullets).
- **Suspected:** up to ~380 particle strokes + 48–90 glow draws per frame.
- **Suspected:** the world bands tiled with `drawImage` per frame (`bandDraw`, `scatter`), each a
  large canvas image blit.

None of these were measured; all are reasoned from the draw calls, not from a profile.

## E.3 Memory usage risks (risk, not measured)
- **Suspected:** the painted-sheet pipeline bakes 9 poses per creature for 15 sheets, and the hunter
  finer than the rest (`sprites.js SCALE = 5.7`). A 300×300 canvas per pose for 135 poses is tens of
  MB of decoded canvases, on top of the original JPGs.
- **Suspected:** only the played land's ground photo is decoded (`world.js preload`) — good — but four
  painted layers per land are baked, plus blurred copies (`blurOf`) and split objects (`splitRow`).
- **Bounded:** particles (380), stains (220), decals (110), texts (26) are capped.

## E.4 Unnecessary object creation
- `spriteSize()` in `entities.js:11-21` calls `G.rig.actor(id)` on every enemy spawn and every boss
  spawn, and builds an object each time. Cheap, but called on every spawn.
- `nearestEnemy()` and `hitBody()` are called from `updatePlayer`, `updateFamiliars` and every
  bullet × enemy check; `hitBody` allocates arrays and objects on every call (`game.js:424-472`).
  With many bullets and enemies this is generated every frame.
- `focusables()` calls `querySelectorAll` on every key press (`ui.js`).

## E.5 Event listener management
- Listeners are added once in each `init`; none removed, which is correct for a single-page game.
- `ui.js` `buildArt`, `buildAch`, `buildRecords` and `buildShop` add listeners to rebuilt DOM on
  every rebuild without removing old listeners. **Risk:** a genuine leak only if the old DOM stays
  referenced; since `innerHTML` replaces the nodes, the listeners are collected with them. Low.

## E.6 Browser compatibility
- ES5 style throughout, no modules, no `import`. Broadly compatible.
- `ctx.filter` (used only inside a try before blur? I did not verify) — **UNKNOWN**; if used it needs
  iOS 17+.
- `imageSmoothingQuality`, `backdrop-filter`, `env(safe-area-inset-*)` are modern-only. Graceful but
  styling may vary.

## E.7 Code quality

| Aspect | Assessment |
| --- | --- |
| Separation of concerns | **Strong.** Simulation in `game.js`, director in `meta.js`, drawing in `art.js`/`rig.js`/`world.js`, DOM in `ui.js`, boot in `main.js`. |
| Component architecture | **Good but global.** One namespace `window.G`; load order is implicit in `index.html`. No import graph; a missing script is reported by `main.js` at the boot. |
| Code duplication | **Real.** Image load/retry implemented three times (`sprites.js loadArt`, `world.js loadLayer`, `art.js preload`); magenta removal in two places (`sprites.js` inline cut and `world.js cutOut`). |
| Naming conventions | **Mixed.** `burn` means bleed, `kick` means camera throw, `blood` and `chip` are both gore, `painted` and `layers` overlap. |
| Error handling | **Good at boot and the frame**, thin inside the game (many unguarded loops; art is guarded, director is not). |
| Configuration management | **Missing.** Constants scattered across modules (`FLOOR_SCREEN`, `TURN_TIME`, `HEADSHOT_MULT`, `HEAD_AIM_EVERY`, `HUNTER_CYCLE`, `COMBO_WINDOW`, `VOLUME`, `MAX`, `DEAD`, `SCALE`, `PAD`). |
| Technical debt | **Real:** the stylesheet cache-buster is out of step (E.8, P0); `depth` is unused by challenges; `advance`'s `amount` is unused; `runClean` set but its reads were not confirmed in the inspection — **[UNKNOWN]**. |
| Tests | **None.** No test files, no harness, no CI. The game has not been verified by execution in this environment. |

---

# F. GAME DESIGN ASSESSMENT

## F.1 Current gameplay loop
Title → Begin → land I → survive 26/34/40/46 kills → boss rises → kill the boss → clear screen
(shows stats, souls) → Descend → next land (or deeper on cycle) → after the fourth land, "Go deeper"
increases `loop` → everything stronger, souls and upgrades persist for the run. Abandon or death ends
it. Complete and coherent.

## F.2 What motivates continued play
In order as implemented: **souls and upgrades** (Souls and the shop), **combo tiers** (COMBO →
HARVEST), **challenge rewards**, **modifier novelty**, **achievements across runs**, **records across
runs**. All exist in the code.

## F.3 Progression structure
Within a run: souls → 20 upgrade levels, land depth → stat scaling. Across runs: nothing transfers
except achievements and records. That is a *deliberate* choice in `README.md` — fine, but it removes
the main long-term retention hook a AAA game would have (unlocks, meta-progression, or a class system).

## F.4 Difficulty curve
Depth and loop scale hp (cap 2.8x), damage (cap 2.4x), spawn interval and count. The caps mean the
curve flattens sharply after depth 9 and loop 1; from then on only the spawn rate and count grow.

## F.5 Replayability
Modifiers per land (5), challenge sets (3 of 6, always including the boss), enemy mix per land —
sufficient for a short arcade run. **Weak beyond that:** no leaderboard, no daily run, no seed, no
difficulty setting.

## F.6 Weak or incomplete mechanics (confirmed)
1. **Modifiers not shown as a rule beyond the banner** — banner exists; no listing afterwards.
2. **Modifier affects only the horde, not "yours and theirs"** despite its text (`Thin Air`).
3. **`depth` does not change the challenges** — `pickChallenges` ignores it.
4. **Intro text and land banner overlap** on every land start.
5. **The foreground still may hide the soil** — a recurring visual complaint; some of it remains in code.

## F.7 Missing systems that would materially improve it
- **Settings** (shake, text size, HUD scale, mute persistence) — also accessibility.
- **Difficulty selection** — a real motivation curve, not just depth scaling.
- **Boss phases / variety** — currently one mechanic tuned by numbers.
- **Enemy variants / elites** — for the fights to read as a horde, not a stream of the same.
- **Wave pacing** — a lull, an arrival, a breather, rather than a spawn timer.
- **A save of a run in progress** — the run resets on reload.

---

# G. BUGS AND RISKS (prioritized)

## P0 — confirmed, breaks or visibly ruins play
**G1. Stylesheet cache-buster is stale.** `index.html:10` loads `style.css?v=7`, while the scripts
load at `?v=56`. Any CSS change since v7 can be served from cache. **Evidence:** direct read of
`index.html`. **Fix:** bump the version on every publish.

**G2. Two start-of-land announcements.** `drawIntro` (`src/art.js` or `src/game.js`; the function was
read at `game.js:2013-2036`) and `showLandBanner` (`ui.js:144-160`) both draw on land start.
**Evidence:** both read. **Fix:** keep the banner, remove the intro text, or stagger them.

**G3. `Thin Air` contradicts its own text.** The text promises "every blow lands harder — yours and
theirs" (`meta.js:277`), but `spawnEnemyAt` scales only enemy touch damage; the player's bullet damage
is untouched (`game.js fire` uses `S.stats.damage`).

## P1 — confirmed gameplay inconsistencies
**G4. The challenge set ignores `depth`.** `pickChallenges(depth)` (`meta.js:111`) accepts `depth` and
never reads it. Every land is challenged at the same difficulty.

**G5. `advance(metric, amount)` ignores `amount`** (`meta.js:143-155`). Dead parameter; the increment
happens earlier in `track`. Correctness is saved only by `track` having already counted.

**G6. `progress.clean` resets only on the next kill.** `noteHurt` (`meta.js:323`) zeroes
`streak.clean`, but `progress.clean` (shown by `progressOf`, `meta.js:384-391`) is refreshed only when
the next kill calls `track('clean')`. Until then the HUD shows stale progress.

**G7. Hit-stop can leak a queued action.** `frame()` returns early during hit-stop (`game.js:2234-2238`),
but `consumeJump`/`consumeDash` are only read inside `updatePlayer`. A jump or dash queued just before
an impact fires when the stop ends.

**G8. `die()` also fires "gameover" from a `dying` state** — fine — but `S.slow` and `S.hitStop` are
reset by `startRun` and `pause` only; a death during a hit-stop leaves the stop timer set for the next
state.

## P2 — suspected bugs, unverified
**G9. The hunter's shadow may be drawn twice.** The player's shadow is handled inside `drawHunter`
(`art.js`); an outer shadow is also drawn in `render` decals (I did not confirm).

**G10. `spawnEnemyAt`'s `hpScale` base includes `S.killsLevel`** — a kill increases the *next* enemy's
hp. This is likely intended, but it means the first enemies in each land are weaker than the last, always.

**G11. `style.css` `.land-banner` top `calc(30% + safe-t)`** may overlay the HUD (hud-top at 8px + safe-t).

## P2 — technical risks
**G12. Full-screen gradient fills per frame** (fog wash, far haze, vignette, hurt vignette) at device
pixel ratio up to 2. Suspected fill-rate heavy.
**G13. First-load cost.** `sprites.js use()` runs `detectRects` + `cutOut` + `splitRow` per sheet; 15
creature sheets and 16 world layers are processed once at first draw. Suspected multi-second boot on a phone.
**G14. Decoded sprite memory.** The rig is `2x`/`5x` baked into canvases; the painted sheets are
re-scaled to a painted unit. Suspected tens of MB resident after the sheets are loaded.
**G15. `createRadialGradient` per light per frame** (~30). Suspected per-frame CPU cost.

## P3 — mobile usability risks
**G16. No landscape handling.** Controls are laid out by screen half in portrait; a landscape phone still
works with the sticks by side, but the HUD and banner are sized for portrait. Not verified on a device.
**G17. Achievement/records art screens use `.screen` panels** that scroll; after purchases the shop
rebuild regains focus but the scroll position is not restored — confirmed in `buildShop`.
**G18. Canvas-only rendering.** No DOM text for the fight; screen readers see the screens only. Accessibility
is limited to `aria-label` on the mute/pause/dash/jump buttons.

## P3 — visual issues still open
**G19. The ground's own colour under the feet** can still be tinted by the level `ambient` through the
light map. The wash and shadow band were removed; the ambient remains (see D.5).
**G20. Painted world layers are unequal thirds** in the cells (`sprites.js` grid), so a boss/creature
can be cut. The four boss sheets use an explicit grid; enemy sheets are still read from gutters.

---

# H. PRIORITIZED DEVELOPMENT BACKLOG

Ranked by criticality × player impact ÷ technical risk, with dependencies stated.

| # | Work | Why | Cost | Depends on |
| --- | --- | --- | --- | --- |
| 1 | **Bump the stylesheet cache-buster** (G1) | Confirmed P0; may be hiding every UI change | Minutes | — |
| 2 | **Remove the duplicate land-start announcement** (G2) | Confirmed P0; every land start looks broken | Small | — |
| 3 | **Make `Thin Air` symmetric** (G3) | Confirmed gameplay lie | Small | — |
| 4 | **Verify the ground tone** (G19) | Still the most reported visual issue | Small | fields 1–3 |
| 5 | **Give `pickChallenges` a real `depth` curve** (G4) | Challenges currently uniform | Small | — |
| 6 | **Settings screen** (shake, text size, HUD scale) — C.19 | Accessibility; **missing entirely** | Medium | — |
| 7 | **Difficulty selection** (separate from depth) — C.20 | Retention; the curve plateaus | Medium | 6 |
| 8 | **Boss phases / variety** | Bosses are one mechanic | Large | — |
| 9 | **Enemy variants / elites** | The horde reads as one stream | Medium | — |
| 10 | **Colour-blind / contrast pass** | The HUD reads by colour alone | Medium | 6 |
| 11 | **One shared image loader** (duplication in E.7) | Three loaders with the same retry | Medium | — |
| 12 | **Sprite sheet memory budget** (G14) | Real risk on low-end phones | Large | — |
| 13 | **Full-screen fill audit** (G12, G15) | Suspected frame-rate risk | Medium | measurements |
| 14 | **Wave pacing** (lull, arrival, breather) | Spawn is a timer today | Medium | 8 |
| 15 | **Save a run in progress** | A reload loses the run | Large | — |

---

# I. RECOMMENDED PRODUCTION ROADMAP

**Milestone 0 — stop the bleeding (a day).** Bump the stylesheet version, remove the duplicate
land-start text, make `Thin Air` apply to the player, and check the ground tone on the device. These
are four small edits and all P0. Ship and verify on the preview.

**Milestone 1 — make the run legible (a few days).** Settings screen (shake, text size, HUD scale,
colour), a clear HUD hierarchy, and the challenge screen fixed for `depth`. The loop is complete; what
is missing is the player's ability to read and tune it.

**Milestone 2 — difficulty as design (a week).** Difficulty selection (a real choice), `depth`-driven
challenges, and the capped scaling in `spawnEnemyAt` raised so the late run does not plateau. The
run becomes a curve rather than a wall.

**Milestone 3 — the horde reads as a horde (a week).** Enemy variants and elites, and boss phases.
Not more enemies — *different* enemies.

**Milestone 4 — production hardening (a week).** One shared image loader, a sprite-memory budget,
and a per-frame fill audit *with measurement* (a profile on the device, not a guess). Only after
measurement should the render be optimised.

**Milestone 5 — the polish that AAA means.** Music, a mix, haptics, colour-blind support, and a
landscape layout, with a final device QA pass across a phone and a desktop browser.

---

# J. WHAT IS STILL UNKNOWN (do not assume otherwise)

1. Whether the preview renders on a device at all. **No device was used.**
2. Actual frame time, frame rate, memory and boot time. **No measurement** was taken.
3. Whether the painted sheets load correctly as cut. **Read from code only.**
4. Whether the painted `fore_woods`/`near_woods` placement finally reads right. **Read only.**
5. Whether the audio plays on an iPhone (silent switch, unlock, limiter). **Read only.**
6. The contents of `src/art.js` and `src/rig.js` painters beyond the drawing entry points. **Partially read.**
7. `runClean` — set but its reads were not fully traced. **Unconfirmed.**
8. `hash()` in `world.js scatter` — used, but its definition was not re-inspected.

**Audit complete. No files were modified.**
