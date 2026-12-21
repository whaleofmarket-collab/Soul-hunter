# Milestone 3 — Bellbound

Open bell.html from the same HTTP server as the classic game. The title screen links to both modes. This preview uses the existing sprite loader and rig, with separate simulation, encounter design and controls. It does not read or overwrite classic saves.

## The hunt

The lost choir can only be freed with its captors’ own fire. Move with A/D or arrows and tap Space to reflect. Touch controls follow the same rules. Escape pauses. Each guard lasts 340 ms with an 860 ms cooldown. Successful reflections reset the cooldown.

- Two airborne sentries alternate shots. A ground predator signals its lunge with a red stripe. Catch it with the guard to buy three seconds.
- Position determines which bell receives a reflection. Two out of three grants Mercy on the left (+2 health, capped at five) or Wrath on the right (double boss damage).
- The Bell Keeper alternates fire and floor strikes at half health. A strong counter can skip a floor attack. Remaining health carries across with one heart restored.
- In the Salt Cathedral, gusts push the hunter. Guarding anchors them. The Hollow Saint closes a second lane on the side toward the center. Move away from both marks before impact.
- Defeat retries the current act. Victory allows a fresh run.

## Verification and handoff

Run `node bell/test.mjs` to simulate both choices in each act and confirm that idle hunters lose. The browser presentation uses a 60 Hz simulation independent of display refresh. Actor sheets are reused. The new encounter model is JavaScript and has no Rust dependency yet.

Next work should measure unassisted player timing and route choices, then port the verified encounter rules into the Rust core.

## Milestone 4 — Judgment

The Saint switches to a separate attack pattern at three health. A three-second
cast highlights a shelter behind the first intact salt spire, relative to the
Saint. The hunter's feet must be inside the strip when the countdown ends.
Guard anchors against wind but cannot block Judgment. Shelter refreshes guard.
The spire shatters on impact even when the hunter fails to reach cover.

After a counter window the Saint destroys the other spire. The last sequence
alternates paired floor seals and shots. The Bell Keeper retains the original
single strike. Both bosses reuse painted sheets. The Saint's rise, halo and
salt fragments are procedural.

Run node bell/test.mjs for both oaths, both cast directions, the shelter
boundaries, taking damage through guard and consuming the pillars. Next test
the timing with human players before tuning the wind or countdown.

## Milestone 5 — Rust combat

Bellbound loads the shared WebAssembly module by default. It starts with
JavaScript while loading and keeps that backend on failure. Append
`?combat=js` to bell.html to force the reference path. Inspect
`document.documentElement.dataset.combat` after loading for rust or js.

Rust advances the wolf and hyena state machine and resolves their contact,
stun and recovery. It also integrates each projectile and checks hits,
reflections, arrival and expiry. The browser owns the state between steps
and resolves events in reverse projectile order, so a lethal hit or boss
transition can still stop later events. Boss scheduling, hazards, health,
oaths, player movement and rendering remain JavaScript.

Use the build instructions in engine/README.md. Run node bell/test.mjs
from the repository root to compare resulting state for every step in the
route tests and 10,000 seeded combat cases. Run node engine/check.mjs to
check the classic selector against the same binary. Rebuild the module
whenever the Rust source changes. The ABI assumes a fixed 60 Hz simulation.

Next measure full-frame cost and JS/Wasm call overhead on matched replays
before deciding whether to batch projectile updates. No FPS improvement
has been established for this port.

## Milestone 6 — matched gameplay profiler

Open [bell-profile.html](../bell-profile.html) over HTTP and leave it visible.
The benchmark plays the Mercy route through both acts, starting each at full
health. It runs both combat backends against both rendering paths in opposite
orders for each act. Each replay uses recorded inputs and must finish in the
same state as the reference. Assets are preloaded. The profiler skips menus,
audio and manual input. It measures steady play, excluding first-load costs.

- simUs measures average simulation time in microseconds per fixed tick.
- drawMs measures average CPU time issuing Canvas commands per frame.
- p95Ms measures the 95th percentile between animation frame callbacks.
- over25ms counts intervals longer than 25 ms.

CPU timings include browser timer noise. Deferred GPU work can affect frame
intervals without appearing in drawMs. Use multiple runs on target devices
before choosing settings. The optional ?quick=1 mode advances six ticks per
frame and is only a smoke test.

The renderer takes a canvas and reads simulation state through draw(state).
The optional landscape cache composites the background, shade and floor into
one 960 × 540 surface, about 2 MiB of RGBA pixels before browser overhead.
The same surface is repainted when the act changes. Characters, particles,
warnings and HUD remain dynamic. Combat and input own no rendering resources.

One headless Chromium run in the development container on 2026-12-20
produced 3,199 frames per configuration with matching final states.

| Combat and landscape | Simulation µs/tick | Draw ms/frame | p95 interval ms | Intervals over 25 ms |
| --- | ---: | ---: | ---: | ---: |
| JS direct | 13.32 | 0.311 | 16.8 | 18 |
| Rust direct | 19.63 | 0.336 | 16.8 | 11 |
| Rust cached | 20.23 | 0.260 | 16.7 | 4 |
| JS cached | 18.94 | 0.323 | 16.8 | 9 |

The game uses the cache by default. Both cached cases had fewer long
intervals in this run. The JS draw mean increased slightly. There is no
demonstrated Rust speedup for this workload or hardware power measurement.

## Milestone 7 — WebGL2 landscape preview

Open [Bellbound with atmosphere](../bell.html?renderer=webgl2) on the HTTP
server. The foreground stays on Canvas 2D for readable controls and combat
telegraphs. A second surface behind it shades the cached landscape with
drifting mist, a hunter glow and light shafts. Salt dust follows the wind
phase and the Saint's charge increases the light. The texture is uploaded
once per act change. The default URL still uses one Canvas surface.

Inspect canvas[data-renderer] for webgl2 or canvas. Without WebGL2, on shader
initialization failure or after context loss, the foreground draws the full
cached scene. Reload to try WebGL2 again. The milestone 6 profiler compares
the two Canvas paths only. Its numbers predate the sprite grid fix.

The wolf and hyena sheets now use explicit three-column, four-row grids.
Gutter detection had combined multiple poses into one visible actor.
Chromium checks covered both 12-pose sheets, a missing WebGL2 context,
forced context loss and touch pause/resume. Hardware GPU, mobile thermal
and battery performance remain unmeasured. Next compare the preview with
the one-surface renderer on physical devices before changing the default.

## Milestone 8 — Soul Memory

Reflect a sentry orb during the ritual to gain Wing. Guard a predator leap
to gain Fang. Blue feathers and a gold fang mark stored powers. The Q button
shows the current power and doubles as the touch control. One charge of each
can be carried into the boss fight. A new act or retry clears both charges.

- Wing remotely reflects the nearest incoming shot toward the current bell
  or boss. A missing target preserves the charge.
- Fang dashes 205 world units along movement or facing, limited by the arena.
  It grants no invulnerability. A blocked dash keeps the charge.
- Holding both converts the next release into Fusion. It returns an orb
  and stuns the ritual beast for three seconds or adds one damage to the
  boss counter after the oath bonus. Both memories are consumed together.
- Spending a remote return in the ritual makes a sentry line up a flanking
  shot opposite the predator. The FLANK warning lasts at least a second
  unless the ritual ends first. Ordinary close reflections still work.

The shared JS encounter layer manages power storage, activation and enemy
response. Both combat backends resolve the subsequent projectile and beast
steps. Run node bell/test.mjs to verify both oaths, collision parity, power
acquisition and consumption, failed casts, flanking and Judgment entry.
Browser checks earned Fusion by playing the opening ritual, then spent it
against the Bell Keeper using touch with Rust and Q with JS. Next evaluate
whether players notice the choice to spend early or save for the boss.

## Milestone 9 — perspective arenas

Select **3D preview** from the Bellbound menu, or open
[the preview](../bell.html?renderer=3d) over HTTP. The regular entry keeps
Canvas as the default. The separate webgl2 option retains atmosphere only.
The 3D option adds one depth-tested mesh pass per frame. Missing WebGL2
or context loss returns the foreground to the full Canvas landscape.

The Drowned Choir uses forked trees and root spurs. The Salt Cathedral uses
arches, columns and crystal clusters. Both use a beveled stone floor. Each
act has one deterministic vertex buffer, replaced on act change. The camera
follows the hunter and rises during boss attacks. The projection preserves
the combat plane at Z = 0. Reduced motion disables the camera movement.
The light follows the hunter and intensifies during guard. Judgment and
boss hits add a second light. Characters, combat indicators and the HUD
remain sprites and Canvas graphics. The distant scenery is painted.

Run node bell/arena.test.mjs and node bell/test.mjs from the repository
root. The geometry tests check determinism, finite data, normals, depth
bounds, foreground clearance and a one MiB buffer budget. Headless Chromium
checks included entry through the menu, movement, a staged Judgment scene,
forced context loss, a blocked WebGL2 context, atmosphere only, Canvas,
touch controls and pause/resume. Physical mobile frame time and thermal
behavior are still unmeasured. Next compare frame pacing across all three
paths and prototype a rigged character on the fixed combat plane.

## Milestone 10 — articulated hunter

Select **3D preview** on the Bellbound menu. The hooded hunter uses a
procedural rigid-segment rig. Two-link inverse kinematics place the knees
and elbows from foot and grip targets. Guard, hurt and Soul Memory release
affect the pose and weapon. The model shares the arena context and uses
one instanced draw. Combat state and collisions remain independent of poses.
Enemies and bosses still use sprites. This is a low-poly prototype without
skinned artwork or authored animation clips.

Use [3D with the sprite](../bell.html?renderer=3d&hunter=sprite) for a
reference. If WebGL2 is unavailable or the context is lost, the regular
Canvas landscape and hunter sprite take over. Run node bell/hunter.test.mjs,
node bell/arena.test.mjs and node bell/test.mjs for regression checks.

[Compare graphics modes](../bell-profile.html?graphics=1) replays 225
recorded states per mode, including movement, boss combat and Judgment.
It excludes simulation and warm-up. Keep the tab visible. The table shows
one headless Chromium run at 960 × 540. The draw column measures CPU time
issuing commands. The interval columns measure browser frame pacing.

| Mode | Mean draw ms | Median interval ms | p95 interval ms | Over 25 ms |
| --- | ---: | ---: | ---: | ---: |
| Canvas sprite | 0.371 | 16.7 | 16.8 | 0 |
| WebGL2 atmosphere sprite | 0.380 | 16.7 | 33.3 | 18 |
| 3D sprite | 0.576 | 33.3 | 49.9 | 148 |
| 3D rig | 0.668 | 33.3 | 50.0 | 187 |

The first offscreen rig experiment averaged 11.896 ms of draw submission.
Sharing the context removed the expensive surface copy. The preview still
missed many frames here. Next profile on mobile hardware and evaluate
adaptive landscape resolution before expanding the rig to enemies.

## Milestone 11 — articulated predators and adaptive resolution

Open [3D preview](../bell.html?renderer=3d) for the wolf and hyena rigs.
The wolf has a long tail and a low shoulder line. The hyena has higher
shoulders, a short tail and spotted flanks. Four legs, jaw, ears and tail
follow the existing hunt, warning, leap and stun states. The hunter gains
hood trim, layered shoulder armor and a luminous weapon sight. Birds and
bosses still use painted sprites. Both rigs reuse the same instanced geometry
and shader. The hunter draws last so contacts cannot hide the player.

Adaptive resolution is enabled only in the 3D preview. It scales the WebGL
surface between 960 × 540, 768 × 432 and 640 × 360. The foreground remains
960 × 540 for HUD, warnings, controls and projectile visibility. Slow windows
of 48 frames lower resolution by one step when at least 14 frames exceed
25 ms. Five consecutive windows with at most one slow frame each restore
one step. Pauses and gaps over 200 ms clear the timing history.
Use [fixed resolution](../bell.html?renderer=3d&quality=fixed) for comparison.

Run node bell/predator.test.mjs, node bell/hunter.test.mjs,
node bell/arena.test.mjs and node bell/test.mjs. The [graphics comparison](../bell-profile.html?graphics=1)
includes the same 225 recorded poses for fixed and adaptive rendering.

Headless Chromium, isolated run on 2026-12-20. Each row uses 225 frames.

| Mode | Median interval ms | p95 interval ms | Over 25 ms |
| --- | ---: | ---: | ---: |
| Canvas sprite | 16.7 | 16.7 | 1 |
| WebGL2 atmosphere sprite | 33.3 | 50.0 | 167 |
| 3D sprite | 50.1 | 83.4 | 224 |
| Fixed 3D rigs | 66.7 | 99.9 | 225 |
| Adaptive 3D rigs | 50.0 | 83.3 | 214 |

The adaptive pass ended at 640 × 360. Frame pacing remains poor in the
cloud browser. These figures do not predict phone performance. Keep the
preview optional. Next isolate terrain and atmospheric shader cost on real
hardware before enabling more expensive geometry.

## Milestone 12 — atmospheric texture and depth passes

WebGL now interpolates a deterministic 128 × 128 R8 noise texture for mist
and rays. Pixels outside the effect band return the landscape directly.
The arena, hostile rig and hunter use separate depth ranges and share one
depth clear. Forced context loss restored Canvas in Chromium.

In paired headless Chromium runs of 225 poses per configuration, all median
intervals were 16.7 ms. Counts over 25 ms changed from 108 to 81 for fixed
rigs and from 91 to 26 for adaptive rigs. Both adaptive passes ended at 768
pixels wide. Atmosphere-only counts increased from 2 to 12, 3D sprites from
32 to 35, and Canvas stayed at zero. These are isolated samples with variable
host load, not a general speedup claim. Recheck on mobile GPUs.

## Milestone 13 — the Bell Keeper

Choose **3D preview** and complete the first ritual. The Keeper uses the
shared rigid-segment renderer with a bronze bell, forked crown and layered
cloak. A lowered palm charges the incoming orb. During Fury the raised bell
signals a floor strike. The visor and chest rune change from cyan to ember.
A returned shot drives the hit reaction. These poses read the combat state
without changing attack timing, damage or collision.

Run node bell/keeper.test.mjs to check 4,800 pose samples and compare each
telegraph to live simulation attacks across both spawn sides and four health
values. Chromium automation completed the first ritual on Mercy, avoided
the Fury floor attack and reached the crossing with five hearts. Staged
checks covered the second boss and forced context loss. The Hollow Saint
and sentries remain sprites. Next give the Saint its own rig with distinct
poses for Judgment, seal placement and recovery.

## Milestone 14 · The Sunken Court

The bare server root now opens hunt.html. Explicit index.html keeps Classic and bell.html keeps Bellbound. The new PC encounter has its own JavaScript simulation in hunt/world.mjs at 60 Hz. It reuses the hunter and Keeper rigs with an instanced WebGL2 renderer, perspective shoulder camera, camera-relative movement and rotating minimap. It does not change saves or the Bellbound Rust/WASM simulation.

Collect three seals, reflect four orbs and evade marked ground in the second phase. See README for controls. Run node hunt/test.mjs for camera, movement, defeat and victory coverage. Chromium automation exercised root launch, seal collection, victory, restart, pause, earlier page launches and WebGL2 fallback. All five bell test scripts passed.

This is one keyboard-controlled arena. Campaign progression, additional enemies and touch input remain outside this preview. Hardware performance on Windows remains unmeasured.

## Milestone 15 · Ash Wolf

The first seal now locks the other two until the Ash Wolf falls. It chases, marks a fixed landing zone for 850 ms, leaps for 460 ms and recovers for 1.25 seconds. F faces the active target. J swings with a 220 ms windup and interrupts the wolf. The Keeper becomes vulnerable to one melee hit for 1.65 seconds after each reflected impact. Reflection alone can still win.

The renderer reuses the predator rig, adds a swing trail and landing marker, and lights the colonnade with hanging lanterns and drifting sparks. Chromium automation cleared both fights. Run node hunt/test.mjs for combat regressions and the bell test scripts for shared rig coverage. This is still one PC arena with a single wolf. Pack tactics and campaign progression remain future work.

## Milestone 16 · Ember Grove

A cyan gate links the opening wolf encounter to a second arena. Two wolves pursue independently with a staggered start. F and melee assist target the nearest wolf. Clear both, claim two seals and return to the Keeper. The violet shrine is optional and absorbs one hit, even across a gate. Restart resets the run. The two arenas share a circular footprint and use instant transitions.

Chromium automation cleared the full route without the shrine. The hunt simulation tests cover both routes including shield consumption. Run node hunt/test.mjs and all five bell test scripts.

## Milestone 17 · Grove navigation

The grove now uses a seven-sided perimeter and five collision stones. Terrain geometry drives the minimap, player bounds and wolf navigation. A cached visibility graph supplies A* detours for pursuit and F targeting. Strikes and wolf attacks require clear sight. Run node hunt/terrain.test.mjs alongside hunt/test.mjs and the bell tests. The grove floor remains level.

## Milestone 18 · Vaulting and checkpoints

Face a nearby grove stone and tap E when prompted. The hunter tucks into a 620 ms arc with camera lift. Vaults share the dash cooldown. A gate records the area and shield state in memory. Defeat offers a full-health retry from that area's entrance. Refreshing or starting again after victory resets progress.

The seven hunt and bell test scripts passed, including 80 vault landings and both checkpoint types. Chromium automation tested E from a seeded stone approach, then completed the route with a forced low-health defeat and a successful Keeper retry.

## Milestone 19a · Ember loam

Generated an original forest floor base color and encoded it at 1024 square for both renderers. The browser uses mirrored wrapping and two sampling scales in the grove. Court stone remains separate. Tested grove entry and movement in Chromium with a seeded gate. Seven Node suites passed.

## Milestone 19b · Unreal terrain prototype

Added a parallel UE 5.6 C++ project in unreal. BuildLoam.py imports the shared base color and uses constant roughness. The standalone C++ test passed for 32,768 triangles, banks, ridge and climb. UE was unavailable in the workspace. Compile EmberEditor and smoke-test Play and material import before treating this as a working migration. The browser remains the playable combat build. Water, caves, detailed meshes and the combat port are pending.

## Milestone 20 · Unreal grove materials and lighting

M_LoamV2 estimates roughness and normal detail from the shared loam texture. The valley adds 577 deterministic, instanced trees with simple trunk and crown meshes, warmer sunlight, sky fill and height fog. Run unreal/Verify.ps1 on Windows with UE 5.6 before testing Play. The standalone terrain and woodland tests passed. Unreal compilation, material graph generation, PowerShell execution, rendered appearance and performance remain unverified in this environment.

## Milestone 21 · Unreal hunter motion prototype

Replaced the single cylinder with a 22-part procedural hunter, mantle and sheathed relic. CPU pose tests cover 1,800 frames including transitions, limb lengths and bounds. Rerun the material importer for the new palette. UE compilation and in-engine movement still require testing. Combat remains in the browser game.

## Milestone 22 · Unreal Sentinel duel

The Unreal prototype adds a floating Sentinel on the central path, a combat HUD, light chains, heavy counters, stamina, parry, directional dodge and R to retry. The hunter now has 23 primitive parts including the weapon. Standalone C++ tests cover combat timing, occlusion flags, stamina, both outcomes and pose bounds. UE compilation and in-engine play remain unverified. In particular check collision traces against pillars, movement during dodges, the weapon arc and HUD timing. The browser build is unchanged.

## Milestone 23 · Coordinated Unreal patrol

The Sentinel and Skirmisher patrol, flank, alternate attack priority, delay the next strike after an evade and reset after losing sight. One shared player state advances at 60 Hz. Tests/Patrol.cpp covers movement, sight loss, attack spacing and both outcomes. All five standalone C++ tests and seven browser suites passed. Unreal compilation and in-editor testing remain pending. Verify the corridor limits, line traces and two-enemy HUD with unreal/Verify.ps1 and Play before expanding the encounter.

## Milestone 24 · The Cinder Crown

Added a stationary two-phase Unreal boss at the top of the central route, with a timed camera entrance, blade parries, marked eruptions and a boss retry. The phase transition occurs at half health. The combat scheduler reserves time for ground casts after a stagger so repeated counters cannot suppress them indefinitely. All six standalone C++ tests passed with undefined-behavior checks. UE compilation, camera and material visibility, actual collision traces and Play remain unverified. Run unreal/Verify.ps1 and follow the Unreal README. Browser gameplay is unchanged.

## Milestone 25 · Unreal Soul Forge

Added kill rewards, three two-rank equipment paths, Soul Cleave, a wounded parry heal, improved dodge protection and versioned local progression. Tab suspends the encounter for purchases. The profile persists ranks and souls separately from the transient ridge checkpoint. Seven standalone C++ tests and seven browser suites passed. Unreal compilation, HUD input, Ember.Progression.SaveRoundTrip and disk persistence remain unverified. See unreal/README.md for the test procedure. Browser gameplay is unchanged.

## Milestone 26 · The Last Ferry

The Unreal route now requires Mara's quest between the patrol and the ridge. Release leads to two river shrines and smaller eruptions. Bind leads to two woodland cairns and lower Crown health. The vow is run-local and survives a boss retry. Six trees were cleared for the woodland route. Eight standalone C++ test programs passed including both simulated branches. UE compilation, actual movement through the terrain, HUD and dialogue still require Play verification. Browser gameplay is unchanged.

## Milestone 27 · Adaptive stereo score

The Unreal prototype streams original synthesized music and combat cues. M toggles mute. The score and gameplay event routing are separately testable in Tests/Score.cpp and Tests/Soundtrack.cpp. All ten C++ tests and seven browser scripts passed. The offline preview uses scripted timing. UE compilation, stream playback, real latency and performance remain unverified. Browser sound is unchanged.

## Milestone 28 · Unreal performance pass

Added a standalone terrain and audio benchmark. Terrain samples use a three-row cache. Mesh arrays reserve exact counts and release temporary storage after section creation. Distant middle canopy tiers are culled at 45 m. Idle patrols skip out-of-range sight queries, inactive boss pieces avoid redundant visibility writes, and muted audio suspends synthesis. Ten C++ tests and seven browser scripts passed. Offline results and pending Unreal hardware checks are in unreal/README.md. No in-engine frame rate, GPU or memory claim is established.

## Milestone 29 · Unreal menus and accessible HUD

Title and pause menus, six saved options, combat meters, quest panels and forge rank indicators are integrated in the Unreal source. Press Enter to start, P to pause on the ground and O for settings. All eleven standalone C++ tests and seven browser scripts passed. Unreal compilation, visual layout, disk persistence and runtime input still need an editor test. The browser build remains unchanged.

## Milestone 30 · PC packaging preparation

The Windows wrapper runs the existing material and editor check before BuildCookRun. Each attempt uses a new archive directory. Portable preflight and three mocked Python tests passed. No Windows build, executable, engine validation, performance certification or release was produced in this Linux workspace. Follow unreal/README.md for the required machine checks.

## Milestone 31 · Ember Rising web edition

The browser title screen now carries the Ember Rising / Web label and original key art. WebGL gameplay has health and target meters, rewards, a B-key Soul Forge and six upgrades across three paths. Web saves use localStorage key soul-hunter.ember.v1. The Unreal build is separate. Its patrol, Mara and Crown have not been ported. Chromium automation started at the server root, fought a wolf, bought the mantle and verified six health after reloading. Run hunt/forge.test.mjs with the other hunt and bell suites.

## Milestone 32 · Babylon browser renderer

Run npm ci --ignore-scripts and npm start from the root. The hunt title reports the actual graphics and targeting backends. Babylon.js 9.40.0 selects WebGPU then WebGL2. Use ?renderer=lite to exercise the original WebGL2 renderer. Both draw the same court, grove and combat poses from hunt/geometry.mjs. Babylon adds PBR floors, a moving light and the animated glTF spirit generated by hunt/wisp.mjs. Actor bodies still use procedural segments. The existing Rust module selects nearby targets and JS handles simulation and targeting fallback.

Chromium software rendering passed wolf combat, Forge purchase and reload on WebGPU, WebGL2 and Lite. Run node hunt/backend.test.mjs for target and scene checks alongside hunt and bell tests and engine/check.mjs. Dedicated GPU frame times remain unmeasured. Next art work is rigged characters and bespoke environments. Unreal stays separate.

## Milestone 33 · Warden and Ember Return

The web hunt now shares a procedural articulated Warden across all three renderers. The pleated mantle follows shoulder rotation and movement. Blade and trail use one path. Tap J again when the Ember return prompt appears after a wolf hit. Starting the return within 0.71 seconds of impact adds one damage against that wolf. The Keeper still requires an opening. This is a procedural rig, with no imported skeletal character or physical cloth simulation.

Run node hunt/warden.test.mjs for timing, retargeting and pose checks. Chromium software WebGPU, Babylon WebGL2 and Lite each reached the four-soul wolf reward. Next work is enemy attack variety and silhouette.

## Milestone 34 · Thorn Oracle

Ember Grove pairs a four-health floating Oracle with a leaping wolf. The violet minimap marker identifies the Oracle. Its 1.15-second hex locks a 1.9 m circle at the hunter’s position. Step out, interrupt with J, or reflect with Space at impact to stun it for 2.4 seconds and reset guard cooldown. The warning takes priority even when the wolf is closer. A successful hex deals one damage before ward and invulnerability checks.

Run node hunt/oracle.test.mjs for spell outcomes and node hunt/test.mjs for the full grove route. A seeded two-enemy Chromium encounter displayed the warning and delivered damage on software WebGPU, Babylon WebGL2 and Lite.

## Milestone 35 · The Keeper’s final toll

The four-health Keeper opens with reflectable bolts. At two health it fractures a strip through the hunter. At one health it marks two perpendicular strips. Both melee and reflected hits trigger the transitions. Gold lines mark the boundaries for 1.25 seconds before a 0.65-second burn. Leave every marked strip. The attack returns every fourth action alongside the existing pulse and bolt rotation. Crown shards and HUD cues distinguish the later phases.

Run node hunt/fracture.test.mjs for timing, recurrence, cleanup and rewards. The complete hunt/test.mjs route now uses lateral and diagonal escapes to win at full health. Software Chromium checks used a seeded final-phase encounter for each renderer.

## Milestone 36 · Moonlit Court and Ember Grove

Babylon renders a procedural twilight sky with distinct Court and Grove palettes, a fixed 1024-pixel directional shadow map, cooler stone and warmer loam, and a local light at the Keeper or violet shrine. The Keeper light intensifies during fractures. Both Babylon and Lite draw layered mountain ridges, Grove undergrowth and drifting motes tied to simulation time. Lite retains its shader sky and simpler lighting.

Run node hunt/backend.test.mjs to check geometry limits, deterministic paused frames and static scenery. Check the violet hex and the final crossed fractures in each backend after lighting edits. Hardware frame times remain unmeasured.

## Milestone 37 · Camera and hit feedback

Movement eases the shoulder camera back. Hits briefly change camera distance while preserving aim. The Warden leans during dashes and recoils on damage. Successful strikes, Ember Return, reflections, ward absorption and damage emit distinct sparks at the contact point. The browser reduced-motion preference fixes camera distance and limits particle count and travel. Up to three events persist for 0.36 seconds of simulation time.

Run node hunt/impact.test.mjs for camera and combat feedback checks. A seeded close-range wolf strike showed two remaining health and emitted a strike event in Chromium software WebGPU, Babylon WebGL2 and Lite. Existing hunt, bell and engine tests passed.

## Milestone 38 · Adaptive music and stereo cues

Start the hunt to unlock Web Audio. M or the menu sound button toggles audio and saves hunt.muted independently from progression. Pausing, opening the Forge or losing focus suspends playback. Synthesized music changes key between environments and increases tempo and percussion through pack combat and the three Keeper stages. Stereo cues use camera-relative pan and distance at onset. This is procedural stereo, without environmental occlusion or recorded performances.

Run node hunt/audio.test.mjs for direction, attenuation, intensity and silent fallback. Chromium automation measured nonzero Web Audio analyser output on software WebGPU, Babylon WebGL2 and Lite, checked pause, resume and mute, and confirmed the saved mute state after reload. Physical speaker and headphone balance still needs listening tests.

## Milestone 39 · Glass Shoal

Keeper victory pays 12 souls and opens the cyan gate at the Court centre. Entering restores health. Two Glass Rays lock their dive lanes before charging. Each awards four souls. The Tide Crown sends faster waves as it loses health. Reflect at contact with Space, then land a single J hit during the 2.85-second opening. Three hits complete the campaign for 18 additional souls. Session checkpoints cover Shoal entry and the Crown duel. Forge upgrades still persist across reloads.

Run node hunt/test.mjs for the complete campaign simulation and node hunt/tide.test.mjs for retries, lane lock and close-range parry timing. Chromium software WebGPU, WebGL2 and Lite tests used a seeded gate and boss retry to verify the arena, expanding wave and unguarded damage. Lite uses the Court floor shader beneath the new crystal landscape.

## Milestone 40 · Glass Ray flight and Warden armor

Babylon renders the two Glass Rays with reusable deforming wing meshes. Lite follows the same pose with segmented fins. Simulation-time blending moves the wings from glide to raised warning, swept dive and recovery. The Warden has layered greaves, gilded shoulder plates and mantle embroidery. The Shoal perimeter now includes a ruined aqueduct and smaller crystal formations. Attack timing and rewards are unchanged.

Run node hunt/wings.test.mjs for 170 frames of wing motion, seam continuity and both geometry budgets. A seeded close-range dive was checked in Chromium software WebGPU, WebGL2 and Lite. Models are procedural.

## Milestone 41 · Warden plate and portrait

Babylon renders a procedural three-material armor set anchored to chest rotation and displacement. The visor, steel and gilding use separate PBR materials. Lite retains the segmented armor. Select View Warden or press P, drag or use the arrow keys to orbit, and switch between close-up and full figure. Esc returns to the menu. Opening this view during play pauses the run and uses a separate preview state.

Run node hunt/plate.test.mjs for mesh indices, harness movement and camera focus. Software Chromium exercised both views, exit, pause and resume on WebGPU, Babylon WebGL2 and Lite. No imported skeletal mesh or authored cinematic is included.

## Milestone 42 · The drowned city

Five 4.2-second in-engine sequences introduce the Court, Grove, Keeper, Shoal and Crown. Each uses the current arena, a short caption and a synthesized bell. Combat stops during the camera move. Space, Enter or Skip ends it. Escape pauses. Checkpoint retries and reduced-motion mode bypass introductions.

Run node hunt/scenes.test.mjs to verify all five camera endpoints and simulation isolation. Seeded Chromium checks exercised skip and Keeper retry on software WebGPU, WebGL2 and Lite. WebGPU also covered automatic completion, Shoal and Crown entrances and reduced-motion bypass.

## Milestone 43 · Cleave and Soul Mend

Land a J hit on a surviving regular enemy. Press K during the follow-up window to spin and stun visible enemies within blade reach for 1.35 seconds. K can be queued during recovery. J still gives bonus return damage against the original target. Successful strikes and reflections each grant one Focus, capped at three. Q consumes three Focus to restore one health when injured. The fourth Forge path adds a dash refresh for four souls, then raises healing to two for eight more. Old three-rank saves load with the fourth rank at zero. Focus resets on death.

Run node hunt/arts.test.mjs for combo timing, multiple kills, cover, boss shields, charge, healing and migration. Seeded Chromium fights exercised J, K and Q across software WebGPU, WebGL2 and Lite. A Lite browser profile retained prior ranks and both new purchases after reload.

## Milestone 44 · Cinder Alpha

The Grove now pairs a five-health Cinder Alpha with the Oracle. The Alpha awards eight souls. After its marked leap it charges a 3.35-metre howl for 1.05 seconds. Strike to interrupt, leave the gold ring or use rock cover. Wolf bite damage now matches the red target circle. The Grove pair and Glass Rays take turns committing to attacks. A free partner with a clear approach circles the player. Enemy danger cues take priority over combo prompts.

Run node hunt/pack.test.mjs for attack spacing, bite and howl counters, rewards and Shoal coordination. The complete campaign simulation now reflects the Oracle hex. Browser checks use a seeded Grove encounter to follow the leap, howl and Oracle cast.

## Milestone 45 · Persistent campaign and difficulty

Story, Hunter and Eclipse have independent local checkpoints, death counts, clears and fewest-death records inside soul-hunter.ember.v1. Forge upgrades and currency remain shared. Checkpoint restoration rebuilds encounters at full health and preserves the entry ward. Keeper victory saves the Shoal even before crossing the portal. Winning resets only the active run. The selector is available on the title and completion screens.

Run node hunt/campaign.test.mjs for migration, save validation, modes and replay records. Seeded software Chromium sessions reloaded the Grove and switched slots on all three renderers. Lite also verified death to a Crown wave, retry, victory and saved records from a three-rank Forge profile. Browser storage is local to the origin and device.

## Milestone 46 · Browser graphics scaling

Graphics is available on title and pause screens. Auto starts Balanced and changes one tier after two consecutive one-second samples below 38 FPS or six above 56 FPS. Fixed modes disable adaptation. Performance uses 72% scale capped at 960 × 600, 24 motes and contact shadows. Balanced caps at 1440 × 900 with 72 motes. High uses up to 1.5× scale on high-density screens, capped at 2560 × 1440 with 120 motes. Babylon uses directional shadow maps on Balanced and High. Lite retains static scenery in its instance buffer between area changes.

Settings use hunt.quality and hunt.stats separately from the campaign. Run node hunt/quality.test.mjs for thresholds, size caps and geometry checks. Chromium software checks exercised changing quality in pause, HUD resolution, unchanged campaign data and persisted settings. Dedicated GPU performance remains unmeasured.

## Milestone 47 · Terrain and skies

Babylon builds raised terrain beyond a 5.8 metre margin outside the playable boundaries. The combat floor remains level. Balanced and High add locally generated, cached 256 × 256 normal maps for stone courses, loam and ripples. Performance skips the maps. The sky has layered wisps and a distinct Shoal palette. Lite uses a separate Shoal texture and shader ripples. Reduced motion stops ripple drift.

Run node hunt/landscape.test.mjs to check floor clearance, normal lengths and distant elevation. Chromium checks use seeded Court, Grove and Shoal states. Software rendering is useful for visual checks but does not measure dedicated GPU performance.

## Milestone 48 · Wolf animation and model viewer

Press P at the title or select View models. Cycle from the Warden to the Ash Wolf and Cinder Alpha. Drag or use the arrow keys to rotate. Trot and Stand switch the wolf gait when reduced motion is off. Escape returns to the menu.

Babylon uses procedural skinned meshes with 18 joints per wolf. The combat clock drives the stride, crouch, leap, jaw and tail. Lite retains segmented creatures. Attack timing and damage are unchanged. Run node hunt/wolf.test.mjs to check skin weights, joint hierarchy, paw lift and jaw movement.

## Milestone 49 · Bite parry

Inside a wolf's bite circle, tap Space when the ring thickens and turns blue and the Parry now prompt appears. A successful guard preserves a ward, earns one Focus up to the cap of three, and stuns the wolf for two seconds. It also cancels the Cinder Alpha's howl. Press J to counter. Leaving the circle avoids damage without earning Focus.

The blue cue uses the equipped difficulty's reflection window, capped by the 0.46 second leap. Run node hunt/parry.test.mjs for timing, missed bites, cooldowns and rewards across both wolves and all difficulties.

## Milestone 50 · Game selection

The server root and index.html open the game menu. Use arrows and Enter, Tab and Enter, or select a card directly. Ember Rising opens hunt.html, Bellbound opens bell.html, and Soul Harvest opens classic.html. Each game's title screen links back to All games. Bellbound's 3D preview remains in Bellbound. The Classic diagnostics load classic.html directly. Legacy targeting query links still forward to Classic.

## Milestone 51 · The Keeper and the reliquary

![The Keeper invoking the seal in the Babylon.js viewer](keeper-cast.jpg)

Open Ember Rising with WebGPU or WebGL2. Press P, cycle to Bell Keeper, then choose Cast. Reduced motion keeps the viewer still. The Sunken Court uses 24 instances of a Blender-built arch and belfry. The Keeper has a seven-bone armature and keyframed plate armor. Idle occupies the first two seconds, invocation the third, recovery the fourth. The gameplay clock drives the clip, including the release frame. Lite keeps the earlier procedural versions. Missing GLBs fall back independently.

Open art/keeper.blend in Blender 4.3 with the adjacent assets directory intact. The editable file references the damask and stone images. The two GLBs share textures assigned by hunt/keeper.mjs. Running `blender -b -t 2 -P art/keeper.py` from the repository root regenerates both GLBs and overwrites the editable scene, so save manual edits separately. Run `node hunt/keeper.test.mjs` to check the skin, UV sets, animation duration, cast timing and fallback geometry.

## Milestone 52 · Playable Blender Warden

![The Warden in the model viewer](warden.jpg)
![Over-the-shoulder view in the Sunken Court](warden-field.jpg)

Ember Rising uses a 19-joint Hunter in Babylon.js. Press P and select Run, Strike or Stand. The viewer also supports rotation and close-up inspection. Reduced motion hides the demo control. Lite and failed model loads use the procedural Warden.

The eight-second action in art/hunter.blend contains marked ranges for breathing, running, both cuts, guarding, dashing, vaulting, recoil and cleaving. The three cape joints use blended vertex weights and authored motion. The game samples the action from the simulation clock. The sword passes through the centerline at 40 percent of a normal or return strike. Combat reach and hit detection remain defined by hunt/world.mjs.

Open the editable scene with Blender 4.3, keeping assets/textures alongside art in the repository. Running `blender -b -t 2 -P art/hunter.py` from the root overwrites art/hunter.blend and assets/hunter.glb. Save manual changes separately. The shared mesh helpers are in art/atelier.py. Run `node hunt/hunter.test.mjs` to verify the rig, UV sets, action duration, state timing and fallback.

## Milestone 53 · Armor, brocade and masonry

![Warden with baked contact shading and material maps](warden-materials.jpg)

The Blender exporters in art/atelier.py cast 48 short hemisphere rays at each vertex to estimate ambient occlusion in the rest pose. The runtime reads the resulting vertex colors from hunter.glb, keeper.glb and reliquary.glb. This baked shading stays fixed during animation. Rebuild with the Hunter and Keeper scripts described above.

Run `node art/surfaces.mjs` with ImageMagick convert available to rebuild six 512 × 512 WebP textures. Local contrast in the steel, cloth and stone images estimates surface relief. The packed RGB channels store occlusion, roughness and metalness respectively. These are artistic estimates. The Court floor and arches use the same stone data with distinct UV scales.

Balanced and High enable these maps. Performance skips the requests when selected at startup. Changing quality reuses cached textures. A missing pair falls back to the original material. Lite retains its separate renderer. Run `node hunt/surfaces.test.mjs` for vertex tint, opacity, map reuse, partial load and quality-switch checks.

## Milestone 54 · Sunken Court

![Sunken Court opening in WebGPU](sunken-court.jpg)

The opening arena has a circular stone and brass pavement, water channel, rushes, hanging vines and two lit braziers flanking the Keeper. The compass marks the center gate. The original ground remains underneath in case the pavement image fails. Balanced and High add water ripples and local fire lighting. Reduced motion freezes the new water and flame effects. Lite retains the old scenery.

Run `node hunt/court.test.mjs` to check the vegetation and water stay outside the 12 metre combat radius, the decoration triangle budget, and the fire geometry. For visual regression, start a new Hunter campaign, let the camera settle, walk to the first seal and parry the Ash Wolf. Check that the warning circle and combat indicators remain visible against the compass.

## Milestone 55 · Wolf duel

Babylon blends the Hunter's current joint transforms into the next Blender pose over 45–115 ms. Strikes reach their original contact frame. Parrying or hitting a wolf displaces the visible body briefly. A defeated wolf leaves combat immediately and falls away over 0.7 seconds. Rewards, collision positions and attack timing are unchanged.

When standing still facing a nearby attacking or stunned wolf, the camera moves to the side to reveal the bite line. Moving brings the camera back. Reduced motion skips the orbit and physical recoil. Lite keeps the procedural figures.

Run node hunt/motion.test.mjs to check interrupted transitions, strike timing, defeat cleanup, rewards and camera recovery. For a replay, approach the first seal, stop, press Space on the blue signal and strike twice with J.
