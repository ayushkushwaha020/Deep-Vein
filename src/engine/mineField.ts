import { ORE_META, RELICS } from '../data/gameData';
import { OreKind, RelicDef } from '../types/game';

export interface OreBlockNode {
  id: number;
  x: number;
  z: number;
  zone: number;
  kind: OreKind;
  hp: number;
  maxHp: number;
  value: number;
  xp: number;
  scale: number;
  alive: boolean;
  hitFlash: number;
}

export interface DroppedRelic {
  def: RelicDef;
  x: number;
  z: number;
  revealed: boolean;
  collected: boolean;
}

const CELL_SIZE = 4;

export class MineField {
  public readonly blocks: OreBlockNode[] = [];
  public readonly relics: DroppedRelic[] = [];
  private buckets = new Map<string, number[]>();

  constructor(initialDepthsHp?: Record<number, number[]>) {
    this.generateCavern(initialDepthsHp);
  }

  private bucketKey(x: number, z: number): string {
    return `${Math.floor(x / CELL_SIZE)},${Math.floor(z / CELL_SIZE)}`;
  }

  public generateCavern(savedHp?: Record<number, number[]>) {
    this.blocks.length = 0;
    this.relics.length = 0;
    this.buckets.clear();

    let nextId = 0;
    // 6 concentric subterranean mining rings radiating around central Smelter Hub (radius 0..10 safe hub)
    const ringRadii: [number, number, OreKind[], number][] = [
      [11, 20, ['coal', 'coal', 'copper'], 56],
      [21, 30, ['copper', 'copper', 'gold_ore'], 64],
      [31, 41, ['gold_ore', 'gold_ore', 'crystal'], 72],
      [42, 53, ['crystal', 'crystal', 'mythril'], 76],
      [54, 66, ['crystal', 'mythril', 'mythril'], 80],
      [67, 80, ['mythril', 'mythril', 'star_geode'], 84],
    ];

    for (let zIdx = 0; zIdx < ringRadii.length; zIdx++) {
      const zone = zIdx + 1;
      const [rMin, rMax, pool, count] = ringRadii[zIdx];
      const zoneSaved = savedHp?.[zone];

      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (zIdx * 0.43 + (i % 3) * 0.14);
        const t = ((i * 37) % 100) / 100;
        const rad = rMin + t * (rMax - rMin);
        const x = Math.round(Math.cos(ang) * rad * 10) / 10;
        const z = Math.round(Math.sin(ang) * rad * 10) / 10;

        // Leave central mine-cart rail corridor clear around z = 0 on left side
        if (Math.abs(z) < 3.6 && x < 0 && x > -22) continue;

        let kind = pool[i % pool.length];
        if (i % 19 === 7 && zone >= 2) kind = 'star_geode';

        const meta = ORE_META[kind];
        const maxHp = Math.round(meta.hpBase * (1 + zIdx * 0.35));
        const restoredHp = zoneSaved?.[i];
        const alive = restoredHp === undefined ? true : restoredHp > 0;
        const hp = restoredHp === undefined ? maxHp : Math.max(0, Math.min(maxHp, restoredHp));

        const node: OreBlockNode = {
          id: nextId++,
          x,
          z,
          zone,
          kind,
          hp,
          maxHp,
          value: meta.valueBase,
          xp: meta.xpBase,
          scale: kind === 'star_geode' ? 1.18 : 0.92 + (i % 3) * 0.14,
          alive,
          hitFlash: 0,
        };
        this.blocks.push(node);

        const bk = this.bucketKey(x, z);
        const arr = this.buckets.get(bk) ?? [];
        arr.push(node.id);
        this.buckets.set(bk, arr);
      }
    }

    // Seed 6 hidden Fossils / Relics across strata
    RELICS.forEach((def, idx) => {
      const r = 14 + idx * 11;
      const ang = idx * 1.15 + 0.5;
      this.relics.push({
        def,
        x: Math.cos(ang) * r,
        z: Math.sin(ang) * r,
        revealed: false,
        collected: false,
      });
    });
  }

  public queryNear(px: number, pz: number, radius: number, maxZone: number): OreBlockNode[] {
    const out: OreBlockNode[] = [];
    const rSq = radius * radius;
    const minCx = Math.floor((px - radius) / CELL_SIZE);
    const maxCx = Math.floor((px + radius) / CELL_SIZE);
    const minCz = Math.floor((pz - radius) / CELL_SIZE);
    const maxCz = Math.floor((pz + radius) / CELL_SIZE);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.buckets.get(`${cx},${cz}`);
        if (!list) continue;
        for (const id of list) {
          const b = this.blocks[id];
          if (!b.alive || b.zone > maxZone) continue;
          const dx = b.x - px;
          const dz = b.z - pz;
          if (dx * dx + dz * dz <= rSq) out.push(b);
        }
      }
    }
    return out;
  }

  public mineAt(
    px: number,
    pz: number,
    aimX: number,
    aimZ: number,
    reach: number,
    power: number,
    maxZone: number,
    chainCount: number,
  ): { cracked: OreBlockNode[]; hitPrimary: OreBlockNode | null } {
    const nearby = this.queryNear(px, pz, reach, maxZone);
    if (nearby.length === 0) return { cracked: [], hitPrimary: null };

    // Prioritize nearest block aligned cleanly with aim vector
    let primary: OreBlockNode | null = null;
    let bestScore = Infinity;
    for (const b of nearby) {
      const dx = b.x - px;
      const dz = b.z - pz;
      const dist = Math.hypot(dx, dz) || 0.001;
      const dot = (dx / dist) * aimX + (dz / dist) * aimZ;
      const score = dist - dot * 1.15;
      if (score < bestScore) {
        bestScore = score;
        primary = b;
      }
    }
    if (!primary) return { cracked: [], hitPrimary: null };

    const cracked: OreBlockNode[] = [];
    primary.hp -= power;
    primary.hitFlash = 0.22;

    if (primary.hp <= 0) {
      primary.hp = 0;
      primary.alive = false;
      cracked.push(primary);

      // Skill-gated Chain-Blast (1/2/3 surrounding blocks)
      if (chainCount > 0) {
        const neighbors = this.queryNear(primary.x, primary.z, 5.2, maxZone)
          .filter((n) => n.id !== primary!.id && n.alive)
          .sort(
            (a, b) =>
              Math.hypot(a.x - primary!.x, a.z - primary!.z) -
              Math.hypot(b.x - primary!.x, b.z - primary!.z),
          )
          .slice(0, chainCount);

        for (const nb of neighbors) {
          nb.hp = 0;
          nb.alive = false;
          nb.hitFlash = 0.35;
          cracked.push(nb);
        }
      }
    }

    return { cracked, hitPrimary: primary };
  }

  public spawnAdaptiveGeode(zone: number): OreBlockNode | null {
    const rMin = 11 + (zone - 1) * 10;
    const rad = rMin + Math.random() * 8;
    const ang = Math.random() * Math.PI * 2;
    const x = Math.round(Math.cos(ang) * rad * 10) / 10;
    const z = Math.round(Math.sin(ang) * rad * 10) / 10;
    const meta = ORE_META.star_geode;
    const node: OreBlockNode = {
      id: this.blocks.length,
      x,
      z,
      zone,
      kind: 'star_geode',
      hp: Math.round(meta.hpBase * (1 + (zone - 1) * 0.25)),
      maxHp: Math.round(meta.hpBase * (1 + (zone - 1) * 0.25)),
      value: meta.valueBase,
      xp: meta.xpBase,
      scale: 1.24,
      alive: true,
      hitFlash: 0,
    };
    this.blocks.push(node);
    const bk = this.bucketKey(x, z);
    const arr = this.buckets.get(bk) ?? [];
    arr.push(node.id);
    this.buckets.set(bk, arr);
    return node;
  }

  public getZoneClearedPct(zone: number): number {
    let total = 0;
    let dead = 0;
    for (const b of this.blocks) {
      if (b.zone === zone) {
        total++;
        if (!b.alive) dead++;
      }
    }
    return total > 0 ? (dead / total) * 100 : 100;
  }

  public respawnZone(zone: number) {
    for (const b of this.blocks) {
      if (b.zone === zone) {
        b.hp = b.maxHp;
        b.alive = true;
        b.hitFlash = 0;
      }
    }
  }
}
