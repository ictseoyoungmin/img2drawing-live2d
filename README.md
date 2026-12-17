<div align="center">

# <img src="assets/icon.svg" width="40" height="40" align="center" alt=""> img2drawing-live2d

**Draw editable 2.5D characters with an agent. Direct their performance in the browser.**

[![Software Apache 2.0](https://img.shields.io/badge/code-Apache--2.0-24567A)](LICENSE) [![Docs CC BY 4.0](https://img.shields.io/badge/docs-CC_BY_4.0-356D64)](NOTICE.md) [![Noncommercial example characters](https://img.shields.io/badge/characters-noncommercial-92415E)](ASSET-LICENSE.md) [![Python 3.10 and newer](https://img.shields.io/badge/Python-3.10%2B-45546A)](requirements.txt)

**[Live gallery](https://ictseoyoungmin.github.io/img2drawing-live2d/?lang=en)** · [Get the skill](https://ictseoyoungmin.github.io/img2drawing-live2d/downloads/img2drawing-live2d.zip) · [Agent examples](#prompts) · [Licensing](#licenses) · [한국어](README.ko.md)

</div>

| **[Solene ↗](https://ictseoyoungmin.github.io/img2drawing-live2d/players/Solene.html?lang=en)** | **[Yura ↗](https://ictseoyoungmin.github.io/img2drawing-live2d/players/Yura.html?lang=en)** | **[Rin ↗](https://ictseoyoungmin.github.io/img2drawing-live2d/players/Rin.html?lang=en)** |
|:---:|:---:|:---:|
| [![Solene · acting preview](docs/media/Solene-acting.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/?portrait=Solene&lang=en) | [![Yura · acting preview](docs/media/Yura-acting.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/?portrait=Yura&lang=en) | [![Rin · acting preview](docs/media/Rin-acting.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/?portrait=Rin&lang=en) |
| [▶ Acting](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-acting.mp4) · [Drawing](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-replay.mp4) · [Turn](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-turn.mp4) | [▶ Acting](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-acting.mp4) · [Drawing](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-replay.mp4) · [Turn](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-turn.mp4) | [▶ Acting](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-acting.mp4) · [Drawing](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-replay.mp4) · [Turn](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-turn.mp4) |

Click a portrait to play with gaze and expressions. **Acting** opens the full 16-second performance. **Drawing** replays two recorded actions per frame. **Turn** shows the silhouette at 60 fps with a fixed camera.

Spatial Ink stores each eyelid, curl and hidden shape as editable curves. The same paths drive the standalone HTML editor, 12 expression presets and layered exports. The examples use GPT-generated references supplied by the maintainer. **[Commercial use of these characters is prohibited.](ASSET-LICENSE.md)**

## Open the studio

Pick a character in the [gallery](https://ictseoyoungmin.github.io/img2drawing-live2d/?lang=en) and choose **Open studio**. Choose **Save HTML** to work offline. Toggle English or Korean, try the twelve expression presets, move the pointer, or play a local audio file. Choose **Edit parts** and click the artwork to find a layer. Repeat the click to cycle through overlapping ink. Changes live in the tab until you save a new HTML or JSON.

[![Selecting a lash, comparing head angles and adjusting a strand](docs/media/Studio.gif)](docs/media/Studio.mp4)

Try Yura’s **L Pendant lock**. Inspect its three key views, move an anchor, compare the strand types and run the swing test. Undo and redo work across layer changes. Groups organize the drawer without reordering mask dependencies or the paint stack.

<a id="prompts"></a>

## Try it with an agent

Extract the [skill ZIP](https://ictseoyoungmin.github.io/img2drawing-live2d/downloads/img2drawing-live2d.zip) into your agent’s skills directory and reload the skills list. Install the [drawing dependencies](#install-and-make-a-portrait). Attach your own illustration and select the skill using the mention syntax your client supports.

**Draw a new character**

~~~text
@img2drawing-live2d Draw the attached character as editable vector parts.
Reconstruct the ears and crown behind the fringe. Check both 34° turns.
Export an offline HTML player, model JSON and a two-action drawing replay.
~~~

**Polish a performance**

~~~text
@img2drawing-live2d Reopen my attached player HTML. Keep the frontal drawing.
Let the eyes lead the head, then ease into a smile and a wink.
Give wisps and heavy locks different inertia. Check the collar during reversals.
Save a new HTML and render an acting MP4.
~~~

## Drawing timelapses

Watch the final layer stack take shape, two actions per frame from setup to the last stroke. Click a GIF for the full-size MP4. Replays show the finished drawing sequence and omit discarded drafts.

| Solene | Yura | Rin |
|:---:|:---:|:---:|
| [![Solene · Drawing timelapses](docs/media/Solene-replay.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Solene-replay.mp4) | [![Yura · Drawing timelapses](docs/media/Yura-replay.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Yura-replay.mp4) | [![Rin · Drawing timelapses](docs/media/Rin-replay.gif)](https://ictseoyoungmin.github.io/img2drawing-live2d/media/Rin-replay.mp4) |
| 1,048 actions | 606 actions | 717 actions |

## Redraw Solene from an empty canvas

Run `python tools/draw_solene.py out/solene --full --replay` in the Cairo environment. The [authored commands](examples/solene/) generate the complete witch portrait and compare every layer, key and binding to the release JSON. This example needs no input photograph. It writes a white registration sheet, then builds an editable player, layered PSD, OpenRaster document and two-action film. A new design still needs its own drawing.

| Model | Layers | Vector paths | Motion guides | Replay frames |
|---|---:|---:|---:|---:|
| Solene | 134 | 914 | 38 | 525 |
| Yura | 118 | 488 | 31 | 304 |
| Rin | 92 | 625 | 35 | 360 |

## The back of the head

[![RC4 and 1.0 on matched poses, first Yura and then Rin](docs/media/rear-volume.gif)](docs/media/rear-volume.mp4)

Each earlier portrait gained seven layers behind the crown. At ±34° the opaque head-region area increased by 6.8–6.9% for Yura and 9.1–9.9% for Rin. Frontal silhouette intersection over union stayed above 99.7%. This measures the projected region including the face. [Method and samples](tests/results/rear-volume.json) · [Full-size comparison](docs/media/rear-volume.png)

Solene uses a tilted rest basis, a shared hat plane and a fingertip target. Her arm follows the brim through a compliant two-link solve. Hair, fabric and charms have different dynamics. Guide angles are integrated at 120 Hz. Masks, Bézier paths and selected contact witnesses are evaluated in the projected pose.

## Install and make a portrait

Clone this repository. For an agent that reads a directory containing SKILL.md, place the compact folder in its skills directory and reload its skill list. The archive includes the drawing runtime. Example films stay in the repository.

~~~bash
git clone https://github.com/ictseoyoungmin/img2drawing-live2d.git
cd img2drawing-live2d
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m playwright install chromium
python tools/bundle.py dist/img2drawing-live2d.zip
~~~

Use Python 3.10+ with Cairo development headers, FFmpeg and FFprobe available. On Windows use the appropriate virtual environment activation script or WSL. The standalone HTML files need none of these dependencies. If Playwright and Pycairo are in separate environments, use the browser Python for tests and movies, the Cairo Python for drawing and replays.

~~~bash
python scripts/portrait.py start reference.png work --name Mira
python scripts/space.py enable work
# Measure the reference, set work/rig.json and author paths in work/drawing.json.
python scripts/portrait.py build work out/mira --full
python scripts/replay.py out/mira out/history --subject work/subject.png --step 2
python scripts/verify.py out/mira/portrait.json out/turn --turn
python scripts/movie.py out/mira/portrait.json out/orbit.mp4 --orbit
~~~

[Drawing format](references/drawing.md) · [Rigging and projection](references/spatial.md) · [Production checks](references/release.md) · [Animation and export](references/motion.md)

To try a complete model immediately, run `python scripts/portrait.py pack examples/Solene.json Solene.html`. To recover an edited project, run `python scripts/portrait.py unpack saved.html edited.json`. For layered PSD and OpenRaster export use `import` with a registered subject and `--full`. Static exchange files represent an inspectable pose. Keep the model JSON and checkpoint for motion.

## Embed a player

Run `python -m http.server 8000` from the repository root and use the module from a same-origin page containing a canvas. The host supplies elapsed time in seconds.

~~~js
import {createPortrait} from './sdk/ink.mjs'
const model = await (await fetch('./examples/Yura.json')).json()
const player = createPortrait(document.querySelector('canvas'), model)
let last = performance.now()
function draw(now) {
  const acting = player.sample(now / 1000)
  player.frame(acting, (now - last) / 1000)
  last = now
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
~~~

Use `player.compose([[1,.65],[3,.35]], {gazeX:.25, open:.4})` for weighted presets and explicit overrides. Use `track(signals, head, dt)` with your own detector. No camera detector is bundled. Local audio drives mouth controls through amplitude and spectral bands.

## Verify and publish

~~~bash
python tools/build.py --check
python tests/runtime.py
python tests/release.py
python tools/bundle.py --check docs/downloads/img2drawing-live2d.zip
python tools/test_gallery.py docs
python tests/independent/review.py out/review docs/players/*.html --edit --temporal
~~~

Use `python tools/build.py` to refresh HTML and the ES module from the three JSON files. Render the films separately after a model change. Run `python tools/render_gallery.py docs` to refresh posters and GIFs. After changing skill files, build a fresh archive with the install command and replace `docs/downloads/img2drawing-live2d.zip`. Serve the static `docs/` directory at the project path. [Independent review protocol](tests/independent/README.md) · [Change log](CHANGELOG.md)

Spatial Ink renders 2.5D curves in Canvas 2D. The ±34° range is fitted to the examples. Rear artwork, turns and contacts require per-character authoring. The solver checks selected points and does not provide complete 3D collision detection. Strong reversals can still produce a short acceleration where a lock reaches the collar. Extreme diagonal gaze can partially cover the pupil. The HTML and ES module do not export Cubism binaries. See [optional external handoff](references/cubism.md) and [credits and scope](NOTICE.md).

<a id="licenses"></a>

## Licensing

| Material | Terms |
|---|---|
| Engine, editor, SDK, skill and general-purpose code | [Apache-2.0](LICENSE) · commercial use permitted under its terms |
| Documentation prose | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · credit the project, link the license and note changes |
| Solene, Yura and Rin | [Example character terms](ASSET-LICENSE.md) · **commercial use prohibited**, including model data, character drawing instructions, embedded artwork and media |

You can use the engine commercially with your own independent characters. Replacing a character’s colors or exporting it to a different format does not remove the sample restrictions. [Attribution and scope](NOTICE.md) · [Skill instructions](SKILL.md) · [Test reports](tests/results/)
