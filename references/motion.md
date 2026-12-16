# Rig, verify and deliver

For projected native curves follow [Spatial Ink](spatial.md) first. Its pose keys, drawing setup, contact sampling, Canvas rendering and spatial.json checks supersede legacy WebGL instructions. Keep the shared drawing, motion and delivery conventions.

Define root=[x,y], tip=[x,y], gain=0.8 on each flexible layer. Place the root under a locked overlap. Keep metal and skull attachments rigid. Choose endpoints inside the visible strand. Review the motion arc at the root, middle and tip, including the recovery after reversal. Keep eye motion ahead of the skull, relax gaze as it catches up, time both eyelids separately, and align lip opening with jaw and chin.

Set yaw, pitch and roll in rig.json as positive limits in degrees. Start near 13, 7 and 6. Use contact constraints for hanging guides attached to the skull. In contacts each row is [name, sign, fraction, wallX, garmentY]. The fraction from 0 exclusive to 1 selects a sample along the root to tip line. Sign -1 keeps its projected X left of a moving collar boundary, +1 keeps it right. Use pairs rows [leftName,rightName,minEndSeparation] for adjacent tips. Set a feasible gap in canvas pixels. Do not constrain crossings the design requires. Each 120 Hz step projects angular corrections into three bend angles. This approximates lateral clearance at selected samples only. It cannot guarantee surface collisions or handle arbitrary side views.

The full build saves isolated expression accents under accents when authored. Use a fresh destination for each output. Import takes a portable JSON and records it as a fresh session. Resume needs the original subject. Pack rebuilds the player from a JSON without the image or recipe. Use the Playwright Python executable P and add --chromium /absolute/path/to/chromium to verify.py or movie.py when needed.

```bash
"$D" "$S/scripts/portrait.py" import edited.json edited --subject reference.png --full
"$D" "$S/scripts/portrait.py" resume final/session.checkpoint.json reopened --subject reference.png
"$D" "$S/scripts/portrait.py" pack final/portrait.json offline.html
"$D" "$S/scripts/replay.py" final provenance --subject reference.png --step 2 --format mp4
"$D" "$S/scripts/test_exchange.py" final/layers final/parts
"$P" "$S/scripts/verify.py" final/portrait.json final/proof
"$P" "$S/scripts/movie.py" final/portrait.json turn.mp4 --orbit
"$P" "$S/scripts/movie.py" final/portrait.json acting.mp4
```

Render the complete all-visible checkpoint to replay.mp4 and include replay.json. Default to exactly two actions per frame, including setup, starting at zero, and append the last action if odd. The checkpoint replay checks the final drawing pixels before encoding. Use --format gif if requested. Verify decoded frame count against image_actions. Compare reopened/rest.png with the original. Check proof/mesh.json for minimum signed area ratio, inversions, contact corrections and residuals. Negative or nonfinite areas require correction. Check proof/poses.png for facial likeness, half-blinks, iris containment, jaw and neck, clasp drift, contour gaps and collar overlap. Correct geometry and motion where the failure originates. Render a fixed-camera 8 s 60 fps orbit or a 16 s acting test. Inspect encoded video frames, especially fast reversals, blink onset and transitions. Distinguish generated test sequences from measured device performance.

The browser exports edited JSON and HTML. Local audio files drive amplitude and spectral mouth controls only. Pointer, expression presets and external Portrait.set or Portrait.track coefficients are supported. The player adds no camera detector. Projected curves use Canvas 2D. Legacy volume projects use WebGL and their optional Canvas fallback. Keep film, stage, paint, edit, motion and mesh templates in assets/player together. Only customize templates in project-local copies. Limit performance claims to tested devices and movements.

## Contact surfaces and expression review

After tuning the pendulums, configure rig.surfaces with rows [movingName, obstacleName, side, yStart, yEnd, clearance]. Use separately rendered static plates. The moving plate needs a root and tip. Select -1 when the moving lock lies left of the obstacle and +1 for right. Select an interval of shared artwork, away from the root. Constrain only contacts where lateral crossing is undesirable. At 5 px intervals, opposite painted alpha edges bind to their actual mesh triangles. Four projection passes preserve rest overlaps and smooth horizontal offsets over adjacent rows. Displacements are limited to 54 px per layer row. Inspect proof/mesh.json surface.bands, peak, after, stress and offset. Zero bands with configured pairs means the intended edges did not match. Revisit the drawing or constraints for large residuals, offsets or kinks. This tests projected boundaries in shared rest coordinates. It is not a volumetric collision solver.

The 표정 순회 control plays the twelve-pose showcase. Use Portrait.expressions and Portrait.select(i) with indices 0 through 11, or keys 1 through 9, 0, - and =. In order the moods are neutral, smile, laugh, surprise, shy, pout, wink, sleepy, worried, angry, tearful and skeptical. Set asym for independent brow lift and worry for inner brow tilt, each signed. Paint separate highlights with driver tear on each eye, and pose-specific nose or rim detail with profileL and profileR. Give both the jaw fill and contour matching turnL and turnR absolute paths. Classic rigs support up to 25 degrees per side. For larger turns and portrait depth, follow [volume](volume.md).

Use portrait.py unpack saved.html recovered.json to recover the embedded vector data without running the received page. Repack with the current templates. Preserve user customizations in a separate working copy. Use the editor expression menu to inspect each face while turning the head. Verify edited files reopen.

Run verify.py again with a separate output directory and --showcase to sample the expression transitions. Inspect expressions.png, poses.png and mesh.json. Use movie.py with --showcase for the matching 16-second movie. Use Pillow 13 for test_exchange.py when older Pillow reports invalid PSD channels. Keep checking the actual layers.
