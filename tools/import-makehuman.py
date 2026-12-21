"""Adapt CC0 MakeHuman targets and hair to Ventrosa's existing rigged GLBs.

Run: python tools/import-makehuman.py SOURCE_FOLDER

Requires Pillow. SOURCE_FOLDER contains base.obj, the .target files referenced
by TARGETS (from the revision in docs/assets/visitors/LICENSE.txt), and the
Hair 01 CC0 archive saved as hair01.zip. If shirts01.zip is also present, the
script extracts a repeatable knit sample from its Fisherman Sweater texture.
Generated files are checked in, so
building or playing Ventrosa requires neither Python nor those downloads.
"""

import base64
import io
import heapq
import json
import math
import struct
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCES = Path(sys.argv[1])
AVATARS = ROOT / "docs/assets/visitors"
STEP = 0.00015
TARGETS = {
    "older": ["head-age-incr"],
    "younger": ["head-age-decr"],
    "square": ["head-square"],
    "round": ["head-round"],
    "oval": ["head-oval"],
    "wideChin": ["chin-width-incr"],
    "narrowChin": ["chin-width-decr"],
    "fullCheeks": ["l-cheek-volume-incr", "r-cheek-volume-incr"],
    "leanCheeks": ["l-cheek-volume-decr", "r-cheek-volume-decr"],
    "wideNose": ["nose-width2-incr"],
    "narrowNose": ["nose-width2-decr"],
}
HAIR = {
    "messy": ("cortu_short_messy_hair", "short_messy_diff.png"),
    "fringe": ("cortu_straight_bangs", "straight_bangs_diff.png"),
    "bob": ("toigo_inverted_bob", "GoldenBlondHair.png"),
    "blunt": ("toigo_blunt_bob", "StrawberryBlondHair.png"),
    "bun": ("elvs_reverse_french_braid_bun", "braid01_diffuse_grapewash.png"),
}


def obj(lines):
    vertices, uv, faces = [], [], []
    group = ""
    for line in lines:
        fields = line.split()
        if not fields:
            continue
        kind, *args = fields
        if kind == "v":
            vertices.append(tuple(map(float, args[:3])))
        elif kind == "vt":
            uv.append(tuple(map(float, args[:2])))
        elif kind == "g":
            group = args[0]
        elif kind == "f":
            faces.append((group, [tuple(int(v) - 1 for v in token.split("/")[:2]) for token in args]))
    return vertices, uv, faces


def glb_arrays(path):
    data = path.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    model = json.loads(data[20:20 + size])
    binary = data[28 + size:]

    def array(i):
        accessor = model["accessors"][i]
        view = model["bufferViews"][accessor["bufferView"]]
        form = {5123: "H", 5125: "I", 5126: "f"}[accessor["componentType"]]
        form *= {"VEC3": 3, "SCALAR": 1}[accessor["type"]]
        stride = view.get("byteStride", struct.calcsize("<" + form))
        origin = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        return [struct.unpack_from("<" + form, binary, origin + j * stride) for j in range(accessor["count"])]

    primitives = {model["materials"][p["material"]]["name"]: p for p in model["meshes"][0]["primitives"]}
    return array, primitives


def targets(base, faces):
    body = sorted({i for group, face in faces if group == "body" for i, _ in face if base[i][1] > 5.85})
    cell_size = .25
    cells = {}
    for i in body:
        cell = tuple(math.floor(v / cell_size) for v in base[i])
        cells.setdefault(cell, []).append(i)

    def neighbours(point):
        cx, cy, cz = (math.floor(v / cell_size) for v in point)
        candidates = []
        radius = 0
        while True:
            for dx in range(-radius, radius + 1):
                for dy in range(-radius, radius + 1):
                    for dz in range(-radius, radius + 1):
                        if max(abs(dx), abs(dy), abs(dz)) != radius:
                            continue
                        for i in cells.get((cx + dx, cy + dy, cz + dz), []):
                            x, y, z = base[i]
                            distance = (x - point[0]) ** 2 + (y - point[1]) ** 2 + (z - point[2]) ** 2
                            candidates.append((distance, i))
            nearest = heapq.nsmallest(5, candidates)
            distance_to_border = min(min(v - (c - radius) * cell_size, (c + 1 + radius) * cell_size - v)
                                     for v, c in zip(point, (cx, cy, cz)))
            if len(nearest) == 5 and nearest[-1][0] <= distance_to_border ** 2:
                return nearest
            radius += 1
    sources = {}
    for key, names in TARGETS.items():
        target = {}
        for name in names:
            for line in (SOURCES / (name + ".target")).read_text().splitlines():
                if not line.strip() or line.startswith("#"):
                    continue
                i, *delta = line.split()
                target[int(i)] = tuple(map(float, delta))
        sources[key] = target
    result = {}
    for key in ("man", "woman", "host", "mayor", "neighbour", "man-winter", "woman-winter"):
        array, primitives = glb_arrays(AVATARS / (key + ".glb"))
        positions = array(primitives["Skin"]["attributes"]["POSITION"])
        select = lambda name: {i for i, in array(primitives[name]["indices"])}
        eyes = [positions[i] for i in select("Eyes")]
        eye_y = (max(v[1] for v in eyes) + min(v[1] for v in eyes)) / 2
        eye_z = max(v[2] for v in eyes)
        skull = [positions[i] for i in select("Skin") if positions[i][1] > eye_y + .02]
        scales = [max(v[0] for v in eyes) / .425, (max(v[1] for v in skull) - eye_y) / (8.4913 - 7.283), (eye_z - min(v[2] for v in skull)) / (1.392 + .3916)]
        offset = [0, eye_y - 7.283 * scales[1], eye_z - 1.392 * scales[2]]
        indices = sorted({i for name in ("Skin", "Skin details", "Eyes", "Eyebrows", "Eyelashes", "Hair")
                          if name in primitives for i in select(name) if positions[i][1] > eye_y - .135})
        packed = {name: bytearray() for name in TARGETS}
        for i in indices:
            point = [(v - o) / s for v, o, s in zip(positions[i], offset, scales)]
            nearest = neighbours(point)
            weighted = [(1 / (d + .006), j) for d, j in nearest]
            weight = sum(w for w, _ in weighted)
            for name, source in sources.items():
                delta = [sum(w * source.get(j, (0, 0, 0))[axis] for w, j in weighted) / weight for axis in range(3)]
                packed[name].extend(round(max(-127, min(127, d * s / STEP))) & 255 for d, s in zip(delta, scales))
        def compact(values):
            output = bytearray()
            i = 0
            while i < len(values):
                zero = values[i] == 0
                end = i + 1
                while end < min(len(values), i + 128) and (values[end] == 0) == zero:
                    end += 1
                output.append((end - i - 1) | (128 if zero else 0))
                if not zero:
                    output.extend(values[i:end])
                i = end
            return base64.b64encode(output).decode()
        result[key] = {
            "vertexCount": len(positions),
            "indices": base64.b64encode(struct.pack("<" + "H" * len(indices), *indices)).decode(),
            "fields": {name: compact(values) for name, values in packed.items()},
            "scale": [round(x, 6) for x in scales],
            "offset": [round(x, 6) for x in offset],
        }
    return result


def export_hair(archive, base):
    binary = bytearray()
    model = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [],
             "buffers": [], "bufferViews": [], "accessors": [], "images": [], "textures": [], "materials": [], "meshes": []}

    def view(payload):
        binary.extend(b"\x00" * (-len(binary) % 4))
        index = len(model["bufferViews"])
        model["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(payload)})
        binary.extend(payload)
        return index

    def accessor(values, type_, component, form):
        flat = [x for row in values for x in row]
        index = len(model["accessors"])
        spec = {"bufferView": view(struct.pack("<" + form * len(flat), *flat)),
                "count": len(values), "componentType": component, "type": type_}
        if type_ == "VEC3":
            spec.update({key: [fn(r[axis] for r in values) for axis in range(3)] for key, fn in (("min", min), ("max", max))})
        model["accessors"].append(spec)
        return index

    for name, (directory, texture) in HAIR.items():
        files = [p for p in archive.namelist() if f"/{directory}/" in p]
        read = lambda suffix: archive.read(next(p for p in files if p.endswith(suffix)))
        _, uv, faces = obj(read(".obj").decode("utf-8-sig").splitlines())
        lines = read(".mhclo").decode("utf-8-sig").splitlines()
        start = lines.index("verts 0")
        # The pack OBJ was fit to its author's character. Use its MakeClothes
        # bindings to refit it to the shared MakeHuman base first.
        headers = dict((line.split()[0], line.split()[1:]) for line in lines[:start] if line.strip() and not line.startswith("#"))
        scales = []
        for axis, key in enumerate("xyz"):
            a, b, d = headers[key + "_scale"]
            scales.append(abs(base[int(a)][axis] - base[int(b)][axis]) / float(d))
        vertices = []
        for line in lines[start + 1:]:
            fields = line.split()
            if not fields or not fields[0].isdigit():
                break
            if len(fields) == 1:
                vertices.append(base[int(fields[0])])
            else:
                vertices.append(tuple(sum(base[int(fields[k])][axis] * float(fields[k + 3]) for k in range(3))
                                      + float(fields[axis + 6]) * scales[axis] for axis in range(3)))
        pairs = {}
        points, coords, triangles = [], [], []
        for _, face in faces:
            polygon = []
            for pair in face:
                if pair not in pairs:
                    pairs[pair] = len(points)
                    points.append(vertices[pair[0]])
                    u, v = uv[pair[1]]
                    coords.append((u, 1 - v))
                polygon.append(pairs[pair])
            for j in range(1, len(polygon) - 1):
                triangles.extend((i,) for i in (polygon[0], polygon[j], polygon[j + 1]))
        image = Image.open(io.BytesIO(read(texture))).convert("RGBA")
        image.thumbnail((256, 256), Image.Resampling.LANCZOS)
        strands = ImageOps.autocontrast(ImageOps.grayscale(image), cutoff=1)
        strands = strands.point(lambda v: round(100 + v * .55))
        image = Image.merge("RGBA", (strands, strands, strands, image.getchannel("A")))
        out = io.BytesIO()
        image.save(out, format="PNG", optimize=True)
        i = len(model["meshes"])
        model["images"].append({"bufferView": view(out.getvalue()), "mimeType": "image/png"})
        model["textures"].append({"source": i})
        masked = name in ("messy", "fringe")
        model["materials"].append({"doubleSided": True, **({"alphaMode": "MASK", "alphaCutoff": .45} if masked else {}),
                                   "pbrMetallicRoughness": {"baseColorTexture": {"index": i}, "metallicFactor": 0, "roughnessFactor": .86}})
        attributes = {"POSITION": accessor(points, "VEC3", 5126, "f"), "TEXCOORD_0": accessor(coords, "VEC2", 5126, "f")}
        model["meshes"].append({"primitives": [{"attributes": attributes, "indices": accessor(triangles, "SCALAR", 5123, "H"), "material": i}]})
        model["nodes"].append({"name": name, "mesh": i})
        model["scenes"][0]["nodes"].append(i)
    binary.extend(b"\x00" * (-len(binary) % 4))
    model["buffers"].append({"byteLength": len(binary)})
    info = json.dumps(model, separators=(",", ":")).encode()
    info += b" " * (-len(info) % 4)
    return struct.pack("<4sII", b"glTF", 2, 28 + len(info) + len(binary)) + struct.pack("<I4s", len(info), b"JSON") + info + struct.pack("<I4s", len(binary), b"BIN\0") + binary


base, _, faces = obj((SOURCES / "base.obj").read_text().splitlines())
data = targets(base, faces)
(ROOT / "src/makehuman-targets.js").write_text(
    "// Generated by tools/import-makehuman.py from the CC0 MakeHuman targets.\n"
    + f"export const TARGET_STEP={STEP};\nexport const MAKEHUMAN_TARGETS="
    + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8",
)
with zipfile.ZipFile(SOURCES / "hair01.zip") as archive:
    (AVATARS / "npc-hair.glb").write_bytes(export_hair(archive, base))

shirts = SOURCES / "shirts01.zip"
if shirts.is_file():
    with zipfile.ZipFile(shirts) as archive:
        image = Image.open(io.BytesIO(archive.read("clothes/toigo_fisherman_sweater/shirt-knit.png"))).convert("L")
    width, height = image.size
    swatch = image.crop((round(width * .172), round(height * .615), round(width * .408), round(height * .947)))
    swatch = ImageOps.autocontrast(swatch, cutoff=2).resize((256, 256), Image.Resampling.LANCZOS)
    swatch.point(lambda value: 138 + round(value * .45)).save(AVATARS / "fisherman-knit.webp", quality=84)
