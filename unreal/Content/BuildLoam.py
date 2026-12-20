"""Run once via Execute Python Script inside the Ember editor project."""
from pathlib import Path
import unreal as ue

ROOT = Path(ue.Paths.convert_relative_path_to_full(ue.Paths.project_dir()))
SOURCE = ROOT.parent / "assets" / "textures" / "ember_loam.jpg"
DEST = "/Game/Generated"


def make_material(name, rgb=None, texture=None, metal=0., roughness=.84):
    assets = ue.EditorAssetLibrary
    if assets.does_asset_exist(DEST + "/" + name):
        ue.log("Preserving existing " + name)
        return
    tools = ue.AssetToolsHelpers.get_asset_tools()
    material = tools.create_asset(name, DEST, ue.Material, ue.MaterialFactoryNew())
    if not material:
        raise RuntimeError("Cannot create " + name)
    edit = ue.MaterialEditingLibrary

    def node(kind, x, y, **settings):
        cls = getattr(ue, "MaterialExpression" + kind)
        expr = edit.create_material_expression(material, cls, x, y)
        for key, value in settings.items():
            expr.set_editor_property(key, value)
        return expr

    def wire(src, dst, pin="", output=""):
        if not edit.connect_material_expressions(src, output, dst, pin):
            raise RuntimeError(f"{name} connection failed at {pin}")

    def connect(expr, prop):
        if not edit.connect_material_property(expr, "", prop):
            raise RuntimeError(f"{name} output failed at {prop}")

    if texture:
        # Estimate shallow relief from the red channel in linear colour space.
        # Offsets are one texel for the 1024-square loam source.
        uv = node("TextureCoordinate", -1800, 0)
        base = node("TextureSample", -1000, -460, texture=texture)
        rough = node("LinearInterpolate", -480, -330, const_a=.92, const_b=.58)
        wire(base, rough, "Alpha", "R")
        xy = node("AppendVector", -570, 190)
        for index, pin in enumerate(("A", "B")):
            y = index * 380
            offset = node("Constant2Vector", -1800, y+160, r=(1-index)/1024, g=index/1024)
            add = node("Add", -1510, y)
            wire(uv, add, "A")
            wire(offset, add, "B")
            neighbor = node("TextureSample", -1280, y, texture=texture)
            wire(add, neighbor)
            slope = node("Subtract", -880, y)
            wire(base, slope, "A", "R")
            wire(neighbor, slope, "B", "R")
            wire(slope, xy, pin)
        xyz = node("AppendVector", -380, 190)
        wire(xy, xyz, "A")
        wire(node("Constant", -570, 400, r=.58), xyz, "B")
        normal = node("Normalize", -190, 190)
        wire(xyz, normal)
        connect(normal, ue.MaterialProperty.MP_NORMAL)
    else:
        base = node("Constant3Vector", -400, 0, constant=ue.LinearColor(*rgb, 1.0))
        rough = node("Constant", -400, 200, r=roughness)
        if metal:
            connect(node("Constant", -400, 340, r=metal), ue.MaterialProperty.MP_METALLIC)
    connect(base, ue.MaterialProperty.MP_BASE_COLOR)
    connect(rough, ue.MaterialProperty.MP_ROUGHNESS)
    edit.recompile_material(material)
    if not assets.save_loaded_asset(material, False):
        raise RuntimeError("Could not save " + name)


def build():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    assets = ue.EditorAssetLibrary
    path = DEST + "/ember_loam"
    if not assets.does_asset_exist(path):
        task = ue.AssetImportTask()
        task.set_editor_property("filename", str(SOURCE))
        task.set_editor_property("destination_path", DEST)
        task.set_editor_property("automated", True)
        task.set_editor_property("save", True)
        ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
        imported = assets.load_asset(path)
        if not imported:
            raise RuntimeError("Forest floor import failed")
        for axis in ("address_x", "address_y"):
            imported.set_editor_property(axis, ue.TextureAddress.TA_MIRROR)
        assets.save_loaded_asset(imported)
    make_material("M_LoamV2", texture=assets.load_asset(path))
    make_material("M_Bark", rgb=(.072,.031,.019))
    make_material("M_Pine", rgb=(.025,.089,.057))
    make_material("M_Russet", rgb=(.35,.065,.016))
    make_material("M_Slate", rgb=(.115,.128,.139))
    make_material("M_Mantle", rgb=(.014,.042,.053))
    make_material("M_Iron", rgb=(.16,.19,.22), metal=.82, roughness=.36)
    make_material("M_Copper", rgb=(.88,.41,.13), metal=.9, roughness=.27)
    ue.log("Ember materials ready.")


build()
