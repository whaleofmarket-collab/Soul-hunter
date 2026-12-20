"""Build and check a new Win64 archive. No installation or publishing."""
import argparse
import ast
from datetime import datetime
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import uuid

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT / "Ember.uproject"


def preflight():
    manifest = json.loads(PROJECT.read_text())
    if manifest["EngineAssociation"] != "5.6":
        raise ValueError("Check the target engine version before packaging")
    importer = (ROOT / "Content/BuildLoam.py").read_text()
    ast.parse(importer)
    materials = set(re.findall(r'make_material\("(M_\w+)"', importer))
    source = "\n".join(p.read_text() for p in (ROOT / "Source/Ember").glob("*.cpp"))
    required = set(re.findall(r'/Game/Generated/(M_\w+)', source))
    if not required or materials != required:
        raise ValueError(f"Importer and runtime materials disagree: {materials ^ required}")
    verify = (ROOT / "Verify.ps1").read_text()
    for name in sorted(required | {"ember_loam"}):
        if f"'{name}'" not in verify:
            raise ValueError(f"Missing material check for {name}")
    texture = ROOT.parent / "assets/textures/ember_loam.jpg"
    if not texture.is_file() or not texture.stat().st_size:
        raise FileNotFoundError(texture)
    packaging = (ROOT / "Config/DefaultGame.ini").read_text()
    for path in ("/Game/Generated", "/Engine/BasicShapes", "/Engine/Maps/Entry"):
        if f'"{path}"' not in packaging:
            raise ValueError(f"Missing cook entry {path}")
    print(f"Source checks passed for {len(required)} materials, loam texture and cook paths.")


def check_archive(folder):
    for exe in folder.rglob("Ember.exe"):
        if not exe.is_file():
            continue
        with exe.open("rb") as stream:
            if stream.read(2) != b"MZ":
                continue
        paks = exe.parent / "Ember/Content/Paks"
        if any(p.is_file() and p.stat().st_size for p in paks.glob("*.pak")):
            return exe
    raise ValueError(f"No Ember launcher with packaged content under {folder}")


def build(engine, output, config):
    preflight()
    uat = engine / "Engine/Build/BatchFiles/RunUAT.bat"
    if not uat.is_file():
        raise FileNotFoundError(uat)
    subprocess.run(["powershell.exe", "-NoProfile", "-File", str(ROOT / "Verify.ps1"),
                    "-EngineRoot", str(engine)], check=True)
    tag = datetime.now().strftime("%Y%m%d-%H%M%S")
    dest = output / f"Ember-{config}-{tag}-{uuid.uuid4().hex[:8]}"
    dest.mkdir(parents=True, exist_ok=False)
    subprocess.run([str(uat), "BuildCookRun", f"-project={PROJECT}", "-platform=Win64",
                    f"-clientconfig={config}", "-map=/Engine/Maps/Entry", "-build", "-cook",
                    "-stage", "-pak", "-archive", f"-archivedirectory={dest}",
                    "-prereqs", "-nop4", "-unattended"], check=True)
    return check_archive(dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", type=Path, default=Path(r"C:\Program Files\Epic Games\UE_5.6"))
    parser.add_argument("--output", type=Path, default=ROOT.parent / "PC-Builds")
    parser.add_argument("--config", choices=["Development", "Shipping"], default="Development")
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    if args.check_only:
        preflight()
        return
    if os.name != "nt":
        parser.error("Win64 packaging requires Windows. Use --check-only for source checks.")
    print("Archive structure verified. Launch for playtesting:", build(
        args.engine.resolve(), args.output.resolve(), args.config))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(f"Packaging failed: {error}")
