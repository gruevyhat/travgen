import { describe, expect, it } from 'vitest';
import { formatTechLevel, generateWorld, techLevelDescription } from './world.js';

describe('world generator', () => {
  it('keeps generated UWPs in fixed-width extended hex form', () => {
    for (let index = 0; index < 200; index += 1) {
      const world = generateWorld({ seed: `world-${index}` });

      expect(world.upp).toMatch(/^[A-EX][0-9A-Z]{6}-[0-9A-Z]$/);
    }
  });

  it('uses Traveller ehex that skips I and O for values ≥ 18', () => {
    // world-1078 produces law=18; correct Traveller ehex is J (not I, which toString(36) gives)
    const world = generateWorld({ seed: 'world-1078' });
    expect(world.law).toBe(18);
    expect(world.upp).not.toMatch(/[IO]/);
    const lawChar = world.upp.slice(6, 7);
    expect(lawChar).toBe('J');
  });

  it('adds a deterministic random psi tech rating', () => {
    const world = generateWorld({ seed: 'psi-tech-world' });
    const again = generateWorld({ seed: 'psi-tech-world' });

    expect(world.psiTechLevel).toBeGreaterThanOrEqual(0);
    expect(world.psiTechLevel).toBeLessThanOrEqual(16);
    expect(world.psiTechDesc).toBeTruthy();
    expect(again.psiTechLevel).toBe(world.psiTechLevel);
  });

  it('labels standard tech levels with compact Traveller eras', () => {
    const world = generateWorld({ seed: 'tech-desc-world' });

    expect(techLevelDescription(10)).toBe('Early Stellar');
    expect(formatTechLevel(10)).toBe('TL10 — Early Stellar');
    expect(world.techLevelDesc).toBe(techLevelDescription(world.techLevel));
  });
});
