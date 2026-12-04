// The character sheet: level and titles, stats in plain words, weapons with
// their moves, trinkets, the boar, play time and how far the morning has come.
import { FIRES, MAX_LEVEL, WEAPONS, type WeaponId } from '../data/roster';
import { TRINKETS, type TrinketBonus, type TrinketId } from '../sim/data/items';
import { WEAPON_PRICES } from '../sim/data/shops';
import { WEAPON_IDS, WEAPON_TIER_MAX } from '../sim/data/weapons';
import { detailHead } from './win-bag';
import { ICON } from './icons';
import { itemIcon } from './itemicons';
import { bonus, empty, esc, fmt, header, meter, pct, pips, playTime, tabs, Win, type TapKind, type WinHost } from './win-kit';

type Tab = 'you' | 'weapons' | 'trinkets';
const SPEED: Record<string, string> = { fast: 'Quick', medium: 'Steady', slow: 'Slow', heavy: 'Very heavy' };

/** A trinket's bonus in plain words. */
export function trinketText(b: TrinketBonus): string[] {
  const out: string[] = [];
  if (b.hpPct) out.push(`${pct(b.hpPct)} more health`);
  if (b.powerPct) out.push(`${pct(b.powerPct)} more power`);
  if (b.crit) out.push(`${pct(b.crit)} more critical chance`);
  if (b.critMult) out.push(`Critical hits ${pct(b.critMult)} harder`);
  if (b.fireBonus) out.push(`Flames burn ${pct(b.fireBonus)} hotter`);
  if (b.flameSeconds) out.push(`Flames last ${b.flameSeconds} seconds longer`);
  if (b.moveSpeed) out.push(`${pct(b.moveSpeed)} faster on your feet`);
  if (b.glide) out.push(`Glides last ${pct(b.glide)} longer`);
  if (b.acorns) out.push(`${pct(b.acorns)} more acorns from foes`);
  if (b.xp) out.push(`${pct(b.xp)} more experience from foes`);
  if (b.heal) out.push(`Food heals ${pct(b.heal)} more`);
  return out;
}

export class CharWin extends Win {
  private tab: Tab = 'you';
  private weapon: WeaponId;
  private trinket: TrinketId | null;

  constructor(host: WinHost) {
    super(host, 'char');
    const s = this.g.sim.state;
    this.weapon = s.equipped.melee;
    this.trinket = s.equippedTrinkets[0] ?? s.trinkets[0] ?? null;
  }

  protected html(): string {
    const strip = tabs([['you', 'You'], ['weapons', 'Weapons'], ['trinkets', 'Trinkets']], this.tab);
    const body = this.tab === 'you' ? this.you() : this.tab === 'weapons' ? this.weapons() : this.trinkets();
    return header(this.mode, '<h2>Character</h2>', '', strip) + body;
  }

  // ------------------------------------------------------------ you
  private you(): string {
    const sim = this.g.sim, s = sim.state, st = sim.stats();
    const max = s.level >= MAX_LEVEL;
    const xpLine = max ? 'The highest level there is' : `${fmt(s.xp)} of ${fmt(sim.xpToNext())} xp to level ${s.level + 1}`;
    const titles = s.titles.length
      ? `<div class="wx-chips">${s.titles.map((t, i) => `<span class="chip wx-tchip${s.activeTitle === t ? ' on' : ''}" data-t="title" data-i="${i}">${esc(t)}</span>`).join('')}${s.activeTitle ? `<span class="chip wx-tchip" data-t="title" data-i="-1">Wear none</span>` : ''}</div>`
      : `<p class="muted wx-note">Titles come from first meetings with the hills’ more memorable folk. Go and meet some.</p>`;
    const fireIds = Object.keys(FIRES);
    const lit = s.litFires.length, morning = sim.morningFraction();
    const boar = s.boar.tamed
      ? `<div class="kv"><span>Your boar</span><b>${esc(s.boar.name ?? 'Not named yet')}</b></div>` +
        `<div class="wx-name"><input type="text" maxlength="24" placeholder="Give your boar a name" value="${esc(s.boar.name ?? '')}" aria-label="Boar name"><div class="btn plain wx-sm" data-t="boarname">Name</div></div>`
      : `<div class="kv"><span>Your boar</span><b class="muted">Not tamed yet</b></div>`;
    // the plate stands in the left page's free half; on a phone held upright there is none, so it closes the list below
    const plate = (c: string): string => `<div class="wx-plate${c}" role="img" aria-label="The lamplighter’s apprentice on the sleeping yard, the only colour in it"></div>`;
    const left = `<div class="wx-hero"><div class="lvl">${s.level}</div><div class="t"><h3><small>Lamplighter’s apprentice</small>${s.activeTitle ? `“${esc(s.activeTitle)}”` : 'Level ' + s.level}</h3>${meter(max ? 1 : sim.xpFraction(), 'wx-xp')}<small class="muted">${xpLine}</small></div></div>` +
      `<h5 class="wx-gap">Titles</h5>${titles}` +
      `<h5 class="wx-gap">The morning</h5>` +
      `<div class="kv"><span>Fires lit</span><b>${lit} of ${fireIds.length}</b></div>${meter(lit / fireIds.length)}` +
      `<div class="kv"><span>The morning</span><b>${pct(morning)}</b></div>${meter(morning, 'wx-amber')}` +
      `<h5 class="wx-gap">Out and about</h5>${boar}` +
      `<div class="kv"><span>Time in the hills</span><b>${playTime(s.playTime)}</b></div>` +
      plate('');
    const kv = (k: string, v: string): string => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
    const more = (f: number): string => (Math.abs(f) < 0.005 ? 'as usual' : bonus(f));
    const right = `<h5>How you fare</h5>` +
      kv('Health', fmt(st.maxHp)) + kv('Power', String(st.power)) +
      kv('Critical chance', pct(st.critChance)) + kv('Critical hits do', `×${st.critMult.toFixed(2).replace(/0$/, '')}`) +
      kv('A flame adds', `${pct(st.fireBonus)} damage`) + kv('A flame lasts', `${Math.round(st.flameSeconds)} seconds`) +
      kv('Kiln heat', `${s.kilnTier} of 5`) +
      kv('Speed', pct(st.moveSpeedMult)) + kv('Glides', pct(st.glideMult)) +
      kv('Acorns from foes', more(st.acornMult - 1)) + kv('Experience from foes', more(st.xpMult - 1)) + kv('Food heals', more(st.healMult - 1)) + plate(' foot');
    return `<div class="body split"><div class="scroll wx-sheet">${left}</div><div class="side"><div class="scroll">${right}</div></div></div>`;
  }

  // ------------------------------------------------------------ weapons
  private weapons(): string {
    const s = this.g.sim.state;
    const list = (kind: 'melee' | 'ranged'): string => WEAPON_IDS.filter((w) => WEAPONS[w].kind === kind).map((w) => {
      const owned = w in s.weapons, on = this.weapon === w;
      const worn = s.equipped.melee === w || s.equipped.ranged === w;
      const small = owned ? `${pips(s.weapons[w] ?? 0, WEAPON_TIER_MAX)}${worn ? '<span class="wx-tag">Equipped</span>' : ''}` : `<span>From level ${WEAPONS[w].unlock}</span>`;
      return `<div class="row${on ? ' sel' : ''}${owned ? '' : ' dis'}" data-t="weapon" data-id="${w}"><div class="ico">${owned ? itemIcon(w) : ICON.lock}</div><div class="t"><b>${esc(WEAPONS[w].name)}</b><small class="wx-line">${small}</small></div>${owned ? `<div class="p">${fmt(this.g.sim.weaponStats(w).hit)}<small class="muted">/hit</small></div>` : ''}</div>`;
    }).join('');
    return `<div class="body split"><div class="scroll"><h5>Melee</h5>${list('melee')}<h5 class="wx-gap">Ranged</h5>${list('ranged')}</div><div class="side">${this.weaponDetail()}</div></div>`;
  }

  private weaponDetail(): string {
    const sim = this.g.sim, s = sim.state, w = this.weapon;
    const ws = sim.weaponStats(w), d = ws.data, def = WEAPONS[w];
    const head = detailHead(ws.owned ? itemIcon(w) : ICON.lock, def.name, `${d.kind === 'melee' ? 'Melee' : 'Ranged'} · ${SPEED[d.speed]}`);
    if (!ws.owned) {
      const how = WEAPON_PRICES[w] > 0 ? `Marigold sells it from level ${def.unlock}, for ${fmt(WEAPON_PRICES[w])} acorns.` : 'Someone in the Hollow will hand it to you.';
      return `<div class="scroll">${head}<p class="wx-flav">${esc(def.blurb)}</p><p class="muted">${how}</p></div>`;
    }
    const kv = (k: string, v: string): string => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
    const pellets = d.ranged?.pellets ?? 1;
    const chain = d.light.map((m, i) => `<span class="chip">${esc(m.name)} <b>${fmt(ws.light[i])}</b></span>`).join('');
    const body = head + `<p class="wx-flav">${esc(def.blurb)}</p>` +
      kv('Upgrades', pips(ws.tier, WEAPON_TIER_MAX)) +
      kv('Each hit', `${fmt(ws.hit)}${pellets > 1 ? ` × ${pellets} cinders` : ''}`) +
      kv('Damage a second', `about ${fmt(ws.dps)}`) +
      (d.ranged ? kv('Reach', `${d.ranged.maxRange} m`) : '') +
      `<h5 class="wx-gap">Light chain</h5><div class="wx-chips">${chain}</div>` +
      `<h5 class="wx-gap">Heavy</h5>` + kv(esc(d.heavy.name), `${fmt(ws.heavy)} <small class="muted">hold</small>`) +
      `<h5 class="wx-gap">Skill</h5>` + kv(esc(d.skill.name), `${fmt(ws.skill)}${d.skill.hits ? ` × ${d.skill.hits}` : ''}`) +
      `<p class="wx-flav">${esc(d.skill.blurb)}</p><p class="muted">Ready again after ${d.skill.cooldown} seconds.</p>`;
    const worn = s.equipped.melee === w || s.equipped.ranged === w;
    const acts = `<div class="acts"><div class="btn ${worn ? 'plain dis' : 'green'}" data-t="equip">${worn ? `${ICON.check}Equipped` : `Equip as ${d.kind}`}</div></div>`;
    return `<div class="scroll">${body}</div>${acts}`;
  }

  // ------------------------------------------------------------ trinkets
  private trinkets(): string {
    const s = this.g.sim.state;
    const slot = (i: 0 | 1): string => {
      const t = s.equippedTrinkets[i];
      if (!t) return `<div class="row wx-slotrow"><div class="ico wx-dash"></div><div class="t"><b class="muted">Empty</b><small>Slot ${i + 1}</small></div></div>`;
      return `<div class="row${this.trinket === t ? ' sel' : ''}" data-t="trinket" data-id="${t}"><div class="ico">${itemIcon(t)}</div><div class="t"><b>${esc(TRINKETS[t].name)}</b><small>Slot ${i + 1} · ${esc(trinketText(TRINKETS[t].bonus)[0] ?? '')}</small></div></div>`;
    };
    const owned = s.trinkets.length
      ? s.trinkets.map((t) => {
        const worn = s.equippedTrinkets.includes(t);
        return `<div class="row${this.trinket === t ? ' sel' : ''}" data-t="trinket" data-id="${t}"><div class="ico">${itemIcon(t)}</div><div class="t"><b>${esc(TRINKETS[t].name)}</b><small class="wx-line">${esc(trinketText(TRINKETS[t].bonus).join(', '))}</small></div>${worn ? '<span class="wx-tag">Worn</span>' : ''}</div>`;
      }).join('')
      : `<p class="muted wx-note">No trinkets yet. Tuft the moss spirit trades them for dewdrops, glowstones and songstones.</p>`;
    return `<div class="body split"><div class="scroll"><h5>Worn</h5>${slot(0)}${slot(1)}<h5 class="wx-gap">Your trinkets</h5>${owned}</div><div class="side">${this.trinketDetail()}</div></div>`;
  }

  private trinketDetail(): string {
    const s = this.g.sim.state, t = this.trinket;
    if (!t || !s.trinkets.includes(t)) return `<div class="scroll">${empty('Two trinkets can be worn at once. Pick one to look at it.')}</div>`;
    const def = TRINKETS[t];
    const body = detailHead(itemIcon(t), def.name, `Trinket · ${def.rarity[0].toUpperCase()}${def.rarity.slice(1)}`) +
      `<p class="wx-flav">${esc(def.flavour)}</p>` + trinketText(def.bonus).map((b) => `<div class="kv"><span>${esc(b)}</span><b>${ICON.check}</b></div>`).join('');
    const at = s.equippedTrinkets.indexOf(t);
    const btn = (i: 0 | 1): string => {
      const other = s.equippedTrinkets[i];
      return `<div class="btn ${at === i ? 'plain dis' : 'green'}" data-t="wear" data-i="${i}">${at === i ? `${ICON.check}In slot ${i + 1}` : other ? `Swap into slot ${i + 1}` : `Wear in slot ${i + 1}`}</div>`;
    };
    const off = at >= 0 ? `<div class="btn plain" data-t="off">Take off</div>` : '';
    return `<div class="scroll">${body}</div><div class="acts">${btn(0)}${btn(1)}${off}</div>`;
  }

  // ------------------------------------------------------------ taps
  protected onTap(t: HTMLElement, _k: TapKind): void | 'quiet' {
    const sim = this.g.sim;
    switch (t.dataset.t) {
      case 'tab': this.tab = t.dataset.id as Tab; break;
      case 'title': {
        const i = Number(t.dataset.i);
        sim.setTitle(i < 0 ? null : sim.state.titles[i] ?? null);
        break;
      }
      case 'boarname': {
        const inp = this.el.querySelector<HTMLInputElement>('.wx-name input');
        if (!inp) return;
        sim.nameBoar(inp.value);
        inp.blur();
        break;
      }
      case 'weapon': this.weapon = t.dataset.id as WeaponId; break;
      case 'equip':
        if (!sim.equip(this.weapon)) { this.g.sfx('ui_error'); return 'quiet'; }
        this.g.sfx('ui_equip');
        this.render();
        this.flash(`.row[data-id="${this.weapon}"]`);
        return 'quiet';
      case 'trinket': this.trinket = t.dataset.id as TrinketId; break;
      case 'wear':
        if (!this.trinket || !sim.equipTrinket(this.trinket, Number(t.dataset.i) as 0 | 1)) { this.g.sfx('ui_error'); return 'quiet'; }
        this.g.sfx('ui_equip');
        this.render();
        return 'quiet';
      case 'off': {
        const at = this.trinket ? sim.state.equippedTrinkets.indexOf(this.trinket) : -1;
        if (at >= 0) sim.equipTrinket(null, at as 0 | 1);
        break;
      }
      default: return 'quiet';
    }
    this.render();
  }
}
