"""Crea la plaza de Ventrosa en un proyecto Third Person existente."""

from pathlib import Path
import json
import re
import struct
import traceback
import unreal


ROOT = Path(__file__).resolve().parent
CONTENT = "/Game/Ventrosa"
MAP = CONTENT + "/CasaLaCal"
ASSET_FOLDER = CONTENT + "/Escenario_Importacion2"
MARKERS = ("VT_INICIO", "VT_VISTA_PLAZA", "VT_MIRA_PLAZA", "VT_VISTA_CASA", "VT_MIRA_CASA")


def spawn(actors, cls, position, label, rotation=None):
    actor = actors.spawn_actor_from_class(cls, position, rotation or unreal.Rotator())
    if not actor:
        raise RuntimeError(f"No se pudo crear {label}")
    actor.set_actor_label(label)
    return actor


def import_character(path, folder):
    task = unreal.AssetImportTask()
    task.filename = str(path)
    task.destination_path = folder
    task.automated = True
    task.replace_existing = False
    task.save = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    imported = [unreal.load_asset(p) for p in task.imported_object_paths]
    mesh = next((asset for asset in imported if isinstance(asset, unreal.SkeletalMesh)), None)
    idle = next((asset for asset in imported if isinstance(asset, unreal.AnimSequence)
                 and asset.get_name().lower().endswith("idle")), None)
    if not mesh:
        unreal.log_warning(f"Abre el archivo {path.name} con Import en el panel Contenido.")
    return mesh, idle


def find_blueprint(name):
    folders = ["/Game/ThirdPerson", "/Game/ThirdPersonBP"]
    for folder in folders:
        if not unreal.EditorAssetLibrary.does_directory_exist(folder):
            continue
        for path in unreal.EditorAssetLibrary.list_assets(folder, True, False):
            if path.rsplit(".", 1)[-1] == name:
                blueprint = unreal.load_asset(path)
                return unreal.BlueprintEditorLibrary.generated_class(blueprint)
    return None


def names_for_model(path):
    with path.open("rb") as file:
        magic, version, _ = struct.unpack("<4sII", file.read(12))
        size, kind = struct.unpack("<I4s", file.read(8))
        if (magic, version, kind) != (b"glTF", 2, b"JSON"):
            raise RuntimeError(f"No se reconoce el formato de {path}.")
        doc = json.loads(file.read(size))
    expected = {node["name"] for node in doc["nodes"] if "mesh" in node}
    if not expected.issuperset(MARKERS) or not any(name.startswith("VT_SOLID_") for name in expected):
        raise RuntimeError(f"{path.name} no contiene la geometría y los marcadores de esta demo.")
    return expected


def output_mesh_name(name):
    hit = re.search(r"VT_(?:SOLID_\d+|DECOR_\d+|INICIO|(?:VISTA|MIRA)_(?:PLAZA|CASA))", name.upper())
    return hit.group(0) if hit else None


def import_geometry(path, expected):
    interchange = unreal.InterchangeManager.get_interchange_manager_scripted()
    data = interchange.create_source_data(str(path))
    if not interchange.can_translate_source_data(data):
        raise RuntimeError("Unreal no tiene un traductor GLB activo. Activa Interchange e Interchange Import y reinicia.")
    params = unreal.ImportAssetParameters(is_automated=True, replace_existing=True)
    library = unreal.EditorAssetLibrary
    # The package stores all geometry and reference points in shared coordinates.
    # The five marker mesh bounds give the already converted Unreal coordinates.
    unreal.log(f"Ventrosa [1/4]: importando {path.name} como recursos.")
    imported = interchange.import_asset(ASSET_FOLDER, data, params) or []
    meshes = {}
    for item in imported:
        if isinstance(item, unreal.StaticMesh):
            name = output_mesh_name(item.get_name())
            if name in expected:
                meshes[name] = item
    missing = expected.difference(meshes)
    if missing:
        detail = ", ".join(sorted(missing)[:10])
        raise RuntimeError(
            f"Interchange sólo devolvió {len(meshes)} de {len(expected)} mallas. "
            f"Faltan {detail}. En el pipeline glTF, activa Import Static Meshes "
            f"y desactiva Combine Static Meshes. Revisa los avisos anteriores en Output Log."
        )
    for name in expected:
        if not library.save_loaded_asset(meshes[name], False):
            raise RuntimeError(f"No se pudo guardar la malla {name}.")
    return meshes


def available_level():
    library = unreal.EditorAssetLibrary
    if not library.does_asset_exist(MAP):
        return MAP
    repaired = MAP + "_Reparado"
    if not library.does_asset_exist(repaired):
        return repaired
    index = 2
    while library.does_asset_exist(f"{repaired}_{index}"):
        index += 1
    return f"{repaired}_{index}"


def build():
    source = ROOT / "Modelos" / "CasaLaCal.glb"
    if not source.is_file():
        raise FileNotFoundError(
            f"Falta {source}. Extrae el ZIP completo y ejecuta el Python desde la carpeta "
            f"que contiene Modelos."
        )
    expected = names_for_model(source)
    levels = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    editor = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
    game_mode = find_blueprint("BP_ThirdPersonGameMode") or find_blueprint("ThirdPersonGameMode")
    if not game_mode:
        raise RuntimeError("Crea un proyecto de juegos Third Person, Blueprint, variante None y vuelve a ejecutar el script.")
    meshes = import_geometry(source, expected)
    unreal.EditorAssetLibrary.make_directory(CONTENT)
    map_path = available_level()
    unreal.log(f"Ventrosa [2/4]: colocando las mallas en {map_path}.")
    if not levels.new_level(map_path, False):
        raise RuntimeError(f"No se pudo crear {map_path}")
    editor.get_editor_world().get_world_settings().set_editor_property("default_game_mode", game_mode)

    marks = {}
    for name, mesh in sorted(meshes.items()):
        solid = name.startswith("VT_SOLID_")
        if solid:
            try:
                body = mesh.get_editor_property("body_setup")
                if body:
                    body.set_editor_property("collision_trace_flag", unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
                    unreal.EditorAssetLibrary.save_loaded_asset(mesh, False)
            except Exception as error:
                unreal.log_warning(f"Colisión de {name}: {error}")
        actor = spawn(actors, unreal.StaticMeshActor, unreal.Vector(), name)
        component = actor.get_component_by_class(unreal.StaticMeshComponent)
        component.set_static_mesh(mesh)
        if name in MARKERS:
            centre, _ = actor.get_actor_bounds(False)
            marks[name] = centre
            component.set_visibility(False)
            component.set_hidden_in_game(True)
        if solid:
            component.set_collision_profile_name("BlockAll")
        else:
            component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)

    separation = marks["VT_MIRA_PLAZA"] - marks["VT_INICIO"]
    if separation.x ** 2 + separation.y ** 2 < 100 ** 2:
        raise RuntimeError(
            "Las mallas llegaron al nivel, pero los marcadores quedaron en el origen. "
            "Si usas el GLB del ZIP anterior, extrae el ZIP corregido completo y vuelve a ejecutar."
        )
    unreal.log("Ventrosa [3/4]: configurando el paseo y la iluminación.")
    start = marks["VT_INICIO"]
    direction = unreal.MathLibrary.find_look_at_rotation(start, marks["VT_MIRA_PLAZA"])
    direction.pitch = 0
    spawn(actors, unreal.PlayerStart, start + unreal.Vector(0, 0, 100), "Inicio · plaza de la fuente", direction)

    for key, label, vertical_fov in [("PLAZA", "A · Calle Valle", 59), ("CASA", "B · Casa la Cal 5", 55)]:
        origin, target = marks["VT_VISTA_" + key], marks["VT_MIRA_" + key]
        rotation = unreal.MathLibrary.find_look_at_rotation(origin, target)
        camera = spawn(actors, unreal.CameraActor, origin, label, rotation)
        camera.get_camera_component().set_editor_property(
            "field_of_view", {59: 90.3, 55: 85.6}[vertical_fov]
        )

    atmosphere = spawn(actors, unreal.SkyAtmosphere, unreal.Vector(), "Atmósfera")
    sun = spawn(actors, unreal.DirectionalLight, unreal.Vector(), "Sol de tarde",
                unreal.Rotator(pitch=-42, yaw=-38, roll=0))
    sun_component = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sun_component.set_mobility(unreal.ComponentMobility.MOVABLE)
    sun_component.set_intensity(28000)
    sun_component.set_editor_property("atmosphere_sun_light", True)
    sun_component.set_editor_property("use_temperature", True)
    sun_component.set_editor_property("temperature", 5400.0)
    sky = spawn(actors, unreal.SkyLight, atmosphere.get_actor_location(), "Luz del cielo")
    sky_component = sky.get_component_by_class(unreal.SkyLightComponent)
    sky_component.set_mobility(unreal.ComponentMobility.MOVABLE)
    sky_component.set_real_time_capture(True)
    try:
        fog = spawn(actors, unreal.ExponentialHeightFog, unreal.Vector(), "Niebla suave de valle")
        fog.get_component_by_class(unreal.ExponentialHeightFogComponent).set_fog_density(0.006)
        exposure = spawn(actors, unreal.PostProcessVolume, unreal.Vector(), "Exposición de la plaza")
        exposure.set_editor_property("unbound", True)
        look = exposure.get_editor_property("settings")
        look.set_editor_property("override_auto_exposure_bias", True)
        look.set_editor_property("auto_exposure_bias", 0.35)
        look.set_editor_property("override_motion_blur_amount", True)
        look.set_editor_property("motion_blur_amount", 0.0)
        exposure.set_editor_property("settings", look)
    except Exception as error:
        unreal.log_warning(f"Acabado opcional de iluminación: {error}")

    # Save the walkable level before importing optional comparison characters.
    if not levels.save_current_level():
        raise RuntimeError("No se pudo guardar CasaLaCal.")
    editor.set_level_viewport_camera_info(marks["VT_VISTA_PLAZA"],
        unreal.MathLibrary.find_look_at_rotation(marks["VT_VISTA_PLAZA"], marks["VT_MIRA_PLAZA"]))

    front = marks["VT_MIRA_PLAZA"] - start
    length = (front.x ** 2 + front.y ** 2) ** 0.5
    along = unreal.Vector(front.x / length, front.y / length, 0)
    across = unreal.Vector(-along.y, along.x, 0)
    for filename, variant, width in [("Visitante.glb", "Visitante", 100), ("VisitanteRizada.glb", "VisitanteRizada", -100)]:
        try:
            mesh, idle = import_character(ROOT / "Modelos" / filename, CONTENT + "/" + variant)
            if mesh:
                position = start + along * 310 + across * width - unreal.Vector(0, 0, 115)
                model = spawn(actors, unreal.SkeletalMeshActor, position, variant + " · muestra")
                component = model.get_component_by_class(unreal.SkeletalMeshComponent)
                component.set_skeletal_mesh_asset(mesh)
                component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
                if idle:
                    component.override_animation_data(idle)
        except Exception as error:
            unreal.log_warning(f"Modelo opcional {variant}: {error}")
    if not levels.save_current_level():
        unreal.log_warning("El nivel base está guardado. Guarda los visitantes desde File → Save All.")
    unreal.log(f"Ventrosa [4/4]: {map_path} creado con {len(meshes) - len(MARKERS)} mallas visibles. Pulsa Play para pasear.")


try:
    build()
except Exception:
    unreal.log_error(traceback.format_exc())
    raise


