// The zone's life, in the game: the other adventurers' bodies (the nearest few
// to the camera), their plates and map dots, the foes they fight (puppets of
// their own, never the hero's), and the zone channel fed by what happens.
// The simulation is travellers.ts, the talk director.ts, the panel ui/chat.ts.
import * as THREE from 'three';
import { attachLongbow, B, buildHuman, buildWeapon, MOVES, newAnim, poseHuman, type HumanAnim, type WeaponModel } from '../../art/human';
import { Creature } from '../../art/bestiary';
import type { Rig } from '../../art/rig';
import { dampAngle, mulberry32, type Rng } from '../../core/math';
import { BEACONS, ELITES, ENEMIES, FIRES, POIS, ZONES, type EliteId, type FireId, type NpcId, type PoiId, type ZoneId } from '../../data/roster';
import { NPCS } from '../../data/roster';
import { waterAt } from '../../render/water';
import { ChatPanel } from '../../ui/chat';
import type { MapDot, TagOpts } from '../../ui/hud';
import { zoneAt } from '../../world/layout';
import { KINDS } from '../combat/kinds';
import { walled } from '../walled';
import { CHESTS, COLLECTIBLE_SPOTS, ELITE_SPOTS, FIELD_NPCS } from '../data/population';
import type { Game, GameSystem } from '../game';
import { HOLLOW_NPCS } from '../../world/hollow';
import { Director, type Place, type Speaker, type World } from './director';
import { SEEN_LABEL, type QuickId } from './lines';
import { ADVENTURERS, lookOf } from './people';
import { SpeakerRoll } from './speakers';
import { buildLifeMap, Travellers, type Traveller } from './travellers';

/** Bodies at once, by quality (the rest are simulated, not drawn). */
const BODIES = { high: 6, med: 4, low: 3 } as const;
const BODY_R = 90, PLATE_R = 24, DOT_R = 140, SAY_R = 34;
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Puppet { c: Creature; kind: string; popped: boolean; blows: number; atkT: number; height: number; yaw: number; x: number; z: number }

interface Body {
  tr: Traveller;
  rig: Rig;
  anim: HumanAnim;
  weapon: WeaponModel;
  back: WeaponModel | null;
  style: string;
  inHand: boolean;
  shown: boolean;
  size: number;
  swings: number; hurts: number;
  cheering: boolean;
  actLen: number;
  foe: Puppet | null;
  tag: TagOpts;
  say: string; sayT: number;
}

export class Life implements GameSystem {
  readonly sim: Travellers;
  readonly director: Director;
  readonly panel: ChatPanel;
  private bodies = new Map<number, Body>();
  private shown: Body[] = [];
  private pickT = 0;
  private now = 0;
  private builds = 0;
  private dots: MapDot[] = [];
  private roll = new SpeakerRoll();
  private placeFolk = (f: Speaker): void => { const p = this.g.locate(f.id); if (p) { f.x = p.x; f.z = p.z; } };
  /** what the director reads each frame, filled in place */
  private seen: World = { level: 1, hx: 0, hz: 0, zone: 'hollow', night: false, rain: false, speakers: this.roll.list };
  private folk: Speaker[];
  private watchT = 0;
  private wasRain = false;
  private wasNight = false;
  private seenRare = new Set<number>();
  private lfgT = 150;
  private tipT = 100;
  private root = new THREE.Group();
  private readonly random: Rng;

  constructor(private g: Game, readonly seed: number) {
    const H = g.world.H;
    const dry = (x: number, z: number): boolean => waterAt(H, x, z) === -Infinity;
    const level = (x: number, z: number, rx: number, rz: number): boolean => {
      const h = H.h(x, z);
      for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (Math.abs(H.h(x + dx, z + dz) - h) > 1.1) return false;
      return Math.abs(h - H.h(rx, rz)) < 4 && dry(x, z) && dry((x + rx) / 2, (z + rz) / 2);
    };
    const fires = [...g.world.fires.fires].map(([id, f]) => ({ id, x: f.pos.x, z: f.pos.z }));
    this.sim = new Travellers(buildLifeMap({ fires, level, dry }), seed);
    this.director = new Director(seed ^ 0x74616c6b);
    this.random = mulberry32(seed ^ 0x616d6269);
    this.panel = new ChatPanel(g, (id) => this.ask(id));
    g.engine.scene.add(this.root);
    // the folk who speak on the channel, where they stand (Folk keeps g.locate live for those on rounds)
    const posts = { ...HOLLOW_NPCS, ...FIELD_NPCS } as Partial<Record<NpcId, [number, number, number]>>;
    this.folk = (['dunmow', 'marigold', 'bryony', 'teasel', 'fennick', 'wren', 'pip', 'miller', 'maeve'] as NpcId[]).filter((id) => posts[id]).map((id) => ({ id, name: NPCS[id].name, folk: true, x: posts[id]![0], z: posts[id]![1], zone: zoneAt(posts[id]![0], posts[id]![1]) }));

    // happenings the hero makes
    g.bus.on('fireLit', (e) => this.onFire(e.id, e.first));
    g.bus.on('levelUp', (e) => this.director.heard({ topic: 'grats', vars: { level: String(e.level) }, news: `the lamplighter reached level ${e.level}` }, this.now));
    g.bus.on('zoneEntered', (e) => { if (e.first && ZONES[e.zone].band && ZONES[e.zone].layer === 'over') this.director.heard({ topic: 'zone', vars: { zone: ZONES[e.zone].name }, zone: e.zone }, this.now); });
    g.bus.on('mistfall', (e) => { if (e.phase === 'begin') this.director.heard({ topic: 'mist', news: 'the mist has come down off the hills' }, this.now); });
  }

  // ------------------------------------------------------------ the frame
  update(dt: number, real: number): void {
    const g = this.g, pl = g.player.pos, sky = g.world.sky;
    const night = sky.daylight < 0.3, rain = sky.overcast > 0.5;
    this.sim.weather(night, rain);
    if (dt > 0) {
      this.now += dt;
      this.sim.tick(Math.min(dt, 0.1), { px: pl.x, pz: pl.z, night, rain });
      this.watch(dt, night, rain);
    }
    // the channel: happenings from the road, then whatever is due
    for (const e of this.sim.events.splice(0)) this.fromRoad(e.kind, e.who, e.foe, e.zone);
    this.roll.update(this.sim.list, this.folk, this.placeFolk);
    const world = this.world();
    for (const l of this.director.tick(this.now, world)) { this.panel.add(l); this.sayAloud(l.who, l.text); }
    this.panel.update(real, g.zoneName);
    // while a sighting is fresh, "Where is…?" asks its teller where they saw it
    this.panel.relabel('where', this.director.freshSighting(this.now) ? SEEN_LABEL : null);

    // dots: those out and about near the hero (the minimap is the hero's own country, so the layer must match)
    const over = pl.y > g.world.H.h(pl.x, pl.z) - 6;
    if (over) for (const tr of this.sim.list) {
      if (tr.mode === 'away' || Math.abs(tr.x - pl.x) > DOT_R || Math.abs(tr.z - pl.z) > DOT_R) continue;
      const d = (this.dots[tr.i] ??= { x: 0, z: 0, kind: 'traveller' });
      d.x = tr.x; d.z = tr.z;
      g.hud.dots.push(d);
    }
    this.drawBodies(dt, real, over);
  }

  /** The sky and the land: rain, night and morning, a rare seen near someone, a group wanted, a secret whispered. */
  private watch(dt: number, night: boolean, rain: boolean): void {
    const d = this.director, now = this.now;
    if (rain !== this.wasRain) { d.heard({ topic: rain ? 'rain' : 'dry', news: rain ? 'it’s raining on the whole valley' : 'the rain has passed' }, now); this.wasRain = rain; }
    if (night !== this.wasNight) { if (now > 5) d.heard({ topic: night ? 'night' : 'morning' }, now); this.wasNight = night; }
    if ((this.watchT -= dt) > 0) return;
    this.watchT = 2;
    const g = this.g;
    // a rare foe near one of them
    for (const e of g.foes.combat.enemies) {
      if (e.tier !== 'rare' || e.state === 'dead' || this.seenRare.has(e.uid)) continue;
      const by = this.sim.list.find((t) => t.mode !== 'away' && Math.hypot(t.x - e.x, t.z - e.z) < 45);
      if (!by) continue;
      this.seenRare.add(e.uid);
      const at = this.placeAt(e.x, e.z);
      d.heard({ topic: 'rare', who: by.def.id, x: e.x, z: e.z, place: at, vars: { rare: e.name, place: at.name }, news: `${e.name} was seen near ${at.name}` }, now);
    }
    // a group wanted for an elite the hero could take on
    if ((this.lfgT -= 2) <= 0) {
      this.lfgT = 200 + this.random() * 160;
      const lv = g.sim.level();
      const spot = ELITE_SPOTS.find((s) => !s.scripted && ELITES[s.elite as EliteId].level >= lv - 1 && ELITES[s.elite as EliteId].level <= lv + 3);
      if (spot) {
        const el = ELITES[spot.elite as EliteId], asker = this.sim.list.filter((t) => t.mode !== 'away' && Math.abs(t.level - el.level) <= 3)[0];
        const at = this.placeAt(spot.x, spot.z);
        if (asker) d.heard({ topic: 'lfg', who: asker.def.id, place: at, vars: { elite: el.name, place: at.name }, once: 'lfg:' + spot.elite, news: `${asker.def.name.split(' ')[0]} is after a group for ${el.name}` }, now);
      }
    }
    // a secret not yet found, in the hero's own country
    if ((this.tipT -= 2) <= 0) {
      this.tipT = 220 + this.random() * 140;
      const st = g.sim.state, zone = g.zone;
      const chests = CHESTS.filter((c) => c.zone === zone && !st.chests.includes(c.id)).map((c) => ({ id: c.id, hint: c.hint, x: c.x, z: c.z }));
      const shinies = COLLECTIBLE_SPOTS.filter((c) => zoneAt(c.x, c.z) === zone && !Object.values(st.collectibles).some((l) => l.includes(c.id))).map((c) => ({ id: c.id, hint: c.hint, x: c.x, z: c.z }));
      const pool = [...chests, ...shinies];
      if (pool.length && ZONES[zone].layer === 'over') {
        const t = pool[Math.floor(this.random() * pool.length)];
        d.heard({ topic: 'tip', x: t.x, z: t.z, vars: { hint: t.hint, zone: ZONES[zone].name }, once: 'tip:' + t.id }, now);
      }
    }
  }

  private onFire(id: FireId, first: boolean): void {
    const f = this.g.world.fires.fires.get(id);
    if (!f) return;
    const name = FIRES[id].name, beacon = BEACONS.includes(id);
    this.director.heard({ topic: beacon ? 'beacon' : 'fire', x: f.pos.x, z: f.pos.z, vars: { fire: name }, news: `${theName(name)} is ${first ? 'lit' : 'lit again'}`, once: first ? 'fire:' + id : undefined }, this.now);
    // anyone near it cheers (a beacon is seen from far off)
    for (const tr of this.sim.cheerNear(f.pos.x, f.pos.z, beacon ? 120 : 30)) { const b = this.bodies.get(tr.i); if (b) b.cheering = false; }
  }

  private fromRoad(kind: string, who: Traveller, foe?: string, zone?: ZoneId): void {
    const d = this.director, now = this.now, foeName = foe ? ENEMIES[foe as keyof typeof ENEMIES].name : '';
    if (kind === 'won' || kind === 'fled') d.heard({ topic: kind, who: who.def.id, vars: { foe: foeName }, zone }, now);
    else if (kind === 'ding') d.heard({ topic: 'ding', who: who.def.id, vars: { level: String(who.level) }, news: `${who.def.name} turned level ${who.level}` }, now);
    else if (kind === 'leave' || kind === 'back') d.heard({ topic: kind, who: who.def.id, news: kind === 'leave' ? `${who.def.name} has gone off over the hills` : undefined }, now);
  }

  /** Words for where something is: by the nearest fire. */
  private placeName(x: number, z: number): string { return this.placeAt(x, z).name; }

  /** The place people would name for a spot (the nearest brazier or beacon, else the country), and where that is. */
  private placeAt(x: number, z: number): Place {
    let best = '', bd = Infinity, bx = x, bz = z;
    for (const [id, f] of this.g.world.fires.fires) {
      if (FIRES[id].kind !== 'brazier' && FIRES[id].kind !== 'beacon') continue;
      const dd = Math.hypot(f.pos.x - x, f.pos.z - z);
      if (dd < bd && Math.abs(f.pos.y - this.g.world.H.h(x, z)) < 20) { bd = dd; best = FIRES[id].name; bx = f.pos.x; bz = f.pos.z; }
    }
    return best ? { name: theName(best), x: bx, z: bz } : { name: ZONES[zoneAt(x, z)].name, x, z };
  }

  private world(): World {
    const g = this.g, pl = g.player.pos, sky = g.world.sky, w = this.seen;
    w.level = g.sim.level(); w.hx = pl.x; w.hz = pl.z; w.zone = g.zone; w.night = sky.daylight < 0.3; w.rain = sky.overcast > 0.5;
    return w;
  }

  /** A quick reply: the hero's line at once, the answer a moment later. */
  private ask(id: QuickId): void {
    const g = this.g, wp = g.hud.waypoint;
    let place: { name: string; x: number; z: number } | undefined = wp ? { name: this.goalName(wp.x, wp.z), x: wp.x, z: wp.z } : undefined;
    if (!place) {
      // nothing tracked: ask after the nearest fire still asleep
      let bd = Infinity;
      for (const [fid, f] of g.world.fires.fires) {
        if (f.lit || FIRES[fid].kind !== 'brazier' || ZONES[FIRES[fid].zone].layer !== 'over') continue;
        const d = Math.hypot(f.pos.x - g.player.pos.x, f.pos.z - g.player.pos.z);
        if (d < bd) { bd = d; place = { name: theName(FIRES[fid].name), x: f.pos.x, z: f.pos.z }; }
      }
    }
    const mine = this.director.ask(id, this.now, this.world(), place);
    this.panel.add(mine);
  }

  /** What the hero's goal is called (a person, a fire, a place), as someone on the road would say it. */
  private goalName(x: number, z: number): string {
    const q = this.g.quests;
    let id: string | null = q.currentWaypoint();
    if (!q.tracked) { const up = q.nextUp(); id = up ? (up.low ? up.side?.giver ?? null : up.def.giver) : null; }
    if (id) {
      if (id in NPCS) return NPCS[id as NpcId].name;
      if (id in FIRES) return theName(FIRES[id as FireId].name);
      if (id in POIS) return theName(POIS[id as PoiId].name);
      if (id.startsWith('elite:') && id.slice(6) in ELITES) return ELITES[id.slice(6) as EliteId].name;
      if (id.startsWith('kill:')) { const kind = id.slice(5).split('@')[0].replace('*', ''); if (kind in ENEMIES) return `the ${ENEMIES[kind as keyof typeof ENEMIES].name} camp`; }
    }
    return this.placeName(x, z);
  }

  /** A line said by someone with a body near the hero shows over their head a while. */
  private sayAloud(who: string, text: string): void {
    for (const b of this.shown) if (b.tr.def.id === who) { b.say = text.length > 90 ? text.slice(0, 88) + '…' : text; b.sayT = 6; }
  }

  // ------------------------------------------------------------ bodies
  private drawBodies(dt: number, real: number, over: boolean): void {
    const g = this.g, cam = g.engine.camera.position, pl = g.player.pos, H = g.world.H;
    const step = Math.min(dt, 0.05);
    // who gets a body: the nearest to the camera, a few times a second
    if ((this.pickT -= real) <= 0) {
      this.pickT = 0.4;
      const max = over ? BODIES[g.engine.quality.name as keyof typeof BODIES] ?? 4 : 0;
      const near = this.sim.list.filter((t) => t.mode !== 'away' && (t.x - cam.x) ** 2 + (t.z - cam.z) ** 2 < BODY_R * BODY_R)
        .sort((a, b) => (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2 - ((b.x - cam.x) ** 2 + (b.z - cam.z) ** 2)).slice(0, max);
      const want = new Set(near.map((t) => t.i));
      for (const b of this.shown) if (!want.has(b.tr.i)) this.hide(b);
      this.builds = 0;
      this.shown = [];
      for (const t of near) { const b = this.body(t); if (b) this.shown.push(b); }
    }
    for (const b of this.shown) this.pose(b, step, pl, H);
  }

  private body(tr: Traveller): Body | null {
    let b = this.bodies.get(tr.i);
    if (!b) {
      // one new body a pick, so a crowd coming into view never stalls a frame
      if (this.builds++ > 0) return null;
      const look = lookOf(tr.def);
      const rig = buildHuman(look);
      const weapon = buildWeapon(tr.def.weapon, Math.min(5, Math.floor(tr.level / 4)));
      const back = tr.def.back ? buildWeapon(tr.def.back, Math.min(5, Math.floor(tr.level / 4))) : null;
      b = { tr, rig, anim: newAnim(tr.i * 1.7 + 0.3), weapon, back, style: weapon.style, inHand: true, shown: false, size: look.size ?? 1, swings: tr.swings, hurts: tr.hurts, cheering: false, actLen: 1, foe: null, tag: { name: tr.def.name, sub: '', cls: 'adv' }, say: '', sayT: 0 };
      this.sling(b, false);
      if (back) {
        const body = back.off ?? back.group;
        if (back.style === 'bow') attachLongbow(body, rig, false);
        else this.onBack(b, body, -0.6, -0.06);
        if (back.off) back.group.visible = false;
      }
      rig.root.visible = false;
      this.root.add(rig.root);
      this.bodies.set(tr.i, b);
    }
    if (!b.shown) { b.shown = true; b.rig.root.visible = true; b.swings = tr.swings; b.hurts = tr.hurts; this.place(b); b.rig.snap(); }
    return b;
  }

  private hide(b: Body): void {
    b.shown = false;
    b.rig.root.visible = false;
    if (b.foe) { b.foe.c.dispose(); b.foe = null; }
  }

  private onBack(b: Body, obj: THREE.Object3D, tilt: number, x: number): void {
    b.rig.bones[B.Spine].add(obj); obj.position.set(x, 0.04, -0.33); obj.rotation.order = 'ZXY'; obj.rotation.set(-Math.PI / 2, 0, tilt * 1.15);
  }

  /** Weapon in hand for a fight, slung on the back otherwise (as the hero carries theirs). */
  private sling(b: Body, hand: boolean): void {
    if (b.inHand === hand) return;
    b.inHand = hand;
    const m = b.weapon, rig = b.rig;
    if (hand) {
      rig.bones[B.WeapR].add(m.group); m.group.position.set(0, 0, 0); m.group.rotation.set(0, 0, 0);
      if (m.off) { rig.bones[B.WeapL].add(m.off); m.off.position.set(0, 0, 0); m.off.rotation.set(0, 0, 0); }
    } else { this.onBack(b, m.group, 0.5, 0.04); if (m.off) this.onBack(b, m.off, -0.5, -0.04); }
  }

  private place(b: Body): void {
    const tr = b.tr, H = this.g.world.H;
    let y = H.h(tr.x, tr.z);
    // sat on a stool at the inn: a stool's height, less the hips
    if (tr.mode === 'sit') y += 0.46 - 0.36 * b.size;
    b.rig.root.position.set(tr.x, y, tr.z);
    b.rig.root.rotation.y = tr.yaw;
  }

  private pose(b: Body, step: number, pl: THREE.Vector3, H: { h(x: number, z: number): number }): void {
    const tr = b.tr, a = b.anim, g = this.g;
    const fighting = tr.mode === 'fight' && !!tr.foe && tr.foe.dead < 0;
    this.sling(b, fighting);
    // where and which way
    const y = H.h(tr.x, tr.z) + (tr.mode === 'sit' ? 0.46 - 0.36 * b.size : 0);
    b.rig.root.position.set(tr.x, y, tr.z);
    b.rig.root.rotation.y = dampAngle(b.rig.root.rotation.y, tr.yaw, tr.mode === 'walk' ? 9 : 5, step);
    // the walk
    a.speed = tr.speed;
    const stride = 0.52 + Math.min(1, tr.speed / 9) * 0.62;
    a.phase += (tr.speed / stride) * step;
    a.time += step;
    a.mode = tr.mode === 'sit' ? 'sit' : 'none';
    a.armed = fighting ? (b.style === 'dual' ? 'dual' : b.style === 'staff' || b.style === 'greatsword' ? 'two' : 'one') : 'none';
    // blows, flinches and cheers, as the simulation counts them
    if (tr.swings !== b.swings) {
      b.swings = tr.swings;
      const moves = MOVES[b.style] ?? MOVES.axe;
      a.action = moves.light[b.swings % moves.light.length]; a.actionT = 0; b.actLen = 0.55;
      if (b.foe) { b.foe.c.anim.hit = 0; b.foe.c.anim.hitF = 1; b.foe.c.anim.hitS = 0; }
    }
    if (tr.hurts !== b.hurts) { b.hurts = tr.hurts; if (!a.action) { a.action = 'hurt'; a.actionT = 0; b.actLen = 0.35; } }
    if (tr.cheer > 0 && !b.cheering && !a.action) { b.cheering = true; a.action = 'cheer'; a.actionT = 0; b.actLen = 1.2; }
    if (tr.cheer <= 0) b.cheering = false;
    if (a.action) { a.actionT += step / b.actLen; if (a.actionT >= 1) { a.action = ''; a.actionT = 0; } }
    const rate = poseHuman(b.rig, a);
    b.rig.apply(step, rate);
    // their foe
    this.puppet(b, step);
    // the plate: name and trade, or what they just said
    const d = Math.hypot(tr.x - pl.x, tr.z - pl.z);
    b.sayT = Math.max(0, b.sayT - step);
    // (a traveller's name is not read through a house either, nor what they have just said: that is in the chat)
    const ty = y + (tr.mode === 'sit' ? 1.5 : 1.95) * b.size;
    const camera = g.engine.camera.position;
    const nearLens = (camera.x - tr.x) ** 2 + (camera.y - ty) ** 2 + (camera.z - tr.z) ** 2 < (b.sayT > 0 ? 42 : 32) ** 2;
    if (nearLens && d < (b.sayT > 0 ? SAY_R : PLATE_R) && (d < 3 || !walled(b, g.physics, camera, tr.x, ty - 0.35, tr.z, g.time))) {
      b.tag.cls = b.sayT > 0 ? 'advsay' : 'adv';
      b.tag.name = esc(`${tr.def.name}  ${tr.level}`);
      b.tag.sub = b.sayT > 0 ? esc(`“${b.say}”`) : esc(tr.def.trade);
      g.hud.tag(tr.x, ty, tr.z, b.tag);
    }
  }

  /** A foe of their own: it squares up, lunges now and then, flinches at their blows, and falls (or slinks off). */
  private puppet(b: Body, step: number): void {
    const tr = b.tr, f = tr.foe, g = this.g;
    if (!f) { if (b.foe) { b.foe.c.dispose(); b.foe = null; } return; }
    let p = b.foe;
    if (!p) {
      const c = new Creature({ kind: f.kind, rare: false, elite: null }, (tr.i * 7 + 3) % 97 + 1);
      this.root.add(c.group);
      p = b.foe = { c, kind: f.kind, popped: false, blows: f.blows, atkT: -1, height: KINDS[f.kind]?.height ?? 1, yaw: 0, x: f.x, z: f.z };
      p.yaw = Math.atan2(tr.x - f.x, tr.z - f.z);
      c.rig.snap();
    }
    const a = p.c.anim;
    a.hit += step;
    // a lunge for each blow it throws: wind up, strike, recover
    if (f.blows !== p.blows) { p.blows = f.blows; p.atkT = 0; }
    a.stage = 0; a.anim = '';
    if (p.atkT >= 0) {
      p.atkT += step;
      const t = p.atkT;
      a.anim = KINDS[f.kind as keyof typeof KINDS]?.attacks[0]?.anim ?? '';
      if (t < 0.4) { a.stage = 1; a.t = t / 0.4; } else if (t < 0.55) { a.stage = 2; a.t = (t - 0.4) / 0.15; } else if (t < 0.9) { a.stage = 3; a.t = (t - 0.55) / 0.35; } else p.atkT = -1;
    }
    let s = p.c.size;
    a.speed = 0; a.state = 'chase'; a.aggro = true;
    if (f.dead >= 0 && f.won) {
      a.dead = f.dead;
      const popAt = 0.34;
      if (f.dead > popAt && !p.popped) {
        p.popped = true;
        const fx = g.world.particles, y = g.world.H.h(p.x, p.z) + p.height * 0.5;
        fx.puff(p.x, y, p.z, 7, 0xcfc7b0, 0.8, 0.8, 1.2);
        fx.leaves(p.x, y, p.z, 9, 0x9fb46a, 3);
      }
      s *= p.popped ? 0 : 1 + 0.12 * Math.sin(Math.min(1, f.dead / popAt) * Math.PI);
    } else if (f.dead >= 0) {
      // the fighter ran: it shakes itself and wanders off the other way
      a.dead = -1; a.state = 'wander'; a.speed = 1.6;
      p.x -= Math.sin(p.yaw) * 1.6 * step; p.z -= Math.cos(p.yaw) * 1.6 * step;
      s *= Math.max(0, 1 - Math.max(0, f.dead - 2) / 1.2);
    } else a.dead = -1;
    p.c.group.visible = s > 0.001;
    p.c.group.position.set(p.x, g.world.H.h(p.x, p.z), p.z);
    p.c.group.rotation.y = f.dead >= 0 && !f.won ? p.yaw + Math.PI : p.yaw;
    p.c.group.scale.setScalar(s);
    p.c.update(step);
    // its name, so nobody mistakes it for theirs to fight
    const pl = g.player.pos;
    if (f.dead < 0 && Math.hypot(p.x - pl.x, p.z - pl.z) < 16) g.hud.tag(p.x, g.world.H.h(p.x, p.z) + p.height + 0.3, p.z, { name: ENEMIES[f.kind].name, sub: esc(`${tr.def.name.split(' ')[0]}’s fight`), cls: 'advfoe' });
  }
}

/** "the Stile Brazier", "the Nine Wicks". */
function theName(name: string): string { return name.startsWith('The ') ? 'the ' + name.slice(4) : 'the ' + name; }

/** Every adventurer's name (for tests and tools). */
export const ADVENTURER_NAMES = ADVENTURERS.map((a) => a.name);
