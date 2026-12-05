import { describe, expect, it } from 'vitest';
import { AdaptiveDirector } from '../AdaptiveDirector';
import { MineField } from '../mineField';

describe('MineField & AdaptiveDirector', () => {
  it('cracks single ore by default and +N neighbors with Chain-Blast skill', () => {
    const field = new MineField();
    const target = field.blocks.find((b) => b.zone === 1 && b.alive)!;
    const dx = 1;
    const dz = 0;

    const single = field.mineAt(target.x - 1, target.z, dx, dz, 3.0, 999, 1, 0);
    expect(single.cracked.length).toBe(1);

    const nextTarget = field.blocks.find((b) => b.zone === 1 && b.alive)!;
    const chain = field.mineAt(nextTarget.x - 1, nextTarget.z, dx, dz, 4.0, 999, 1, 2);
    expect(chain.cracked.length).toBeGreaterThanOrEqual(1);
    expect(chain.cracked.length).toBeLessThanOrEqual(3);
  });

  it('AdaptiveDirector updates learned skill rating and selects high-utility targets', () => {
    const director = new AdaptiveDirector();
    const field = new MineField();
    const initial = director.skillRating;

    director.recordOreCracked(3, true);
    director.recordHazardOutcome(true);
    expect(director.skillRating).toBeGreaterThan(initial);

    const pick = director.pickBestTarget(0, 0, field.blocks, 2);
    expect(pick).not.toBeNull();
    expect(pick!.alive).toBe(true);
  });
});
