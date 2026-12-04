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
