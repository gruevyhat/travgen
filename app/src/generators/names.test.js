import { describe, expect, it } from 'vitest';
import { CHARACTER_RACES, DEFAULT_RACE } from './character.js';
import { ALIEN_RACE_NAMES, generateName } from './names.js';

describe('name generator', () => {
  it('has dedicated name pools for every selectable non-Human race', () => {
    const raceNames = CHARACTER_RACES
      .map((race) => race.value)
      .filter((race) => race !== DEFAULT_RACE);

    expect(Object.keys(ALIEN_RACE_NAMES).sort()).toEqual(raceNames.sort());
  });

  it('generates deterministic names from race-specific pools', () => {
    const first = () => 0;

    expect(generateName(first, { race: 'Aslan' })).toBe('Aokhteao, Aokha');
    expect(generateName(first, { race: 'Droyne' })).toBe('Ayoy-oytrip');
    expect(generateName(first, { race: 'Hiver' })).toBe('Amber Spiral of Nest Twelve');
    expect(generateName(first, { race: "K'kree" })).toBe("Aak'rr, Herd Akra");
    expect(generateName(first, { race: 'Vargr' })).toBe('Aekhokh, Aekhs');
    expect(generateName(first, { race: 'Zhodani' })).toBe('Aplabr, Alezha');
    expect(generateName(first, { race: 'Uplifted Ape' })).toBe('Arbor, Canopy');
    expect(generateName(first, { race: 'Uplifted Dolphin' })).toBe('Bluewake, Benthic Chorus');
  });

  it('keeps Human names on the normal ethnicity tables', () => {
    const first = () => 0;
    const name = generateName(first, { race: 'Human', ethnicity: 'american', gender: 'male' });

    expect(ALIEN_RACE_NAMES.Human).toBeUndefined();
    expect(name).toContain(', ');
    expect(Object.values(ALIEN_RACE_NAMES).some((pool) =>
      pool.given.includes(name) || pool.family.includes(name)
    )).toBe(false);
  });
});
