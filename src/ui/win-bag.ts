// The pack: a grid of stacks, key items, collectibles, and a detail pane.
import { COLLECTIBLES, type CollectibleId } from '../data/roster';
import { itemDef, type ItemDef, type UseDef } from '../sim/data/items';
import { ICON, WICON } from './icons';
import { itemFlavour, itemIcon, itemName } from './itemicons';
import { acornIcon, empty, esc, fmt, header, meter, pct, Win, type TapKind, type WinHost } from './win-kit';

const KIND: Record<ItemDef['kind'], string> = { oddment: 'Oddment', consumable: 'Provisions', trinket: 'Trinket', key: 'Key item' };
const RARITY: Record<ItemDef['rarity'], string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic' };

/** What a consumable does, in plain words. */
export function useText(u: UseDef, hp?: { now: number; max: number }): string[] {
  const out: string[] = [];
  if (u.heal) out.push(u.heal >= 1 ? 'Heals you fully' : `Heals ${pct(u.heal)} of your health`);
  // with the hero's health to hand, the share is worked out: what this bite would put back right now
  if (u.heal && hp) {
    const gain = Math.min(hp.max - hp.now, Math.round(hp.max * Math.min(1, u.heal)));
    out.push(gain <= 0 ? 'You are at full health' : `Now: +${gain} health, to ${hp.now + gain} of ${hp.max}`);
  }
  if (u.regen) out.push(`Heals ${pct(u.regen.fraction)} more over ${u.regen.seconds} seconds`);
  if (u.relight) out.push('Relights your flame anywhere');
  if (u.glide) out.push('One more glide while in the air');
  if (u.boarTreat) out.push('Boars will follow you for it');
  if (u.light) out.push(`A soft light for ${Math.round(u.light / 60)} minutes`);
  if (u.buff) {
    const t = u.buff.seconds >= 120 ? `${Math.round(u.buff.seconds / 60)} minutes` : `${u.buff.seconds} seconds`;
    const what = u.buff.stat === 'moveSpeed' ? 'faster on your feet' : u.buff.stat === 'fireBonus' ? 'hotter flame' : 'more power';
    out.push(`${pct(u.buff.amount)} ${what} for ${t}`);
  }
  return out;
}

/** Big icon, small kicker line and name, for detail panes. */
export const detailHead = (icon: string, name: string, kicker: string): string =>
  `<div class="wx-detail"><div class="wx-big">${icon}</div><h3><small>${kicker}</small>${esc(name)}</h3></div>`;

type Sel = { kind: 'slot'; i: number } | { kind: 'key'; id: string } | { kind: 'col'; id: CollectibleId } | null;

export class BagWin extends Win {
  private sel: Sel = null;

  constructor(host: WinHost) {
    super(host, 'bag');
    if (this.g.sim.state.pack.length) this.sel = { kind: 'slot', i: 0 };
  }

  protected html(): string {
    const sim = this.g.sim, s = sim.state, slots = sim.packSlots();
    const right = `<div class="acorns">${ICON.acorn}<b>${fmt(s.acorns)}</b></div>`;
    let grid = '';
    // (a quest's gift can squeeze in past the last slot: every stack shows, so it can be used or sold)
    for (let i = 0; i < Math.max(slots, s.pack.length); i++) {
      const st = s.pack[i];
      if (!st) { grid += '<div class="slot empty"></div>'; continue; }
      const d = itemDef(st.item);
      const on = this.sel?.kind === 'slot' && this.sel.i === i;
      grid += `<div class="slot${d.rarity !== 'common' ? ` r-${d.rarity}` : ''}${on ? ' sel' : ''}" data-t="slot" data-i="${i}" aria-label="${esc(d.name)}"><div class="ico">${itemIcon(st.item)}</div>${st.count > 1 ? `<b class="n">${st.count}</b>` : ''}</div>`;
    }
    const keys = Object.entries(s.keyItems).filter(([, n]) => n > 0);
    const keyRows = keys.length
      ? keys.map(([id, n]) => this.row('key', id, itemIcon(id), itemName(id), n > 1 ? `×${n}` : 'Keeps no slot', this.sel?.kind === 'key' && this.sel.id === id)).join('')
      : `<p class="muted wx-note">Nothing yet. Keys and things folk give you go here, and never take a slot.</p>`;
    const cols = (Object.keys(COLLECTIBLES) as CollectibleId[]).map((k) => {
      const c = COLLECTIBLES[k], found = s.collectibles[k].length;
      return this.row('col', k, itemIcon(k), c.name, `${found} of ${c.total} found · ${sim.collectibleBalance(k)} to trade`, this.sel?.kind === 'col' && this.sel.id === k, meter(found / c.total));
    }).join('');
    return header(this.mode, '<h2>Pack</h2>', right) +
      `<div class="body split"><div class="scroll">` +
      `<div class="wx-bar"><h5>${s.pack.length} of ${slots} slots</h5><div class="btn plain wx-sm" data-t="sort">${WICON.sort}Sort</div></div>` +
      `<div class="grid">${grid}</div>` +
      `<h5 class="wx-gap">Key items</h5>${keyRows}` +
      `<h5 class="wx-gap">Treasures</h5>${cols}` +
      `</div><div class="side">${this.detail()}</div></div>`;
  }

  private row(t: string, id: string, icon: string, name: string, small: string, on: boolean, extra = ''): string {
    return `<div class="row${on ? ' sel' : ''}" data-t="${t}" data-id="${id}"><div class="ico">${icon}</div><div class="t"><b>${esc(name)}</b><small>${esc(small)}</small>${extra}</div></div>`;
  }

  private detail(): string {
    const sim = this.g.sim, sel = this.sel;
    if (sel?.kind === 'slot') {
      const st = sim.state.pack[sel.i];
      if (st) {
        const d = itemDef(st.item);
        const uses = d.use ? useText(d.use, { now: Math.ceil(this.g.sim.state.hp), max: Math.round(this.g.sim.stats().maxHp) }) : [];
        const body = detailHead(itemIcon(st.item), d.name, `${KIND[d.kind]} · ${RARITY[d.rarity]}`) +
          `<p class="wx-flav">${esc(d.flavour)}</p>` +
          uses.map((u) => `<div class="kv"><span>${esc(u)}</span></div>`).join('') +
          `<div class="kv"><span>In your pack</span><b>${fmt(sim.countItem(st.item))}</b></div>` +
          `<div class="kv"><span>Sells for</span><b>${d.sell > 0 ? `${acornIcon()} ${fmt(d.sell)} each` : 'Not for selling'}</b></div>`;
        const acts = d.use ? `<div class="acts"><div class="btn green" data-t="use">${ICON.heart}Use one</div></div>` : '';
        return `<div class="scroll">${body}</div>${acts}`;
      }
    }
    if (sel?.kind === 'key') {
      return `<div class="scroll">${detailHead(itemIcon(sel.id), itemName(sel.id), 'Key item')}<p class="wx-flav">${esc(itemFlavour(sel.id) || 'Somebody will be glad to see this.')}</p><p class="muted">Key items take no room and cannot be sold.</p></div>`;
    }
    if (sel?.kind === 'col') {
      const c = COLLECTIBLES[sel.id], s = sim.state;
      return `<div class="scroll">${detailHead(itemIcon(sel.id), c.name, 'Treasure')}<p class="wx-flav">${esc(c.blurb)}</p>` +
        `<div class="kv"><span>Found</span><b>${s.collectibles[sel.id].length} of ${c.total}</b></div>` +
        `<div class="kv"><span>Spent at Tuft’s</span><b>${s.collectiblesSpent[sel.id]}</b></div>` +
        `<p class="muted">Tuft the moss spirit trades trinkets for these.</p></div>`;
    }
    return `<div class="scroll">${empty(sim.state.pack.length ? 'Tap something in your pack to look at it closely.' : 'Your pack is empty. Whatever you pick up out in the hills lands here.')}</div>`;
  }

  protected onTap(t: HTMLElement, _k: TapKind): void | 'quiet' {
    const sim = this.g.sim;
    switch (t.dataset.t) {
      case 'slot': this.sel = { kind: 'slot', i: Number(t.dataset.i) }; break;
      case 'key': this.sel = { kind: 'key', id: t.dataset.id! }; break;
      case 'col': this.sel = { kind: 'col', id: t.dataset.id as CollectibleId }; break;
      case 'sort':
        sim.sortPack();
        this.sel = sim.state.pack.length ? { kind: 'slot', i: 0 } : null;
        break;
      case 'use': {
        if (this.sel?.kind !== 'slot') return;
        const st = sim.state.pack[this.sel.i];
        if (!st || !this.g.useItem(st.item)) return 'quiet';
        if (!sim.state.pack[this.sel.i]) this.sel = sim.state.pack.length ? { kind: 'slot', i: Math.max(0, this.sel.i - 1) } : null;
        this.render();
        this.flash(`.slot[data-i="${this.sel?.kind === 'slot' ? this.sel.i : -1}"]`);
        return;
      }
      default: return 'quiet';
    }
    this.render();
  }
}
