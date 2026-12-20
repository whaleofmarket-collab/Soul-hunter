"""Run once via Execute Python Script inside the Ember editor project."""
from pathlib import Path
import unreal as ue

ROOT = Path(ue.Paths.convert_relative_path_to_full(ue.Paths.project_dir()))
SOURCE = ROOT.parent / "assets" / "textures" / "ember_loam.jpg"
DEST = "/Game/Generated"


def build():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    assets = ue.EditorAssetLibrary
    tools = ue.AssetToolsHelpers.get_asset_tools()
    if assets.does_asset_exist(DEST + "/M_Loam"):
        ue.log("M_Loam already exists. Preserving local edits.")
        return
    texture = assets.load_asset(DEST + "/ember_loam") if assets.does_asset_exist(DEST + "/ember_loam") else None
    if not texture:
        task = ue.AssetImportTask()
        task.set_editor_property("filename", str(SOURCE))
        task.set_editor_property("destination_path", DEST)
        task.set_editor_property("automated", True)
        task.set_editor_property("save", True)
        tools.import_asset_tasks([task])
        texture = assets.load_asset(DEST + "/ember_loam")
        if not texture:
            raise RuntimeError("Forest floor import failed")
        for axis in ("address_x", "address_y"):
            texture.set_editor_property(axis, ue.TextureAddress.TA_MIRROR)
        assets.save_loaded_asset(texture)
    material = tools.create_asset("M_Loam", DEST, ue.Material, ue.MaterialFactoryNew())
    if not material:
        raise RuntimeError("Could not create M_Loam")
    edit = ue.MaterialEditingLibrary
    color = edit.create_material_expression(material, ue.MaterialExpressionTextureSample, -480, 0)
    color.set_editor_property("texture", texture)
    rough = edit.create_material_expression(material, ue.MaterialExpressionConstant, -260, 280)
    rough.set_editor_property("r", 0.88)
    for node, prop in [(color, ue.MaterialProperty.MP_BASE_COLOR),
                       (rough, ue.MaterialProperty.MP_ROUGHNESS)]:
        if not edit.connect_material_property(node, "", prop):
            raise RuntimeError(f"Material connection failed for {prop}")
    edit.recompile_material(material)
    if not assets.save_loaded_asset(material, False):
        raise RuntimeError("Could not save M_Loam")
    ue.log("Ember loam ready. Press Play to generate the valley.")


build()
