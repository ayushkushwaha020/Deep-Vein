import { AdaptiveProfileSnapshot } from '../types/game';
import { OreBlockNode } from './mineField';

export interface LearnedTelemetry {
  skillRating: number; // exponential moving average 15..98
  autopilotEnabled: boolean;
  weights: {
    valueWeight: number;
    distPenalty: number;
    clusterWeight: number;
  };
}

/**
 * AdaptiveDirector continuously learns from player performance (ore throughput,
 * Chain-Blast usage, stalactite evasions, & smelter runs) and dynamically scales
 * Starlight Geode opportunities + drives the optional Reinforcement-Scored Auto-Miner Buddy [R].
 */
export class AdaptiveDirector {
  public skillRating = 42;
  public veinRushTimer = 0;
  public autopilotEnabled = false;

  // Learned heuristic weights updated via online reward feedback when ores crack/smelt
  private valueWeight = 1.15;
  private distPenalty = 0.85;
  private clusterWeight = 1.4;

  private recentCracks = 0;
  private evalAccumulator = 0;

  constructor(saved?: Partial<LearnedTelemetry>) {
    if (saved) {
      if (typeof saved.skillRating === 'number' && Number.isFinite(saved.skillRating)) {
        this.skillRating = Math.max(10, Math.min(98, saved.skillRating));
      }
      if (typeof saved.autopilotEnabled === 'boolean') {
        this.autopilotEnabled = saved.autopilotEnabled;
      }
      if (saved.weights) {
        this.valueWeight = saved.weights.valueWeight ?? 1.15;
        this.distPenalty = saved.weights.distPenalty ?? 0.85;
        this.clusterWeight = saved.weights.clusterWeight ?? 1.4;
      }
    }
  }

  public recordOreCracked(chainSize: number, wasRare: boolean) {
    this.recentCracks += chainSize;
    const reward = chainSize * 0.85 + (wasRare ? 2.2 : 0);
    // Online reinforcement-style weight nudge
    if (chainSize >= 2) {
      this.clusterWeight = Math.min(2.6, this.clusterWeight + 0.04);
    }
    if (wasRare) {
      this.valueWeight = Math.min(2.4, this.valueWeight + 0.03);
    }
    this.skillRating = Math.min(98, this.skillRating * 0.96 + Math.min(98, 40 + reward * 9) * 0.04);
  }

  public recordHazardOutcome(dodged: boolean) {
    if (dodged) {
      this.skillRating = Math.min(98, this.skillRating + 1.4);
    } else {
      this.skillRating = Math.max(18, this.skillRating - 2.2);
    }
  }

  public step(dt: number): { triggerVeinRush: boolean } {
    let triggerVeinRush = false;
    if (this.veinRushTimer > 0) {
      this.veinRushTimer = Math.max(0, this.veinRushTimer - dt);
    }

    this.evalAccumulator += dt;
    if (this.evalAccumulator >= 12) {
      this.evalAccumulator = 0;
      const pace = this.recentCracks;
      this.recentCracks = 0;
      if (pace < 3) {
        // Player slowing down -> slight dip in difficulty + spark a Vein Rush!
        this.skillRating = Math.max(20, this.skillRating - 1.8);
        this.veinRushTimer = 10;
        triggerVeinRush = true;
      } else if (pace >= 12) {
        this.skillRating = Math.min(98, this.skillRating + 1.5);
        this.veinRushTimer = 8;
        triggerVeinRush = true;
      }
    }

    return { triggerVeinRush };
  }

  public pickBestTarget(
    px: number,
    pz: number,
    blocks: OreBlockNode[],
    maxZone: number,
  ): OreBlockNode | null {
    let best: OreBlockNode | null = null;
    let bestUtility = -Infinity;

    for (const b of blocks) {
      if (!b.alive || b.zone > maxZone) continue;
      const dist = Math.hypot(b.x - px, b.z - pz);
      const rareMult = b.kind === 'star_geode' ? 2.8 : 1.0;
      const utility =
        (b.value * rareMult * this.valueWeight) / (1 + dist * 0.14 * this.distPenalty) +
        (b.kind === 'star_geode' ? 18 * this.clusterWeight : 0);

      if (utility > bestUtility) {
        bestUtility = utility;
        best = b;
      }
    }
    return best;
  }

  public getRareSpawnChanceBoost(): number {
    return Math.round(8 + (100 - this.skillRating) * 0.25 + (this.veinRushTimer > 0 ? 18 : 0));
  }

  public exportTelemetry(): LearnedTelemetry {
    return {
      skillRating: Number(this.skillRating.toFixed(1)),
      autopilotEnabled: this.autopilotEnabled,
      weights: {
        valueWeight: Number(this.valueWeight.toFixed(2)),
        distPenalty: Number(this.distPenalty.toFixed(2)),
        clusterWeight: Number(this.clusterWeight.toFixed(2)),
      },
    };
  }

  public getSnapshot(): AdaptiveProfileSnapshot {
    const styleLabel =
      this.autopilotEnabled
        ? 'AI Pilot Active'
        : this.skillRating >= 75
          ? 'Apex Vein Striker'
          : this.skillRating >= 48
            ? 'Steady Delver'
            : 'Adaptive Explorer';

    return {
      styleLabel,
      skillRating: Math.round(this.skillRating),
      rareSpawnBoostPct: this.getRareSpawnChanceBoost(),
      veinRushActive: this.veinRushTimer > 0,
      autopilotEnabled: this.autopilotEnabled,
    };
  }
}
