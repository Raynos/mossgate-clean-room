# R78 Dewfall mountain blind-review audit

**R78 earned 0 eligible named packets, 0 passing named plates, and 0 credited fresh holdout views.** Six named packets covered 22 desktop and portrait views. All six have sealed, independent Claude Opus 5.5 and Codex GPT‑6.2 Astra outputs. Codex passed all three calibration controls on 6/6 packets. Original Claude passed the identical-pair control on 6/6, the duplicate control on 5/6, and the target-parity control on 0/6. The two sealed Claude replacements brought the final two-judge calibrated count to **1/6 packets (4/22 views)**. The judges agreed on a target-parity pass in 0/4 views in that packet.

## Named results

D = desktop. P = portrait. Readouts below are the existing judges’ opinions.

| Packet | Views | Final calibration and named findings |
| --- | ---: | --- |
| `named-feature` | 4 | Both judges calibrated after the Claude replacement. Both preferred R78 and saw the intended ridge on Golden Meadow Awake D/P. Codex rated both borderline for target parity, and Claude rated D pass and P borderline. At South Ranges D/P, Codex answered yes for the ridge and rated both borderline. Claude answered no and rated both fail, preferring the prior at D and R78 at P. |
| `named-feature-second` | 4 | Claude original failed the parity control. Its replacement exited successfully and returned a sealed answer with a trailing comma at JSON column 927, so it yielded zero scorable rows. Codex preferred R78 and answered yes at South Ranges Return and NW Ridge Summit Lip D/P, rating all four borderline. Original Claude also answered yes and preferred R78 at Summit Lip D/P, but answered no at South Ranges Return D/P, tying D and preferring the prior at P. Those original Claude judgments are uncredited. |
| `named-guards-01` | 4 | High Beacon and East Boundary Outward D/P. Claude failed parity and reversed its overall, value and readability votes on the hidden High Beacon P duplicate. Original Claude preferred the prior at High Beacon P. Codex preferred R78 at both Beacon views and East Boundary P, and tied East Boundary D. |
| `named-guards-02` | 4 | North and South Boundary Outward D/P. Claude failed parity calibration, preferred the prior in both north views, and flagged a missing tower silhouette in all four candidate views. Codex preferred R78 in all four and rated target parity fail in all four. |
| `named-guards-03` | 4 | Meadow Fork and Fork Noon D/P. Claude failed parity calibration. Both outputs tied all four and rated candidate parity borderline. |
| `named-guards-04` | 2 | Meadow Fork Return D/P. Claude failed parity calibration. Both outputs tied both views and rated candidate parity borderline. |

All 22 named comparisons match captures and the registered targets. With the candidate manifest’s reachability evidence supplied, 18/22 are reviewable reachable views and the four Golden stills are outside that set. The launch-time transcripts omit the reachability set and precede the replacements. Rechecking the current receipts with the capture manifest still yields 0/6 eligible packets and 0/22 passing plates.

## Fresh holdout

The four packets covered exactly the **16 committed views**. Their assignments reproduce the witnessed stratified draw, and the pool and sealed draw hashes match the stored records. Four independent Opus 5.5 runs returned successful results containing seven parseable groups each. Codex exited 1 on all four attempts after an account usage-limit error, with zero bytes of stdout. Each coordinator still has `claude.stdout`, `codex.stderr`, `packet.json`, and `key.commitment`, which matches the packet field. All four lack `key.json`, `raw-seal.json` and `receipt.json`. The runner gated the seal and key reveal on both processes exiting successfully, and the batch wrapper only copied successful packets. The four Claude outputs survive as unsealed raw logs. There are **0/4 sealed fresh packets and 0/16 independently paired or scoreable fresh views**.

| Uncredited packet | Surviving raw coordinator |
| --- | --- |
| `packet-001` | `/var/folders/w3/y3xykzk10pg31pnjhnhtd_8w0000gn/T/image-review-Ae2cQC/coordinator` |
| `packet-002` | `/var/folders/w3/y3xykzk10pg31pnjhnhtd_8w0000gn/T/image-review-mXQkUV/coordinator` |
| `packet-003` | `/var/folders/w3/y3xykzk10pg31pnjhnhtd_8w0000gn/T/image-review-H3YSwc/coordinator` |
| `packet-004` | `/var/folders/w3/y3xykzk10pg31pnjhnhtd_8w0000gn/T/image-review-hpsNME/coordinator` |

## Provenance and evidence

- Named receipts bind prior `8ebea127869bcf1b7325420ea67152528666857b` and candidate `0d232b35b3812f8a6c0b9c7a22c6f639d1be98fc` to clean production captures. Both bundle hashes, seed witness `1bb97ae615ba22cd6c5d290ef16aafb5dfc0cd72`, six commitment chains and all 240 original judge-side attachment hashes verified. Six original Claude sessions, six Codex sessions and two replacement sessions have distinct IDs. The judge logs identify Claude’s canonical Opus model and empty tool/MCP lists and Codex’s Astra model and read-only sandbox. The two replacements bind fresh sessions and sealed logs to the original prompt and attachment order.
- Named raw evidence is at `/tmp/mossgate-r78-results-target/<packet>/{receipt.json,packet.json,key.json,key.commitment,raw-seal.json,claude.stdout,codex.stdout,codex.stderr}`. The two feature packets also have `replacement-claude/{claude.stdout,raw-seal.json,order.json,prompt.txt}`. The original coordinator and image locations are on the first line of each `<packet>.transcript.log`. The batch log is `/tmp/mossgate-r78-target-review.log` and capture provenance is in `/tmp/mossgate-r78-{prior,candidate}/{revision.json,manifest.json}`.
- Fresh batch evidence is at `/tmp/mossgate-r78-results-fresh.log`, `/tmp/mossgate-r78-native-review.log`, and `/tmp/mossgate-r78-results-fresh/packet-00[1-4].transcript.log`. The draw is registered in `docs/look/gauntlet/reviews/round-78-holdout.json`, with inputs and assignments at `/tmp/mossgate-r78-private-holdout-draw.json`, `/tmp/mossgate-r78-novel-origins/pool.json`, and `/tmp/mossgate-r78-native-fresh/packets/packet-00[1-4].json`.
