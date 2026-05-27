import { choice, sample } from './helpers.js';
import { createRng, normalizeSeed } from './random.js';

const PATRONS = [
  'Merchant Factor', 'Imperial Scout', 'Minor Noble', 'Corporate Executive',
  'Intelligence Operative', 'Retired Military Officer', 'Starport Administrator',
  'Planetary Governor', 'Crime Boss', 'Research Scientist', 'Religious Leader',
  'Privateer Captain', 'Diplomat', 'Journalist', 'Salvage Operator',
  'Ship Broker', 'Underworld Fixer', 'Imperial Bureaucrat',
];

const MISSIONS = [
  'retrieve a stolen artifact', 'deliver a sealed package', 'escort a VIP to safety',
  'investigate a disappearance', 'recover a derelict vessel', 'negotiate a trade agreement',
  'infiltrate a rival organization', 'survey an uncharted system', 'break someone out of custody',
  'prevent an assassination', 'smuggle contraband past customs', 'locate a missing person',
  'secure a piece of military hardware', 'establish contact with an alien faction',
  'transport a group of refugees', 'destroy sensitive evidence', 'plant false intelligence',
  'acquire a rare biological specimen', 'broker a peace between factions',
  'sabotage a competitor\'s operation',
];

const LOCATIONS = [
  'a backwater starport', 'a remote frontier outpost', 'a derelict orbital station',
  'a dense urban arcology', 'an asteroid mining colony', 'a high-tech research station',
  'a remote planetary wilderness', 'a corporate headquarters', 'a naval installation',
  'a prison facility', 'a religious compound', 'a black market bazaar',
  'a terraforming station', 'a diplomatic enclave', 'an alien ruin',
  'a gas giant refueling platform', 'a passenger liner', 'an underground bunker',
];

const ANTAGONISTS = [
  'Pirate crew', 'Corporate security forces', 'Imperial agents', 'Criminal syndicate',
  'Rival mercenary team', 'Corrupt local officials', 'Alien faction', 'Rogue AI system',
  'Religious extremists', 'Separatist militia', 'Bounty hunters', 'Navy patrol',
  'Mercantile guild enforcers', 'Psionic cult',
];

const COMPLICATIONS = [
  'The timeline is shorter than initially stated',
  'A trusted contact turns out to be working for the opposition',
  'The target location has been placed under lock-down',
  'Key equipment fails at a critical moment',
  'An unexpected third party has the same objective',
  'Local law enforcement becomes actively involved',
  'The patron\'s true motive becomes apparent mid-mission',
  'A team member has an undisclosed personal history with the antagonist',
  'The original objective turns out to be a decoy',
  'An environmental hazard disrupts the operation',
  'A civilian in the wrong place must be protected or evaded',
  'Communications are jammed at a critical moment',
  'The extraction route has been compromised',
  'Evidence surfaces that the patron is not who they claim to be',
  'Payment is contingent on a secondary condition not mentioned upfront',
];

const REWARDS = [
  'a cash payment on completion', 'free passage out of the system', 'a block of ship shares',
  'a political favor from a powerful figure', 'access to restricted equipment',
  'an intelligence dossier worth more than the fee', 'safe house credentials on three worlds',
  'naval clearance codes for a restricted zone', 'a forgiven debt or legal record',
  'title to a small property on an agricultural world',
];

const TWISTS = [
  'The patron is actually working against the stated client',
  'The objective already exists elsewhere — this one is a copy or a decoy',
  'One of the apparent antagonists is themselves a victim',
  'The real prize is concealed inside the stated one',
  'Someone on the team has been compromised before the job starts',
  'Completing the job will make a new, more dangerous enemy',
  'A previous job resurfaces as an obstacle',
  'The antagonist offers better terms than the patron',
  'The target is sentient and has its own agenda',
  'Success requires breaking a promise the team made elsewhere',
];

const LEAD_POINTS = [
  'Brokered clue', 'Sensor ghost', 'Encrypted handoff', 'Witness trail',
  'Forensic trace', 'Black market lead', 'Old survey note', 'Intercepted order',
];

const HAZARD_POINTS = [
  'Bad atmosphere pocket', 'Security sweep', 'Strike picket', 'Radiation shadow',
  'Quarantined concourse', 'Collapsed utility run', 'Local feud', 'Customs dragnet',
];

const OBJECTIVE_POINTS = [
  'Sealed vault', 'Hidden berth', 'Restricted lab', 'Silent warehouse',
  'Ancient chamber', 'Armored safehouse', 'Maintenance core', 'Records bunker',
];

const EXTRACTION_POINTS = [
  'Emergency pad', 'Quiet berth', 'Service elevator', 'Rooftop beacon',
  'Cargo lock', 'Survey skiff', 'Smuggler tunnel', 'Consular gate',
];

const VARIABLE_POINT_SPECS = [
  {
    id: 'access',
    kind: 'Access',
    stage: 1.7,
    x: [28, 44],
    y: [14, 84],
    labels: ['Badge checkpoint', 'Service crawlspace', 'Lift interchange', 'Old pressure door'],
    detail: () => 'A controlled threshold determines whether the crew arrives quietly or leaves a record.',
  },
  {
    id: 'hazard',
    kind: 'Hazard',
    stage: 2.6,
    x: [38, 58],
    y: [14, 84],
    labels: HAZARD_POINTS,
    detail: () => 'A local pressure point can delay the crew or expose their presence.',
  },
  {
    id: 'witness',
    kind: 'Contact',
    stage: 2.8,
    x: [40, 60],
    y: [14, 84],
    labels: ['Nervous witness', 'Dockside fixer', 'Sleepless dispatcher', 'Indebted clerk'],
    detail: (rng, adventure) => `Someone here knows where to start if the crew can explain why they need to ${adventure.mission}.`,
  },
  {
    id: 'secret',
    kind: 'Secret',
    stage: 3.4,
    x: [52, 70],
    y: [14, 84],
    labels: ['Hidden cache', 'Blind camera zone', 'Forgotten maintenance bay', 'False wall'],
    detail: () => 'This site can turn the mission if the crew spends time searching or asks the right question.',
  },
  {
    id: 'resource',
    kind: 'Resource',
    stage: 3.7,
    x: [52, 72],
    y: [14, 84],
    labels: ['Tool locker', 'Borrowed vehicle', 'Compromised terminal', 'Medical alcove'],
    detail: () => 'Useful support is available here, but taking it may alert someone or create a debt.',
  },
  {
    id: 'rival',
    kind: 'Rival',
    stage: 4.5,
    x: [66, 82],
    y: [14, 84],
    labels: ['Second crew', 'Uninvited negotiator', 'Local claimant', 'Quiet surveillance team'],
    detail: () => 'Another faction wants leverage over the same objective and may bargain before shooting.',
  },
  {
    id: 'timer',
    kind: 'Timer',
    stage: 5.1,
    x: [74, 88],
    y: [14, 84],
    labels: ['Patrol turnover', 'Launch window', 'Lockdown trigger', 'System purge'],
    detail: () => 'The situation changes here if the crew hesitates, makes noise, or misses the window.',
  },
];

const ROUTE_NOTES = [
  'needs forged access or fast talking',
  'is watched by bored but competent security',
  'passes through a crowd that can hide either side',
  'forces the crew to split attention between stealth and speed',
  'offers cover but poor communications',
  'has a time window before patrols return',
  'can be bought, but the price changes under pressure',
  'leaves evidence unless the crew takes extra time',
];

const ENTRY_ROUTE_LABELS = ['public approach', 'customs line', 'crew-only access', 'service approach'];
const GENERAL_ROUTE_LABELS = [
  'primary trail', 'back way', 'maintenance path', 'local shortcut',
  'crowded passage', 'quiet corridor', 'data trail', 'favor route',
];
const OPPOSITION_ROUTE_LABELS = ['enemy pressure', 'ambush line', 'surveillance path', 'contested access'];
const EXIT_ROUTE_LABELS = ['planned exit', 'abort path', 'hot pursuit route', 'clean getaway'];

const DANGEROUS_KINDS = new Set(['Hazard', 'Opposition', 'Rival', 'Timer']);

const BASE_POINT_SPECS = [
  {
    id: 'arrival',
    kind: 'Entry',
    stage: 0,
    x: [8, 15],
    y: [22, 78],
    label: (rng, adventure) => `Arrival: ${stripLeadingArticle(adventure.location)}`,
    detail: () => 'The crew reaches the operating area and learns who controls access.',
  },
  {
    id: 'contact',
    kind: 'Contact',
    stage: 1,
    x: [20, 32],
    y: [14, 84],
    label: (rng, adventure) => `${adventure.patron} cutout`,
    detail: () => 'A face-to-face handoff can confirm the brief, payment terms, and local rumors.',
  },
  {
    id: 'lead',
    kind: 'Lead',
    stage: 2.2,
    x: [34, 50],
    y: [14, 84],
    label: (rng) => choice(rng, LEAD_POINTS),
    detail: (rng, adventure) => `Evidence points toward where the crew can ${adventure.mission}.`,
  },
  {
    id: 'objective',
    kind: 'Objective',
    stage: 4.2,
    x: [62, 76],
    y: [14, 84],
    label: (rng) => choice(rng, OBJECTIVE_POINTS),
    detail: () => 'The mission target is here, with the opposition nearby or inbound.',
  },
  {
    id: 'opposition',
    kind: 'Opposition',
    stage: 5.2,
    x: [74, 88],
    y: [14, 84],
    label: (rng, adventure) => `${adventure.antagonist} presence`,
    detail: () => 'The main opposition controls people, cameras, weapons, or leverage in this area.',
  },
  {
    id: 'extraction',
    kind: 'Exit',
    stage: 6,
    x: [86, 94],
    y: [22, 78],
    label: (rng) => choice(rng, EXTRACTION_POINTS),
    detail: () => 'The cleanest way out once the objective or proof of success is secured.',
  },
];

export function generateAdventure(options = {}) {
  const seed = normalizeSeed(options.seed);
  const rng = createRng(seed);

  const patron = choice(rng, PATRONS);
  const mission = choice(rng, MISSIONS);
  const location = choice(rng, LOCATIONS);
  const antagonist = choice(rng, ANTAGONISTS);
  const complications = sample(rng, COMPLICATIONS, 2);
  const reward = choice(rng, REWARDS);
  const twist = choice(rng, TWISTS);

  const hook = `${patron} hires the crew to ${mission} at ${location}. ${antagonist} stand in the way.`;
  const pointcrawl = generatePointcrawl(rng, { patron, mission, location, antagonist });

  return {
    seed,
    patron,
    mission,
    location,
    antagonist,
    complications,
    reward,
    twist,
    hook,
    pointcrawl,
  };
}

function generatePointcrawl(rng, adventure) {
  const variableCount = 2 + Math.floor(rng() * 3);
  const specs = [...BASE_POINT_SPECS, ...sample(rng, VARIABLE_POINT_SPECS, variableCount)];
  const occupied = [];
  const nodes = specs
    .map((spec) => buildPointcrawlNode(rng, adventure, spec, occupied))
    .sort((a, b) => a.stage - b.stage || a.x - b.x)
    .map((node, index) => ({ ...node, number: index + 1 }));
  const routes = generatePointcrawlRoutes(rng, nodes);

  return {
    title: `${capitalize(stripLeadingArticle(adventure.location))} pointcrawl`,
    nodes,
    routes,
  };
}

function buildPointcrawlNode(rng, adventure, spec, occupied) {
  const point = placePoint(rng, spec, occupied);
  const label = spec.label ? spec.label(rng, adventure) : choice(rng, spec.labels);
  return {
    id: spec.id,
    kind: spec.kind,
    label,
    detail: spec.detail(rng, adventure),
    stage: spec.stage,
    x: point.x,
    y: point.y,
  };
}

function placePoint(rng, spec, occupied) {
  let point = null;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    point = {
      x: randomBetween(rng, spec.x[0], spec.x[1]),
      y: randomBetween(rng, spec.y[0], spec.y[1]),
    };
    if (occupied.every((other) => distance(point, other) >= 13)) break;
  }
  occupied.push(point);
  return point;
}

function generatePointcrawlRoutes(rng, nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const routes = [];
  const routeKeys = new Set();
  const addRoute = (from, to) => {
    const key = routeKey(from, to);
    if (from === to || routeKeys.has(key)) return;
    routeKeys.add(key);
    const fromNode = byId.get(from);
    const toNode = byId.get(to);
    const label = routeLabel(rng, fromNode, toNode);
    routes.push({
      from,
      to,
      label,
      risk: routeRisk(rng, fromNode, toNode),
      detail: `${capitalize(label)} ${choice(rng, ROUTE_NOTES)}.`,
    });
  };

  const mainPath = nodes
    .filter((node) => node.id !== 'opposition')
    .sort((a, b) => a.stage - b.stage || a.x - b.x);
  for (let index = 0; index < mainPath.length - 1; index += 1) {
    addRoute(mainPath[index].id, mainPath[index + 1].id);
  }
  addRoute('objective', 'opposition');

  const extraCandidates = [];
  for (let left = 0; left < nodes.length; left += 1) {
    for (let right = left + 1; right < nodes.length; right += 1) {
      const a = nodes[left];
      const b = nodes[right];
      const stageDelta = Math.abs(a.stage - b.stage);
      if (stageDelta < 0.8 || stageDelta > 3.3 || routeKeys.has(routeKey(a.id, b.id))) continue;
      extraCandidates.push([a.id, b.id]);
    }
  }

  const extraRouteCount = Math.min(extraCandidates.length, 2 + Math.floor(rng() * 3));
  for (const [from, to] of sample(rng, extraCandidates, extraRouteCount)) {
    addRoute(from, to);
  }

  return routes;
}

function routeLabel(rng, fromNode, toNode) {
  const kinds = new Set([fromNode.kind, toNode.kind]);
  if (kinds.has('Exit')) return choice(rng, EXIT_ROUTE_LABELS);
  if (kinds.has('Opposition')) return choice(rng, OPPOSITION_ROUTE_LABELS);
  if (kinds.has('Entry')) return choice(rng, ENTRY_ROUTE_LABELS);
  return choice(rng, GENERAL_ROUTE_LABELS);
}

function routeRisk(rng, fromNode, toNode) {
  if (DANGEROUS_KINDS.has(fromNode.kind) || DANGEROUS_KINDS.has(toNode.kind)) {
    return rng() < 0.72 ? 'High' : 'Moderate';
  }
  if (fromNode.kind === 'Entry' || toNode.kind === 'Entry' || fromNode.kind === 'Contact' || toNode.kind === 'Contact') {
    return rng() < 0.72 ? 'Low' : 'Moderate';
  }
  return rng() < 0.28 ? 'High' : 'Moderate';
}

function routeKey(from, to) {
  return [from, to].sort().join('|');
}

function randomBetween(rng, min, max) {
  return Math.round((min + rng() * (max - min)) * 10) / 10;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function stripLeadingArticle(text) {
  return String(text).replace(/^an?\s+/i, '');
}

function capitalize(text) {
  const value = String(text);
  return value.charAt(0).toUpperCase() + value.slice(1);
}
