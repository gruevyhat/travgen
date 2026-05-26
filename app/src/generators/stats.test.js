import { describe, expect, it } from 'vitest';
import { adjustPsiValue, formatCharacteristicValue, generateStats, modifier, parseUpp, rollPsiValue } from './stats.js';

describe('stats generator', () => {
  it('generates reproducible UPP values for a seed', () => {
    const first = generateStats({ seed: 'cd515598', method: 'normal' });
    const second = generateStats({ seed: 'cd515598', method: 'normal' });

    expect(second).toEqual(first);
  });

  it('calculates Traveller modifiers', () => {
    expect(modifier(7)).toBe(0);
    expect(modifier(6)).toBe(0);
    expect(modifier(9)).toBe(1);
    expect(modifier(0)).toBe(-3);
  });

  it('parses fixed UPP strings', () => {
    const parsed = parseUpp('7a9888');

    expect(parsed.values).toEqual({
      Str: 7,
      Dex: 10,
      End: 9,
      Int: 8,
      Edu: 8,
      Soc: 8,
    });
    expect(parsed.upp).toBe('7A9888');
    expect(formatCharacteristicValue(10)).toBe('A');
    expect(formatCharacteristicValue(9)).toBe('9');
  });

  it('uses single-character Traveller extended hex for high characteristics', () => {
    const parsed = parseUpp('K79555~G');

    expect(formatCharacteristicValue(16)).toBe('G');
    expect(formatCharacteristicValue(19)).toBe('K');
    expect(parsed.values).toMatchObject({ Str: 19, Dex: 7, End: 9, Int: 5, Edu: 5, Soc: 5 });
    expect(parsed.psiValue).toBe(16);
    expect(parsed.upp).toBe('K79555~G');
  });

  it('adds psi when requested', () => {
    const stats = generateStats({ seed: 'bead1234', method: 'heroic', psi: 'science fantasy' });

    expect(stats.upp).toContain('~');
    expect(stats.psiValue).toBeGreaterThanOrEqual(0);
  });

  it('rounds fractional psi campaign adjustments up', () => {
    expect(adjustPsiValue(5, 'space opera')).toBe(8);
    expect(adjustPsiValue(5, 'transcendent')).toBe(13);
  });

  it('rolls psionic strength as 2d6 regardless of stat method', () => {
    const lowRoll = () => 0;

    expect(rollPsiValue(lowRoll, 'extreme', 'traditional')).toBe(2);
  });

  it('normalizes entered seeds to hex display values', () => {
    const stats = generateStats({ seed: 'mission-file' });

    expect(stats.seed).toMatch(/^[0-9a-f]+$/);
  });
});
