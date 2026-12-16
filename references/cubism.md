# Cubism handoff

Use this route for native Cubism files. Keep the editable img2drawing portrait and complete web source separately. A conversion bakes a second rig. Its deformation, masks, expressions and physics need their own review. This workflow does not install an SDK or redistribute any third-party runtime.

1. Start with a verified portrait.json. Write a plan.json object keyed by pose. Each pose has a stack of [semantic name, ordered source layer names] pairs and optional weights, visible and unclip fields. Preserve back-to-front order within each group. Names in the PSD must be unique. Use the character's anatomical L for screen right, R for screen left. Separate lashes, brows, white, complete iris with highlights, head, ears, body, neck, garment, loose hair and accessories. Group tiny marks attached to the same surface. Example fragment for the screen-left eye and a mouth follows. Adapt every name to the drawing. Add the other eye and all remaining groups.

```json
{
  "rest":{"stack":[["Face",["Head"]],["Eyebrow R",["Left brow"]],["Eye White R",["Left white"]]]},
  "disc":{"unclip":true,"stack":[["Iris R",["Left iris","Left pupil","Left glint"]]]},
  "line":{"stack":[["Eyelash R",["Left lashes"]],["Mouth Close",["Lip line","Lower lip"]]]},
  "shut":{"visible":false,"weights":{"blink":1},"stack":[["Eye Close R",["Left lashes"]]]},
  "open":{"visible":false,"weights":{"parted":0.3,"grin":0.7},"stack":[["Mouth Open",["Cavity","Tongue","Teeth","Lip line","Lower lip"]]]}
}
```

2. Unclip removes eyeL, eyeR and oral masks for an entire group. Never unclip a mouth with teeth and tongue. The PSD contains all switch shapes. Visible controls only the flattened reference preview. Treat it as a rigging input, not as presentation art. Dynamic shading needs corresponding target parameters. A tear highlight needs a dedicated drawable and parameter to remain separately animated.
3. Use a trusted, installed [PSD2Live](https://github.com/tsunehimatoi/psd2live) CLI. A tested setup used the full Linux x64 distribution of 3.15.0. For a missing algorithm runtime on the headless distribution use the complete desktop distribution with CLI options. Preserve the export log. The example uses D for Python with Pycairo, S for this skill and PSD2LIVE for the converter executable. Use fresh directories.

```bash
"$D" "$S/scripts/cubism.py" psd final/portrait.json plan.json Portrait.psd
"$PSD2LIVE" --input Portrait.psd --output converted --lang en --mesh-spacing 40 --no-see-through --head-strength 0.8
"$D" "$S/scripts/cubism.py" check converted/Portrait.model3.json
"$D" "$S/scripts/cubism.py" expressions converted/Portrait.model3.json Runtime
"$D" "$S/scripts/cubism.py" check Runtime/Portrait.model3.json
```

4. The expressions command is for the standard PSD2Live parameter set. It writes an independent runtime with twelve expressions. Check IDs and parameter directions in the target model. Review rotations and blinks in Cubism Core or a compatible viewer with real textures, masks, drawable order and opacity. Check the closed mouth for unmasked teeth, floating tongues and duplicate lashes. Inspect every expression plus the closed and open mouth. Fix the source plan and rebuild for grouping errors. Check the repeatable core pose against the drawing. A check command tests referenced paths, JSON and binary signatures only. Record runtime and Editor checks separately. When source conversion tools are unavailable, deliver a validated interchange PSD and describe the missing step.
5. Keep the Runtime directory intact. Deliver the editable .cmo3, optional .can3 and original PSD with the model. Preserve warnings and note any Editor checks that remain open. When comparing to other tools, record source, viewpoint, input motion and viewer, and only make a quality ranking with matching evidence.
