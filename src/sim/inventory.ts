// Pack arithmetic on a list of stacks. Mutates the list it is given.
import { itemDef, type ItemKind, type Rarity } from './data/items';
import type { PackSlot } from './state';

/** Does this item live in the pack (true) or on the key ring (false)? */
export function usesPackSlot(item: string): boolean {
  const kind = itemDef(item).kind;
  return kind === 'oddment' || kind === 'consumable';
}

export function countInPack(pack: readonly PackSlot[], item: string): number {
  let n = 0;
  for (const s of pack) if (s.item === item) n += s.count;
  return n;
}

/** How many of `count` would fit without changing anything. */
export function roomFor(pack: readonly PackSlot[], slots: number, item: string, count: number): number {
  const stack = itemDef(item).stack;
  let room = 0;
  for (const s of pack) if (s.item === item) room += Math.max(0, stack - s.count);
  room += Math.max(0, slots - pack.length) * stack;
  return Math.min(count, room);
}

/** Adds as many as fit (topping up existing stacks first). Returns how many went in. */
export function addToPack(pack: PackSlot[], slots: number, item: string, count: number): number {
  const stack = itemDef(item).stack;
  let left = count;
  for (const s of pack) {
    if (left <= 0) break;
    if (s.item !== item) continue;
    const take = Math.min(left, stack - s.count);
    if (take > 0) {
      s.count += take;
      left -= take;
    }
  }
  while (left > 0 && pack.length < slots) {
    const take = Math.min(left, stack);
    pack.push({ item, count: take });
    left -= take;
  }
  return count - left;
}

/** Removes `count` of `item`, emptiest stacks first. All or nothing. */
export function removeFromPack(pack: PackSlot[], item: string, count: number): boolean {
  if (count <= 0) return true;
  if (countInPack(pack, item) < count) return false;
  let left = count;
  const order = pack.map((s, i) => ({ s, i })).filter((x) => x.s.item === item).sort((a, b) => a.s.count - b.s.count);
  for (const { s } of order) {
    const take = Math.min(left, s.count);
    s.count -= take;
    left -= take;
    if (left === 0) break;
  }
  for (let i = pack.length - 1; i >= 0; i--) if (pack[i].count <= 0) pack.splice(i, 1);
  return true;
}

const KIND_ORDER: Record<ItemKind, number> = { consumable: 0, oddment: 1, trinket: 2, key: 3 };
const RARITY_ORDER: Record<Rarity, number> = { epic: 0, rare: 1, uncommon: 2, common: 3 };

/** Merges stacks and sorts: food first, then oddments; rarer first, then by name. */
export function sortPack(pack: PackSlot[]): void {
  const totals = new Map<string, number>();
  for (const s of pack) totals.set(s.item, (totals.get(s.item) ?? 0) + s.count);
  const items = [...totals.keys()].sort((a, b) => {
    const da = itemDef(a);
    const db = itemDef(b);
    return KIND_ORDER[da.kind] - KIND_ORDER[db.kind] || RARITY_ORDER[da.rarity] - RARITY_ORDER[db.rarity] || da.name.localeCompare(db.name);
  });
  pack.length = 0;
  for (const item of items) {
    let left = totals.get(item) ?? 0;
    const stack = itemDef(item).stack;
    while (left > 0) {
      const take = Math.min(left, stack);
      pack.push({ item, count: take });
      left -= take;
    }
  }
}
