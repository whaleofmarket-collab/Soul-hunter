# SOUL HARVEST — DIRECTOR'S ORDER 006
## Technical Feasibility Audit: PixiJS v8 + Rust/WASM
### Phase: research and analysis only. No production implementation authorised.
### No production file was modified. No dependency was installed. No renderer was replaced.

---

## 0. What this audit is based on

**Read from source in this session:** `src/game.js` (2278 lines, in full across several
reads), `src/input.js` (381), `src/audio.js` (203), `src/main.js` (98), `src/entities.js`
(158), `src/upgrades.js` (147), `src/levels.js` (206), `src/meta.js` (428), `src/ui.js` (906),
`src/world.js` (883), parts of `src/art.js` (3213), `src/rig.js` (2223), `src/sprites.js` (667),
`index.html` (268) and `style.css` (823).

**Fetched in this session:**
- PixiJS v8 launch post (WebGPU backend, dual WebGL, render groups, filters, GraphicsPath,
  `autoDetectRenderer`, vendor Bunnymark figures).
- Spine Runtimes Licence (each user of a Product needs a Spine Editor licence).
- MDN WebGPU API (limited availability; secure context; compatibility mode).
- caniuse WebGPU (Firefox unsupported; Safari partial 26–27; iOS 26+).
- Godot 4.7 web export docs (WebGL 2.0 only; no WebGPU; no C# web; no Forward+; audio and
  networking limitations; threads need COOP/COEP; tab pauses).

**Not available:** any device, profile or measurement of Soul Harvest itself. **Every performance
number below is either reasoned from the code, fetched from a vendor (and labelled as theirs), or labelled
as an estimate.** None is a measurement of this game.

---

# 1. THE EXISTING PROJECT

## 1.1 Dependency map (actual, from the load order in `index.html` and the calls in source)

Load order (index.html:198-211):
`util → sprites → artprompts → audio → rig → art → world → upgrades → levels → entities → input
→ meta → game → ui → main`

```
                          util.js  (root: math, colour, store, glow, view)
                             │  └── published as G.util and G.view
        ┌──────────┬─────────┼───────────┬───────────────┬──────────────────────┐
        ▼          ▼         ▼           ▼               ▼                      ▼
     audio.js   sprites.js  rig.js    artprompts.js   world.js            (levels.js
     (WebAudio)  (loads art)  (painters) (prompts)     (land, photo,band)    G.LEVELS,
        │          │  ▲        │  ▲        │                │                 G.BOSSES,
        │          │  └────────┼──┘        │                │                 G.ENEMY_TYPES)
        │          ▼           ▼           │                ▼                      │
        │      G.rig.actor   G.sprites.use │            G.backdrop          ────────┤
        │                                │                │                        │
        ▼                                │                ▼                        │
     game.js  ◄───────────── meta.js ─────┴──────────  ui.js ◄─────────────────────┘
     (run,          (combo, streaks,        (game reads meta, ui reads meta,     │
      spawning,      challenges,             game and world)                   │
      combat,        achievements,                                              │
      bosses,        modifiers,                                                 │
      lighting,      lifetime)                                                  │
      render)            │                                                     │
        │                │                                                     │
        └────────────────┴──────────────► ui.js ────────────────────────────────┘
                                          (screens, shop, art, achievements,
                                           records, keyNav)
```

**Actual cycles (not drawn):**
1. `game.js ⇄ ui.js` — `ui.sync(S)` reads the run each frame; `ui` calls `game.buy/pause/resume/
   openShop` and `game` calls `ui.showBoss/hideBoss/showClear/showOver/showVictory`.
2. `game.js ⇄ meta.js` — `game` calls `meta.noteKill/noteBossKill/modifier/settleLand`; `meta` is
   read by `ui` and only *published* by `game.js` as `G.gameState = S`.
3. `input.js → ui.js` — `input` calls `G.ui.keyNav`; `ui` calls `input.actionList/captureKey/reset`.
4. `rig.js ⇄ sprites.js` — `rig.actor(id)` calls `sprites.use(...)`, which calls back into
   `rig.actor` for measurements. This is a **bidirectional dependency on a global namespace**, not an
   import graph.
5. `sprites.js → rig` at *call time*: `spriteSize()` in `entities.js` calls `G.rig.actor()`.

| System | Reads | Written by | Published as |
| --- | --- | --- | --- |
| `S` run-state | everything | `game.js` | `G.gameState` (game.js:2258) |
| `G.view` | `game`, `art`, `world` | `util.js` | shared projection |
| `G.LEVELS` | `game`, `ui`, `world` | `levels.js` | data |
| `G.BOSSES`, `G.ENEMY_TYPES` | `game`, `entities`, `rig` | `levels.js` | data |
| `G.UPGRADES` | `game`, `ui` | `upgrades.js` | data |
| `G.meta` | `game`, `ui` | `meta.js` | director |
| `G.backdrop` | `game`, `ui` | `world.js` | land |
| `G.rig` | `art`, `entities`, `sprites` | `rig.js` | art |
| `G.sprites` | `rig`, `ui` | `sprites.js` | art loader |
| `G.artPrompts` | `ui` | `artprompts.js` | prompts |
| `G.util` | everything | `util.js` | shared |

**Key finding:** the project has **no explicit dependency declaration**. Everything depends on load
order in `index.html` and on `window.G`. There is **no import graph**, so a missing script is only
detected by `main.js` at boot (which names the missing modules, verified in `main.js:43-54`) and there
are **real load-order assumptions** (e.g. `rig.js` reads `G.BOSSES` and `G.ENEMY_TYPES` at paint
time, which happens after `levels.js` loads only because paint happens during the run).

## 1.2 Game loop and timing (actual)

`src/main.js` `boot()` → `requestAnimationFrame(tick)` (`main.js:82-84`); `tick` calls `G.game.frame(ts)`
inside a try/catch (`main.js:73-81`) that reports the first three frame errors and keeps looping.

`src/game.js` `frame(ts)` (`game.js:2218-2256`):
- `dt` clamped to 0.25 s (`2221`).
- **Hit-stop short-circuit**: if `S.hitStop > 0`, decrement and `render()` then return (`2234-2238`) —
  simulation frozen, picture still drawn.
- **Slow-motion**: `acc += dt * S.slow` (`2239`) with `slow` climbing to 1 (`2227-2231`).
- **Fixed 1/60 s step**, max **5 catch-up steps**, remainder dropped when the guard trips
  (`2241-2253`).
- `render()` every frame after stepping (`2255`).

**Actual bottleneck risk:** at <12 fps the guard drops time (`2253`), so the game slows rather than
skipping frames. **This is an integration hazard for any WASM or Pixi migration, because rendering and
simulation both live in one callback**. A PixiJS ticker or a WASM simulation would need to preserve this
exact step contract.

## 1.3 Rendering pipeline and draw-call patterns (actual)

`render()` (`game.js:2114-2211`):
1. `G.backdrop.draw(ctx, S)` — the land behind the fight (`world.js:549-806`): sky gradient, stars,
   moon, a light shaft, two tiled depth bands (`bandDraw`, 1–N tiles each), the ground (painted soil or a
   photo strip, tiled), the painted trees (one `scatter` per object).
2. decals — up to 110 `ctx.drawImage` with a rotate and a squashed size.
3. stains — up to 220 `ctx.drawImage` with an alpha.
4. souls — up to N orbs (`G.art.drawSoul`).
5. actors sorted by depth — `G.art.drawBoss`, `drawHunter`, `drawEnemy` per actor.
6. familiars (`drawFamiliars`), bullets (`drawBullets`), particles (`drawParticles`), texts (`drawTexts`).
7. **`G.backdrop.drawFront(ctx, S)` — the foreground painted after everything.**
8. `drawLighting(ctx)`, `drawAtmosphere(ctx)`, sticks, intro, `ui().sync(S)`.

**Draw-call pattern per frame (reasoned, not measured):** 2 tiled depth bands + 3–6 ground tiles +
1 foreground + 15 creature draws (each is a `drawImage` of a pose canvas + a tint overlay
`drawImage` when hit) + 110 decals + 220 stains + ~25 bullets (×3 draws each: two strokes + a glow) +
~380 particles (each a stroke or an arc) + up to 4 full-screen fills. **Order of hundreds of `drawImage`
and stroke calls per frame.** This is the number that PixiJS batching would change.

## 1.4 Entity and enemy update (actual)

`updateEnemies` (`game.js:1008-1207`): per enemy, gait from distance, slow/burn timers, behaviour by
kind, then an **O(n²) separation loop** (`1176-1201`) and a floor clamp pass. With `maxAlive` 8/10/12/14
(`levels.js:69,98,128,159`) that is ≤ 91 pair checks per frame, negligible.

**Actual cost driver:** `nearestEnemy` (`game.js:412-428`) calls `hitBody(e)` — which allocates
`{x, y, r}` objects and returns an array of 2 circles plus a chest and a head object **per enemy per call**
(`game.js:432-462`). It is called from `updatePlayer` for aim (`637`), from `updateFamiliars` per familiar
(`1472`), and from every *living* bullet in `updateBullets` (`730`). At 25 bullets × 15 enemies, that is
375 object-allocating `hitBody` calls per frame. **This is the largest measurable CPU allocation in the code,
and it is a real optimisation candidate independent of Pixi or Rust.**

## 1.5 Collision and physics (actual)

- Bullet vs enemy/boss: `segDist2` segment tests against head + body circles (`game.js:731-767`).
- Player vs enemy: `dist2` (`1155`, `1214`).
- Enemy/enemy: an O(n²) push-apart loop (`1176-1201`).
- The player jumps/falls under simple gravity (`547`) against a fixed floor (`549-559`), with knockback
  (`568-572`) and a world clamp (`574`).
- **Not implemented:** swept collision (bullets are point-segment tests, not swept shapes), ray casting,
  terrain collision beyond the floor plane, slope/step, or obstacle collision. All enemies walk on one line.

## 1.6 Particles and projectiles (actual)

- `bloodSpray`, `gore`, `spark`, `burst`, `puff` (`game.js:1410-1520`) all create plain objects into
  `S.parts`; caps are 380 and 340; the update is a simple velocity/gravity loop
  (`updateParticles`, `game.js:1360-1372`); chips and blood land and spawn stains.
- Bullets `S.bullets` and `S.ebullets` are arrays of plain objects with no cap on bullets or ebullets.

**Actual:** all particle work is in one JS loop per frame; the render is O(particles).

## 1.7 Assets and animation (actual)

- `src/sprites.js` `use()` loads a sheet once, `detectRects` from magenta gutters, `cutOut`/`measure` per
  pose, `build` bakes each pose into a canvas at `SCALE = 5.7`. `assemble` sizes poses against each other.
- `src/rig.js` `actor()` returns the photo frames when they arrive, otherwise 8 procedurally painted frames.
  `inkPass` adds the shadow and the rim by a canvas composite.
- `src/world.js` `preload` loads the land's ground photo and four painted layers, `splitRow` cuts a row into
  separate objects, `blurOf` makes a blurred copy.

**Actual memory, reasoned (not measured):** 15 creature sheets × 9 poses, each baked at `SCALE = 5.7`, a
300×300 canvas per pose for the hunter figure, gives **~135 pose canvases**, alongside the original JPGs.
This is a real memory risk with any renderer, and a PixiJS atlas would materially reduce it if the poses
were packed into one base texture (ordering below).

## 1.8 Input, audio, HUD, progression (actual)

- `input.js`: two pointer sticks, keyboard binds with Escape reserved and captured on `document` (capture phase,
  `input.js:242-261`), menus via `G.ui.keyNav` (`205-210`), keys cleared on blur.
- `audio.js`: WebAudio synth, 14 effects, limiter, iOS unlock on every gesture, `resume` on play.
- `ui.js`: HUD synced each frame with cached writes (`sync`, `168-230`), screens via `showOnly`, shop,
  achievements, records, key layout, keyNav (`focusables`/`moveFocus`/`keyNav`), all DOM.
- `meta.js`: combo, streaks, challenges, achievements, modifiers, lifetime, unlock queue.
- `main.js`: boot guard, names missing scripts.
- Progression: `loadLevel/nextLevel/continueDeeper` (`game.js:180-258`) and `startRun` (`163`).

**These are unchanged by PixiJS or Rust, because they are DOM, JSON and WebAudio.**

## 1.9 Build and deployment (actual)

- **No build step, no package.json, no dependencies.** Files are served as they are; `main.js` starts the game.
- Deployment: static preview; **no bundler, no minification, no versioning** beyond the manual `?v=N` strings,
  which **have drifted out of step** (`index.html:10` stylesheet at `?v=7`, scripts at `?v=56`).

---

# 2. PIXIJS FEASIBILITY (against this actual code)

## 2.1 The structural difference that matters

Canvas 2D here is **immediate mode**: every frame `render()` walks the state and draws. PixiJS v8 is a
**retained scene graph**: objects exist in a tree, are batched, and the renderer updates them. The migration is
therefore **not a rendering rewrite of calls; it is an inversion of ownership**. The simulation currently owns
everything and draws; with Pixi, the renderer owns display objects and the simulation must keep them in sync.

This has a concrete consequence for the audit:

| Aspect | Current | With PixiJS | Consequence |
| --- | --- | --- | --- |
| Entity creation | plain objects in arrays, freed by GC | `Sprite`/`Container` created per spawn, must be removed and pooled | **memory leak risk** if a dead enemy's sprite is not removed |
| Frame draw | one pass over arrays | atlases are batched automatically | **draw-call reduction only if sprites share a base texture** |
| Tinting (hit/headshot/chill/bleed) | per-frame `tintOverlay` draws | `tint` on the sprite, or a custom shader | **cheaper, but tint inheritance in containers is a fetched v8 feature** |
| Blend modes | `lighter`/`multiply` global op | per-object blend mode | **fetched: inherited, and Photoshop-like filters available** |
| Camera/parallax | per-layer tiled `drawImage` | **render groups: GPU-handled transforms** (fetched) | the side-view camera becomes a true GPU camera — the strongest Pixi advantage here |
| Light map | a half-res light canvas multiplied over the world | a custom filter/render texture | **must be custom**; Pixi has no 2-D light system |
| Post-processing | gradient fills | filters (bloom/DoF/grade) | **fetched: available** (colour-blend filters) |

## 2.2 Batching: the decisive asset condition

PixiJS batches by **base texture**. The current pipeline splits each creature sheet into separate pose canvases
(`sprites.js build` returns one canvas per pose). Every pose is therefore a **separate base texture**, so each pose
breaks the batch: a horde of 15 creatures would be 15+ batch breaks.

**Verdict:** PixiJS batching **only pays off if the poses are packed into one atlas texture with frames**. The
current asset path must be changed from "one canvas per pose" to "one atlas per creature" (or one atlas for all
creatures) **before** any batching benefit exists. That is a real pipeline change and is the *first* Pixi task.

## 2.3 Migration complexity (against the actual code)

| System | Change needed | Complexity |
| --- | --- | --- |
| Simulation (`game.js` update, spawn, combat, boss) | none; it can keep its arrays | **retained** |
| Rendering (`game.js render`, `world.js draw*`, `art.js draw*`) | replaced by a Pixi scene graph with pooled sprites | **high** (the inversion of ownership) |
| Animation (`rig.js` frames, `sprites.js poses`) | frames become atlas textures; pose selection stays the simulation gait | **medium** |
| Lighting (`game.js drawLighting`) | must be a custom filter/render texture | **high** (custom) |
| Atmosphere (`game.js drawAtmosphere`, `world.js drawFront`) | Pixi filters/render textures | **medium** |
| Particles (`game.js drawParticles`) | `ParticleContainer` for points, custom for blood streaks | **medium** |
| HUD and screens (`ui.js`, `index.html`) | **retained unchanged** | **none** |
| Input and audio | **retained unchanged** | **none** |
| Director and meta (`meta.js`) | **retained unchanged** | **none** |
| Assets (`sprites.js`, `artprompts.js`) | new atlas cook step | **high** (new tooling) |

**What PixiJS cannot provide, verified:** no ECS, no physics, no collision, no enemy AI, no boss logic, no
2-D light system, no skeletal animation. All of them remain custom. **PixiJS is a renderer, not an engine.**

## 2.4 Bundle size and the build system (the decisive production cost)

- **PixiJS v8 is an npm dependency.** The project currently has **no `package.json`, no `node_modules` and no
  build**. Adding PixiJS **requires a dependency and a build step** (Vite/esbuild) to bundle and tree-shake it.
  The fetched v8 post says tree-shaking reduces the bundle if not every module is imported — but the build step
  itself is a *new production component*.
- **This contradicts the README's "no build step and no dependencies, plain files served as they are"**. The
  Director must decide whether that claim can change — **this is not an engineering choice**.

## 2.5 Asset compatibility

- Painted JPG/PNG sheets: **loaded by Pixi Assets as textures** — but the magenta cut-out and trim
  (`sprites.js cutOut/measure`, `world.js cutOut`) is **custom**, and Pixi would render the magenta backdrop as
  drawn unless the cut-out is done **offline**. **Pixi's texture pipeline does not remove magenta.**
- The hunter figure is baked finer (`SCALE = 5.7`): a **higher-resolution atlas** would need to be cooked for that
  one figure.
- **Sprite and world prompts (`artprompts.js`)**: unaffected; they are copied text.

## 2.6 Mobile Safari (the primary target)

- PixiJS v8 uses **WebGL2 on WebGL** and **WebGPU** where available. **Verified:** Safari desktop is partial on WebGPU
  (26.0–27.3), Safari iOS is WebGPU from 26+ but the docs say WebGL 2.0 has issues in Safari. So Pixi's
  `autoDetectRenderer` **must be verified on the target iPhone**, not assumed.
- **PixiJS's own post warns** WebGPU "does not automatically guarantee improved performance over WebGL in all
  scenarios, as PixiJS often encounters more limitations on the CPU side than the GPU". **Do not select WebGPU
  because it is new.**

---

# 3. RUST / WASM FEASIBILITY (against this actual code)

## 3.1 Per-frame workload of the current game (reasoned from source, not measured)

| Work | Count per frame (worst case) | Where | Rust/WASM verdict |
| --- | --- | --- | --- |
| Enemy updates (state machine, gait, separation) | ≤ 14 enemies, ≤ 91 pair checks | `updateEnemies` | **trivial in JS, not a candidate** |
| Bullet collisions | ≤ ~25 bullets × ≤ 15 enemies = 375 `segDist2` | `updateBullets` | trivial |
| `hitBody` object allocations | ≤ 375 calls × (2 circles + chest + head) = **~1,500 objects/frame** | `game.js:432-462` | **the real candidate, but it is an allocation problem, fixable in JS** |
| Particles | ≤ 380 updates | `updateParticles` | small; candidate only for GPU particles |
| Stains/decals | up to 330 draws per frame | `render` | **renderer, not Rust** |
| Pathfinding, spatial queries | `nearestEnemy` linear scan (15) | `game.js:412` | trivial |
| Enemy AI | 5 kinds of simple behaviour | `updateEnemies` | trivial |

**Verdict: no current system justifies migration to Rust/WASM.** The actual per-frame simulation is on the order of
**one to a few thousand arithmetic operations and one to two thousand object allocations**. A WASM boundary crossing
per frame (a typed-array copy in and out) can **cost more than the simulation itself** at this size. **Rust is not
justified by speed; it would be justified only by determinism, memory control, or a much larger simulation.**

## 3.2 Where Rust *would* be justified
- **Deterministic replay/anti-cheat** — not in scope (`README` has no leaderboard, no server).
- **A much larger simulation** (thousands of entities, fluid, destruction) — not in scope.
- **CPU-heavy spatial queries** (e.g. a real pathfinding grid, vision cones for 100 enemies) — not currently present.
- **The asset cook and streaming (offline, not runtime)** — a Rust tool is plausible *offline*, but the current
  cook is not written at all.

## 3.3 JavaScript vs Rust benchmark plan (to be run outside the production project)

**No benchmark has been run.** The plan, requiring authorisation before any code is written:

| Workload | JavaScript variant | Rust/WASM variant | What to measure |
| --- | --- | --- | --- |
| Enemy update | the current `updateEnemies` over a synthetic horde | the same state machine in Rust, structure-of-arrays | time per update at N = 15 / 100 / 1,000 |
| Bullet collision | `segDist2` over M bullets × N enemies | the same sweep in Rust | time per frame at M = 25 / 100 / 1,000 |
| `hitBody` replacements | the current allocation vs a no-alloc version | the same in Rust | allocation count, time per frame |
| Particle update | the current 380 loop | a SoA loop in Rust | time per frame at N = 380 / 5,000 |
| Boundary cost | — | one transfer in, one out, of typed arrays | time per transfer; copy vs zero-copy views |
| Memory | heap growth over 60 s | WASM linear memory growth | peak and slope |

**What must be established:** whether WASM executes the workload faster than the JS JIT **by more than the boundary
transfer costs**, which is the only question a benchmark can answer.

## 3.4 Boundary and memory design (if Rust is ever adopted)

- **Structure-of-arrays typed arrays**, not objects, on both sides; the boundary is a single `Float32Array`/`Uint32Array`
  block per system, not a call per entity.
- **No strings across the boundary** (the IDs are integers or interned this side).
- **Double buffering**: one buffer written by the simulation, one read by the renderer; no copying per frame.
- **Growable linear memory**: reserve capacity up front to avoid memory growth spikes (a real WASM cost on iOS Safari).
- **Threads**: `SharedArrayBuffer` + COOP/COEP headers — **which the preview hosting may not control** (Godot docs),
  so **assume single-threaded** unless verified.

---

# 4. PROPOSED HYBRID ARCHITECTURE (evaluated, not implemented)

```
                    index.html (canvas + HUD DOM — retained)
                                │
        ┌───────────────────────┴──────────────────────────┐
        │ ts/app.ts — orchestration, screens, input, audio   │
        │            (the existing ui.js, input.js, audio.js)  │
        └───────────────────────▲──────────────────────────┘
                                │ state each frame (typed arrays)
        ┌───────────────────────┴──────────────────────────┐
        │ pixi/renderer.ts — PixiJS v8 Application          │
        │   ├─ atlas loader (new cook: pose canvases → atlas) │
        │   ├─ sprite pools (one per creature kind)          │
        │   ├─ render groups (camera/parallax on GPU)         │
        │   ├─ LightFilter (custom GPU light map)             │
        │   └─ post (Pixi filters: bloom, DoF, grade)        │
        └───────────────────────▲──────────────────────────┘
                                │ draw state (positions, gait, tint)
        ┌───────────────────────┴──────────────────────────┐
        │ sim/ — pure TypeScript simulation (retained)        │
        │   ├─ run.ts      (from game.js)                   │
        │   ├─ enemies.ts  (from game.js)                   │
        │   ├─ combat.ts   (from game.js)                   │
        │   ├─ boss.ts     (from game.js)                   │
        │   ├─ director.ts (from meta.js)                   │
        │   └─ data/       (levels.ts, upgrades.ts)          │
        └───────────────────────▲──────────────────────────┘
                                │ optional, only if benchmarked & approved
        ┌───────────────────────┴──────────────────────────┐
        │ wasm/ — the same simulation core, structure-of-arrays│
        │   built with wasm-bindgen, loaded behind an interface │
        └──────────────────────────────────────────────────┘
```

**Property:** the simulation is **pure TypeScript, runs on the main thread, and is the same code either way**. The Rust
core is an **optional backend behind the same simulation interface**, so it can be added per system and **each system
migrated independently**.

---

# 5. ANIMATION AND ASSET PRODUCTION

| Option | Skeleton/blend | Limb control | Events | Authoring | Licensing | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| **Layered sprite (current)** | none — poses | no | no | Flow prompts (already in the game) | none | cannot blend; **the current look's limit** |
| **Custom skeletal runtime** | ours (pose sampling + blending) | ours | ours | our tooling or a documented format | none | **3–5 weeks plus tooling** |
| **Spine runtime** | yes (skeletons, blend, events) | yes | yes | Spine Editor | **fetched: each user of the Products must obtain their own Spine Editor licence** — legal review needed | best animation, but a **product-level licence condition** |
| **DragonBones** | yes, if a maintained runtime exists | yes | yes | DragonBones PRO | **undetermined** — [ASSUMPTION], verify before selecting | dormant/uncertain |
| **Live2D Cubism** | deformation mesh, not a bone skeleton | excellent for faces/cloth | limited | Cubism Editor | licensing | best for faces, not a gameplay skeleton |
| **Hybrid: skeletons for the hunter and bosses, layered poses for the horde** | partial | partial | partial | Flow poses + a skeleton for the hero | none if custom | **recommended starting point** |

**Recommendation: hybrid.** Keep the current layered poses for the horde and the boss (they are cheap, already painted
and read fine at the game's size), and add **skeletons only for the hunter and each boss**, where blending, limb control
and animation events actually matter. That is where the order's requirement is real, and it avoids a Spine product-licence
condition across the whole art set. **No selection on sophistication alone.**

---

# 6. DELIVERABLES

## 6.1 Actual source-code architecture map
See §1.1. Four real dependency cycles (`game ⇄ ui`, `game ⇄ meta`, `rig ⇄ sprites`, `input → ui`) and no explicit
dependency declaration; load order in `index.html` is the only dependency graph.

## 6.2 Current performance and bottleneck assessment
**No measurement exists.** Reasoned candidates, in order of expected cost:
1. `hitBody` object allocation, ~1,500 objects per frame (`game.js:432-462`).
2. Full-screen gradient fills (fog wash, far haze, farHaze, vignette, hurt vignette) at device pixel ratio up to 2.
3. Per-light `createRadialGradient` in `drawLighting` (~30 lights/frame).
4. Particle strokes in `drawParticles` (up to ~380 per frame).
5. Boot: per-pixel`cutOut`/`measure` over 15 sheets × 9 poses.
**None of these has been measured; this is a hypothesis until a device profile exists.**

## 6.3 PixiJS migration feasibility
**Feasible only as a renderer replacement, behind an interface.** Requirements before selection:
- an **atlas cook** (poses → base textures) or no batching;
- a **build step and dependency** (contradicts the current "no dependencies" claim);
- **custom lighting** (Pixi has none);
- **custom skeletal animation** (Pixi has none);
- **a device test on iPhone Safari** (WebGPU partial; WebGL2 Safari issues, fetched).
**What can remain untouched:** simulation, director, HUD, input, audio, screens, progression.

## 6.4 Rust/WASM feasibility
**Not justified for any current system.** The current per-frame simulation is a few thousand arithmetic ops and one
to two thousand allocations; a WASM boundary per frame costs at least one transfer. **Rust would be justified only for
determinism (not in scope) or a much larger simulation (not in scope).** Propose an isolated prototype benchmark
(§3.3) outside the production project, with authorisation, before any decision.

## 6.5 JavaScript vs Rust benchmark plan
Defined in §3.3. **No benchmark is authorised yet, and no number would be claimed as measured until one is run on
a device.**

## 6.6 Animation architecture comparison
See §5. **Hybrid (skeletons for the hero and the boss, layered poses for the horde)** is the only option that gives
real blending where it matters without a Spine product-level licence condition.

## 6.7 Proposed final architecture
TypeScript application + PixiJS v8 renderer + the retained simulation/director/audio/input/HUD, with an **optional
Rust/WASM simulation backend behind the same interface**, migrated only after a measured benchmark and the Director's
approval.

## 6.8 Migration sequence with dependencies and risks

| Stage | Work | Depends on | Risk |
| --- | --- | --- | --- |
| **0** | Close the two P0 defects (the stale stylesheet, the duplicate land-start announcement) | — | low |
| **1** | `renderer.ts` interface over the current Canvas 2D draws | stage 0 | low; a stable API before Pixi |
| **2** | An **atlas cook** (pose canvases → one base texture per creature) | stage 1 | **high**; the batching benefit depends on it |
| **3** | PixiJS v8 boot and sprite pools behind the interface | stage 2 | **high**; memory leak risk if pools are not removed |
| **4** | Camera and parallax as **render groups** (fetched) | stage 3 | medium |
| **5** | A custom **light filter/render texture** (the GPU light map) | stage 3 | **high**; custom |
| **6** | Post-processing on Pixi filters (fetched blend filters) | stage 3 | medium |
| **7** | Skeletons for the hunter and bosses | stages 3, 6 | **high**; authoring |
| **8** | An isolated Rust/WASM prototype benchmark (outside the production project) | approval | **medium**; boundary cost must be measured |
| **9** | Rust/WASM behind the same simulation interface, if the benchmark proves it | stage 8 | **high** |

**Every stage after stage 0 is behind the Director's authorisation; none is authorised today.**

## 6.9 Explicit recommendations and rejected alternatives
**Recommend:** the hybrid in §6.7, starting at the P0 defects.
**Rejected, each with the reason:**
- **PixiJS-only rewrite (no abstraction):** ties the game's identity to a dependency; a build step is required; asset atlas work is still needed. [Not rejected outright — Pixi is recommended as the renderer; the abstraction is what's required.]
- **Custom WebGL2 renderer:** replaces what PixiJS provides (dual backend, render groups, filters, atlas); months.
- **GitHub holy:** no WebGPU on Firefox (caniuse); no Forward+/C# web (Godot docs); ruled out for browser-first.
- **Unity:** heavy downloads; iPhone WebGL2 issues; editor pipeline; rule out for this product.
- **Unreal:** no official HTML5 export; ruled out for the browser.
- **Babylon/Three:** 3D-first; wrong shape for a 2D side view; more cost than Pixi with no 2-D benefit.
- **Rust for the whole engine now:** the simulation is not the bottleneck; no measurement; months of camera work.
- **Spine runtime without a licence review:** each user of the Products must obtain their own Spine Editor licence (fetched); **do not ship until legal review**.

## 6.10 Questions requiring the Game Director's decision
1. Can the production project take a **dependency and a build step** (PixiJS, and a bundler)?
2. Is the **Spine Editor licence per user** acceptable for a distributed web game, or should the animation runtime
   be custom?
3. Is the primary target **browser** (PixiJS/WebGL2) or a **native app** (Godot/Unity)? That decision changes every
   option above.
4. Does the game ever need to **support Firefox desktop** (where WebGPU is absent)? If yes, WebGL2 remains a first-class path.
5. Is a **device test suite** (an iPhone and an Android phone) available to measure the budgets in §AUDIT-001?
6. Are **Rust/WASM prototypes** authorised, and where may they live (the scratchpad)?
7. Is the current "**no dependencies, plain files**" promise in the README a **contract** with the product, or a
   **temporary property of the prototype**?

**This report is research only. No project file was modified. No renderer was replaced. No dependency was installed.
No Rust was added to the production build. No ECS was implemented. Awaiting the Game Director's decision.**
