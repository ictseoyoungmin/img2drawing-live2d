# Spatial Ink 1 · native projected curves

Use this workflow for original characters and major revisions. Work in fresh directories. Keep the unedited recipe, registration image, portable model and checkpoint. Recover an HTML model with portrait.py unpack. To migrate an exported JSON, add space.defaults() to doc["rig"]["space"] in a copy. Refit the old turn keys first. Keep volume for the legacy player only. When both exist, space takes precedence. Never assume another character's head shape.

## Editable group structure

Use two levels of editorial folders above the paint stack. Place a folder array such as ["얼굴","왼쪽 눈"] on every authored part. Inferred defaults come from owner, side and name. Declare specific folders on costume and multi-purpose parts. Left and right refer to the viewer. Keep the original stack index, mask ID, controller, socket and contact names intact. Put a translucent eyelash at the top of the stack and its corresponding eye in the same editorial folder. Never sort the composite by group. Check both the turned art and the area revealed when an occluder is hidden.

Older HTML can be unpacked and repacked with portrait.py. This migrates missing folders. The spatial editor exposes group cards, subfolders, thumbnails, number and name search, grouped visibility, group reassignment and a separate selection overlay. Click the same point to cycle through visible ink. Turn off handle editing before doing this. The editor saves folder paths and visibility in model JSON and editable HTML. Folder mute bits 1 and 2 encode ancestor and child mutes independently of the part hidden flag. The suppressed field is the effective folder mute. Static PSD and ORA preserve the original linear paint order. Do not conflate editorial grouping with transformations or physical parenting.

For a second subject, begin in an empty project and calibrate all anchors again. Read the reference, draw the full coverage, compile, compare, reopen from the checkpoint, and verify layer exchange and playback. Use the offline study to compare the source, path order, revealed boundaries, live turn and expression keys. It embeds the original for comparison, unlike the stand-alone player. Use a uniformly registered reference. Include the original only for the authorized audience.

## Build and inspect

Use the interpreters defined in drawing.md and motion.md. Add --chromium /absolute/path when required for study, movie and verify.

```bash
"$D" "$S/scripts/portrait.py" start reference.png art --name "Study"
"$D" "$S/scripts/space.py" enable art
# Fit art/rig.json and draw art/drawing.json. Build again after every structural pass.
"$D" "$S/scripts/portrait.py" build art pass01 --full
"$P" "$S/scripts/study.py" pass01/portrait.json views
"$P" "$S/scripts/verify.py" pass01/portrait.json orbit --turn
"$P" "$S/scripts/verify.py" pass01/portrait.json faces --showcase
"$P" "$S/scripts/verify.py" pass01/portrait.json acting
"$P" "$S/scripts/movie.py" pass01/portrait.json orbit.mp4 --orbit
"$D" "$S/scripts/space.py" sdk ink.mjs
"$P" "$S/scripts/test_drawer.py" pass01/portrait.json edit-check
"$D" "$S/scripts/atlas.py" pass01/portrait.json reference.png study.html
```

1. Use the registration artboard in drawing.md. Inspect visible shapes. Draw the full frontal plate, then the hidden reserves. Use explicit IDs. Place both brow axes, jaw hinge, visible chin and collar landmarks. Set cx, eyeSpan, eyes, chin, collar and brow for this subject. Fit limits only after inspecting turns. Maximum yaw 34, pitch 17, roll 14. These are artistic controls inferred from the art. Smaller subjects still require fitted anchors. Keep separate masks for sclera, mouth and neck.
2. Inspect views/construction.json by layer and mark. It stores the frontal control polygon including Bézier handles, inferred support depth and finite-difference normals, line/fill type, view keys and masks. Normals describe support slopes, including flat approximations, not measured facial anatomy. Pose files follow poses.json. Use --poses custom.json to specify an array of normalized controls, e.g. [{"yaw":0.4,"pitch":-0.3,"blinkL":1}]. A view is baked SVG plus editable static color JSON. A live model retains the original control bindings.
3. Before polishing the artwork, draw different near/far silhouettes at full and half travel. Avoid hiding the failure by reducing the limit. Compare both rotations, pitch, diagonal corners, and pose reversals. Keep the point of the chin, lips, and nose related but at different depths. Follow each side's visible ear and temple. Inspect the back hair, collar and jaw with the bangs hidden. Draw missing overlapping areas and occlusion accents explicitly. Add highlights, tear line, eyelids, oral interior, clothing, ornaments and fine hairs only on stable forms.
4. Inspect true runtime poses in addition to the static exchange renders. Check every combination relevant to the user. Use the transition and stress tests below. Edit the original curves or bindings, then re-export. Reopen the model, test edit/undo/save and check the browser and offline renderer agree. Give the user an editable HTML and a source model, evidence and measured limits. Keep user data out of the skill.

## Author controls

- The shell keys on layers are temple (forelock above the ear), fringe (centre), tuck and fall (side locks). For temple, tuck and fall supply root, tip and gain. Use the normalized canonical lengths set by space.py enable. One horizontal unit corresponds to eyeSpan/116 artboard pixels. Fit space.depth.orbit, skin, bridge, tip, lip, jaw, ear, nape, fringe, temple, lock, edge and tie. Positive Z faces the viewer. space.tieX is the signed side-tail attachment from centre. Supply a different binding for each distinct mount. The runtime uses ordered artwork, masks and opacity ramps. It cannot discover arbitrary layer swaps or recover a profile.
- On a layer use depths keyed by mark ID. A value is a list of signed depth offsets, one per point including handles. Keep a closed path's repeated endpoints equal. Use binding.offset for a whole-layer depth bias. For a static rigid accessory use binding.pin = [anchorX,anchorY,localTangentDegrees] and omit root. Use binding.mount = "tail" for a hair tie. Pins rotate as a local plane. Keep eye control iris or glint independent from the sclera. Both require a clip for each mark. Set space.eyes.radius, axis (iris inset), travel (gaze radians) and taper (far aperture). Override axis for an asymmetric iris with binding.axis.
- For each mark, keys may include west, westHalf, eastHalf, east, lift, drop, nw, ne, sw, se. Define ABSOLUTE projected paths in the artboard before whole-head translation, roll, physics and contact. Use identical commands and point order. The runtime fits residuals from the projected rest, uses cubic horizontal interpolation and adds corner corrections after both axes. Give the fill and line identical contours. Set space.seams = [["profile","outline",15]] to share the first 15 XY pairs when the paths actually match. Use the source when editing. Keep old turnL/R keys only as local pre-projection offsets. Avoid applying them twice. Driver names in drawing.md handle pose opacity.
- Use binding.rail = [[100,0,0],[470,-12,21],[840,0,0]] for smooth screen X offsets along increasing normalized Y, with full west and east values. Set binding.visibility = ["yaw",0.1,0.75] for a reveal, reverse the thresholds to hide. Use a driver for PSD reserves. Use pose snapshots for runtime-specific shading and visibility.
- Set space.materials by owner with frequency, damping and inertia, e.g. {"lock":{"frequency":1.05,"damping":1.32,"inertia":0.8}}. Override locally in binding. Tune chains with rest-length, anchor and gain, followed by contacts, pairs and surfaces from motion.md. The curve solver samples the unmasked filled outline at 6 px rest intervals with Bernstein weights. Use simple solid contact layers. The constraints are projected edge tests; they do not solve arbitrary 3D collisions. Check for silhouettes passing through clothing, missing bands or clamped 58 px corrections.

## Browser editing and verification

Choose 파츠 편집, layer, 작화 각도 and curve, then 제어점 편집. Move a point, or click a point and adjust its depth. Editing the front propagates a delta through that point's keys. Editing a turn creates an angle-specific target. A full key overrides depth at that pose. Judge depth at interpolated views. Structure lines show facial references and chain guides before edge correction. Free rotation tests settled dynamics. Use the undo buttons for curve, depth and inertia history. Save the model or HTML for animation. The pose button captures a static JSON. Use portrait.py import and --full for exchange. Restore all desired layers before saving.

Read spatial.json in each verification folder. Each run checks 960 time samples and 32 extreme combinations. Check nonfinite, badPaths, seam, maximum guide error rod, surface bands, offset peak, clear and stress residuals, pin length range and largest per-step movement in working pixels. Reopen on invalid coordinates, broken seams, missing expected bands, residuals above 1 px, or visible drift. Inspect poses.png, expressions.png, the encoded extremes and any reported timestamp. landmarks.json spans refer to control polygons before clipping. solveMs excludes raster and presentation. Time actual display separately. Device support, visual fidelity, and sustained performance need separate evidence.

## Browser module

Use an ES module in a browser with Canvas2D and structuredClone. Call createPortrait(canvas, validatedModel), then frame(fullNormalizedPose, dtSeconds). Use sample(seconds, 'turn' or 'expressions') for tests, pose(index) for presets or track(coefficients,head,dtSeconds) for external coefficients. Supply real elapsed time; large gaps clamp at 120 ms. No detector or network service is included. Use view([x,y,width,height]), reset(), construction(), points(markId), snapshot() and dispose(). Give each instance a separate canvas. Use framerate and resolution appropriate to the target device. Keep the application loop outside the module.

## Preserve attachment and gaze across revisions

Keep an untouched comparison model. Render old and new at matching physical yaw, camera, expression, settled physics and eye target. Do a second pass with dynamics. Include the entire turn and the return trip. Check the hair part, tip, pins, ear root, nape, bow and neck on both light and dark backgrounds. Inspect connected components of the actual alpha layer and review the corresponding curves. A detached glint needs a clip to its own painted surface. Avoid dimming an entire ear or crossing its helix to hide a gap.

For a root locked to an authored head contour, set binding.socket to e.g. {"parent":"Head","curve":"profile","at":[0,1,0.25],"side":-1,"near":2,"far":-65,"compress":0.2}. Use a stationary parent without a socket. The first point index, direction ±1 and cubic parameter select a point on the final view-corrected contour. Positive near/far values shift outward on that side, in working pixels. Move the remote ear behind the face and preserve overlap at the lobe. For a material point use {"parent":"Hair","at":[710,320],"rigid":true} with the same XY on binding.pin. On loose locks set band to four increasing rest Y values for engage, hold, hold and release. Omit band to follow at all heights. hold in [0,1] suppresses flex while attached. Parent material points follow the layer motion. Use the curve option for view-keyed landmarks. Keep contact correction away from fixed roots.

Use space.eyes.focus=true for independent glances, far-eye travel compensation and lid follow. Launch with rig.preview="acting" for performance. The orbit accepts pointer gaze while retaining the head motion. Test pointer and both editor gaze controls independently. Check gaze.xRange and yRange against the aperture, both timeline intervals, and mountError in spatial.json. Center the head and confirm the pupils move inside the masks. A nonzero channel alone is insufficient. Check the through-hair view with the following extra command, substituting the two clipped pupil fill IDs and actual lash layer names.

```bash
"$P" "$S/scripts/occlusion.py" pass01/portrait.json visibility.json --pupils pupilL pupilR --lids "L Lashes" "R Lashes"
```

The test estimates open-eye visibility in the eight-second orbit using aperture masks and filled silhouettes. It ignores fine strokes, translucent solids and clipped detailing, and counts ramps as solid. Inspect the minimum frames visually. Adjust the comb direction, tip shapes or projected gaze travel if an unintended occlusion steals the pupil. Verify automatic, pointer, pose editing, saved HTML and standalone player controls before delivery.

### Group and drawing API

The player exposes Portrait.hierarchy(). The SDK exposes hierarchy(), showFolder([group,subgroup],on), showFolder([group],on) and pathLimit(integerOrNull). Call frame after changes. A path limit restricts rendering only. It leaves the full drawing and snapshot intact. Use replay.py with the checkpoint for the action record. Check test_drawer.py on the packed model and validate contact and pupil visibility after edits.

## Projected hair v3

New spatial rigs use this model. For an older rig keep an untouched baseline and set rig.space.hair to {"version":3,"radius":342,"apex":134,"back":-112}. These lengths share the normalized head coordinates of the depth table. Use a distinct negative depth.tie for the rear attachment. Measure root and tip, then fit the crown silhouette, temples, bang overlap, ear tresses and rear knot separately. The drawn outer contour is an envelope. The parting and interior locks rotate on a curved surface.

For rooted locks and wisps binding.arc contains signed guide depth (positive towards viewer), radial turn fraction [0,1], and free projection fraction [0,1] within the socket. Enter negative depth on hair behind the head. Tune left and right poses separately using the socket and turn keys. Set binding.slide in [0,1] only for a lock that can pass in front of or behind the collar. Use 0 for a hard stop. Name the parent lock in binding.follows for trim that shares its contact displacement. Check the drawn curves at contact and the original attachment under pitch. Preserve explicit settings across export.

Inspect paused poses at yaw 0, ±0.5, ±1 with both pitch signs before changing spring settings. Compare signed tip motion and tangent rotation to the root and face. Inspect for unintended cancellation or drift in either direction, intersections, floating clips and occluded pupils. Then test reversals and recovery at 30, 60 and 120 Hz. Guide acceleration, cross-section bending and contact operate after projection. A stationary extreme needs geometric correction before damping changes. Keep both the neutral pixel comparison and motion film.


## Material and expression controls

See [production checks](release.md) for the new binding fields. Keep hair version 2 on old projects until a deliberate comparison is complete. Version 3 sets a distinct inertia, forcing frequency, damping and wind coupling on each strand. Width resolution happens when guides are rebuilt. The contact solver uses inverse relative mass for pair constraints. A smoothed positive part in the collar solve reduces snapping near contact while preserving the hard minimum. Use the stroke history to recover an earlier version if a rig change affects likeness.

In the ES module, compose([[1,0.65],[3,0.35]],{open:0.42,gazeX:-0.3}) returns a pose. The first argument is an array of [preset index, weight] pairs. Weights over one in total are normalized. The second argument replaces requested channels. Pass that pose to frame(pose, secondsSinceLastFrame). Explicit coefficients and offline audio response are separate from tracking hardware.
