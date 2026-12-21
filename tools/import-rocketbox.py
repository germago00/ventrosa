"""Extract Ventrosa's Rocketbox characters and clips from the v0.2.0 zips.

Run: python tools/import-rocketbox.py FOLDER_WITH_LOW_AND_ANIMATIONS_ZIPS
"""
import json
import struct
import sys
import zipfile
from pathlib import Path

source = Path(sys.argv[1])
output = Path(__file__).resolve().parents[1] / "docs/assets/rocketbox"
output.mkdir(parents=True, exist_ok=True)
cast = {
    "baker": "Male_Adult_08",
    "bench": "Male_Adult_03",
    "walker": "Male_Adult_20",
    "ando": "Female_Adult_05",
    "llano": "Male_Adult_14",
    "pool": "Female_Adult_13",
    "boy": "Male_Child_01",
    "girl": "Female_Child_01",
}
clips = {"idle", "stroll", "walk", "sit_table_idle", "talk", "listen", "wave"}


def select_clips(data):
    json_size = struct.unpack_from("<I", data, 12)[0]
    model = json.loads(data[20:20 + json_size])
    binary = data[28 + json_size:]
    animations = [anim for anim in model["animations"] if anim["name"] in clips]
    output_binary, accessors, views = bytearray(), [], []
    accessor_map, view_map = {}, {}

    def add_view(index):
        if index in view_map:
            return view_map[index]
        view = model["bufferViews"][index]
        extent = view.get("extensions", {}).get("EXT_meshopt_compression", view)
        if extent.get("buffer", 0) != 0:
            raise ValueError("Unexpected animation buffer")
        offset, size = extent.get("byteOffset", 0), extent["byteLength"]
        output_binary.extend(bytes(-len(output_binary) % 4))
        extent["byteOffset"] = len(output_binary)
        output_binary.extend(binary[offset:offset + size])
        view_map[index] = len(views)
        views.append(view)
        return view_map[index]

    def add_accessor(index):
        if index not in accessor_map:
            accessor = model["accessors"][index]
            accessor["bufferView"] = add_view(accessor["bufferView"])
            accessor_map[index] = len(accessors)
            accessors.append(accessor)
        return accessor_map[index]

    for animation in animations:
        for sampler in animation["samplers"]:
            sampler["input"] = add_accessor(sampler["input"])
            sampler["output"] = add_accessor(sampler["output"])
    model.update(animations=animations, accessors=accessors, bufferViews=views)
    output_binary.extend(bytes(-len(output_binary) % 4))
    model["buffers"][0]["byteLength"] = len(output_binary)
    info = json.dumps(model, separators=(",", ":"), ensure_ascii=True).encode()
    info += b" " * (-len(info) % 4)
    return (struct.pack("<4sII", b"glTF", 2, 28 + len(info) + len(output_binary))
            + struct.pack("<I4s", len(info), b"JSON") + info
            + struct.pack("<I4s", len(output_binary), b"BIN\0") + output_binary)


with zipfile.ZipFile(source / "low.zip") as archive:
    for role, name in cast.items():
        (output / (role + ".glb")).write_bytes(archive.read(name + ".low.glb"))
    for name in ("LICENSE-ROCKETBOX.md", "CREDITS.md"):
        (output / name).write_bytes(archive.read(name))

with zipfile.ZipFile(source / "animations.zip") as archive:
    for kind in ("male", "female"):
        (output / (kind + "-motion.glb")).write_bytes(select_clips(archive.read("rocketbox-anims-" + kind + ".glb")))
