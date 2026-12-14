"""Crea la plaza de Ventrosa en un proyecto Third Person existente."""

from pathlib import Path
import re
import traceback
import unreal


ROOT = Path(__file__).resolve().parent
CONTENT = "/Game/Ventrosa"
MAP = CONTENT + "/CasaLaCal"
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


def build():
    levels = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    editor = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
    game_mode = find_blueprint("BP_ThirdPersonGameMode") or find_blueprint("ThirdPersonGameMode")
    if not game_mode:
        raise RuntimeError("Crea un proyecto de juegos Third Person, Blueprint, variante None y vuelve a ejecutar el script.")
    if unreal.EditorAssetLibrary.does_asset_exist(MAP):
        raise RuntimeError(f"El nivel {MAP} ya existe. Ábrelo en el panel Content Browser.")
    unreal.EditorAssetLibrary.make_directory(CONTENT)
    if not levels.new_level(MAP, False):
        raise RuntimeError(f"No se pudo crear {MAP}")
    editor.get_editor_world().get_world_settings().set_editor_property("default_game_mode", game_mode)

    interchange = unreal.InterchangeManager.get_interchange_manager_scripted()
    data = interchange.create_source_data(str(ROOT / "Modelos" / "CasaLaCal.glb"))
    params = unreal.ImportAssetParameters(is_automated=True, replace_existing=True)
    if not interchange.import_scene(CONTENT + "/Escenario", data, params):
        raise RuntimeError("Interchange no pudo importar CasaLaCal.glb. Consulta el Output Log.")

    marks, meshes = {}, set()
    for actor in actors.get_all_level_actors():
        for component in actor.get_components_by_class(unreal.StaticMeshComponent):
            mesh = component.static_mesh
            if not mesh:
                continue
            names = (actor.get_actor_label().upper(), component.get_name().upper(), mesh.get_name().upper())
            key = next((name for name in MARKERS
                        if any(re.search(rf"(?<![A-Z]){name}(?![A-Z])", value)
                               for value in names)), None)
            if key:
                marks[key] = component.get_world_location()
                component.set_visibility(False)
                component.set_hidden_in_game(True)
                component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
                continue
            if any("VT_DECOR" in value for value in names):
                component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
                continue
            if mesh not in meshes:
                body = mesh.get_editor_property("body_setup")
                if body:
                    body.set_editor_property("collision_trace_flag", unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
                meshes.add(mesh)
            component.set_collision_profile_name("BlockAll")

    if set(marks) != set(MARKERS):
        raise RuntimeError(f"Interchange sólo devolvió estos puntos de referencia: {list(marks)}")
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
    sky_component.set_editor_property("real_time_capture", True)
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

    # Save the walkable level before importing optional comparison characters.
    if not levels.save_current_level():
        raise RuntimeError("No se pudo guardar CasaLaCal.")
    unreal.EditorAssetLibrary.save_directory(CONTENT + "/Escenario", True, False)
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
    levels.save_current_level()
    unreal.log("Ventrosa: nivel /Game/Ventrosa/CasaLaCal creado. Pulsa Play para pasear.")


try:
    build()
except Exception:
    unreal.log_error(traceback.format_exc())
    raise


