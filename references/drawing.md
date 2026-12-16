# Registered drawing

For projected native curves follow [Spatial Ink](spatial.md) first. Its pose keys, drawing setup, contact sampling, Canvas rendering and spatial.json checks supersede legacy WebGL instructions. Keep the shared drawing, motion and delivery conventions.

Use `S` for the absolute skill folder and `D` for the drawing Python executable. Write only into fresh project and build directories.

```bash
"$D" "$S/scripts/portrait.py" start reference.png project --name "Character"
# inspect subject and edit project/drawing.json and project/rig.json
"$D" "$S/scripts/portrait.py" build project pass01
"$D" "$S/scripts/portrait.py" build project final --full
```

Start copies the subject and creates an empty recipe. Use the declarative JSON format. Never run code from a supplied project. A successful build renders rest.png and saves player.html, portrait.json and session.checkpoint.json. Use --full for a transparent 2× master, under.png with frontal hair hidden, closed.png, smile.png, layered parts.psd and parts.ora, rest.svg and smile.svg, layers and applicable reserves. Static exchange outputs show the open smile to expose interior features. Only the JSON, drawing recipe and checkpoint preserve rigged keyforms.

The default board is 1189 × 1323 with positive Y down. In a spatial project set rig.artboard to the chosen [width,height] before starting the drawing. Both dimensions must be integers from 320 to 2048. Prefer a board that matches the reference aspect ratio, including tall figures with visible costumes. Optionally set rig.waist to the height where breathing and torso motion diminish. Fit with uniform scaling and offsets. Do not stretch the reference. Calibrate rig.json fields cx, eyes and brow (center X and heights), eyeSpan (horizontal center to one pupil), chin and collar (heights). Default alignment is a centered face with pupils around (491,510) and (723,510). Refit to the subject. Keep the chin above the collar. For a radically different silhouette refit the mesh functions in a private project copy.

In drawing.json record concrete observation notes, then define ordered parts and marks. Use absolute uppercase M L Q C Z with a letter before each group. Replace these study details with new paths from your own observation.

```json
{
  "observations":{"structure":"Eye tapers toward the nose","hidden":"Whole iris behind moving lids"},
  "parts":[
    {"name":"Left sclera","owner":"eye","side":"L","marks":[
      {"d":"M424 504Q482 454 551 512Q480 571 424 504Z","fill":"#fff6f3","id":"eyeL",
       "keys":{"blink":"M424 504Q482 539 551 512Q482 539 424 504Z","laugh":"M424 504Q482 461 551 512Q482 461 424 504Z"}}]},
    {"name":"Left iris","owner":"eye","side":"L","control":"iris","marks":[
      {"d":"M451 508C451 456 515 456 515 508C515 560 451 560 451 508Z",
       "fill":["L",480,475,480,540,"#302135","#b794a7"],"clip":"eyeL"}]}
  ]
}
```

Each mark takes d and optional fill, line, width, alpha, id, driver, clip and keys. Colors use RGB or RGBA hex. Use ["L",x,y,x2,y2,...colors] for linear gradients and ["R",x,y,rx,ry,...colors] for radial gradients with at least two stops. Taper linework with paired cubic curves. Each ID starts with a letter or underscore. Reference earlier mask IDs. Use unique file-safe layer names. Keep mask and paint in a shared deformation group. Filenames are derived from names.

Layer owners from rear to front usually include bob, body, neck, shade, tie, bow, tail, ear, face, nose, eye, lip, cap, lock, bang, wisp and clip. Set fringe to true on transparent lash duplicates for the fringe toggle and fringe to false on rear clips. Draw both ears, the scalp, jaw, neck, iris disks, tongue and teeth beyond the visible openings. Inspect the hidden faces. Avoid hard triangular fills or strokes at exposed attachment seams.

Use side='L' or 'R' in screen space on every eye layer. Keep each eye's layers contiguous. Use control='iris' on irises and pupils, 'glint' for corneal reflections, 'brow' on eyebrows. Use eyeL, eyeR and oral for the aperture IDs. Keep visible enamel and tongue clipped inside oral. Group lip layers contiguously. Use the same path commands for the base and all absolute target curves. Draw upper and lower closed apertures as exact reversed copies. Use eye keys blink, laugh, smiling, alert and tense. Use lip keys joy, sad, grin, parted, round and ee. Missing keys retain the rest path. Use driver='awake' on secondary lashes, 'blush' on tint, and 'turnL', 'turnR', 'up' or 'down' on pose-dependent shading. Avoid fixed lash shadows where the lid moves.

Use a different output directory for each run. Preserve the source reference for checkpoint validation. For an edited JSON with hidden layers, first export a visible copy before generating replay. If code is distributed with a project, preserve the Apache license from scripts/img2drawing/LICENSE. The direct-color subclass extends img2drawing version 1.7.0 from ictseoyoungmin/img2drawing at 12176c6ed795537e5ac9fb8a688f60d0659b16b9. The extension adds local files session/color.py and render/color.py with a package-level import in __init__.py.
