# secmgr videos

Launch video for secmgr, rendered frame by frame in Node with skia-canvas and encoded with ffmpeg. The soundtrack and every sound effect are synthesized in `launch/music.mjs`, timed from the same cues the scenes use.

```sh
cd videos
pnpm install
pnpm build
```

`pnpm build` writes `launch/out/music.wav` and `launch/out/secmgr-launch.mp4` (1920 by 1080, 60 fps, H.264 and AAC, -14 LUFS).

| Command | What it does |
| --- | --- |
| `pnpm music` | Synthesizes the soundtrack |
| `pnpm render` | Renders the full video and muxes the soundtrack |
| `pnpm mux` | Swaps a new soundtrack into the last render without re-rendering frames |
| `node launch/render.mjs 18 26` | Renders a preview of 18s to 26s |
| `node launch/frame.mjs 20.5` | Writes one frame to `launch/out/frames` |
| `node launch/frame.mjs sheet 14 22 16` | Writes a contact sheet of 16 frames from 14s to 22s |

Scenes live in `launch/scenes`, one file per beat of the story, registered with their transitions in `launch/scenes/index.mjs`. Requires ffmpeg on the PATH.
