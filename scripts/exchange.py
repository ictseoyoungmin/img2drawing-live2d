#!/usr/bin/env python3
"""Package back-to-front, full-frame RGBA PNGs as layered PSD and OpenRaster.

Usage: python exchange.py layers/ model/Portrait
Use zero-padded filenames such as 010_Hair rear.png and 020_Face.png.
Pixels use straight alpha, sRGB, normal blending, and integer pixel coordinates.
"""

from __future__ import annotations

import argparse
import io
from dataclasses import dataclass
from pathlib import Path
import re
from struct import pack
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

from PIL import Image


@dataclass
class Layer:
    name: str
    x: int
    y: int
    pixels: Image.Image


def read_stack(folder: Path) -> tuple[list[Layer], Image.Image]:
    """Retain empty controls as transparent 1x1 layers and crop everything else."""
    paths = sorted(p for p in folder.iterdir() if p.is_file() and p.suffix.lower() == ".png")
    if not paths:
        raise ValueError(f"No PNGs in {folder}")
    if len(paths) > 8000:
        raise ValueError("PSD v1 supports at most 8000 layers")
    stack = []
    composite = None
    for path in paths:
        with Image.open(path) as frame:
            if frame.format != "PNG" or frame.mode != "RGBA" or frame.n_frames != 1:
                raise ValueError(f"Expected a single RGBA PNG: {path}")
            if max(frame.size) > 30_000:
                raise ValueError("PSD v1 canvas exceeds 30,000 pixels on one axis")
            if composite is None:
                composite = Image.new("RGBA", frame.size)
            if frame.size != composite.size:
                raise ValueError(f"{path} is {frame.size}, expected {composite.size}")
            name = re.sub(r"^\d+[_ -]+", "", path.stem) or path.stem
            bbox = frame.getchannel("A").getbbox() or (0, 0, 1, 1)
            part = frame.crop(bbox)
            composite.alpha_composite(part, dest=bbox[:2])
            stack.append(Layer(name, *bbox[:2], part))
    return stack, composite


def _png(img: Image.Image) -> bytes:
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


def write_ora(path: Path, layers: list[Layer], merged: Image.Image) -> None:
    image = ET.Element("image", version="0.0.3", w=str(merged.width), h=str(merged.height),
                       name=path.stem)
    stack = ET.SubElement(image, "stack")
    with ZipFile(path, "w", compression=ZIP_STORED) as archive:
        archive.writestr("mimetype", b"image/openraster")
        # OpenRaster puts the uppermost layer first.
        for index in reversed(range(len(layers))):
            layer = layers[index]
            src = f"data/layer{index:04}.png"
            ET.SubElement(stack, "layer", {"name": layer.name, "src": src,
                "x": str(layer.x), "y": str(layer.y), "opacity": "1.0",
                "visibility": "visible", "composite-op": "svg:src-over"})
            archive.writestr(src, _png(layer.pixels))
        archive.writestr("stack.xml", ET.tostring(image, encoding="utf-8", xml_declaration=True),
                         compress_type=ZIP_DEFLATED)
        archive.writestr("mergedimage.png", _png(merged))
        thumb = merged.copy()
        thumb.thumbnail((256, 256), Image.Resampling.LANCZOS)
        archive.writestr("Thumbnails/thumbnail.png", _png(thumb))


def _block(data: bytes) -> bytes:
    return pack(">I", len(data)) + data


# A PackBits run needs at least three identical bytes to pay for an extra header.
_RUN = re.compile(rb"(.)\1{2,127}", re.DOTALL)


def _packbits(row: bytes) -> bytearray:
    result = bytearray()
    start = 0
    for run in _RUN.finditer(row):
        end = run.start()
        while start < end:
            stop = min(end, start + 128)
            result.append(stop - start - 1)
            result.extend(row[start:stop])
            start = stop
        start = run.end()
        result.extend((257 - (start - end), row[end]))
    while start < len(row):
        chunk = row[start:start + 128]
        result.append(len(chunk) - 1)
        result.extend(chunk)
        start += len(chunk)
    return result


def _rle(bands: tuple[Image.Image, ...]) -> bytes:
    lengths, payload = [], bytearray()
    for band in bands:
        pixels = band.tobytes()
        width = band.width
        for offset in range(0, len(pixels), width):
            data = _packbits(pixels[offset:offset + width])
            lengths.append(len(data))
            payload.extend(data)
    # Keep the next channel even-aligned. 0x80 is a valid PackBits no-op.
    if len(payload) % 2:
        lengths[-1] += 1
        payload.append(128)
    return pack(f">H{len(lengths)}H", 1, *lengths) + payload


def _psd_record(layer: Layer, index: int) -> tuple[bytes, bytes]:
    x, y, pixels = layer.x, layer.y, layer.pixels
    record = pack(">iiiiH", y, x, y + pixels.height, x + pixels.width, 4)
    planes = []
    for channel, band in zip((0, 1, 2, -1), pixels.split()):
        data = _rle((band,))
        record += pack(">hI", channel, len(data))
        planes.append(data)
    record += b"8BIMnorm" + bytes((255, 0, 0, 0))
    # Legacy Pascal label and Unicode label for editors that support both.
    legacy = layer.name.encode("mac_roman", "replace")[:255]
    label = bytes([len(legacy)]) + legacy
    label += bytes(-len(label) % 4)
    unicode_name = layer.name.encode("utf-16-be")
    extra = bytes(8) + label  # no mask or custom blending ranges
    extra += b"8BIMluni" + _block(pack(">I", len(unicode_name) // 2) + unicode_name)
    extra += b"8BIMlyid" + _block(pack(">I", index))
    return record + _block(extra), b"".join(planes)


def write_psd(path: Path, layers: list[Layer], merged: Image.Image) -> None:
    """Write 8-bit RGB PSD, with transparency in editable and merged channels."""
    records, channels = zip(*(_psd_record(layer, i) for i, layer in enumerate(layers, 1)))
    # A negative layer count marks the first composite alpha as transparency.
    info = pack(">h", -len(layers)) + b"".join(records) + b"".join(channels)
    masks = _block(info + bytes(-len(info) % 2)) + bytes(4)
    with path.open("wb") as out:
        out.write(pack(">4sH6xHIIHH", b"8BPS", 1, 4, merged.height, merged.width, 8, 3))
        out.write(bytes(8))  # RGB mode carries no palette or custom resources.
        out.write(_block(masks))
        # PSD stores only the flattened preview matted on white. The layer
        # planes themselves and the OpenRaster preview retain straight RGB.
        matte = Image.new("RGBA", merged.size, "white")
        matte.alpha_composite(merged)
        matte.putalpha(merged.getchannel("A"))
        out.write(_rle(matte.split()))
        if out.tell() >= 2**31:
            raise ValueError("Output exceeds the PSD size limit")


def export(folder: Path, stem: Path) -> tuple[Path, Path]:
    layers, merged = read_stack(folder)
    psd, ora = (Path(f"{stem}.{ext}") for ext in ("psd", "ora"))
    stem.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=stem.parent) as staging:
        temp = Path(staging)
        write_psd(temp / psd.name, layers, merged)
        write_ora(temp / ora.name, layers, merged)
        for destination in (psd, ora):
            (temp / destination.name).replace(destination)
    print(f"{len(layers)} layers, {merged.width} x {merged.height} px: {psd}, {ora}")
    return psd, ora


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("layers_dir", type=Path)
    parser.add_argument("output_stem", type=Path)
    args = parser.parse_args()
    export(args.layers_dir, args.output_stem)
