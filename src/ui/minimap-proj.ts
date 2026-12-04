// Where a world point falls on the round minimap. North is up: east is to the
// right and south is down, each measured from the hero's own place on that
// axis, with the hero at the centre. (CRITIC-R1 U6, fourth pass: the first
// build measured both axes from the hero's X, so away from the line x = z
// every marker stood north or south of where it was.)

/** `k` is pixels per metre, `size` the minimap's width in pixels. */
export function mmPoint(x: number, z: number, hx: number, hz: number, k: number, size: number): { x: number; y: number } {
  return { x: (x - hx) * k + size / 2, y: (z - hz) * k + size / 2 };
}

/** Is that point inside the round glass, `margin` pixels clear of its rim? */
export function mmInside(pt: { x: number; y: number }, size: number, margin = 0): boolean {
  return Math.hypot(pt.x - size / 2, pt.y - size / 2) < size / 2 - margin;
}

/**
 * Which of the quest marks beyond the glass get a tick on its rim. Every one of them used to be pinned there at
 * full size, so late in the story the rim was a stack of yellow diamonds. Now only the nearest few are marked,
 * and never two within `gap` radians of each other: the rim says "there is something that way", the map says what.
 * `far` holds each mark's bearing from the hero (radians) and its distance; the answer is indexes into it.
 */
export function rimMarks(far: { a: number; d: number }[], max = 3, gap = 0.5): number[] {
  const order = far.map((_, i) => i).sort((i, j) => far[i].d - far[j].d);
  const kept: number[] = [];
  for (const i of order) {
    if (kept.length >= max) break;
    const clear = kept.every((j) => { const da = Math.abs(far[i].a - far[j].a) % (Math.PI * 2); return Math.min(da, Math.PI * 2 - da) >= gap; });
    if (clear) kept.push(i);
  }
  return kept;
}
