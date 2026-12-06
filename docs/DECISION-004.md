# SOUL HARVEST — DIRECTOR'S ORDER 004
## Architecture Validation & AAA Production Blueprint
### Research and analysis only. Not implementation-authorised. No project file was modified.

---

## PROVENANCE OF THE FACTS IN THIS DOCUMENT

| Fact | Source | Kind |
| --- | --- | --- |
| PixiJS v8 has a **WebGPU backend integrated as a core paradigm**, WebGL kept, `autoDetectRenderer()` asynchronous, render groups (GPU-handled container transforms), inherited tint/blend modes, `GraphicsPath` + `buildGeometryFromPath` (paths → Mesh geometry), `GraphicsContext` shared across Graphics, SVG drawing, linear gradient fills, antialiasing on render textures, bitmap text generated on the fly, text fills/strokes that accept gradients/textures | PixiJS v8 launch post (fetched) | **verified** |
| PixiJS v8 vendor Bunnymark: 100k moving sprites CPU ~50ms → ~15ms, GPU ~9ms → ~2ms; 100k static CPU ~21ms → ~0.12ms | PixiJS launch post (fetched) | **verified vendor claim** (not our measurement) |
| PixiJS: "WebGPU does not automatically guarantee improved performance over WebGL in all scenarios, as PixiJS often encounters **more limitations on the CPU side than the GPU**" | PixiJS launch post (fetched) | **verified** |
| **Spine Runtimes License:** "each user of the Products obtains their own Spine Editor license, unless you have licensed the Spine Editor and comply with Section 2"; the Products may not substitute for the Spine Editor in creating/editing skeletons; redistribution must include the licence and copyright notice; "a user is any person or entity that uses a Product other than to integrate or evaluate the Spine Runtimes" | esotericsoftware.com (fetched, last updated November 14, 2026) | **verified — legal review required** |
| WebGPU: "Limited availability … does not work in some of the most widely-used browsers"; **Firefox not supported** in any listed version; Safari desktop partial 26.0–27.3; Safari iOS 26+ supported; Chrome/Edge 113+; Chrome Android 158+ | MDN WebGPU API + caniuse (fetched) | **verified** |
| Godot web: WebGL 2.0 only; **no WebGPU**; Forward+/Mobile not on web; C# web export not supported; threads require `SharedArrayBuffer` + COOP/COEP; tab pauses; audio limited (no AudioEffects, reverb/doppler, procedural; positional unreliable); limited networking | Godot 4.7 docs (fetched) | **verified** |
| Babylon.js / three.js / Phaser / Live2D / Spine-runtime-for-Pixi support details | my own knowledge, not fetched in this session | **[ASSUMPTION]** — must be verified before selection |
| Every performance number for *Soul Harvest* | not measured — no device, no profile | **[UNMEASURED]** |

---

# 1. REASSESSMENT OF THE PROPOSED ARCHITECTURE

## 1.1 The question
Is **TypeScript + PixiJS v8 + WebGL2** still the best foundation, given Order 003's conclusion (custom
WebGL2 renderer)?

**Reassessment: yes, PixiJS v8 changes the calculus.** Order 003 argued for a *custom* WebGL2 renderer because
the project needed batching, atlas, filters and post-processing, and would have had to build them. PixiJS v8 now
provides those verified features: a **WebGPU backend as a core paradigm** with WebGL fallback
(`autoDetectRenderer`, asynchronous), **render groups** (GPU-handled container transforms, "a true 2D
hardware-accelerated camera, ideal for navigating large static worlds through panning and zooming"), **inherited
tint and blend modes**, **new filters including classic Photoshop blend modes**, **antialiased render textures**,
**a Graphics API modelled on Canvas 2D** with `GraphicsContext` shared between Graphics objects, **SVG**,
**linear gradient fills**, **`GraphicsPath` + `buildGeometryFromPath` → Mesh geometry**, and **Text/BitmapText
that accept the same fills and strokes as graphics**. That is the "custom renderer" of Order 003, already built,
tested and maintained by someone else.

The honest cost accounting:

| Build it ourselves | PixiJS v8 |
| --- | --- |
| 2D batching + atlas | given |
| filters/post | given |
| GPU camera/parallax layers | render groups, given |
| GPU/WebGL2/WebGPU selection | `autoDetectRenderer`, given |
| text rendering | given |
| WebGPU/WebGL2 dual backend | given |
| cost | a maintained dependency and upstream churn |

**Decisive against a pure custom engine:** WebGPU/WebGL2 dual backends, dual backends with Apple-Safari
quirks (Godot docs: "Safari has several issues with WebGL 2.0"), async renderer initialisation, and a web of
browser-specific bugs are the *hardest* part of a renderer to keep working; PixiJS has already paid that cost.

**Decisive against PixiJS alone:** it provides *no* lighting, *no* 2D particle system, *no* skeletal animation,
*no* ECS, *no* enemy AI, *no* camera. Those remain custom. So Pixi is the *renderer foundation* of the architecture,
not the architecture.

### Comparison of rendering frameworks

| Framework | WebGL2 | WebGPU | 2D fit | Filters/post | Skinning | Mobile maturity | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **PixiJS v8** | yes | yes (core paradigm, fetched) | **excellent** | yes (fetched) | custom Mesh / `@pixi-spine` [ASSUMPTION] | high [ASSUMPTION] | **recommended renderer** |
| **Custom WebGL2/WebGPU renderer** | yes | yes | our design | ours to build | ours to build | unproven | cost months, and dual-backend bug surface is ours |
| **Babylon.js** | yes | yes [ASSUMPTION] | 3D-first; 2D via 3D planes | yes | its own skeleton | production-proven for 3D [ASSUMPTION] | overbuilt: 3D identity conflicts with a 2D side view |
| **three.js** | yes | WebGPURenderer, maturing [ASSUMPTION] | 3D-first; 2D via orthographic quads | partial (needs custom) | skeletal via SkinnedMesh (3D-first) | proven for 3D [ASSUMPTION] | wrong shape for 2D; heavy |
| **Phaser 3** | yes | no [ASSUMPTION] | good 2D | no GPU filters comparable | no | mature 2D [ASSUMPTION] | viable, but no WebGPU path |
| **LittleJS** | yes | no [ASSUMPTION] | good 2D | minimal | no | unknown | viable for a tiny game, not this one |
| **Live2D Cubism SDK** | yes (WebGL) | no [ASSUMPTION] | 2D | n/a | **the best 2D deformation** | proven in production | licensing cost; **refer to 2 below** |
| **@pixi/spine runtime** | inherits Pixi | no | 2D | n/a | Spine skeleton + blend + events | proven | **licensing question — refer to 2** |

**Verdict:** PixiJS v8 as the renderer, *not* as the engine. Not because it is familiar, but because
the dual WebGL2/WebGPU backend, render groups, filters and GraphicsPath/Mesh are exactly the infrastructure this
game would otherwise build.

## 1.2 Unresolved questions for the Director
1. Is a **large dependency acceptable**, given the project currently has *no dependencies* and ships as plain files?
2. Does the project's publish target (the preview's static hosting) permit adding a **build step** for PixiJS
   bundling/tree-shaking? [UNKNOWN — needs verification]

---

# 2. ANIMATION ARCHITECTURE

## 2.1 Requirement set
Skeletal animation, blending, independent limb control, directional animation, procedural animation, hit reactions,
weapon animation, boss animation and animation events synced to gameplay.

## 2.2 Options

| Option | Skeletal + blend | Limb control | Events | Independent tools | Licensing | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| **Spine (`@pixi-spine` for v8 [ASSUMPTION])** | yes (skeletons, blending, events) | yes | yes (event timelines) | Spine Editor (paid) | **verified license text: each user of the Products obtains their own Spine Editor license** — legal review needed | richest animation, highest legal risk |
| **DragonBones** | yes (if a maintained runtime exists) [ASSUMPTION] | yes | yes | DragonBones PRO (undetermined) | unknown [ASSUMPTION] | dormant/uncertain |
| **Live2D Cubism** | deformation mesh, not a bone skeleton | excellent facial/2D deformation | limited | Cubism Editor | licensing | best *face and cloth*, not a gameplay skeleton |
| **Custom skeletal animation (bone hierarchy + skinned mesh)** | ours to build, on Pixi Mesh + custom shader | ours | ours | our tooling, or import a documented format | **no runtime licence** | **recommended** |
| **Pose sheets (current asset)** | no bones | no | none | Flow prompts | none | cannot blend; **not enough** |

**Recommendation: a custom skeletal animation system, importing a *documented* skeletal format (Spine JSON
is documented [ASSUMPTION]) but running on our own runtime.** Why: Spine's runtime licence makes every *user* of
the Products require a Spine Editor licence (fetched text); that is a product-level condition that a harder reading
makes impossible to satisfy for players of a free web game. The honest statement is that this needs legal review
before any decision: if the fetched text is as literal as it reads for distributed games, the Spine *runtime* cannot
ship in the browser build; if the intent is that only the *authoring* user needs the Spine Editor, then Spine JSON
produced by licensed artists is safe. **That is a question for the Director, not an engineering choice.**

**Authoring cost:** a custom skeletal editor is 2–4 weeks more than importing Spine JSON from Flow-generated
painted sheets; the honest interim is to **rig the existing painted sheets as a skinned mesh with a bone hierarchy
generated in code**, which gives a real skeleton (bending limbs) from the current art without re-authoring everything.
That is the "pose sheet → skeleton" bridge: a checkpoint pose becomes a bind pose, and the painted poses become
keyframes on a bone structure.

**Animation events:** a skeleton runtime gives the event timeline the order requires (attack, footstep, impact) and
the gameplay sync is `game.js`—the animation event fires a callback into the simulation.

---

# 3. COMPLETE ENGINE ARCHITECTURE

## 3.1 What Pixi provides, and what remains custom

| System | Provided by | Custom |
| --- | --- | --- |
| Rendering (batching, atlas, shaders, filters, render groups) | **PixiJS v8** | custom shaders for lighting/normal maps |
| ECS | none | **custom** (a small archetype-based ECS, ~1–2k lines) |
| Physics and collision | none (arcade physics is ours) | **custom** (the existing fixed-step simulation; widening to a swept-AABB/hit-capsule broadphase) |
| Animation | **none** | **custom** (skeleton, blending, events) |
| Particle effects | Pixi's Mesh/instancing as the *substrate* | **custom** pool + GPU instancing; not a library particle system |
| Lighting and shadows | **none** | **custom** (light list, light map, shadow pass on WebGL2) |
| Camera | Pixi containers (render groups) | **custom** (the side-view follow, shake, kick) |
| Audio | the existing `audio.js` WebAudio synth | **retain** |
| Input | the existing `input.js` | **retain** |
| Enemy AI | none | **custom** (state machines on the ECS) |
| Boss behaviour | none | **custom** (pattern state machine) |
| Scene/level management | none | **custom** (`levels.js` data + a level director) |
| Asset management | Pixi Assets/loader (spritesheets) | custom atlas build, KTX2, streaming |
| Save and progression | none | **retain** `util.store` (localStorage) + `meta.js` |
| Performance diagnostics | none | **custom** (a frame-time overlay, draw-call and instance counters) |

**Architecture principle:** the *simulation* remains ours (it is the game's identity), Pixi owns *batching and
shader infrastructure*, and the custom systems are lighting, animation, particles, ECS and AI. That is exactly the split
Order 003 recommended, with Pixi replacing the part we warned would cost months.

## 3.2 Module map (proposed, not implemented)

```
  renderer/pixi.js        PixiJS v8 Application + autoDetectRenderer (WebGPU → WebGL2 fallback)
  renderer/atlas.js       TexturePacker-format atlases, KTX2, normal/material maps
  renderer/lights.js      custom light-map pass + shadow casters (Pixi render textures)
  renderer/post.js        Pixi filters (bloom, DoF, grade) and a custom composite shader
  renderer/particles.js   custom instanced particle pool on Pixi Mesh
  renderer/camera.js      side-view camera, shake, kick (on render groups)
  anim/skeleton.js        bone hierarchy, keyframes, events
  anim/runtime.js         pose sampling, blending, limb control (custom shader skinning)
  sim/ecs.js              archetype ECS on typed arrays
  sim/physics.js          fixed-step, swept AABB, hit capsules
  sim/enemies.js          behaviours on the ECS
  sim/bosses.js           pattern state machines
  sim/run.js              run state, spawning, difficulty scaling (from game.js)
  sim/director.js         combo, challenges, achievements, modifiers, lifetime (from meta.js)
  data/levels.js          lands, bestiary, bosses (from levels.js)
  data/upgrades.js        the upgrade catalogue (from upgrades.js)
  ui/hud.js               DOM HUD same as ui.js (retained)
  input/input.js          pointer sticks + keyboard + Escape (retained)
  audio/audio.js          WebAudio synth (retained)
  boot/main.js            boot guard (retained)
```

**Retained unchanged:** `input.js`, `audio.js`, `ui.js`, `levels.js`, `upgrades.js`, `meta.js`, `util.js`, the
simulation logic in `game.js`, and the run flow in `main.js`.

**Refactored, not replaced:** `game.js` splits into simulation and renderer; `art.js` and `rig.js` become the
animation fallback and the *asset cooking* path.

**Replaced:** the rendering in `world.js`, the per-frame lighting and particles in `game.js`, the sheet animation in
`art.js`/`rig.js`/`sprites.js`.

---

# 4. VISUAL PRODUCTION PIPELINE

| Asset | Produced by | Format | Memory policy |
| --- | --- | --- | --- |
| Character art | image model (Flow) → painted bind pose + poses | atlas PNG/WebP | one atlas per creature |
| Skeletal rig | rigged from the painted bind pose (bone hierarchy) | exported as skeletal JSON | few KB |
| Map sheets | atlas PNG + normal map + material map | atlas | per creature |
| Environmental artwork | painted parallax layers (per land, 4 layers) | atlas, tiled | per land |
| Normal maps | derived from painted artwork (offline tool) [ASSUMPTION: a normal-map generator] | KTX2/Basis | merged into the atlas |
| Material maps | derived from the painted artwork (metallic/roughness) [ASSUMPTION] | KTX2 | merged into the atlas |
| Particle sprites | generated in code (small atlases) | atlas | one sheet |
| Lighting assets | the light shapes, shadow occluders, colour LUTs | data | small |
| Compressed textures | KTX2 + Basis, with mips | KTX2 | mobile standard |
| Streaming | per-land load on land start (as `world.js preload` does now) | — | one land resident |

**Rule:** every asset is authored once and cooked offline; a *short* loading at each land start, and never a synchronous
per-pixel pass on the main thread. **The present load path behaves as `cutOut`/`splitRow`/`blurOf` at first draw and must
move to the cooking step.**

---

# 5. PLATFORM TARGETS

| Target | Baseline | Enhancement | Fallback |
| --- | --- | --- | --- |
| **iPhone Safari** | WebGL2 (Safari 15+; several issues per Godot docs) | WebGPU on iOS 26+ (caniuse) | Canvas 2D (last resort) |
| **Android Chrome** | WebGL2 | WebGPU (Chrome Android 158+) | Canvas 2D |
| **Desktop Chrome/Edge/Opera** | WebGL2 | WebGPU (113+/99+) | Canvas 2D |
| **Desktop Firefox** | **WebGL2 only — no WebGPU** (caniuse) | — | Canvas 2D |
| **Desktop Safari** | WebGL2 | WebGPU partial (26.0–27.3, caniuse) | Canvas 2D |

**Strategy:** PixiJS's `autoDetectRenderer` makes the WebGPU → WebGL2 → Canvas selection *automatic* (fetched: the
renderer initialisation is asynchronous and "we only load the one backend that your user is using"). That is a genuine
reason to prefer PixiJS over a custom renderer that would have to implement this selection itself.

**Memory budget:** textures are streamed per land; the light map is half resolution (`lightScale = 0.5` current); sprite
atlases are compressed and mip-mapped; the particle pool is capped (the current caps are retained). **Particle count,
texture memory and frame-time budgets must be measured on a device before they can be claimed.**

**Thermal:** the light pass and post-processing are the main mobile thermal risk (fill-rate, verified by the fill-rate
concern, not measured); mitigate with half-resolution light, capped post effects, and reduced resolution when the frame
time exceeds the budget.

**Frame-rate:** the fixed 1/60 simulation step (current) is retained; rendering is decoupled from simulation;
the measured acceptance target is a stable 60 fps at device resolution on the primary device [target, not a measurement].

**Resolution scaling:** render at a capped backing resolution (devicePixelRatio clamped at 2, as the current code does),
upscale through the canvas.

**Asset streaming:** per land (as `world.js preload` does), one land in memory at a time [current behaviour, verified in
code].

---

# 6. MEASURABLE QUALITY TARGETS

**These are acceptance criteria to be measured, not claims about the current build.** They intentionally define targets
so that "AAA" has meaning. [TARGETS — none have been measured.]

| Criterion | Target | How measured |
| --- | --- | --- |
| Frame time (simulation) | 1/60 step, ≤ 16.7 ms total frame | a frame-time counter on a device |
| Frame time (render) | 60 fps at device resolution; never > 33 ms p99 | instrumented frame log |
| Bad frames | < 1% of frames over 33 ms | instrumented |
| Load time | ≤ 3 s on a 4G phone for a land's assets | network + device |
| Boot time | ≤ 1.5 s after first load (cached) | device |
| Memory (resident) | ≤ 256 MB on iPhone; ≤ 384 MB on Android | device profiler |
| Texture memory | ≤ 64 MB of GPU textures | Pixi's texture GC + a counter |
| Animation quality | skeleton with blending (no pose snap); 60 Hz update | visual QA |
| Lighting quality | per-pixel normals; no flat band; no seam between ground/foreground | visual QA |
| Visual consistency | no frame cut on any sheet; the same character in every pose | visual QA |
| Input responsiveness | pointer-to-shot ≤ 100 ms (auto-aim) [TARGET] | device |
| Device compatibility | iPhone Safari, Android Chrome, desktop Chrome/Firefox/Safari | device matrix |

**Honest status:** none of these have been measured in this session, and no device was used. **The targets are therefore
aspirational acceptance criteria, not performance claims.**

---

# 7. MIGRATION COSTS (REALISTIC ESTIMATES)

**These are estimates, not measurements.** [ESTIMATES]

| Phase | Work | Retain | Replace | Time (est.) |
| --- | --- | --- | --- | --- |
| 0 | Close the two P0 defects (stale stylesheet, duplicate land-start text) and `Thin Air` | — | — | days |
| 1 | Renderer interface (`renderer.js`) and a PixiJS boot behind it | everything | — | 1 week |
| 2 | Move world/actors/particles to PixiJS (batches, atlases, render groups) | simulation, HUD, input, audio | `world.js` drawing, `game.js` draw* | 3–4 weeks |
| 3 | GPU lighting + normal maps + post | simulation | lighting code, background | 2–3 weeks |
| 4 | Skeletal animation (custom runtime) + authoring | simulation, UI | `art.js`/`rig.js`/`sprites.js` animation | 3–5 weeks |
| 5 | Asset cook pipeline (atlas, KTX2, normal/material maps) | — | current load path | 2–3 weeks |
| 6 | Scene/ECS refactor (only if the simulation grows) | — | `game.js` enemy update | 3–6 weeks |

**What must be replaced because it can't carry:** the sheet animation (pose → skeleton), the per-frame lighting
(lights → light map on GPU), the per-pixel load path (cook instead), and the current logo's full-screen hazing (fog wash
and foreground over the ground — verified in source and in the screenshots).

**What must be retained:** the run loop, the director layer, the audio, the HUD, the input, the run progression and the
art prompts. Those are the game's identity and all of them are already complete.

---

# FINAL DELIVERABLES

## 1. Definitive technology recommendation

**TypeScript + PixiJS v8 (WebGPU → WebGL2 → Canvas 2D, selected by `autoDetectRenderer`), with a custom
lighting/animation/particle layer, a custom ECS and a retained DOM HUD and WebAudio audio.**

Why not the others, in a line each:
- **Custom WebGL2 from scratch:** would rebuild what PixiJS provides, including dual-backend bug surface, which is the
  hardest part to keep working.
- **Godot:** web export has no WebGPU/Forward+/C# and limits audio/networking (Godot docs) — it can't meet the order's
  requirements in a browser.
- **Unity:** heavy downloads, iPhone WebGL2 issues, editor pipeline, licence cost — wrong for a mobile web product.
- **Unreal:** no official HTML5 export — not viable in a browser.
- **Babylon/Three:** 3D-first engines; a 2D side view becomes a 3D scene with extra cost.
- **Rust/WASM/WebGPU:** the CPU power is not the current bottleneck; months of engine work; Firefox has no WebGPU.
  **Not now** — and if later, behind the same Pixi interface, for the simultaneous simulation only.

## 2. Complete engine architecture diagram

```
              ┌──────────────────────── index.html: canvas + HUD DOM ───────────────────────┐
              │  ui/hud.js   (DOM HUD, screens, shop, achievements, records — retained)    │
              │  input/input.js (pointer sticks + keyboard + Escape — retained)             │
              │  audio/audio.js (WebAudio synth — retained)                                │
              └──────────────────────▲──────────────────────────────────────────────────┘
                                     │ state + commands
              ┌──────────────────────┴──────────────────────────────────────────────────┐
              │  boot/main.js (boot guard — retained)                                     │
              │  sim/run.js + sim/director.js + data/*   (from game.js, meta.js,          │
              │  levels.js, upgrades.js — retained, fixed-step)                          │
              │  sim/physics.js (swept AABB, hit capsules — custom)                      │
              │  sim/enemies.js, sim/bosses.js (AI / pattern states — custom)            │
              │  sim/ecs.js (archetype ECS on typed arrays — custom)                     │
              └──────────────────────▲──────────────────────────────────────────────────┘
                                     │ draw list + state
              ┌──────────────────────┴──────────────────────────────────────────────────┐
              │  renderer/pixi.js  ── PixiJS v8 Application (WebGPU → WebGL2)            │
              │    ├── renderer/camera.js     (render groups: GPU pan/zoom — parallax)    │
              │    ├── renderer/atlas.js      (sprite/normal/material atlases)           │
              │    ├── renderer/lights.js     (half-res light map + shadows)             │
              │    ├── renderer/post.js       (Pixi filters: bloom, DoF, grade)           │
              │    ├── renderer/particles.js  (instanced Mesh particles)                │
              │    └── anim/runtime.js        (skeletal skinning via Mesh + custom shader)│
              │  anim/skeleton.js (bone hierarchy, keyframes, events — custom)            │
              │  anim/authoring.js (import skeletal JSON — offline cook)                 │
              └──────────────────────────────────────────────────────────────────────┘
```

## 3. Rendering pipeline design

```
  simulation (fixed 1/60) ── interpolate ──► render:
    1. parallax layers on render-group containers (GPU transforms, no per-layer CPU draw)
    2. ground: painted ground atlas tiled; decals splatted into a world-space render texture (fade + accumulate)
    3. actors: sprite atlases batched; skinned meshes drawn with bone matrices (custom shader)
    4. lights: half-res light map, additive per light (torch, souls, muzzle, boss, e-bullets) + a small shadow pass
    5. post: bloom (threshold+blur), depth-of-field, colour grade, vignette on Pixi filters
    6. composite to canvas (WebGPU compute for post where available; WebGL2 fragment passes otherwise)
```

## 4. Animation pipeline design

```
  painted pose sheet (Flow) ──► bind pose + poses ──► skeletal rig (bone hierarchy)
  Flow pose sheet ──► atlas (skins/normal/material maps)
  skeletal JSON (documented format) ──► custom runtime (sample, blend, events) ──► Pixi Mesh + skinning shader
  gameplay event ──► the anim runtime callback ──► simulation (attack/hit/impact)
```

## 5. Asset production pipeline

```
  art (Flow) → atlas + normal/material maps → cook (KTX2 + mips) → per-land stream on land start
  rig (Flow pose sheet → skeletal JSON) → cook → per-creature skeleton
  environment (Flow panorama + layer prompts) → atlas → per-land stream
```

## 6. Platform compatibility matrix

| Platform | Baseline | Enhancement | Fallback |
| --- | --- | --- | --- |
| iPhone Safari | WebGL2 | WebGPU on iOS 26+ (caniuse) | Canvas 2D |
| Android Chrome | WebGL2 | WebGPU on 158+ (caniuse) | Canvas 2D |
| Desktop Chrome/Edge/Opera | WebGL2 | WebGPU (113+/99+) | Canvas 2D |
| **Firefox** | **WebGL2 (no WebGPU)** | — | Canvas 2D |
| Desktop Safari | WebGL2 | WebGPU partial (26.0–27.3) | Canvas 2D |

## 7. Performance budgets (targets, not measured)

| Budget | Target |
| --- | --- |
| Simulation | fixed 1/60 step, catch-up ≤ 5 |
| Frame time | 16.7 ms median, ≤ 33 ms p99 |
| FPS | 60 on iPhone (backing resolution capped at 2) |
| Load | ≤ 3 s per land on 4G |
| Memory | ≤ 256 MB resident, ≤ 64 MB texture |
| Thermals | capped post + half-res light on mobile |

**None of these has been measured.**

## 8. Migration roadmap

| Milestone | Work | Cost (est.) | Retain |
| --- | --- | --- | --- |
| 0 | P0 defects + Thin Air | days | everything |
| 1 | Renderer interface + Pixi boot | 1 week | simulation, HUD |
| 2 | World/actors/particles on Pixi | 3–4 weeks | simulation, HUD, input, audio |
| 3 | GPU lighting + normal maps + post | 2–3 weeks | simulation |
| 4 | Skeletal animation + authoring | 3–5 weeks | simulation, UI |
| 5 | Asset cook + stream | 2–3 weeks | — |
| 6 | ECS/simulation refactor (only if it grows) | 3–6 weeks | — |

## 9. Technical risks and unresolved decisions

**Risks:**
1. **Spine runtime licensing** (fetched) — each user of the Products obtains their own Spine Editor licence; **legal
   review required**. This may rule out the Spine *runtime*, leaving a custom runtime reading a documented format.
2. **WebGPU not on Firefox** (caniuse) — WebGPU-only is impossible; WebGL2 must remain a real path, which Pixi's
   `autoDetectRenderer` provides.
3. **Pixi v8 WebGPU is new** (Pixi's own launch post: "as WebGPU is relatively new, it's expected to enhance in speed
   over time") — the WebGPU path must not be the only one.
4. **Pixi licence and bundle** — MIT licence [ASSUMPTION: PixiJS is MIT]; a bundle and a build step are added to a project
   that today has neither; tree shaking reduces it (fetched) but adds tooling.
5. **Safari WebGL2 quirks** (Godot docs) — the primary device is iPhone; a device test is essential; no test was possible here.
6. **CPU-side limits can outweigh the GPU** (Pixi's own launch post) — the particle and light work must be measured, not assumed.

**Unresolved decisions for the Director:**
1. **Is a dependency and a build step acceptable** to a project that is currently plain files?
2. **Is the Spine Editor licence per user acceptable** for a distributed game, or should we build a custom skeletal runtime?
3. **Is the primary target the browser** (then Pixi/WebGL2), or a native app (then Godot/Unity), because that decision
   changes every option?
4. **Will the game ever need Firefox desktop** (then WebGPU cannot be the primary path)?
5. **What are the real budgets** — no device has measured anything, so the order's targets cannot be treated as achieved.

## 10. Explicit recommendations for the Game Director

1. **Adopt TypeScript + PixiJS v8 as the renderer**, with a custom lighting/animation/particle/ECS layer and the
   retained simulation, HUD, input and audio. **This supersedes Order 003's custom WebGL2 renderer** because PixiJS v8
   now provides exactly the infrastructure that the custom renderer would have been built for, and it provides the WebGPU
   → WebGL2 → Canvas 3D fallback that is the hardest part to maintain.
2. **Do not adopt Godot, Unity or Unreal for the browser product.** The Godot documentation rules it out for the order's
   requirements; Unity and Unreal are heavy or unavailable in a browser.
3. **Do not adopt Rust/WASM as the renderer.** The current bottleneck is the renderer, not the CPU; only revisit if a
   measured simulation budget proves otherwise, and then behind the same interface.
4. **Resolve the Spine licence before choosing the animation system.** If it is not acceptable, build a custom skeletal
   runtime and import a documented skeletal format authored by licensed artists.
5. **Run a device QA pass before any production claim.** Every performance number here is a target; none is measured.
6. **Do the P0 defects first** (the stale stylesheet and the duplicate land-start announcement, both confirmed in source).

**This report modifies no project file and awaits the Director's decision.**
