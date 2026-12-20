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

Next work should measure unassisted player timing and route choices, then port the verified encounter rules into the Rust core. The two bosses currently share an attack scheduler. Give the Saint a distinct second phase with destructible cover and authored attack poses before expanding the campaign.
