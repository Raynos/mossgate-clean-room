# Cel Adventure performance

Measurements on December 5, 2026 used Chrome 157.0.8103.79 animation-frame timestamps on a 60 Hz display. Both builds use their default look and automatic quality tier. The dynamic resolution and grass governor runs normally.

- Desktop uses headed Google Chrome on an Apple M5 Pro with macOS 27.0 and a 20-core GPU. The viewport is 1440 × 900 CSS pixels at DPR 1 and quality is High.
- Phone emulation uses the same Mac Chrome and ANGLE Metal renderer. Chrome emulates a 402 × 874 CSS-pixel viewport at DPR 2 with a coarse pointer and touch enabled. Quality is Medium, which caps the effective DPR at 1.75. This measures the phone layout and quality tier on the Mac GPU.
- Each build starts from fresh local storage and enters through the live title. The Hollow sample starts at the default spawn and the Beacon Ridge sample stages the player beside the High Beacon, overlooking the valley. Both use the normal follow camera with the player standing still and the simulation running.

## Paired comparison

The Cel Adventure bundle used for the paired comparison was `index-C3PpuQl-.js`. The `550e4fc` baseline was `index-B5AA0Sq9.js`. At full scale Chrome drew 1440 × 900 on desktop and 704 × 1530 in phone emulation.

| View and scene | Build | Avg fps | fps per second min / median / max | Frame ms p50 / p95 / p99 / max | Frames over 33.5 ms | Draws p50 / p95 | Triangles p50 / p95 | Scale / grass |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop, Hollow | Cel Adventure | 60.00 | 59 / 60 / 61 | 16.7 / 18.5 / 18.7 / 18.8 | 0 | 516 / 524 | 3,114,716 / 3,126,006 | 1 / 1 |
| Desktop, Hollow | `550e4fc` | 59.69 | 54 / 60 / 62 | 16.7 / 18.1 / 18.7 / 116.6 | 1 | 491 / 495 | 2,751,266 / 2,753,051 | 1 / 1 |
| Desktop, Beacon Ridge | Cel Adventure | 60.00 | 59 / 60 / 61 | 16.7 / 18.6 / 18.7 / 18.8 | 0 | 695 / 697 | 2,287,705 / 2,287,753 | 1 / 1 |
| Desktop, Beacon Ridge | `550e4fc` | 60.00 | 59 / 60 / 61 | 16.7 / 18.6 / 18.7 / 18.7 | 0 | 672 / 673 | 2,238,305 / 2,238,357 | 1 / 1 |
| Phone emulation, Hollow | Cel Adventure | 60.00 | 59 / 60 / 61 | 16.7 / 18.7 / 18.7 / 18.8 | 0 | 417 / 418 | 2,513,393 / 2,525,417 | 1 / 1 |
| Phone emulation, Hollow | `550e4fc` | 60.00 | 59 / 60 / 61 | 16.7 / 18.6 / 18.7 / 18.8 | 0 | 387 / 390 | 2,173,002 / 2,241,186 | 1 / 1 |
| Phone emulation, Beacon Ridge | Cel Adventure | 60.00 | 59 / 60 / 61 | 16.7 / 18.7 / 18.7 / 18.8 | 0 | 494 / 495 | 1,756,224 / 1,756,262 | 1 / 1 |
| Phone emulation, Beacon Ridge | `550e4fc` | 60.01 | 59 / 60 / 61 | 16.7 / 18.7 / 18.7 / 18.8 | 0 | 472 / 473 | 1,700,840 / 1,700,888 | 1 / 1 |

Cel Adventure submitted about 13% more triangles on desktop and 16% more in phone emulation in the Hollow. Beacon Ridge submitted 2–3% more. Every Cel Adventure sample in the table averaged 60 fps at full resolution and grass density, with a 16.7 ms median and an 18.8 ms maximum. The baseline desktop Hollow sample had one 116.6 ms frame. The test measured two stationary scenes. Physical phone timing remains unmeasured.

The initial Cel Adventure desktop Hollow run overlapped with a separate brief browser smoke test and averaged 59.64 fps with a 133.4 ms maximum. The table uses the repeat run with the other browser closed. A concurrent CPU test ran briefly during the Cel Adventure phone Beacon sample.

## Final production build

The final bundle `index-a330r6ko.js` was measured in four 15-second windows under the same device and camera settings. The desktop Hollow was repeated after one 117.3 ms frame in its initial window. Release assets were briefly encoded in the background during the initial windows.

| View and scene | Avg fps | fps per second min / median / max | Frame ms p50 / p95 / p99 / max | Frames over 33.5 ms | Draws p50 / p95 | Triangles p50 / p95 | Scale / grass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop, Hollow | 59.60 | 54 / 60 / 61 | 16.7 / 18.6 / 18.7 / 117.3 | 1 | 521 / 525 | 3,125,208 / 3,126,501 | 1 / 1 |
| Desktop, Hollow repeat | 60.00 | 59 / 60 / 61 | 16.7 / 18.5 / 18.7 / 18.8 | 0 | 522 / 525 | 3,124,700 / 3,125,961 | 1 / 1 |
| Desktop, Beacon Ridge | 60.00 | 59 / 60 / 61 | 16.7 / 18.6 / 18.7 / 18.8 | 0 | 695 / 697 | 2,287,705 / 2,287,753 | 1 / 1 |
| Phone emulation, Hollow | 60.00 | 59 / 60 / 61 | 16.7 / 18.6 / 18.7 / 18.7 | 0 | 417 / 418 | 2,522,441 / 2,525,415 | 1 / 1 |
| Phone emulation, Beacon Ridge | 59.99 | 59 / 60 / 61 | 16.7 / 18.7 / 18.7 / 18.8 | 0 | 494 / 495 | 1,756,230 / 1,756,286 | 1 / 1 |

The desktop Hollow repeat and the three other viewport and scene combinations averaged approximately 60 fps at full scale and grass density, with a maximum frame time of 18.8 ms.

## Reproduce

Serve production builds of Cel Adventure and commit `550e4fc` separately. Run on a foreground browser with other captures idle.

```sh
AGENT_BROWSER_EXECUTABLE_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  node tools/look/cel-perf.mjs http://127.0.0.1:5267 http://127.0.0.1:5234
```

Set `CEL_PERF_DEVICE=desktop` or `CEL_PERF_DEVICE=phone-emulated` and `CEL_PERF_SCENE=Hollow` or `CEL_PERF_SCENE='Beacon Ridge'` for a targeted repeat.

The runner uses Node 22+ and `agent-browser`. It emits one JSON record per build, viewport, and scene, including the asset bundle, start and end camera pose, frame times, per-second frame counts, quality ranges, and Three.js draw and triangle counts across scene, shadow, and post passes. Each sample runs for 20 seconds by default after the camera settles. Set `CEL_PERF_SECONDS=15` to repeat the final build check.
