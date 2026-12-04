// Who could speak in the chat channel, kept frame to frame without new garbage:
// one record per traveller for the session, updated in place, and one list
// whose membership changes only when someone goes away or comes back.
import { ENEMIES } from '../../data/roster';
import type { Speaker } from './director';
import type { Traveller } from './travellers';

export class SpeakerRoll {
  /** the list the director reads: the same array every frame */
  readonly list: Speaker[] = [];
  private recs: Speaker[] = [];

  /** Bring the list up to date: travellers out and about, then the folk (placed by `place`). */
  update(travellers: readonly Traveller[], folk: readonly Speaker[], place: (s: Speaker) => void): Speaker[] {
    const out = this.list;
    let n = 0;
    for (const tr of travellers) {
      if (tr.mode === 'away') continue;
      let s = this.recs[tr.i];
      if (!s) s = this.recs[tr.i] = { id: tr.def.id, name: tr.def.name, temper: tr.def.temper, level: tr.level, x: tr.x, z: tr.z, zone: tr.zone, busy: false };
      s.level = tr.level; s.x = tr.x; s.z = tr.z; s.zone = tr.zone;
      s.busy = tr.mode === 'fight';
      s.foe = tr.foe ? ENEMIES[tr.foe.kind].name : undefined;
      if (out[n] !== s) out[n] = s;
      n++;
    }
    for (const f of folk) {
      place(f);
      if (out[n] !== f) out[n] = f;
      n++;
    }
    if (out.length !== n) out.length = n;
    return out;
  }
}
