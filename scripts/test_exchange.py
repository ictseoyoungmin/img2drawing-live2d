"""Run as python scripts/test_exchange.py [LAYER_FOLDER OUTPUT_STEM].

The optional paths verify existing exported PSD and ORA files and their PNG
sources. No file in the input directory or export directory is modified.
"""
from __future__ import annotations

import io
from pathlib import Path
import random
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from PIL import Image, ImageChops

sys.path.insert(0, str(Path(__file__).resolve().parent))
import exchange


def on_white(image):
    matte = Image.new("RGB", image.size, "white")
    matte.paste(image, mask=image.getchannel("A"))
    return matte


def max_delta(a, b):
    return max(band.getextrema()[1] for band in ImageChops.difference(a, b).split())


def verify(folder: Path, stem: Path):
    layers, expected = exchange.read_stack(folder)
    count = len(layers)
    psd = Path(str(stem) + ".psd")
    ora = Path(str(stem) + ".ora")
    with ZipFile(ora) as archive:
        assert archive.namelist()[0] == "mimetype"
        assert archive.getinfo("mimetype").compress_type == 0
        assert archive.read("mimetype") == b"image/openraster"
        root = ET.fromstring(archive.read("stack.xml"))
        entries = root.findall("stack/layer")
        assert len(entries) == count
        preview = Image.open(io.BytesIO(archive.read("mergedimage.png")))
        thumb = Image.open(io.BytesIO(archive.read("Thumbnails/thumbnail.png")))
        assert max(thumb.size) <= 256
        assert preview.size == expected.size
        assert max_delta(expected, preview) == 0
        rebuilt = Image.new("RGBA", expected.size)
        for layer, item in zip(layers, reversed(entries)):
            offset = (int(item.get("x")), int(item.get("y")))
            assert item.get("name") == layer.name and offset == (layer.x, layer.y)
            data = Image.open(io.BytesIO(archive.read(item.get("src"))))
            assert data.size == layer.pixels.size and max_delta(data, layer.pixels) == 0
            rebuilt.alpha_composite(data, dest=offset)
        assert max_delta(rebuilt, expected) == 0

    with Image.open(psd) as preview:
        assert preview.size == expected.size and preview.n_frames == count
        # Pillow exposes the PSD preview with its original white matte.
        assert max_delta(preview.convert("RGB"), on_white(expected)) == 0
        assert max_delta(preview.getchannel("A"), expected.getchannel("A")) == 0
    with Image.open(psd) as image:
        if count > 1:
            # Older Pillow PSD readers start on the merged preview at index 1.
            image.seek(2)
        for index, layer in enumerate(layers, 1):
            x, y = layer.x, layer.y
            bounds = (x, y, x + layer.pixels.width, y + layer.pixels.height)
            assert image.layers[index - 1][2] == bounds
            if count > 1:
                image.seek(index)
                assert max_delta(image.crop(bounds), layer.pixels) == 0, layer.name

    if shutil.which("identify") and shutil.which("convert"):
        info = subprocess.check_output(["identify", "-format", "%s %w %h %X %Y\n", str(psd)],
                                       text=True).splitlines()
        assert len(info) == count + 1
        for index, (layer, entry) in enumerate(zip(layers, info[1:]), 1):
            assert tuple(map(int, entry.split())) == (index, *layer.pixels.size, layer.x, layer.y)
        data = subprocess.check_output(["convert", f"{psd}[0]", "-depth", "8", "RGBA:-"])
        merged = Image.frombytes("RGBA", expected.size, data)
        assert max_delta(merged.getchannel("A"), expected.getchannel("A")) == 0
        assert max_delta(on_white(merged), on_white(expected)) <= 1
        print("ImageMagick verified PSD merged preview and all layer bounds")
    print(f"Matched {count} layers in both exports at {expected.width} × {expected.height}")


class ExchangeTest(unittest.TestCase):
    def test_export(self):
        with TemporaryDirectory() as directory:
            base = Path(directory)
            layers = base / "parts"
            layers.mkdir()
            canvas = (329, 81)
            rng = random.Random(87)
            for name, xy, wh, color in [
                ("010_Base", (33, 5), (270, 9), (60, 50, 20, 255)),
                ("020_Rose hair", (19, 4), (93, 7), (200, 120, 145, 124)),
                ("030_눈동자", (20, 8), (80, 26), (40, 240, 60, 255)),
                ("040_Empty", (0, 0), (1, 1), (0, 0, 0, 0)),
                ("050_Noise", (10, 1), (307, 79), None),
            ]:
                img = Image.new("RGBA", canvas)
                patch = (Image.new("RGBA", wh, color) if color else
                         Image.frombytes("RGBA", wh, rng.randbytes(4 * wh[0] * wh[1])))
                img.paste(patch, xy)
                img.save(layers / (name + ".png"))
            stem = base / "export" / "name.with.dots"
            psd, _ = exchange.export(layers, stem)
            self.assertIn("눈동자".encode("utf-16-be"), psd.read_bytes())
            verify(layers, stem)

    def test_invalid_inputs(self):
        with TemporaryDirectory() as directory:
            layers = Path(directory)
            with self.assertRaisesRegex(ValueError, "No PNGs"):
                exchange.read_stack(layers)
            Image.new("RGB", (5, 4)).save(layers / "001_RGB.png")
            with self.assertRaisesRegex(ValueError, "RGBA PNG"):
                exchange.read_stack(layers)
            Image.new("RGBA", (5, 4)).save(layers / "001_RGB.png")
            Image.new("RGBA", (7, 3)).save(layers / "002_Test.png")
            with self.assertRaisesRegex(ValueError, "expected"):
                exchange.read_stack(layers)


if __name__ == "__main__":
    if len(sys.argv) == 3:
        verify(Path(sys.argv[1]), Path(sys.argv[2]))
    else:
        unittest.main()
