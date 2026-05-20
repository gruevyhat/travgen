import { describe, expect, it } from 'vitest';
import { generateSpacecraft } from './spacecraft.js';
import { createRng } from './random.js';

describe('generateSpacecraft returns array', () => {
  it('returns empty array when no ship triggers', () => {
    const rng = createRng('test');
    const result = generateSpacecraft(rng, [{ career: 'Agent', spec: 'Agent' }], [], []);
    expect(Array.isArray(result)).toBe(true);
    expect(result).toHaveLength(0);
  });

  it('returns Scout/Courier on loan for Scout with no shares', () => {
    const rng = createRng('test');
    const result = generateSpacecraft(rng, [{ career: 'Scout', spec: 'Scout' }], [], []);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('Scout/Courier');
    expect(result[0].ownershipType).toMatch(/on loan/);
  });

  it('generates Scout/Courier from Scout Ship benefit', () => {
    const rng = createRng('test');
    const benefits = [{ name: 'Scout Ship', source: 'benefit', type: 'asset' }];
    const result = generateSpacecraft(rng, [{ career: 'Agent', spec: 'Agent' }], benefits, []);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('Scout/Courier');
  });

  it('generates Free Trader from Free Trader benefit', () => {
    const rng = createRng('test');
    const benefits = [{ name: 'Free Trader', source: 'benefit', type: 'asset' }];
    const result = generateSpacecraft(rng, [], benefits, []);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('Free Trader');
    expect(result[0].ownershipType).toMatch(/mortgaged/);
  });

  it('generates Yacht from Yacht benefit', () => {
    const rng = createRng('test');
    const benefits = [{ name: 'Yacht', source: 'benefit', type: 'asset' }];
    const result = generateSpacecraft(rng, [], benefits, []);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('Yacht');
    expect(result[0].ownershipType).toBe('owned');
  });

  it('annotates direct ship with ship shares if types match', () => {
    const rng = createRng('test');
    const benefits = [
      { name: 'Free Trader', source: 'benefit', type: 'asset' },
      { name: 'Ship Shares (10)', source: 'benefit', type: 'asset' },
    ];
    const result = generateSpacecraft(rng, [], benefits, []);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('Free Trader');
    expect(result[0].ownershipType).toMatch(/10 ship shares/);
  });

  it('generates separate entry when shares produce a different ship type', () => {
    const rng = createRng('test');
    const benefits = [
      { name: 'Yacht', source: 'benefit', type: 'asset' },
      { name: 'Ship Shares (20)', source: 'benefit', type: 'asset' },
    ];
    const result = generateSpacecraft(rng, [], benefits, []);
    expect(result.some((s) => s.type === 'Yacht')).toBe(true);
    expect(result.length).toBe(2);
  });

  it('two same-type direct benefits upgrades to owned outright', () => {
    const rng = createRng('test');
    const benefits = [
      { name: 'Free Trader', source: 'benefit' },
      { name: 'Free Trader', source: 'benefit' },
    ];
    const result = generateSpacecraft(rng, [], benefits, []);
    expect(result).toHaveLength(1);
    expect(result[0].ownershipType).toBe('owned outright');
  });

  it('generates ship from ship shares alone', () => {
    const rng = createRng('test');
    const benefits = [{ name: 'Ship Shares (8)', source: 'benefit', type: 'asset' }];
    const result = generateSpacecraft(rng, [], benefits, []);
    expect(result).toHaveLength(1);
    expect(result[0].ownershipType).toMatch(/minor stake/);
  });
});
