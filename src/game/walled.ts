// A name over a head is not read through a house or a hill. Whoever draws a nameplate asks here whether something
// solid stands between the lens and the head; the answer is looked up a few times a second for each head and kept.
type Caster = { raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number };
type Seen = { at: number; walled: boolean };

const seen = new WeakMap<object, Seen>();
let stagger = 0;

/** How often one head is looked at again, in seconds. */
export const WALLED_EVERY = 0.28;

/** Is there a wall between the lens and this head? `key` is whoever owns the head; `now` is the game's clock in seconds. */
export function walled(key: object, physics: Caster, cam: { x: number; y: number; z: number }, x: number, y: number, z: number, now: number): boolean {
  let s = seen.get(key);
  if (!s) { s = { at: now + (stagger++ % 7) * 0.04, walled: wallBetween(physics, cam, x, y, z) }; seen.set(key, s); return s.walled; }
  if (now >= s.at) { s.at = now + WALLED_EVERY; s.walled = wallBetween(physics, cam, x, y, z); }
  return s.walled;
}

/** The test itself: a ray from the lens that stops 0.7 m short of the head, so the head's own body never counts. */
export function wallBetween(physics: Caster, cam: { x: number; y: number; z: number }, x: number, y: number, z: number): boolean {
  const hx = x - cam.x, hy = y - cam.y, hz = z - cam.z, hd = Math.hypot(hx, hy, hz);
  if (hd < 1.5) return false;
  return physics.raycast(cam.x, cam.y, cam.z, hx / hd, hy / hd, hz / hd, hd - 0.7) < hd - 0.75;
}
