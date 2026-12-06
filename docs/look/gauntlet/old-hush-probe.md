# Old Hush portrait coverage

Use the archived tenth-build media harness for consistent setup and the URL and module hash of the game under comparison. The probe saves the stock hit sequence and a separate final-hit sequence, or runs either one by passing `stock` or `fall`.

```sh
node tools/look/old-hush-probe.mjs /tmp/mossgate-r10-qa-runner http://127.0.0.1:5406 \
  dd1220a658f9ae8e132ac2143b7eafaa465e1fa1df5997b8457b1fb2f305b76e \
  /tmp/old-hush-measurement both
```

The final-hit sequence stages the hero at the Cold Hearth and sets Old Hush's starting HP to one. It releases the staging camera before the game processes the normal movement and attack input. The game resolves the hit, death event, falling pose and fade as usual. The trace records the actual attack and movement input timing, the production camera and the projected boss and hero bounds for 480 consecutive frames.

The probe measures projected skinned vertices while the actor rig is visible. It checks the convex hull against the full 402×874 CSS portrait and visible touch button ellipses. It uses the bounding rectangle for rounded-square buttons, so the overlap estimate for those controls can include their corners. The stock sequence retains the ordinary media setup and provides a separate control for the moving-hit view.

The eleventh build `4bd21ee` showed its first dead frame at media tick 177 after attack input at ticks 126 and 158. The rig stayed visible through tick 334. Its falling hull crossed the left or bottom edge on 116 of the 158 visible frames, reaching x = −82.14 and y = 919.16 in CSS pixels. The originally preregistered image is relative sample 2 at 2.0167 s, native JPEG SHA-256 `d78c72ad39b5bb66bde3cdc345f676dc2a3f445f625bf3f30e99566f114d2a19`. The repeat produced the same geometry and input result. Its JPEG varied slightly across browser runs.

- [Eleventh build baseline and inputs](old-hush-fall-r11-baseline.json)
- [Continuous eleventh build fall trace](old-hush-fall-r11-trace.jsonl)
