# Ember · Unreal Engine terrain prototype

This is an experimental UE 5.6 C++ project alongside the browser game. The map is generated at play time. It covers a 128 m square valley with steep ridges, a dry streambed and a line of ruined arches. The hunter uses an articulated primitive rig. The browser campaign, vaulting and checkpoints remain separate from this duel.

## Windows editor setup

1. Keep the whole repository together so the editor can read the original texture from assets/textures/ember_loam.jpg.
2. With Unreal Engine 5.6, Visual Studio 2022 Game development with C++ and Windows SDK installed, right-click Ember.uproject and generate Visual Studio project files. Open Ember.sln and build EmberEditor in Development Editor for Win64.
3. Open Ember.uproject. The empty Entry map is intentional. Use Execute Python Script in the editor and select Content/BuildLoam.py. Wait for the material to compile. It generates local assets in Content/Generated and preserves an existing M_Loam. Restart Play after any material changes.
4. Press Play in the selected viewport using Default Player Start. Click to capture the mouse. Look with the mouse, move with WASD, sprint with left Shift and jump with Space. Follow the pillars uphill. Walking past the perimeter resets the walker to the start.

## Verification

From this directory, compile the standalone terrain check with a C++17 compiler.

    g++ -std=c++17 -Wall -Wextra -pedantic Tests/Relief.cpp -o relief
    ./relief

The check covers mesh topology and the height function. The Unreal build, editor asset import, lighting, collision and controls still need an engine smoke test. Check that the generated material appears and the walker rests on the slope, collides with pillars and returns from the boundary. No packaged build or engine performance benchmark is included.

## Milestone 20 · Forest and lighting

From PowerShell in this directory, run `.\Verify.ps1` with the editor closed. For a custom engine location, use `.\Verify.ps1 -EngineRoot 'D:\Unreal\UE_5.6'`. This builds the editor target, runs the material importer and checks the generated files. Alternatively repeat the manual import step above. Existing M_Loam stays untouched. The terrain now uses M_LoamV2.

The new material estimates tangent normals and roughness from the base color. It assumes the 1024-square loam texture. These are artistic approximations. The instanced trees use basic engine meshes and solid colors. In Play, inspect the uphill path, tree collisions, fog, shadows, sky fill and ground detail. Check the Output Log for shader errors. The script does not check the rendered result.

For the placement test, run `g++ -std=c++17 -Wall -Wextra -pedantic Tests/Woodland.cpp -o woodland` and execute the resulting program.

## Milestone 21 · Procedural hunter

Rerun the material importer or Verify.ps1 to add the mantle, iron and copper materials. The hunter is assembled from 22 primitive parts, with procedural poses for idle, movement and airborne transitions. This is a motion prototype. It has no imported skeletal mesh or foot contact solver for slopes. Check the limbs and cloak from both sides in Play.

Run the standalone pose test with `g++ -std=c++17 Tests/Hunter.cpp -o hunter` and execute the resulting program.

## Milestone 22 · Sentinel duel

Run Verify.ps1, open Ember.uproject, press Play and walk up the central path to meet the floating Sentinel. The first encounter is single-player and confined to the ruins. Its six blades spread before an attack. The HUD shows the parry window. At half health or below the Sentinel strikes more frequently.

| Control | Action |
| --- | --- |
| J or left mouse | Tap for a light strike. Chain three within 0.9 seconds between presses for a stronger finisher. |
| K or right mouse | Heavy strike. Use after a successful parry for bonus damage. |
| Q | Parry the next impact within 13 simulation ticks, about 217 ms. |
| E | Dodge along the movement direction, or backstep when stationary. |
| R | Restart after victory or defeat. |

Attacks automatically turn toward the Sentinel at close range. Stone pillars block hits. Stamina regenerates after 0.7 seconds without spending. The floating enemy and weapon are procedural prototypes. Test movement, line traces, input timing and HUD placement in the editor.

From this directory compile Tests/Duel.cpp with a C++17 compiler and run the executable to test combat rules without Unreal.

## Milestone 23 · Paired patrol

The encounter now starts with a six-blade Sentinel and a faster four-blade Skirmisher patrolling the central ruins. Approach along the path. Their patrol and pursuit stay inside the central corridor. They return to patrol after two seconds without sight during pursuit. The Skirmisher circles to the side while the Sentinel prepares a strike.

Only one enemy winds up at once. The HUD names the attacker and signals the last 13 ticks for Q. After a successful close dodge the next attack waits an extra quarter second. Use the HUD timing instead of repeating a fixed rhythm. A parry faces the threatening enemy and a heavy counter favors a staggered enemy within reach. Other strikes favor the nearest visible enemy. Defeat both to meet Mara. R resets the pair after a patrol defeat.

Compile Tests/Patrol.cpp with C++17 to check the patrol independently. In Play, verify both blade counts, HUD updates, pillar occlusion, dodge timing and restart. The enemies are single-player procedural components with corridor steering. They do not use a navigation mesh.

## Milestone 24 · The Cinder Crown

After defeating both patrol enemies, complete The Last Ferry (milestone 26) and walk uphill toward the floating crown. Passing the last arch on the main path triggers a two-second entrance and restores health and stamina. The stationary boss rises from the ridge. Its spinning blades can be parried with Q. Counter with K during the stagger.

Leave the copper circle before the stone spikes erupt. The attack checks your horizontal position, so jumping in place or parrying will not protect you. At half health the crown fractures and starts casting two faster eruptions. The second circle marks your new position. Keep moving until both have burst.

Press R after a boss defeat to retry at the ridge. After victory R resets the whole encounter. The checkpoint lasts for the current Play session.

Tests/Crown.cpp exercises the moving patrol, entrance, loss, retry, phase change, double cast and victory using the standalone simulation. In Play, check that the camera returns to its normal view, the copper markers follow the slope and the second cast moves to the hunter's new location.

## Milestone 25 · Soul Forge

Each Skirmisher awards 3 souls, each Sentinel 5 and each Cinder Crown 12. Defeat does not remove earned souls. Replaying a fight lets you earn rewards from new enemies.

Press Tab while grounded outside the boss entrance to suspend combat and open the forge. Use the number row to purchase a permanent rank and Tab to return. Each path costs 4 souls for rank one and 8 more for rank two.

| Key | Equipment | Rank one | Rank two |
| --- | --- | --- | --- |
| 1 | Relic blade | Heavy hits deal one extra damage | Press F while idle to arm Soul Cleave. The next heavy hit deals four additional damage. A miss preserves the charge. |
| 2 | Ash mantle | One extra maximum health | The first successful parry while wounded restores one health. |
| 3 | Wind boots | Dodge costs 16 stamina | Dodge protection increases from 18 to 23 simulation ticks. |

Cleave and mantle healing refresh at the boss entrance and on retry. The local EmberHunter01 slot stores the balance and three ranks after rewards and purchases. The encounter itself restarts when reopening the game. If a write fails, open the forge and press R to retry. An invalid existing profile is left untouched and new changes stay in memory for that session.

Run Tests/Souls.cpp with C++17 for progression rules. Run Ember.Progression.SaveRoundTrip in the Unreal automation panel for in-memory engine serialization. Also test earning, purchasing, stopping Play and reopening Play on a disposable profile to verify actual disk persistence.

## Milestone 26 · The Last Ferry

After clearing the patrol, follow the distance and direction prompt to Mara, the lantern bearer. Stand near her and press T. Press T again to leave undecided or choose a vow with the number row.

| Choice | Route | Effect on the Crown |
| --- | --- | --- |
| 1 · Release | Visit the paired pillars in the dry riverbed | Both eruption radii shrink by 28% |
| 2 · Bind | Visit the stacked cairns in the ash wood | Health falls from 36 to 30 and phase two starts at 15 |

Walk to each copper marker and press T on the ground to complete the two sites in order. Follow the guide to the ridge. Each route has a different ending. The routes share one valley. Your vow survives a boss retry. A full replay or closing Play starts a fresh quest. Souls and purchased ranks still use the separate save slot.

Run Tests/Pilgrimage.cpp and Tests/Crown.cpp as C++17 executables. In Play, verify both dialogues and route markers, the T interaction, HUD legibility, the boss effects and both endings.

## Milestone 27 · Reactive audio

Press M to mute or unmute. The stereo score uses procedural wind, strings, bells and percussion. The patrol adds a pulse, the Crown adds a string pattern and phase two increases the tempo. Dialogue and the forge lower the mix. Warnings, hit sounds and eruptions use camera-relative left/right panning. This is a stereo mix without geometry occlusion or surround rendering.

Run the following from the unreal directory to render a scripted 30-second preview without the editor.

    g++ -O2 -std=c++17 Tests/Score.cpp -o score
    ./score preview.pcm
    ffmpeg -f s16le -ar 24000 -ac 2 -i preview.pcm -af "afade=t=out:st=28:d=2" -b:a 160k preview.mp3

Tests/Soundtrack.cpp checks event routing and direction. In Play, listen for side changes as you turn, warning synchronization, phase transitions, mute recovery and clean shutdown. The game thread fills a procedural stream targeting 80 ms of audio ahead. Profile under load for underruns and cue delay before tuning the buffer.

## Milestone 28 · Performance checks

Run these commands from the unreal directory with GCC or Clang. Each executable prints the median of 11 batches. LEGACY switches only the terrain algorithm. For the original audio baseline, compile the same benchmark with LEGACY against the headers from commit 27dd07f.

    g++ -std=c++17 -O3 -DLEGACY Benchmarks/FrameCosts.cpp -o baseline
    g++ -std=c++17 -O3 Benchmarks/FrameCosts.cpp -o current
    ./baseline
    ./current

The grid benchmark evaluates heights and central differences for 16,641 vertices. Rolling three padded rows reduces height calls from 83,205 to 17,161. The test in Tests/Relief.cpp compares every output against the original. Median of three runs here with GCC 14.2 at -O3 was 2.85 ms before and 0.78 ms after. This is a startup computation and excludes Unreal mesh upload and collision cooking.

The audio benchmark measures 240 stereo frames per refill in the second boss phase. Timing ranges overlapped. The 30-second test output matched the old binary exactly. Muting suspends synthesis and unmuting restarts the music in the current scene.

Editor checks still needed on the target PC include frame and GPU timings, peak memory during initialization, visible transitions at the 45 m tree detail cutoff, patrol detection, boss markers and repeated mute toggles. The cutoff affects only the middle foliage cone. Trunk collision remains active.

## Milestone 29 · Title, pause and accessibility

Press Enter on the title screen to begin. P suspends the local encounter while grounded outside the forge, dialogue and Crown entrance. Press P or Enter to return. O opens settings from either menu. Use the number row to cycle options and Enter to go back.

| Key | Setting |
| --- | --- |
| 1 | Foliage detail. The middle canopy tier drops out at 22, 45 or 85 m. Low disables its shadows. |
| 2 | Slow, standard or fast mouse look |
| 3 | Invert vertical mouse movement |
| 4 | Disable title camera drift and the Crown entrance zoom and pitch sweep |
| 5 | Opaque HUD panels and yellow attack alerts |
| 6 | Larger interface within viewport limits |

The EmberPreferences01 slot stores these six choices separately from progression. Invalid data is preserved. Mute is session-only. The menu suspends combat and input, while the soundtrack continues quietly. Health bars include numeric values and the forge shows rank markers and prices.

Run Tests/Presentation.cpp for standalone navigation and record checks. In Unreal Play, inspect the title at 720p and 1080p, check both HUD sizes and the longest dialogue lines, pause during an enemy windup, then reopen Play to check settings persistence.

## Milestone 30 · Windows build preparation

Use a Windows PC with the editor prerequisites above and Python 3.9 or newer. Close the editor. From the repository root run

    py -3 unreal/package_pc.py

Use the default Development configuration for testing. The script runs Verify.ps1, then Unreal Automation Tool to build, cook, stage and archive Win64. A fresh directory under PC-Builds is reserved for each attempt. The final check looks for an MZ launcher header and a nonempty pak. Keep the entire Windows directory together. The check cannot establish that the game starts.

For a custom installation or output directory, run

    py -3 unreal/package_pc.py --engine "D:\Unreal\UE_5.6" --output "D:\Test Builds"

Use --config Shipping only after verifying Development. The workflow never publishes an archive. For a portable source check use --check-only. Run Tests/test_package.py to test the wrapper with simulated tool calls.

### Release checks still required

- Build the editor and run Ember.Progression.SaveRoundTrip. Check material compilation and packaged startup on a second Windows installation.
- Test keyboard capture, settings persistence, readability at 720p and 1080p, audio latency and repeated pause and resume.
- Finish both vows, retry the boss, restart the game and verify that progression persists separately from the quest.
- Profile frame times and memory in the forest and during double eruptions. Record hardware, driver, resolution and configuration.
- Review asset distribution rights and remaining placeholder art before public distribution.
