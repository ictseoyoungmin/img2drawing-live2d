# Head turns

For projected native curves follow [Spatial Ink](spatial.md) first. Its pose keys, drawing setup, contact sampling, Canvas rendering and spatial.json checks supersede legacy WebGL instructions. Keep the shared drawing, motion and delivery conventions.

Start from the source and a neutral render. Watch the reference turn at the same input as the model. Screen angles in a 2D player are artistic controls. Use more views of the subject when available, especially for actual profiles. A stable triangle mesh alone does not establish likeness.

## Draw the hidden geometry

- Sketch the cranium, lower jaw pivot, brow, orbital rim, eye openings, base of the nose, corners of the mouth and the neck column. Estimate near and far silhouettes before rigging. Keep the scalp continuous behind the locks. Draw both ear interiors.
- On the face silhouette and its stroke, author matching absolute turnL and turnR paths. Preserve the chin seam. Shape the far cheek and long near jaw in the local artboard before projection. Fit the nose bridge, nostril, lip corners and neck shadow separately. Keep the neck shadow clipped to the neck. Draw highlights and plane changes driven by turnL/R or profileL/R. Inspect the ear and the skin under the chin on both sides.
- The eye with the same screen side as the turn is the far eye. Preserve the width of the near eye. Narrow the far aperture, sclera and lashes together. Use a separate drawing for changed silhouettes. Keep iris highlights within the opening. Inspect the beauty marks, brow tail and closed eyelid even at high yaw.

## Set the volume controls

Add a volume object to rig.json to enable the new projection. Keep legacy JSON untouched when repacking. Example initial values for a centered anime bust follow. Fit them to the actual subject. Begin with smaller yaw, then verify 15 and 25 degrees before testing 34. Keep bounds at or below 34 yaw and 17 pitch. Full side profiles require additional source views and a different model.

```json
{
  "yaw": 34, "pitch": 15, "roll": 7,
  "volume": {"chin": 102, "orbit": 89, "nose": 151, "mouth": 129, "squeeze": 0.405},
  "preview": "orbit"
}
```

- Horizontal displacement coefficients use a normalized half eye spacing of 116. Set the orbital centre travel first. Chin controls the central face relief in addition to the silhouette key. Keep the projected lip between nose and chin. Squeeze is the fractional loss of eye width on the far side at a 34 degree turn. All five fields are required. Review the result in the player.
- Tag ear layers with screen side L or R. For a side-specific bang use shell temple. For central flyaway tips over the brow use fringe. Use tuck for locks which should slide behind the ear and fall for the outer hair silhouette. Use these as layer properties in drawing.json. Temple, tuck and fall require valid root, tip and gain. Keep layers with no special response untagged. Never move an entire hair cap with a single ear tuft.
- Fit the guides and contact surfaces after the rotation. Inspect the contact offset as well as residuals. If a hidden strand pulls the outer silhouette into a bulge, change its binding. Track the attachment through reversal. Neckwear should stay coupled to the shoulders.
- Optional rig.probes maps nose, lip and chin to a pair [markId, pointIndex]. Count coordinate pairs from zero, including handles. Choose an anatomical endpoint. The marker should be on the corresponding nose, lip or face plate. Use profile as the face mask ID, eyeL and eyeR for apertures.

## Review motion

Run verify.py with --turn and a separate output directory. Inspect landmarks.json for projected horizontal control spans on both sides. Results use aperture control points at rest and exclude hair coverage. Inspect the actual images in parallel. Test the mouth open, eyelids closed, asymmetric gaze, a turn away from the viewer and the return to centre. Compare both directions with identical framing, roll and expression. Check the requested timestamps. Use movie.py --orbit for the first 8 s at 60 fps. The 회전 검사 mode in the player continues into a separate combined-angle study. A rig with preview set to orbit opens in that mode. Pointer tracking resumes in 자동 연기 and 직접 조작.
