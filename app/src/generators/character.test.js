import { describe, expect, it } from 'vitest';
import coreRules from '../data/coreRules.json';
import structuredCareerIncidents from '../data/structuredCareerIncidents.json';
import {
  CAREER_EXPANSIONS,
  applyRaceStatModifiers,
  buildCombatTable,
  buildCareers,
  careerCatalog,
  careerGroups,
  choiceBenefit,
  createRaceProfile,
  applySkillOrStat,
  detectEventChoiceType,
  formatCharacterText,
  generateCharacter,
  extractSkillOptions,
  gainSkill,
  normalizeSpecialtySkills,
  resolveAwardedSkill,
  getRawEventText,
  qualify,
  raceCareerAdvancementDm,
  raceCashBenefitDm,
  raceCareerQualificationDm,
  rankRoll,
  resolveCareerEvent,
  resolveMishap,
} from './character.js';
import { ALIEN_RACE_NAMES } from './names.js';
import { formatUpp } from './stats.js';

function backgroundAwards(character) {
  const end = character.history.indexOf('TERM 0');
  return character.history
    .slice(0, end)
    .filter((line) => line.includes(' Learned '))
    .map((line) => {
      const match = line.match(/ Learned (.+) 0 from (Homeworld|Education)\./);
      return { skill: match?.[1], source: match?.[2], line };
    });
}

function fixedD6(value) {
  return () => (value - 0.5) / 6;
}

function eventState(overrides = {}) {
  return {
    contacts: [],
    enemies: [],
    awards: [],
    injuries: [],
    lifeEvents: [],
    currentSegment: {
      terms: 1,
      benefitDm: 0,
      extraBenefitRolls: 0,
      lostBenefitRolls: 0,
      keepFailedTermBenefit: false,
    },
    pending: {
      nextQualificationDm: 0,
      nextSurvivalDm: 0,
      forceDraft: false,
      forceCareer: null,
      blockedCareers: new Set(),
      autoQualifyCareers: new Set(),
    },
    psionics: {
      trauma: 0,
      traumaIgnore: 0,
      talentDms: [],
      powerDms: [],
      efficientPowers: [],
      lostPowers: [],
      notes: [],
    },
    creditsRef: () => 0,
    setCredits: () => {},
    ...overrides,
  };
}

function weaponSkillBase(name) {
  return coreRules.weaponCombat[name]?.skill.split(' (')[0] ?? null;
}

function armorSkillBase(name) {
  const item = coreRules.equipment.find((entry) => entry.name === name);
  if (item?.protection === undefined) return null;
  return item.notes?.match(/Requires\s+(.+?)\s+\d+/i)?.[1] ?? 'Armor';
}

describe('character generator', () => {
  it('generates reproducible characters within the web app', () => {
    const options = { seed: 'cd515598', terms: 3, expansions: { chthonianStars: true, psion: true } };

    expect(generateCharacter(options)).toEqual(generateCharacter(options));
  });

  it('respects fixed demographic inputs and term count', () => {
    const character = generateCharacter({
      seed: '1234abcd',
      name: 'Test Name',
      gender: 'female',
      ethnicity: 'american',
      homeworld: 'Mars',
      terms: 4,
    });

    expect(character.name).toBe('Test Name');
    expect(character.gender).toBe('female');
    expect(character.race).toBe('Human');
    expect(character.homeworld.name).toBe('Mars');
    expect(character.terms).toHaveLength(4);
  });

  it('records selected Traveller race separately from ethnicity', () => {
    const character = generateCharacter({
      seed: 'race1234',
      race: 'Vargr',
      ethnicity: 'american',
      terms: 1,
    });

    expect(character.race).toBe('Vargr');
    expect(character.identity.race).toBe('Vargr');
    expect(character.ethnicity).toBe('american');
    expect(character.skills['Melee (natural)']).toBe(0);
    const [family, given] = character.name.split(', ');
    expect(ALIEN_RACE_NAMES.Vargr.family).toContain(family);
    expect(ALIEN_RACE_NAMES.Vargr.given).toContain(given);
    expect(formatCharacterText(character)).toContain('Vargr (American)');
  });

  it('applies core race characteristic modifiers', () => {
    const base = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7 };

    expect(applyRaceStatModifiers(base, createRaceProfile('Aslan'))).toMatchObject({ Str: 9, Dex: 5 });
    expect(applyRaceStatModifiers(base, createRaceProfile('Vargr'))).toMatchObject({ Str: 6, Dex: 8, End: 6 });
    expect(applyRaceStatModifiers(base, createRaceProfile('Hiver'))).toMatchObject({ Int: 9, Dex: 5 });
    expect(applyRaceStatModifiers(base, createRaceProfile('Uplifted Dolphin'))).toMatchObject({
      Str: 11,
      End: 9,
      Int: 5,
      Edu: 5,
      Soc: 5,
    });

    expect(formatUpp(applyRaceStatModifiers(
      { Str: 15, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7 },
      createRaceProfile('Uplifted Dolphin'),
    ))).toBe('K79555');
  });

  it('applies race-specific naval career modifiers', () => {
    const careers = buildCareers({ highGuard: true });
    const navalPilot = careers['Naval Pilot']['Fighter Pilot'];
    const stats = { Str: 7, Dex: 5, End: 7, Int: 7, Edu: 7, Soc: 7 };
    const vargr = createRaceProfile('Vargr');
    const hiver = createRaceProfile('Hiver');

    const vargrQualification = qualify(fixedD6(4), stats, navalPilot, 'Naval Pilot', [], true, null, {
      raceProfile: vargr,
      spec: 'Fighter Pilot',
    });
    const hiverQualification = qualify(fixedD6(4), stats, navalPilot, 'Naval Pilot', [], true, null, {
      raceProfile: hiver,
      spec: 'Fighter Pilot',
    });

    expect(raceCareerQualificationDm(vargr, 'Naval Pilot', 'Fighter Pilot')).toBe(1);
    expect(vargrQualification.success).toBe(true);
    expect(hiverQualification.success).toBe(false);
    expect(hiverQualification.reason).toContain('Hivers cannot choose');
    expect(raceCareerQualificationDm(createRaceProfile('Zhodani'), 'Crewman', 'Imperial Navy')).toBe(1);
    expect(raceCareerQualificationDm(createRaceProfile("K'kree"), 'Crewman', 'Imperial Navy')).toBe(-1);
    expect(raceCareerQualificationDm(createRaceProfile('Uplifted Dolphin'), 'Navy', 'Flight')).toBe(2);
    expect(raceCareerAdvancementDm(createRaceProfile('Aslan'), 'male', 'Naval Pilot', 'Fighter Pilot', ['Dex', 8])).toBe(1);
    expect(raceCareerAdvancementDm(createRaceProfile('Aslan'), 'female', 'Crewman', 'Imperial Navy', ['Edu', 7])).toBe(1);
    expect(raceCashBenefitDm(createRaceProfile('Aslan'), 'Crewman')).toBe(-1);
  });

  it('returns a structured core character result with no unresolved rules', () => {
    const character = generateCharacter({ seed: 'core1234', terms: 4, campaignMode: 'standard' });

    expect(character.identity.name).toBe(character.name);
    expect(character.homeworld.tradeCodes.length).toBeGreaterThan(0);
    expect(character.homeworld.backgroundSkills.length).toBeGreaterThan(0);
    expect(character.resume.roles).toHaveLength(4);
    expect(character.events.length + character.mishaps.length).toBe(4);
    expect(character.events.every((event) => event.term && event.label)).toBe(true);
    expect(character.events.every((event) => event.tableSource === 'structured-incidents' && event.text)).toBe(true);
    expect(character.mishaps.every((mishap) => mishap.term && mishap.label)).toBe(true);
    expect(character.bio).toContain('trained in');
    expect(character.bio).toContain('Professionally,');
    expect(character.bio).not.toMatch(/\b(event|mishap)\s+\d+:/i);
    expect(character.equipment.every((item) => item.source)).toBe(true);
    expect(character.combat.every((item) => item.weapon && item.damage && Number.isFinite(item.attackDm))).toBe(true);
    expect(character.unresolved).toEqual([]);
  });

  it('only exposes careers with complete career-specific local event text', () => {
    const expansions = Object.fromEntries(CAREER_EXPANSIONS.map((expansion) => [expansion.key, true]));
    const catalog = careerCatalog(expansions);
    const twoD6Rolls = Array.from({ length: 11 }, (_, index) => index + 2);
    const d66Rolls = Array.from({ length: 6 }, (_, tens) =>
      Array.from({ length: 6 }, (_, ones) => (tens + 1) * 10 + ones + 1)
    ).flat();

    for (const career of Object.keys(catalog)) {
      const hasTwoD6Coverage = twoD6Rolls.every((roll) => getRawEventText(career, 'events', roll));
      const hasD66Coverage = d66Rolls.every((roll) => getRawEventText(career, 'events', roll));
      expect(hasTwoD6Coverage || hasD66Coverage, `${career} event table coverage`).toBe(true);
    }
  });

  it('does not treat advancement DM options as skill options', () => {
    const options = extractSkillOptions('Tactics (military) 1 or take a +4 DM to your next Advancement roll thanks to his aid 1');

    expect(options).toEqual(['Tactics (military)']);
  });

  it('applies inline d6 event outcomes from local career text', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ career: 'Aristocrat', spec: 'Courtier', skills: {} });

    const event = resolveCareerEvent(fixedD6(1), 61, stats, state.skills, 'Aristocrat', 'Courtier', state, []);

    expect(stats.End).toBe(6);
    expect(event.nested.some((nested) => nested.source === 'event_subtable' && nested.roll === 1)).toBe(true);
    expect(event.applied).toContain('End 7 -> 6');
  });

  it('applies addiction, secret, extra skill, and psion outcomes from inline event subtables', () => {
    const baseStats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };

    const skillState = eventState({ career: 'Aristocrat', spec: 'Courtier', skills: {} });
    resolveCareerEvent(fixedD6(3), 61, { ...baseStats }, skillState.skills, 'Aristocrat', 'Courtier', skillState, []);
    expect(Object.keys(skillState.skills).length).toBeGreaterThan(0);

    const addictionState = eventState({ career: 'Aristocrat', spec: 'Courtier', skills: {} });
    resolveCareerEvent(fixedD6(4), 61, { ...baseStats }, addictionState.skills, 'Aristocrat', 'Courtier', addictionState, []);
    expect(addictionState.awards).toContain('Addiction');

    const secretState = eventState({ career: 'Aristocrat', spec: 'Courtier', skills: {} });
    resolveCareerEvent(fixedD6(5), 61, { ...baseStats }, secretState.skills, 'Aristocrat', 'Courtier', secretState, []);
    expect(secretState.awards).toContain('Secret');

    const psionState = eventState({ career: 'Aristocrat', spec: 'Courtier', skills: {} });
    resolveCareerEvent(fixedD6(6), 61, { ...baseStats }, psionState.skills, 'Aristocrat', 'Courtier', psionState, []);
    expect(psionState.pending.forceCareer).toBe('Psion');
    expect(psionState.pending.autoQualifyCareers.has('Psion')).toBe(true);
  });

  it('applies direct credit gains and losses from local incident text', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    let credits = 0;
    const creditState = eventState({
      career: 'Corporate',
      spec: 'Executive',
      skills: {},
      creditsRef: () => credits,
      setCredits: (value) => { credits = value; },
    });

    const event = resolveCareerEvent(fixedD6(1), 55, { ...stats }, creditState.skills, 'Corporate', 'Executive', creditState, []);

    expect(credits).toBe(1500);
    expect(event.applied).toContain('Credits +1500');

    let debt = 5000;
    const mishapState = eventState({
      career: 'Marketer',
      spec: 'Marketer',
      skills: {},
      creditsRef: () => debt,
      setCredits: (value) => { debt = value; },
    });

    const mishap = resolveMishap(fixedD6(1), 5, { ...stats }, mishapState);

    expect(debt).toBe(4000);
    expect(mishap.applied).toContain('Credits -1000');
  });

  it('applies addiction wording, lost benefits, and continued service from mishaps', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ career: 'Gunnery', spec: 'Gunner', skills: {} });

    const mishap = resolveMishap(fixedD6(1), 9, stats, state);

    expect(state.awards).toContain('Addiction');
    expect(state.currentSegment.lostBenefitRolls).toBe(1);
    expect(mishap.continueCareer).toBe(true);
  });

  it('applies expanded Psion psionic trauma from psion incidents', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ career: 'Dedicated Psion Agency', spec: 'Research', skills: {} });

    const mishap = resolveMishap(fixedD6(1), 3, stats, state);

    expect(state.psionics.trauma).toBe(2);
    expect(mishap.applied).toContain('Psionic Trauma +2');
  });

  it('does not injure the character for injury rolls assigned to contacts or family', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ career: 'Agent', spec: 'Law Enforcement', skills: {}, contacts: ['Contact'] });

    const mishap = resolveMishap(fixedD6(1), 5, stats, state);

    expect(state.injuries).toEqual([]);
    expect(mishap.nested.some((nested) => nested.source === 'injury')).toBe(false);
  });

  it('distinguishes career rank gains from skill-rank wording', () => {
    const stats = { Str: 9, Dex: 9, End: 9, Int: 9, Edu: 9, Soc: 9, Psi: 9 };
    const promotionState = eventState({ career: 'Naval Pilot', spec: 'Naval Pilot', skills: { Pilot: 3 } });
    const promotion = resolveCareerEvent(fixedD6(6), 16, { ...stats }, promotionState.skills, 'Naval Pilot', 'Naval Pilot', promotionState, []);

    expect(promotion.automaticPromotion).toBe(true);

    const skillState = eventState({ career: 'Gunnery', spec: 'Gunnery', skills: {} });
    const skillRank = resolveCareerEvent(fixedD6(6), 64, { ...stats }, skillState.skills, 'Gunnery', 'Gunnery', skillState, []);

    expect(skillRank.automaticPromotion).toBe(false);
    expect(Object.keys(skillState.skills).some((skill) => skill.startsWith('Gunner'))).toBe(true);
  });

  it('returns continued-service flags from event-table mishap instructions', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ career: 'Agent', spec: 'Law Enforcement', skills: {} });

    const event = resolveCareerEvent(fixedD6(1), 2, stats, state.skills, 'Agent', 'Law Enforcement', state, []);

    expect(event.continueCareer).toBe(true);
  });

  it('applies numeric relationship awards and skill awards embedded after other gains', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const rivalState = eventState({ career: 'Security', spec: 'Security', skills: {} });
    resolveMishap(fixedD6(1), 9, { ...stats }, rivalState);

    expect(rivalState.enemies).toContain('Rival');
    expect(rivalState.currentSegment.keepFailedTermBenefit).toBe(true);

    const skillState = eventState({ career: 'Agent', spec: 'Law Enforcement', skills: {} });
    resolveMishap(fixedD6(1), 4, { ...stats }, skillState);

    expect(skillState.enemies).toContain('Enemy');
    expect(skillState.skills.Deception).toBe(1);

    const contactState = eventState({ career: 'Striker', spec: 'Striker', skills: {} });
    resolveCareerEvent(fixedD6(1), 62, { ...stats }, contactState.skills, 'Striker', 'Striker', contactState, []);
    expect(contactState.contacts).toContain('Contact');
  });

  it('keeps randomly assigned skill specialties and raises them with the base skill', () => {
    const skills = {};

    gainSkill(skills, 'Drive (wheeled)', 0);
    expect(skills).toMatchObject({
      Drive: 0,
      'Drive (wheeled)': 0,
    });

    gainSkill(skills, 'Drive', 0);
    expect(skills).toMatchObject({
      Drive: 1,
      'Drive (wheeled)': 1,
    });

    gainSkill(skills, 'Drive', 0);
    expect(skills).toMatchObject({
      Drive: 2,
      'Drive (wheeled)': 2,
    });
  });

  it('resolves Science awards to concrete science categories', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const skills = {};
    const history = [];

    const generic = applySkillOrStat(fixedD6(1), stats, skills, 'Science', 1, history, 'from test');
    expect(generic).toMatchObject({ type: 'skill', name: 'Life Science', value: 1 });
    expect(skills.Science).toBeUndefined();

    const psionology = applySkillOrStat(fixedD6(1), stats, skills, 'Science (psionology)', 1, history, 'from test');
    expect(psionology.name).toBe('Science (Psionics)');
    expect(skills['Science (Psionics)']).toBe(1);
  });

  it('keeps specialty rolls as specialty entries even when the parent skill exists', () => {
    const skills = { Drive: 2 };

    const awarded = resolveAwardedSkill(fixedD6(1), skills, 'Drive (any)');
    expect(awarded).toMatch(/^Drive \(/);

    gainSkill(skills, awarded, 0);
    normalizeSpecialtySkills(skills);
    expect(skills[awarded]).toBeGreaterThanOrEqual(skills.Drive);
  });

  it('resolves open skill placeholders before adding skills', () => {
    const skills = {};

    expect(resolveAwardedSkill(fixedD6(1), skills, 'Melee or Gun Combat')).toMatch(/^(Melee|Gun Combat)(?: \(|$)/);
    expect(resolveAwardedSkill(fixedD6(1), skills, 'Any Skill')).not.toMatch(/^(Any|Skill)$/);
    expect(resolveAwardedSkill(fixedD6(1), skills, 'Skill')).not.toBe('Skill');
  });

  it('normalizes Psion Lore and Weapon skill awards', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const skills = {};
    const history = [];

    expect(resolveAwardedSkill(fixedD6(1), skills, 'Lore (order)')).toBe('Lore');
    const reward = rankRoll(fixedD6(1), stats, skills, 'Mystical Order', 'Bodyguard', 1, history);

    expect(reward.applied).toMatchObject({ type: 'skill', name: 'Gun Combat (energy)', value: 1 });
    expect(skills.Weapon).toBeUndefined();
    expect(skills['Gun Combat (energy)']).toBe(1);
    expect(history.join('\n')).not.toContain('Weapon is now');
  });

  it('chooses an existing high-ranked skill for any-skill improvement text', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({
      career: 'Agent',
      spec: 'Law Enforcement',
      skills: { Admin: 0, 'Gun Combat': 2, Recon: 2, Steward: 1 },
    });

    expect(detectEventChoiceType('Gain one level in any skill of your choice.')).toEqual({ type: 'any_skill_increase' });
    resolveCareerEvent(fixedD6(1), 6, stats, state.skills, 'Agent', 'Law Enforcement', state, []);

    expect(state.skills['Gun Combat']).toBe(3);
    expect(state.skills.Recon).toBe(2);
    expect(state.skills['skill of your choice']).toBeUndefined();
  });

  it('applies one chosen skill from structured choose-one incident text', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ career: 'Merchant', spec: 'Merchant Marine', skills: {} });

    resolveCareerEvent(fixedD6(1), 8, stats, state.skills, 'Merchant', 'Merchant Marine', state, [], { gainOneOf: 'Advocate' });

    expect(state.skills.Advocate).toBe(1);
    expect(state.skills.Admin).toBeUndefined();
    expect(state.skills.Diplomat).toBeUndefined();
    expect(state.skills.Investigate).toBeUndefined();
  });

  it('applies less-common stat, benefit, injury, and qualification effects', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const illnessState = eventState({ career: 'Drifter', spec: 'Wanderer', skills: {} });
    resolveMishap(fixedD6(1), 4, stats, illnessState);
    expect(stats.End).toBe(6);

    const benefitState = eventState({ career: 'Engineering', spec: 'Engineer', skills: {} });
    resolveMishap(fixedD6(1), 12, { ...stats }, benefitState);
    expect(benefitState.currentSegment.lostBenefitRolls).toBe(2);

    const penaltyState = eventState({ career: 'Warmonger', spec: 'Warmonger', skills: {} });
    resolveMishap(fixedD6(1), 3, { ...stats }, penaltyState);
    expect(penaltyState.currentSegment.benefitDm).toBe(-1);

    const injuryState = eventState({ career: 'Engineering', spec: 'Engineer', skills: {} });
    resolveMishap(fixedD6(1), 8, { ...stats }, injuryState);
    expect(injuryState.injuries.length).toBe(1);

    const qualificationState = eventState({ career: 'Law Enforcement', spec: 'Law Enforcement', skills: {} });
    resolveCareerEvent(fixedD6(1), 44, { ...stats }, qualificationState.skills, 'Law Enforcement', 'Law Enforcement', qualificationState, []);
    expect(qualificationState.pending.autoQualifyCareers.has('Agent')).toBe(true);
  });

  it('adds psionic powers for characters with psionic talents', () => {
    const character = generateCharacter({
      seed: 'psi1234',
      terms: 1,
      psi: 'traditional',
      upp: '777777~F',
      careerPlan: [{ career: 'Psion', spec: 'Wild Talent' }],
    });

    expect(character.psionics).toBeTruthy();
    expect(character.psionics.rating).toBeGreaterThanOrEqual(0);
    expect(character.psionics.powers.length).toBeGreaterThan(0);
  });

  it('uses the core Psion specialist table when the expanded Psion book is not enabled', () => {
    const character = generateCharacter({
      seed: 'corepsionbt',
      terms: 1,
      psi: 'traditional',
      upp: '777777~F',
      careerPlan: [{ career: 'Psion', spec: 'Wild Talent' }],
    });
    const basicTraining = character.terms[0].steps.find((step) => step.stage === 'Basic Training');

    expect(character.terms[0].Career).toBe('Psion');
    expect(basicTraining.roll).toBe('all specialist skills');
    expect(basicTraining.detail).toBe('First core Psion term grants all specialist skills at level 0.');
    expect(basicTraining.result).toContain('Deception 0');
    expect(basicTraining.result).toContain('Stealth 0');
    expect(basicTraining.result).toContain('Streetwise 0');
    expect(basicTraining.result).not.toContain('Melee or Gun Combat');
    expect(basicTraining.result).not.toContain('Clairvoyance 0');
  });

  it('uses Dedicated Psion Agency basic talent training', () => {
    const character = generateCharacter({
      seed: 'psionbt',
      terms: 1,
      psi: 'traditional',
      upp: '777777~F',
      expansions: { psion: true },
      careerPlan: [{ career: 'Dedicated Psion Agency', spec: 'Research' }],
    });
    const basicTraining = character.terms[0].steps.find((step) => step.stage === 'Basic Training');

    expect(basicTraining.roll).toMatch(/^1d6 = [1-6]$/);
    expect(basicTraining.detail).toContain('Dedicated Psion Agency basic training grants');
    expect(basicTraining.detail).not.toMatch(/Book\s+04/);
    expect(basicTraining.result).toMatch(/(Awareness|Clairvoyance|Telekinesis|Telepathy|Teleportation|Special Psionic Talent) 0/);
    expect(basicTraining.result).not.toContain('Deception 0');
    expect(basicTraining.result).not.toContain('Streetwise 0');
  });

  it('exposes the core Psion career by default and expanded Psion branches when enabled', () => {
    const coreCatalog = careerCatalog();
    const catalog = careerCatalog({ psion: true });

    expect(CAREER_EXPANSIONS.find((expansion) => expansion.key === 'psion')?.label).toBe('Psion');
    expect(coreCatalog.Psion).toEqual(['Adept', 'Psi-Warrior', 'Wild Talent']);
    expect(coreCatalog['Dedicated Psion Agency']).toBeUndefined();
    expect(catalog.Psion).toBeUndefined();
    expect(catalog['Dedicated Psion Agency']).toEqual(['Liaison', 'Pursuit', 'Research']);
    expect(catalog['Temporal Agency']).toContain('Warden');
    expect(catalog['Mystical Order']).toContain('Pilgrim');

    const coreGroup = careerGroups({}, { Psion: coreCatalog.Psion }).find((group) => group.label === 'Core Rulebook');
    expect(coreGroup.careers).toContain('Psion');
  });

  it('applies core Psion incident Psi Strength changes', () => {
    const eventStats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const eventStateForPsi = eventState({ career: 'Psion', spec: 'Wild Talent', skills: {} });
    const event = resolveCareerEvent(fixedD6(1), 8, eventStats, eventStateForPsi.skills, 'Psion', 'Wild Talent', eventStateForPsi, []);

    expect(eventStats.Psi).toBe(8);
    expect(event.applied).toContain('Psi 7 -> 8');

    const mishapStats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const mishapState = eventState({ career: 'Psion', spec: 'Wild Talent', skills: {} });
    const mishap = resolveMishap(fixedD6(1), 2, mishapStats, mishapState);

    expect(mishapStats.Psi).toBe(6);
    expect(mishap.applied).toContain('Psi 7 -> 6');
  });

  it('subtracts one Psi for each non-psionic career term', () => {
    const character = generateCharacter({
      seed: 'psidecay1234',
      terms: 1,
      psi: 'traditional',
      upp: 'A77777~7',
      careerPlan: [{ career: 'Agent', spec: 'Law Enforcement' }],
    });

    expect(character.terms[0].Career).toBe('Agent');
    expect(character.stats.Psi).toBe(6);
  });

  it('falls back to structured career events when local event text is unavailable', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7, Edu: 7, Soc: 7, Psi: 7 };
    const state = eventState({ skills: {} });
    const event = resolveCareerEvent(() => 0.5, 7, stats, state.skills, 'No Local Career', 'No Local Spec', state, []);

    expect(event.tableSource).toBe('structured-fallback');
    expect(event.label).toBe('Routine service');
  });

  it('ships non-verbatim structured incident data for production builds', () => {
    const scoutAmbush = structuredCareerIncidents.careers.Scout.events.entries.find((entry) => entry.roll === 3);
    const merchantTraining = structuredCareerIncidents.careers.Merchant.events.entries.find((entry) => entry.roll === 8);

    expect(structuredCareerIncidents.metadata.counts).toMatchObject({
      careers: 70,
      events: 2371,
      mishaps: 613,
      lifeEvents: 11,
      wartimeEvents: 11,
      navalEvents: 11,
    });
    expect(scoutAmbush.summary).toBe('Hostile ship encounter.');
    expect(scoutAmbush.flavorText).toContain('choice between breaking away and negotiating');
    expect(scoutAmbush.rollRange).toEqual({ min: 3, max: 3 });
    expect(scoutAmbush.checks).toEqual([
      { skill: 'Pilot', target: 8, context: 'break away' },
      { skill: 'Persuade', target: 10, context: 'negotiate terms' },
    ]);
    expect(scoutAmbush.choices.map((choice) => choice.option)).toEqual([
      'withdraw from the encounter',
      'negotiate a settlement',
    ]);
    expect(scoutAmbush.rulesText).toContain('Roll Pilot 8+ to break away.');
    expect(scoutAmbush.rulesText).toContain('Roll Persuade 10+ to negotiate terms.');
    expect(scoutAmbush.rulesText).toContain('Gain Sensors 1.');
    expect(scoutAmbush.rulesText).toContain('Gain an Enemy.');
    expect(scoutAmbush.effects.failure).toEqual([
      'Block Scout re-enlistment after this term.',
      'Mark the ship as destroyed.',
    ]);
    expect(scoutAmbush.stateChanges).toContainEqual({
      type: 'asset',
      operation: 'modify',
      detail: 'Mark the ship as destroyed.',
    });
    expect(merchantTraining.rulesText).toBe('Choose one skill gain from: Advocate, Admin, Diplomat, Investigate.');
    expect(merchantTraining.effects.always).toEqual([
      'Choose one skill gain from: Advocate, Admin, Diplomat, Investigate.',
    ]);
    expect(structuredCareerIncidents.careers['Dedicated Psion Agency'].events.entries).toHaveLength(42);
    expect(structuredCareerIncidents.careers['Mystical Order'].mishaps.entries).toHaveLength(11);
    expect(structuredCareerIncidents.careers.Psion.events.entries).toHaveLength(11);
    expect(structuredCareerIncidents.careers.Psion.mishaps.entries).toHaveLength(6);
    expect(structuredCareerIncidents.careers.Psion.events.entries.find((entry) => entry.roll === 8).rulesText).toBe('Gain +1 Psi Strength.');
    expect(JSON.stringify(structuredCareerIncidents)).not.toContain('Your ship is ambushed by enemy vessels');
    expect(JSON.stringify(structuredCareerIncidents)).not.toContain('Black Ferghus');
  });

  it('builds a structured personality profile', () => {
    const character = generateCharacter({ seed: 'person1234', personality: true });

    expect(character.personality.type).toMatch(/^[IE][SN][FT][JP]$/);
    expect(character.personality.summary).toContain(character.personality.drive);
  });

  it('keeps sampled character bios free of rules-log phrasing', () => {
    const bios = Array.from({ length: 100 }, (_, index) => generateCharacter({
      seed: `bio${index}`,
      terms: 6,
      campaignMode: 'standard',
      personality: true,
      expansions: { psion: true },
    }).bio);

    for (const bio of bios) {
      expect(bio).not.toMatch(/\b(event|mishap)\s+\d+:/i);
      expect(bio).not.toMatch(/during character creation|Life events:|Career path:/i);
      expect(bio).not.toMatch(/\bYou\b|\byou\b/);
    }
  });

  it('uses natural given-name order in biography prose', () => {
    const character = generateCharacter({ seed: 'namebio1234', name: 'Zumwald, Dolf' });

    expect(character.name).toBe('Zumwald, Dolf');
    expect(character.bio).toContain('Dolf Zumwald comes from');
    expect(character.bio).not.toContain('Zumwald, Dolf comes from');
  });

  it('uses last name or pronouns after the first biography sentence', () => {
    const character = generateCharacter({ seed: 'pronoun1234', name: 'Zumwald, Dolf', gender: 'male', terms: 5 });
    const [, ...rest] = character.bio.split(/(?<=\.)\s+/);

    expect(rest.join(' ')).not.toContain('Dolf Zumwald');
    expect(character.bio).toContain('Zumwald served');
  });

  it('supports non-binary character generation and pronouns', () => {
    const character = generateCharacter({ seed: 'enby1234', name: 'River Test', gender: 'non-binary', terms: 3 });

    expect(character.gender).toBe('non-binary');
    expect(character.bio).toMatch(/\bThey trained\b|\bTheir\b|\bthey\b/);
  });

  it('records a build transcript for each career term', () => {
    const character = generateCharacter({ seed: 'transcript1234', terms: 4, campaignMode: 'standard' });

    expect(character.terms.every((term) => term.steps?.length)).toBe(true);
    expect(character.terms[0].steps.map((step) => step.stage)).toContain('Qualification');
    expect(character.terms[0].steps.map((step) => step.stage)).toContain('Survival');
    expect(character.terms.some((term) => term.steps.some((step) => /2d6|1d6|automatic|all service skills/.test(step.roll)))).toBe(true);
    expect(character.terms.every((term) => term.steps.every((step) => step.result))).toBe(true);
  });

  it('includes event and mishap text and effects in the build transcript', () => {
    const characters = Array.from({ length: 80 }, (_, index) => generateCharacter({
      seed: `incident-text${index}`,
      terms: 4,
      campaignMode: 'standard',
      expansions: {},
    }));
    const incidentSteps = characters.flatMap((character) => character.terms
      .flatMap((term) => term.steps.filter((step) => ['Event', 'Mishap'].includes(step.stage))));

    expect(incidentSteps.length).toBeGreaterThan(0);
    expect(incidentSteps.every((step) => step.detail.includes('Text:'))).toBe(true);
    expect(incidentSteps.every((step) => step.detail.includes('Effect:'))).toBe(true);
    expect(incidentSteps.some((step) => step.detail.includes('Applied:'))).toBe(true);
  });

  it('records mishaps in career history and build transcript steps', () => {
    const character = Array.from({ length: 160 }, (_, index) => generateCharacter({
      seed: `history-mishap${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((generated) => generated.mishaps.length);

    expect(character).toBeTruthy();
    for (const mishap of character.mishaps) {
      const historyRow = character.careerHistory[mishap.term - 1];
      const term = character.terms[mishap.term - 1];
      expect(historyRow.event).toBe(mishap.label);
      expect(historyRow.incidentType).toBe('Mishap');
      expect(historyRow.incidentRoll).toBe(mishap.roll);
      expect(term.steps.some((step) => step.stage === 'Mishap' && step.result === mishap.label)).toBe(true);
    }
  });

  it('makes transcript incidents verbose about applied effects and benefits', () => {
    const character = Array.from({ length: 120 }, (_, index) => generateCharacter({
      seed: `verbose${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((generated) => generated.terms.some((term) => term.steps.some((step) => /Applied:|Skill added or improved|Characteristic increase/.test(step.detail ?? ''))));

    expect(character).toBeTruthy();
    expect(character.terms.some((term) => term.MusteringOut?.details?.some((detail) => detail.result))).toBe(true);
  });

  it('resolves generic specialty skill awards to concrete specialties', () => {
    const character = Array.from({ length: 160 }, (_, index) => generateCharacter({
      seed: `artist${index}`,
      terms: 8,
      campaignMode: 'standard',
      careerPlan: Array.from({ length: 8 }, () => ({ career: 'Entertainer', spec: 'Artist' })),
      expansions: {},
    })).find((generated) => Object.keys(generated.skills).some((skill) => /^Art \(/.test(skill)));

    expect(character).toBeTruthy();
    expect(Object.keys(character.skills).some((skill) => /^Any\b|\(any\)|Any Art'?/.test(skill))).toBe(false);
    expect(Object.keys(character.skills).some((skill) => /^Art \(/.test(skill))).toBe(true);
  });

  it('builds a combat table for owned weapons', () => {
    const withWeapon = Array.from({ length: 30 }, (_, index) => generateCharacter({
      seed: `weapons${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((character) => character.combat.length);

    expect(withWeapon).toBeTruthy();
    expect(withWeapon.combat.every((item) => withWeapon.equipment.some((equipment) => equipment.name === item.weapon))).toBe(true);
  });

  it('uses exact weapon specialty before falling back to base combat skill', () => {
    const combat = buildCombatTable(
      [
        { name: 'Rifle', source: 'test' },
        { name: 'Shotgun', source: 'test' },
        { name: 'ACR', source: 'test' },
        { name: 'Revolver', source: 'test' },
      ],
      {
        'Gun Combat': 0,
        'Gun Combat (shotgun)': 1,
        'Gun Combat (energy)': 2,
      },
      { Dex: 7 },
    );

    expect(combat.find((item) => item.weapon === 'Rifle').skill).toBe('Gun Combat');
    expect(combat.find((item) => item.weapon === 'Rifle').skillLevel).toBe(0);
    expect(combat.find((item) => item.weapon === 'Shotgun').skill).toBe('Gun Combat (shotgun)');
    expect(combat.find((item) => item.weapon === 'Shotgun').skillLevel).toBe(1);
    expect(combat.find((item) => item.weapon === 'ACR').skill).toBe('Gun Combat');
    expect(combat.find((item) => item.weapon === 'ACR').skillLevel).toBe(0);
    expect(combat.find((item) => item.weapon === 'Revolver').skill).toBe('Gun Combat');
    expect(combat.find((item) => item.weapon === 'Revolver').skillLevel).toBe(0);
  });

  it('does not use an unrelated specialty for a weapon when no base skill exists', () => {
    const combat = buildCombatTable(
      [
        { name: 'ACR', source: 'test' },
        { name: 'Revolver', source: 'test' },
      ],
      { 'Gun Combat (energy)': 1 },
      { Dex: 5 },
    );

    expect(combat.find((item) => item.weapon === 'ACR').skill).toBe('Gun Combat (slug)');
    expect(combat.find((item) => item.weapon === 'ACR').skillLevel).toBeNull();
    expect(combat.find((item) => item.weapon === 'Revolver').skill).toBe('Gun Combat (slug)');
    expect(combat.find((item) => item.weapon === 'Revolver').skillLevel).toBeNull();
  });

  it('does not auto-buy more than one weapon per combat skill', () => {
    const characters = Array.from({ length: 80 }, (_, index) => generateCharacter({
      seed: `kit-weapons${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    }));

    for (const character of characters) {
      const purchasedWeapons = character.equipment.filter((item) => item.source === 'purchased' && character.combat.some((weapon) => weapon.weapon === item.name));
      const purchasedSkillBases = purchasedWeapons.map((item) => weaponSkillBase(item.name)).filter(Boolean);
      expect(new Set(purchasedSkillBases).size).toBe(purchasedSkillBases.length);
    }
  });

  it('does not auto-buy more than one armor item per armor skill', () => {
    const characters = Array.from({ length: 80 }, (_, index) => generateCharacter({
      seed: `kit-armor${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    }));

    for (const character of characters) {
      const purchasedArmor = character.equipment.filter((item) => item.source === 'purchased' && armorSkillBase(item.name));
      const armorSkillBases = purchasedArmor.map((item) => armorSkillBase(item.name)).filter(Boolean);
      expect(new Set(armorSkillBases).size).toBe(armorSkillBases.length);
    }
  });

  it('randomly resolves combat implant benefits to concrete implants', () => {
    const skills = { Admin: 0, 'Gun Combat': 1 };
    const implants = [0, 0.3, 0.55, 0.8].map((roll) => {
      const stats = { Str: 7, Dex: 7, End: 7, Int: 7 };
      return choiceBenefit(() => roll, stats, skills, 'Agent', 5);
    });

    expect(implants.map((implant) => implant.name)).toEqual([
      'Skill Augmentation (Admin)',
      'Wafer Jack',
      'Subdermal Armour',
      'Characteristic Augmentation (Int +1)',
    ]);
    expect(implants.every((implant) => implant.type === 'equipment')).toBe(true);
    expect(implants.every((implant) => implant.equipment.name === implant.name)).toBe(true);
    expect(implants[2].equipment.protection).toBe(1);
  });

  it('applies characteristic augmentation from combat implant benefits', () => {
    const stats = { Str: 7, Dex: 7, End: 7, Int: 7 };
    const benefit = choiceBenefit(() => 0.75, stats, { Admin: 0 }, 'Agent', 5);

    expect(benefit.name).toBe('Characteristic Augmentation (Int +1)');
    expect(stats.Int).toBe(8);
  });

  it('randomly resolves scientific equipment benefits to concrete equipment', () => {
    const equipment = [0, 0.17, 0.34, 0.5, 0.67, 0.84].map((roll) => choiceBenefit(
      () => roll,
      { Str: 7, Dex: 7, End: 7, Int: 7 },
      { Admin: 0 },
      'Agent',
      1,
    ));

    expect(equipment.map((item) => item.name)).toEqual([
      'Electromagnetic Probe',
      'Densitometer',
      'Bioscanner',
      'NAS',
      'Geiger Counter',
      'Probe Drone',
    ]);
    expect(equipment.every((item) => item.type === 'equipment')).toBe(true);
    expect(equipment.every((item) => item.equipment.name === item.name)).toBe(true);
    expect(equipment.find((item) => item.name === 'Bioscanner').equipment.mass).toBe(3.5);
  });

  it('applies core career timing for aging and mustering out', () => {
    const character = generateCharacter({ seed: 'timing123', terms: 6, campaignMode: 'standard', expansions: {} });
    const musteringRolls = character.terms.reduce((total, term) => total + (term.MusteringOut?.rolls ?? 0), 0);
    const cashRolls = character.benefits.filter((benefit) => benefit.type === 'cash').length;

    expect(character.terms.slice(0, 3).every((term) => term.Aging === null)).toBe(true);
    expect(character.terms.slice(3).every((term) => term.Aging)).toBe(true);
    expect(character.benefits).toHaveLength(musteringRolls);
    expect(cashRolls).toBeLessThanOrEqual(3);
  });

  it('rolls and records injuries required by events and mishaps', () => {
    const injured = Array.from({ length: 120 }, (_, index) => generateCharacter({
      seed: `injury${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((character) => [...character.events, ...character.mishaps, ...character.lifeEvents]
      .some((item) => item.nested?.some((nested) => nested.source === 'injury' || nested.effect?.includes('injury'))));

    expect(injured).toBeTruthy();
    expect(injured.injuries.length).toBeGreaterThan(0);
    expect(injured.injuries.every((injury) => injury.roll && injury.label && Array.isArray(injury.reductions))).toBe(true);
  });

  it('carries random table effects into character state', () => {
    const affected = Array.from({ length: 120 }, (_, index) => generateCharacter({
      seed: `effects${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((character) => {
      const hasRolledEffect = [...character.events, ...character.mishaps, ...character.lifeEvents]
        .some((item) => item.checks?.length || item.nested?.length || item.advancementDm || item.automaticPromotion);
      const hasStateEffect = character.contacts.length
        + character.enemies.length
        + character.injuries.length
        + character.awards.length
        + character.lifeEvents.length;
      return hasRolledEffect && hasStateEffect > 0;
    });

    expect(affected).toBeTruthy();
    expect(
      affected.contacts.length
      + affected.enemies.length
      + affected.injuries.length
      + affected.awards.length
      + affected.lifeEvents.length,
    ).toBeGreaterThan(0);
  });

  it('records rolled life events on the matching career history term', () => {
    const character = Array.from({ length: 120 }, (_, index) => generateCharacter({
      seed: `life-history${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((generated) => generated.lifeEvents.length);

    expect(character).toBeTruthy();
    expect(character.lifeEvents.every((event) => event.term && event.career && event.specialty)).toBe(true);
    expect(character.lifeEvents.every((event) => character.careerHistory[event.term - 1].lifeEvents.includes(event))).toBe(true);
  });

  it('replaces life event table instructions with resolved life event results', () => {
    const character = Array.from({ length: 160 }, (_, index) => generateCharacter({
      seed: `resolved-life${index}`,
      terms: 6,
      campaignMode: 'standard',
      expansions: {},
    })).find((generated) => generated.lifeEvents.length);

    expect(character).toBeTruthy();
    const lifeEventTerms = character.terms.filter((term) => term.lifeEvents?.length);
    expect(lifeEventTerms.length).toBeGreaterThan(0);
    for (const term of lifeEventTerms) {
      const incident = term.event ?? term.mishap;
      const incidentStep = term.steps.find((step) => ['Event', 'Mishap'].includes(step.stage));
      expect(incident.label).toMatch(/^Life Event:/);
      expect(incident.label).not.toMatch(/Roll on the Life Events table/i);
      expect(incidentStep.result).toBe(incident.label);
      expect(incidentStep.detail).not.toMatch(/Roll on the Life Events table|page 34/i);
      expect(character.careerHistory[term.T].event).toBe(incident.label);
    }
  });

  it('uses 3 plus Education DM as the background skill budget', () => {
    const character = generateCharacter({ seed: 'home1234', terms: 1, campaignMode: 'chthonian', homeworld: 'Mars', upp: '222292' });
    const awards = backgroundAwards(character);

    expect(awards).toHaveLength(4);
    expect(awards.map((award) => award.skill)).toEqual(character.backgroundSkills);
    expect(awards.slice(0, 2).map((award) => award.skill)).toEqual(['Computers', 'Survival']);
    expect(awards.slice(0, 2).every((award) => award.source === 'Homeworld')).toBe(true);
    expect(awards.slice(2).every((award) => award.source === 'Education')).toBe(true);
  });

  it('caps background skills to the 1 to 5 Education DM range', () => {
    const lowEdu = generateCharacter({ seed: 'lowedu1234', terms: 1, campaignMode: 'chthonian', homeworld: 'Mars', upp: '222202' });
    const highEdu = generateCharacter({ seed: 'highedu1234', terms: 1, campaignMode: 'chthonian', homeworld: 'Mars', upp: '2222f2' });

    expect(backgroundAwards(lowEdu)).toHaveLength(1);
    expect(lowEdu.backgroundSkills).toEqual(['Computers']);
    expect(lowEdu.bio).toContain('trained in Computers before leaving home');
    expect(backgroundAwards(highEdu)).toHaveLength(5);
  });

  it('keeps Chthonian Stars on solar-system homeworlds', () => {
    const character = generateCharacter({ seed: 'cthon1234', campaignMode: 'chthonian', homeworld: 'Mars' });

    expect(character.homeworld.mode).toBe('chthonian');
    expect(character.homeworld.name).toBe('Mars');
    expect(character.homeworld.backgroundSkills).toContain('Survival');
  });

  it('formats a copyable record', () => {
    const text = formatCharacterText(generateCharacter({ seed: 'bead1234' }));

    expect(text).toContain('UPP:');
    expect(text).toContain('Bio:');
    expect(text).toContain('Professionally,');
    expect(text).toContain('Combat:');
    expect(text).toContain('Seed: bead1234');
  });
});
