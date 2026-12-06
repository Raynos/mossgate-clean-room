# Round 2 blind visual review

Codex passed all three controls and preferred the new village, close shelter and wide shrine views. It preferred the prior meadow. It rated the new close shelter borderline and the other three views below target. Claude failed the identical-image tie, which excludes its ratings from eligibility. This round earns no pass or loop credit.

| Scene | Calibrated Codex preference and candidate parity | Decisions from the stills |
| --- | --- | --- |
| Village dawn | Candidate, fail | The nearest roof and curved wall read more clearly, and the pond is lighter. The roofs still need layers and texture. The dawn warmth and distant depth remain below the target. |
| Awake meadow | Prior, fail | New crowns overlap the central tree and crowd the branch of the road. The prior kept the crown and fork visually distinct. Both lack bright crown edges, worn path detail and flowers. |
| Shelter in rain | Candidate, borderline | The canopy veins, hand on the stem and grass around the boots read more clearly. Flower and moss lighting still fall short. The cutscene camera moved between builds, so the verdict also reflects reframing. |
| Wide shrine | Candidate, fail | The newer grass reads less uniformly around the boots and wet patches. Tree silhouettes, stone, and rain remain visibly simpler than the reference. |

The original Claude session preferred the old meadow and new village and shelter. It tied the wide shrine overall. In its numbered tie control, the two actual comparison attachments had identical hashes. It scored one of them as if it were the painted reference and gave them different votes and parity ratings. It passed the other two controls. Its full result is preserved with the other responses.

The one permitted Claude replacement, session `689efa21-bd47-41ce-b7b6-dfe16d05cf7d`, received the exact same pixels with the target attached first and A and B explicitly labelled. It passed all three controls. It preferred the new meadow, producing a split with Codex, and marked both shrine views at target parity, where Codex rated them borderline and fail. The village candidate was borderline in the replacement and fail in Codex. No view received two target parity votes. [Replacement output](round-02/replacement-claude/claude.stdout) · [Replacement seal](round-02/replacement-claude/raw-seal.json)

## Build and session evidence

Fresh HUD-off frames came from clean Git archives at `01d4b2e` and `ada3555d` using the same harness, desktop viewport, reference set and rendering controls. Both runs finished successfully and recorded 12 receipts each. The bundle hashes, exact camera and state receipts, tool fingerprints, panel hashes and seeded order are in the packet. The village, meadow and wide shrine comparisons matched the pose and render tolerances. The close shelter exceeded the 1° camera tolerance. The reviewers compared staged views. The packet contains neither registered reachable-and-portrait pairs nor a held-out pose sweep. [Packet](round-02/packet.json) · [Mapping](round-02/key.json)

Claude Code session `3dfe7411-cc31-4aa1-8e64-835df96b9d6b` reported `claude-opus-5-5` during startup and provider use. Codex CLI session `01a2494f-e156-7551-a340-e50a48118860` reported `gpt-6.2-astra`. Each session saw 21 metadata-stripped panels in a separate seeded order at its reference's native size. The coordinator wrote the raw verdict hashes before publishing the panel key. The seed commitment file was created ahead of both freezes and the reveal is in the receipt. The commitment chain is local evidence and has no external timestamp or signature. [Seed commitment](round-02-seed.json) · [Raw output seal](round-02/raw-seal.json) · [Reveal receipt](round-02/receipt.json) · [Claude output](round-02/claude.stdout) · [Codex output](round-02/codex.stdout)
