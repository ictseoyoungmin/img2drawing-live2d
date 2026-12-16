# Offline review of the published players

Run in an environment with Python 3.10+, Pillow, Playwright and Chromium. This test opens the supplied HTML in an offline browser context. It never uploads files. The model SHA-256 is taken directly from the HTML under test. The commands below assume this directory is the working directory and PLAYERS points at the built HTML files. Use a fresh output directory for each run.

```bash
python review.py results "$PLAYERS"/{Rin,Yura,Solene}.html --edit --temporal
python summarize.py results summary.json
```

If Playwright does not have its own Chromium, pass `--chromium /path/to/chromium` to the first command. An individual file can be checked separately. Include both switches to produce a complete report. Portable tests assume the selected model has a dynamic lock, a pair of clipped pupils and a v3 spatial rig. No drawing checkpoint or original reference image is needed.

## What the checks mean

- **Sight**. Sweep five yaw, three pitch and nine gaze combinations, producing 135 open-eye poses and 270 pupil observations per model. Guards estimate visible pupil alpha after aperture clipping and painted foreground locks, head accessories and lash fills. The calculation uses a supersampled local canvas and the resolved stack order. It ignores highlight dots, outlines and incidental shading. The worst fraction is an inspection cue. Hair and eyelids can naturally cover part of the pupil. Three fully closed poses test pupil leakage. Positive travel is measured between opposite target settings with a stationary head.
- **Motion**. After two seconds of warm-up, inspect all path endpoints of visible hair, head, ear, accessory and neck layers. Run the eight-second orbit, sixteen-second performance and four-second synthetic turn at 60 Hz, including the final sample of each. This gives 481 + 961 + 241 = 1,683 evaluations. The second difference is measured in artboard pixels per frame squared. The six-second window spans 5.8 to 6.2 seconds. The stress schedule drives full yaw, 83% pitch, 78% roll and 52% lean with different periods. Compare 30 and 120 Hz against the 60 Hz result on 121 common timestamps. No frame-rate or device benchmark is implied.
- **Contact**. The independent run reads residuals from the player alongside direct endpoint and raster measurements. These residuals describe authored constraint samples. A zero value gives no guarantee about arbitrary layer intersections. On the witch, test 225 combinations of five yaw, three pitch, five roll and three lean settings. Check the projected finger-to-brim anchor, point containment in both deformed curves, local 128 × 128 overlap and elbow-to-wrist and elbow-to-shoulder lengths.
- **Editor**. Exercise layer locking with attempted changes, opacity, inertia, material type, undo and redo across selection changes, three key previews, HTML export and reopen, English and Korean, and layout at 390 CSS pixels. The quick smoke test does not simulate a physical touchscreen.

## Interpreting the stress test

Rin can show a short acceleration of the left side lock near 1.88 seconds in the synthetic reversal. The contact constraint engages as the side lock passes the neighboring hair above the collar. A close review of the rendered frames from 1.70 to 2.10 seconds showed an intact taper and no detached tip. The measured acceleration is included for regression tracking. Inspect the renders again after changes to the collar, hair sockets or guide length.
