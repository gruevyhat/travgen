import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const inputPath = path.join(root, 'app', 'src', 'data', 'coreCareerTables.local.json');
const outputPath = path.join(root, 'app', 'src', 'data', 'structuredCareerIncidents.json');

const CORE_SKILLS = [
  'Str', 'Dex', 'End', 'Int', 'Edu', 'Soc', 'Psi',
  'Strength', 'Dexterity', 'Endurance', 'Intelligence', 'Education', 'Social Standing',
  'Admin', 'Advocate', 'Animals', 'Art', 'Astrogation', 'Athletics',
  'Battle Dress', 'Broker', 'Carouse', 'Comms', 'Computers',
  'Deception', 'Diplomat', 'Drive', 'Engineer', 'Explosives', 'Flyer',
  'Gambler', 'Gun Combat', 'Gunner', 'Heavy Weapons', 'Investigate',
  'Jack of All Trades', 'Language', 'Leadership', 'Life Science',
  'Mechanic', 'Medic', 'Melee', 'Navigation', 'Persuade', 'Physical Science',
  'Pilot', 'Profession', 'Recon', 'Remote Operations', 'Seafarer', 'Sensors',
  'Social Science', 'Space Science', 'Stealth', 'Steward', 'Streetwise',
  'Survival', 'Tactics', 'Trade', 'Vacc Suit', 'Zero-G',
  'Discipline', 'Lore', 'Science', 'Temporal Paradox',
  'Temporal Manipulation', 'Dimensional Manipulation', 'Machine Symbiosis',
  'Telepathy', 'Clairvoyance', 'Telekinesis', 'Awareness', 'Teleportation',
  'Aura Perception', 'Energy Kinesis', 'Personal Enhancement', 'Projection',
  'Psionic Attack', 'Psionic Defence', 'Ship Integration', 'Tapping',
];

const SKILL_PATTERN = CORE_SKILLS
  .map((skill) => skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');

const CATEGORY_RULES = [
  ['injury', /\bInjury table|injured|injury\b/i],
  ['opposition', /\bEnemy|Rival|ambush|attack|hostile|criminal|enemy\b/i],
  ['relationship', /\bContact|Ally|Patron|friend|relationship\b/i],
  ['training', /\bGain\b[^.]*\b(?:Admin|Advocate|Astrogation|Athletics|Broker|Computers|Deception|Engineer|Gun Combat|Medic|Pilot|Sensors|Streetwise|Tactics)\b|\btraining\b/i],
  ['advancement', /\bAdvancement|promotion|promoted|commission|rank\b/i],
  ['finance', /\bCredits?|Benefit roll|Cash|debt|bonus|reward|fine\b/i],
  ['survival', /\bSurvival|Mishap|disaster|hazard\b/i],
  ['unusual discovery', /\bSecret|Psion|Ancient|alien|artefact|Anomaly|Unusual Event\b/i],
];

function normalize(text) {
  return String(text || '')
    .replace(/[ﬁ]/g, 'fi')
    .replace(/[ﬂ]/g, 'fl')
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function sentenceCase(text) {
  const cleaned = String(text || '').trim();
  return cleaned ? `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}` : cleaned;
}

function uniq(items) {
  return [...new Set(items.filter(Boolean).map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean))];
}

function addEffect(effects, text) {
  const cleaned = normalize(text).replace(/\s+\./g, '.');
  if (cleaned && !effects.includes(cleaned)) effects.push(cleaned);
}

function cleanSkillName(raw) {
  return sentenceCase(String(raw)
    .replace(/^(?:Roll|Throw|roll|throw|either|or|and)\s+/i, '')
    .replace(/\s*\(any\)/gi, ' (any)')
    .replace(/\s+/g, ' ')
    .trim());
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

function splitSkillOptions(text) {
  return uniq(splitTopLevelList(text)
    .map((item) => cleanSkillName(item.replace(/\s+[01]\b.*$/i, '').replace(/^one level in\s+/i, '')))
    .filter((item) => new RegExp(`^(?:${SKILL_PATTERN})(?:\\s*\\([^)]*\\))?$`, 'i').test(item)));
}

function skillKey(skill) {
  return cleanSkillName(skill).toLowerCase();
}

function checkContext(text, match, skill) {
  const window = text
    .slice(Math.max(0, match.index - 90), Math.min(text.length, match.index + match[0].length + 90))
    .toLowerCase();
  if (/pilot/i.test(skill) && /\b(?:run|escape|evade|flee|break away)\b/i.test(window)) return 'break away';
  if (/persuade/i.test(skill) && /\b(?:treat|bargain|negotiate|talk)\b/i.test(window)) return 'negotiate terms';
  if (/\b(?:survive|survival)\b/.test(window)) return 'survive the danger';
  if (/\b(?:avoid|evade|escape|flee)\b/.test(window)) return 'avoid the threat';
  if (/\b(?:convince|persuade|bargain|negotiate)\b/.test(window)) return 'settle the matter';
  return null;
}

function extractCheckObjects(text) {
  const checks = [];
  const regex = new RegExp(`\\b((?:(?:${SKILL_PATTERN})(?:\\s*\\([^)]*\\))?)(?:\\s+or\\s+(?:(?:${SKILL_PATTERN})(?:\\s*\\([^)]*\\))?))*)\\s+(\\d{1,2})\\+`, 'gi');
  let match = regex.exec(text);
  while (match) {
    for (const skill of splitSkillOptions(match[1])) {
      checks.push({
        skill,
        target: Number.parseInt(match[2], 10),
        context: checkContext(text, match, skill),
      });
    }
    match = regex.exec(text);
  }
  const seen = new Set();
  return checks.filter((check) => {
    const key = `${check.skill}|${check.target}|${check.context ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function checkText(check) {
  const context = check.context ? ` to ${check.context}` : '';
  return `Roll ${check.skill} ${check.target}+${context}.`;
}

function extractChecks(text) {
  return extractCheckObjects(text).map(checkText);
}

function firstMatch(text, regex) {
  const match = text.match(regex);
  return match ? match[0] : null;
}

function characteristicLabel(raw) {
  const text = String(raw || '');
  const replacements = [
    ['Strength', 'Str'],
    ['Dexterity', 'Dex'],
    ['Endurance', 'End'],
    ['Intelligence', 'Int'],
    ['Education', 'Edu'],
    ['Social Standing', 'Soc'],
  ];
  let label = text.replace(/\byour\b/gi, '').replace(/\s+/g, ' ').trim();
  for (const [longName, shortName] of replacements) {
    label = label.replace(new RegExp(longName, 'gi'), shortName);
  }
  return label.replace(/\s*,\s*/g, ', ').replace(/\s+or\s+/gi, ' or ');
}

function numericAmount(raw) {
  if (/two/i.test(String(raw))) return 2;
  return Number.parseInt(raw, 10) || 1;
}

function extractMechanicalEffects(text, options = {}) {
  const t = normalize(text);
  const effects = [];
  const choiceSkillKeys = new Set();

  if (/roll twice on (?:the )?Injury table[^.]*for (?:them|him|her)[^.]*lower result|Contacts?, Allies or family members[^.]*Injury table/i.test(t)) addEffect(effects, 'Make two Injury table rolls for an associated NPC; apply the lower result.');
  else if (/roll twice on (?:the )?Injury table[^.]*lower result/i.test(t)) addEffect(effects, 'Make two Injury table rolls; apply the lower result.');
  else if (/roll twice on (?:the )?Injury table[^.]*higher result|roll two dice on (?:the )?Injury table[^.]*higher result/i.test(t)) addEffect(effects, 'Make two Injury table rolls; apply the higher result.');
  else if (/roll once on (?:the )?Injury table|roll on (?:the )?Injury table|you are injured|Severely injured|Injured/i.test(t)) addEffect(effects, 'Resolve an Injury table result.');

  if (/roll on (?:the )?mishap table/i.test(t)) addEffect(effects, 'Roll on the Mishap table.');
  if (/Life Events table|life event/i.test(t)) addEffect(effects, /Unusual Event/i.test(t) ? 'Resolve an Unusual Event.' : 'Resolve a life event.');
  if (/Wartime Events? table/i.test(t)) addEffect(effects, 'Resolve a Wartime Event.');
  if (/Naval Events? table/i.test(t)) addEffect(effects, 'Resolve a Naval Event.');

  const oneOf = t.match(/Gain one of ([^.]+?)(?:\.|, as well|, but|, and| or a Contact|$)/i)
    ?? t.match(/Gain either(?: of)? ([^.]+?)(?:\.|, as well|, but|, and|$)/i);
  if (oneOf) {
    const options = splitSkillOptions(oneOf[1]);
    for (const option of options) choiceSkillKeys.add(skillKey(option));
    if (options.length) addEffect(effects, `Choose one skill gain from: ${options.join(', ')}.`);
  }

  const oneLevel = t.match(/Gain one level (?:of|in)\s+([^.]+?)(?:\.|, as well|, but|, and| or a Contact|$)/i)
    ?? t.match(/increase ([^.]+?) by one level/i)
    ?? t.match(/gain a rank (?:in|of)\s+([^.]+?)(?:\.|, but|, and|, as| as | if |$)/i);
  if (oneLevel) {
    const options = splitSkillOptions(oneLevel[1]);
    if (options.length === 1) addEffect(effects, `Gain one level in ${options[0]}.`);
    else if (options.length > 1) addEffect(effects, `Choose one skill to increase by one level from: ${options.join(', ')}.`);
    else if (/any one skill|any skill/i.test(oneLevel[1])) addEffect(effects, 'Gain one level in any skill of your choice.');
  }

  const directSkill = new RegExp(`\\bGain\\s+((?:${SKILL_PATTERN})(?:\\s*\\([^)]*\\))?)\\s+([01])\\b`, 'gi');
  let skillMatch = directSkill.exec(t);
  while (skillMatch) {
    const skill = cleanSkillName(skillMatch[1]);
    if (!choiceSkillKeys.has(skillKey(skill))) addEffect(effects, `Gain ${skill} ${skillMatch[2]}.`);
    skillMatch = directSkill.exec(t);
  }
  for (const sentence of t.split(/\.\s*/)) {
    if (!/\bgain\b/i.test(sentence)) continue;
    const embeddedSkill = new RegExp(`\\b((?:${SKILL_PATTERN})(?:\\s*\\([^)]*\\))?)\\s+([01])\\b`, 'gi');
    let embeddedMatch = embeddedSkill.exec(sentence);
    while (embeddedMatch) {
      const skill = cleanSkillName(embeddedMatch[1]);
      if (!choiceSkillKeys.has(skillKey(skill))) addEffect(effects, `Gain ${skill} ${embeddedMatch[2]}.`);
      embeddedMatch = embeddedSkill.exec(sentence);
    }
  }

  const conditionalSkills = t.match(/\bgain\s+([^.]+?)\s+if you succeed/i);
  if (conditionalSkills) {
    const options = splitSkillOptions(conditionalSkills[1]);
    if (options.length === 1) addEffect(effects, `Gain ${options[0]}.`);
    else if (options.length > 1) addEffect(effects, `Choose one skill gain from: ${options.join(', ')}.`);
  }

  if (/any one skill|any skill of your choice/i.test(t)) addEffect(effects, 'Gain one level in any skill of your choice.');
  if (/Gain any extra skill|gain an extra skill/i.test(t)) addEffect(effects, 'Gain an extra skill.');

  const contacts = t.match(/\bgain\s+(1d[36]|\d+)\s+Contacts?/i);
  if (contacts) addEffect(effects, `Gain ${contacts[1]} Contacts.`);
  const allies = t.match(/\bgain\s+(1d[36]|\d+)\s+All(?:y|ies)/i);
  if (allies) addEffect(effects, `Gain ${allies[1]} Allies.`);
  const enemies = t.match(/\bgain\s+(1d[36]|\d+)\s+Enemies/i);
  if (enemies) addEffect(effects, `Gain ${enemies[1]} Enemies.`);
  const rivals = t.match(/\bgain\s+(1d3|1d6|\d+)\s+Rivals?/i);
  if (rivals) addEffect(effects, `Gain ${rivals[1]} Rivals.`);
  if (/\bgain (?:an |a )?Enemy\b|\bgain .+ as an Enemy\b|\bmake an Enemy\b/i.test(t)) addEffect(effects, 'Gain an Enemy.');
  if (/\bgain (?:an |a |a new )?Rival\b|\bgain .+ as a Rival\b/i.test(t)) addEffect(effects, 'Gain a Rival.');
  if (/\bgain (?:an |a |a new )?Ally\b|becomes an Ally|\bgain .+ as an Ally\b/i.test(t)) addEffect(effects, 'Gain an Ally.');
  if (/\bgain (?:a |a new )?Contact\b|gain .* as an? Contact/i.test(t)) addEffect(effects, 'Gain a Contact.');
  if (/\bPatron\b/i.test(t)) addEffect(effects, 'Gain a Patron.');

  if (/\bGain an? Addiction\b|\bdevelop .*addiction\b|drinking problem or addiction|reliance on .*drug|using .*drugs/i.test(t)) addEffect(effects, 'Gain an Addiction.');
  if (/\bGain (?:a )?Secret\b|\bchoose to gain a secret\b|\bdiscover .*secret\b|\bgain .*dark secret\b/i.test(t)) addEffect(effects, 'Gain a Secret.');
  if (/lose any Addictions|kick the habit/i.test(t)) addEffect(effects, 'Lose any Addictions.');

  const trauma = t.match(/(?:Gain|gain|suffer|Suffer|take|Take)\s+(1d3|\d+|one|two|a)\s+levels?\s+of\s+Psionic Trauma/i);
  if (trauma) addEffect(effects, `Gain ${trauma[1].replace(/^a$/i, '1').replace(/^one$/i, '1').replace(/^two$/i, '2')} levels of Psionic Trauma.`);
  if (/ignore the first level/i.test(t) && /Psionic Trauma/i.test(t)) addEffect(effects, 'Ignore the next level of Psionic Trauma gained.');
  if (/reduce it by 1|reduce (?:your )?Psionic Trauma by 1/i.test(t)) addEffect(effects, 'Reduce Psionic Trauma by 1.');
  if (/Lose 1d3 Psi Strength|reduce (?:your )?Psi Strength by 1|lose 1 Psi|Lose one Psionic Strength/i.test(t)) addEffect(effects, 'Lose Psi Strength.');
  const gainPsi = t.match(/Increase (?:your )?Psionic Strength by \+?(\d+)|Gain \+?(\d+) Psi(?:onic)? Strength/i);
  if (gainPsi) addEffect(effects, `Gain +${gainPsi[1] ?? gainPsi[2]} Psi Strength.`);
  if (/new Basic Talent|Basic Psionic Talent|Basic Psi Talent|train in a new Talent|Training in 1 Talent/i.test(t)) addEffect(effects, 'Gain a Basic Psionic Talent.');
  if (/New Advanced Talent|test for one Advanced Talent|Advanced Talent/i.test(t)) addEffect(effects, 'Gain or test for an Advanced Talent.');
  if (/[+-]\d\s*DM to (?:any one |an? |one )?(?:Basic Talent Power|power|Power|Talent)/i.test(t)) addEffect(effects, 'Record psionic Talent or Power DM modifier.');
  if (/Psi cost .*half|cost .*half/i.test(t)) addEffect(effects, 'Record one power with half Psi cost.');
  if (/becomes impotent|cannot use it/i.test(t) && /Psionic Powers?|Power/i.test(t)) addEffect(effects, 'Record one unusable psionic power.');

  const benefitDm = t.match(/\+([124])\s*DM to (?:any one |one of your |your |next )?(?:Cash )?Benefits? roll/i);
  if (benefitDm) addEffect(effects, `Apply +${benefitDm[1]} DM to next Benefit roll.`);
  const benefitPenalty = t.match(/[−-]([124])\s*DM (?:modifier )?(?:to|on|for|has) (?:any one |one of your |your |next )?(?:Cash )?Benefits? roll/i)
    ?? t.match(/Benefits? roll has a [−-]([124])\s*DM/i);
  if (benefitPenalty) addEffect(effects, `Apply -${benefitPenalty[1]} DM to next Benefit roll.`);
  const extraBenefits = t.match(/gain\s+(1d3|1d6|\d+)\s+extra Benefits? rolls?/i);
  if (extraBenefits) addEffect(effects, `Gain ${extraBenefits[1]} extra Benefit rolls.`);
  else if (/(?:extra|additional|another)(?: Cash)? Benefits? roll|additional roll on the Cash section/i.test(t)) addEffect(effects, 'Gain an extra Benefit roll.');
  const lostBenefits = t.match(/(?:lose|loses|lost) (one|two|\d+) Benefits? rolls?/i);
  if (lostBenefits) {
    const quantity = lostBenefits[1];
    addEffect(effects, `Lose ${quantity} Benefit roll${/^(?:one|1)$/i.test(quantity) ? '' : 's'}.`);
  }
  else if (/(?:lose|loses|lost) (?:one |a |the |your |this term.?s )?Benefits? roll|Lose one Bene/i.test(t)) addEffect(effects, 'Lose one Benefit roll.');
  if (/lose all Benefit rolls from this career/i.test(t)) addEffect(effects, 'Lose all Benefit rolls from this career.');
  if (/keep (?:your |the )?Benefit roll|retain this term.?s Benefit roll|may keep your benefit roll/i.test(t)) addEffect(effects, 'Keep this term\'s Benefit roll.');
  if (/does not cause you to leave|you do not have to leave|not ejected from this career|may stay with|may stay in|may continue (?:on|in|with) this career|you may continue/i.test(t)) addEffect(effects, 'May continue in this career.');

  const advancementDm = t.match(/\+([124])\s*DM to (?:your |an )?(?:next )?(?:Advancement|promotion)/i);
  if (advancementDm) addEffect(effects, `Add +${advancementDm[1]} DM to next Advancement check.`);
  if (/automatically promoted|automatic(?:ally)? promotion|gain a promotion|gain a rank(?!\s+(?:in|of)\b)/i.test(t)) addEffect(effects, 'Gain an automatic promotion.');
  if (/commission automatically|promotion or a commission automatically/i.test(t)) addEffect(effects, 'Gain an automatic commission.');

  const qualificationDm = t.match(/\+([24])\s*DM to (?:the |your )?(?:Qualification|Qualification|Qualif.?cation)/i);
  if (qualificationDm) addEffect(effects, `Add +${qualificationDm[1]} DM to next Qualification check.`);
  if (/must take the Draft/i.test(t)) addEffect(effects, 'You must take the Draft next term.');
  if (/may not re-enlist in\s+the\s+Scouts/i.test(t)) addEffect(effects, 'Block Scout re-enlistment after this term.');
  const autoQual = t.match(/automatically qualify for (?:the )?([A-Z][A-Za-z ]+?)(?:\s*\([^)]*\))? career next term/i);
  if (/automatically qualify for (?:a |the )?psion(?:ist)? career/i.test(t)) addEffect(effects, 'Set next-term automatic qualification for Psion.');
  else if (autoQual) addEffect(effects, `Set next-term automatic qualification for ${sentenceCase(autoQual[1])}.`);
  if (/take the Psionist\s+career next term|automatically .*Psion/i.test(t)) addEffect(effects, 'Take the Psion career next term without a Qualification roll.');

  const survivalPenalty = t.match(/[−-]([12])\s*DM to (?:your )?next Survival/i);
  if (survivalPenalty) addEffect(effects, `Apply -${survivalPenalty[1]} DM to next Survival check.`);
  const survivalBonus = t.match(/\+([124])\s*DM (?:on|to) (?:your )?next Survival/i);
  if (survivalBonus) addEffect(effects, `Apply +${survivalBonus[1]} DM to next Survival check.`);

  const reducePair = t.match(/reduce (?:your )?(Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|Str|Dex|End|Int|Edu|Soc)\s+and\s+(?:your )?(Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|Str|Dex|End|Int|Edu|Soc) by (one|1|two|2)/i);
  if (reducePair) addEffect(effects, `Reduce ${characteristicLabel(reducePair[1])} and ${characteristicLabel(reducePair[2])} by ${numericAmount(reducePair[3])}.`);
  const reduce = t.match(/Reduce (?:your )?(Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|your Intelligence or Social Standing|Strength, Dexterity or Endurance|Str|Dex|End|Int|Edu|Soc) by ([12]|one|two)/i);
  if (reduce) addEffect(effects, `Reduce ${characteristicLabel(reduce[1])} by ${numericAmount(reduce[2])}.`);
  const loseNamed = t.match(/Lose one point of (Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)|Lose 1 point of (Str|Dex|End|Int|Edu|Soc|Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)|Lose 1 (Str|Dex|End|Int|Edu|Soc)/i);
  if (loseNamed) addEffect(effects, `Lose 1 ${characteristicLabel(loseNamed[1] ?? loseNamed[2] ?? loseNamed[3])}.`);
  if (/lose [12] point[s]? from any physical characteristic/i.test(t)) {
    const amount = t.match(/lose ([12]) point[s]? from any physical characteristic/i)?.[1] ?? '1';
    addEffect(effects, `Lose ${amount} from a physical characteristic.`);
  }
  if (/gain one Social Standing|gain 1 Social Standing|gain Social Standing \+1|\+1 Social Standing|increase (?:your )?Social Standing by 1|raise (?:your )?Social Standing by 1|add \+1 to Social Standing/i.test(t)) addEffect(effects, 'Gain +1 Social Standing.');
  const gainNamed = firstMatch(t, /Gain one (Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)|Gain \+?1 (Str|Dex|End|Int|Edu|Soc)|Gain \+1 to (Str|Dex|End|Int|Edu|Soc|Strength|Dexterity|Endurance|Intelligence|Education|Social Standing)/i);
  if (gainNamed) addEffect(effects, sentenceCase(gainNamed) + '.');

  for (const credit of extractCreditEffects(t)) addEffect(effects, credit);

  if (/ship is destroyed|spacecraft is destroyed|your ship .* destroyed/i.test(t)) addEffect(effects, 'Mark the ship as destroyed.');
  if (/Ship Share/i.test(t)) addEffect(effects, 'Gain a Ship Share.');
  if (/Weapon benefits?|weapon benefit/i.test(t)) addEffect(effects, 'Gain a Weapon benefit.');
  if (/Armor benefits?|Armour benefits?|armor benefit|armour benefit/i.test(t)) addEffect(effects, 'Gain an Armour benefit.');
  if (/Scientific Equipment benefit|unusual piece of equipment|autonomous combat drone/i.test(t)) addEffect(effects, 'Gain a notable equipment award.');

  if (effects.length) return effects;
  return options.includeNone === false ? [] : ['No automatic state change.'];
}

function extractCreditEffects(text) {
  const effects = [];
  const patterns = [
    /\b(\d+d[36]\s*(?:x|\*)\s*(?:Cr\.?\s*)?[\d,]+)\s*Credits?\b/gi,
    /\b(\d+d[36]\s*(?:x|\*)\s*Cr\.?\s*[\d,]+)\b/gi,
    /\b(Cr\.?\s*[\d,]+)\b/gi,
    /\b([\d,]+\s*Credits?)\b/gi,
  ];
  for (const pattern of patterns) {
    let match = pattern.exec(text);
    while (match) {
      const before = text.slice(Math.max(0, match.index - 90), match.index);
      if (/\d+d[36]\s*(?:x|\*)\s*(?:Cr\.?\s*)?$/i.test(text.slice(Math.max(0, match.index - 20), match.index))) {
        match = pattern.exec(text);
        continue;
      }
      const sign = creditSign(before);
      if (sign) {
        const amount = match[1].replace(/^Cr\.?\s*/i, '').replace(/\s*Credits?$/i, '').replace(/\s+/g, ' ');
        effects.push(`${sign > 0 ? 'Gain' : 'Lose'} ${amount} Credits.`);
      }
      match = pattern.exec(text);
    }
  }
  return uniq(effects);
}

function creditSign(fragment) {
  if (/\b(?:pay|pays|paying|spend|spends|spending|fined?|fine|costs?|debt|lose|loses|lost|legal fees)\b/i.test(fragment)) return -1;
  if (/\b(?:gain|gains|earn|earns|receive|receives|received|paid|payment|bonus|reward|sell|sells|saves|save|nets|fills your pockets|making an extra)\b/i.test(fragment)) return 1;
  return 0;
}

function splitOutcomeMarkers(text) {
  const markers = [];
  const regex = /\b([1-6])\s*[:.)]\s+/g;
  let match = regex.exec(text);
  while (match) {
    markers.push({ value: Number.parseInt(match[1], 10), start: match.index, bodyStart: match.index + match[0].length });
    match = regex.exec(text);
  }
  if (markers.length < 2 || markers[0].value !== 1) return null;
  return markers.map((marker, index) => ({
    value: marker.value,
    text: text.slice(marker.bodyStart, markers[index + 1]?.start ?? text.length).trim(),
  }));
}

function extractClause(text, startPattern, stopPatterns) {
  const start = text.search(startPattern);
  if (start === -1) return null;
  const afterStart = text.slice(start).replace(startPattern, '');
  let end = afterStart.length;
  for (const stopPattern of stopPatterns) {
    const stop = afterStart.search(stopPattern);
    if (stop !== -1) end = Math.min(end, stop);
  }
  return afterStart.slice(0, end).trim();
}

function mergeEffects(...groups) {
  return uniq(groups.flat().filter((effect) => effect !== 'No automatic state change.'));
}

function buildEffects(sourceText) {
  const text = normalize(sourceText);
  const outcomes = splitOutcomeMarkers(text);
  const effects = {
    always: [],
    success: [],
    failure: [],
    accepted: [],
    refused: [],
    outcomes: [],
  };

  if (outcomes) {
    effects.outcomes = outcomes.map((outcome) => ({
      roll: outcome.value,
      effects: extractMechanicalEffects(outcome.text, { includeNone: false }),
    }));
    return effects;
  }

  const accept = extractClause(text, /(?:If you accept|Accept,? and|If you do so|If you choose to do so|If you wish),?\s+/i, [/If you refuse|Refuse,? and|Refuse and/i]);
  const refuse = extractClause(text, /(?:If you refuse|Refuse,? and|Refuse and),?\s+/i, [/If you accept|Accept,? and|If you do so|If you choose to do so|If you wish/i]);
  if (accept || refuse) {
    if (accept) effects.accepted = extractMechanicalEffects(accept, { includeNone: false });
    if (refuse) effects.refused = extractMechanicalEffects(refuse, { includeNone: false });
  }

  const success = extractClause(text, /If you succeed(?: at either check| the check)?[, ]+(?:then\s+)?/i, [/If you fail|If you refuse|Either way/i]);
  const fail = extractClause(text, /If you fail(?: the check)?[, ]+(?:then\s+)?/i, [/If you succeed|If you refuse|Either way/i]);
  if (success || fail) {
    if (fail) effects.failure = extractMechanicalEffects(fail, { includeNone: false });
    if (success) effects.success = extractMechanicalEffects(success, { includeNone: false });
  }

  const eitherWay = extractClause(text, /Either way,?\s+/i, []);
  if (eitherWay) effects.always = extractMechanicalEffects(eitherWay, { includeNone: false });

  const grouped = mergeEffects(effects.always, effects.success, effects.failure, effects.accepted, effects.refused);
  const direct = extractMechanicalEffects(text, { includeNone: false }).filter((effect) => !grouped.includes(effect));
  if (!grouped.length || direct.length) effects.always = mergeEffects(effects.always, direct);

  if (!mergeEffects(effects.always, effects.success, effects.failure, effects.accepted, effects.refused).length) {
    effects.always = ['No automatic state change.'];
  }

  return effects;
}

function buildRulesText(checks, effects) {
  const parts = checks.map(checkText);
  const hasBranches = effects.accepted.length
    || effects.refused.length
    || effects.failure.length
    || effects.success.length
    || effects.outcomes.length;

  if (effects.accepted.length) parts.push(`If you accept, ${effects.accepted.join(' ')}`);
  if (effects.refused.length) parts.push(`If you refuse, ${effects.refused.join(' ')}`);
  if (effects.failure.length) parts.push(`On failed check: ${effects.failure.join(' ')}`);
  if (effects.success.length) parts.push(`On successful check: ${effects.success.join(' ')}`);
  if (effects.outcomes.length) {
    for (const outcome of effects.outcomes) {
      parts.push(`${outcome.roll}: ${outcome.effects.length ? outcome.effects.join(' ') : 'No automatic state change.'}`);
    }
  }
  if (effects.always.length) parts.push(`${hasBranches ? 'Either way, ' : ''}${effects.always.join(' ')}`);

  return uniq(parts).join(' ') || 'No automatic state change.';
}

function allEffectText(effects) {
  return [
    ...effects.always,
    ...effects.success,
    ...effects.failure,
    ...effects.accepted,
    ...effects.refused,
    ...effects.outcomes.flatMap((outcome) => outcome.effects),
  ].join(' ');
}

function summaryFor(kind, sourceText, effects) {
  const text = normalize(sourceText);
  const tags = CATEGORY_RULES
    .filter(([, regex]) => regex.test(text))
    .map(([tag]) => tag);
  const mechanical = allEffectText(effects);
  if (/Mark the ship as destroyed/i.test(mechanical) && /Enemy/i.test(mechanical)) return 'Hostile ship encounter.';
  if (/Injury table|injur/i.test(mechanical)) return kind === 'mishaps' ? 'Severe service injury.' : 'Dangerous incident.';
  if (/Gain .*Enemy|Gain .*Rival/i.test(mechanical)) return 'Lasting personal conflict.';
  if (/Gain .*Ally|Gain .*Contact|Gain a Patron/i.test(mechanical)) return 'Useful relationship formed.';
  if (/Gain .*Credits|Lose .*Credits/i.test(mechanical)) return 'Financial turn.';
  if (/Promotion|Commission|Advancement/i.test(mechanical)) return 'Career advancement opportunity.';
  if (/Choose one skill|Gain .*Skill|Gain .* level|Gain [A-Z][A-Za-z -]+ [01]/i.test(mechanical)) return 'Professional development.';
  if (/Secret|Psion|Unusual Event/i.test(mechanical)) return 'Unusual discovery.';
  const incident = kind === 'mishaps' ? 'Mishap' : 'Career event';
  if (!tags.length) return `${incident} with situational consequences.`;
  if (tags.includes('relationship')) return 'Personal relationship change.';
  if (tags.includes('finance')) return 'Financial turn.';
  if (tags.includes('survival')) return 'Survival challenge.';
  return `${incident} involving ${tags.slice(0, 2).join(' and ')}.`;
}

function choiceOptionForCheck(check) {
  if (check.context === 'break away') return 'withdraw from the encounter';
  if (check.context === 'negotiate terms') return 'negotiate a settlement';
  if (check.context === 'survive the danger') return 'push through the hazard';
  if (check.context === 'avoid the threat') return 'avoid the threat';
  if (check.context === 'settle the matter') return 'settle the matter diplomatically';
  return `attempt a ${check.skill} solution`;
}

function extractChoices(sourceText, checks) {
  const text = normalize(sourceText);
  const choices = [];
  if (/(?:If you accept|Accept,? and|If you do so|If you choose to do so|If you wish)/i.test(text)) {
    choices.push({ option: 'accept the opportunity' });
  }
  if (/(?:If you refuse|Refuse,? and|Refuse and)/i.test(text)) {
    choices.push({ option: 'decline the opportunity' });
  }
  if (checks.length > 1 && /\b(?:either|or)\b/i.test(text)) {
    for (const check of checks) {
      choices.push({
        option: choiceOptionForCheck(check),
        check: { skill: check.skill, target: check.target },
      });
    }
  }
  return choices.filter((choice, index) =>
    choices.findIndex((other) => other.option === choice.option
      && other.check?.skill === choice.check?.skill
      && other.check?.target === choice.check?.target) === index
  );
}

function classifyStateChange(effect) {
  if (/No automatic state change/i.test(effect)) return { type: 'none', detail: effect };
  if (/Gain .*Enem/i.test(effect)) return { type: 'relationship', operation: 'add', target: 'enemy', detail: effect };
  if (/Gain .*Rival/i.test(effect)) return { type: 'relationship', operation: 'add', target: 'rival', detail: effect };
  if (/Gain .*All(?:y|ies)/i.test(effect)) return { type: 'relationship', operation: 'add', target: 'ally', detail: effect };
  if (/Gain .*Contact/i.test(effect)) return { type: 'relationship', operation: 'add', target: 'contact', detail: effect };
  if (/Gain a Patron/i.test(effect)) return { type: 'relationship', operation: 'add', target: 'patron', detail: effect };
  if (/Injury table/i.test(effect)) return { type: 'injury', operation: 'roll', detail: effect };
  if (/Gain .*Credits/i.test(effect)) return { type: 'credits', operation: 'add', detail: effect };
  if (/Lose .*Credits/i.test(effect)) return { type: 'credits', operation: 'subtract', detail: effect };
  if (/Benefit roll/i.test(effect)) return { type: 'benefitRoll', operation: /Lose|-/.test(effect) ? 'subtract' : 'add', detail: effect };
  if (/Advancement (?:roll|check)|Promotion|Commission/i.test(effect)) return { type: 'advancement', operation: 'modify', detail: effect };
  if (/Qualification (?:roll|check)|qualify|Draft|career next term|re-enlistment/i.test(effect)) return { type: 'careerEligibility', operation: 'modify', detail: effect };
  if (/continue in this career/i.test(effect)) return { type: 'careerProgression', operation: 'continue', detail: effect };
  if (/ship .*destroyed|Ship Share|Weapon benefit|Armou?r benefit|equipment award/i.test(effect)) return { type: 'asset', operation: 'modify', detail: effect };
  if (/Gain .*Addiction|Lose any Addictions/i.test(effect)) return { type: 'condition', operation: 'modify', target: 'addiction', detail: effect };
  if (/Psionic Trauma|Talent|Power|Psi Strength/i.test(effect)) return { type: 'psionics', operation: 'modify', detail: effect };
  if (/Gain .*Secret/i.test(effect)) return { type: 'secret', operation: 'add', detail: effect };
  if (/Choose one skill|Gain .*level|Gain [A-Z][A-Za-z -]+ [01]|Gain an extra skill/i.test(effect)) return { type: 'skill', operation: 'add', detail: effect };
  if (/Strength|Dexterity|Endurance|Intelligence|Education|Social Standing|Str|Dex|End|Int|Edu|Soc/i.test(effect)) return { type: 'characteristic', operation: /Reduce|Lose/i.test(effect) ? 'subtract' : 'add', detail: effect };
  return { type: 'note', detail: effect };
}

function buildStateChanges(effects) {
  return mergeEffects(
    effects.always,
    effects.success,
    effects.failure,
    effects.accepted,
    effects.refused,
    effects.outcomes.flatMap((outcome) => outcome.effects),
  ).map(classifyStateChange);
}

function flavorTextFor(kind, sourceText, checks, choices, effects, tags) {
  const text = normalize(sourceText);
  const mechanical = allEffectText(effects);
  if (/Mark the ship as destroyed/i.test(mechanical) && /Block Scout re-enlistment/i.test(mechanical)) {
    return 'A dangerous space confrontation forces a choice between breaking away and negotiating; failure costs the ship and closes off Scout re-enlistment.';
  }
  if (/Make two Injury table rolls; apply the lower result/i.test(mechanical)) {
    return 'The term ends in serious danger, but the injury roll is resolved using the less severe of two results.';
  }
  if (/Make two Injury table rolls; apply the higher result/i.test(mechanical)) {
    return 'The incident is especially harsh, so the injury roll uses the worse of two results.';
  }
  if (/Resolve an Injury table result/i.test(mechanical)) {
    return kind === 'mishaps'
      ? 'The mishap leaves the character hurt badly enough to require an injury result.'
      : 'A hazardous episode forces an injury result before the term continues.';
  }
  if (/Gain .*Enemy|Gain .*Rival/i.test(mechanical)) {
    return choices.length
      ? 'A contested situation offers a way through, but it can still leave someone opposed to the character.'
      : 'Conflict during the term leaves a persistent adversary in the character record.';
  }
  if (/Gain .*Ally|Gain .*Contact|Gain a Patron/i.test(mechanical)) {
    return 'The character makes a useful connection that can matter after the term ends.';
  }
  if (/Gain .*Credits|Lose .*Credits/i.test(mechanical)) {
    return 'The event changes the character\'s finances through a concrete gain or liability.';
  }
  if (/Promotion|Commission|Advancement/i.test(mechanical)) {
    return 'Notable service improves rank prospects or the next advancement check.';
  }
  if (/Choose one skill|Gain .*level|Gain [A-Z][A-Za-z -]+ [01]|Gain an extra skill/i.test(mechanical)) {
    return 'Experience from the incident turns into a concrete skill improvement.';
  }
  if (/Secret|Psion|Unusual Event/i.test(mechanical)) {
    return 'The character uncovers something unusual enough to alter future options.';
  }
  if (tags.includes('relationship')) {
    return 'A personal relationship changes during the term without an automatic rules adjustment.';
  }
  if (tags.includes('survival')) {
    return 'The term includes a dangerous complication that mainly exists for campaign context.';
  }
  if (/life event|Birth|Death|Relationship/i.test(text)) {
    return 'A personal milestone affects the character\'s story without a required mechanical change.';
  }
  return 'The incident adds career context and uses the listed mechanics for any concrete character changes.';
}

function tagsFor(sourceText) {
  const text = normalize(sourceText);
  return CATEGORY_RULES
    .filter(([, regex]) => regex.test(text))
    .map(([tag]) => tag);
}

function convertEntry(entry, kind) {
  const checks = extractCheckObjects(normalize(entry.text));
  const effects = buildEffects(entry.text);
  const tags = tagsFor(entry.text);
  return {
    roll: entry.roll,
    rollRange: { min: entry.roll, max: entry.roll },
    summary: summaryFor(kind, entry.text, effects),
    flavorText: flavorTextFor(kind, entry.text, checks, extractChoices(entry.text, checks), effects, tags),
    checks,
    choices: extractChoices(entry.text, checks),
    effects,
    stateChanges: buildStateChanges(effects),
    rulesText: buildRulesText(checks, effects),
    tags,
  };
}

function convertTable(table, kind) {
  if (!table) return null;
  return {
    roll: table.roll,
    entries: (table.entries ?? []).map((entry) => convertEntry(entry, kind)),
  };
}

const local = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const structured = {
  metadata: {
    kind: 'non-verbatim structured incident mechanics',
    generatedBy: 'app/scripts/generate_structured_incidents.mjs',
    counts: {
      careers: Object.keys(local.careers ?? {}).length,
      events: 0,
      mishaps: 0,
      lifeEvents: local.lifeEvents?.entries?.length ?? 0,
      wartimeEvents: local.wartimeEvents?.entries?.length ?? 0,
      navalEvents: local.navalEvents?.entries?.length ?? 0,
    },
  },
  lifeEvents: convertTable(local.lifeEvents, 'events'),
  wartimeEvents: convertTable(local.wartimeEvents, 'events'),
  navalEvents: convertTable(local.navalEvents, 'events'),
  careers: {},
};

for (const [career, tables] of Object.entries(local.careers ?? {})) {
  const events = convertTable(tables.events, 'events');
  const mishaps = convertTable(tables.mishaps, 'mishaps');
  structured.careers[career] = { events, mishaps };
  structured.metadata.counts.events += events?.entries?.length ?? 0;
  structured.metadata.counts.mishaps += mishaps?.entries?.length ?? 0;
}

fs.writeFileSync(outputPath, `${JSON.stringify(structured, null, 2)}\n`);
console.log(`Wrote ${outputPath}`);
