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
