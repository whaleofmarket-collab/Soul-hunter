# Ember · Unreal Engine terrain prototype

This is an experimental UE 5.6 C++ project alongside the browser game. The map is generated at play time. It covers a 128 m square valley with steep ridges, a dry streambed and a line of ruined arches. The hunter uses an articulated primitive rig. Combat, enemies, vaulting and checkpoints remain in the browser game.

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

Rerun the material importer or Verify.ps1 to add the mantle, iron and copper materials. The hunter is assembled from 22 primitive parts, with procedural poses for idle, movement and airborne transitions. This is a motion prototype. It has no imported skeletal mesh, foot contact solver for slopes or combat animations. Check the limbs and cloak from both sides in Play.

Run the standalone pose test with `g++ -std=c++17 Tests/Hunter.cpp -o hunter` and execute the resulting program.
