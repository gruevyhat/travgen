import { choice } from './helpers.js';
import { createRng, normalizeSeed } from './random.js';

// Standard ship type templates from Core Rules
const SHIP_TYPES = {
  'Scout/Courier': {
    hull: 100, jumpRating: 2, maneuverRating: 2, powerPlant: 'B',
    fuelCapacity: 40, bridge: 10, computer: 'Model/2',
    staterooms: 6, cargo: 3, hardpoints: 1,
    crewMin: 1, crewMax: 4,
    costMCr: 28.634,
    notes: 'Standard SDB/courier hull, often used by Scouts',
  },
  'Free Trader': {
    hull: 200, jumpRating: 1, maneuverRating: 1, powerPlant: 'A',
    fuelCapacity: 62, bridge: 20, computer: 'Model/1',
    staterooms: 9, cargo: 82, hardpoints: 2,
    crewMin: 4, crewMax: 9,
    costMCr: 37.08,
    notes: 'Type A, ubiquitous trading vessel throughout known space',
  },
  'Subsidized Merchant': {
    hull: 400, jumpRating: 1, maneuverRating: 1, powerPlant: 'B',
    fuelCapacity: 90, bridge: 20, computer: 'Model/1',
    staterooms: 13, cargo: 200, hardpoints: 4,
    crewMin: 5, crewMax: 13,
    costMCr: 58.056,
    notes: 'Type R, typically owned by shipping lines',
  },
  'Yacht': {
    hull: 200, jumpRating: 1, maneuverRating: 2, powerPlant: 'A',
    fuelCapacity: 66, bridge: 20, computer: 'Model/1',
    staterooms: 8, cargo: 22, hardpoints: 2,
    crewMin: 2, crewMax: 8,
    costMCr: 42.0,
    notes: 'Type Y, personal luxury vessel',
  },
};

const HULL_CONDITIONS = [
  'Good condition', 'Well-maintained', 'Some wear, but space-worthy',
  'Patched hull plating', 'Recently overhauled', 'Showing its age',
];

const WEAPON_CONFIGS = [
  'Single turret (pulse laser)', 'Double turret (beam laser × 2)',
  'Double turret (missile rack + sandcaster)', 'Triple turret (pulse laser × 3)',
  'Unarmed', 'Unarmed',
];

const SHIP_NAME_PREFIXES = [
  'ISS', 'MV', 'SV', 'CSV', 'RMS', 'MS', 'IAS',
];

const SHIP_NAMES = [
  'Ardent Wanderer', 'Iron Corsair', 'Far Horizon', 'Silver Dawn', 'Bold Venture',
  'Phantom Star', 'Distant Shore', 'Amber Road', 'Starfall', 'Perseverance',
  'Lucky Strike', 'Deep Current', 'Empty Quarter', 'Night Crossing', 'Swift Return',
  'Dust and Echoes', 'New Meridian', 'Open Road', 'Constant Star', 'Wayward Son',
];

function buildShip(rng, shipType, ownershipType) {
  const template = SHIP_TYPES[shipType];
  return {
    name: `${choice(rng, SHIP_NAME_PREFIXES)} ${choice(rng, SHIP_NAMES)}`,
    type: shipType,
    ownershipType,
    hull: template.hull,
    jumpRating: template.jumpRating,
    maneuverRating: template.maneuverRating,
    powerPlant: template.powerPlant,
    fuelCapacity: template.fuelCapacity,
    staterooms: template.staterooms,
    cargo: template.cargo,
    hardpoints: template.hardpoints,
    weapons: choice(rng, WEAPON_CONFIGS),
    condition: choice(rng, HULL_CONDITIONS),
    costMCr: template.costMCr,
    notes: template.notes,
  };
}

// Maps a benefit name to the ship type it grants.
const DIRECT_SHIP_BENEFIT = {
  'Scout Ship': 'Scout/Courier',
  'Free Trader': 'Free Trader',
  'Yacht': 'Yacht',
  "Ship's Boat": "Ship's Boat",
};

export function generateSpacecraft(rng, careerPath, benefits, equipment) {
  const shipShareBenefits = benefits.filter((b) => b.name?.startsWith('Ship Shares'));
  const totalShares = shipShareBenefits.reduce((sum, b) => {
    const match = b.name?.match(/\((\d+)\)/);
    return sum + (match ? Number.parseInt(match[1], 10) : 1);
  }, 0);

  const isScout = careerPath.some((p) => ['Scout', 'Scout Survey', 'Special Operations'].includes(p.career));
  const isMerchant = careerPath.some((p) => ['Merchant', 'Trader', 'Tramp Trader', 'Merchant Marine', 'Trade Broker'].includes(p.career));
  const isNoble = careerPath.some((p) => ['Nobility', 'Aristocrat'].includes(p.career));

  const result = [];

  // Generate a spacecraft for each unique direct-benefit ship grant.
  // A duplicate (same type rolled twice) upgrades the first to "owned outright".
  const seenTypes = new Map(); // type → index in result
  for (const b of benefits) {
    const shipType = DIRECT_SHIP_BENEFIT[b.name];
    if (!shipType) continue;
    if (seenTypes.has(shipType)) {
      result[seenTypes.get(shipType)].ownershipType = 'owned outright';
    } else {
      const ship = shipType === "Ship's Boat"
        ? generateShipsBoat(rng)
        : buildShip(rng, shipType, shipType === 'Scout/Courier' ? 'on loan from Scout Service' : (shipType === 'Yacht' ? 'owned' : 'owned (mortgaged)'));
      seenTypes.set(shipType, result.length);
      result.push(ship);
    }
  }

  // Also handle Ship's Boat granted via equipment (legacy side-channel).
  if (!seenTypes.has("Ship's Boat") && equipment.some((e) => e.name === "Ship's Boat")) {
    result.push(generateShipsBoat(rng));
    seenTypes.set("Ship's Boat", result.length - 1);
  }

  // Resolve ship shares.
  if (totalShares > 0) {
    let sharesType;
    let sharesOwnership;
    if (isNoble || totalShares >= 40) {
      sharesType = choice(rng, ['Yacht', 'Free Trader']);
      sharesOwnership = `${totalShares} ship shares invested`;
    } else if (isMerchant || totalShares >= 20) {
      sharesType = totalShares >= 30 ? 'Subsidized Merchant' : 'Free Trader';
      sharesOwnership = `${totalShares} ship shares — partial ownership`;
    } else if (totalShares >= 5) {
      sharesType = 'Free Trader';
      sharesOwnership = `${totalShares} ship shares — minor stake`;
    } else {
      sharesType = 'Free Trader';
      sharesOwnership = `${totalShares} ship share${totalShares > 1 ? 's' : ''} — fractional investment (not operational)`;
    }
    const existingIdx = seenTypes.get(sharesType);
    if (existingIdx !== undefined) {
      // Shares go into the existing direct-grant ship of the same type.
      result[existingIdx].ownershipType += ` · ${totalShares} ship shares invested`;
    } else {
      result.push(buildShip(rng, sharesType, sharesOwnership));
    }
  }

  // Scout career fallback: on detached duty with a loaner ship.
  if (result.length === 0 && isScout) {
    result.push(buildShip(rng, 'Scout/Courier', 'on loan from Scout Service'));
  }

  return result;
}

function generateShipsBoat(rng) {
  return {
    name: `${choice(rng, SHIP_NAME_PREFIXES)} ${choice(rng, SHIP_NAMES)}`,
    type: "Ship's Boat",
    ownershipType: 'owned',
    hull: 30,
    jumpRating: 0,
    maneuverRating: 2,
    powerPlant: 'A',
    fuelCapacity: 3,
    staterooms: 4,
    cargo: 7,
    hardpoints: 0,
    weapons: 'Unarmed',
    condition: choice(rng, HULL_CONDITIONS),
    costMCr: 9.724,
    notes: 'Small craft, atmospheric and orbital use',
  };
}

export const STANDALONE_SHIP_TYPES = [...Object.keys(SHIP_TYPES), "Ship's Boat"];

export function generateStandaloneSpaceship(options = {}) {
  const seed = normalizeSeed(options.seed);
  const rng = createRng(seed);

  if (options.type === "Ship's Boat") {
    return { seed, ...generateShipsBoat(rng) };
  }

  const types = Object.keys(SHIP_TYPES);
  const shipType = options.type && SHIP_TYPES[options.type] ? options.type : choice(rng, types);
  const template = SHIP_TYPES[shipType];
  const condition = choice(rng, HULL_CONDITIONS);
  const weapons = choice(rng, WEAPON_CONFIGS);
  const namePrefix = choice(rng, SHIP_NAME_PREFIXES);
  const shipName = choice(rng, SHIP_NAMES);

  return {
    seed,
    name: `${namePrefix} ${shipName}`,
    type: shipType,
    ownershipType: 'Independently owned',
    hull: template.hull,
    jumpRating: template.jumpRating,
    maneuverRating: template.maneuverRating,
    powerPlant: template.powerPlant,
    fuelCapacity: template.fuelCapacity,
    staterooms: template.staterooms,
    cargo: template.cargo,
    hardpoints: template.hardpoints,
    weapons,
    condition,
    costMCr: template.costMCr,
    notes: template.notes,
  };
}
