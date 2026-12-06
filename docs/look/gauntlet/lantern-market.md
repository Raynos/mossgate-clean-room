# Lantern Market playable camera controls

The route starts at the lower Root Lift centre `[-36.5, 5.5]` on the cave floor. It uses W through the stalls toward Glim and collects underground and player-capsule checks each walking frame. It opens Glim's dialogue with E, selects **Browse lanterns** with the same pointer interaction used in the game, and closes the shop and dialogue with Escape. The chase camera then turns by normal desktop right-drag or portrait touch-look.

Both layouts stop at player coordinates `[-43.8633, 149.9096, 23.8700]` after 178 W ticks and normal settling. All 178 walking samples pass capsule and underground checks. Minimum modelled ceiling clearance is 28.107 m. The route records the interaction and terrain samples alongside the camera transform.

| Still ID | Chase camera aim |
| --- | --- |
| `reachable/lantern-market-stalls` | Mature red dwelling cap at `[-48, 41]`, with Glim and the adjacent stall |
| `reachable/lantern-market-wild-cap` | The wild red fungus used in the Golden Market view, at `[-38, 34.5]`, with Glim |
| `reachable/lantern-market-drowned-passage` | The southern passage from the market into the Drowned Places |

The four dwelling and wild-cap R24 `293757f` controls match the canonical `01d4b2e` camera position and FOV exactly and orientation within 0.000004°. Both builds complete the merchant interaction on every take. The portrait trace taps and releases at the centre of the movement control after W. This produces an equivalent input switch on the original touch build, where releasing W alone carried stale movement into the orbit. The original uncorrected takes remain at `/tmp/mossgate-market-01d4b2e` and `/tmp/mossgate-market-r24-receipts`. [Canonical camera lock](benchmarks/lantern-market-camera-lock.json)

The passage take continues from Glim with three ordinary turns and W holds through waypoints `[-42.3, 39.5]`, `[-43, 46]` and `[-38, 57]`. It checks the scene's cave-zone query for arrival in the Drowned Places. R26 `5585c8a` matched both original passage camera transforms exactly. After the merchant, each layout took 324 W ticks and passed every capsule and underground sample. The route passed within 4.78 m of the wild stem and entered the passage with at least 7.39 m of modelled ceiling clearance. No second spawn or teleport occurs after using the merchant.

Use the checked-in media harness against the exact candidate URL with one worker when collecting these lenses separately.

```sh
node tools/media/shoot.mjs --url http://127.0.0.1:PORT --out NEW-DIRECTORY \
  --q look=cel --view p,d --workers 1 --receipts \
  reachable/lantern-market-stalls reachable/lantern-market-wild-cap \
  reachable/lantern-market-drowned-passage
```

The canonical image and receipt pairs are under `/tmp/mossgate-market-01d4b2e-matched/reachable/`, `/tmp/mossgate-market-wild-01d4b2e/reachable/` and `/tmp/mossgate-market-passage-01d4b2e/reachable/`. Verified candidate pairs are under `/tmp/mossgate-market-r24-matched/reachable/`, `/tmp/mossgate-market-wild-r24/reachable/` and `/tmp/mossgate-market-passage-r26/reachable/`.

Official R35 `f49af4b` repeats all six original camera controls. Every camera position and FOV matched exactly, with a maximum orientation delta of 0.000004°. All six opened Glim's shop without an invalid capsule sample. Both passage runs reached the Drowned Places with zero invalid samples on the added walking legs. Images and receipts are under `/tmp/mossgate-market-r35-physical/reachable/`.
