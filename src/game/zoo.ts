// Debug line-up (?zoo=1): every creature kind, rare and elite in rows by the pond.
import { ELITES, ENEMIES, type EliteId, type EnemyId } from '../data/roster';
import { Creature } from '../art/bestiary';
import type { Game } from './game';

export function buildZoo(g: Game): { update(dt: number): void; list: Creature[] } {
  const list: Creature[] = [];
  const kinds = Object.keys(ENEMIES) as EnemyId[];
  const put = (c: Creature, x: number, z: number, s: number): void => {
    c.group.position.set(x, g.world.H.h(x, z), z);
    c.group.scale.setScalar(c.size * s);
    c.group.rotation.y = Math.PI;
    g.engine.scene.add(c.group);
    list.push(c);
  };
  const q = new URLSearchParams(location.search);
  const row = Number(q.get('zoo')) || 1;
  const x0 = 3, z0 = 24;
  if (row === 1) kinds.slice(0, 9).forEach((k, i) => put(new Creature({ kind: k, rare: false, elite: null }, i + 1), x0 - 6 + i * 1.6, z0 + 3.2, 1));
  if (row === 2) kinds.slice(9).forEach((k, i) => put(new Creature({ kind: k, rare: false, elite: null }, i + 1), x0 - 7 + i * 2.1, z0 + 4.2, 1));
  if (row === 3) kinds.slice(0, 9).forEach((k, i) => put(new Creature({ kind: k, rare: true, elite: null }, i + 1), x0 - 6 + i * 1.6, z0 + 3.2, 1.2));
  if (row === 4) kinds.slice(9).forEach((k, i) => put(new Creature({ kind: k, rare: true, elite: null }, i + 1), x0 - 7 + i * 2.1, z0 + 4.2, 1.2));
  const el = Object.keys(ELITES) as EliteId[];
  if (row === 5) el.slice(0, 6).forEach((e, i) => put(new Creature({ kind: ELITES[e].kind, rare: false, elite: e }, i + 1), x0 - 7 + i * 2.8, z0 + 5, 1.5));
  if (row === 6) el.slice(6, 11).forEach((e, i) => put(new Creature({ kind: ELITES[e].kind, rare: false, elite: e }, i + 1), x0 - 7 + i * 3.2, z0 + 6, 1.5));
  if (row === 7) el.slice(11).forEach((e, i) => put(new Creature({ kind: ELITES[e].kind, rare: false, elite: e }, i + 1), x0 - 7 + i * 3.2, z0 + 6, 1.6));
  return {
    list,
    update(dt: number): void {
      for (const c of list) c.update(dt);
    },
  };
}
