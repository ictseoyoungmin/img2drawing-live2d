# Release checks · 1.0.0

These checks ran against the three packaged examples. The independent report records a SHA-256 for each exact standalone HTML. Render time numbers depend on the test computer and concurrent work.

| Model | Layers | Paths | Guides | Lowest pupil fraction in 135 sampled open-eye poses | Two-action replay |
|---|---:|---:|---:|---:|---:|
| [Rin](Rin.json) | 92 | 625 | 35 | 69.35% | 360 frames |
| [Solene](Solene.json) | 134 | 914 | 38 | 87.05% | 525 frames |
| [Yura](Yura.json) | 118 | 488 | 31 | 81.64% | 304 frames |

- [Independent checks](independent.json) and [method](../independent/README.md) cover 5,049 temporal evaluations, the gaze sweep, three closed-eye poses per model, 225 hand and brim poses and an editor save and reopen cycle. The estimated pupil fraction is the visible share of painted pupil area. Extreme diagonals can be more occluded than the regular orbit.
- The built-in checks exercise 992 frames per model per mode across three modes. These 8,928 samples include synthetic extremes. They are separate from the independent checks.
- [Runtime checks](runtime.json) compare dynamic coordinates with the same input and zero elapsed time. The largest control-point displacement is recorded per guide. A curve handle can be outside its painted silhouette.
- [Crown comparison](rear-volume.json) uses a fixed threshold and identical view rectangles. It includes the face and is a screen-area measurement.
- All nine model MP4s decode to 4,069 frames in total. The two editor and revision-comparison feature clips are separate. The gallery is tested at viewport widths of 320, 390, 769 and 1,440 CSS pixels in Chromium. No physical device speed or production tracking performance is implied.
