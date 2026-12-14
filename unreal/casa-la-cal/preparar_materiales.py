"""Refine the PBR maps of the Ventrosa plaza export without moving geometry."""
import argparse
import io
import json
import struct
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter, ImageOps

SURFACES = {
    # texture: (name, relief, dry roughness, joint roughness variation)
    6: ("Asfalto", 2.0, 208, 22),
    18: ("Lavadero", 5.0, 226, 27),
    20: ("Mamposteria_rojiza", 5.6, 219, 28),
    22: ("Piedra_Casa_la_Cal", 5.2, 224, 28),
    25: ("Mortero_claro", 4.0, 220, 25),
    28: ("Mamposteria_clara", 4.6, 225, 28),
    39: ("Empedrado_plaza", 7.5, 194, 34),
}


def image_from_texture(document, binary, texture_index):
    source = document["textures"][texture_index]["source"]
    view = document["bufferViews"][document["images"][source]["bufferView"]]
    offset = view.get("byteOffset", 0)
    return Image.open(io.BytesIO(binary[offset:offset + view["byteLength"]])).convert("L")


def generate_maps(image, strength, roughness, variation):
    height = ImageOps.autocontrast(image.filter(ImageFilter.GaussianBlur(1.0)), cutoff=2)
    dx = ImageChops.subtract(ImageChops.offset(height, -1, 0), ImageChops.offset(height, 1, 0), offset=128)
    dy = ImageChops.subtract(ImageChops.offset(height, 0, 1), ImageChops.offset(height, 0, -1), offset=128)
    normals = []
    for horizontal, vertical in zip(dx.get_flattened_data(), dy.get_flattened_data()):
        x = (horizontal - 128) * strength / 255
        y = (vertical - 128) * strength / 255
        length = (1 + x*x + y*y) ** 0.5
        normals.append(tuple(round((v / length + 1) * 127.5) for v in (x, y, 1)))
    normal = Image.new("RGB", image.size)
    normal.putdata(normals)
    green = height.point(lambda value: round(min(255, roughness + (128 - value) * variation / 128)))
    orm = Image.merge("RGB", (Image.new("L", image.size, 255), green, Image.new("L", image.size)))
    return normal, orm


def append_texture(document, binary, image, name, sampler):
    binary.extend(b"\0" * (-len(binary) % 4))
    stream = io.BytesIO()
    image.save(stream, format="PNG", optimize=True)
    data = stream.getvalue()
    document["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
    binary.extend(data)
    document["images"].append({"name": name, "mimeType": "image/png", "bufferView": len(document["bufferViews"]) - 1})
    document["textures"].append({"name": name, "source": len(document["images"]) - 1, "sampler": sampler})
    return {"index": len(document["textures"]) - 1}


def build(source, destination):
    raw = source.read_bytes()
    size, = struct.unpack_from("<I", raw, 12)
    document = json.loads(raw[20:20 + size])
    binary = bytearray(raw[28 + size:28 + size + document["buffers"][0]["byteLength"]])
    for texture, (name, strength, roughness, variation) in SURFACES.items():
        normal, orm = generate_maps(image_from_texture(document, binary, texture), strength, roughness, variation)
        sampler = document["textures"][texture]["sampler"]
        normal_ref = append_texture(document, binary, normal, name + "_Normal", sampler)
        orm_ref = append_texture(document, binary, orm, name + "_Rugosidad", sampler)
        for material in document["materials"]:
            pbr = material["pbrMetallicRoughness"]
            if pbr.get("baseColorTexture", {}).get("index") == texture:
                material.setdefault("normalTexture", normal_ref)
                pbr.update(metallicRoughnessTexture=orm_ref, roughnessFactor=1.0, metallicFactor=0.0)

    for node in document["nodes"]:
        if "mesh" not in node:
            continue
        mesh = document["meshes"][node["mesh"]]
        primitive = mesh["primitives"][0]
        material = document["materials"][primitive["material"]]
        extras = material.get("extras", {})
        name = node["name"]
        if not name.startswith("VT_"):
            prefix = "VT_DECOR" if (
                material.get("alphaMode") in {"BLEND", "MASK"}
                or extras.get("foliage")
                or name.startswith(("Warm windows", "Near-ground grass", "Asfalto")) and "base" not in name
            ) else "VT_SOLID"
            node["name"] = f"{prefix}_{node['mesh']:02d}"
        mesh["name"] = node["name"]

    binary.extend(b"\0" * (-len(binary) % 4))
    document["buffers"][0]["byteLength"] = len(binary)
    header = json.dumps(document, ensure_ascii=True, separators=(",", ":")).encode("ascii")
    header += b" " * (-len(header) % 4)
    with destination.open("wb") as file:
        file.write(struct.pack("<4sII", b"glTF", 2, 28 + len(header) + len(binary)))
        file.write(struct.pack("<I4s", len(header), b"JSON"))
        file.write(header)
        file.write(struct.pack("<I4s", len(binary), b"BIN\0"))
        file.write(binary)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    build(args.source, args.destination)

