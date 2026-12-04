import { describe, expect, it } from 'vitest';
import { ENEMIES, WEAPONS, ZONES, type EnemyId, type WeaponId } from '../data/roster';
import { COUNTRIES, countryAt, KILN_TIERS, kilnCost, PACK_TIERS, UPGRADE_TIERS, upgradeCost } from './data/shops';
import { nudgeFlag, nudgeStep } from './nudges';
import { mulberry32 } from './rng';
import { Sim } from './sim';

const ODD = /[—–]/; // no em or en dashes in what the player reads

describe('weapon tiers want the drops of the country you are in (problem 54)', () => {
  const fromCountryAt = (item: string, L: number): boolean =>
    (Object.keys(ENEMIES) as EnemyId[]).some((e) => {
      if (!(ENEMIES[e].drops as readonly string[]).includes(item)) return false;
      const z = ENEMIES[e].zone;
      if (!(COUNTRIES as readonly string[]).includes(z)) return false;
      const [lo, hi] = ZONES[z as 'meadow'].band;
      return lo <= Math.min(L, 18) && Math.min(L, 18) <= hi;
    });

  it('every weapon and kiln tier wants drops of a country whose band holds the level it opens at, or the level you come to it', () => {
    for (let L = 1; L <= 20; L++) {
      for (const w of Object.keys(WEAPONS) as WeaponId[]) {
        for (let tier = 1; tier <= UPGRADE_TIERS.length; tier++) {
          const c = upgradeCost(w, tier, L), at = Math.max(L, c.minLevel);
          for (const item of Object.keys(c.items ?? {})) expect(fromCountryAt(item, at), `${w} +${tier} at level ${at} wants ${item}`).toBe(true);
        }
      }
      for (let tier = 1; tier <= KILN_TIERS.length; tier++) {
        const c = kilnCost(tier, L), at = Math.max(L, c.minLevel);
        for (const item of Object.keys(c.items ?? {})) expect(fromCountryAt(item, at), `kiln ${tier} at level ${at} wants ${item}`).toBe(true);
      }
    }
  });

  it('the late axe is the case the tester hit: +3 and on want the bog, the ridge and the downs, not the meadow', () => {
    expect(Object.keys(upgradeCost('axe', 3).items!)).toEqual(['wisp_glass', 'cold_wax']);
    expect(Object.keys(upgradeCost('axe', 4).items!)).toEqual(['crow_feather', 'wool_tuft']);
    expect(Object.keys(upgradeCost('axe', 5).items!)).toEqual(['bronze_bit', 'rune_chip']);
    // a weapon bought late starts at its own country, not the meadow's moss and caps
    expect(Object.keys(upgradeCost('billhooks', 1).items!)).toEqual(['crow_feather', 'wool_tuft']);
    expect(Object.keys(upgradeCost('greatsword', 1).items!)).not.toContain('moss_tuft');
    // and come to late, at level 20 with the hero on the downs, the axe +3 and the kiln's second tier want the downs
    expect(Object.keys(upgradeCost('axe', 3, 20).items!)).toEqual(['bronze_bit', 'rune_chip']);
    expect(Object.keys(kilnCost(2, 20).items!)).toEqual(['grave_ribbon']);
    expect(Object.keys(kilnCost(2, 8).items!)).toEqual(['toad_wart', 'reed_bundle']);
  });

  it('reads the country from the level bands', () => {
    expect([1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16, 18, 20].map(countryAt)).toEqual(
      ['meadow', 'meadow', 'thicket', 'thicket', 'bog', 'bog', 'quarry', 'quarry', 'ridge', 'ridge', 'downs', 'downs', 'downs']);
  });
});

describe('nudges toward Osier and Maeve (problems 54 and 55)', () => {
  const fill = (sim: Sim): void => {
    const odd = ['moss_tuft', 'acorn_cap', 'burr', 'snuffer_wick', 'cold_wax', 'bramble_tooth', 'pale_moss', 'glow_spore', 'toad_wart', 'reed_bundle', 'wisp_glass', 'river_pearl', 'flint_chip', 'quarry_dust', 'sling_cord', 'moth_dust'];
    for (const id of odd) { if (sim.state.pack.length >= sim.packSlots()) break; sim.addItem(id, 1); }
  };

  it('the first full pack names Osier and the next basket with its price, once', () => {
    const sim = new Sim({ rng: mulberry32(7) });
    sim.state.level = 5;
    sim.state.acorns = 500;
    expect(nudgeStep(sim)).toBeNull();
    fill(sim);
    expect(sim.state.pack.length).toBeGreaterThanOrEqual(sim.packSlots());
    const n = nudgeStep(sim)!;
    expect(n.id).toBe('osier');
    expect(n.text).toContain('Osier');
    expect(n.text).toContain(PACK_TIERS[1].name);
    expect(n.text).toContain(`${PACK_TIERS[1].acorns} acorns`);
    expect(n.text).not.toMatch(ODD);
    expect(sim.state.flags).toContain(nudgeFlag('osier'));
    expect(nudgeStep(sim)?.id).not.toBe('osier');
  });

  it('a full pack with the basket out of reach waits; a player who bought one never hears it', () => {
    const sim = new Sim({ rng: mulberry32(8) });
    sim.state.level = 5;
    sim.state.acorns = 10;
    fill(sim);
    expect(nudgeStep(sim)).toBeNull();
    sim.state.packTier = 1;
    sim.state.acorns = 5000;
    expect(nudgeStep(sim)).toBeNull();
    expect(sim.state.flags).toContain(nudgeFlag('osier'));
  });

  it('the first weapon tier in reach, acorns and drops, names Maeve, once', () => {
    const sim = new Sim({ rng: mulberry32(9) });
    sim.state.level = 2;
    sim.state.acorns = 1000;
    expect(nudgeStep(sim)).toBeNull();
    const c = upgradeCost('staff', 1);
    for (const [id, n] of Object.entries(c.items!)) sim.addItem(id, n!);
    const n = nudgeStep(sim)!;
    expect(n.id).toBe('maeve');
    expect(n.text).toContain('Maeve');
    expect(n.text).toContain(`${WEAPONS.staff.name} to +1`);
    expect(n.text).not.toMatch(ODD);
    expect(nudgeStep(sim)).toBeNull();
  });
});
