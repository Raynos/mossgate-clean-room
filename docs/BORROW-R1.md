# Round 1: Mossgate

Scored 5.76/10 as an MMO zone (evidence in `docs/REVIEW-R1.md`). Aim
for 7 in every category; UI (5.1), polish (5.2) and graphics (5.7)
are weakest. Keep the lamplighter pillar, the land below and the
parchment windows.

## Fix first (confirm each is still broken)

1. No loading screen; the first frame shows the ground from below.
   Build a painted one with real progress.
2. Waypoints send a level-1 hero to a level-16 gate. Point at the
   nearest reachable objective.
3. Level-1 goals at the ford sit in a level-10 elite's reach; the
   ravine has no visible way back up.
4. The bounty board, stable, root lift and Lamp Oil do nothing.
5. The ending fires before the final boss is down.
6. Desktop right-click should toggle bow aim.
7. The camera passes into walls and rock; the hero stands inside the
   person he talks to.
8. HUD panels overlap and toasts stack. One toast at a time.

## Five borrows, in order

1. **Roads that lead.** A waymarked road between landmarks with no
   snags, 2 m clear on foot, stairs no steeper than 30°. A landmark
   always in view, and each region its own ground.
2. **A camera that shows the fight.** Pull the portrait camera back.
   At most two attackers at once; each attack shows its pose 0.45 s
   ahead; edge arrows mark off-screen attackers. Talk frames the
   speaker's face.
3. **Other folk.** Townsfolk keep routines over the day. About eight
   named travellers share the hills and gather at happenings. Chat is
   an icon with a badge: one or two lines a minute, one-tap replies.
4. **A quiet HUD.** At rest: minimap, one objective chip, one menu
   button; health only in fights. The middle stays clear. Each
   hint shows once, in the device's words.
5. **The final boss as a set piece.** A deliberate way in, a dressed
   cavern and three named phases, each with a tell and an opening;
   3–6 minutes. Then an ending card with the tale's tally.

## Not this round

Hinted secrets, combat reactions, the hero's look, light, weather, a
currency sink, the map.

## Done means

Each item checked in a real browser, phone portrait and desktop, from
a fresh save, with a shot in `docs/media/`; then a fresh run to the
ending card. Write `docs/ROUND-1.md`: each item done, partial or
skipped, with its commit and shot.
