// Shops (buy / sell / upgrades / baskets / Tuft's trinket trades), the bounty
// board by the Hollow gate, and the trophy wall in the Kettle and Wick.
import { COLLECTIBLES, NPCS, WEAPONS, type CollectibleId, type WeaponId } from '../data/roster';
import { BOUNTIES, type BountyId } from '../sim/data/bounties';
import { itemDef, TRINKETS, type TrinketId } from '../sim/data/items';
import { SHOP_GREETING, type ShopNpc } from '../sim/data/shops';
import { WEAPON_TIER_MAX } from '../sim/data/weapons';
import type { ShopEntry } from '../sim/shop';
import type { BountyStatus } from '../sim/sim';
import { detailHead, useText } from './win-bag';
import { trinketText } from './win-char';
import { ICON } from './icons';
import { itemIcon } from './itemicons';
import { acornIcon, empty, esc, fmt, header, listKey, meter, pips, shortReason, stepId, tabs, Win, type TapKind, type WinHost } from './win-kit';

type ShopTab = 'buy' | 'sell';
const BUY_LABEL: Record<ShopNpc, string> = { marigold: 'Buy', dunmow: 'Menu', glim: 'Buy', maeve: 'Upgrades', osier: 'Baskets', tuft: 'Trinkets' };
const COL_IDS = Object.keys(COLLECTIBLES) as CollectibleId[];

/** What a shop entry costs, as inline icons and numbers. */
function priceHtml(e: ShopEntry): string {
  const parts: string[] = [];
  if (e.cost.acorns > 0) parts.push(`${ICON.acorn}<span>${fmt(e.cost.acorns)}</span>`);
  for (const k of COL_IDS) { const n = e.cost.collectibles?.[k]; if (n) parts.push(`<span class="wx-ci">${itemIcon(k)}</span><span>${n}</span>`); }
  return parts.join('') || 'Free';
}

export class ShopWin extends Win {
  private tab: ShopTab = 'buy';
  private sel: string | null = null;
  private msg = '';
  private confirm = false;
  /** the pack row the keys have picked on the sell page (-1: none yet) */
  private sellSel = -1;

  constructor(host: WinHost, private npc: ShopNpc) {
    super(host, 'shop');
    const stock = this.g.sim.shopStock(npc);
    this.sel = (stock.find((e) => !e.locked && e.affordable) ?? stock.find((e) => !e.locked) ?? stock[0])?.id ?? null;
  }

  protected html(): string {
    const sim = this.g.sim, npc = this.npc;
    const title = `<h2>${esc(NPCS[npc].name)}<small>${esc(SHOP_GREETING[npc])}</small></h2>`;
    const right = npc === 'tuft'
      ? COL_IDS.map((k) => `<div class="acorns wx-col-${k}" title="${COLLECTIBLES[k].name}">${itemIcon(k)}<b>${sim.collectibleBalance(k)}</b></div>`).join('')
      : `<div class="acorns">${ICON.acorn}<b>${fmt(sim.state.acorns)}</b></div>`;
    const strip = npc === 'tuft' ? '' : tabs([['buy', BUY_LABEL[npc]], ['sell', 'Sell']], this.tab);
    const body = this.tab === 'buy' ? this.buyBody() : this.sellBody();
    return header(this.mode, title, right, strip) + body;
  }

  // ------------------------------------------------------------ buy
  private groups(stock: ShopEntry[]): [string, ShopEntry[]][] {
    const by = (t: ShopEntry['type'][]): ShopEntry[] => stock.filter((e) => t.includes(e.type));
    switch (this.npc) {
      case 'marigold': return [['Weapons', by(['weapon'])], ['For the road', by(['goods'])]];
      case 'maeve': return [['The kiln', by(['kiln'])], ['Weapon upgrades', by(['upgrade'])]];
      case 'osier': return [['Baskets', by(['pack'])]];
      case 'tuft': return [['Trinkets', by(['trinket'])]];
      default: return [[this.npc === 'dunmow' ? 'Hot from the hearth' : 'On the stall', stock]];
    }
  }

  private icon(e: ShopEntry): string {
    if (e.type === 'upgrade') return itemIcon(e.id.slice('upgrade:'.length));
    if (e.type === 'kiln') return `<span class="wx-c-ember">${ICON.flame}</span>`;
    if (e.type === 'pack') return itemIcon('teasels_basket');
    return itemIcon(e.id);
  }

  private statLine(e: ShopEntry): string {
    switch (e.type) {
      case 'weapon': { const w = WEAPONS[e.id as WeaponId]; return esc(`${w.kind === 'melee' ? 'Melee' : 'Ranged'} · skill: ${w.skill}`); }
      case 'goods': { const u = itemDef(e.id).use; return esc((u && useText(u)[0]) || e.blurb); }
      case 'upgrade': { const w = e.id.slice('upgrade:'.length) as WeaponId; const tier = this.g.sim.state.weapons[w] ?? 0; return `${pips(tier, WEAPON_TIER_MAX)}<span>${tier >= WEAPON_TIER_MAX ? 'Fully upgraded' : '+12% damage'}</span>`; }
      case 'kiln': return pips(this.g.sim.state.kilnTier, 5) + '<span>Every weapon hotter</span>';
      case 'pack': return esc(e.blurb);
      case 'trinket': return esc(trinketText(TRINKETS[e.id as TrinketId].bonus).join(', '));
    }
  }

  private buyBody(): string {
    const stock = this.g.sim.shopStock(this.npc);
    let list = '';
    let first = true;
    for (const [label, rows] of this.groups(stock)) {
      if (!rows.length) continue;
      list += `<h5${first ? '' : ' class="wx-gap"'}>${label}</h5>`;
      first = false;
      list += rows.map((e) => {
        const dis = !!e.locked || !e.affordable;
        const p = e.locked ? `<span class="wx-why">${esc(shortReason(e.locked))}</span>` : `<span class="${e.affordable ? '' : 'bad'} wx-price">${priceHtml(e)}</span>`;
        return `<div class="row${this.sel === e.id ? ' sel' : ''}${dis ? ' dis' : ''}" data-t="item" data-id="${esc(e.id)}"><div class="ico">${this.icon(e)}</div><div class="t"><b>${esc(e.name)}</b><small class="wx-line">${this.statLine(e)}</small></div><div class="p">${p}</div></div>`;
      }).join('');
    }
    if (!list) list = empty('Nothing on the shelves today.');
    return `<div class="body split"><div class="scroll">${list}</div><div class="side">${this.buyDetail(stock)}</div></div>`;
  }

  private buyDetail(stock: ShopEntry[]): string {
    const e = stock.find((x) => x.id === this.sel);
    if (!e) return `<div class="scroll">${empty('Pick something to look at it closely.')}</div>`;
    const sim = this.g.sim;
    const kicker = e.type === 'weapon' ? 'Weapon' : e.type === 'goods' ? 'Provisions' : e.type === 'upgrade' ? 'Upgrade' : e.type === 'kiln' ? 'The kiln' : e.type === 'pack' ? 'Basket' : 'Trinket';
    let body = detailHead(this.icon(e), e.name, kicker) + `<p class="wx-flav">${esc(e.blurb)}</p>`;
    if (e.type === 'goods') {
      const u = itemDef(e.id).use;
      if (u) body += useText(u).map((t) => `<div class="kv"><span>${esc(t)}</span></div>`).join('');
      body += `<div class="kv"><span>In your pack</span><b>${fmt(sim.countItem(e.id))}</b></div>`;
    }
    if (e.type === 'trinket') body += trinketText(TRINKETS[e.id as TrinketId].bonus).map((t) => `<div class="kv"><span>${esc(t)}</span><b>${ICON.check}</b></div>`).join('');
    if (!e.locked || !e.owned) {
      body += `<h5 class="wx-gap">Costs</h5>`;
      const line = (icon: string, name: string, need: number, have: number): string =>
        `<div class="kv"><span class="wx-costname">${icon}${esc(name)}</span><b class="${have >= need ? 'good' : 'bad'}">${fmt(Math.min(have, 99999))} / ${fmt(need)}</b></div>`;
      if (e.cost.acorns > 0) body += line(acornIcon(), 'Brass acorns', e.cost.acorns, sim.state.acorns);
      for (const [id, n] of Object.entries(e.cost.items ?? {})) if (n) body += line(`<span class="wx-ci">${itemIcon(id)}</span>`, itemDef(id).name, n, sim.countItem(id));
      for (const k of COL_IDS) { const n = e.cost.collectibles?.[k]; if (n) body += line(`<span class="wx-ci">${itemIcon(k)}</span>`, COLLECTIBLES[k].name, n, sim.collectibleBalance(k)); }
      if (!e.cost.acorns && !e.cost.items && !e.cost.collectibles) body += `<p class="muted">Nothing at all.</p>`;
      // what the purse will hold afterwards, before the button is pressed
      if (e.cost.acorns > 0 && e.affordable && !e.locked) body += `<div class="kv"><span class="wx-costname">${acornIcon()}Left in your purse</span><b>${fmt(sim.state.acorns - e.cost.acorns)}</b></div>`;
    }
    if (this.msg) body += `<p class="bad wx-msg">${esc(this.msg)}</p>`;
    const verb = this.npc === 'tuft' ? 'Trade' : e.type === 'upgrade' || e.type === 'kiln' ? 'Upgrade' : 'Buy';
    let btn: string;
    if (e.locked) btn = `<div class="btn plain dis">${esc(e.owned ? 'Already yours' : e.locked)}</div>`;
    else if (!e.affordable) btn = `<div class="btn plain dis">${this.npc === 'tuft' ? 'Not enough treasures yet' : e.cost.items && Object.keys(e.cost.items).length && sim.state.acorns >= e.cost.acorns ? 'You need more oddments' : 'Not enough acorns'}</div>`;
    else btn = `<div class="btn green" data-t="buy">${verb}${e.cost.acorns > 0 ? ` · ${ICON.acorn}${fmt(e.cost.acorns)}` : ''}</div>`;
    return `<div class="scroll">${body}</div><div class="acts">${btn}</div>`;
  }

  // ------------------------------------------------------------ sell
  private sellBody(): string {
    const pack = this.g.sim.state.pack;
    let list = '';
    if (!pack.length) list = empty('Your pack is empty. Nothing to sell but a smile.');
    else {
      list = `<p class="muted wx-note">Tap to sell one. Hold to sell the whole stack.</p>` + pack.map((st, i) => {
        const d = itemDef(st.item);
        const can = d.sell > 0;
        return `<div class="row${can ? '' : ' dis'}${i === this.sellSel ? ' sel' : ''}" ${can ? `data-t="sell" data-long data-i="${i}"` : ''} data-row="${i}"><div class="ico">${itemIcon(st.item)}</div><div class="t"><b>${esc(d.name)}</b><small>${st.count > 1 ? `×${st.count} · ` : ''}${can ? `stack worth ${fmt(d.sell * st.count)}` : 'Not for selling'}</small></div><div class="p">${can ? `${ICON.acorn}${fmt(d.sell)}` : ''}</div></div>`;
      }).join('');
    }
    const odd = pack.filter((s) => itemDef(s.item).kind === 'oddment');
    const n = odd.reduce((a, s) => a + s.count, 0), worth = odd.reduce((a, s) => a + s.count * itemDef(s.item).sell, 0);
    const side = `<div class="scroll"><h3><small>Selling to</small>${esc(NPCS[this.npc].name)}</h3>` +
      `<div class="kv"><span>Oddments in your pack</span><b>${fmt(n)}</b></div>` +
      `<div class="kv"><span>All together worth</span><b>${acornIcon()} ${fmt(worth)}</b></div>` +
      `<p class="muted">Maeve wants some oddments for upgrades. Keep a few of each if you plan to visit her kiln.</p></div>` +
      `<div class="acts"><div class="btn ${n ? (this.confirm ? 'red' : '') : 'plain dis'}" data-t="sellall">${this.confirm ? `Really sell all ${fmt(n)}?` : 'Sell all oddments'}</div></div>`;
    return `<div class="body split"><div class="scroll">${list}</div><div class="side">${side}</div></div>`;
  }

  override back(): boolean {
    if (!this.confirm && !this.msg) return false;
    this.confirm = false;
    this.msg = '';
    this.render();
    return true;
  }

  /** The buy page's rows in the order they are drawn. */
  private buyOrder(): string[] {
    return this.groups(this.g.sim.shopStock(this.npc)).flatMap(([, rows]) => rows.map((e) => e.id));
  }
  /** Pack rows that can be sold, by index. */
  private sellable(): number[] {
    return this.g.sim.state.pack.flatMap((st, i) => (itemDef(st.item).sell > 0 ? [i] : []));
  }

  private setTab(tab: ShopTab): void {
    this.tab = tab;
    this.confirm = false;
    this.msg = '';
    this.sellSel = -1;
  }

  /** Keys: Up/Down (or W/S) pick a row, E or Enter buys or sells one, Tab turns between buying and selling. */
  override key(code: string, repeat: boolean): boolean {
    const k = listKey(code, repeat);
    if (!k) return false;
    if (k === 'tab') {
      if (this.npc === 'tuft') return true;
      this.setTab(this.tab === 'buy' ? 'sell' : 'buy');
      if (this.tab === 'sell') this.sellSel = this.sellable()[0] ?? -1;
      this.host.sfx('ui_tap');
      this.render();
      return true;
    }
    if (k === 'use') {
      if (this.tab === 'buy') this.buy();
      else if (this.sellSel >= 0) this.sell(this.sellSel, false);
      else { this.sellSel = this.sellable()[0] ?? -1; this.render(); }
      return true;
    }
    const d = k === 'up' ? -1 : 1;
    if (this.tab === 'buy') { this.sel = stepId(this.buyOrder(), this.sel, d); this.msg = ''; }
    else this.sellSel = stepId(this.sellable(), this.sellSel >= 0 ? this.sellSel : null, d) ?? -1;
    this.host.sfx('ui_tap');
    this.render();
    this.reveal('.body > .scroll .row.sel');
    return true;
  }

  private buy(): void {
    if (!this.sel) return;
    const r = this.g.sim.buy(this.npc, this.sel);
    if (!r.ok) { this.msg = r.reason ?? 'That didn’t work.'; this.g.sfx('ui_error'); this.render(); return; }
    this.msg = '';
    this.g.sfx('ui_buy');
    this.render();
    this.flash(`.row[data-id="${CSS.escape(this.sel)}"]`);
  }

  private sell(i: number, all: boolean): void {
    const sim = this.g.sim, st = sim.state.pack[i];
    if (!st) return;
    const got = sim.sellItem(st.item, all ? st.count : 1);
    this.g.sfx(got > 0 ? 'ui_buy' : 'ui_error');
    this.confirm = false;
    // a stack sold out: the keys move on to the row that took its place (or the last one)
    if (this.sellSel >= 0) { const left = this.sellable(); this.sellSel = left.includes(this.sellSel) ? this.sellSel : left.find((j) => j >= this.sellSel) ?? left[left.length - 1] ?? -1; }
    this.render();
    this.flash(`.row[data-row="${i}"]`);
  }

  protected onTap(t: HTMLElement, kind: TapKind): void | 'quiet' {
    const sim = this.g.sim;
    switch (t.dataset.t) {
      case 'tab': this.setTab(t.dataset.id as ShopTab); break;
      case 'item': this.sel = t.dataset.id ?? null; this.msg = ''; break;
      case 'buy': this.buy(); return 'quiet';
      case 'sell': {
        const i = Number(t.dataset.i);
        if (this.sellSel >= 0) this.sellSel = i;
        this.sell(i, kind === 'long');
        return 'quiet';
      }
      case 'sellall': {
        if (!this.confirm) { this.confirm = true; break; }
        this.confirm = false;
        let got = 0;
        for (const st of [...sim.state.pack]) if (itemDef(st.item).kind === 'oddment') got += sim.sellItem(st.item, st.count);
        this.g.sfx(got > 0 ? 'ui_buy' : 'ui_error');
        this.render();
        return 'quiet';
      }
      default: return 'quiet';
    }
    this.render();
  }
}

// ---------------------------------------------------------------- bounty board
type BountyTab = 'hunt' | 'elite';

function bountyOrder(a: BountyStatus): number {
  if (a.ready) return 0;
  if (a.claimed) return 3;
  return a.have > 0 ? 1 : 2;
}

export class BountyWin extends Win {
  private tab: BountyTab = 'hunt';
  /** the notice the keys have picked */
  private sel: BountyId | null = null;

  constructor(host: WinHost) {
    super(host, 'bounty');
    const board = this.g.sim.bountyBoard();
    if (!board.some((b) => b.def.type === 'hunt' && b.ready) && board.some((b) => b.def.type === 'elite' && b.ready)) this.tab = 'elite';
  }

  protected html(): string {
    const sim = this.g.sim;
    const board = sim.bountyBoard();
    const ready = (t: BountyTab): boolean => board.some((b) => b.def.type === t && b.ready);
    const strip = tabs([['hunt', 'Hunts', ready('hunt')], ['elite', 'Wanted', ready('elite')]], this.tab);
    const right = `<div class="acorns">${ICON.acorn}<b>${fmt(sim.state.acorns)}</b></div>`;
    const list = this.list(board).map((b) => this.row(b)).join('');
    return header(this.mode, '<h2>Bounty Board</h2>', right, strip) + `<div class="body"><div class="scroll">${list}</div></div>`;
  }

  /** This page's notices, ready ones first. */
  private list(board = this.g.sim.bountyBoard()): BountyStatus[] {
    return board.filter((b) => b.def.type === this.tab)
      .sort((a, b) => bountyOrder(a) - bountyOrder(b) || (b.have / b.def.need) - (a.have / a.def.need) || a.def.level - b.def.level);
  }

  /** Keys: Up/Down pick a notice, E or Enter claims it, Tab turns between hunts and the wanted. */
  override key(code: string, repeat: boolean): boolean {
    const k = listKey(code, repeat);
    if (!k) return false;
    if (k === 'tab') { this.tab = this.tab === 'hunt' ? 'elite' : 'hunt'; this.sel = null; }
    else if (k === 'use') {
      const b = this.list().find((x) => x.def.id === this.sel) ?? this.list().find((x) => x.ready);
      if (b?.ready) this.claim(b.def.id); else this.g.sfx('ui_error');
      return true;
    } else this.sel = stepId(this.list().map((b) => b.def.id), this.sel, k === 'up' ? -1 : 1);
    this.host.sfx('ui_tap');
    this.render();
    this.reveal('.row.hk-kb');
    return true;
  }

  private claim(id: BountyId): void {
    if (!this.g.sim.claimBounty(id)) { this.g.sfx('ui_error'); return; }
    this.g.sfx('ui_buy');
    this.g.audio.stinger('quest_complete');
    this.render();
    this.flash(`.row[data-row="${id}"]`);
  }

  private row(b: BountyStatus): string {
    const d = b.def, s = this.g.sim.state;
    const earned = s.titles.includes(d.title);
    const title = earned ? `Title earned: “${esc(d.title)}”` : `The first one earns the title “${esc(d.title)}”`;
    const right = b.claimed ? `<span class="wx-tag wx-tag-plain">On the inn wall</span>` : b.ready ? `<div class="btn green" data-t="claim" data-id="${d.id}">${ICON.check}Claim</div>` : '';
    return `<div class="row wx-wrap${b.claimed ? ' dis' : ''}${b.ready ? ' sel' : ''}${this.sel === d.id ? ' hk-kb' : ''}" data-row="${d.id}">` +
      `<div class="ico">${b.claimed ? ICON.trophy : ICON.skull}</div>` +
      `<div class="t"><b>${esc(d.name)}</b><small>${esc(d.notice)}</small></div>` +
      `<div class="p">${ICON.acorn}${fmt(d.acorns)}</div>` +
      `<div class="wx-prog">${meter(b.claimed ? 1 : b.have / d.need)}<b>${b.claimed ? d.need : b.have}/${d.need}</b><span class="chip wx-xpchip">${ICON.star}${fmt(d.xp)} xp</span></div>` +
      `<div class="wx-prog"><span class="muted wx-title">${title}</span>${right}</div></div>`;
  }

  protected onTap(t: HTMLElement, _k: TapKind): void | 'quiet' {
    switch (t.dataset.t) {
      case 'tab': this.tab = t.dataset.id as BountyTab; this.sel = null; break;
      case 'claim': this.claim(t.dataset.id as BountyId); return 'quiet';
      default: return 'quiet';
    }
    this.render();
  }
}

// ---------------------------------------------------------------- trophy wall
export class TrophyWin extends Win {
  constructor(host: WinHost) { super(host, 'trophies'); }

  protected html(): string {
    const ids = this.g.sim.state.trophies;
    const n = ids.length, total = Object.keys(BOUNTIES).length;
    const body = n
      ? `<h5>${n} of ${total} hooks filled</h5><div class="wx-trophies">${ids.map((id) => {
        const d = BOUNTIES[id];
        return `<div class="wx-trophy"><div class="ico">${ICON.trophy}</div><div class="t"><b>${esc(d.trophy)}</b><small>From the ${esc(d.name.replace(/^Wanted: /, 'notice for '))}</small><span class="chip">“${esc(d.title)}”</span></div></div>`;
      }).join('')}</div>`
      : empty('The wall is bare. Dunmow has the hooks up ready, and a hammer, and hopes.');
    return header(this.mode, '<h2>The Trophy Wall</h2>') + `<div class="body"><div class="scroll">${body}</div></div>`;
  }

  protected onTap(): 'quiet' { return 'quiet'; }

  /** Up/Down scroll the wall. */
  override key(code: string): boolean {
    const k = listKey(code, false);
    if (k !== 'up' && k !== 'down') return false;
    const s = this.el.querySelector<HTMLElement>('.scroll');
    if (s) s.scrollTop += k === 'up' ? -120 : 120;
    return true;
  }
}
