import gameData from '../data/gameData.json';
import coreRules from '../data/coreRules.json';
import structuredCareerIncidents from '../data/structuredCareerIncidents.json';
import {
  ADVANCED_PSIONIC_TALENTS,
  BASIC_PSIONIC_TALENTS,
  BOOK04_PSION_SKILLS,
  PSION_BOOK04,
  PSIONIC_POWERS,
  PSIONIC_TALENTS,
} from '../data/psionBook04.js';
import { choice, learnSkills, sample, titleCase } from './helpers.js';
import { generateName, ETHNICITIES, GENDERS } from './names.js';
import { createRng, normalizeSeed } from './random.js';
import { d3, d6 } from './dice.js';
import { formatCharacteristicValue, formatUpp, generateStats, modifier, parseUpp, rollPsiValue } from './stats.js';
import { generateSpacecraft } from './spacecraft.js';
import { generateWorldFromRng, deriveEthnicity } from './world.js';
export { deriveEthnicity } from './world.js';

const STAT_NAMES = ['Str', 'Dex', 'End', 'Int', 'Edu', 'Soc'];
const PHYSICAL_STATS = ['Str', 'Dex', 'End'];
const MENTAL_STATS = ['Int', 'Edu'];
const MILITARY_CAREERS = new Set(['Army', 'Navy', 'Marines']);
const CAREER_QUALIFICATION_ALIASES = {
  Investigator: 'Agent',
  'Law Enforcement': 'Agent',
  'Organised Criminal': 'Rogue',
  Criminal: 'Rogue',
  Psionist: 'Psion',
  Psion: 'Psion',
};
const SKILL_SPECIALTIES = {
  Science: ['Psionics', 'Temporal', 'Dimensional'],
  Animals: ['riding', 'training', 'veterinary'],
  Art: ['acting', 'dance', 'holography', 'instrument', 'sculpting', 'writing'],
  Drive: ['hovercraft', 'tracked', 'wheeled'],
  Engineer: ['j-drive', 'life support', 'm-drive', 'power'],
  Flyer: ['airship', 'grav', 'rotor', 'wing'],
  'Gun Combat': ['energy', 'slug', 'shotgun'],
  Gunner: ['bay weapons', 'capital weapons', 'screens', 'turrets'],
  'Heavy Weapons': ['artillery', 'man portable', 'vehicle'],
  Language: ['Anglic', 'Vilani', 'Zdetl', 'Oynprith'],
  Melee: ['blade', 'bludgeon', 'natural', 'unarmed'],
  Pilot: ['capital ships', 'small craft', 'spacecraft'],
  Profession: ['belter', 'biologicals', 'civil engineering', 'hydroponics', 'polymers'],
  'Life Science': ['biology', 'cybernetics', 'genetics', 'psionicology'],
  'Physical Science': ['chemistry', 'electronics', 'physics'],
  'Social Science': ['archaeology', 'economics', 'history', 'linguistics', 'philosophy', 'psychology', 'sophontology'],
  'Space Science': ['planetology', 'robotics', 'xenology'],
  Trade: ['biologicals', 'civil engineering', 'hydroponics', 'polymers'],
};
const SCIENCE_SKILLS = ['Life Science', 'Social Science', 'Physical Science', 'Space Science'];
const PSION_WEAPON_SKILL_OPTIONS = [
  'Gun Combat (energy)',
  'Gun Combat (slug)',
  'Gun Combat (shotgun)',
  'Melee (blade)',
  'Melee (bludgeon)',
  'Heavy Weapons (man portable)',
];
const PSION_BOOK04_CAREERS = new Set(Object.keys(PSION_BOOK04.careers));
const PSION_BOOK04_SKILLS = new Set(BOOK04_PSION_SKILLS);
const PSION_BOOK04_ENTRY_CAREER = 'Dedicated Psion Agency';
const CORE_PSION_CAREER = 'Psion';
const BOOK04_SKILL_PATTERN = BOOK04_PSION_SKILLS
  .map((skill) => skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');
const DRAFT_TABLE = [
  ['Navy', null],
  ['Army', null],
  ['Marines', null],
  ['Merchant', 'Merchant Marine'],
  ['Scout', null],
  ['Agent', 'Law Enforcement'],
];
const careerIncidentTables = structuredCareerIncidents;
const EXPANSIONS = {
  psion: 'PSION',
  chthonianStars: 'CHTHONIAN_STARS',
  dilettante: 'DILETTANTE',
  agent: 'AGENT',
  scoundrel: 'SCOUNDREL',
  mercenary: 'MERCENARY',
  highGuard: 'HIGH_GUARD',
  scoutBook: 'SCOUT_BOOK',
  merchantPrince: 'MERCHANT_PRINCE',
};

const GENERIC_CAREER_EVENTS = [
  { min: 2, max: 2, label: 'Career crisis', effect: 'enemy_or_injury' },
  { min: 3, max: 3, label: 'Difficult assignment', effect: 'career_skill' },
  { min: 4, max: 4, label: 'Professional contact', effect: 'contact' },
  { min: 5, max: 5, label: 'Specialist training', effect: 'career_skill' },
  { min: 6, max: 6, label: 'Life event', effect: 'life_event' },
  { min: 7, max: 7, label: 'Routine service', effect: 'career_skill' },
  { min: 8, max: 8, label: 'Useful contact', effect: 'contact' },
  { min: 9, max: 9, label: 'Notable success', effect: 'advancement_bonus' },
  { min: 10, max: 10, label: 'Patron noticed your work', effect: 'patron' },
  { min: 11, max: 11, label: 'Rivalry', effect: 'rival' },
  { min: 12, max: 12, label: 'Major achievement', effect: 'advancement_bonus' },
];

export const CORE_SKILLS = [
  'Admin', 'Advocate', 'Animals', 'Art', 'Astrogation', 'Athletics',
  'Battle Dress', 'Broker', 'Carouse', 'Comms', 'Computers',
  'Deception', 'Diplomat', 'Drive', 'Engineer', 'Explosives', 'Flyer',
  'Gambler', 'Gun Combat', 'Gunner', 'Heavy Weapons', 'Investigate',
  'Jack of all Trades', 'Language', 'Leadership', 'Life Science',
  'Mechanic', 'Medic', 'Melee', 'Navigation', 'Persuade', 'Physical Science',
  'Pilot', 'Profession', 'Recon', 'Remote Operations', 'Science', 'Seafarer', 'Sensors',
  'Social Science', 'Space Science', 'Stealth', 'Steward', 'Streetwise',
  'Survival', 'Tactics', 'Trade', 'Vacc Suit', 'Zero-G',
];

export const BOOK04_SKILL_LIST = BOOK04_PSION_SKILLS.filter((skill) => !PSIONIC_TALENTS.includes(skill));

const RANDOM_SKILL_POOL = CORE_SKILLS.filter((skill) =>
  skill !== 'Science' && !PSION_BOOK04_SKILLS.has(skill) && !PSIONIC_TALENTS.includes(skill)
);

export const DEFAULT_RACE = 'Human';
export const RANDOM_RACE = 'random';
export const CHARACTER_RACES = [
  { value: DEFAULT_RACE, label: 'Human', source: 'Traveller Core Rulebook' },
  { value: 'Aslan', label: 'Aslan', source: 'Traveller Core Rulebook; High Guard' },
  { value: 'Droyne', label: 'Droyne', source: 'Traveller Core Rulebook; High Guard' },
  { value: 'Hiver', label: 'Hiver', source: 'Traveller Core Rulebook; High Guard' },
  { value: "K'kree", label: "K'kree", source: 'Traveller Core Rulebook; High Guard' },
  { value: 'Vargr', label: 'Vargr', source: 'Traveller Core Rulebook; High Guard' },
  { value: 'Zhodani', label: 'Zhodani', source: 'Traveller Core Rulebook; High Guard' },
  { value: 'Uplifted Ape', label: 'Uplifted Ape', source: 'Traveller Core Rulebook' },
  { value: 'Uplifted Dolphin', label: 'Uplifted Dolphin', source: 'Traveller Core Rulebook; High Guard' },
];

const DROYNE_CASTES = ['Worker', 'Warrior', 'Drone', 'Technician', 'Sport', 'Leader'];
const RACE_STAT_MODIFIERS = {
  Aslan: { Str: 2, Dex: -2 },
  Hiver: { Int: 2, Dex: -2 },
  Vargr: { Dex: 1, Str: -1, End: -1 },
  'Uplifted Ape': { Str: 2, End: 2, Dex: -2, Int: -2, Edu: -2, Soc: -2 },
  'Uplifted Dolphin': { Str: 4, End: 2, Int: -2, Edu: -2, Soc: -2 },
};

export const CAREER_EXPANSIONS = [
  { key: 'psion', label: 'Psion' },
  { key: 'chthonianStars', label: 'Chthonian Stars' },
  { key: 'dilettante', label: 'Dilettante' },
  { key: 'agent', label: 'Agent' },
  { key: 'scoundrel', label: 'Scoundrel' },
  { key: 'mercenary', label: 'Mercenary (CSC)' },
  { key: 'highGuard', label: 'High Guard' },
  { key: 'scoutBook', label: 'Scout' },
  { key: 'merchantPrince', label: 'Merchant Prince' },
];

export const WORLDS = Object.keys(gameData.WORLDS).sort();
export const CAMPAIGN_MODES = [
  { value: 'standard', label: 'Standard Traveller' },
  { value: 'chthonian', label: 'Chthonian Stars' },
];
export { ETHNICITIES, GENDERS };

export function normalizeCharacterRace(race, rng = null) {
  const cleaned = String(race || DEFAULT_RACE).trim();
  if (cleaned.toLowerCase() === RANDOM_RACE) {
    return choice(rng ?? Math.random, CHARACTER_RACES).value;
  }
  const match = CHARACTER_RACES.find((entry) => entry.value.toLowerCase() === cleaned.toLowerCase());
  return match?.value ?? DEFAULT_RACE;
}

export function characterRaceLabel(race) {
  return CHARACTER_RACES.find((entry) => entry.value === race)?.label ?? DEFAULT_RACE;
}

export function createRaceProfile(race, gender = '', rng = null) {
  const name = normalizeCharacterRace(race, rng);
  const profile = {
    name,
    gender,
    traits: [],
    statModifiers: RACE_STAT_MODIFIERS[name] ?? {},
    socialCharacteristic: 'Social Standing',
    socialAbbreviation: 'Soc',
    startingSkills: [],
    notes: [],
  };
  if (name === 'Aslan') {
    profile.traits.push('Natural Weapon (claw)');
    profile.startingSkills.push(['Melee (natural)', 0]);
    profile.notes.push('Territory is used in some Aslan social interactions.');
  } else if (name === 'Droyne') {
    const casteRoll = d6(rng ?? Math.random);
    profile.casteRoll = casteRoll;
    profile.caste = DROYNE_CASTES[casteRoll - 1] ?? 'Worker';
    profile.socialCharacteristic = 'Caste';
    profile.socialAbbreviation = 'Caste';
    profile.traits.push('Flyer (winged)', 'Small');
    if (profile.caste === 'Warrior') {
      profile.traits = profile.traits.filter((trait) => trait !== 'Small');
      profile.notes.push('Warrior caste Droyne are not Small.');
    }
    if (profile.caste === 'Leader') {
      profile.statModifiers = { ...profile.statModifiers, Int: 2 };
    }
  } else if (name === 'Hiver') {
    profile.traits.push('Infra-red vision');
  } else if (name === "K'kree") {
    profile.socialCharacteristic = 'Caste';
    profile.socialAbbreviation = 'Caste';
    profile.traits.push('Large');
  } else if (name === 'Vargr') {
    profile.socialCharacteristic = 'Charisma';
    profile.socialAbbreviation = 'Cha';
    profile.traits.push('Natural Weapon (bite)', 'Uplifted');
    profile.startingSkills.push(['Melee (natural)', 0]);
  } else if (name === 'Zhodani') {
    profile.notes.push('Zhodani intendants and nobles are psionic.');
  } else if (name === 'Uplifted Ape') {
    profile.traits.push('Uplifted');
  } else if (name === 'Uplifted Dolphin') {
    profile.traits.push('Uplifted', 'Aquatic', 'No Fine Manipulators');
  }
  return profile;
}

export function applyRaceStatModifiers(stats, raceProfile, { method = 'normal', rng = null, fixed = false } = {}) {
  const adjusted = { ...stats };
  if (!raceProfile || raceProfile.name === DEFAULT_RACE || fixed) return adjusted;

  if (method === 'normal') {
    if (raceProfile.name === 'Droyne') {
      if (raceProfile.caste !== 'Warrior') {
        adjusted.Str = d6(rng ?? Math.random);
        adjusted.End = d6(rng ?? Math.random);
        adjusted.Dex = d6(rng ?? Math.random, 3);
      }
      adjusted.Soc = raceProfile.casteRoll ?? d6(rng ?? Math.random);
    } else if (raceProfile.name === "K'kree") {
      adjusted.Str = d6(rng ?? Math.random, 3);
      adjusted.End = d6(rng ?? Math.random, 3);
    }
  }

  for (const [stat, delta] of Object.entries(raceProfile.statModifiers ?? {})) {
    adjusted[stat] = Math.max(0, (adjusted[stat] ?? 0) + delta);
  }
  return adjusted;
}

export function careerCatalog(expansions = {}) {
  const careers = buildCareers(expansions);
  return Object.fromEntries(
    Object.entries(careers).map(([career, specs]) => [career, Object.keys(specs).sort()]),
  );
}

export function isBook04PsionCareer(career) {
  return PSION_BOOK04_CAREERS.has(career);
}

export function isPsionicCareer(career) {
  return career === CORE_PSION_CAREER || PSION_BOOK04_CAREERS.has(career);
}

export function careerGroups(expansions = {}, activeCareers = {}) {
  const active = new Set(Object.keys(activeCareers).filter((c) => !c.endsWith(' Officer')));
  const groups = [];
  const coreCareerSource = !expansions.psion && gameData.PSION
    ? { ...gameData.CAREERS, ...gameData.PSION }
    : gameData.CAREERS;
  const coreNames = Object.keys(coreCareerSource).filter((c) => !c.endsWith(' Officer') && active.has(c)).sort();
  if (coreNames.length) groups.push({ label: 'Core Rulebook', careers: coreNames });
  for (const { key, label } of CAREER_EXPANSIONS) {
    const data = expansionCareerData(key);
    if (!expansions[key] || !data) continue;
    const names = Object.keys(data).filter((c) => !c.endsWith(' Officer') && active.has(c)).sort();
    if (names.length) groups.push({ label, careers: names });
  }
  return groups;
}

export function generateCharacter(options = {}) {
  const seed = normalizeSeed(options.seed);
  const rng = createRng(seed);
  const campaignMode = options.campaignMode || (options.expansions?.chthonianStars ? 'chthonian' : 'standard');
  const expansions = options.expansions ?? {};
  const careers = buildCareers(expansions);
  const fallbackCareers = buildFallbackCareers(expansions);
  const gender = options.gender || choice(rng, GENDERS);
  const raceProfile = createRaceProfile(options.race, gender, rng);
  const race = raceProfile.name;
  const homeworld = generateHomeworld(rng, { campaignMode, requested: options.homeworld });
  const ethnicity = options.ethnicity || (
    expansions.chthonianStars
      ? choice(rng, coreRules.ethnicityGeneration.chthonianStars)
      : deriveEthnicity(homeworld.name)
  );
  const name = options.name || generateName(rng, { ethnicity, gender, race });
  const termsRequested = clampInt(options.terms, 1, 8, 3);
  const stats = statsFromOptions(options, seed, rng, raceProfile);
  const skills = {};
  const history = [`BACKGROUND`, ` Starting UPP: ${formatUpp(stats, options.psi ? stats.Psi : null)} [${averageCore(stats).toFixed(1)}]`];
  const terms = [];
  const benefits = [];
  const equipment = [];
  const contacts = [];
  const enemies = [];
  const awards = [];
  const injuries = [];
  const events = [];
  const mishaps = [];
  const lifeEvents = [];
  const aging = [];
  const debts = [];
  const psionState = createPsionState();
  let credits = 0;
  let cashRolls = 0;
  let currentCareer = null;
  let currentSpec = null;
  let newCareer = false;
  let commissioned = false;
  let usedDraft = false;
  const enteredCareers = [];
  let currentSegment = null;
  const pending = {
    nextQualificationDm: 0,
    nextSurvivalDm: 0,
    forceDraft: false,
    forceCareer: null,
    blockedCareers: new Set(),
    autoQualifyCareers: new Set(),
  };

  for (const [skill, value] of raceProfile.startingSkills ?? []) {
    gainSkill(skills, skill, value);
    history.push(` Learned ${skill} ${skills[skill]} from ${race}.`);
  }

  const backgroundSkillBudget = backgroundSkillCount(stats.Edu);
  const backgroundSkills = chooseBackgroundSkills(rng, homeworld, backgroundSkillBudget);
  learnSkills(skills, backgroundSkills);
  for (const [skill, value, source] of backgroundSkills) {
    history.push(` Learned ${skill} ${value} from ${source}.`);
  }

  const requestedPath = options.careerPlan?.length
    ? options.careerPlan.map((term) => ({
      career: term.career || null,
      spec: term.spec || null,
    }))
    : parseCareerPath(options.path);

  for (let index = 0; index < termsRequested; index += 1) {
    const term = blankTerm(index);
    term.steps = [];
    history.push(`TERM ${index}`);
    const requested = requestedPath[index];
    const requestedCareer = requested?.career ? resolveCareerForCatalog(requested.career, careers) : null;
    if (requestedCareer && careers[requestedCareer] && canEnterCareer(requestedCareer, currentCareer, enteredCareers, pending, { raceProfile })) {
      currentCareer = requestedCareer;
      currentSpec = careers[currentCareer][requested.spec] ? requested.spec : choice(rng, Object.keys(careers[currentCareer]));
      newCareer = index === 0 || terms[index - 1].Career !== currentCareer;
    } else if (index > 0 && !newCareer && currentCareer) {
      currentCareer = terms[index - 1].Career;
      currentSpec = terms[index - 1].Spec;
    } else if (pending.forceCareer) {
      const forcedCareer = resolveCareerForCatalog(pending.forceCareer, careers);
      if (forcedCareer && careers[forcedCareer] && canEnterCareer(forcedCareer, currentCareer, enteredCareers, pending, { raceProfile })) {
        currentCareer = forcedCareer;
        currentSpec = choice(rng, Object.keys(careers[currentCareer]));
        pending.forceCareer = null;
        newCareer = true;
      } else {
        [currentCareer, currentSpec] = pickCareer(rng, careers, stats, enteredCareers, currentCareer, pending, skills, index, { raceProfile });
        newCareer = true;
      }
    } else {
      [currentCareer, currentSpec] = pickCareer(rng, careers, stats, enteredCareers, currentCareer, pending, skills, index, { raceProfile });
      newCareer = true;
    }
    if (!currentSpec) {
      currentSpec = choice(rng, Object.keys(careers[currentCareer]));
    }
    if (pending.forceDraft && newCareer) {
      [currentCareer, currentSpec, usedDraft] = draftOrDrift(rng, careers, fallbackCareers, usedDraft);
      pending.forceDraft = false;
    }

    term.Career = currentCareer;
    term.Spec = currentSpec;
    term.Commissioned = commissioned;
    history.push(` Career: ${currentCareer} (${currentSpec}).`);

    let table = careers[currentCareer][currentSpec];
    term.Qualification = qualify(rng, stats, table, currentCareer, enteredCareers, newCareer, pending, {
      age: gameData.STARTING_AGE + (index * 4),
      skills,
      termIndex: index,
      raceProfile,
      gender,
      spec: currentSpec,
    });
    term.Q = term.Qualification.success;
    term.steps.push({
      stage: 'Qualification',
      roll: formatCheckRoll(term.Qualification),
      result: term.Q ? 'Qualified' : 'Failed qualification',
      detail: `${currentCareer} ${formatTarget(table.Qual)}${term.Qualification.reason ? ` (${term.Qualification.reason})` : ''}`,
    });
    if (!term.Q) {
      [currentCareer, currentSpec, usedDraft] = draftOrDrift(rng, careers, fallbackCareers, usedDraft);
      commissioned = false;
      term.Career = currentCareer;
      term.Spec = currentSpec;
      term.Commissioned = false;
      newCareer = true;
      table = careers[currentCareer][currentSpec];
      history.push(` Failed to qualify. New Career: ${currentCareer}.`);
      term.steps.push({
        stage: usedDraft ? 'Draft' : 'Drifter fallback',
        roll: usedDraft ? 'draft table' : '-',
        result: `${currentCareer} / ${currentSpec}`,
        detail: 'Failed qualification redirected the term.',
      });
    }
    if (newCareer) {
      enteredCareers.push(currentCareer);
      currentSegment = startCareerSegment(currentCareer);
    }

    term.Edu = index === 0 ? backgroundSkillBudget : 0;
    const basicTraining = resolveBasicTraining(rng, index, newCareer, terms, currentCareer, currentSpec, skills);
    term.BT = basicTraining?.entries?.length ?? 0;
    if (basicTraining?.entries?.length) {
      const learned = basicTraining.entries;
      const resolvedLearned = learned.map(([skill, value]) => [resolveAwardedSkill(rng, skills, skill), value]);
      resolvedLearned.forEach(([skill, value]) => {
        gainSkill(skills, skill, value);
        history.push(` Learned ${skill} ${skills[skill]} in Basic Training.`);
      });
      term.steps.push({
        stage: 'Basic Training',
        roll: basicTraining.roll,
        result: resolvedLearned.map(([skill, value]) => `${skill} ${value}`).join(', '),
        detail: basicTraining.detail,
      });
    }

    term.SR = 1;
    term.SurvivalDm = pending.nextSurvivalDm;
    pending.nextSurvivalDm = 0;
    term.Survival = rollCheck(rng, stats, table.Surv, term.SurvivalDm);
    term.S = term.Survival.success;
    term.steps.push({
      stage: 'Survival',
      roll: formatCheckRoll(term.Survival),
      result: term.S ? 'Survived' : 'Mishap',
      detail: `${formatTarget(table.Surv)}${term.SurvivalDm ? `, DM ${signed(term.SurvivalDm)}` : ''}`,
    });
    if (!term.S) {
      term.A = false;
      newCareer = true;
      const mishap = rollCareerTable(rng, currentCareer, 'mishaps');
      const lifeEventStart = lifeEvents.length;
      term.EM = `m[${mishap.roll}]`;
      term.mishap = termRecord(resolveMishap(rng, mishap.roll, stats, {
        contacts,
        enemies,
        injuries,
        lifeEvents,
        career: currentCareer,
        spec: currentSpec,
        skills,
        awards,
        currentSegment,
        pending,
        psionics: psionState,
        creditsRef: () => credits,
        setCredits: (value) => { credits = value; },
      }), index, currentCareer, currentSpec);
      term.incidents = [term.mishap];
      term.lifeEvents = attachLifeEventsToTerm(lifeEvents, lifeEventStart, index, currentCareer, currentSpec);
      resolveLifeEventTrigger(term.mishap, term.lifeEvents);
      mishaps.push(term.mishap);
      term.S = Boolean(term.mishap.continueCareer);
      newCareer = !term.S;
      history.push(` Mishap: ${term.mishap.label}.`);
      term.steps.push({
        stage: 'Mishap',
        roll: mishap.text,
        result: term.mishap.label,
        detail: detailForIncident(term.mishap),
      });
    } else {
      newCareer = false;
      term.steps.push(skillStep('Service Skill', skillRoll(rng, stats, skills, currentCareer, currentSpec, history, { commissioned })));
      const event = rollCareerTable(rng, currentCareer, 'events');
      const lifeEventStart = lifeEvents.length;
      term.EM = `e[${event.roll}]`;
      term.event = termRecord(resolveCareerEvent(rng, event.roll, stats, skills, currentCareer, currentSpec, {
        contacts,
        enemies,
        awards,
        injuries,
        lifeEvents,
        career: currentCareer,
        spec: currentSpec,
        skills,
        currentSegment,
        pending,
        psionics: psionState,
        setCredits: (value) => { credits = value; },
        creditsRef: () => credits,
      }, history), index, currentCareer, currentSpec);
      term.incidents = [term.event];
      term.lifeEvents = attachLifeEventsToTerm(lifeEvents, lifeEventStart, index, currentCareer, currentSpec);
      resolveLifeEventTrigger(term.event, term.lifeEvents);
      events.push(term.event);
      history.push(` Event: ${term.event.label}.`);
      term.steps.push({
        stage: 'Event',
        roll: event.text,
        result: term.event.label,
        detail: detailForIncident(term.event),
      });
      const commissionAttempt = MILITARY_CAREERS.has(currentCareer) && !commissioned && shouldAttemptCommission(stats, table);
      if (commissionAttempt) {
        const commission = rollCheck(rng, stats, ['Soc', gameData.COMMISSION ?? 8]);
        term.Commission = commission.success;
        term.CommissionRoll = commission.total;
        term.CommissionCheck = commission;
        term.steps.push({
          stage: 'Commission',
          roll: formatCheckRoll(commission),
          result: commission.success ? 'Commissioned' : 'Not commissioned',
          detail: `Soc ${gameData.COMMISSION ?? 8}+`,
        });
        if (commission.success) {
          commissioned = true;
          term.Commissioned = true;
          term.Rnk = Math.max(term.Rnk ?? 0, 1);
          history.push(` Commissioned as a ${currentCareer} officer.`);
          term.steps.push(skillStep('Rank Reward', rankRoll(rng, stats, skills, `${currentCareer} Officer`, currentSpec, 1, history)));
        }
      }
      if (term.event.automaticPromotion || term.event.automaticCommission) {
        if (term.event.automaticCommission && MILITARY_CAREERS.has(currentCareer) && !commissioned) {
          commissioned = true;
          term.Commission = true;
          term.Commissioned = true;
          term.Rnk = Math.max(term.Rnk ?? 0, 1);
          term.steps.push(skillStep('Automatic Commission Reward', rankRoll(rng, stats, skills, `${currentCareer} Officer`, currentSpec, 1, history)));
        } else {
          term.Rnk = rankForTerm(index, terms, currentCareer, true, commissioned || term.Commissioned, term.Rnk);
          term.steps.push(skillStep('Automatic Promotion Reward', rankRoll(rng, stats, skills, commissioned ? `${currentCareer} Officer` : currentCareer, currentSpec, term.Rnk, history)));
        }
        history.push(` Automatically advanced from event ${term.event.roll}.`);
      }
      const eventAdvancementDm = term.event.advancementDm ?? 0;
      const raceAdvancementDm = raceCareerAdvancementDm(raceProfile, gender, currentCareer, currentSpec, table.Adv);
      const advancement = rollCheck(rng, stats, table.Adv, eventAdvancementDm + raceAdvancementDm);
      term.Advancement = advancement;
      term.AdvancementRoll = advancement.natural;
      term.A = advancement.success;
      term.steps.push({
        stage: 'Advancement',
        roll: formatCheckRoll(advancement),
        result: term.A ? 'Advanced' : 'No advancement',
        detail: `${formatTarget(table.Adv)}${eventAdvancementDm ? `, event DM ${signed(eventAdvancementDm)}` : ''}${raceAdvancementDm ? `, race DM ${signed(raceAdvancementDm)}` : ''}`,
      });
      if (term.A) {
        term.SR += 1;
        term.steps.push(skillStep('Advancement Skill', skillRoll(rng, stats, skills, currentCareer, currentSpec, history, { commissioned: commissioned || term.Commissioned })));
      }
      term.MustLeave = advancement.natural <= careerTermCount(terms, currentCareer) + 1 && advancement.natural !== 12;
      term.MustContinue = advancement.natural === 12;
    }

    term.Rnk = rankForTerm(index, terms, currentCareer, Boolean(term.A), commissioned || term.Commissioned, term.Rnk);
    if (term.A) {
      history.push(` Promoted to Rank ${term.Rnk}.`);
      term.steps.push(skillStep('Rank Reward', rankRoll(rng, stats, skills, commissioned ? `${currentCareer} Officer` : currentCareer, currentSpec, term.Rnk, history)));
    }

    currentSegment.terms += term.S ? 1 : 0;
    currentSegment.highestRank = Math.max(currentSegment.highestRank, term.Rnk ?? 0);
    currentSegment.leftByMishap = Boolean(term.mishap && !term.mishap.continueCareer);
    term.Aging = index < 3 ? null : applyAging(rng, stats, index + 1, debts);
    term.Age = term.Aging ? term.Aging.roll : '-';
    if (term.Aging) aging.push(term.Aging);
    term.steps.push({
      stage: 'Aging',
      roll: term.Aging ? `2d6 = ${term.Aging.natural}; ${term.Aging.natural} - ${index + 1} terms = ${term.Aging.roll}` : '-',
      result: term.Aging ? agingResultText(term.Aging) : 'No aging roll before term 4',
      detail: term.Aging?.crisis ? `Medical debt ${term.Aging.crisis.amount} Cr.` : '',
    });
    terms.push(term);
    if (stats.Psi !== undefined && !isPsionicCareer(currentCareer)) {
      stats.Psi = Math.max(0, stats.Psi - 1);
    }

    const finalTerm = index === termsRequested - 1;
    const leavingCareer = finalTerm || !term.S || (term.MustLeave && !term.MustContinue);
    if (leavingCareer) {
      const mustered = musterOutCareer(rng, stats, skills, currentSegment, benefits, equipment, {
        cashRolls,
        raceProfile,
        gender,
        getCashRolls: () => cashRolls,
        addCashRoll: () => { cashRolls += 1; },
        addCredits: (amount) => { credits += amount; },
      });
      term.Ben = mustered.rolls;
      term.MusteringOut = mustered;
      if (mustered.details.length) {
        for (const detail of mustered.details) {
          term.steps.push({
            stage: detail.table,
            roll: detail.roll,
            result: detail.result,
          });
        }
      } else {
        term.steps.push({
          stage: 'Mustering Out',
          roll: '-',
          result: mustered.items.length ? mustered.items.map((item) => item.name).join(', ') : 'No benefits',
          detail: `${mustered.rolls} benefit roll${mustered.rolls === 1 ? '' : 's'} from ${currentSegment.career}.`,
        });
      }
      newCareer = true;
      commissioned = false;
    } else {
      newCareer = false;
      term.Ben = 0;
    }
  }

  const age = gameData.STARTING_AGE + terms.length * 4 + (options.randAge ? d3(rng, terms.length) - 2 * terms.length : 0);
  const personality = options.personality ? generatePersonality(rng) : null;
  const careerPath = summarizeCareerPath(terms);
  const finalUpp = formatUpp(stats, options.psi ? stats.Psi : null);
  const purchased = purchaseCareerKit(rng, careerPath, homeworld, credits, equipment, skills);
  credits -= purchased.reduce((total, item) => total + item.cost, 0);
  equipment.push(...purchased);
  const combatWeapon = purchaseCombatWeapon(credits, equipment, skills);
  if (combatWeapon) {
    credits -= combatWeapon.cost;
    equipment.push(combatWeapon);
  }
  for (const debt of debts) credits -= debt.amount;
  normalizeSpecialtySkills(skills);
  const combat = buildCombatTable(equipment, skills, stats);
  const psionics = buildPsionics(skills, stats, terms, options, psionState);
  const spacecraft = generateSpacecraft(rng, careerPath, benefits, equipment);
  const resume = buildResume({ terms, skills, benefits, equipment, contacts, enemies, awards, injuries, events, mishaps, lifeEvents, careerPath });
  const bio = buildCharacterBio({ name, gender, homeworld, backgroundSkills: backgroundSkills.map(([skill]) => skill), careerPath, events, mishaps, lifeEvents });
  const pension = calculatePension(terms);
  const totalDebt = debts.reduce((sum, d) => sum + d.amount, 0);
  const careerHistory = terms.map((term) => ({
    term: term.T + 1,
    career: term.Career,
    spec: term.Spec,
    rank: term.Rnk ?? 0,
    title: rankTitle(term.Career, term.Rnk),
    event: term.mishap ? term.mishap.label : (term.event ? term.event.label : null),
    incidentType: term.mishap ? 'Mishap' : (term.event ? 'Event' : null),
    incidentRoll: term.mishap?.roll ?? term.event?.roll ?? null,
    lifeEvents: term.lifeEvents ?? [],
    survived: Boolean(term.S),
  }));

  return {
    seed,
    identity: { name, gender, race, ethnicity },
    name,
    gender,
    race,
    raceProfile,
    ethnicity,
    campaignMode,
    homeworld,
    backgroundSkills: backgroundSkills.map(([skill]) => skill),
    age,
    stats,
    upp: finalUpp,
    average: averageCore(stats),
    careerPath,
    careerHistory,
    terms,
    skills: Object.fromEntries(Object.entries(skills).filter(([, value]) => value >= 0).sort()),
    benefits,
    equipment,
    combat,
    psionics,
    spacecraft,
    cash: credits,
    credits,
    pension,
    totalDebt,
    contacts,
    enemies,
    injuries,
    aging,
    debts,
    awards,
    events,
    mishaps,
    lifeEvents,
    bio,
    resume,
    unresolved: [],
    personality,
    history,
    plainText: '',
  };
}

function buildCareers(expansions) {
  const careers = structuredClone(gameData.CAREERS);
  if (!expansions.psion && gameData.PSION) {
    Object.assign(careers, structuredClone(gameData.PSION));
  }
  for (const [key, dataKey] of Object.entries(EXPANSIONS)) {
    if (expansions[key]) {
      Object.assign(careers, structuredClone(expansionCareerData(key, dataKey)));
    }
  }
  if (expansions.chthonianStars) {
    delete careers.Nobility;
    delete careers.Scout;
  }
  if (expansions.agent) {
    delete careers.Agent;
  }
  if (expansions.scoundrel) {
    delete careers.Drifter;
  }
  if (careerIncidentTables) {
    for (const career of Object.keys(careers)) {
      if (!hasCompleteLocalEventTable(career)) delete careers[career];
    }
  }
  return careers;
}

function expansionCareerData(key, dataKey = EXPANSIONS[key]) {
  if (key === 'psion') return PSION_BOOK04.careers;
  return dataKey && gameData[dataKey] ? gameData[dataKey] : null;
}

function resolveCareerForCatalog(career, careers) {
  if (!career) return null;
  if (careers[career]) return career;
  if ([CORE_PSION_CAREER, PSION_BOOK04_ENTRY_CAREER].includes(career)) {
    if (careers[CORE_PSION_CAREER]) return CORE_PSION_CAREER;
    if (careers[PSION_BOOK04_ENTRY_CAREER]) return PSION_BOOK04_ENTRY_CAREER;
  }
  return null;
}

function buildFallbackCareers(expansions) {
  const fallback = [...gameData.FALLBACK_CAREERS];
  if (expansions.scoundrel) {
    return fallback.filter((career) => career !== 'Drifter').concat(['Wanderer', 'Scavenger']);
  }
  return fallback;
}

function statsFromOptions(options, seed, rng, raceProfile = null) {
  const method = options.method || 'normal';
  const psi = options.psi || '';
  if (options.upp) {
    const parsed = parseUpp(options.upp);
    return {
      ...parsed.values,
      Psi: parsed.psiValue ?? rollPsiValue(rng, method, psi, parsed.values),
    };
  }
  const generated = generateStats({ method, psi, seed });
  return {
    ...applyRaceStatModifiers(generated.values, raceProfile, { method, rng }),
    Psi: generated.psiValue,
  };
}

function backgroundSkillCount(education) {
  return Math.max(1, Math.min(5, gameData.STARTING_SKILLS + modifier(education)));
}

function chooseBackgroundSkills(rng, homeworld, count) {
  const mandatory = uniqueSkillEntries(homeworld.backgroundSkills.map((skill) => [skill, 0]));
  const homeworldSkills = mandatory.slice(0, count).map(([skill, value]) => [skill, value, 'Homeworld']);
  const remaining = Math.max(0, count - homeworldSkills.length);
  const extras = sample(
    rng,
    gameData.EDU_SKILLS.filter(([skill]) => !mandatory.some(([owned]) => owned === skill)),
    remaining,
  ).map(([skill, value]) => [skill, value, 'Education']);
  return [...homeworldSkills, ...extras];
}

function canEnterCareer(career, currentCareer, enteredCareers, pending = null, context = {}) {
  if (pending?.blockedCareers?.has(career)) return false;
  if (raceCareerBlockReason(context.raceProfile, career)) return false;
  if (career === currentCareer || career === 'Drifter') return true;
  return !enteredCareers.includes(career);
}

function previousCareerCount(enteredCareers, career) {
  return new Set(enteredCareers.filter((entered) => entered !== career && entered !== 'Drifter')).size;
}

function draftOrDrift(rng, careers, fallbackCareers, usedDraft) {
  if (!usedDraft) {
    const [career, spec] = choice(rng, DRAFT_TABLE);
    if (careers[career]) {
      return [career, spec && careers[career][spec] ? spec : choice(rng, Object.keys(careers[career])), true];
    }
  }
  const filtered = fallbackCareers.filter((career) => careers[career]);
  const drifter = fallbackCareers.includes('Drifter') && careers.Drifter ? 'Drifter' : choice(rng, filtered.length ? filtered : ['Drifter']);
  return [drifter, choice(rng, Object.keys(careers[drifter])), usedDraft];
}

function startCareerSegment(career) {
  return {
    career: career.replace(' Officer', ''),
    terms: 0,
    highestRank: 0,
    leftByMishap: false,
    benefitDm: 0,
    extraBenefitRolls: 0,
    lostBenefitRolls: 0,
    keepFailedTermBenefit: false,
  };
}

function careerTermCount(terms, career) {
  return terms.filter((term) => term.Career === career).length;
}

function shouldAttemptCommission(stats, advancementTable) {
  const commissionScore = modifier(stats.Soc ?? 0) - (gameData.COMMISSION ?? 8);
  const advancementScore = modifier(stats[advancementTable[0]] ?? 0) - advancementTable[1];
  return commissionScore >= advancementScore - 2;
}

function raceCareerBlockReason(raceProfile, career) {
  if (raceProfile?.name === 'Hiver' && career === 'Naval Pilot') {
    return 'Hivers cannot choose the Pilot career';
  }
  return null;
}

function raceCareerQualificationDm(raceProfile, career, spec = '') {
  const race = raceProfile?.name;
  if (!race) return 0;
  if (race === 'Droyne' && (spec === 'Support' || career === 'Engineer' || career === 'Naval Engineer')) return 1;
  if (race === 'Hiver' && career === 'Naval Intelligence') return 2;
  if (race === "K'kree" && isNavalCareer(career)) return -1;
  if (race === 'Vargr' && isFlightPilotOrGunnerPath(career, spec)) return 1;
  if (race === 'Zhodani' && isNavalCareer(career)) return 1;
  if (race === 'Uplifted Dolphin' && isFlightCareer(career, spec)) return 2;
  return 0;
}

function raceCareerAdvancementDm(raceProfile, gender, career, spec, advancementTable) {
  if (raceProfile?.name !== 'Aslan' || !isNavalCareer(career)) return 0;
  const stat = advancementTable?.[0];
  if (gender === 'male' && PHYSICAL_STATS.includes(stat)) return 1;
  if (gender === 'female' && ['Int', 'Edu', 'Soc'].includes(stat)) return 1;
  return 0;
}

function raceCashBenefitDm(raceProfile, career) {
  return raceProfile?.name === 'Aslan' && isNavalCareer(career) ? -1 : 0;
}

function isNavalCareer(career) {
  return ['Navy', 'Navy Officer', 'Crewman', 'Gunnery', 'Naval Pilot', 'Flight Crew', 'Naval Intelligence'].includes(career);
}

function isFlightCareer(career, spec = '') {
  return career === 'Flight Crew' || career === 'Naval Pilot' || spec === 'Flight' || /Pilot/i.test(career) || /Pilot/i.test(spec);
}

function isFlightPilotOrGunnerPath(career, spec = '') {
  return isFlightCareer(career, spec) || career === 'Gunnery' || /Gunnery|Gunner/i.test(spec);
}

function pickCareer(rng, careers, stats, enteredCareers, currentCareer, pending = null, skills = {}, termIndex = 0, context = {}) {
  const ranked = [];
  for (const [career, specs] of Object.entries(careers)) {
    if (!canEnterCareer(career, currentCareer, enteredCareers, pending, context) || career.endsWith('Officer')) continue;
    if (!careerPrerequisiteMet(career, skills)) continue;
    for (const [spec, table] of Object.entries(specs)) {
      const score = Object.values(table).reduce((total, [stat, target]) => {
        if (!target) return total;
        const skillLevel = skills[stat];
        if (skillLevel !== undefined) return total + (skillLevel - target);
        return total + ((stats[stat] ?? 0) - target);
      }, 0);
      const rule = psionCareerRule(career);
      const age = gameData.STARTING_AGE + (termIndex * 4);
      const ageScore = rule?.agePenalty && age >= rule.agePenalty.min ? rule.agePenalty.dm : 0;
      const raceScore = raceCareerQualificationDm(context.raceProfile, career, spec);
      ranked.push([score + ageScore + raceScore, career, spec]);
    }
  }
  ranked.sort((a, b) => b[0] - a[0]);
  const pick = choice(rng, ranked.slice(0, 5));
  return [pick[1], pick[2]];
}

function qualify(rng, stats, table, career, enteredCareers, newCareer, pending = null, context = {}) {
  if (!table.Qual?.[1] || !newCareer) return { success: true, reason: 'continuing current career' };
  const blockedByRace = raceCareerBlockReason(context.raceProfile, career);
  if (blockedByRace) {
    if (pending) pending.nextQualificationDm = 0;
    return {
      natural: null,
      total: null,
      success: false,
      stat: table.Qual[0],
      target: table.Qual[1],
      mods: 0,
      reason: blockedByRace,
    };
  }
  if (pendingAutoQualifies(pending, career)) {
    pending.nextQualificationDm = 0;
    return { success: true, reason: 'automatic qualification from prior event' };
  }
  if (career === 'Nobility' || career === 'Aristocrat') {
    const total = stats.Soc;
    return {
      natural: null,
      total,
      success: total >= table.Qual[1],
      stat: 'Soc',
      target: table.Qual[1],
      mods: 0,
      reason: 'Social Standing qualification',
    };
  }
  const psionRule = psionCareerRule(career);
  if (psionRule) {
    const prerequisite = missingPsionPrerequisite(psionRule, context.skills ?? {});
    if (prerequisite) {
      if (pending) pending.nextQualificationDm = 0;
      return {
        natural: null,
        total: null,
        success: false,
        stat: table.Qual[0],
        target: table.Qual[1],
        mods: 0,
        reason: prerequisite,
      };
    }
    const mod = psionQualificationDm(psionRule, stats, enteredCareers, career, pending, context.age);
    if (pending) pending.nextQualificationDm = 0;
    if (psionRule.qualification === 'talent' || PSIONIC_TALENTS.includes(table.Qual[0])) {
      const result = rollTalentCheck(rng, stats, context.skills ?? {}, table.Qual, mod);
      return {
        ...result,
        mods: mod,
        stat: table.Qual[0],
        target: table.Qual[1],
        reason: `${table.Qual[0]} talent qualification`,
      };
    }
    const result = rollCheck(rng, stats, table.Qual, mod);
    return {
      ...result,
      mods: mod,
      stat: table.Qual[0],
      target: table.Qual[1],
      reason: 'Psion qualification',
    };
  }
  const mod = -previousCareerCount(enteredCareers, career)
    + (pending?.nextQualificationDm ?? 0)
    + raceCareerQualificationDm(context.raceProfile, career, context.spec);
  if (pending) pending.nextQualificationDm = 0;
  const result = rollCheck(rng, stats, table.Qual, mod);
  return { ...result, mods: mod, stat: table.Qual[0], target: table.Qual[1] };
}

function statCheck(rng, stats, [stat, target], mods = 0) {
  return rollCheck(rng, stats, [stat, target], mods).success;
}

function rollCheck(rng, stats, [stat, target], mods = 0) {
  const natural = d6(rng, 2);
  const total = natural + modifier(stats[stat] ?? 0) + mods;
  return {
    natural,
    total,
    success: natural !== 2 && total >= target,
    stat,
    target,
    mods,
  };
}

function rollTalentCheck(rng, stats, skills, [talent, target], mods = 0) {
  const natural = d6(rng, 2);
  const talentLevel = skills[talent] ?? -3;
  const total = natural + talentLevel + modifier(stats.Psi ?? 0) + mods;
  return {
    natural,
    total,
    success: natural !== 2 && total >= target,
    stat: talent,
    target,
    mods,
    skillLevel: talentLevel,
  };
}

function pendingAutoQualifies(pending, career) {
  if (!pending?.autoQualifyCareers) return false;
  const aliases = [career];
  if (career === CORE_PSION_CAREER) aliases.push(PSION_BOOK04_ENTRY_CAREER);
  if (career === PSION_BOOK04_ENTRY_CAREER) aliases.push(CORE_PSION_CAREER);
  const matched = aliases.find((alias) => pending.autoQualifyCareers.has(alias));
  if (!matched) return false;
  pending.autoQualifyCareers.delete(matched);
  return true;
}

function psionCareerRule(career) {
  return PSION_BOOK04.qualificationRules[career] ?? null;
}

function psionQualificationDm(rule, stats, enteredCareers, career, pending = null, age = gameData.STARTING_AGE) {
  let dm = (pending?.nextQualificationDm ?? 0)
    + previousCareerCount(enteredCareers, career) * (rule.previousCareerDm ?? -2);
  for (const condition of rule.conditionalDms ?? []) {
    if ((stats[condition.stat] ?? 0) >= condition.min) dm += condition.dm;
  }
  if (rule.agePenalty && age >= rule.agePenalty.min) dm += rule.agePenalty.dm;
  return dm;
}

function missingPsionPrerequisite(rule, skills) {
  if (rule.prerequisite === 'trainedTalent' && !knownPsionicTalents(skills).length) {
    return 'requires one trained psionic Talent';
  }
  if (rule.requiredTalent && (skills[rule.requiredTalent] ?? -1) < 0) {
    return `requires ${rule.requiredTalent} Talent`;
  }
  return null;
}

function careerPrerequisiteMet(career, skills = {}) {
  const rule = psionCareerRule(career);
  return !rule || !missingPsionPrerequisite(rule, skills);
}

function skillRoll(rng, stats, skills, career, spec, history, { commissioned = false } = {}) {
  const baseCareer = career.replace(' Officer', '');
  const tabs = availableSkillTables(baseCareer, spec, stats, commissioned);
  const tab = choice(rng, tabs);
  const roll = d6(rng);
  const entry = getSkillSlice(baseCareer, spec, tab)[roll - 1];
  const applied = applySkillOrStat(rng, stats, skills, entry[0], entry[1], history, `from the ${tab} table`);
  return { table: tab, roll, entry, applied };
}

function rankRoll(rng, stats, skills, career, spec, rank, history) {
  const key = `${career}|${spec}`;
  const entry = careerRankTable(career, spec)?.[Math.min(rank, 6)];
  if (!entry) return null;
  const applied = applySkillOrStat(rng, stats, skills, entry[0], entry[1], history, 'from advancement');
  return { table: 'Ranks and Bonuses', roll: rank, entry, applied };
}

function applySkillOrStat(rng, stats, skills, attr, value, history, source) {
  const picked = choice(rng, String(attr).split(' or '));
  if ([...STAT_NAMES, 'Psi'].includes(picked)) {
    stats[picked] = Math.max(0, (stats[picked] ?? 0) + 1);
    history.push(` Received +1 ${picked} ${source}.`);
    return { type: 'stat', name: picked, value: stats[picked] };
  } else {
    const skill = resolveAwardedSkill(rng, skills, picked);
    gainSkill(skills, skill, value);
    history.push(` Learned ${skill} ${skills[skill]} ${source}.`);
    return { type: 'skill', name: skill, value: skills[skill] };
  }
}

function getSkillSlice(career, spec, tab) {
  const table = careerSkillTable(career, spec) ?? gameData.SKILLS[`Drifter|Wanderer`];
  const start = gameData.SKILL_TYPES[tab] * 6;
  return table.slice(start, start + 6);
}

function basicTrainingSkillTable(career) {
  if (career === CORE_PSION_CAREER) return 'Specialization';
  return 'BT';
}

function resolveBasicTraining(rng, index, newCareer, terms, career, spec, skills) {
  const count = basicTrainingCount(index, newCareer, terms, career);
  if (!count) return null;
  if (PSION_BOOK04.basicTraining[career]?.type === 'oneBasicTalent') {
    const roll = d6(rng);
    const talent = roll <= 5 ? BASIC_PSIONIC_TALENTS[roll - 1] : 'Special Psionic Talent';
    return {
      entries: [[talent, 0]],
      roll: `1d6 = ${roll}`,
      detail: roll <= 5
        ? 'Dedicated Psion Agency basic training grants one Basic Talent at level 0.'
        : 'Dedicated Psion Agency basic training grants a custom Special Talent at level 0.',
    };
  }
  const basicTable = basicTrainingSkillTable(career);
  const basic = getSkillSlice(career, spec, basicTable);
  const corePsionTraining = career === CORE_PSION_CAREER;
  return {
    entries: index === 0 ? basic : [choice(rng, basic)],
    roll: index === 0
      ? (corePsionTraining ? 'all specialist skills' : 'all service skills')
      : 'automated pick',
    detail: index === 0
      ? (corePsionTraining
        ? 'First core Psion term grants all specialist skills at level 0.'
        : 'First career grants all service skills at level 0.')
      : (corePsionTraining
        ? 'New core Psion career grants one specialist skill.'
        : 'New career grants one service skill.'),
  };
}

function gainSkill(skills, name, value) {
  if (value === 0) {
    // First exposure: learn at 0. Already known: increment (Traveller skill accumulation rule).
    const current = skills[name];
    skills[name] = (current === undefined || current < 0) ? 0 : current + 1;
  } else if (Number.isFinite(value)) {
    // Rank/guaranteed minimums: set to at least value, don't decrement.
    skills[name] = Math.max(skills[name] ?? 0, value);
  } else {
    increaseSkill(skills, name, 1);
  }
  normalizeSpecialtySkills(skills, name);
}

function increaseSkill(skills, name, amount = 1) {
  skills[name] = Math.max((skills[name] ?? -3) + amount, amount);
  normalizeSpecialtySkills(skills, name);
}

function normalizeSpecialtySkills(skills, changedName = null) {
  const names = changedName ? [changedName] : Object.keys(skills);
  const bases = new Set();
  for (const name of names) {
    const base = explicitSpecialtyBase(name);
    if (base) {
      if (skills[base] === undefined) skills[base] = 0;
      if (skills[name] < skills[base]) skills[name] = skills[base];
      bases.add(base);
    } else {
      bases.add(name);
    }
  }
  for (const base of bases) {
    if (skills[base] === undefined) continue;
    for (const specialty of Object.keys(skills).filter((skill) => explicitSpecialtyBase(skill) === base)) {
      if (skills[specialty] < skills[base]) skills[specialty] = skills[base];
    }
  }
}

function explicitSpecialtyBase(name) {
  const match = String(name).match(/^(.+?)\s*\(/);
  return match ? match[1].trim() : null;
}

function careerSkillTable(career, spec) {
  return PSION_BOOK04.skills[`${career}|${spec}`] ?? gameData.SKILLS[`${career}|${spec}`] ?? null;
}

function careerRankTable(career, spec) {
  return PSION_BOOK04.ranks[`${career}|${spec}`] ?? gameData.RANKS[`${career}|${spec}`] ?? null;
}

function careerBenefitTable(career) {
  return PSION_BOOK04.benefits[career] ?? gameData.BENEFITS[career] ?? null;
}

function careerCreditTable(career) {
  return PSION_BOOK04.credits[career] ?? gameData.CREDITS[career] ?? null;
}

function choiceCredit(career, roll) {
  return (careerCreditTable(career) ?? gameData.CREDITS.Drifter)?.[roll - 1] ?? 0;
}

function choiceBenefit(rng, stats, skills, career, roll) {
  const entry = (careerBenefitTable(career) ?? gameData.BENEFITS.Drifter)?.[roll - 1];
  if (!entry) return null;
  const picked = Array.isArray(entry[0]) ? choice(rng, entry) : entry;
  const [benefit, mod] = picked;
  if (!benefit) return null;
  const psionBenefit = resolvePsionBenefit(rng, stats, skills, benefit, mod);
  if (psionBenefit) return psionBenefit;
  if ([...STAT_NAMES, 'Psi'].includes(benefit)) {
    stats[benefit] = Math.max(0, (stats[benefit] ?? 0) + mod);
    return { name: `${benefit} +${mod}`, source: 'benefit', type: 'stat' };
  }
  if ([...Object.values(gameData.SKILLS), ...Object.values(PSION_BOOK04.skills)].some((entries) => entries.some(([skill]) => skill === benefit))) {
    const skill = resolveAwardedSkill(rng, skills, benefit);
    increaseSkill(skills, skill, mod);
    return { name: `${skill} +${mod}`, source: 'benefit', type: 'skill' };
  }
  if (benefit === 'Combat Implant') {
    const implant = chooseCombatImplant(rng, stats, skills);
    return {
      name: implant.name,
      source: 'benefit',
      type: 'equipment',
      equipment: implant,
    };
  }
  if (benefit === 'Scientific Equipment') {
    const equipment = chooseScientificEquipment(rng);
    return {
      name: equipment.name,
      source: 'benefit',
      type: 'equipment',
      equipment,
    };
  }
  const name = benefit === 'Ship Shares' ? `Ship Shares (${mod})` : benefit;
  return {
    name,
    source: 'benefit',
    type: benefitToType(benefit),
    equipment: benefitToEquipment(benefit, rng, skills),
  };
}

function resolvePsionBenefit(rng, stats, skills, benefit, mod) {
  if (/^(?:Training in 1 Talent|Advanced Talent Test)$/i.test(benefit)) {
    const talent = /Advanced/i.test(benefit)
      ? choosePsionicTalent(rng, skills, ADVANCED_PSIONIC_TALENTS, { preferNew: true })
      : choosePsionicTalent(rng, skills, BASIC_PSIONIC_TALENTS, { preferNew: true });
    if (talent) gainSkill(skills, talent, 0);
    return {
      name: talent ? `${talent} 0` : benefit,
      source: 'benefit',
      type: 'skill',
    };
  }
  if (/Psionic Equipment|Psionic Weapon|Time Machine|Dimensional Ship|Corsair|Scout Ship|Ship of/i.test(benefit)) {
    return {
      name: benefit,
      source: 'benefit',
      type: 'asset',
      equipment: { name: benefit, source: 'benefit', cost: 0 },
    };
  }
  if (benefit === 'Combat or Psionic Implant' || benefit === 'Psionic Equipment or Implant') {
    return {
      name: benefit,
      source: 'benefit',
      type: 'equipment',
      equipment: { name: benefit, source: 'benefit', cost: 0 },
    };
  }
  if (benefit === 'Combat Implant or End') {
    if (rng() < 0.5) return choiceBenefit(rng, stats, skills, 'Agent', 5);
    stats.End = Math.max(0, (stats.End ?? 0) + (mod ?? 1));
    return { name: 'End +1', source: 'benefit', type: 'stat' };
  }
  if (/or Ship Shares|or Ship Share/i.test(benefit)) {
    return {
      name: 'Ship Shares',
      source: 'benefit',
      type: 'asset',
    };
  }
  return null;
}

function parseCareerPath(path) {
  if (!path) return [];
  return String(path).split('::').map((term) => {
    const [career, spec] = term.split(':');
    return { career: career === '-' ? null : career, spec: spec === '-' ? null : spec };
  });
}

function basicTrainingCount(index, newCareer, terms, career) {
  if (PSION_BOOK04.basicTraining[career]?.type === 'oneBasicTalent' && newCareer) return 1;
  if (index === 0) return 6;
  if (newCareer || terms[index - 1]?.Career !== career) return 1;
  return 0;
}

function rankForTerm(index, terms, career, advanced, commissioned, currentRank = null) {
  const previous = currentRank ?? (index > 0 && terms[index - 1].Career === career ? terms[index - 1].Rnk : 0);
  const minimum = commissioned ? Math.max(1, previous) : previous;
  return advanced ? Math.min(6, minimum + 1) : minimum;
}

const RANK_TITLES = {
  'Army':               ['Private', 'Lance Corporal', 'Corporal', 'Lance Sergeant', 'Sergeant', 'Sergeant Major', 'Sergeant Major of the Army'],
  'Army Officer':       [null, 'Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'],
  'Marines':            ['Marine', 'Lance Corporal', 'Corporal', 'Lance Sergeant', 'Sergeant', 'Gunnery Sergeant', 'Sergeant Major'],
  'Marines Officer':    [null, 'Lieutenant', 'Captain', 'Force Commander', 'Lieutenant Colonel', 'Colonel', 'Brigadier'],
  'Navy':               ['Crewman', 'Senior Crewman', 'Petty Officer 3rd Class', 'Petty Officer 2nd Class', 'Petty Officer 1st Class', 'Chief Petty Officer', 'Master Chief Petty Officer'],
  'Navy Officer':       [null, 'Ensign', 'Sub-Lieutenant', 'Lieutenant', 'Commander', 'Captain', 'Admiral'],
  'Scout':              ['Scout', 'Scout', 'Senior Scout', 'Senior Scout', 'Mission Commander', 'Mission Commander', 'Mission Commander'],
  'Merchant':           ['Spacehand', 'Senior Spacehand', '4th Officer', '3rd Officer', '2nd Officer', '1st Officer', 'Captain'],
  'Agent':              ['Agent', 'Field Agent', 'Analyst', 'Field Director', 'Deputy Director', 'Director', 'Director General'],
  'Citizen':            ['Citizen', 'Volunteer', 'Employee', 'Supervisor', 'Manager', 'Director', 'CEO'],
  'Drifter':            ['Drifter', 'Hanger-on', 'Nomad', 'Wanderer', 'Veteran', 'Elder', 'Legend'],
  'Entertainer':        ['Performer', 'Known Act', 'Recognised Talent', 'Celebrated', 'Renowned', 'Famous', 'Icon'],
  'Rogue':              ['Criminal', 'Hoodlum', 'Tough', 'Boss', 'Underboss', 'Racketeer', 'Crime Lord'],
  'Scholar':            ['Student', 'Researcher', 'Instructor', 'Professor', 'Associate Professor', 'Dean', 'Provost'],
  'Nobility':           ['Noble', 'Knight', 'Baron', 'Marquis', 'Count', 'Duke', 'Archduke'],
  'Aristocrat':         ['Noble', 'Knight', 'Baron', 'Marquis', 'Count', 'Duke', 'Archduke'],
  'Explorer':           ['Explorer', 'Scout', 'Surveyor', 'Senior Surveyor', 'Mission Leader', 'Senior Leader', 'Pathfinder'],
  'Warden':             ['Initiate', 'Warden', 'Senior Warden', 'Master Warden', 'Elder Warden', 'Archon', 'High Archon'],
  'Psion':              ['Initiate', 'Sensitive', 'Adept', 'Mentalist', 'Master', 'Grandmaster', 'Enlightened'],
  'Law Enforcement':    ['Officer', 'Detective', 'Investigator', 'Inspector', 'Lieutenant', 'Captain', 'Commissioner'],
  'Investigator':       ['Junior Investigator', 'Investigator', 'Senior Investigator', 'Lead Investigator', 'Principal', 'Director', 'Chief Director'],
  'Spy':                ['Asset', 'Handler', 'Field Agent', 'Senior Agent', 'Station Chief', 'Deputy Director', 'Director'],
  'Analyst':            ['Analyst', 'Senior Analyst', 'Lead Analyst', 'Senior Lead', 'Deputy Director', 'Director', 'Director General'],
  'Corporate':          ['Associate', 'Manager', 'Senior Manager', 'Director', 'Vice President', 'Senior VP', 'C-Suite'],
  'Bounty Hunter':      ['Trainee', 'Hunter', 'Veteran Hunter', 'Master Hunter', 'Elite Hunter', 'Legend', 'Mythic'],
  'Intruder':           ['Operative', 'Infiltrator', 'Senior Infiltrator', 'Expert', 'Master', 'Shadow', 'Ghost'],
  'Smuggler':           ['Runner', 'Courier', 'Senior Courier', 'Captain', 'Senior Captain', 'Fleet Captain', 'Kingpin'],
  'Organized Criminal': ['Foot Soldier', 'Made Man', 'Soldier', 'Capo', 'Underboss', 'Boss', 'Crime Lord'],
  'Pirate':             ['Deckhand', 'Pirate', 'Senior Pirate', 'First Mate', 'Captain', 'Commodore', 'Admiral'],
  'Scavenger':          ['Scavenger', 'Ratter', 'Picker', 'Senior Picker', 'Salvager', 'Master Salvager', 'King Picker'],
  'Wanderer':           ['Drifter', 'Wanderer', 'Traveller', 'Nomad', 'Veteran', 'Elder', 'Legend'],
  'Adventurer':         ['Amateur', 'Adventurer', 'Veteran', 'Expert', 'Master', 'Hero', 'Legend'],
  'Celebrity':          ['Unknown', 'Local Star', 'Rising Star', 'Star', 'Superstar', 'Megastar', 'Icon'],
  'Competitor':         ['Amateur', 'Competitor', 'Ranked', 'Elite', 'Champion', 'Grand Champion', 'Legend'],
  'Connoisseur':        ['Novice', 'Enthusiast', 'Connoisseur', 'Expert', 'Master', 'Grand Master', 'Authority'],
  'Dilettante':         ['Amateur', 'Dilettante', 'Practitioner', 'Expert', 'Master', 'Grand Master', 'Icon'],
  'Barbarian':          ['Barbarian', 'Raider', 'Warrior', 'Champion', 'Chieftain', 'Warlord', 'High King'],
  'Humanitarian':       ['Volunteer', 'Worker', 'Senior Worker', 'Team Leader', 'Programme Director', 'Regional Director', 'Secretary General'],
};

export function rankTitle(career, rank) {
  const titles = PSION_BOOK04.rankTitles[career] ?? RANK_TITLES[career];
  if (!titles) return null;
  const clamped = Math.max(0, Math.min(6, rank ?? 0));
  return titles[clamped] ?? null;
}

function summarizeCareerPath(terms) {
  const path = new Map();
  for (const term of terms) {
    path.set(`${term.Career}|${term.Spec}`, term.Rnk);
  }
  return Array.from(path.entries()).map(([key, rank]) => {
    const [career, spec] = key.split('|');
    return { career, spec, rank, title: rankTitle(career, rank) };
  });
}

function formatTarget(check = []) {
  if (!check?.[0] || !check?.[1]) return 'automatic';
  return `${check[0]} ${check[1]}+`;
}

function formatCheckRoll(check) {
  if (!check) return '-';
  if (check.natural === null || check.natural === undefined) return check.reason ? 'automatic' : '-';
  const dm = check.total - check.natural;
  return `2d6 ${check.natural}${dm ? ` ${signed(dm)}` : ''} = ${check.total}`;
}

function skillStep(stage, roll) {
  if (!roll) return {
    stage,
    roll: '-',
    result: 'No rank reward',
    detail: '',
  };
  return {
    stage,
    roll: `${roll.table}: 1d6 = ${roll.roll}`,
    result: roll.applied ? appliedResultText(roll.applied) : `${roll.entry[0]} ${roll.entry[1]}`,
    detail: roll.applied?.type === 'stat'
      ? `Characteristic increase: ${roll.applied.name} is now ${appliedValueText(roll.applied)}.`
      : `Skill added or improved: ${roll.applied.name} is now ${appliedValueText(roll.applied)}.`,
  };
}

function appliedValueText(applied) {
  return applied?.type === 'stat' ? formatCharacteristicValue(applied.value) : String(applied?.value ?? '');
}

function appliedResultText(applied) {
  return `${applied.name} ${appliedValueText(applied)}`;
}

function detailForIncident(incident) {
  const parts = [];
  if (incident.text) parts.push(`Text: ${incident.text}`);
  else parts.push(`Text: ${incident.label}.`);
  const effect = effectSummary(incident);
  if (effect) parts.push(`Effect: ${effect}.`);
  if (incident.checks?.length) {
    parts.push(`Checks: ${incident.checks.map((check) => `${check.skill} ${check.target}+ rolled ${check.roll}, total ${check.total}: ${check.success ? 'success' : 'failure'}`).join('; ')}`);
  }
  if (incident.nested?.length) {
    parts.push(`Resolved: ${incident.nested.map((nested) => nested.label ? `${nested.source} ${nested.roll}: ${nested.label}` : `${nested.source} ${nested.roll}`).join('; ')}`);
  }
  if (incident.applied?.length) {
    parts.push(`Applied: ${incident.applied.join('; ')}.`);
  }
  return parts.join(' ');
}

function effectSummary(incident) {
  if (incident.resolvedLifeEvents?.length) {
    return `Resolved ${incident.resolvedLifeEvents.map((event) => event.label).join('; ')}`;
  }
  if (!incident.effect && incident.applied?.length) return incident.applied.join('; ');
  if (!incident.effect && incident.nested?.length) return 'Resolved nested table roll';
  if (!incident.effect && incident.checks?.length) return 'Resolved listed check';
  if (!incident.effect) return 'No automatic state change';
  const summaries = {
    advancement_bonus: 'Gain +2 DM to this term\'s Advancement roll',
    ally: 'Gain an ally',
    ally_or_rival: 'Gain an ally or rival',
    career_skill: 'Gain one career skill roll',
    cash: 'Gain 1000 credits',
    contact: 'Gain a contact',
    debt: 'Lose 1000 credits',
    debt_or_contact_loss: 'Lose 1000 credits or a contact',
    enemy: 'Gain an enemy',
    enemy_or_cash: 'Gain an enemy or 1000 credits',
    enemy_or_injury: 'Gain an enemy or roll on the Injury table',
    injury: 'Roll on the Injury table',
    life_event: 'Roll on the Life Events table',
    patron: 'Gain a patron',
    promotion_bonus: incident.roll === 12
      ? 'Gain +2 DM to Advancement and automatic promotion on success'
      : 'Gain +2 DM to this term\'s Advancement roll',
    rival: 'Gain a rival',
  };
  return summaries[incident.effect] ?? null;
}

function agingResultText(aging) {
  if (!aging.reductions.length) return 'No aging effect';
  return `Reduced ${aging.reductions.join(', ')}`;
}

function generatePersonality(rng) {
  const type = ['IE', 'SN', 'FT', 'JP'].map((pair) => choice(rng, pair.split(''))).join('');
  const [temperaments = [], traits = []] = gameData.PERSONALITIES;
  const primary = choice(rng, temperaments);
  const secondary = choice(rng, temperaments.filter((trait) => trait !== primary));
  const quirk = choice(rng, traits);
  const drives = [
    'seeks independence',
    'protects close allies first',
    'wants recognition for hard-won skill',
    'prefers practical solutions over ideology',
    'keeps old obligations even when they become costly',
    'takes risks when curiosity is involved',
  ];
  const drive = choice(rng, drives);
  return {
    type,
    primary,
    secondary,
    quirk,
    drive,
    summary: `${primary}, ${secondary.toLowerCase()}, and ${quirk.toLowerCase()}; ${drive}.`,
  };
}

function blankTerm(index) {
  return Object.fromEntries(gameData.FIELDS.map((field) => [field, field === 'T' ? index : null]));
}

function uniqueSkillEntries(entries) {
  return Array.from(new Map(entries.map(([skill, value]) => [`${skill}|${value}`, [skill, value]])).values());
}

function averageCore(stats) {
  return STAT_NAMES.reduce((total, stat) => total + stats[stat], 0) / 6;
}

function generateHomeworld(rng, { campaignMode, requested }) {
  if (campaignMode === 'chthonian' || (requested && gameData.WORLDS[requested])) {
    const name = requested || choice(rng, WORLDS);
    const backgroundSkills = gameData.WORLDS[name] ?? [];
    return {
      mode: 'chthonian',
      name,
      upp: null,
      tradeCodes: ['Solar System'],
      backgroundSkills,
      summary: `${name}, Solar System`,
      source: 'cthonian-stars',
    };
  }
  return generateWorldFromRng(rng, { requested });
}

function lookupRange(table, roll) {
  return table.find((entry) => roll >= entry.min && roll <= entry.max);
}

function localCareerEntry(career, table, roll) {
  return localCareerTable(career, table)?.entries?.find((entry) => entry.roll === roll) ?? null;
}

function localCareerTable(career, table) {
  return careerIncidentTables?.careers?.[career.replace(' Officer', '')]?.[table] ?? null;
}

function incidentRulesText(entry) {
  return entry?.rulesText ?? entry?.text ?? '';
}

function incidentDisplayText(entry) {
  if (!entry) return '';
  if (entry.rulesText) return displayRuleText(`${entry.flavorText ?? entry.summary} ${entry.rulesText}`);
  return displayRuleText(entry.text);
}

function incidentLabel(entry, fallbackText) {
  return entry?.summary ?? summarizeLocalTableText(fallbackText);
}

function incidentTableSource(entry) {
  return entry?.rulesText ? 'structured-incidents' : 'local-pdf';
}

const D66_ROLLS = Array.from({ length: 6 }, (_, tens) =>
  Array.from({ length: 6 }, (_, ones) => (tens + 1) * 10 + ones + 1)
).flat();

function expectedCareerRolls(rollType) {
  if (rollType === 'd66') return D66_ROLLS;
  if (rollType === '1d6') return [1, 2, 3, 4, 5, 6];
  return Array.from({ length: 11 }, (_, index) => index + 2);
}

function rollCareerTable(rng, career, table) {
  const rollType = localCareerTable(career, table)?.roll ?? (table === 'mishaps' ? '1d6' : '2d6');
  if (rollType === 'd66') {
    const tens = d6(rng);
    const ones = d6(rng);
    const roll = tens * 10 + ones;
    return { roll, text: `d66 = ${roll}`, dice: [tens, ones], rollType };
  }
  if (rollType === '2d6') {
    const dice = [d6(rng), d6(rng)];
    const roll = dice[0] + dice[1];
    return { roll, text: `2d6 = ${dice[0]} + ${dice[1]} = ${roll}`, dice, rollType };
  }
  const roll = d6(rng);
  return { roll, text: `1d6 = ${roll}`, dice: [roll], rollType };
}

function hasCompleteLocalEventTable(career) {
  const table = localCareerTable(career, 'events');
  if (!table) return false;
  const entries = table.entries ?? [];
  const rolls = new Set(entries.map((entry) => entry.roll));
  return expectedCareerRolls(table.roll).every((roll) => rolls.has(roll));
}

function getRawEventText(career, eventType, roll) {
  const entry = localCareerEntry(career, eventType, roll);
  return entry ? incidentRulesText(entry) : null;
}

function detectEventChoiceType(text) {
  if (!text) return null;
  const t = normalizeRuleText(text);

  // WAGER_AMOUNT: user must decide how many benefit rolls to risk
  if (/you may (?:gamble|wager) (?:a number of|any number of) Benefit rolls/i.test(t)) {
    const skillMatches = [...t.matchAll(/(?:roll|throw) (Gambler|Broker) \d+\+/gi)];
    const skills = [...new Set(skillMatches.map((m) => m[1]))];
    if (!skills.length) skills.push('Gambler');
    return { type: 'wager_amount', skills };
  }

  // WAGER_OPTIONAL: user may optionally wager a single roll
  if (/if you wish[, ]+(?:throw|roll) (?:Gambler|Broker) \d+\+/i.test(t)) {
    return { type: 'wager_optional' };
  }

  // EITHER_ADV: choose between a specific skill or +4 DM to Advancement
  const eitherAdv = t.match(/Either (?:(?:gain|receive|increase) )?(.+?) or (?:take )?(?:a\s+)?\+?4 DM to/i)
    ?? t.match(/(?:(?:gain|receive) )(.+?) or (?:take )?(?:a\s+)?\+?4 DM to/i);
  if (eitherAdv) {
    const options = extractSkillOptions(eitherAdv[1]);
    return { type: 'either_adv', options };
  }

  // GAIN_ONE_OF: multiple named skill options to choose from
  const oneOf = t.match(/Gain one of ([^.]+?)(?:\.|,\s*as well|, but|, and| or a Contact|$)/i)
    ?? t.match(/Gain either(?: of)? ([^.]+?)(?:\.|,\s*as well|, but|, and|$)/i)
    ?? t.match(/Gain one level (?:of|in)\s+([^.]+?)(?:\.|,\s*as well|, but| or a Contact|$)/i);
  if (oneOf) {
    const options = extractSkillOptions(oneOf[1]);
    if (options.length > 1) return { type: 'gain_one_of', options };
  }

  // ACCEPT_REFUSE: event branches on accept vs refuse
  if (/(?:If you accept|If you refuse|If you do so)\b/i.test(t)) {
    return { type: 'accept_refuse' };
  }

  // ANY_SKILL_INCREASE: choose one of the character's existing skills.
  if (hasAnySkillChoice(t) || /increase any one skill you already have/i.test(t)) {
    return { type: 'any_skill_increase' };
  }

  return null;
}

function localLifeEventEntry(roll) {
  return careerIncidentTables?.lifeEvents?.entries?.find((entry) => entry.roll === roll) ?? null;
}

function localWartimeEventEntry(roll) {
  return careerIncidentTables?.wartimeEvents?.entries?.find((entry) => entry.roll === roll) ?? null;
}

function localNavalEventEntry(roll) {
  return careerIncidentTables?.navalEvents?.entries?.find((entry) => entry.roll === roll) ?? null;
}

function defaultSpec(career) {
  const specs = PSION_BOOK04.careers[career] ?? gameData.CAREERS[career];
  return specs ? Object.keys(specs)[0] : null;
}

const PENSION_CAREERS = new Set(['Army', 'Army Officer', 'Navy', 'Navy Officer', 'Marines', 'Marines Officer', 'Scout']);
const PENSION_TABLE = [0, 0, 0, 0, 0, 4000, 6000, 8000, 10000];

function calculatePension(terms) {
  const eligible = terms.filter((t) => PENSION_CAREERS.has(t.Career)).length;
  return PENSION_TABLE[Math.min(eligible, PENSION_TABLE.length - 1)] ?? 10000;
}


function summarizeLocalTableText(text) {
  const sentence = displayRuleText(text).split(/(?<=[.!?])\s+/)[0];
  return sentence.length > 120 ? `${sentence.slice(0, 117)}...` : sentence;
}

function displayRuleText(text) {
  return String(text)
    .replace(/Go to the Life Events table\s*\(page\s+\d+\)\s+and have an Unusual Event\.?/gi, 'Resolved an unusual life event.')
    .replace(/Roll on the Life Events table\s*(?:\(page\s+\d+\))?\.?/gi, 'Resolved a life event.')
    .replace(/\s+\(any\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveCareerEvent(rng, roll, stats, skills, career, spec, state, history, choices = {}) {
  const localEntry = localCareerEntry(career, 'events', roll);
  if (!localEntry) {
    return resolveStructuredCareerEvent(rng, roll, stats, skills, career, spec, state, history);
  }
  const raw = applyRawTableText(rng, incidentRulesText(localEntry), stats, skills, career, spec, state, history, 'event', choices);
  const localText = raw.replacementText ?? incidentDisplayText(localEntry);
  return {
    roll,
    label: raw.replacementLabel ?? incidentLabel(localEntry, localText),
    text: localText,
    effect: null,
    source: 'event',
    tableSource: incidentTableSource(localEntry),
    advancementDm: raw.advancementDm ?? 0,
    automaticPromotion: Boolean(raw.automaticPromotion),
    automaticCommission: Boolean(raw.automaticCommission),
    checks: raw.checks ?? [],
    nested: raw.nested ?? [],
    applied: raw.applied ?? [],
    continueCareer: Boolean(raw.continueCareer),
  };
}

function resolveStructuredCareerEvent(rng, roll, stats, skills, career, spec, state, history) {
  const entry = lookupRange(GENERIC_CAREER_EVENTS, roll) ?? GENERIC_CAREER_EVENTS[5];
  const before = snapshotEffectState(stats, skills, state);
  const generic = applyRuleEffect(rng, entry.effect, stats, skills, career, spec, state, history);
  const applied = diffEffectState(before, stats, skills, state);
  return {
    roll,
    label: entry.label,
    text: null,
    effect: entry.effect,
    source: 'event',
    tableSource: 'structured-fallback',
    advancementDm: entry.effect === 'advancement_bonus' ? 1 : 0,
    automaticPromotion: false,
    automaticCommission: false,
    checks: generic.checks ?? [],
    nested: generic.nested ?? [],
    applied,
  };
}

function resolveMishap(rng, roll, stats, state, choices = {}) {
  const entry = lookupRange(coreRules.rollTables.careerMishaps.ranges, roll);
  const localEntry = localCareerEntry(state.career, 'mishaps', roll);
  const before = localEntry ? null : snapshotEffectState(stats, state.skills ?? {}, state);
  const generic = localEntry ? {} : applyRuleEffect(rng, entry.effect, stats, state.skills ?? {}, state.career ?? 'Drifter', state.spec ?? 'Wanderer', state, []);
  const genericApplied = before ? diffEffectState(before, stats, state.skills ?? {}, state) : [];
  const raw = localEntry ? applyRawTableText(rng, incidentRulesText(localEntry), stats, state.skills ?? {}, state.career ?? 'Drifter', state.spec ?? 'Wanderer', state, [], 'mishap', choices) : {};
  const localText = localEntry ? (raw.replacementText ?? incidentDisplayText(localEntry)) : null;
  return {
    roll,
    label: localEntry ? (raw.replacementLabel ?? incidentLabel(localEntry, localText)) : entry.label,
    text: localText,
    effect: localEntry ? null : entry.effect,
    source: 'mishap',
    tableSource: localEntry ? incidentTableSource(localEntry) : 'structured-fallback',
    checks: raw.checks ?? generic.checks ?? [],
    nested: raw.nested ?? generic.nested ?? [],
    applied: raw.applied ?? genericApplied,
    continueCareer: Boolean(raw.continueCareer),
  };
}

function resolveLifeEvent(rng, stats, state) {
  const roll = d6(rng, 2);
  const entry = lookupRange(coreRules.rollTables.lifeEvents.ranges, roll);
  const localEntry = localLifeEventEntry(roll);
  const generic = localEntry ? {} : applyRuleEffect(rng, entry.effect, stats, state.skills ?? {}, 'Citizen', 'Worker', state, []);
  const raw = applyLifeEventRawEffect(rng, roll, stats, state);
  const localText = localEntry ? incidentDisplayText(localEntry) : null;
  const event = {
    roll,
    label: localEntry ? incidentLabel(localEntry, localText) : entry.label,
    text: localText,
    effect: localEntry ? null : entry.effect,
    source: 'life_event',
    tableSource: localEntry ? incidentTableSource(localEntry) : 'structured-fallback',
    checks: raw.checks ?? generic.checks ?? [],
    nested: raw.nested ?? generic.nested ?? [],
    applied: raw.applied ?? [],
  };
  state.lifeEvents?.push(event);
  return event;
}

function resolveWartimeEvent(rng, stats, skills, career, spec, state, history) {
  const roll = d6(rng, 2);
  const localEntry = localWartimeEventEntry(roll);
  if (!localEntry) {
    return {
      roll,
      label: 'Wartime event',
      text: 'Wartime event table not available.',
      source: 'wartime_event',
      tableSource: 'missing-local',
      applied: [],
      nested: [],
    };
  }
  const raw = applyRawTableText(rng, incidentRulesText(localEntry), stats, skills, career, spec, state, history, 'wartime_event');
  const localText = incidentDisplayText(localEntry);
  return {
    roll,
    label: incidentLabel(localEntry, localText),
    text: localText,
    source: 'wartime_event',
    tableSource: incidentTableSource(localEntry),
    checks: raw.checks ?? [],
    nested: raw.nested ?? [],
    applied: raw.applied ?? [],
  };
}

function resolveNavalEvent(rng, stats, skills, career, spec, state, history) {
  const roll = d6(rng, 2);
  const localEntry = localNavalEventEntry(roll);
  if (!localEntry) {
    return {
      roll,
      label: 'Naval event',
      text: 'Naval event table not available.',
      source: 'naval_event',
      tableSource: 'missing-local',
      applied: [],
      nested: [],
    };
  }
  const raw = applyRawTableText(rng, incidentRulesText(localEntry), stats, skills, career, spec, state, history, 'naval_event');
  const localText = incidentDisplayText(localEntry);
  return {
    roll,
    label: incidentLabel(localEntry, localText),
    text: localText,
    source: 'naval_event',
    tableSource: incidentTableSource(localEntry),
    checks: raw.checks ?? [],
    nested: raw.nested ?? [],
    applied: raw.applied ?? [],
  };
}

function resolveInjury(rng, stats, state, forcedRoll = null) {
  const roll = forcedRoll ?? d6(rng);
  const entry = lookupRange(coreRules.rollTables.injuries.ranges, roll);
  const before = Object.fromEntries(STAT_NAMES.map((stat) => [stat, stats[stat]]));
  const physical = ['Str', 'Dex', 'End'];
  if (entry.effect === 'reduce_two_physical') {
    sample(rng, physical, 2).forEach((stat) => { stats[stat] = Math.max(1, stats[stat] - 1); });
  } else if (entry.effect === 'reduce_physical' || entry.effect === 'minor_injury') {
    const stat = choice(rng, physical);
    stats[stat] = Math.max(1, stats[stat] - (entry.effect === 'minor_injury' ? 0 : 1));
  } else if (entry.effect === 'reduce_soc') {
    stats.Soc = Math.max(1, stats.Soc - 1);
  }
  const after = Object.fromEntries(STAT_NAMES.map((stat) => [stat, stats[stat]]));
  const reductions = STAT_NAMES
    .filter((stat) => after[stat] < before[stat])
    .map((stat) => ({ stat, from: before[stat], to: after[stat] }));
  const injury = { roll, label: entry.label, effect: entry.effect, source: state.source ?? 'injury', reductions };
  state.injuries?.push(injury);
  return injury;
}

function resolveRolledInjury(rng, stats, state, text, source) {
  if (/same as a result of 2 on the Injury table/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, 2);
  }
  if (/roll two dice on (?:the )?Injury table[^.]*higher result/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, Math.max(d6(rng), d6(rng)));
  }
  if (/roll two dice on (?:the )?Injury table[^.]*lower result/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, Math.min(d6(rng), d6(rng)));
  }
  if (/make two Injury table rolls[^.]*higher result/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, Math.max(d6(rng), d6(rng)));
  }
  if (/make two Injury table rolls[^.]*lower result/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, Math.min(d6(rng), d6(rng)));
  }
  if (/roll twice on (?:the )?Injury table[^.]*taking the higher result|roll on (?:the )?Injury table twice[^.]*taking the higher result/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, Math.max(d6(rng), d6(rng)));
  }
  if (/roll twice on (?:the )?Injury table[^.]*taking the lower result|roll on (?:the )?Injury table twice[^.]*taking the lower result/i.test(text)) {
    return resolveInjury(rng, stats, { ...state, source }, Math.min(d6(rng), d6(rng)));
  }
  return resolveInjury(rng, stats, { ...state, source });
}

function applyRawTableText(rng, text, stats, skills, career, spec, state, history, source, choices = {}) {
  const result = { checks: [], nested: [] };
  const before = snapshotEffectState(stats, skills, state);
  const normalized = normalizeRuleText(text);
  const isWagerEvent = /you may (?:gamble|wager) (?:a number of|any number of) Benefit rolls/i.test(normalized);
  const isWagerOptional = /if you wish[, ]+(?:throw|roll) (?:Gambler|Broker) \d+\+/i.test(normalized);
  for (const check of resolveChecksFromText(rng, normalized, stats, skills)) {
    result.checks.push(check);
  }
  const pathText = choices.acceptRefuse === 'refuse'
    ? chooseRefusePath(branchRuleText(normalized, result.checks))
    : chooseOpportunityPath(branchRuleText(normalized, result.checks));
  let effectText = isWagerOptional && choices.wagerOptional === false
    ? normalized.replace(/If you wish[^.]+\.[^$]*/i, '').trim()
    : pathText;
  if (/If you have an Addiction you kick the habit/i.test(effectText) && /If not[^.]*\+1 End/i.test(effectText)) {
    effectText = state.awards?.includes('Addiction') ? 'Lose any Addictions.' : 'Gain +1 End.';
  }
  const inlineOutcome = chooseInlineD6Outcome(rng, effectText);
  if (inlineOutcome) {
    effectText = inlineOutcome.text;
    result.nested.push({
      roll: inlineOutcome.roll,
      label: summarizeLocalTableText(effectText),
      text: displayRuleText(effectText),
      source: `${source}_subtable`,
    });
  }

  applyAssociationEffects(rng, effectText, state);
  applyAssetEffects(effectText, state);
  applyStatReductionEffects(rng, effectText, stats);
  applyStatGainLossEffects(rng, effectText, stats);
  applySkillEffects(rng, effectText, skills, career, spec, history, choices);
  applyPsionicEffects(rng, effectText, stats, skills, state);
  if (!isWagerEvent && !isWagerOptional) applyBenefitEffects(rng, effectText, state);
  applyCreditEffects(rng, effectText, state);

  // Wager math — applied after skill effects so the check results are available
  if ((isWagerEvent || isWagerOptional) && state.currentSegment) {
    const wagerAmount = choices.wagerAmount ?? 0;
    const wagerSkill = choices.wagerSkill ?? 'Gambler';
    if (wagerAmount > 0) {
      const wagerCheck = result.checks.find((c) => c.skill === wagerSkill);
      if (wagerCheck?.success) {
        state.currentSegment.extraBenefitRolls += Math.ceil(wagerAmount / 2);
      } else {
        state.currentSegment.lostBenefitRolls += wagerAmount;
      }
      if (/gain one level in whichever skill you used/i.test(normalized)) {
        increaseSkill(skills, resolveAwardedSkill(rng, skills, wagerSkill), 1);
      }
    } else if (isWagerOptional && choices.wagerOptional === true && wagerAmount === 0) {
      // Navy-style single optional wager (wagerOptional=true means user chose to wager)
      const wagerCheck = result.checks.find((c) => c.skill === 'Gambler');
      if (wagerCheck?.success) {
        state.currentSegment.extraBenefitRolls += 1;
      } else {
        state.currentSegment.lostBenefitRolls += 1;
      }
    }
  }

  if (/Wartime Event|Wartime Events table/i.test(effectText)) {
    const wartimeEvent = resolveWartimeEvent(rng, stats, skills, career, spec, state, history);
    result.nested.push(wartimeEvent);
    result.replacementLabel = `Wartime Event: ${wartimeEvent.label}`;
    result.replacementText = `Resolved wartime event: ${wartimeEvent.label}.`;
  } else if (/Naval Event|Naval Events table/i.test(effectText)) {
    const navalEvent = resolveNavalEvent(rng, stats, skills, career, spec, state, history);
    result.nested.push(navalEvent);
    result.replacementLabel = `Naval Event: ${navalEvent.label}`;
    result.replacementText = `Resolved naval event: ${navalEvent.label}.`;
  } else if (/Unusual Event/i.test(effectText)) {
    result.nested.push(resolveUnusualLifeEvent(rng, stats, state));
  } else if (/life event/i.test(effectText)) {
    result.nested.push(resolveLifeEvent(rng, stats, state));
  }
  if (requiresInjuryRoll(effectText) || (result.checks.length && result.checks.every((check) => !check.success) && /avoid injury/i.test(normalized))) {
    result.nested.push(resolveRolledInjury(rng, stats, state, effectText, source));
  }
  if ((state.depth ?? 0) < 2) {
    const careerEventMatch = effectText.match(/roll immediately on (?:the )?([A-Z][a-z]+)(?: or ([A-Z][a-z]+))? events table/i);
    if (careerEventMatch) {
      const nestedCareer = choice(rng, [careerEventMatch[1], careerEventMatch[2]].filter(Boolean));
      const nestedSpec = defaultSpec(nestedCareer);
      if (nestedSpec) {
        const nestedState = { ...state, depth: (state.depth ?? 0) + 1 };
        result.nested.push(resolveCareerEvent(rng, rollCareerTable(rng, nestedCareer, 'events').roll, stats, skills, nestedCareer, nestedSpec, nestedState, history));
        skillRoll(rng, stats, skills, nestedCareer, nestedSpec, history);
      }
    }
    const careerMishapMatch = effectText.match(/roll immediately on (?:the )?([A-Z][a-z]+)(?: or ([A-Z][a-z]+))? mishap table/i);
    if (careerMishapMatch) {
      const nestedCareer = choice(rng, [careerMishapMatch[1], careerMishapMatch[2]].filter(Boolean));
      const nestedSpec = defaultSpec(nestedCareer);
      if (nestedSpec) {
        result.nested.push(resolveMishap(rng, rollCareerTable(rng, nestedCareer, 'mishaps').roll, stats, {
          ...state,
          depth: (state.depth ?? 0) + 1,
          career: nestedCareer,
          spec: nestedSpec,
          skills,
        }));
      }
    }
  }
  if (/roll on (?:the )?mishap table/i.test(effectText) && source !== 'mishap') {
    const nested = resolveMishap(rng, rollCareerTable(rng, career, 'mishaps').roll, stats, { ...state, career, spec, skills });
    result.nested.push(nested);
  }

  const advancementMatch = effectText.match(/\+([124])\s*DM to (?:your |an )?(?:next )?(?:Advancement|promotion)/i)
    ?? effectText.match(/Add \+([124])\s*DM to next Advancement check/i);
  if (advancementMatch) {
    const isEitherAdv = /Either .+? or (?:take )?(?:a\s+)?\+?4 DM to/i.test(effectText);
    if (!isEitherAdv || choices.eitherPath !== 'skill') {
      result.advancementDm = Number.parseInt(advancementMatch[1], 10);
    }
  }
  if (/automatically promoted|automatic(?:ally)? promotion|gain a promotion|gain a rank(?!\s+(?:in|of)\b)/i.test(effectText)) result.automaticPromotion = true;
  if (/commission automatically|promotion or a commission automatically/i.test(effectText)) result.automaticCommission = true;
  const qualificationMatch = effectText.match(/\+([24])\s*DM to (?:the |your )?(?:Qualification|Qualiﬁcation|Qualif.?cation)/i)
    ?? effectText.match(/Add \+([24])\s*DM to next Qualification check/i);
  if (qualificationMatch) state.pending.nextQualificationDm += Number.parseInt(qualificationMatch[1], 10);
  const survivalPenalty = effectText.match(/[−-]([12])\s*DM to (?:your )?next Survival/i)
    ?? effectText.match(/Apply -([12])\s*DM to next Survival check/i);
  if (survivalPenalty) state.pending.nextSurvivalDm -= Number.parseInt(survivalPenalty[1], 10);
  const survivalBonus = effectText.match(/\+([124])\s*DM (?:on|to) (?:your )?next Survival/i)
    ?? effectText.match(/Apply \+([124])\s*DM to next Survival check/i);
  if (survivalBonus) state.pending.nextSurvivalDm += Number.parseInt(survivalBonus[1], 10);
  if (/must take the Draft/i.test(effectText)) state.pending.forceDraft = true;
  if (/may take the Rogue career for your next term without needing to roll for quali/i.test(effectText)) {
    state.pending.forceCareer = 'Rogue';
    state.pending.autoQualifyCareers.add('Rogue');
  }
  if (/automatically (?:become|join|enter|take) (?:the |a )?Psion(?:ist)?(?: career)? next term|take the Psionist\s+career next term/i.test(effectText)) {
    state.pending.forceCareer = CORE_PSION_CAREER;
    state.pending.autoQualifyCareers.add(CORE_PSION_CAREER);
  }
  if (/Take the Psion career next term/i.test(effectText)) {
    state.pending.forceCareer = CORE_PSION_CAREER;
    state.pending.autoQualifyCareers.add(CORE_PSION_CAREER);
  }
  applyQualificationEffects(effectText, state);
  if (/may not re-enlist in\s+the\s+Scouts|Block Scout re-enlistment/i.test(effectText)) state.pending.blockedCareers.add('Scout');
  if (/does not cause you to leave|you do not have to leave|not ejected from this career|may stay with|may stay in|may continue (?:on|in|with) this career|you may continue|May continue in this career/i.test(effectText)) result.continueCareer = true;
  result.applied = diffEffectState(before, stats, skills, state);
  if (effectText !== normalized) result.applied.unshift(`Opportunity accepted: ${summarizeLocalTableText(effectText)}`);

  return result;
}

function requiresInjuryRoll(text) {
  return ruleSentences(text).some((sentence) => {
    if (/(?:Contacts?, Allies or family members|roll twice on (?:the )?Injury table for (?:them|him|her)|Injury table rolls for an associated NPC)/i.test(sentence)) {
      return false;
    }
    return /roll (?:(?:twice|once|two dice) on |on |either [^.]* or [^.]* to avoid a roll on )(?:the )?Injury table/i.test(sentence)
      || /make two Injury table rolls/i.test(sentence)
      || /resolve an Injury table result/i.test(sentence)
      || /same as a result of 2 on the Injury table/i.test(sentence)
      || /\byou are injured\b/i.test(sentence);
  });
}

function chooseInlineD6Outcome(rng, text) {
  const normalized = String(text).replace(/\s+/g, ' ').trim();
  const first = normalized.search(/\b1\s*[:.)]\s+/);
  const second = normalized.search(/\b2\s*[:.)]\s+/);
  if (first === -1 || second === -1 || second <= first) return null;
  const roll = d6(rng);
  const markers = [];
  for (let value = 1; value <= 6; value += 1) {
    const regex = new RegExp(`\\b${value}\\s*[:.)]\\s+`, 'g');
    const match = regex.exec(normalized);
    if (match) markers.push({ value, start: match.index, bodyStart: match.index + match[0].length });
  }
  if (markers.length < 2 || markers[0].value !== 1) return null;
  const marker = markers.find((item) => item.value === roll) ?? markers[0];
  const next = markers.find((item) => item.start > marker.start);
  const outcome = normalized.slice(marker.bodyStart, next?.start ?? normalized.length).trim();
  return outcome ? { roll: marker.value, text: outcome } : null;
}

function applyLifeEventRawEffect(rng, roll, stats, state) {
  const result = { checks: [], nested: [] };
  const before = snapshotEffectState(stats, state.skills ?? {}, state);
  if (roll === 2) {
    result.nested.push(resolveInjury(rng, stats, { ...state, source: 'life_event' }));
  } else if (roll === 3) {
    state.contacts.push('Family or close relation');
  } else if (roll === 4) {
    state.enemies.push('Ended relationship');
  } else if (roll === 5) {
    state.contacts.push('Improved relationship');
  } else if (roll === 6) {
    state.contacts.push('New relationship');
  } else if (roll === 7) {
    state.contacts.push('Contact from life event');
  } else if (roll === 8) {
    state.enemies.push('Rival or Enemy from betrayal');
  } else if (roll === 9) {
    state.pending.nextQualificationDm += 2;
  } else if (roll === 10) {
    state.currentSegment.benefitDm += 2;
  } else if (roll === 11) {
    if (state.currentSegment && state.currentSegment.terms > 0) state.currentSegment.lostBenefitRolls += 1;
    else stats.Soc = Math.max(1, stats.Soc - 1);
  } else if (roll === 12) {
    result.nested.push(resolveUnusualLifeEvent(rng, stats, state));
  }
  result.applied = diffEffectState(before, stats, state.skills ?? {}, state);
  return result;
}

function resolveUnusualLifeEvent(rng, stats, state) {
  const roll = d6(rng);
  const event = { roll, source: 'unusual_life_event' };
  if (roll === 1) {
    state.awards?.push('Psionic institute encounter');
    event.label = 'Psionic institute encounter';
  } else if (roll === 2) {
    gainSkill(state.skills ?? {}, 'Life Science (biology)', 1);
    state.contacts.push('Alien contact');
    event.label = 'Alien contact';
  } else if (roll === 3) {
    state.awards?.push('Alien artefact');
    event.label = 'Alien artefact';
  } else if (roll === 4) {
    event.label = 'Amnesia';
  } else if (roll === 5) {
    state.contacts.push('Imperial government contact');
    event.label = 'Imperial government contact';
  } else if (roll === 6) {
    state.awards?.push('Ancient technology');
    event.label = 'Ancient technology';
  }
  return event;
}

function createPsionState() {
  return {
    trauma: 0,
    traumaIgnore: 0,
    talentDms: [],
    powerDms: [],
    efficientPowers: [],
    lostPowers: [],
    notes: [],
  };
}

function applyPsionicEffects(rng, text, stats, skills, state) {
  if (!state.psionics) return;
  const normalized = normalizeRuleText(text);

  if (/reduce it by 1|reduce (?:your )?Psionic Trauma by 1/i.test(normalized) && /Psionic Trauma/i.test(normalized)) {
    state.psionics.trauma = Math.max(0, state.psionics.trauma - 1);
  }
  if (/ignore the first level/i.test(normalized) && /Psionic Trauma/i.test(normalized)) {
    state.psionics.traumaIgnore += 1;
  }

  let trauma = 0;
  const fixedTrauma = normalized.match(/(?:Gain|suffer|take|incurring?)\s+(\d+)\s+levels?\s+of\s+Psionic Trauma/i)
    ?? normalized.match(/gain\s+a\s+level\s+of\s+Psionic Trauma/i);
  if (fixedTrauma) trauma += fixedTrauma[1] ? Number.parseInt(fixedTrauma[1], 10) : 1;
  if (/gain 1 level of Psionic Trauma|take 1 level of Psionic Trauma|1 level of Psionic Trauma/i.test(normalized)) trauma = Math.max(trauma, 1);
  if (/1d3 levels? of Psionic Trauma/i.test(normalized)) trauma += d3(rng);
  if (trauma > 0) {
    const ignored = Math.min(trauma, state.psionics.traumaIgnore);
    state.psionics.traumaIgnore -= ignored;
    state.psionics.trauma += trauma - ignored;
  }

  const losePsi = normalized.match(/(?:Lose|reduce).*?(\d)d3 Psi Strength|Lose 1d3 Psi Strength|Lose Psi Strength|(?:Lose|reduce).*?(?:one|1) Psionic Strength|reduce (?:your )?Psi Strength by 1/i);
  if (losePsi) {
    const amount = /1d3/i.test(losePsi[0]) ? d3(rng) : 1;
    stats.Psi = Math.max(0, (stats.Psi ?? 0) - amount);
  }
  const gainPsi = normalized.match(/\bgain\s+\+?(\d+)\s+Psi(?:\s+Strength)?\b/i)
    ?? normalized.match(/\+(\d+)\s+Psi(?:\s+Strength)?\b/i)
    ?? normalized.match(/Increase (?:your )?Psionic Strength by \+?(\d+)/i);
  if (gainPsi) stats.Psi = Math.max(0, (stats.Psi ?? 0) + Number.parseInt(gainPsi[1], 10));

  if (/new Basic Talent|Basic Psionic Talent|Basic Psi Talent|train in a new Talent|Training in 1 Talent/i.test(normalized)) {
    const talent = choosePsionicTalent(rng, skills, BASIC_PSIONIC_TALENTS, { preferNew: true });
    if (talent) gainSkill(skills, talent, 0);
  }
  if (/new Advanced Talent|Advanced Talent/i.test(normalized) && !/research programme|test for one Advanced Talent/i.test(normalized)) {
    const talent = choosePsionicTalent(rng, skills, ADVANCED_PSIONIC_TALENTS, { preferNew: true });
    if (talent) gainSkill(skills, talent, 0);
  }
  if (/(?:Gain|Increase)\s+(?:\+1\s+to\s+)?(?:any\s+)?(?:one\s+)?trained Talent|Increase a Talent by 1 level|\+1 to a trained Talent/i.test(normalized)) {
    const talent = choosePsionicTalent(rng, skills, PSIONIC_TALENTS, { trainedOnly: true });
    if (talent) increaseSkill(skills, talent, 1);
  }
  if (/lose one Talent.*completely/i.test(normalized)) {
    const talent = choosePsionicTalent(rng, skills, PSIONIC_TALENTS, { trainedOnly: true });
    if (talent) {
      delete skills[talent];
      state.psionics.notes.push(`Lost ${talent} Talent`);
    }
  }
  if (/[+-]\d\s*DM to (?:any one |an? |one )?(?:Basic Talent Power|power|Power)/i.test(normalized)) {
    const match = normalized.match(/([+-]\d)\s*DM/i);
    state.psionics.powerDms.push({
      modifier: Number.parseInt(match?.[1] ?? '1', 10),
      note: summarizeLocalTableText(normalized),
    });
  }
  if (/[+-]\d\s*DM to (?:any one |an? |one )?Talent/i.test(normalized)) {
    const match = normalized.match(/([+-]\d)\s*DM/i);
    state.psionics.talentDms.push({
      modifier: Number.parseInt(match?.[1] ?? '1', 10),
      note: summarizeLocalTableText(normalized),
    });
  }
  if (/Psi cost .*half|cost .*half/i.test(normalized)) {
    state.psionics.efficientPowers.push('One power costs half normal Psi, minimum 1.');
  }
  if (/becomes impotent|cannot use it/i.test(normalized) && /Psionic Powers?|Power/i.test(normalized)) {
    state.psionics.lostPowers.push('One psionic power is unusable.');
  }
}

function applyAssociationEffects(rng, text, state) {
  addRepeated(state.contacts, 'Contact', rollQuantity(rng, text, /gain\s+(1d[36]|\d+)\s+Contacts?/i));
  addRepeated(state.contacts, 'Ally', rollQuantity(rng, text, /gain\s+(1d[36]|\d+)\s+All(?:y|ies)/i));
  addRepeated(state.enemies, 'Enemy', rollQuantity(rng, text, /gain\s+(1d3|1d6|\d+)\s+Enemies/i));
  addRepeated(state.enemies, 'Rival', rollQuantity(rng, text, /gain\s+(1d3|1d6|\d+)\s+Rivals?/i));
  if (/\bgain (?:an |a )?Enemy\b/i.test(text) || /\bgain .+ as an Enemy\b/i.test(text) || /\b(?:as well as|and) an? Enemy\b/i.test(text)) state.enemies.push('Enemy');
  if (/\bgain (?:an |a |a new )?Rival\b/i.test(text) || /\bgain .+ as a Rival\b/i.test(text) || /\b(?:as well as|and) an? Rival\b/i.test(text)) state.enemies.push('Rival');
  if (/\bgain (?:an |a |a new )?Ally\b/i.test(text) || /becomes an Ally/i.test(text) || /\bgain .+ as an Ally\b/i.test(text) || /\b(?:as well as|and) an? Ally\b/i.test(text)) state.contacts.push('Ally');
  if (/\bgain (?:a |a new )?Contact\b/i.test(text) || /gain .* as an? Contact/i.test(text) || /\b(?:as well as|and) an? Contact\b/i.test(text)) state.contacts.push('Contact');
  if (/Patron/i.test(text)) state.contacts.push('Patron');
  const gainsAddiction = /\bGain an? Addiction\b|\bdevelop an? .*addiction\b|\bdevelop a drinking problem or addiction\b|\b(?:but|and|you) have an? addiction\b|\breliance on (?:an? )?.*(?:drug|alcohol)\b|\busing .*drugs\b/i.test(text)
    && !/\bIf you have an? Addiction\b/i.test(text);
  if (gainsAddiction) state.awards?.push('Addiction');
  if (/\bGain (?:a )?Secret\b|\bchoose to gain a secret\b|\bdiscover (?:a )?.*secret\b|\bgain .*dark secret\b/i.test(text)) state.awards?.push('Secret');
  if (/lose any Addictions|kick the habit/i.test(text) && state.awards) {
    let index = state.awards.indexOf('Addiction');
    while (index !== -1) {
      state.awards.splice(index, 1);
      index = state.awards.indexOf('Addiction');
    }
  }
}

function applyAssetEffects(text, state) {
  if (!state.awards) return;
  if (/ship is destroyed|spacecraft is destroyed|your ship .* destroyed|Mark the ship as destroyed/i.test(text)) state.awards.push('Ship destroyed');
  if (/Gain a Ship Share/i.test(text)) state.awards.push('Ship Share');
  if (/Gain a Weapon benefit/i.test(text)) state.awards.push('Weapon benefit');
  if (/Gain an Armour benefit|Gain an Armor benefit/i.test(text)) state.awards.push('Armour benefit');
  if (/Gain a notable equipment award/i.test(text)) state.awards.push('Equipment award');
}

function applyStatReductionEffects(rng, text, stats) {
  const reducePair = text.match(/reduce (?:your )?(Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|Str|Dex|End|Int|Edu|Soc)\s+and\s+(?:your )?(Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|Str|Dex|End|Int|Edu|Soc) by (?:one|1|two|2)/i);
  if (reducePair) {
    const amount = /two|2/i.test(reducePair[0]) ? 2 : 1;
    for (const label of [reducePair[1], reducePair[2]]) {
      const stat = chooseStatFromText(rng, label);
      stats[stat] = Math.max(1, stats[stat] - amount);
    }
    return;
  }
  const reduceMatch = text.match(/Reduce (?:your )?(Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|your Intelligence or Social Standing|Strength, Dexterity or Endurance|Str, Dex or End|Int or Soc|Str|Dex|End|Int|Edu|Soc) by ([12]|one|two)/i);
  if (!reduceMatch) return;
  const amount = /two|2/i.test(reduceMatch[2]) ? 2 : 1;
  const stat = chooseStatFromText(rng, reduceMatch[1]);
  stats[stat] = Math.max(1, stats[stat] - amount);
}

function applyStatGainLossEffects(rng, text, stats) {
  const gainSoc = text.match(/gain one Social Standing|gain 1 Social Standing|gain Social Standing \+1|\+1 Social Standing|increase (?:your )?Social Standing by 1|raise (?:your )?Social Standing by 1|add \+1 to Social Standing/i);
  if (gainSoc) stats.Soc += 1;
  const loseSoc = text.match(/lose one Social Standing|reduce your Social Standing by ([12])|reduce Social Standing by ([12])/i);
  if (loseSoc) stats.Soc = Math.max(1, stats.Soc - (Number.parseInt(loseSoc[1] ?? loseSoc[2], 10) || 1));
  const losePhysical = text.match(/lose ([12]) point[s]? from any physical characteristic/i);
  if (losePhysical) {
    const stat = choice(rng, PHYSICAL_STATS);
    stats[stat] = Math.max(1, stats[stat] - Number.parseInt(losePhysical[1], 10));
  }
  const loseNamed = text.match(/Lose one point of (Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)|Lose 1 point of (Str|Dex|End|Int|Edu|Soc|Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)|Lose 1 (Str|Dex|End|Int|Edu|Soc)/i);
  if (loseNamed) {
    const stat = chooseStatFromText(rng, loseNamed[1] ?? loseNamed[2] ?? loseNamed[3]);
    stats[stat] = Math.max(1, stats[stat] - 1);
  }
  const gainNamed = text.match(/Gain one (Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)|Gain \+?1 (Str|Dex|End|Int|Edu|Soc)|Gain \+1 to (Str|Dex|End|Int|Edu|Soc|Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)/i);
  if (gainNamed) {
    const stat = chooseStatFromText(rng, gainNamed[1] ?? gainNamed[2] ?? gainNamed[3]);
    stats[stat] += 1;
  }
  const raiseSoc = text.match(/raise Social Standing to (\d+)/i);
  if (raiseSoc) stats.Soc = Math.max(stats.Soc, Number.parseInt(raiseSoc[1], 10));
}

function applySkillEffects(rng, text, skills, career, spec, history, choices = {}) {
  const isEitherAdv = /Either .+? or (?:take )?(?:a\s+)?\+?4 DM to/i.test(text);
  const choiceSkillKeys = new Set();
  let appliedAnySkillChoice = false;

  const oneOf = text.match(/Gain one of ([^.]+?)(?:\.|,\s*as well|, but|, and| or a Contact|$)/i)
    ?? text.match(/Gain either(?: of)? ([^.]+?)(?:\.|,\s*as well|, but|, and|$)/i)
    ?? text.match(/Choose one skill gain from:\s*([^.]+?)(?:\.|$)/i);
  if (oneOf) {
    const options = extractSkillOptions(oneOf[1]);
    for (const option of options) choiceSkillKeys.add(skillChoiceKey(option));
    const picked = choices.gainOneOf && options.includes(choices.gainOneOf) ? choices.gainOneOf : choice(rng, options);
    if (picked) gainSkillFromText(rng, skills, picked);
  }
  const directSkill = text.match(/\bGain\s+([A-Z][A-Za-z -]+(?:\s*\([^)]*\))?)\s+([01])\b/);
  if (directSkill && !/one of/i.test(directSkill[0]) && !choiceSkillKeys.has(skillChoiceKey(directSkill[1]))) {
    if (!isEitherAdv || choices.eitherPath !== 'dm') {
      gainSkill(skills, resolveAwardedSkill(rng, skills, directSkill[1]), Number.parseInt(directSkill[2], 10));
    }
  }
  for (const sentence of ruleSentences(text)) {
    if (!/\b(?:gain|gains|increase|receive|learn|grant|grants)\b/i.test(sentence)) continue;
    const regex = /\b(Admin|Advocate|Animals|Art|Astrogation|Athletics|Battle Dress|Broker|Carouse|Comms|Computers|Deception|Diplomat|Drive|Engineer|Explosives|Flyer|Gambler|Gun Combat|Gunner|Heavy Weapons|Investigate|Jack of All Trades|Language|Leadership|Life Science|Mechanic|Medic|Melee|Navigation|Persuade|Physical Science|Pilot|Profession|Recon|Remote Operations|Seafarer|Sensors|Social Science|Space Science|Stealth|Steward|Streetwise|Survival|Tactics|Trade|Vacc Suit|Zero-G)(?:\s*\([^)]*\))?\s+([01])\b/gi;
    let match = regex.exec(sentence);
    while (match) {
      const skillName = match[0].replace(/\s+[01]$/i, '');
      if (!choiceSkillKeys.has(skillChoiceKey(skillName))) {
        gainSkill(skills, resolveAwardedSkill(rng, skills, skillName), Number.parseInt(match[2], 10));
      }
      match = regex.exec(sentence);
    }
    const psionRegex = new RegExp(`\\b(${BOOK04_SKILL_PATTERN})(?:\\s*\\([^)]*\\))?\\s+([01])\\b`, 'gi');
    let psionMatch = psionRegex.exec(sentence);
    while (psionMatch) {
      const skillName = psionMatch[0].replace(/\s+[01]$/i, '');
      if (!choiceSkillKeys.has(skillChoiceKey(skillName))) {
        gainSkill(skills, resolveAwardedSkill(rng, skills, skillName), Number.parseInt(psionMatch[2], 10));
      }
      psionMatch = psionRegex.exec(sentence);
    }
  }
  const conditionalGain = text.match(/\bgain\s+([^.]+?)\s+if you succeed/i);
  if (conditionalGain && !/\d+\s*DM|Benefits? roll|Contacts?|Allies|Enemies|Rivals/i.test(conditionalGain[1])) {
    const options = extractSkillOptions(conditionalGain[1]);
    const picked = choices.gainOneOf && options.includes(choices.gainOneOf) ? choices.gainOneOf : choice(rng, options);
    if (picked) gainSkillFromText(rng, skills, picked);
  }
  const oneLevel = text.match(/Gain one level (?:of|in)\s+([^.]+?)(?:\.|,\s*as well|, but|, and| or a Contact|$)/i)
    ?? text.match(/Choose one skill to increase by one level from:\s*([^.]+?)(?:\.|$)/i);
  if (oneLevel) {
    if (hasAnySkillChoice(oneLevel[1])) {
      increaseChosenOrBestSkill(rng, skills, choices);
      appliedAnySkillChoice = true;
    } else {
      const options = extractSkillOptions(oneLevel[1]);
      const picked = choices.gainOneOf && options.includes(choices.gainOneOf) ? choices.gainOneOf : choice(rng, options);
      if (picked) increaseSkill(skills, resolveAwardedSkill(rng, skills, picked), 1);
    }
  }
  const rankSkill = text.match(/\bgain a rank (?:in|of)\s+([^.]+?)(?:\.|, but|, and|, as| as | if |$)/i);
  if (rankSkill) {
    const options = extractSkillOptions(rankSkill[1]);
    const picked = choices.gainOneOf && options.includes(choices.gainOneOf) ? choices.gainOneOf : choice(rng, options);
    const requiresExisting = rankSkill[0].endsWith(' if ')
      && /\balready have\b/i.test(text.slice(rankSkill.index + rankSkill[0].length));
    if (picked && (!requiresExisting || picked in skills)) increaseSkill(skills, resolveAwardedSkill(rng, skills, picked), 1);
  }
  const anyTwoScience = /level in each of any two Science/i.test(text);
  if (anyTwoScience) {
    sample(rng, ['Life Science', 'Physical Science', 'Social Science', 'Space Science'], 2)
      .forEach((skill) => increaseSkill(skills, resolveAwardedSkill(rng, skills, skill), 1));
  }
  const increase = text.match(/increase ([^.]+?) by one level/i);
  if (increase) {
    if (/any one skill you already have/i.test(increase[1])) {
      increaseChosenOrBestSkill(rng, skills, choices);
      appliedAnySkillChoice = true;
    } else {
      const options = extractSkillOptions(increase[1]);
      const picked = choices.gainOneOf && options.includes(choices.gainOneOf) ? choices.gainOneOf : choice(rng, options);
      if (picked) increaseSkill(skills, resolveAwardedSkill(rng, skills, picked), 1);
    }
  }
  const anyChoice = text.match(/gain (?:one level in |a level in |)(any one skill|any skill(?: of your choice| you choose)?)/i);
  if (anyChoice && !appliedAnySkillChoice) {
    increaseChosenOrBestSkill(rng, skills, choices);
  }
  if (/Gain any extra skill|gain an extra skill/i.test(text)) {
    skillRoll(rng, {}, skills, career, spec, history);
  }
  const gainedSkillList = text.match(/\bGain\s+((?:(?:[A-Z][A-Za-z +'-]+(?:\s*\([^)]*\))?)(?:\s*,\s*|\s+or\s+|$)){2,})/);
  if (gainedSkillList && !/Contact|Ally|Enemy|Rival|Benefit|Addiction|Secret|Social Standing|^\+/.test(gainedSkillList[1])) {
    const options = extractSkillOptions(gainedSkillList[1]);
    const picked = choices.gainOneOf && options.includes(choices.gainOneOf) ? choices.gainOneOf : choice(rng, options);
    if (picked) gainSkillFromText(rng, skills, picked);
  }
  const bareSkill = text.match(/\bGain\s+([A-Z][A-Za-z +'-]+(?:\s*\([^)]*\))?)\s*[.!]?$/);
  if (bareSkill && isSkillLike(bareSkill[1])) {
    gainSkillFromText(rng, skills, bareSkill[1]);
  }
}

function skillChoiceKey(skill) {
  return normalizeSkillName(skill).toLowerCase();
}

function applyBenefitEffects(rng, text, state) {
  if (!state.currentSegment) return;
  const benefitDm = text.match(/\+([124])\s*DM to (?:any one |one of your |your |next )?(?:Cash )?Benefits? roll/i)
    ?? text.match(/gain \+([124])\s*DM to (?:any one |one of your |your |next )?(?:Cash )?Benefits? roll/i)
    ?? text.match(/Apply \+([124])\s*DM to next Benefits? roll/i);
  if (benefitDm) {
    state.currentSegment.benefitDm += Number.parseInt(benefitDm[1], 10);
  }
  const benefitPenalty = text.match(/[−-]([124])\s*DM (?:modifier )?(?:to|on|for|has) (?:any one |one of your |your |next )?(?:Cash )?Benefits? roll/i)
    ?? text.match(/Benefits? roll has a [−-]([124])\s*DM/i)
    ?? text.match(/Apply -([124])\s*DM to next Benefits? roll/i);
  if (benefitPenalty) {
    state.currentSegment.benefitDm -= Number.parseInt(benefitPenalty[1], 10);
  }
  const extraBenefitCount = rollQuantity(rng, text, /gain\s+(1d3|1d6|\d+)\s+extra Benefits? rolls?/i);
  if (extraBenefitCount) state.currentSegment.extraBenefitRolls += extraBenefitCount;
  else if (/(?:extra|additional|another)(?: Cash)? Benefits? roll|additional roll on the Cash section/i.test(text)) state.currentSegment.extraBenefitRolls += 1;
  const lostBenefitCount = wordNumber(text.match(/(?:lose|loses|lost) (one|two|\d+) Benefits? rolls?/i)?.[1]);
  if (lostBenefitCount) state.currentSegment.lostBenefitRolls += lostBenefitCount;
  else if (/(?:lose|loses|lost) (?:one |a |the |your |this term.?s )?Benefits? roll|Lose one Bene/i.test(text)) state.currentSegment.lostBenefitRolls += 1;
  if (/lose all Benefit rolls from this career/i.test(text)) state.currentSegment.lostBenefitRolls += 99;
  if (/keep (?:your |the |this term.?s )?Benefit roll|retain this term.?s Benefit roll|may keep your benefit roll/i.test(text)) {
    state.currentSegment.keepFailedTermBenefit = true;
  }
}

function applyCreditEffects(rng, text, state) {
  if (!state.creditsRef || !state.setCredits) return;
  let delta = 0;
  for (const sentence of ruleSentences(text)) {
    if (shouldSkipCreditSentence(sentence)) continue;
    const { amount, index } = parseCreditAmount(rng, sentence);
    if (!amount) continue;
    const sign = creditSentenceSign(sentence, index);
    if (sign) delta += sign * amount;
  }
  if (delta) state.setCredits((state.creditsRef?.() ?? 0) + delta);
}

function shouldSkipCreditSentence(sentence) {
  if (/Benefits? roll|Cash Benefit/i.test(sentence)) return true;
  if (/\b(?:MCr|per ton|base price|purchase price|monthly income|financial asset)\b/i.test(sentence)) return true;
  if (/\b(?:he|she) rolls\b/i.test(sentence)) return true;
  if (/\bsteal\b/i.test(sentence)) return true;
  if (/\beither\b/i.test(sentence)) return true;
  const numberTokens = sentence.match(/\b\d[\d,]*(?:\.\d+)?\b/g) ?? [];
  return numberTokens.length > 10;
}

function creditSentenceSign(sentence, creditIndex = -1) {
  if (/\b(?:paid off with|you are paid|reward consists|bonus of|bonus|saves you|save you|nets you|fills your pockets|making an extra)\b/i.test(sentence)) return 1;
  // Scope to the clause preceding the credit amount to avoid sign flips from later penalty clauses
  const fragment = creditIndex > 0
    ? (sentence.slice(0, creditIndex).split(/[,;]|\b(?:but|however)\b/i).at(-1) ?? sentence)
    : sentence;
  if (/\b(?:pay|pays|paying|spend|spends|spending|fined?|fine|costs?|debt|lose|loses|lost|legal fees)\b/i.test(fragment)) return -1;
  if (/\b(?:gain|gains|earn|earns|receive|receives|received|sell|sells|reward|paid)\b/i.test(fragment)) return 1;
  return 0;
}

function parseCreditAmount(rng, sentence) {
  const diceMatch = sentence.match(/\b(\d+)d([36])\s*(?:x|\*)\s*(?:Cr\.?\s*)?([\d,]+)\s*Credits?\b/i)
    ?? sentence.match(/\b(\d+)d([36])\s*(?:x|\*)\s*Cr\.?\s*([\d,]+)\b/i)
    ?? sentence.match(/\b(\d+)d([36])\s*(?:x|\*)\s*([\d,]+)\s*Credits?\b/i);
  if (diceMatch) {
    const dice = Number.parseInt(diceMatch[1], 10);
    const sides = Number.parseInt(diceMatch[2], 10);
    const multiplier = parseCreditNumber(diceMatch[3]);
    if (dice > 0 && sides && multiplier) {
      const total = sides === 3 ? d3(rng, dice) : d6(rng, dice);
      return { amount: total * multiplier, index: diceMatch.index };
    }
  }
  const directMatch = sentence.match(/\bCr\.?\s*([\d,]+)\b/i)
    ?? sentence.match(/\b([\d,]+)\s*Credits?\b/i)
    ?? sentence.match(/\b([\d,]+)\s*Cr\b/i);
  return directMatch
    ? { amount: parseCreditNumber(directMatch[1]), index: directMatch.index }
    : { amount: 0, index: -1 };
}

function applyQualificationEffects(text, state) {
  if (!state.pending) return;
  if (/automatically qualify for any path in (?:the )?Rogue career/i.test(text)) {
    state.pending.forceCareer = 'Rogue';
    state.pending.autoQualifyCareers.add('Rogue');
  }
  if (/automatically qualify for (?:a |the )?psion(?:ist)? career/i.test(text)) {
    state.pending.forceCareer = CORE_PSION_CAREER;
    state.pending.autoQualifyCareers.add(CORE_PSION_CAREER);
  }
  if (/Set next-term automatic qualification for Psion/i.test(text)) {
    state.pending.forceCareer = CORE_PSION_CAREER;
    state.pending.autoQualifyCareers.add(CORE_PSION_CAREER);
  }
  const mustCareer = text.match(/must take the ([A-Z][A-Za-z ]+?) career next term/i);
  const qualifyCareer = text.match(/automatically qualify for (?:the )?([A-Z][A-Za-z ]+?)(?:\s*\([^)]*\))? career next term/i);
  const structuredQualifyCareer = text.match(/Set next-term automatic qualification for ([A-Z][A-Za-z ]+?)(?:\.|$)/i);
  for (const match of [mustCareer, qualifyCareer, structuredQualifyCareer].filter(Boolean)) {
    const career = resolveQualifiedCareer(match[1]);
    if (!career) continue;
    if (match === mustCareer) state.pending.forceCareer = career;
    state.pending.autoQualifyCareers.add(career);
  }
}

function resolveQualifiedCareer(label) {
  const cleaned = titleCase(String(label).replace(/\s+/g, ' ').trim());
  return CAREER_QUALIFICATION_ALIASES[cleaned] ?? cleaned;
}

function resolveChecksFromText(rng, text, stats, skills) {
  const checks = [];
  const regex = /\b([A-Z][A-Za-z /()'-]+?)\s+(\d{1,2})\+/g;
  let match = regex.exec(text);
  while (match) {
    const skill = normalizeSkillName(match[1]).replace(/\s*\(any\)/gi, '');
    if (!['If', 'Roll', 'Throw', 'Benefit'].includes(skill)) {
      const target = Number.parseInt(match[2], 10);
      const roll = d6(rng, 2);
      if ([...STAT_NAMES, 'Psi'].includes(skill)) {
        const total = roll + modifier(stats[skill] ?? 0);
        checks.push({ skill, characteristic: skill, target, roll, total, success: roll !== 2 && total >= target });
      } else if (PSIONIC_TALENTS.includes(skill)) {
        const skillLevel = skills[skill] ?? -3;
        const total = roll + skillLevel + modifier(stats.Psi ?? 0);
        checks.push({ skill, characteristic: 'Psi', target, roll, total, success: roll !== 2 && total >= target });
      } else {
        const skillLevel = skills[skill] ?? skills[skill.split(' (')[0]] ?? -3;
        const characteristic = skillCheckCharacteristic(skill);
        const total = roll + skillLevel + modifier(stats[characteristic] ?? 0);
        checks.push({ skill, characteristic, target, roll, total, success: roll !== 2 && total >= target });
      }
    }
    match = regex.exec(text);
  }
  return checks;
}

function branchRuleText(text, checks) {
  if (!checks.length || !/(?:If you (?:succeed|fail)|On (?:successful|failed) check)/i.test(text)) return text;
  const success = checks.some((check) => check.success);
  const successIndex = text.search(/(?:If you succeed|On successful check)/i);
  const failIndex = text.search(/(?:If you fail|On failed check)/i);
  if (successIndex === -1 || failIndex === -1) return text;
  const first = Math.min(successIndex, failIndex);
  const prefix = text.slice(0, first);
  const start = success ? successIndex : failIndex;
  const other = success ? failIndex : successIndex;
  const end = other > start ? other : text.length;
  const branch = text.slice(start, end);
  const eitherWay = text.match(/Either way[^.]*\./i)?.[0] ?? '';
  return `${prefix} ${branch} ${eitherWay}`;
}

function chooseOpportunityPath(text) {
  const normalized = String(text);
  const acceptPatterns = [
    /(.+?)(?:If you accept|Accept,? and|If you do so|If you choose to do so|If you wish),?\s+(.+?)(?:If you refuse|Refuse,? and|Refuse and|If you fail|$)/i,
    /(.+?)If you refuse[^.]*\.\s*If you accept,?\s+(.+?)(?:$|If you fail)/i,
  ];
  for (const pattern of acceptPatterns) {
    const match = normalized.match(pattern);
    if (match?.[2]) return `${match[1]} ${match[2]}`;
  }
  return normalized;
}

function chooseRefusePath(text) {
  const normalized = String(text);
  const eitherWay = normalized.match(/Either way[^.]*\./i)?.[0] ?? '';
  // Pattern: "...If you accept/do so, X. If you refuse, Y." — refuse clause comes after accept
  const refuseAfter = normalized.match(
    /(?:If you accept|Accept,? and|If you do so|If you choose to do so|If you wish)[^.]+\.\s*((?:If you refuse|Refuse[,]? and)[^.]+\.)/i,
  );
  if (refuseAfter) {
    const prefix = normalized.slice(0, normalized.search(/(?:If you accept|Accept,? and|If you do so|If you choose to do so|If you wish)/i));
    return `${prefix} ${refuseAfter[1]} ${eitherWay}`.replace(/\s+/g, ' ').trim();
  }
  // Pattern: "If you refuse, X. If you accept, Y."  — refuse clause comes before accept
  const refuseBefore = normalized.match(/((?:If you refuse|Refuse[,]? and)[,]?\s+[^.]+\.)\s*(?:If you accept|Accept|If you do so)[^.]*\./i);
  if (refuseBefore) {
    const prefix = normalized.slice(0, normalized.search(/(?:If you refuse|Refuse[,]? and)/i));
    return `${prefix} ${refuseBefore[1]} ${eitherWay}`.replace(/\s+/g, ' ').trim();
  }
  return normalized;
}

function snapshotEffectState(stats, skills, state) {
  return {
    stats: Object.fromEntries([...STAT_NAMES, 'Psi'].map((stat) => [stat, stats[stat]])),
    skills: { ...skills },
    credits: state.creditsRef?.() ?? null,
    contacts: [...(state.contacts ?? [])],
    enemies: [...(state.enemies ?? [])],
    awards: [...(state.awards ?? [])],
    injuries: [...(state.injuries ?? [])],
    lifeEvents: [...(state.lifeEvents ?? [])],
    currentSegment: state.currentSegment ? {
      benefitDm: state.currentSegment.benefitDm,
      extraBenefitRolls: state.currentSegment.extraBenefitRolls,
      lostBenefitRolls: state.currentSegment.lostBenefitRolls,
      keepFailedTermBenefit: state.currentSegment.keepFailedTermBenefit,
    } : null,
    pending: state.pending ? {
      nextQualificationDm: state.pending.nextQualificationDm,
      nextSurvivalDm: state.pending.nextSurvivalDm,
      forceDraft: state.pending.forceDraft,
      forceCareer: state.pending.forceCareer,
      blockedCareers: [...state.pending.blockedCareers],
      autoQualifyCareers: [...state.pending.autoQualifyCareers],
    } : null,
    psionics: state.psionics ? structuredClone(state.psionics) : null,
  };
}

function diffEffectState(before, stats, skills, state) {
  const applied = [];
  for (const stat of [...STAT_NAMES, 'Psi']) {
    if (stats[stat] !== before.stats[stat]) {
      applied.push(`${stat} ${formatCharacteristicValue(before.stats[stat])} -> ${formatCharacteristicValue(stats[stat])}`);
    }
  }
  for (const [skill, value] of Object.entries(skills)) {
    if (before.skills[skill] !== value) {
      applied.push(`${before.skills[skill] === undefined ? 'Added' : 'Updated'} ${skill} ${value}`);
    }
  }
  const credits = state.creditsRef?.() ?? null;
  if (before.credits !== null && credits !== null && credits !== before.credits) {
    applied.push(`Credits ${signed(credits - before.credits)}`);
  }
  appendNew(applied, 'Contact gained', before.contacts, state.contacts);
  appendNew(applied, 'Enemy/Rival gained', before.enemies, state.enemies);
  appendNew(applied, 'Award gained', before.awards, state.awards);
  appendNew(applied, 'Injury recorded', before.injuries, state.injuries, (injury) => injury.label ?? String(injury));
  appendNew(applied, 'Life event recorded', before.lifeEvents, state.lifeEvents, (event) => event.label ?? String(event));
  if (before.currentSegment && state.currentSegment) {
    if (state.currentSegment.benefitDm !== before.currentSegment.benefitDm) applied.push(`Benefit roll DM ${signed(state.currentSegment.benefitDm - before.currentSegment.benefitDm)}`);
    if (state.currentSegment.extraBenefitRolls !== before.currentSegment.extraBenefitRolls) applied.push(`Extra benefit rolls ${signed(state.currentSegment.extraBenefitRolls - before.currentSegment.extraBenefitRolls)}`);
    if (state.currentSegment.lostBenefitRolls !== before.currentSegment.lostBenefitRolls) applied.push(`Lost benefit rolls ${signed(state.currentSegment.lostBenefitRolls - before.currentSegment.lostBenefitRolls)}`);
    if (state.currentSegment.keepFailedTermBenefit && !before.currentSegment.keepFailedTermBenefit) applied.push('Kept benefit roll from failed term');
  }
  if (before.pending && state.pending) {
    if (state.pending.nextQualificationDm !== before.pending.nextQualificationDm) applied.push(`Next qualification DM ${signed(state.pending.nextQualificationDm - before.pending.nextQualificationDm)}`);
    if (state.pending.nextSurvivalDm !== before.pending.nextSurvivalDm) applied.push(`Next survival DM ${signed(state.pending.nextSurvivalDm - before.pending.nextSurvivalDm)}`);
    if (state.pending.forceDraft && !before.pending.forceDraft) applied.push('Draft required next term');
    if (state.pending.forceCareer && state.pending.forceCareer !== before.pending.forceCareer) applied.push(`${state.pending.forceCareer} available without qualification next term`);
    for (const career of state.pending.blockedCareers) {
      if (!before.pending.blockedCareers.includes(career)) applied.push(`${career} re-enlistment blocked`);
    }
  }
  if (before.psionics && state.psionics) {
    if (state.psionics.trauma !== before.psionics.trauma) {
      applied.push(`Psionic Trauma ${signed(state.psionics.trauma - before.psionics.trauma)}`);
    }
    appendNew(applied, 'Psionic talent modifier', before.psionics.talentDms, state.psionics.talentDms, (item) => `${signed(item.modifier)} DM`);
    appendNew(applied, 'Psionic power modifier', before.psionics.powerDms, state.psionics.powerDms, (item) => `${signed(item.modifier)} DM`);
    appendNew(applied, 'Psionic efficiency', before.psionics.efficientPowers, state.psionics.efficientPowers);
    appendNew(applied, 'Psionic power loss', before.psionics.lostPowers, state.psionics.lostPowers);
    appendNew(applied, 'Psionic note', before.psionics.notes, state.psionics.notes);
  }
  return applied;
}

function appendNew(applied, label, before = [], after = [], formatter = String) {
  after.slice(before.length).forEach((item) => applied.push(`${label}: ${formatter(item)}`));
}

function skillCheckCharacteristic(skill) {
  if (/Pilot|Gun|Gunnery|Stealth|Melee|Athletics|Drive|Flyer|Vacc Suit|Zero-G/i.test(skill)) return 'Dex';
  if (/Survival|Heavy Weapons/i.test(skill)) return 'End';
  if (/Persuade|Diplomat|Deception|Streetwise|Carouse/i.test(skill)) return 'Soc';
  return 'Int';
}

function applyAging(rng, stats, totalTerms, debts) {
  const natural = d6(rng, 2);
  const result = natural - totalTerms;
  const reductions = agingReductions(result);
  for (const stat of reductions.physical) {
    stats[stat] = Math.max(0, stats[stat] - 1);
  }
  for (const stat of reductions.physicalExtra) {
    stats[stat] = Math.max(0, stats[stat] - 1);
  }
  for (const stat of reductions.mental) {
    stats[stat] = Math.max(0, stats[stat] - 1);
  }
  const reduced = [...reductions.physical, ...reductions.physicalExtra, ...reductions.mental];
  const crisisStats = STAT_NAMES.filter((stat) => stats[stat] === 0);
  let crisis = null;
  if (crisisStats.length) {
    const amount = d6(rng) * 10000;
    crisisStats.forEach((stat) => { stats[stat] = 1; });
    crisis = { stats: crisisStats, amount };
    debts.push({ reason: 'Aging crisis medical care', amount });
  }
  return { natural, roll: result, totalTerms, reductions: reduced, crisis };
}

function agingReductions(result) {
  if (result >= 1) return { physical: [], physicalExtra: [], mental: [] };
  if (result === 0) return { physical: ['Str'], physicalExtra: [], mental: [] };
  if (result === -1) return { physical: ['Str', 'Dex'], physicalExtra: [], mental: [] };
  if (result === -2) return { physical: [...PHYSICAL_STATS], physicalExtra: [], mental: [] };
  if (result === -3) return { physical: ['Str', 'Dex', 'End'], physicalExtra: ['Str'], mental: [] };
  if (result === -4) return { physical: ['Str', 'Dex'], physicalExtra: ['Str', 'Dex', 'End'], mental: [] };
  if (result === -5) return { physical: [...PHYSICAL_STATS], physicalExtra: [...PHYSICAL_STATS], mental: [] };
  return { physical: [...PHYSICAL_STATS], physicalExtra: [...PHYSICAL_STATS], mental: ['Int'] };
}

function musterOutCareer(rng, stats, skills, segment, benefits, equipment, cashState) {
  if (!segment) return { rolls: 0, items: [], details: [] };
  const failedTermRoll = segment.leftByMishap && segment.keepFailedTermBenefit ? 1 : 0;
  const rollCount = Math.max(0, segment.terms + failedTermRoll + segment.extraBenefitRolls - segment.lostBenefitRolls + rankBenefitRolls(segment.highestRank));
  const items = [];
  const details = [];
  let remainingBenefitDm = segment.benefitDm;
  for (let index = 0; index < rollCount; index += 1) {
    const useCash = (cashState.getCashRolls?.() ?? cashState.cashRolls) < 3 && rng() < 0.5;
    const eventDm = !useCash && remainingBenefitDm > 0 ? remainingBenefitDm : 0;
    const dm = (segment.highestRank >= 5 && !useCash ? 1 : 0)
      + eventDm
      + (useCash ? raceCashBenefitDm(cashState.raceProfile, segment.career) : 0);
    if (eventDm > 0) remainingBenefitDm = 0;
    const natural = d6(rng);
    const roll = Math.max(1, Math.min(7, natural + dm));
    if (useCash) {
      cashState.addCashRoll();
      const amount = choiceCredit(segment.career, roll);
      cashState.addCredits(amount);
      const benefit = { name: `${amount} Cr.`, source: 'benefit', career: segment.career, type: 'cash' };
      benefits.push(benefit);
      items.push(benefit);
      details.push({ roll: `Cash ${index + 1}: 1d6 ${natural}${dm ? ` ${signed(dm)}` : ''} = ${roll}`, table: 'Cash', result: benefit.name });
    } else {
      const benefit = choiceBenefit(rng, stats, skills, segment.career, roll);
      if (benefit) {
        benefit.career = segment.career;
        benefits.push(benefit);
        if (benefit.equipment) equipment.push(benefit.equipment);
        items.push(benefit);
        details.push({ roll: `Benefit ${index + 1}: 1d6 ${natural}${dm ? ` ${signed(dm)}` : ''} = ${roll}`, table: 'Benefits', result: benefit.name });
      }
    }
  }
  return { rolls: rollCount, items, details };
}

function rankBenefitRolls(rank) {
  if (rank >= 5) return 3;
  if (rank >= 3) return 2;
  if (rank >= 1) return 1;
  return 0;
}

function applyRuleEffect(rng, effect, stats, skills, career, spec, state, history) {
  if (effect === 'life_event') {
    resolveLifeEvent(rng, stats, state);
  } else if (effect === 'injury' || effect === 'enemy_or_injury') {
    if (effect === 'enemy_or_injury' && rng() < 0.5) state.enemies?.push('Enemy from career disaster');
    else resolveInjury(rng, stats, state);
  } else if (effect === 'career_skill') {
    skillRoll(rng, stats, skills, career, spec, history);
  } else if (effect === 'advancement_bonus') {
    state.awards?.push('Advancement opportunity');
  } else if (effect === 'contact') {
    state.contacts?.push('Professional contact');
  } else if (effect === 'patron') {
    state.contacts?.push('Patron');
  } else if (effect === 'enemy' || effect === 'rival') {
    state.enemies?.push(effect === 'enemy' ? 'Enemy' : 'Rival');
  } else if (effect === 'ally' || effect === 'ally_or_rival') {
    (effect === 'ally_or_rival' && rng() < 0.5 ? state.enemies : state.contacts)?.push(effect === 'ally' ? 'Ally' : 'Ally or rival');
  } else if (effect === 'cash' || effect === 'enemy_or_cash' || effect === 'debt' || effect === 'debt_or_contact_loss') {
    const current = state.creditsRef?.() ?? 0;
    state.setCredits?.(Math.max(0, current + (effect === 'debt' || effect === 'debt_or_contact_loss' ? -1000 : 1000)));
  }
  return {};
}

function normalizeRuleText(text) {
  return String(text || '')
    .replace(/[ﬁ]/g, 'fi')
    .replace(/[ﬂ]/g, 'fl')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function ruleSentences(text) {
  return normalizeRuleText(text)
    .split(/(?<=[.!?])\s+|;\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function parseCreditNumber(text) {
  return Number.parseInt(String(text).replace(/,/g, ''), 10) || 0;
}

function rollQuantity(rng, text, pattern) {
  const match = text.match(pattern);
  if (!match) return 0;
  const quantity = String(match[1]).toLowerCase();
  if (quantity === '1d3') return d3(rng);
  if (quantity === '1d6') return d6(rng);
  return Number.parseInt(match[1], 10) || 0;
}

function wordNumber(text) {
  if (!text) return 0;
  if (/^one$/i.test(text)) return 1;
  if (/^two$/i.test(text)) return 2;
  return Number.parseInt(text, 10) || 0;
}

function addRepeated(items, label, count) {
  for (let index = 0; index < count; index += 1) items.push(label);
}

function chooseStatFromText(rng, text) {
  const statMap = {
    Strength: 'Str',
    Str: 'Str',
    Dexterity: 'Dex',
    Dex: 'Dex',
    Endurance: 'End',
    End: 'End',
    Intelligence: 'Int',
    Int: 'Int',
    Education: 'Edu',
    Edu: 'Edu',
    'Social Standing': 'Soc',
    Soc: 'Soc',
  };
  const stats = Object.entries(statMap)
    .filter(([label]) => text.includes(label))
    .map(([, stat]) => stat);
  return choice(rng, stats.length ? stats : PHYSICAL_STATS);
}

function hasAnySkillChoice(text) {
  return /\bany (?:one )?skill(?: of your choice| you choose| you already have)?\b/i.test(text);
}

function chooseHighestRankedSkill(rng, skills) {
  const known = Object.entries(skills)
    .filter(([, value]) => Number.isFinite(value) && value >= 0)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!known.length) return choice(rng, CORE_SKILLS);
  const highest = Math.max(...known.map(([, value]) => value));
  return choice(rng, known.filter(([, value]) => value === highest).map(([skill]) => skill));
}

function increaseChosenOrBestSkill(rng, skills, choices = {}) {
  const picked = choices.gainOneOf && skills[choices.gainOneOf] !== undefined
    ? choices.gainOneOf
    : chooseHighestRankedSkill(rng, skills);
  if (picked) {
    const target = skills[picked] !== undefined ? picked : resolveAwardedSkill(rng, skills, picked);
    increaseSkill(skills, target, 1);
  }
}

function extractSkillOptions(text) {
  return splitTopLevelList(text)
    .map((item) => item.replace(/\([^)]*any[^)]*\)/gi, '(any)'))
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item) => !/^(?:take\s+)?(?:a\s+)?\+?\d+\s*DM\b|Advancement|Benefit roll|Injury table|Mishap table|Life Events table/i.test(item))
    .filter((item) => !/^\+?\d+$/.test(item))
    .map((item) => item.replace(/\s+[01]\b.*$/i, '').replace(/^one level in\s+/i, '').replace(/^either\s+/i, '').trim());
}

function splitTopLevelList(text) {
  const items = [];
  let current = '';
  let depth = 0;
  const source = String(text);
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === '(') depth += 1;
    if (char === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && char === ',') {
      items.push(current.trim());
      current = '';
      continue;
    }
    const separator = depth === 0 ? source.slice(index).match(/^\s+(?:or|and)\s+/i) : null;
    if (separator) {
      items.push(current.trim());
      current = '';
      index += separator[0].length - 1;
      continue;
    }
    current += char;
  }
  items.push(current.trim());
  return items.filter(Boolean);
}

function gainSkillFromText(rng, skills, text) {
  if (/(?:^|\s)(?:take\s+)?(?:a\s+)?\+?\d+\s*DM\b|Advancement|Benefit roll|Injury table|Mishap table|Life Events table/i.test(text)) return;
  const match = text.match(/^(.+?)\s+([01])$/);
  if (match) gainSkill(skills, resolveAwardedSkill(rng, skills, match[1]), Number.parseInt(match[2], 10));
  else gainSkill(skills, resolveAwardedSkill(rng, skills, text), 1);
}

function isSkillLike(text) {
  const cleaned = normalizeSkillName(text);
  if (!cleaned || /^(Contact|Ally|Enemy|Rival|Patron|Addiction|Secret|Benefit|Weapon|Armou?r|Combat Implant|Scientific Equipment)$/i.test(cleaned)) return false;
  const base = specialtyBase(cleaned);
  if (base && SKILL_SPECIALTIES[base]) return true;
  return CORE_SKILLS.some((skill) => skill.toLowerCase() === cleaned.toLowerCase())
    || PSION_BOOK04_SKILLS.has(cleaned)
    || /^(Network|Cover Identity|Lore|Gambling)$/i.test(cleaned);
}

function normalizeSkillName(text) {
  const cleaned = String(text)
    .replace(/^(Roll|Throw|either|or)\s+/i, '')
    .replace(/Jack of All Trades/i, 'Jack of all Trades')
    .replace(/\bDiplomacy\b/i, 'Diplomat')
    .replace(/\bGambling\b/i, 'Gambler')
    .replace(/\bComputer\b/i, 'Computers')
    .replace(/\bPersuasion\b/i, 'Persuade')
    .replace(/\bRemote Ops\b/i, 'Remote Operations')
    .replace(/\bVehicle\b/i, 'Drive')
    .replace(/\s*\(any\)/i, '')
    .replace(/\s+skill$/i, '')
    .replace(/^any\s+/i, '')
    .replace(/'+$/g, '')
    .trim();
  if (/^Lore\s*\(\s*order\s*\)$/i.test(cleaned)) return 'Lore';
  const statMap = {
    Strength: 'Str',
    Dexterity: 'Dex',
    Endurance: 'End',
    Intelligence: 'Int',
    Education: 'Edu',
    Social: 'Soc',
    'Social Standing': 'Soc',
  };
  return statMap[cleaned] ?? cleaned;
}

function displaySkillName(name) {
  return normalizeSkillName(name);
}

function displaySkillEntries(skills) {
  const display = new Map();
  for (const [name, value] of Object.entries(skills)) {
    const displayName = displaySkillName(name);
    const current = display.get(displayName);
    display.set(displayName, current === undefined ? value : Math.max(current, value));
  }
  return [...display.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function resolveAwardedSkill(rng, skills, rawSkill) {
  const openChoice = resolveOpenSkillChoice(rng, skills, rawSkill);
  if (openChoice) return openChoice;
  const cleaned = normalizeSkillName(rawSkill);
  if (/^Weapon$/i.test(cleaned)) return choice(rng, PSION_WEAPON_SKILL_OPTIONS);
  const psionicTalent = resolvePsionicTalentAward(rng, skills, rawSkill, cleaned);
  if (psionicTalent) return psionicTalent;
  const scienceSkill = resolveScienceSkill(rng, skills, rawSkill, cleaned);
  if (scienceSkill) return scienceSkill;
  const base = specialtyBase(rawSkill) ?? specialtyBase(cleaned);
  if (!base) return cleaned;
  const existing = Object.keys(skills)
    .filter((skill) => skill.startsWith(`${base} (`) || (!isAnySpecialtyRequest(rawSkill) && skill === base))
    .filter((skill) => !/Any/i.test(skill));
  const specialties = SKILL_SPECIALTIES[base] ?? [];
  const newOptions = specialties
    .map((specialty) => `${base} (${specialty})`)
    .filter((skill) => !existing.includes(skill));
  if (!existing.length && !newOptions.length) return base;
  const weighted = [];
  for (const skill of existing) {
    const level = skills[skill] ?? 0;
    const weight = level > 0 ? 4 : 2;
    for (let i = 0; i < weight; i++) weighted.push(skill);
  }
  for (const skill of newOptions) {
    weighted.push(skill);
  }
  if (!weighted.length) return base;
  return rng ? choice(rng, weighted) : weighted[0];
}

function resolveOpenSkillChoice(rng, skills, rawSkill) {
  const text = String(rawSkill).replace(/'+$/g, '').trim();
  if (!text) return null;
  if (/^(?:Any\s+)?Skill$/i.test(text)) {
    return resolveAwardedSkill(rng, skills, pick(rng, RANDOM_SKILL_POOL));
  }
  const options = splitTopLevelList(text)
    .map((item) => item.replace(/\s+[01]\b.*$/i, '').trim())
    .filter(Boolean);
  if (options.length <= 1) return null;
  if (!options.every(isResolvableSkillOption)) return null;
  return resolveAwardedSkill(rng, skills, pick(rng, options));
}

function isResolvableSkillOption(option) {
  const cleaned = normalizeSkillName(option);
  if ([...STAT_NAMES, 'Psi'].includes(cleaned)) return false;
  if (/^(?:Any\s+)?Skill$/i.test(option)) return true;
  return isSkillLike(option);
}

function pick(rng, items) {
  return rng ? choice(rng, items) : items[0];
}

function resolvePsionicTalentAward(rng, skills, rawSkill, cleaned) {
  const text = String(rawSkill).replace(/'+$/g, '').trim();
  const normalized = String(cleaned).replace(/\s+Talent$/i, '').trim();
  if (PSIONIC_TALENTS.includes(normalized)) return normalized;
  if (/^(?:New\s+)?Basic (?:Psi(?:onic)? )?Talent$/i.test(text)
    || /^Basic (?:Psi(?:onic)? )?Talent$/i.test(cleaned)
    || /^Training in 1 Talent$/i.test(cleaned)) {
    return choosePsionicTalent(rng, skills, BASIC_PSIONIC_TALENTS, { preferNew: true });
  }
  if (/^(?:New\s+)?Advanced Talent$/i.test(text) || /^Advanced Talent$/i.test(cleaned)) {
    return choosePsionicTalent(rng, skills, ADVANCED_PSIONIC_TALENTS, { preferNew: true });
  }
  if (/^Psi Talent$/i.test(cleaned) || /Talent \(any already trained in\)/i.test(text)) {
    return choosePsionicTalent(rng, skills, PSIONIC_TALENTS, { trainedOnly: true })
      ?? choosePsionicTalent(rng, skills, BASIC_PSIONIC_TALENTS, { preferNew: true });
  }
  return null;
}

function knownPsionicTalents(skills, pool = PSIONIC_TALENTS) {
  return pool.filter((talent) => (skills[talent] ?? -1) >= 0);
}

function choosePsionicTalent(rng, skills, pool = BASIC_PSIONIC_TALENTS, { preferNew = false, trainedOnly = false } = {}) {
  const known = knownPsionicTalents(skills, pool);
  if (trainedOnly) return known.length ? choice(rng, known) : null;
  const missing = pool.filter((talent) => !known.includes(talent));
  const options = preferNew && missing.length ? missing : pool;
  return options.length ? choice(rng, options) : null;
}

function resolveScienceSkill(rng, skills, rawSkill, cleaned) {
  const text = String(rawSkill).replace(/'+$/g, '').trim();
  const genericScience = /^(?:Any\s+)?Science$/i.test(text) || /^Science$/i.test(cleaned);
  if (genericScience) return chooseScienceSkill(rng, skills);

  const specialtyMatch = text.match(/^Science\s*\(([^)]+)\)$/i);
  if (!specialtyMatch) return null;
  const specialty = normalizeScienceSpecialty(specialtyMatch[1]);
  if (['Psionics', 'Temporal', 'Dimensional'].includes(specialty)) return `Science (${specialty})`;
  const scienceSkill = scienceSkillForSpecialty(specialty) ?? chooseScienceSkill(rng, skills);
  return `${scienceSkill} (${specialty})`;
}

function chooseScienceSkill(rng, skills) {
  const existing = SCIENCE_SKILLS.filter((skill) =>
    skills[skill] !== undefined || Object.keys(skills).some((known) => known.startsWith(`${skill} (`))
  );
  const options = existing.length ? existing : SCIENCE_SKILLS;
  return rng ? choice(rng, options) : options[0];
}

function normalizeScienceSpecialty(specialty) {
  const cleaned = normalizeSkillName(specialty).toLowerCase();
  if (cleaned === 'psi' || cleaned === 'psionology' || cleaned === 'psionicology' || cleaned === 'psionics') return 'Psionics';
  if (cleaned === 'temporal') return 'Temporal';
  if (cleaned === 'dimensional') return 'Dimensional';
  return cleaned;
}

function scienceSkillForSpecialty(specialty) {
  const normalized = normalizeScienceSpecialty(specialty);
  return SCIENCE_SKILLS.find((skill) => SKILL_SPECIALTIES[skill]?.includes(normalized)) ?? null;
}

function isAnySpecialtyRequest(rawSkill) {
  return /^Any\s+/i.test(String(rawSkill).trim()) || /\(\s*any\s*\)/i.test(String(rawSkill));
}

function specialtyBase(rawSkill) {
  const text = String(rawSkill).replace(/'+$/g, '').trim();
  const anyMatch = text.match(/^Any\s+(.+)$/i) ?? text.match(/^(.+?)\s*\(any\)$/i);
  if (anyMatch) return canonicalSkillBase(anyMatch[1]);
  const unspecialized = canonicalSkillBase(text);
  return SKILL_SPECIALTIES[unspecialized] && text === unspecialized ? unspecialized : null;
}

function canonicalSkillBase(text) {
  const cleaned = normalizeSkillName(text);
  return Object.keys(SKILL_SPECIALTIES).find((base) => base.toLowerCase() === cleaned.toLowerCase()) ?? cleaned;
}

function termRecord(record, index, career, specialty) {
  return {
    ...record,
    term: index + 1,
    career,
    specialty,
  };
}

function attachLifeEventsToTerm(lifeEvents, startIndex, index, career, specialty) {
  return lifeEvents.slice(startIndex).map((event) => {
    Object.assign(event, {
      term: index + 1,
      career,
      specialty,
    });
    return event;
  });
}

function resolveLifeEventTrigger(incident, lifeEvents = []) {
  if (!incident || !lifeEvents.length) return;
  const triggerText = `${incident.label ?? ''} ${incident.text ?? ''} ${incident.effect ?? ''}`;
  if (!/life[ _-]?event|Life Events table/i.test(triggerText)) return;
  const resolved = lifeEvents.map((event) => event.label).join('; ');
  incident.label = `Life Event: ${resolved}`;
  incident.text = `Resolved life event: ${resolved}.`;
  incident.resolvedLifeEvents = lifeEvents;
}

function benefitToType(benefit) {
  if (['Weapon', 'Gun', 'Blade', 'Armor', 'Scientific Equipment', 'Air/Raft', "Ship's Boat"].includes(benefit)) return 'equipment';
  if (['Contact', 'Ally', 'TAS Membership'].includes(benefit)) return 'relationship';
  return 'asset';
}

function chooseCombatImplant(rng, stats, skills) {
  const knownSkills = Object.keys(skills)
    .filter((skill) => skills[skill] >= 0)
    .sort();
  const stat = choice(rng, ['Str', 'Dex', 'End', 'Int']);
  const options = [
    () => ({
      name: `Skill Augmentation (${knownSkills.length ? choice(rng, knownSkills) : 'Jack of all Trades'})`,
      source: 'benefit',
      cost: 0,
      tl: 12,
    }),
    () => ({
      name: 'Wafer Jack',
      source: 'benefit',
      cost: 0,
      tl: 12,
    }),
    () => ({
      name: 'Subdermal Armour',
      source: 'benefit',
      cost: 0,
      tl: 10,
      protection: 1,
    }),
    () => {
      stats[stat] = Math.max(0, (stats[stat] ?? 0) + 1);
      return {
        name: `Characteristic Augmentation (${stat} +1)`,
        source: 'benefit',
        cost: 0,
        tl: stat === 'Int' ? 12 : 11,
      };
    },
  ];
  return choice(rng, options)();
}

function chooseScientificEquipment(rng) {
  return choice(rng, [
    { name: 'Electromagnetic Probe', source: 'benefit', cost: 1000, tl: 10 },
    { name: 'Densitometer', source: 'benefit', cost: 20000, tl: 14, mass: 5 },
    { name: 'Bioscanner', source: 'benefit', cost: 350000, tl: 15, mass: 3.5 },
    { name: 'NAS', source: 'benefit', cost: 35000, tl: 15, mass: 10 },
    { name: 'Geiger Counter', source: 'benefit', cost: 250, tl: 5 },
    { name: 'Probe Drone', source: 'benefit', cost: 15000, tl: 11 },
  ]);
}

function benefitToEquipment(benefit, rng, skills) {
  const weaponPools = {
    Weapon: ['Blade', 'Autopistol', 'Carbine', 'Rifle', 'Shotgun', 'Laser Pistol', 'Laser Carbine'],
    Gun:    ['Autopistol', 'Carbine', 'Rifle', 'Shotgun', 'Laser Pistol', 'Laser Carbine'],
    Blade:  ['Blade'],
  };
  if (weaponPools[benefit]) {
    const pool = weaponPools[benefit];
    let chosen = pool[0];
    if (rng && skills && pool.length > 1) {
      const scored = pool.map((name) => ({ name, score: weaponSkillScore({ name }, skills) }));
      const best = scored.filter((w) => w.score === Math.max(...scored.map((w) => w.score)));
      chosen = choice(rng, best.map((w) => w.name));
    }
    return { name: chosen, source: 'benefit', cost: 0 };
  }
  const map = {
    Armor: 'Cloth armor',
    'Air/Raft': 'Air/Raft',
    "Ship's Boat": "Ship's Boat",
  };
  return map[benefit] ? { name: map[benefit], source: 'benefit', cost: 0 } : null;
}

function buildCombatTable(equipment, skills, stats) {
  const joat = skills['Jack of all Trades'] ?? 0;
  const unskilledDm = Math.min(0, -3 + joat);
  return equipment
    .map((item) => {
      const weapon = coreRules.weaponCombat[item.name];
      if (!weapon) return null;
      const skill = bestWeaponSkill(skills, weapon);
      const characteristicDm = modifier(stats[weapon.characteristic] ?? 0);
      const skillDm = skill.level ?? unskilledDm;
      const joatNote = skill.level === null && joat > 0 ? `Jack of all Trades ${joat}` : null;
      return {
        weapon: item.name,
        source: item.source,
        skill: skill.name,
        skillLevel: skill.level,
        skillDm,
        joatNote,
        characteristic: weapon.characteristic,
        characteristicDm,
        attackDm: characteristicDm + skillDm,
        damage: weapon.damage,
        range: weapon.range,
        traits: weapon.traits,
        sourcePage: weapon.sourcePage,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.weapon.localeCompare(b.weapon));
}

function buildPsionics(skills, stats, terms = [], options = {}, psionState = null) {
  const talents = PSIONIC_TALENTS
    .filter((talent) => (skills[talent] ?? -1) >= 0)
    .map((talent) => ({
      name: talent,
      level: skills[talent],
      powers: PSIONIC_POWERS[talent] ?? [],
    }));
  if (!talents.length) return null;
  const trauma = psionState?.trauma ?? 0;
  return {
    rating: stats.Psi ?? 0,
    points: {
      current: stats.Psi ?? 0,
      maximum: stats.Psi ?? 0,
      recovery: '1 Psi point per hour, beginning three hours after last psionic use',
    },
    trauma,
    traumaEffect: trauma > 0
      ? `${signed(-trauma)} DM to psionic Talent checks; +${trauma} Psi cost to each power`
      : null,
    modifiers: {
      talents: psionState?.talentDms ?? [],
      powers: psionState?.powerDms ?? [],
      efficientPowers: psionState?.efficientPowers ?? [],
      lostPowers: psionState?.lostPowers ?? [],
      notes: psionState?.notes ?? [],
    },
    talents,
    powers: talents.flatMap((talent) => talent.powers.map((power) => ({
      talent: talent.name,
      name: power,
      level: talent.level,
      traumaCostIncrease: trauma,
    }))),
  };
}

function bestWeaponSkill(skills, weapon) {
  const candidates = [weapon.skill, ...(weapon.fallbackSkills ?? [])];
  const known = candidates
    .flatMap((name) => matchingSkillEntries(skills, name))
    .sort((a, b) => b.level - a.level);
  return known[0] ?? { name: weapon.skill, level: null };
}

function matchingSkillEntries(skills, skillName) {
  if (skills[skillName] !== undefined) return [{ name: skillName, level: skills[skillName] }];
  return [];
}

function hasSkillBase(skills, baseName) {
  return Object.keys(skills).some((name) => name === baseName || name.startsWith(`${baseName} (`));
}

function weaponSkillScore(item, skills) {
  const combatData = coreRules.weaponCombat[item.name];
  if (!combatData) return 0;
  const primarySkill = combatData.skill;
  const baseName = primarySkill.split(' (')[0];
  if (skills[primarySkill] >= 0) return 10;
  if (hasSkillBase(skills, baseName)) return 5;
  return 0;
}

function weaponSkillKey(item, skills) {
  const combatData = coreRules.weaponCombat[item.name];
  if (!combatData) return null;
  const baseName = combatData.skill.split(' (')[0];
  return hasSkillBase(skills, baseName) ? baseName : null;
}

function armorSkillKey(item, skills) {
  if (item.protection === undefined) return null;
  const required = item.notes?.match(/Requires\s+(.+?)\s+\d+/i)?.[1];
  if (!required) return 'Armor';
  return hasSkillBase(skills, required) ? required : null;
}

function purchaseCombatWeapon(credits, equipment, skills) {
  const hasCombatSkill = Object.keys(skills).some(
    (s) => s === 'Melee' || s.startsWith('Melee (') || s === 'Gun Combat' || s.startsWith('Gun Combat ('),
  );
  if (!hasCombatSkill) return null;

  const owned = new Set(equipment.map((e) => e.name));
  const ownedWeaponSkills = new Set(equipment.map((item) => weaponSkillKey(item, skills)).filter(Boolean));
  const candidates = Object.entries(coreRules.weaponCombat)
    .filter(([name, weapon]) => {
      const base = weapon.skill.split(' (')[0];
      return base === 'Melee' || base === 'Gun Combat';
    })
    .map(([name]) => {
      const equipEntry = coreRules.equipment.find((e) => e.name === name);
      return equipEntry ? { name, cost: equipEntry.cost, skillKey: weaponSkillKey(equipEntry, skills) } : null;
    })
    .filter((w) => w && w.skillKey && !ownedWeaponSkills.has(w.skillKey) && !owned.has(w.name) && w.cost <= credits)
    .sort((a, b) => {
      const scoreDiff = weaponSkillScore(b, skills) - weaponSkillScore(a, skills);
      return scoreDiff !== 0 ? scoreDiff : a.cost - b.cost;
    });

  return candidates[0] ? { name: candidates[0].name, cost: candidates[0].cost, source: 'purchased' } : null;
}

function purchaseCareerKit(rng, careerPath, homeworld, credits, ownedEquipment = [], skills = {}) {
  const budget = Math.min(Math.floor(credits * 0.3), 20000);
  if (budget <= 0) return [];
  const careerTags = careerPath.flatMap(({ career }) => String(career).toLowerCase().split(/\s+/));
  const tags = new Set([...careerTags, ...homeworld.tradeCodes.map((code) => code.toLowerCase().split(/\s+/)[0]), 'all']);
  const purchasedWeaponSkills = new Set(ownedEquipment.map((item) => weaponSkillKey(item, skills)).filter(Boolean));
  const purchasedArmorSkills = new Set(ownedEquipment.map((item) => armorSkillKey(item, skills)).filter(Boolean));
  const candidates = coreRules.equipment
    .filter((item) => item.tags.some((tag) => tags.has(tag)))
    .filter((item) => !coreRules.weaponCombat[item.name] || weaponSkillKey(item, skills))
    .filter((item) => item.protection === undefined || armorSkillKey(item, skills))
    .sort((a, b) => {
      const scoreDiff = weaponSkillScore(b, skills) - weaponSkillScore(a, skills);
      return scoreDiff !== 0 ? scoreDiff : (a.cost - b.cost || a.name.localeCompare(b.name));
    });
  let remaining = budget;
  const kit = [];
  for (const item of sample(rng, candidates, candidates.length)) {
    if (item.cost > remaining) continue;
    if (kit.some((owned) => owned.name === item.name) || ownedEquipment.some((owned) => owned.name === item.name)) continue;
    const weaponKey = weaponSkillKey(item, skills);
    if (coreRules.weaponCombat[item.name] && purchasedWeaponSkills.has(weaponKey)) continue;
    const armorKey = armorSkillKey(item, skills);
    if (item.protection !== undefined && purchasedArmorSkills.has(armorKey)) continue;
    kit.push({ name: item.name, cost: item.cost, source: 'purchased' });
    if (weaponKey) purchasedWeaponSkills.add(weaponKey);
    if (armorKey) purchasedArmorSkills.add(armorKey);
    remaining -= item.cost;
  }
  return kit.sort((a, b) => a.name.localeCompare(b.name));
}

function buildResume({ terms, skills, benefits, equipment, contacts, enemies, awards, injuries, events, mishaps, lifeEvents, careerPath }) {
  const roles = terms.map((term) => ({
    term: term.T + 1,
    career: term.Career,
    specialty: term.Spec,
    rank: term.Rnk,
    survived: term.S,
    advanced: term.A,
    incidents: term.incidents ?? [],
  }));
  const ranks = careerPath.map((item) => `${item.career} ${item.spec} Rank ${item.rank}`);
  return {
    summary: `${terms.length} terms across ${careerPath.length} career role${careerPath.length === 1 ? '' : 's'}.`,
    roles,
    ranks,
    achievements: awards,
    events,
    mishaps,
    lifeEvents,
    incidents: [...events, ...mishaps],
    skillsGained: displaySkillEntries(skills).map(([skill, value]) => `${skill} ${value}`).sort(),
    awards,
    benefits,
    contacts,
    enemies,
    injuries,
    equipment,
  };
}

function buildCharacterBio({ name, gender, homeworld, backgroundSkills = homeworld.backgroundSkills, careerPath, events, mishaps, lifeEvents }) {
  const subject = bioSubject(name, gender);
  const trainedSkills = backgroundSkills.length ? backgroundSkills.join(', ') : 'no formal background skills';
  const background = `${subject.full} comes from ${homeworld.summary}, ${worldArticle(homeworld.tradeCodes)} ${homeworld.tradeCodes.join(', ')} world. ${subject.pronoun.capSubject} trained in ${trainedSkills} before leaving home.`;
  const path = careerPath.length
    ? `Professionally, ${subject.last} served ${careerPath.map((item) => careerPhrase(item)).join('; ')}.`
    : `${subject.last} has no formal career service recorded.`;
  const outcomes = [...events, ...mishaps]
    .sort((a, b) => a.term - b.term)
    .map((item) => careerBioSentence(subject, item))
    .filter(Boolean)
    .join(' ');
  const lives = lifeEvents.length
    ? lifeEvents.map((item) => lifeEventBioSentence(subject, item)).filter(Boolean).join(' ')
    : `${subject.pronoun.capPossessive} personal life remained comparatively quiet through these terms.`;

  return [background, path, outcomes || `${subject.last}'s service record contains no major incidents.`, lives].join('\n\n');
}

function tableText(item) {
  return String(item.text || item.label).replace(/\s+/g, ' ').trim().replace(/[.。]$/, '');
}

function proseName(name) {
  const match = String(name).match(/^\s*([^,]+),\s*(.+?)\s*$/);
  return match ? `${match[2]} ${match[1]}` : String(name);
}

function bioSubject(name, gender) {
  const full = proseName(name);
  const parts = full.split(/\s+/).filter(Boolean);
  const last = parts.length > 1 ? parts.at(-1) : full;
  return {
    full,
    last,
    pronoun: pronounsFor(gender),
  };
}

function pronounsFor(gender) {
  if (gender === 'male') return {
    subject: 'he',
    object: 'him',
    possessive: 'his',
    capSubject: 'He',
    capPossessive: 'His',
    bePast: 'was',
  };
  if (gender === 'female') return {
    subject: 'she',
    object: 'her',
    possessive: 'her',
    capSubject: 'She',
    capPossessive: 'Her',
    bePast: 'was',
  };
  return {
    subject: 'they',
    object: 'them',
    possessive: 'their',
    capSubject: 'They',
    capPossessive: 'Their',
    bePast: 'were',
  };
}

function careerBioSentence(subject, item) {
  const description = narrativeText(item);
  if (!description) return '';
  const service = `${subject.pronoun.capPossessive} time ${careerPhrase({ career: item.career, spec: item.specialty })}`;
  const eventText = thirdPersonText(subject, description);
  return `${service} ${item.source === 'mishap' ? 'was disrupted when' : 'was marked by'} ${bioClause(eventText)}.`;
}

function lifeEventBioSentence(subject, item) {
  const description = narrativeText(item);
  if (!description) return '';
  return `${subject.pronoun.capPossessive} personal life included ${bioClause(thirdPersonText(subject, description))}.`;
}

function narrativeText(item) {
  if (item.source === 'life_event') return lifeEventNarrative(item);
  const raw = tableText(item);
  const beforeColon = raw.includes(':') ? raw.split(':')[0] : raw;
  const cleaned = beforeColon
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/\b(Roll|Throw|Gain|Increase|Reduce|Lose|Benefit|Advancement|Qualification|Mishap table|Injury table|Life Events table|page \d+|\d\+|\+[\d])/i.test(sentence))
    .join(' ')
    .replace(/\([^)]*(?:table|page)[^)]*\)/gi, '')
    .replace(/\bLife Event\b\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || tableText({ label: item.label }).replace(/\bLife Event\b\.?/gi, '').trim();
}

function lifeEventNarrative(item) {
  const label = tableText({ label: item.label }).split(':')[0].trim();
  const map = {
    'sickness or injury': 'a serious sickness or injury',
    'birth or death': 'a major family birth or death',
    'ending of relationship': 'the painful end of a relationship',
    'improved relationship': 'a deepening personal relationship',
    'new relationship': 'a new romantic relationship',
    'new contact': 'a useful new contact',
    betrayal: 'a betrayal by someone close',
    travel: 'a move to another world',
    'good fortune': 'a stroke of good fortune',
    crime: 'a brush with crime or legal trouble',
    'unusual event': 'an unusual and memorable incident',
  };
  return map[label.toLowerCase()] ?? lowercaseFirst(label);
}

function thirdPersonText(subject, text) {
  const { pronoun } = subject;
  return text
    .replace(/\bYou are tormented by or quarrel with\b/g, `${pronoun.subject} clashed with`)
    .replace(/\byou are tormented by or quarrel with\b/g, `${pronoun.subject} clashed with`)
    .replace(/\bYou complete\b/g, `${pronoun.subject} completed`)
    .replace(/\bYou establish\b/g, `${pronoun.subject} established`)
    .replace(/\bYou spend\b/g, `${pronoun.subject} spent`)
    .replace(/\bYou gain\b/g, `${pronoun.subject} gained`)
    .replace(/\bYou go\b/g, `${pronoun.subject} went`)
    .replace(/\bYou rise\b/g, `${pronoun.subject} rose`)
    .replace(/\bYou win\b/g, `${pronoun.subject} won`)
    .replace(/\bYou learn\b/g, `${pronoun.subject} learned`)
    .replace(/\bYou discover\b/g, `${pronoun.subject} discovered`)
    .replace(/\bYou display\b/g, `${pronoun.subject} displayed`)
    .replace(/\bYou make\b/g, `${pronoun.subject} made`)
    .replace(/\bYou become\b/g, `${pronoun.subject} became`)
    .replace(/\bYou encounter\b/g, `${pronoun.subject} encountered`)
    .replace(/\bYou thrive\b/g, `${pronoun.subject} thrived`)
    .replace(/\bYou manage\b/g, `${pronoun.subject} managed`)
    .replace(/\bYou are\b/g, `${pronoun.subject} ${pronoun.bePast}`)
    .replace(/\bYou were\b/g, `${pronoun.subject} ${pronoun.bePast}`)
    .replace(/\bYou have\b/g, `${pronoun.subject} had`)
    .replace(/\bYou can\b/g, `${pronoun.subject} could`)
    .replace(/\bYou\b/g, pronoun.subject)
    .replace(/\byou are\b/g, `${pronoun.subject} ${pronoun.bePast}`)
    .replace(/\byou were\b/g, `${pronoun.subject} ${pronoun.bePast}`)
    .replace(/\byou have\b/g, `${pronoun.subject} had`)
    .replace(/\byou can\b/g, `${pronoun.subject} could`)
    .replace(/\byou\b/g, pronoun.subject)
    .replace(/\bYour\b/g, pronoun.capPossessive)
    .replace(/\byour\b/g, pronoun.possessive);
}

function bioClause(text) {
  return lowercaseFirst(String(text).replace(/[.。]+$/g, '').trim());
}

function lowercaseFirst(text) {
  return text ? `${text.charAt(0).toLowerCase()}${text.slice(1)}` : text;
}

function articleFor(word) {
  return /^[aeiou]/i.test(String(word)) ? 'an' : 'a';
}

function worldArticle(tradeCodes) {
  return articleFor(tradeCodes[0] ?? 'average');
}

function careerPhrase(item) {
  const spec = String(item.spec ?? item.specialty ?? '').toLowerCase();
  const career = String(item.career ?? '').toLowerCase();
  const rank = item.rank ? `, reaching rank ${item.rank}` : '';
  if (!spec) return `in the ${career}${rank}`;
  if (spec === career) return `in the ${career}${rank}`;
  return `in ${spec} for the ${career}${rank}`;
}

function clampInt(value, min, max, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export function formatCharacterText(character) {
  const raceText = character.race
    ? `${character.race}${character.raceProfile?.caste ? ` ${character.raceProfile.caste}` : ''}${character.ethnicity && character.ethnicity !== 'traveller' && character.ethnicity.toLowerCase() !== character.race.toLowerCase() ? ` (${titleCase(character.ethnicity)})` : ''}`
    : titleCase(character.ethnicity);
  const skills = displaySkillEntries(character.skills).map(([skill, value]) => `${skill} ${value}`).join(', ');
  const path = character.careerPath.map((item) => `${item.career} (${item.spec}) [Rank ${item.rank}]`).join(', ');
  const nonCashBenefits = character.benefits.filter((b) => b.type !== 'cash');
  const benefitCounts = nonCashBenefits.reduce((m, b) => { const n = b.name ?? b; m.set(n, (m.get(n) || 0) + 1); return m; }, new Map());
  const benefitList = [...benefitCounts.entries()].map(([n, c]) => c > 1 ? `${n} (x${c})` : n);
  const benefits = [character.cash ? `${character.cash} Cr.` : '', ...benefitList].filter(Boolean).join(', ');
  const events = [...character.events, ...character.mishaps]
    .sort((a, b) => a.term - b.term)
    .map((item) => `Term ${item.term} ${item.source === 'mishap' ? 'Mishap' : 'Event'} ${item.roll}: ${item.label}`)
    .join('; ');
  const equipCounts = character.equipment.reduce((m, e) => { m.set(e.name, (m.get(e.name) || 0) + 1); return m; }, new Map());
  const combatCounts = (character.combat ?? []).reduce((m, e) => { m.set(e.weapon, (m.get(e.weapon) || 0) + 1); return m; }, new Map());
  const combat = `\nCombat: ${character.combat?.length
    ? [...new Set(character.combat.map((i) => i.weapon))].map((w) => { const item = character.combat.find((i) => i.weapon === w); const c = combatCounts.get(w); return `${w}${c > 1 ? ` (x${c})` : ''} ${signed(item.attackDm)} (${item.damage}, ${item.range})`; }).join('; ')
    : 'None'}`;
  const equipment = equipCounts.size ? `\nEquipment: ${[...equipCounts.entries()].map(([n, c]) => c > 1 ? `${n} (x${c})` : n).join(', ')}` : '';
  const personality = character.personality ? `\nPersonality: ${character.personality.type}; ${character.personality.summary}` : '';
  const spacecraft = character.spacecraft?.length
    ? '\n' + character.spacecraft.map((s) => `Spacecraft: ${s.name} (${s.type}) — ${s.ownershipType}`).join('\n')
    : '';
  return `${character.name}
${titleCase(character.gender)} ${raceText} from ${character.homeworld.name}, age ${character.age}
UPP: ${character.upp} [${character.average.toFixed(1)}]
Bio: ${character.bio.replace(/\n\n/g, ' ')}
Skills: ${skills}
Benefits: ${benefits || 'None'}${equipment}${combat}${spacecraft}${personality}
Seed: ${character.seed}`;
}

function signed(value) {
  return value >= 0 ? `+${value}` : String(value);
}

// ── Builder helpers ──────────────────────────────────────────────────────────

export function availableSkillTables(career, spec, stats, commissioned = false) {
  const tabs = ['Personal Development', 'Service', 'Specialization'];
  const table = careerSkillTable(career, spec) ?? gameData.SKILLS['Drifter|Wanderer'];
  if (career !== 'Drifter' && table.length > 24 && stats.Edu >= advancedEducationMinimum(career)) tabs.push('Advanced Education');
  if (commissioned && MILITARY_CAREERS.has(career)) tabs.push('Officer');
  return tabs;
}

function advancedEducationMinimum(career) {
  return PSION_BOOK04.advancedEducationMin[career] ?? 8;
}

export function skillRollOnTable(rng, stats, skills, career, spec, tableName, history) {
  const roll = d6(rng);
  const entry = getSkillSlice(career.replace(' Officer', ''), spec, tableName)[roll - 1];
  if (!entry) return null;
  const applied = applySkillOrStat(rng, stats, skills, entry[0], entry[1], history, `from the ${tableName} table`);
  return { table: tableName, roll, entry, applied };
}

export function musterOutRollCount(segment) {
  if (!segment) return 0;
  const failedTermRoll = segment.leftByMishap && segment.keepFailedTermBenefit ? 1 : 0;
  return Math.max(0, segment.terms + failedTermRoll + segment.extraBenefitRolls - segment.lostBenefitRolls + rankBenefitRolls(segment.highestRank));
}

export {
  buildCareers,
  buildFallbackCareers,
  generateHomeworld,
  backgroundSkillCount,
  chooseBackgroundSkills,
  qualify,
  draftOrDrift,
  canEnterCareer,
  startCareerSegment,
  careerTermCount,
  basicTrainingCount,
  basicTrainingSkillTable,
  resolveBasicTraining,
  getSkillSlice,
  gainSkill,
  normalizeSpecialtySkills,
  resolveAwardedSkill,
  applySkillOrStat,
  rollCheck,
  raceCareerQualificationDm,
  raceCareerAdvancementDm,
  raceCashBenefitDm,
  shouldAttemptCommission,
  resolveMishap,
  resolveCareerEvent,
  rollCareerTable,
  termRecord,
  blankTerm,
  rankRoll,
  rankForTerm,
  applyAging,
  choiceCredit,
  choiceBenefit,
  rankBenefitRolls,
  buildCombatTable,
  buildPsionics,
  buildResume,
  buildCharacterBio,
  displaySkillName,
  displaySkillEntries,
  calculatePension,
  purchaseCareerKit,
  purchaseCombatWeapon,
  generatePersonality,
  summarizeCareerPath,
  averageCore,
  formatCheckRoll,
  formatTarget,
  getRawEventText,
  detectEventChoiceType,
  extractSkillOptions,
};
