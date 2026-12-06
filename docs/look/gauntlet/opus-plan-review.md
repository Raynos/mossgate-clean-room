Independent read-only Claude Code audit of the first draft. Session `e4d35cdf-3d18-499e-8c45-00462e89cecd`. Provider model `claude-opus-5-5`. The following is the original verdict.

# Review of REMASTER-MEGA-PLAN.md

**Verdict: not ready to execute.** The plan's goals are right, but it never says who decides that a view passes, against which image, from which camera, or by what rule. The gauntlet tooling it depends on currently compares 34 of the 38 plates against old game renders and accepts self-written reviews. Low-quality work could pass every closure clause as written.

I read only what's listed in the evidence. I made no edits and ran no commands, so I also didn't run the status-line label script. The blockers are ranked by how directly each one lets weak work be marked complete.

---

## B1. Comparisons use the wrong reference art (blocker)

**Evidence**
- `docs/look/gauntlet/cel-mappings.json`: all 38 plates point `original` at `docs/media/...-d.jpg`, tagged `"f985a3c desktop"`. These are pre-remaster game renders. Only 4 plates have a `localTarget`.
- `tools/look/gauntlet.mjs:127` calls those old renders "approved original reference". `gauntlet-sheets.mjs:77-78` shows the old render, plus a target only for those 4.
- The real cel targets for all 38 plates are in `sites/mossgate-atlas/dist/art/targets/*/cel.webp`. That directory is untracked (`?? sites/`), it's a build output, and nothing pins it by hash.
- The plan says "The atlas supplies reference art" (line 5) and mentions "38 approved target cameras" (line 42), but it never gives a path or a hash.

**Fix:** Move the 38 targets (plus the 2 benchmark PNGs) into a tracked `docs/look/targets/approved/` folder. Add `targets.lock.json` with a sha256 for each file. Change every mapping to `target: <locked path>` and keep `original` only as a labelled "old build" column. `audit` should fail if any mapped plate lacks a hash-matching target.

## B2. No pass rule, and the judges are uncalibrated and partly self-appointed (blocker)

**Evidence**
- `gauntlet.mjs:105-110`: any non-empty `by` and `note` strings with `verdict: "acceptable"` count as reviewed. The implementer can approve their own work.
- Lines 73-77: two judges vote A, B or tie on 5 criteria, plus "reaches target?". The plan never says how many criteria B must win, what happens if the judges split, or how many held-out panels may fail.
- "No open target-breaking defects" (line 77) has no definition and no named owner.
- LLM judges tend to be lenient on "reaches target?". Nothing checks whether a judge can tell a good render from a bad one.

**Fix:** Add a pass rule written in advance:
- A cell or plate passes only if both judges score B ≥ A on every criterion and both say B reaches the target.
- A loop passes if at least 90% of its held-out panels are non-losses and none of them lose on silhouette or value.

Every packet also gets calibration panels with known answers:
- the target against the baseline (the judge must call the baseline short of the target);
- the baseline against itself (must be a tie);
- a duplicate of one real panel (the two answers must agree).

Discard any judge that fails a calibration panel. Split reviews into two separate fields: `review.selfCheck`, which never counts, and `review.blind`, which must link to raw verdict files. Define "target-breaking" by severity examples: missing skyline, floating or clipping geometry, unreadable silhouette, sky leak, or a gameplay camera whose view can't be reached in play.

## B3. Benchmark cameras aren't game cameras, and the camera lock can't be checked (blocker)

**Evidence**
- `tools/media/shots.js:142-146` (the village benchmark scene) uses `MS.over(..., 62, 24)`, a free lens 62 m out and 24 m up. The meadow benchmark (`shots.js:438-441`) uses a free lens 70 m out and 14 m up. The game's follow camera clamps pitch (`camera.ts:166`) and its distance comes from `lay.depth × zoom`. Neither benchmark is a view a player can reach.
- The plan labels the village baseline "Hollow at 06:24" (line 11), but the scene is set to `hour: 7.2`. `benchmarks/` has no receipt JSON for either game PNG, so "lock the supplied camera, hour and state" (line 18) can't be checked.
- The village game benchmark has the HUD on (nameplates, "12 m" marker, minimap, and a stray "Gammer Pell 9" label). The target has no HUD. Line 42 says HUD must be judged separately, and the first benchmark breaks that rule.
- `gauntlet.mjs:131` attaches `baselineCamera` but never compares it to the new receipt. The receipt only has to contain finite numbers (`:101-104`).
- Mappings check only the desktop layout (`:132`). The README says phone portrait comes first.
- "A new camera gets its own label" (line 18) lets the implementer choose a flattering camera after making the change.

**Fix:**
- Regenerate both baselines with `hud:false` and commit a receipt for each (position, quaternion, FOV, hour, overcast, story chapter, layout, bundle hash). Correct 06:24 to 07:12, or reshoot at 06:24.
- Split cameras into three kinds:
  - **lens**: composition-matched, diagnostic only, never enough to pass;
  - **reachable**: a pose the follow, glide or mount camera actually produces, recorded from real input;
  - **portrait**: a 402×874 crop of the reachable pose, with its own pass.
- A plate passes only on the reachable and portrait views.
- The audit should fail when a receipt pose differs from the locked control by more than 0.25 m or 1°.
- New cameras must be registered, hashed and committed before the change they evaluate.

## B4. The survey doesn't cover every angle, and its volume invites rubber-stamping (blocker)

**Evidence**
- At the 56° vertical FOV (`camera.ts:363`), desktop 16:10 gives about 81° horizontal, so four cardinal views cover about 323°, not 360°. In portrait, `engine.ts:260-265` holds a minimum horizontal FOV of about 41°, so four views cover about 166°. The "four overlapping cardinal views" (line 38) don't overlap.
- "Player-height" isn't defined (1.6 m eye height or the follow boom?). The origin inside each 25 m square, the rule for relocating out of colliders, the hour, weather and story state per view, and the layout are all unspecified.
- Volume: 400 squares × 5 views is at least 2,000 views per pass before layouts or states are added. Line 46 runs the full survey every loop, so 20 loops means at least 40,000 views to review by eye. Nobody will review that honestly.
- Defects under a metre (seams, floating props, z-fighting) are invisible in a 1440×900 frame taken up to 12 m away.

**Fix:** Replace eyeball-only coverage with automated sweeps plus human review of what they flag.
1. **Sample points:** walkable points every 5 m from Rapier ground rays, plus road polylines every 10 m, plus a fixed set of points in each 25 m square. Relocation is deterministic (nearest walkable point within 3 m, otherwise flag the square). Record the displacement.
2. **Sweeps:** 12 headings at 30° × pitch {−20°, 0°, +10°}, using the real boom at its default zoom and at eye height. Run them in desktop and portrait.
3. **Automated detectors on every frame:**
   - sky or clear-colour leaks (magenta clear colour, then count pixels);
   - floating or buried instances (contact ray gap > 0.05 m);
   - camera inside geometry;
   - z-fighting (depth-delta pass);
   - LOD pop (image difference at threshold ±1 m);
   - empty-frame score (proportion of flat-colour area, aimed at the "bare green basin" problem).
4. **Human or blind review** of: flagged frames, the 38 plates, every square on loops 1, 10 and 20, and on other loops only the squares whose dependent modules changed (from a dependency map of module to cells).
5. **Per-square state matrix:** a baseline of 08:00, clear, awake, late save. Add sleeping/mist, dusk, night and rain only where a region's story or weather actually shows them.

## B5. Paths for blind-test leakage remain open (blocker)

**Evidence**
- The implementer builds the packets and picks the "random held-out angles" (line 46). Nothing commits the seed before the build.
- A/B sides may come from different capture runs: an archived JPG on one side and a fresh render on the other. Resolution, compression, dynamic scale and HUD changes from label decluttering then reveal which build is which.
- The targets are 793×496 and 643×400 against a 1440×900 game. "Identically sized" (line 73) doesn't say whether to upscale the target or downscale the game. Each choice hides different defects.
- Fresh judges may still be the same model family as the implementer.

**Fix:**
- **Seed:** a separate session commits `sha256(seed)` before each build is frozen and reveals the seed afterwards. A script draws held-out poses from that seed and the walkable sample set.
- **Rendering:** render A and B fresh from both frozen bundles in the same run with the same receipts, quality tier and `dynScale` setting. Never reuse archived images.
- **Image sizes:** composition and value panels at the target's native size with the game downscaled; material and detail panels at native game resolution without the target.
- **HUD:** HUD-free for art questions. HUD packets compare the HUD only.
- **Packet builder:** a script, not the agent, produces each packet. Store the answer key's hash in the packet and the key itself outside the workspace.
- **Judges:** at least one judge per packet comes from a different model family than the implementer.

## B6. Physical performance is never a gate (blocker)

**Evidence**
- The plan has no frame-time, memory, triangle or draw budgets (line 24). It only says to "separate" device results, so a release can close with no physical measurements at all.
- `performance.md:24` says "Physical phone timing remains unmeasured."
- The emulation runs at DPR 2 (`cel-perf.mjs:15`), while the iPhone 17 Pro is DPR 3. It renders on an M5 Pro GPU, samples 2 scenes with the player standing still, and submits about 2.5M triangles per frame in the emulated phone Hollow.
- The governor (`dynScale`, grass share) can make frame times pass by quietly dropping resolution and grass. The look captures are then judged at scale 1, which isn't what the phone shows.

**Fix:** Write budgets into the plan. These are starting numbers; adjust them after the first physical run.
- **Device and gate:** iPhone 17 Pro, Safari, portrait and landscape. Release fails without these physical results.
- **Frame time:** p95 ≤ 20 ms and p99 ≤ 33 ms over 10-minute sustained routes, so thermal throttling shows up.
- **Governed scale:** time-weighted render scale ≥ 0.8, and grass share ≥ the tier floor.
- **Hitches:** none over 100 ms when first entering a region or cave (shader compile).
- **Stability:** no tab reload over 30 minutes. Record the Web Inspector memory timeline.
- **Counts:** fixed draw and triangle caps per tier.
- **Routes:** in motion, not standing still. Glide over the Hollow, a crowd fight, rain, entering a cave, a mounted gallop.
- **Look captures:** taken at the scale and grass share the phone actually sustains, read from the physical run.

## B7. Builds and loops can't be audited (high)

**Evidence**
- `gauntlet.mjs:47-51` records `HEAD` but builds from the dirty working tree. `source-status.txt` is informational only, and the tree is dirty right now (15 modified files).
- The baseline's game (`01d4b2e`) and evidence (`ada5eae`) already sit at different commits.
- Line 75's "status row" has no schema. "Save raw verdicts" doesn't make them tamper-evident.
- A loop counts with no defect closed (line 46 only says what does *not* count).

**Fix:**
- **Build identity:** bundle sha256 plus a tree hash of the copied `source/`. Loop builds must be captured from a clean commit, and the audit fails if `source-status.txt` isn't empty.
- **Ledger:** add `docs/look/ledger.jsonl`, checked by schema. Fields: loop, predecessor bundle, defect IDs, diff stat, packet hash, raw-verdict hashes (committed before the answer key is revealed), outcome.
- **Loop counting:** a loop counts only if at least one pre-registered defect is closed by a blind pass and no surveyed cell regresses.

## B8. Missing technical decisions behind "the look" (high)

**Evidence**
- The plan names symptoms ("deep green shadow", "conical crowns", "ruler-straight trail edges", "soft mountains") but locks no rendering rules.
- The world has a fixed seed and layout (line 5), but the village target has a different building arrangement. Judges will mark that down whatever the implementer does, or the implementer will drift the camera to fake the match.
- "Distant foliage retains silhouette" (line 20) names no technique and gives no budget.

**Fix:** Before loop 1, write a measurable style spec taken from the 38 targets:
- **Lighting and colour:** shadow hue and value range (cool blue-violet, not green); cel band count and thresholds; outline method and pixel width per layout; tone mapping and grade; fog and aerial-perspective colour ramp per hour; sky gradient and cloud layers per hour.
- **Silhouettes:** foliage crowns built from overlapping lobes, not cones; path edge noise and wear-band width.
- **Distant detail:** decide the LOD technique (for example, instanced merged crowns plus octahedral impostors beyond N m) and its triangle share.

Tell the judges in writing that the layout is fixed and that they should judge style, light, material and density, not building placement.

## B9. Scope and ordering gaps (medium)

- **Loop order vs. build order:** the loop table (lines 48-69) follows a different order from the build steps (16-24). Loop 20 is the "candidate release", but 20 is only a minimum. Make loop numbers labels and track build steps as gates instead.
- **Underground graph:** "Track the underground separately using the actual … graph" (line 40) doesn't say which file defines the graph. Name the data source, or produce one, and make the audit fail on any unwalked edge.
- **First-person views:** the README requires first-person view when aiming a ranged weapon on phone. Add first-person ranged views to the survey sweeps (B4) in portrait, not only in the combat loop.
- **Dawn mood:** the dawn target depends on the story state "first light that never quite becomes morning" (`shots.js:425`). Lock the chapter in each receipt.

---

## Recommended amendment order

1. Lock the target files and fix the mappings (B1).
2. Write the pass rule and calibration panels (B2).
3. Split cameras into lens, reachable and portrait, and add receipts (B3).
4. Specify the automated sweeps and when each square needs review (B4).
5. Set up the seed commit and the packet-builder script (B5).
6. Add physical-device budgets as release gates (B6).
7. Clean-commit builds, the ledger, and the rule for when a loop counts (B7).
8. Write the style spec and the LOD decision before loop 1 (B8).
