# Soul Harvest — Director's Order 002 — Milestone 0 report

Production stabilization. Investigation and authorized fixes only: no new features, no engine, no
dependency, no build step, no architecture change. Nothing was committed; the working tree holds the
changes below, for review.

## 1. Executive summary

| Task | Outcome | Confidence |
| --- | --- | --- |
| A — stylesheet/script cache-busters | **Fixed.** The stylesheet was on `?v=57` and all fifteen scripts on `?v=56`. All sixteen now carry one number, `?v=58`, with the bump rule written where the numbers live. | Verified (source); retrieval behaviour reasoned, not observable here |
| B — duplicate land introduction | **Already resolved before this order** by `f053049` and `9797a4b`. Re-verified: `drawIntro()` no longer exists, one call site of `showLandBanner()`, one announcement per land. No code change made. | Verified (source and DOM in a live browser) |
| C — Thin Air | **Fixed.** The modifier now raises the player's outgoing damage (own bullets and familiar shots) and the boss's blows, as well as the horde's. Each is multiplied exactly once. | Verified (source); not measured in a running fight |
| D — regression verification | Boot and land start verified in a real browser at the DOM level. Canvas rendering, gameplay, Thin Air numbers and cache headers **could not be tested** in this environment (see §6). | See §6 |

Nothing outside the two named defects was changed: two files, 39 added and 18 removed lines.

## 2. Root cause of each investigated issue

### A — the version numbers drifted apart because there are two of them

`a8c8047` shipped every file at `?v=7`/`?v=56`. `b16d7b5` bumped **only** the stylesheet, to `?v=57`,
to get a CSS change past the cache. `f053049` and `9797a4b` then changed `src/game.js`, `src/ui.js` and
`index.html` and bumped nothing. A browser keys its cache on the whole URL, so:

- a returning player had `game.js?v=56` and `ui.js?v=56` cached from before the fix, while `index.html`
  and `style.css?v=57` were fresh. New CSS hides the banner until it has `.open`; the cached old `ui.js`
  only ever toggled `.hidden`, so the banner never appeared at all, and the cached old `game.js` still
  drew `drawIntro()` — the duplicate the audit flagged. The P0 fix could be invisible to exactly the
  players it was made for.
- the reverse pair (fresh script, stale CSS) was equally possible after the next edit.

It is not a browser fault and it is not a review fault: there is no single source for the version, so two
numbers are free to disagree. Any build-free project has the same hazard, and the usual answer is one
number for the page, moved as a whole.

### B — two systems announced the same event, and the canvas one is gone

Before `f053049`, `drawIntro(ctx)` (canvas, at 27 % of screen height, "LAND I / The Dark Woods") and
`ui().showLandBanner()` (DOM) both ran at land start. `f053049` deleted `drawIntro()` and its call in
`render()`; `9797a4b` gave the banner its own layer, an `open` class instead of `.hidden`, one timer, and
closed it when a screen opens over the land or the HUD is hidden. Current state, re-checked in this order:

- `grep drawIntro src/` → no match. `grep "'LAND " src/` → no match.
- `showLandBanner` has exactly one caller: `src/game.js:243-245`, inside `loadLevel()`, which is the one
  path every land start, descend and deeper loop takes (`nextLevel`, `continueDeeper`, `startRun`).
- `closeLandBanner()` is called from `showOnly(name)` (a screen over the land), `showHud(false)`, and its
  own 4.2 s timer. `hideAll()`/`showHud(true)` (the sequence `nextLevel` uses after `loadLevel`) do not
  close it, so a land following a land still shows its own announcement.

Conclusion: one coherent introduction already. **No change was needed and none was made.** Leftovers from
the removed canvas version are still in the tree (`S.introT`, and `level.tagline`, which only `drawIntro`
read); they are inert and were left alone rather than removed as unrelated code (§8).

### C — `Thin Air` was applied at exactly one of the three places a blow is made

`src/meta.js:277` defines the rule and its promise:

```js
{ id: 'thin_air', name: 'Thin Air', text: 'Every blow lands harder — yours and theirs',
  hordeMult: 1, hpMult: 1, dmgMult: 1.3, speedMult: 1, soulMult: 1.15 }
```

`dmgMult` was read in exactly one place, `spawnEnemyAt()` (`src/game.js:1007-1012`), where it multiplies
the spawn-time `dmgScale` that `mkEnemy()` turns into `touch` (`src/entities.js:85`). That is the horde's
melee contact, and nothing else:

- **the player's shots** read `S.stats.damage` directly (`fire()` at `src/game.js:689`, familiar shots at
  `src/game.js:1559`), so the player's half of the sentence was false;
- **the boss** is built by `mkBoss()` (`src/game.js:1292`) without ever consulting the modifier, so its
  contact blow (`src/game.js:1437`) and its rings (`bossShootAngle()`, `src/game.js:1314`) were also
  unscaled — a third, separate asymmetry the previous audit did not list.

`S.stats` is rebuilt only by `buildStats()` from owned upgrades (`src/upgrades.js:133-141`), on run start
and on a purchase (`recalc()`, `src/game.js:393-403`), and is never touched by the modifier, so folding the
rule into the stats object would have risked both leakage between lands and a double multiply after a shop
purchase. The rule is therefore read where the blow is made.

## 3. Files modified

| File | Change |
| --- | --- |
| `index.html` | stylesheet and all fifteen scripts moved to one cache-buster, `?v=58`, plus the rule for keeping them together |
| `src/game.js` | one helper `blowMult()`; player bullets (own and familiar) scaled once at the shot; boss `contact`/`bulletDmg` scaled once at spawn |

Not modified: `src/meta.js` (the promise and the 1.3 were already correct), `style.css`, `src/ui.js`,
`src/upgrades.js`, `src/entities.js`, `docs/*`, `README.md`, and the two untracked harness files.

## 4. Exact implementation changes

### 4.1 `index.html`

One rule, written where the numbers are, and one number on every asset:

```html
<!-- One version for every file this page loads. A browser caches by the whole
     URL, so a stylesheet left on one number while a script moves to another is a
     cached copy of one meeting a newer copy of the other. All sixteen move
     together: a change to style.css or to anything in src/ bumps every `?v=`
     below to the same new number, in the same commit as the change. -->
<link rel="stylesheet" href="style.css?v=58">
...
<script src="src/util.js?v=58"></script>      ... <script src="src/main.js?v=58"></script>
```

`58` is chosen so that no previously cached URL matches: every one of the sixteen is fetched once more,
which repairs the half-stale states already sitting in returning players' caches.

### 4.2 `src/game.js` — one place the multiplier is read

```js
  /* the rule a land is played by can make every blow land harder, mine and the
     dead's alike. It is read once per blow and multiplied in exactly once: at the
     shot as it leaves the barrel, or at the beast as it is made. A crit, a
     headshot or a burst then multiplies on top of that number, never over it a
     second time. */
  function blowMult() {
    var mod = G.meta ? G.meta.modifier() : null;
    return mod ? mod.dmgMult : 1;
  }
```

Read once per shot, outside the projectile loop, so a multishot cannot produce two different numbers:

```js
    var total = st.spread * (n - 1);
    var blow = blowMult();
    ...
        dmg: st.damage * (crit ? st.critMult : 1) * blow,
```

Familiar shots are the player's damage too, so they carry the same rule:

```js
            dmg: S.stats.damage * 0.55 * blowMult(),
```

The boss, made once per fight, gets it once:

```js
    S.boss = G.mkBoss(S.level.boss, x, y, scale);
    /* the rule holds for the beast too: the blow it lands with is made harder
       here, once, so its touch, its ring and what it calls up all carry it, and
       none of them is scaled twice */
    S.boss.contact *= blowMult();
    S.boss.bulletDmg *= blowMult();
```

Unchanged on the enemy side, already correct and already once: `spawnEnemyAt()` multiplies the spawn-time
`dmgScale` by `mod.dmgMult`, and `mkEnemy()` turns it into the enemy's only blow, `touch`. Boss summons go
through that same `spawnEnemyAt()`, so a summoned wolf is scaled once by the land, and the boss's own
multipliers are not fed into it.

Where the multiplier lands, exactly once, on every blow in the game:

| Blow | Made at | Multiplied | Then on top |
| --- | --- | --- | --- |
| Player bullet | `fire()` | `st.damage * blow` | crit `critMult`; a headshot `×2.2` at the hit |
| Explosive rounds | `updateBullets()` → `explodeBall(b.dmg * b.explode)` | inside `b.dmg` | burst factor `0.55 × level` |
| Familiar shot | `updateFamiliars()` | `S.stats.damage * 0.55 * blow` | — |
| Enemy contact | `spawnEnemyAt()` | `dmgScale * mod.dmgMult` → `touch` | charge `×1.2`, other patterns `×0.8` where they apply |
| Boss contact | `spawnBossNow()` | `contact * blow` | charge `×1.2` |
| Boss rings/spirals | `spawnBossNow()` | `bulletDmg * blow` | — |

## 5. Important technical decisions

1. **Read the rule per blow, do not bake it into `S.stats`.** `S.stats` survives across lands and is
   rebuilt on every purchase (`recalc()`), so a multiplier baked in would either leak into the next land or
   be applied again after shopping. Reading it at the moment of the blow makes expiry automatic: the next
   land rolls its own modifier in `startLand()`, and a new run always rolls `none` (`rollModifier(0, 0)`).
2. **One helper, not five inline reads.** `blowMult()` is the only place the modifier's damage number is
   read, so player, familiar and boss cannot drift apart later.
3. **Bosses included.** The order names "enemy outgoing damage"; a boss is the enemy that ends a land, and
   leaving it unscaled would keep Thin Air asymmetric in exactly the fight where the player notices damage
   most. This is a deliberate, minimal extension of the same defect, and it is the only behaviour change
   beyond the player's own damage: a Thin Air land now has a boss whose contact and rings are 1.3× stronger.
   Revert `src/game.js:1293-1297` if the director wants bosses excluded.
4. **Musltieshot reads one number.** `blow` is computed before the projectile loop, so `Twin Barrels`
   pellets fired in the same frame cannot straddle a modifier change.
5. **One version token, no loader and no build.** A runtime loader or a hash-based manifest would each be a
   new mechanism in a project that deliberately has none; a single number that moves as a whole is the
   smallest reliable fix, and the rule is written next to the numbers, where the next edit happens.
6. **Nothing was removed.** `S.introT` and `level.tagline` are dead since `drawIntro()` went, but removing
   them is unrelated cleanup; they are reported in §8 instead.

## 6. Tests performed and their actual results

Nothing in this project is automated: there is no `package.json`, no lint config, no test runner, no CI.
The rows below say exactly what was and was not run.

| Check | Kind | Result |
| --- | --- | --- |
| Read the modifier table and every `dmgMult` reader (`src/meta.js:272-292`, `src/game.js:1007-1012`) | Source inspection | One reader before the change, three after (player shot, familiar, boss), all once |
| Enumerate every blow in the game (`damageEnemy(`, `damageBoss(`, `hurtPlayer(`) | Source inspection | Six call paths, all listed in §4.2; no path multiplies twice |
| Confirm each landing path calls `loadLevel` → `startLand` → `rollModifier` | Source inspection | `startRun` (`game.js:190`), `nextLevel` (`:276`), `continueDeeper` (`:285`) — every one passes through `loadLevel` |
| Confirm the first land of a run is plain (`rollModifier(0, 0)`) | Source inspection and browser | Source: `meta.js:285-290`. Browser: four separate runs each announced `A PLAIN LAND` |
| Syntax and load of the edited `src/game.js` | Browser, deployed page | **Verified.** The title screen painted, its key hints were written by `ui.js`, and tapping *Begin the Harvest* ran `startRun()` → `loadLevel()` → `G.meta.startLand()` → `showLandBanner()`; a parse error in `game.js` would have left `G.game` undefined and `main.js` would have printed it in `#bootError` |
| Boot, with no error | Browser, deployed page (`https://soul-harvest-109i--preview.freemilk.app`, 390×844) | **Verified at DOM level**: `#bootError` empty before and after starting a run, no uncaught script error reported |
| Land announcement, single | Browser, DOM | **Verified**: the page's text at land start contains exactly one land name (`The Dark Woods`, once in `#landBanner` once as the `DARK WOODS` chip) and no `LAND I` text anywhere; four separate starts each re-filled the same one element with fresh challenge lines |
| Land announcement, painted | Browser, screenshot | **Not verified.** The browser session ran in the background: `requestAnimationFrame` never ran and CSS transitions never advanced, so the banner read correctly in the DOM but stayed at `opacity: 0` in the capture (see §7) |
| Gameplay: hunter, horde, shots, HP, souls | Browser | **Not performed.** Same reason: the canvas was never painted, so nothing in the simulation stepped. This is a limit of the session, not a defect observed |
| Thin Air: bullet ratio 1.3, enemy ratio ≈1.391 at depth 1 | Measurement | **Not measured.** No console was available in that browser session, so no runtime number exists; §4.2 is source inspection plus arithmetic, and it is labelled as such |
| Cache headers, and which URLs the browser actually requested | Deployment | **Not verified.** The preview is private: direct file fetches are redirected to a sign-in page, the deployed source is 403, and the browser session had no network panel. Nothing about `Cache-Control`/`ETag` is claimed |
| Production build | `publish_preview` | **Passed.** The game published from the files as they are; this says the upload worked, not that the page behaves |
| Lint / type check / unit tests | — | **Not run.** None exist in the project; adding a runner is a tooling decision, not part of this order |

Honest summary: **boot, script loading/parsing and the single land announcement are runtime-verified**;
**canvas rendering, gameplay and both Thin Air damage numbers are source-verified only**; **cache behaviour is
reasoned, not observed**.

## 7. Screenshots

Three screenshots were taken of the deployed page at 390×844 by the web inspector. No image file was added to
the project (that would be an unrelated change), so they are described rather than attached:

1. **Title screen** — `SOUL HARVEST`, tagline, five buttons, key hints, `DEEPEST DESCENT · LAND III`. Proves
   the page loads, all scripts execute, and no boot error is shown.
2. **Immediately after *Begin the Harvest*** — `DARK WOODS` chip, souls `0`, `100`, `0 / 32`, `JUMP`/`DASH`.
   The announcement layer is filled in the DOM but not painted, and the canvas is uniformly `#050c08`
   because the session was in the background.
3. **About ten seconds in** — identical HUD, canvas still unpainted, no error.

What the pictures do *not* show, and what was not inferred from them: the fade of the announcement, its
position relative to the HP and progress bars in pixels, the hunter on the floor, the horde walking in, a shot
fired, a damage number, or any Thin Air number.

## 8. Remaining risks and unresolved issues

1. **`index.html` itself has no version.** It is the one file that carries the numbers, so a browser that
   keeps a stale `index.html` keeps stale numbers. Nothing in a build-free page can force it; it depends on
   the host revalidating HTML, which could not be inspected here. Confidence: unverified.
2. **The version is manual.** Two numbers exist today only because a human remembered. The rule is written in
   `index.html`, but no check fails when it is broken. A one-line grep check would catch it; that needs a
   tooling decision (backlog).
3. **Thin Air has not been measured in a fight.** The code path is short enough to read with confidence, but
   no runtime number exists for 1.3 / 2.6 / 1.391 in this milestone.
4. **Thin Air's design is now explicit, and one part is deliberately left out: bleed.** `Serrated Rounds`
   deals `burnDps` per second, which is not scaled by the rule, because a wound over time is not the same
   "blow" as a shot. If the director wants damage over time included, that is a design decision, not a bug
   fix; the same question applies to a future melee or ability damage.
5. **Thin Air's stacking is a single multiplier**, not a stack: `dmgMult: 1.3` with `hordeMult`/`hpMult` at
   1. The word "harder" in its text does not promise accumulation, and nothing was invented here.
6. **Boss scaling is new gameplay weight** (decision 3 in §5). A Thin Air land now has a 1.3× boss; other
   modifiers are unchanged (`dmgMult: 1` on all four) and the plain land is unchanged.
7. **Dead remnants of the removed intro**: `S.introT` (`src/game.js:82, 232, 353, 422`) is assigned and
   decremented but read by nothing, and `level.tagline` is read by nothing. Inert, but they invite a fourth
   competing announcement; removal wants the director's word.
8. **A stale comment**: `style.css:771` says the banner is `position: fixed; inset: 0` while the rule below it
   is `position: absolute` inside `#app` (which is itself `fixed; inset: 0`). Behaviour is correct, the
   sentence is not; left untouched as unrelated.
9. **No regression net at all.** There are still no automated checks; this milestone's verification is one
   person's reading plus one background browser session.
10. **Assets are not versioned.** `assets/art/*.jpg` and `assets/textures/*.jpg` are fetched by plain path in
    `src/sprites.js`, `src/world.js` and `src/art.js`, so replacing a painting would need a manual cache
    clear. Out of this order's scope, listed so it is not a surprise.

## 9. Gate on acceptance criteria

| Criterion | State |
| --- | --- |
| Caching strategy consistent and validated | Consistent **verified**; validated by reasoning only, headers unobservable |
| Land transitions show one coherent introduction | **Met, verified** (source + DOM); the fade itself was not watched |
| Thin Air affects player and enemy outgoing damage | **Met in source**, each once; not measured in play |
| No damage stacking or modifier leakage | **Met by construction** (read per blow, never baked into `S.stats`; first land of a run is plain); not measured |
| Regression checks performed and honestly reported | Done, with the gaps named in §6 |
| No unrelated architectural or gameplay change | Only the two named defects; boss scaling is the one deliberate extension, flagged in §5 |

## 10. No unrelated changes

`git status` after the work: `modified: index.html`, `modified: src/game.js`, and the new
`docs/ORDER-002-REPORT.md` (this report); untracked `perf.html` and `perf-boot.html` left exactly as they
were. No other file was renamed, moved or deleted; nothing was installed; nothing was committed; no other
source, style, document or asset was touched.

## 11. Concise git diff

```diff
--- a/index.html
+++ b/index.html
@@ -7,7 +7,12 @@
-<link rel="stylesheet" href="style.css?v=57">
+<!-- One version for every file this page loads. A browser caches by the whole
+     URL, so a stylesheet left on one number while a script moves to another is a
+     cached copy of one meeting a newer copy of the other. All sixteen move
+     together: a change to style.css or to anything in src/ bumps every `?v=`
+     below to the same new number, in the same commit as the change. -->
+<link rel="stylesheet" href="style.css?v=58">
...
-<script src="src/util.js?v=56"></script>      ... x15
+<script src="src/util.js?v=58"></script>      ... x15

--- a/src/game.js
+++ b/src/game.js
@@ -652,6 +652,16 @@
+  /* the rule a land is played by can make every blow land harder, mine and the
+     dead's alike. It is read once per blow and multiplied in exactly once: at the
+     shot as it leaves the barrel, or at the beast as it is made. A crit, a
+     headshot or a burst then multiplies on top of that number, never over it a
+     second time. */
+  function blowMult() {
+    var mod = G.meta ? G.meta.modifier() : null;
+    return mod ? mod.dmgMult : 1;
+  }
+
   function fire() {
@@ -669,6 +679,7 @@
     var total = st.spread * (n - 1);
+    var blow = blowMult();
@@ -686,7 +697,7 @@
-        dmg: st.damage * (crit ? st.critMult : 1),
+        dmg: st.damage * (crit ? st.critMult : 1) * blow,
@@ -1289,6 +1300,11 @@
     S.boss = G.mkBoss(S.level.boss, x, y, scale);
+    /* the rule holds for the beast too: the blow it lands with is made harder
+       here, once, so its touch, its ring and what it calls up all carry it, and
+       none of them is scaled twice */
+    S.boss.contact *= blowMult();
+    S.boss.bulletDmg *= blowMult();
@@ -1556,7 +1572,7 @@
-            dmg: S.stats.damage * 0.55,
+            dmg: S.stats.damage * 0.55 * blowMult(),
```

*(Line numbers above are from `git diff` after the edits; the six hunks are exactly the six changes.)*


## Addendum — Director's Order 003 (Milestone 0 closure attempt)

Two changes after the milestone above, both inside the authorized fix, and one cache consequence:

1. `spawnBossNow()` now reads `blowMult()` **once** into `beastBlow` and multiplies both the boss's
   contact and its projectile with that one number, the way `fire()` reads it once per shot. This removes
   the last place where the multiplier was read twice for one blow, and it is a hardening, not a new rule.
2. Because `src/game.js` changed after the page had already been published with `?v=58`, the same URL
   would have carried two different files. The rule at the top of `index.html` was therefore applied to
   itself: **all sixteen files moved to `?v=59`**, so no cached `?v=58` copy of any file can meet a
   `?v=59` copy of another.

Runtime verification of this order did not take place. The web inspector was started twice and each run was
stopped, and an anonymous fetch of the preview answers `HTTP 403 — This preview is private`, so neither the
rendering game nor any response header was reachable from here. Task D (diff review) was completed in full;
Tasks A, B and C remain unverified in a running, foreground session, and this report does not claim them.


### Final working-tree diff (Order 003, supersedes §11)

```diff
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -85,6 +85,7 @@ src/main.js       boot
 docs/AUDIT-001.md  the director's audit: architecture, systems, risks, backlog
+docs/ORDER-002-REPORT.md  stabilization report: one cache version, Thin Air, what was verified
 docs/DECISION-004.md  the director's architecture blueprint: renderer, engine, budgets
 docs/DECISION-006.md  the director's feasibility audit: PixiJS and Rust/WASM, benchmark plan
 ```
@@ -96,6 +97,10 @@
   source and labelled where it could not be, and no file was changed to produce it.
+- **[docs/ORDER-002-REPORT.md](docs/ORDER-002-REPORT.md)** — Director's Order 002, Milestone 0: the
+  production-stabilization report. It gives one cache-buster version to the stylesheet and all fifteen scripts,
+  makes the `Thin Air` modifier raise the player's damage as well as the horde's, and states plainly what was
+  verified in a browser, what was only read from the source, and what could not be tested at all.
 - **[docs/DECISION-003.md](docs/DECISION-003.md)** — Director's Order 003: the architecture evolution and

diff --git a/index.html b/index.html
--- a/index.html
+++ b/index.html
@@ -7,7 +7,12 @@
-<link rel="stylesheet" href="style.css?v=57">
+<!-- One version for every file this page loads. A browser caches by the whole
+     URL, so a stylesheet left on one number while a script moves to another is a
+     cached copy of one meeting a newer copy of the other. All sixteen move
+     together: a change to style.css or to anything in src/ bumps every `?v=`
+     below to the same new number, in the same commit as the change. -->
+<link rel="stylesheet" href="style.css?v=59">
@@ -250,20 +255,20 @@
-<script src="src/util.js?v=56"></script>        … fifteen, all `?v=56`
+<script src="src/util.js?v=59"></script>        … fifteen, all `?v=59`

diff --git a/src/game.js b/src/game.js
--- a/src/game.js
+++ b/src/game.js
@@ -652,6 +652,16 @@
+  /* the rule a land is played by can make every blow land harder, mine and the
+     dead's alike. It is read once per blow and multiplied in exactly once: at the
+     shot as it leaves the barrel, or at the beast as it is made. A crit, a
+     headshot or a burst then multiplies on top of that number, never over it a
+     second time. */
+  function blowMult() {
+    var mod = G.meta ? G.meta.modifier() : null;
+    return mod ? mod.dmgMult : 1;
+  }
+
   function fire() {
@@ -660,6 +670,7 @@
     var total = st.spread * (n - 1);
+    var blow = blowMult();
@@ -675,7 +686,7 @@
-        dmg: st.damage * (crit ? st.critMult : 1),
+        dmg: st.damage * (crit ? st.critMult : 1) * blow,
@@ -1279,6 +1290,12 @@
     S.boss = G.mkBoss(S.level.boss, x, y, scale);
+    /* the rule holds for the beast too: the blow it lands with is made harder
+       here, once, so its touch, its ring and what it calls up all carry it, and
+       none of them is scaled twice */
+    var beastBlow = blowMult();
+    S.boss.contact *= beastBlow;
+    S.boss.bulletDmg *= beastBlow;
@@ -1540,7 +1557,7 @@
-            dmg: S.stats.damage * 0.55,
+            dmg: S.stats.damage * 0.55 * blowMult(),
```

Untracked files, unchanged by this order: `perf.html` (778 lines), `perf-boot.html` (405 lines);
`docs/ORDER-002-REPORT.md` is the new document. Nothing is staged and nothing is committed.


## Order 003-A — cleanup and final state

**README reverted.** The index entry added to `README.md` in Order 003 was unauthorized and has been
discarded (`git restore README.md`); `README.md` now matches `HEAD` exactly. The earlier statement in the
Order 003 addendum that "README gained the report's index entry" no longer describes the tree: this document
is the only reference to the milestone report, and nothing in the game or its README links to it. The report
itself is kept, as instructed.

**No local verification was possible.** This environment has no shell or terminal, so a local HTTP server cannot
be started, and nothing local can be opened in a browser. The only browser is the app's web inspector for the
deployed preview: it accepts `https` only, refuses local and private addresses, cannot reach the private preview
anonymously (`HTTP 403 — This preview is private`), and its two runs in Order 003 were stopped before a foreground
session existed. No requestAnimationFrame, no rendering, no input and no gameplay were therefore observed.

**Nothing was measured.** This order adds no damage value, no ratio, no banner screenshot and no network capture.
§6 of this report remains the authoritative account of what is and is not verified.

**What a local run would and would not establish.** Served from a local HTTP server, the page's own request log
would show the sixteen `?v=59` URLs and the server's own `ETag`/`Last-Modified`/`Cache-Control` for them, and
the game would then render and play in a foreground browser, which would let Tasks A and B be measured. None of that
would say anything about the production host: its HTML caching, its headers for `index.html`, its CDN behaviour and
what a returning visitor receives are properties of that host, and only its own responses over the network can
establish them.

**Final working tree**: `modified: index.html`, `modified: src/game.js`; untracked
`docs/ORDER-002-REPORT.md`, `perf.html` (778 lines) and `perf-boot.html` (405 lines), both untouched. Nothing is
staged and nothing is committed. The complete diff is in the appendix above; after the README revert it is exactly
those two files, 40 insertions and 18 deletions.
