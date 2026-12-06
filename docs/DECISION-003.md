# SOUL HARVEST — DIRECTOR'S ORDER 003
## Architecture Evolution & Technology Strategy
### Research and analysis only. No project file was modified.

---

## 0. Method, evidence and confidence

**Written against the actual source.** The existing engine was inspected directly:
`src/game.js` (2278 lines), `src/world.js` (883), `src/art.js` (3213), `src/rig.js`
(2223), `src/sprites.js` (667), `src/ui.js` (906), `src/input.js` (381),
`src/audio.js` (203), `src/meta.js` (428), `src/levels.js` (206), `src/upgrades.js`
(147), `src/entities.js` (158), `src/util.js` (125), `index.html` (268) and `style.css` (823).
The audit in `docs/AUDIT-001.md` was used as a summary and cross-checked against the source,
not as a substitute for it.

**Browser and engine facts were fetched, not remembered.** Three sources:
1. **MDN, WebGPU API** — describes WebGPU as *"Limited availability … does not work in some of
   the most widely-used browsers"*, only available in secure contexts, and states that WebGPU is the
   successor to WebGL, adding GPGPU compute, cheaper CPU-side per-object rendering, compute-based
   particles and post-processing filters (colour, sharpening, depth-of-field), and GPU-side culling and
   skinning. It also documents **compatibility mode** (`featureLevel: "compatibility"`), which restricts
   WebGPU to a subset runnable on OpenGL ES 3.1 / Direct3D 11, and that "restricted applications run
   on all browsers that support core WebGPU."
2. **caniuse, WebGPU** — support as fetched:

   | Browser | Support |
   | --- | --- |
   | Chrome desktop | 113+ supported |
   | Edge | 113+ supported |
   | Opera | 99+ supported |
   | Samsung Internet | 24+ supported |
   | Safari (desktop) | 26.0–27.3 **partial** |
   | Safari on iOS | **26.0+ supported**, earlier versions not |
   | Chrome for Android | **158+ supported** |
   | **Firefox (all) and Firefox Android** | **not supported** (only "disabled by default") |

3. **Godot 4 documentation, Exporting for the Web (stable, 4.7)** — states directly:
   - Web export **requires WebAssembly and WebGL 2.0**;
   - **Godot 4 can only target WebGL 2.0** (Compatibility rendering method);
     **Forward+ / Mobile are not supported on the web**;
   - **"Godot currently does not support WebGPU"**;
   - C# written projects **cannot be exported to web** in Godot 4;
   - threads require `SharedArrayBuffer` plus `Cross-Origin-Opener-Policy: same-origin` and
     `Cross-Origin-Embedder-Policy: require-corp`; since 4.3 a single-threaded export is the default;
   - web audio uses the Web Audio API since 4.3, but **AudioEffects, reverb and doppler, procedural
     audio and reliable positional audio are not supported**;
   - low-level networking is not implemented; only HTTP client/requests, WebSocket client and WebRTC are;
   - the browser **pauses the project when the tab is not active**;
   - fullscreen and mouse capture require an input event; gamepad and clipboard require a secure context
     and gamepad mapping is unreliable.

**Everything else in this report is either read from the source, fetched from the three sources above,
or explicitly labelled [ASSUMPTION].** No performance figure appears here as a measurement, because no
device was used and nothing was profiled.

---

# 1. CURRENT ARCHITECTURE — LIMITATIONS

## 1.1 Rendering: what Canvas 2D actually cannot do

| Limitation | Kind | Evidence |
| --- | --- | --- |
| No per-pixel programmable shading — every effect is a CPU-side gradient or blend mode | **Actual, fundamental** | `game.js drawLighting` (radial gradients + `lighter`/`multiply`), `art.js` tints |
| No normal mapping, no per-pixel lighting, no specular | **Actual, fundamental** | no shaders exist anywhere in `src/` |
| No post-processing (bloom, depth of field, chromatic, colour grade) beyond `filter`/blend fills | **Actual** | `drawAtmosphere` only fills gradients |
| No instancing: every sprite is a separate `drawImage` | **Actual** | `art.js`, `world.js bandDraw`, `game.js drawParticles` |
| Lighting cost is O(lights) × full-screen *radial gradients per frame* | **Actual** | `drawLighting` `add(x, y, radius…)` builds a gradient per light per frame |
| Several full-screen fills per frame (`fog wash`, `far haze`, `farHaze`, vignette, hurt vignette) | **Actual** | `drawAtmosphere` `game.js` |

**Lighting scaling verdict: it does not scale.** The lighting is a half-resolution light map at
`lightScale = 0.5`, multiplied over the world, with a separate additive radial gradient per light per
frame. At ~30 lights (torch + up to 16 souls + boss + up to 12 enemy bullets) that is 30 `createRadialGradient`
calls plus hundreds of fills **every frame**. Shader-based lighting, a shadow-casting pass, or a *stencil*
mask is not possible at all.

## 1.2 Animation: the architecture's deepest structural limit

`src/rig.js` paints 8 frames per creature from a profile body, and `src/sprites.js` cuts a painted sheet
into 9 poses. What it cannot do:

- **No interpolation.** A pose is chosen by the ground covered
  (`game.js` gait for the player, `art.js strideFrame` for enemies and bosses): the frame index jumps in
  discrete steps, and `poseHold` exists only to soften the snap when the player stops.
- **No skeleton.** A "rig" is a sequence of finished canvases, not a bone hierarchy. A limb cannot be
  posed independently, aimed, or reacted to a hit.
- **No blending.** Two poses cannot be cross-faded: a swing cannot blend into a walk.

**Verdict:** sophisticated character animation (grappling, hit reactions, aim offsets, cloth) **is not
supported by the architecture**, not merely hard to do. The `sprites.js` / `rig.js` split is a "sprite
sheet" renderer, not an animation system.

## 1.3 Simulation: what scales, what does not

`updateEnemies` (`game.js:1008-1207`) is O(n) per enemy with an O(n²) separation pass, which is fine for
n ≤ 14 (`levels.js` `spawn.maxAlive` of 8/10/12/14). Behaviour is state-driven per kind, which is simple
and **can support more complex AI**; it is JS CPU cost that limits it, not a structural limit.

**Verdict:** enemy AI is a *cost* limit, not a structural one. It can grow to hundreds of enemies only
with a different update strategy (spatial hash, threading), and threading on web requires COOP/COEP headers.

## 1.4 Asset pipeline: what becomes expensive

- **Discovery by filename** — trees are found by trying `asset.png → asset.jpg → asset.jpeg` (`sprites.js loadArt`, `world.js loadLayer`).
- **Per-pose canvases.** Each sheet is cut into 9 poses, each baked to its own canvas at `SCALE = 5.7`
  for the hunter; the photo pipeline for all 15 sheets. Memory grows linearly with creatures × poses.
  **Actual risk, reasoned:** a 300×300 canvas per pose × 135 poses is tens of MB of resident canvas
  memory. (No measurement was made.)
- **No atlas, no compression, no mip map, no streaming, no interleaved assets.** Any of these would have
  to be built from scratch.
- **Synchronous pixel work at load.** `cutOut` / `measure` read and write every pixel of every sheet on
  the first draw, blocking the main thread.

**Verdict:** the pipeline can grow to perhaps 30–50 sheets before memory and load time become serious, and
to a few hundred only with a new atlas/streaming pipeline. **It cannot support a large art library as it stands.**

## 1.5 Environments and future costs

The environment is built from four banded layers per land, 15 objects scattered per depth, photographed ground
and a foreground fringe, all drawn as tiled canvases. Adding normal-mapped terrain, destructible cover,
real foliage animation or a "real" depth of field would mean **either a shader pipeline or CPU deformation**.
Neither exists.

---

# 2. TECHNOLOGY OPTIONS

## 2.1 Facts that constrain every option

- **WebGPU is not on Firefox** (caniuse, all listed versions: "disabled by default") and only **partial on
  Safari 26+ desktop**, while **Safari iOS 26+** is supported. So a **WebGPU-only renderer is not an option**
  if the game targets a browser generic to iPhone, Android and desktop.
- **Godot web export cannot do what Order 003 asks for** (Godot docs): Forward+/Mobile are not on web,
  "Godot currently does not support WebGPU", C# cannot be exported to web, threads need COOP/COEP, Tab
  pauses, audio limits (no doppler/reverb/procedural, unreliable positional), networking limited.
- **WebAudio is still the only synthesiser path on every option** (the existing `audio.js` is already a
  complete WebAudio synth), unless a native engine (Godot/Unity) is used — and then iOS still needs a gesture.

## 2.2 Options A–F, plus others

### A. Continue Canvas 2D (improve the existing engine)
- **Delivers:** better painted layers, better parallax, more sprites, richer palette, HUD polish.
- **Cannot deliver** (it is not a cost limit but a **capability limit**): normal maps, GPU lighting,
  post-processing, skeletal blending, smooth limb animation, dynamic fog volumes. The order's requirements 4
  and 1.2 are therefore not reachable.
- **Cost:** low; risk: low. **Verdict: not sufficient for the long-term target on its own.**

### B. TypeScript + WebGL2, custom renderer (recommended core)
- **Delivers:** per-pixel lighting with normal maps, a real lighting/shadow pass, instanced quads, post-processing
  (bloom/DoF/vignette via framebuffers), skeletal skinning (bone matrices in a vertex shader), sprite atlases.
- **Browser support** (caniuse/Godot docs): WebGL 2.0 is available on Safari 15+, all desktop browsers; Godot
  docs warn "**Safari has several issues with WebGL 2.0 support**", so a Chromium/Firefox test matrix is
  needed to catch them.
- **Cost:** a renderer ~3–6 thousand lines to start, but game-specific. TypeScript catches binding errors.
- **Risk:** Sprite/animation systems need re-authoring, since the sheet pipeline does not carry bones.

### C. Rust + WebAssembly + WebGPU, custom engine
- **Delivers:** the best possible GPU state, memory layout, and (with wgpu) a WebGPU backend.
- **Blockers:** **Firefox has no WebGPU**; Safari desktop is only partial; WASM threads need COOP/COEP; the
  build/CI is heavy; the toolchain and debugging are slower.
- **Cost:** a full custom engine (core, GPU abstraction, WASM boundary) is months, not weeks; only justified
  if the simulation needs much more CPU than 15 actors.
- **Verdict (rule: not because Rust is fast):** only adopt this for (a) a *much* bigger simulation, (b) a
  deterministic replay/anti-cheat or a server simulation — neither is in scope today.

### D. Godot Engine (browser & mobile)
- **The docs are decisive:** Web export requires WebAssembly + **WebGL 2.0**, Compatibility renderer only;
  **no Forward+/Mobile; no WebGPU; no C# web export.** Audio is limited (no effects, reverb, doppler,
  procedural), and the browser pauses the tab. Dynamic lighting in WebGL2 Compatibility may run (Godot 2D lights
  with normal maps work in Compatibility since 4.x) but the *quality target* (post-processing, GPU particles,
  forward-lit sprites) cannot be met. [ASSUMPTION: Godot's 2D Light2D supports normal maps and some shadows in
  Compatibility; not fetched, not verified.]
- **Native mobile** (Godot to iOS/Android) would deliver far more, but that requires an app-store build and a
  native app, which is a *different product* to a web preview.
- **Verdict:** ruled out for the browser-first product. Not because Godot is bad, but because its web export
  cannot carry the ordered requirements.

### E. Unity (browser & mobile)
- **Facts:** Unity can export WebGL 2 builds; WebGPU support is **not verified here** [ASSUMPTION: Unity 6.x
  has WebGPU support emerging; unverified]. Builds are large (tens of MB) and the iPhone Safari WebGL2 issues
  apply. License and editor costs; a heavy production pipeline (no plain files, a Unity project with its own
  assets, git-lfs for art), which conflicts with the project's "plain files served as they are".
- **Verdict:** ruled out for this product — not because Unity cannot run on the web, but because the download
  size, the pipeline and the iPhone Safari support are worse than a WebGL2 web renderer.

### F. Unreal Engine
- **Facts:** Unreal's HTML5 export was removed from the official engine (UE 4.24); modern UE has no official
  browser export. Community Emscripten ports exist but are not production-supported [ASSUMPTION: known but not
  fetched here]. Its production capabilities are for AAA *native* games with a large team, which is not this
  product.
- **Verdict:** ruled out for the browser.

### G. Other compelling alternatives
- **PixiJS v8 (TypeScript, WebGL2 + WebGPU renderer, 2D-first)** — batching, textures, filters (post-processing),
  and spritesheets; **supports WebGPU and WebGL2** [ASSUMPTION: known, not fetched]. It would own the renderer but
  leave the simulation and art identity in the project. A real middle path. Its skeletal support is limited —
  animated skinned characters need custom meshes/shaders (as in Spine runtime).
- **three.js (WebGPURenderer/WebGLRenderer)** — production-proven, but 3D-oriented; a 2D game would be built
  out of quads/camera, larger bundle and per-frame cost, and a mismatch with the game's identity.
- **Babylon.js** — full engine with WebGPU + WebGL2, but overkill for a 2D game.
- **Spine web runtime (esoteric software)** — a real 2D skeletal animation runtime, production-proven, and the
  honest answer for "smooth character animation with blending." [ASSUMPTION: known, not fetched.] Licensing and
  re-authoring assets are a cost.

---

# 3. RUST ENGINE INVESTIGATION

**Recommendation: do not build a Rust/WASM engine for this game now.** Not because Rust is slow (it is not), and
not because WebGPU is unbecoming, but because **the game's simulation fits in JS comfortably**, and a custom Rust
engine would spend its value on rebuilding what JS already does. If chosen later (Milestone 6, below), the honest shape
is this:

| System | Language | Why |
| --- | --- | --- |
| Engine core (loop, clock, fixed step) | **Rust** | deterministic, no GC, memory control |
| Rendering abstraction (passes, batching, framebuffers) | **Rust (wgpu)** | one API for WebGPU and native |
| WebGPU renderer | **Rust (wgpu-hal webgpu backend → wgpu)** | shared with native |
| WebGL2 fallback | **Rust (wgpu GL backend)** | unify with the same pipeline description |
| Simulation and physics | **Rust** | fixed step, no allocation on the hot path |
| Entity/component architecture (ECS) | **Rust** (a simple ECS, not a framework) | cache-friendly, deterministic |
| Animation system (skeleton, blend) | **Rust** | pose sampling + blending between keyframes |
| Asset management (atlas, KTX2, streaming) | **Rust**, cooked offline in a build step (a JS/Node tool) | KTX2/Basis cooking is offline |
| Audio | **JavaScript (WebAudio)** | WebAudio is synthesised in JS; do not rebuild it in Rust |
| Input | **JavaScript** | Pointer Events, Keyboard Events, Gamepad API |
| UI/HUD | **JavaScript + DOM/CSS** | the existing HUD is mobile-safe and complete |
| WebAssembly compilation | `wasm-bindgen`/`wasm-pack` with `--target web` | small glue, ES module |
| Browser integration | a small JS/TS module that owns the canvas, the UI and the WASM worker | no framework |
| Desktop/mobile deployment | same WASM build through the web; native via wgpu (Windows/Mac/iOS) if needed | one renderer, two hosts |

**What should *not* be rewritten in Rust:** the HUD/DOM, the input layer, the settings, the persistence, the shop,
the achievements screens — they are DOM, and moving them to Rust buys nothing. **The honest risk** is that a Rust custom
engine costs months to reach the current quality, so it would be a **Milestone 6**, not a starting move.

---

# 4. VISUAL PRODUCTION REQUIREMENTS

| Requirement | Delivers where | Reliability in browsers | Notes |
| --- | --- | --- | --- |
| Dynamic lighting (per-pixel, coloured) | **WebGL2/WebGPU shaders** | WebGL2 everywhere modern; WebGPU partial | a 2D light pass with normal maps |
| Normal mapping | **Fragment shader + normal texture** | WebGL2/WebGPU verified-capable | needs normal maps authored from the painted art [ASSUMPTION on authoring] |
| Screen-space effects (bloom, DoF, grade) | **Framebuffers + fragment passes** | WebGL2 pass loops; WebGPU cheaper | iPhone fill-rate limits (risk) |
| Volumetric-looking fog | **Screen-space raymarch in a fragment shader** or layered sprites | WebGL2 raymarch is fill-heavy on mobile | not really volumetric on most phones |
| Advanced particles | **Instanced quads on the GPU**; compute particles only on WebGPU | WebGL2 instancing; WebGPU compute | WebGL2 has no compute shaders |
| Layered parallax | **Already implemented in Canvas 2D, scales to WebGL2** | reliable everywhere | sheet layers stay as atlases |
| Character skeletal animation | **A skeletal runtime (Spine, or a custom skinning shader)** | WebGL2 skinning works; CPU bone animation needed | **the sheets as painted cannot blend** |
| Smooth animation blending | **Crossfade in a vertex shader or CPU** | WebGL2 | needs a skeleton, not poses |
| Advanced enemy/boss animation | **Same skeleton + animation graph** | same | new animation authoring |
| High-quality environments | **normal-mapped terrain + light + shadow**, GPU fog | WebGL2/WebGPU | new art authoring |

**The decisive fact:** all of the above are deliverable in a browser **on WebGL2, today**; only *volumetric* fog and
*compute* particles want WebGPU, which **Firefox lacks**.

---

# 5. PERFORMANCE AND PLATFORM STRATEGY

| Platform | WebGL2 | WebGPU | Risks |
| --- | --- | --- | --- |
| iOS Safari | Safari 15+ | **26+ supported** (caniuse) | fill-rate, thermal, audio gesture, no threads without COOP/COEP |
| Android Chrome | yes | **158+ supported** | memory, thermal, per-device GPU variance |
| Desktop Chrome / Edge | yes | 113+ supported | none major |
| Desktop Firefox | yes | **not supported** (caniuse) | must keep a WebGL2 fallback |
| Desktop Safari | yes | **partial 26.0–27.3** (caniuse) | test both paths |
| Wasm threads | **COOP/COEP needed** (Godot docs) | not needed for compute | hosting headers may not be under the project's control |
| Wasm SIMD | broadly supported [ASSUMPTION] | n/a | optional acceleration |
| Memory | explicit GPU resources, no GC | same | texture budget, atlas/KTX2 |
| Thermal | per-pixel fill, GPU lights, post | **compute** for particles | cap fill rate, reduce resolution of light passes |

**Strategy:** design for **WebGL2 as the guaranteed path, WebGPU as a progressive enhancement**, and keep the
**existing Canvas 2D HUD** because it is already mobile-safe and costs nothing. Do not claim WebGPU compatibility
for Firefox, and do not rely on WASM threads, since COOP/COEP headers may not be under the preview's control.

---

# 6. MIGRATION STRATEGY

## 6.1 Hybrid migration (recommended) vs a complete rewrite

| Option | Cost | Reuse | Risk |
| --- | --- | --- | --- |
| **Complete rewrite in Rust** | months; new simulation and art pipeline | low | high, and the game's identity in the simulation would be rebuilt from zero |
| **Complete rewrite in WebGL2 TypeScript** | 1–2 months | simulation reused; art and HUD reused | medium |
| **Hybrid: keep simulation and HUD, replace only the renderer** | 3–6 weeks | simulation, HUD, shop and audio reused | **lowest** |

**Recommendation: hybrid, in stages.** The simulation, the director layer, the input, HUD, shop, achievements and
audio are the game's identity and are already tested in the code. Only the **renderer** needs replacement.

## 6.2 The staged plan

**Stage 1 — finish the current path (small, P0).** Close the stylesheet cache buster, remove the duplicate land-start
announcement, make `Thin Air` symmetric, and verify the ground tone. This does not need any new technology.

**Stage 2 — abstraction layer (1 week).** Introduce `renderer.js` as an interface (`drawWorld`,
`drawActor`, `drawParticles`, `drawLighting`, `post`) and route all calls through it, with the Canvas 2D
implementation behind that interface. This lets the WebGL2 renderer be written behind a stable API without touching the
simulation.

**Stage 3 — WebGL2 renderer behind the interface (3–5 weeks).** Warm up all existing art into an atlas, and port the world/actors/lights to a
sprite batching pipeline. Retain Canvas 2D as the fallback, selected by WebGL2 detection.

**Stage 4 — GPU lighting and normal maps (2 weeks).** Light pass at half resolution, normal-mapped sprites, a few
real occluders. This is where the ground, the trees and the light finally meet in a way that looks post-AA.

**Stage 5 — skeletal animation (3–4 weeks).** Move from the sheets to skeletons with Spine or an in-house skinning
pipeline; blend poses and add aiming/turning.

**Stage 6 — WebGPU backend (2 weeks, only if the measured fill/particle cost justifies it).** Behind feature
detection, and never as the only path (caniuse: Firefox lacks WebGPU).

---

# 7. FINAL RECOMMENDATION

## A. Current architecture assessment
A **coherent, well-shaped Canvas 2D engine** with a complete run loop and a complete director layer. Its limitations
are **actual**, not hypothetical: no per-pixel lighting, no normal maps, no post, no skeletal animation. Those are
capability limits of Canvas 2D, not code quality problems. The code is well separated and builds on plain files; its
weakness is not architecture but the *absence* of a renderer.

## B. Technology comparison

| Option | Visual ceiling | Browser reach | Cost | Verdict |
| --- | --- | --- | --- | --- |
| A. Canvas 2D | low-medium | universal | low | not sufficient |
| **B. TypeScript + WebGL2 custom** | **high** | **universal fallback**, WebGL2 | medium | **recommended** |
| C. Rust/WASM/WebGPU | highest | **no Firefox**, Safari partial | months | later, if simulation grows |
| D. Godot | medium on web (no WebGPU/Forward+) | WebGL2 only, threads require COOP/COEP | high | ruled out |
| E. Unity | medium-high | WebGL2; large downloads | high | ruled out |
| F. Unreal | n/a on web | no official HTML5 | very high | ruled out |
| G. PixiJS/three.js/Babylon/Spine | high | WebGL2/WebGPU | less than a custom engine | **possible** middleware, but the custom path is clearer |

## C. Recommended long-term architecture
**TypeScript simulation + a thin WebGL2 renderer behind a renderer interface, with a WebGPU backend later behind
feature detection (Firefox lacking it).** The simulation, director, input, HUD, shop, achievements, and audio remain
where they are.

## D. Engine architecture diagram

```
            ┌────────────────────────── index.html (canvas + HUD DOM) ─────────────────────────┐
            │                                                                              │
            │  src/ui.js (DOM HUD, screens, shop, achievements, records)                    │
            │  src/input.js (pointer sticks + keyboard + Escape)                            │
            │  src/audio.js (WebAudio synth)                                               │
            │           concentric; no DOM knows of the renderer, no renderer of the DOM      │
            └───────────────▲──────────────────────────────────────────────────────────────┘
                            │ state + commands
            ┌───────────────┴──────────────────────────────────────────────────────────────┐
            │ src/main.js (boot guard)                                                      │
            │ src/game.js (simulation: run state, spawning, combat, bosses)                  │
            │ src/meta.js (director: combo, challenges, achievements, modifiers, lifetime)    │
            │ src/levels.js, upgrades.js, entities.js (data)                                 │
            └───────────────▲──────────────────────────────────────────────────────────────┘
                            │ draw() / state
            ┌───────────────┴──────────────────────────────────────────────────────────────┐
            │ src/renderer.js — the renderer interface (drawWorld, drawActor, drawLights,     │
            │ drawParticles, post)                                                          │
            │        ┌──────────────────────────────┴────────────────────────────┐            │
            │        │ src/render/gl2.js (WebGL2)   │ src/render/gpu.js (WebGPU, later) │
            │        │  - sprite atlas batching      │  - same passes, compute         │
            │        │  - normal-mapped sprites     │  - particles on compute         │
            │        │  - half-res light pass       │                                 │
            │        │  - framebuffer post (bloom,  │                                 │
            │        │    DoF, grade)               │                                 │
            │        └──────────────────────────────┴────────────────────────────┘            │
            │ src/render/farm.js (Canvas 2D fallback; the current art, unmodified)          │
            │ src/art.js (atlas + skeleton + painted fallback)                              │
            │ src/rig.js (procedural skeleton/pose painters, as the fallback)                │
            └──────────────────────────────────────────────────────────────────────────────┘
```

## E. Rendering pipeline proposal (WebGL2)

```
frame:
  1. parse world state → ordered draw list (already done in render())
  2. background pass: parallax atlases on a single quad batch, one shader
  3. ground pass: painted ground tiled; decal splats to a world-space texture (ping-pong, additive)
  4. actors pass: sprite atlas quads, normal-mapped, cast through a small shadow pass
  5. light pass: half-res RGBA target, additive per light (torch, souls, muzzle, boss, e-bullets)
  6. post pass: bloom (threshold+blur), depth-of-field (from a depth/id target), vignette/grade
  7. composite to the canvas (WebGPU would use a compute pass for bloom; WebGL2 a fragment pass)
```

## F. Asset and animation pipeline proposal

- **Atlas, not per-pose canvases.** Every creature sheet becomes an atlas texture at 1x/2x with normal and material maps. `sprites.js` keeps painting sheets as a fallback while the atlas loads.
- **A skeleton, not a pose.** Every creature gets a bone hierarchy and keyframed animations (idle, walk, run, turn, hurt, attack) authored in Spine/DragonBones or in-code; **a painted sheet is used as the fallback**.
- **Authored once at build time.** `cutOut`/`splitRow`/`blurOf` and the sheet rebuild become the *asset cook step* (an offline tooling script), not a runtime boot cost.
- **Streamed per land.** Each land's atlas and ground layers are streamed on the next land start, keeping the memory to one land's assets.

## G. Browser and mobile deployment strategy
- **WebGL2 first, WebGPU later**, behind feature detection; **Canvas 2D as the fallback**.
- WebAssembly stays for a future simulation core only; the web build is the same files served from the preview.
- **iOS Safari:** unlock audio on the first gesture; test the WebGL2 path because Safari has issues with WebGL 2.0; the banner/HUD remains DOM.
- **Android Chrome:** WebGL2 is reliable; memory/thermal budgets require atlas compression and half-res lighting.

## H. Migration roadmap

| Milestone | Work | Technology | Time (estimate) |
| --- | --- | --- | --- |
| 0 | P0 fixes | none | days |
| 1 | Renderer interface (`renderer.js`) | TypeScript | ~1 week |
| 2 | WebGL2 renderer behind the interface | WebGL2 | 3–5 weeks |
| 3 | GPU lighting + normal maps | WebGL2 | ~2 weeks |
| 4 | Skeletal animation + blending | Spine/custom skinning | 3–4 weeks |
| 5 | WebGPU backend behind feature detection | WebGPU | ~2 weeks |
| 6 | Rust/WASM simulation (if the game grows) | Rust/wasm-bindgen | months |

## I. Risks, trade-offs and unresolved questions

1. **Firefox lacks WebGPU** (caniuse) — a WebGPU-only path is simply not deliverable. **Unresolved:** will the game
   ever need to support Firefox desktops? If yes, WebGL2 must remain a first-class path, not a fallback.
2. **Godot's web export cannot do Forward+/Mobile/WebGPU** (Godot docs) — so its engine cannot deliver the ordered visuals on
   the web. **Unresolved:** is the target web-first or native app? A native iOS/Android app would favour Godot, but it is a
   different product to the app's preview.
3. **Two renderers cost double.** A hybrid keeps the simulation but must maintain Canvas 2D and WebGL2 until migration
   completes. **Unresolved:** how long is the fallback kept?
4. **Spine/DragonBones licensing and re-authoring** — new art authoring, and the painted sheets would need skeleton
   authoring. **Unresolved:** who authors it, and in what tool?
5. **Threads need COOP/COEP headers** (Godot docs) — those headers may not be under the preview's control, so threads
   may not be usable. **Unresolved:** does the hosting allow them?
6. **iOS WebGL2 "issues"** (Godot docs) — the iPhone is the primary device, so a very early device test is essential.
7. **No measurements.** No profile, no device, no thermal data. **Unresolved:** what is the actual fill rate and memory?

## J. Why this is superior for Soul Harvest

- **It changes the one thing that is actually limited** (the renderer) and leaves the one thing that is already working
  (the run). A full rewrite would rebuild the simulation, the director layer, the HUD, the shop and the audio, which are
  currently the game's strongest parts.
- **It guarantees support today**, on the iPhone (WebGL2), instead of betting on WebGPU, which **Firefox lacks** (caniuse).
- **It leaves the way to WebGPU and Rust open**, because the renderer sits behind an interface. So the game can adopt a
  WebGPU backend and a Rust simulation later *without* another rewrite.
- **It is honest about cost.** A custom engine is a months-long project, not a fashion statement; a hybrid is 3–6
  weeks to the first better-looking frame.

**Recommendation: TypeScript + WebGL2 renderer behind a renderer interface, hybrid, staged; not Rust, not Godot, not
a full rewrite, until a real measurement proves the simulation, not the renderer, is the bottleneck.**

---

**This report modifies no project file. It is ready for the Game Director's decision.**
