# Lantern Market playable camera controls

The route starts at the lower Root Lift centre `[-36.5, 5.5]` on the cave floor. It uses W through the stalls toward Glim and collects underground and player-capsule checks each walking frame. It opens Glim's dialogue with E, selects **Browse lanterns** with the same pointer interaction used in the game, and closes the shop and dialogue with Escape. The chase camera then turns by normal desktop right-drag or portrait touch-look.

Both layouts stop at player coordinates `[-43.8633, 149.9096, 23.8700]` after 178 W ticks and normal settling. All 178 walking samples pass capsule and underground checks. Minimum modelled ceiling clearance is 28.107 m. The route records the interaction and terrain samples alongside the camera transform.

| Still ID | Chase camera aim |
| --- | --- |
| `reachable/lantern-market-stalls` | Mature red dwelling cap at `[-48, 41]`, with Glim and the adjacent stall |
| `reachable/lantern-market-wild-cap` | The wild red fungus used in the Golden Market view, at `[-38, 34.5]`, with Glim |

All four R24 `293757f` controls match the canonical `01d4b2e` camera position and FOV exactly and orientation within 0.000004°. Both builds complete the merchant interaction on every take. The portrait trace taps and releases at the centre of the movement control after W. This produces an equivalent input switch on the original touch build, where releasing W alone carried stale movement into the orbit. The original uncorrected takes remain at `/tmp/mossgate-market-01d4b2e` and `/tmp/mossgate-market-r24-receipts`. [Canonical camera lock](benchmarks/lantern-market-camera-lock.json)

Use the checked-in media harness against the exact candidate URL with one worker when collecting these lenses separately.

```sh
node tools/media/shoot.mjs --url http://127.0.0.1:PORT --out NEW-DIRECTORY \
  --q look=cel --view p,d --workers 1 --receipts \
  reachable/lantern-market-stalls reachable/lantern-market-wild-cap
```

The canonical image and receipt pairs are under `/tmp/mossgate-market-01d4b2e-matched/reachable/` and `/tmp/mossgate-market-wild-01d4b2e/reachable/`. Verified R24 pairs are under `/tmp/mossgate-market-r24-matched/reachable/` and `/tmp/mossgate-market-wild-r24/reachable/`. The control establishes the repeatable route, merchant use and view of the cap. The view's art judgement and passage beyond the merchant require their own evidence.
