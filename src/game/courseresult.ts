// What a course says when you finish it (CRITIC-R1 D08). One result card: a
// best only when an earlier record is beaten (a first run is just a result,
// and a first zero is nothing to cheer), and a shoot that scored nothing gets
// a line on how to aim instead of the same zero told twice.

/** The aiming line for an archery run that hit nothing. */
export const AIM_TIP = 'Put the crosshair on a target before you loose, and lead a sliding one';

/** A new personal best: an earlier record, beaten. */
export function isNewBest(result: number, prevBest: number | null, scored: boolean): boolean {
  if (prevBest === null) return false;
  return scored ? result > prevBest : result < prevBest;
}

/** The line under the result: the aiming tip for an empty archery run, else the medal and what the next one needs. */
export function resultLine(o: { archery: boolean; result: number; medal: string | null; gain: string; toNext: string }): string {
  if (o.archery && o.result <= 0) return o.toNext ? `${AIM_TIP} · ${o.toNext}` : AIM_TIP;
  return (o.medal ? `${o.medal} medal` : 'No medal yet') + o.gain + (o.toNext ? ` · ${o.toNext}` : '');
}
