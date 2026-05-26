import { useId } from 'react';

const PAPER = '#f4f1e9';
const INK = 'rgba(244,241,233,0.94)';
const MUTED_INK = 'rgba(244,241,233,0.58)';
const GRID = 'rgba(244,241,233,0.24)';
const ROOM_FILL = 'rgba(244,241,233,0.08)';
const CARGO_FILL = 'rgba(244,241,233,0.13)';
const FUEL_FILL = 'rgba(170,169,161,0.32)';
const ENGINE_FILL = 'rgba(8,10,10,0.72)';
const BAY_FILL = 'rgba(213,210,199,0.18)';
const FONT = '"Arial Narrow","Helvetica Neue",Arial,sans-serif';
const PLAN_FONT = '"SFMono-Regular",Consolas,monospace';

const STYLES = {
  bridge: { fill: ROOM_FILL, stroke: INK },
  cabin: { fill: ROOM_FILL, stroke: INK },
  cargo: { fill: CARGO_FILL, stroke: INK },
  fuel: { fill: FUEL_FILL, stroke: INK },
  engine: { fill: ENGINE_FILL, stroke: INK },
  lounge: { fill: '#e7e2d5', stroke: INK },
  bay: { fill: BAY_FILL, stroke: INK },
};

// Deckplans are deliberately original diagrams, but the visual grammar follows
// the Core Rulebook examples: stark black ink, square deck grid, grey fuel
// volumes, dense machinery marks, numbered compartments, and small inset decks.
// sections: [{x,y,w,h,path?,style,n,label?,grid?,kind?}]
// zones: background hull volumes such as fuel/vehicle bays
// engineBlocks: machinery texture clusters
// turretSlots: [{cx,cy,labelX?,labelY?}] - first N used based on ship.hardpoints
const LAYOUTS = {
  'Scout/Courier': {
    viewBox: '0 0 900 350',
    hullPath: 'M 360 24 L 464 62 L 524 300 L 472 324 L 248 324 L 196 300 L 256 62 Z',
    hullVariants: [
      'M 360 24 L 464 62 L 524 300 L 472 324 L 248 324 L 196 300 L 256 62 Z',
      'M 360 22 L 476 72 L 512 304 L 468 324 L 252 324 L 208 304 L 244 72 Z',
      'M 360 18 L 452 58 L 532 292 L 482 324 L 238 324 L 188 292 L 268 58 Z',
      'M 360 30 L 488 86 L 516 304 L 474 324 L 246 324 L 204 304 L 232 86 Z',
    ],
    legendX: 585,
    legendY: 82,
    grid: { x: 202, y: 34, w: 316, h: 282, cell: 18 },
    zones: [
      { path: 'M 228 164 L 286 164 L 286 306 L 238 306 L 204 286 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 254, ly: 238 },
      { path: 'M 492 164 L 434 164 L 434 306 L 482 306 L 516 286 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 466, ly: 238 },
      { x: 452, y: 112, w: 50, h: 70, style: STYLES.cargo, label: '9', subKind: 'cargo', grid: 18 },
    ],
    sections: [
      { x: 330, y: 42, w: 60, h: 28, style: STYLES.bridge, n: '1', label: 'Avionics' },
      { x: 304, y: 74, w: 112, h: 46, style: STYLES.bridge, n: '2', label: 'Bridge', grid: 18 },
      { x: 286, y: 128, w: 48, h: 40, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 386, y: 128, w: 48, h: 40, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 286, y: 174, w: 48, h: 40, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 386, y: 174, w: 48, h: 40, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 304, y: 222, w: 112, h: 34, style: STYLES.lounge, n: '5', label: 'Common Area', grid: 18 },
      { x: 296, y: 262, w: 128, h: 48, style: STYLES.engine, n: '6', label: 'Engineering' },
    ],
    engineBlocks: [
      { x: 304, y: 268, w: 26, h: 36 },
      { x: 348, y: 268, w: 26, h: 36 },
      { x: 390, y: 268, w: 26, h: 36 },
    ],
    surfaceLines: [
      'M 272 76 L 246 152',
      'M 448 76 L 474 152',
      'M 268 120 L 452 120',
      'M 242 292 L 478 292',
    ],
    turretSlots: [{ cx: 360, cy: 132, labelX: 536, labelY: 134 }],
    legend: [
      ['1', 'Avionics'],
      ['2', 'Bridge'],
      ['4', 'Staterooms'],
      ['5', 'Common Area'],
      ['6', 'Engineering'],
      ['9', 'Cargo Bay'],
      ['T', 'Dorsal Turret'],
    ],
  },
  'Free Trader': {
    viewBox: '0 0 940 365',
    hullPath: 'M 360 28 L 438 58 L 490 96 L 516 308 L 470 336 L 250 336 L 204 308 L 230 96 L 282 58 Z',
    hullVariants: [
      'M 360 28 L 438 58 L 490 96 L 516 308 L 470 336 L 250 336 L 204 308 L 230 96 L 282 58 Z',
      'M 360 30 L 452 66 L 500 112 L 506 300 L 466 332 L 254 332 L 214 300 L 220 112 L 268 66 Z',
      'M 360 24 L 426 54 L 476 88 L 528 300 L 486 336 L 234 336 L 192 300 L 244 88 L 294 54 Z',
      'M 360 36 L 456 76 L 482 118 L 526 286 L 472 338 L 248 338 L 194 286 L 238 118 L 264 76 Z',
    ],
    legendX: 690,
    legendY: 82,
    grid: { x: 214, y: 42, w: 292, h: 282, cell: 18 },
    zones: [
      { path: 'M 210 238 L 268 238 L 268 318 L 242 328 L 204 302 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 238, ly: 284 },
      { path: 'M 510 238 L 452 238 L 452 318 L 478 328 L 516 302 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 482, ly: 284 },
      { x: 286, y: 124, w: 148, h: 120, style: STYLES.cargo, label: 'CARGO BAY', subKind: 'cargo', grid: 18 },
    ],
    sections: [
      { x: 326, y: 46, w: 68, h: 24, style: STYLES.bridge, n: '1', label: 'Avionics' },
      { x: 300, y: 74, w: 120, h: 42, style: STYLES.bridge, n: '2', label: 'Bridge', grid: 18 },
      { x: 252, y: 124, w: 30, h: 34, style: STYLES.cabin, n: '3', label: "Ship's Locker" },
      { x: 438, y: 124, w: 30, h: 34, style: STYLES.cabin, n: '4', label: 'Air Lock' },
      { x: 252, y: 164, w: 30, h: 40, style: STYLES.cabin, n: '6', label: 'Crew Quarters' },
      { x: 438, y: 164, w: 30, h: 40, style: STYLES.cabin, n: '6', label: 'Crew Quarters' },
      { x: 286, y: 250, w: 148, h: 70, style: STYLES.engine, n: '7', label: 'Engineering' },
    ],
    insets: [
      {
        title: 'PASSENGER DECK',
        x: 535,
        y: 214,
        w: 128,
        h: 102,
        hullPath: 'M 558 216 L 640 216 L 662 238 L 662 314 L 536 314 L 536 238 Z',
        sections: [
          { x: 548, y: 228, w: 36, h: 32, style: STYLES.cabin, n: '9', label: 'Passenger Stateroom' },
          { x: 614, y: 228, w: 36, h: 32, style: STYLES.cabin, n: '9', label: 'Passenger Stateroom' },
          { x: 548, y: 268, w: 36, h: 32, style: STYLES.cabin, n: '9', label: 'Passenger Stateroom' },
          { x: 614, y: 268, w: 36, h: 32, style: STYLES.cabin, n: '9', label: 'Passenger Stateroom' },
          { x: 588, y: 230, w: 22, h: 70, style: STYLES.lounge, n: '10', label: 'Passenger Common Area', grid: 16 },
        ],
      },
    ],
    engineBlocks: [
      { x: 298, y: 262, w: 30, h: 48 },
      { x: 346, y: 262, w: 30, h: 48 },
      { x: 394, y: 262, w: 30, h: 48 },
    ],
    surfaceLines: [
      'M 282 58 L 258 112',
      'M 438 58 L 462 112',
      'M 238 96 L 482 96',
      'M 230 304 L 490 304',
    ],
    turretSlots: [
      { cx: 224, cy: 226, labelX: 122, labelY: 224 },
      { cx: 496, cy: 226, labelX: 520, labelY: 184 },
    ],
    legend: [
      ['1', 'Avionics'],
      ['2', 'Bridge'],
      ['3', "Ship's Locker"],
      ['4', 'Air Lock'],
      ['6', 'Crew Quarters'],
      ['7', 'Engineering'],
      ['9', 'Passenger Staterooms'],
      ['10', 'Passenger Common Area'],
    ],
  },
  'Subsidized Merchant': {
    viewBox: '0 0 980 390',
    legendX: 730,
    legendY: 82,
    hullPath: 'M 258 30 Q 358 30 358 104 L 450 312 Q 464 348 426 348 L 90 348 Q 52 348 66 312 L 158 104 Q 158 30 258 30 Z',
    hullVariants: [
      'M 258 30 Q 358 30 358 104 L 450 312 Q 464 348 426 348 L 90 348 Q 52 348 66 312 L 158 104 Q 158 30 258 30 Z',
      'M 258 28 Q 372 30 366 112 L 438 300 Q 482 346 426 348 L 90 348 Q 34 346 78 300 L 150 112 Q 144 30 258 28 Z',
      'M 258 34 Q 348 34 352 100 L 462 316 Q 468 348 424 348 L 92 348 Q 48 348 54 316 L 164 100 Q 168 34 258 34 Z',
      'M 258 26 Q 366 28 374 96 L 442 304 Q 474 348 424 348 L 92 348 Q 42 348 74 304 L 142 96 Q 150 28 258 26 Z',
    ],
    grid: { x: 78, y: 38, w: 360, h: 300, cell: 18 },
    zones: [
      { x: 174, y: 60, w: 166, h: 214, style: STYLES.cargo, label: 'MAIN CARGO BAY', subKind: 'cargo', grid: 18 },
      { path: 'M 74 256 L 154 256 L 154 338 L 92 338 L 64 314 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 118, ly: 310 },
      { path: 'M 442 256 L 362 256 L 362 338 L 424 338 L 452 314 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 398, ly: 310 },
      { x: 182, y: 286, w: 152, h: 52, style: STYLES.cargo, label: 'AFT CARGO', grid: 18 },
    ],
    sections: [
      { x: 208, y: 48, w: 100, h: 46, style: STYLES.bridge, n: '1', label: 'Bridge', grid: 18 },
      { x: 154, y: 282, w: 24, h: 28, style: STYLES.cabin, n: '9', label: 'Engine Room' },
      { x: 338, y: 282, w: 24, h: 28, style: STYLES.cabin, n: '9', label: 'Engine Room' },
      { x: 140, y: 314, w: 42, h: 24, style: STYLES.cabin, n: '11', label: 'Landing Strut Access' },
      { x: 334, y: 314, w: 42, h: 24, style: STYLES.cabin, n: '11', label: 'Landing Strut Access' },
    ],
    insets: [
      {
        title: 'CREW / PASSENGER DECK',
        x: 560,
        y: 62,
        w: 132,
        h: 256,
        hullPath: 'M 626 62 Q 692 62 692 118 L 692 318 L 560 318 L 560 118 Q 560 62 626 62 Z',
        sections: [
          { x: 606, y: 78, w: 40, h: 34, style: STYLES.bridge, n: '1', label: 'Bridge', grid: 16 },
          { x: 574, y: 118, w: 30, h: 34, style: STYLES.cabin, n: '2', label: "Ship's Locker" },
          { x: 648, y: 118, w: 30, h: 34, style: STYLES.cabin, n: '2', label: "Ship's Locker" },
          { x: 574, y: 160, w: 30, h: 34, style: STYLES.cabin, n: '3', label: 'Crew Quarters' },
          { x: 648, y: 160, w: 30, h: 34, style: STYLES.cabin, n: '3', label: 'Crew Quarters' },
          { x: 574, y: 202, w: 30, h: 34, style: STYLES.cabin, n: '6', label: 'Passenger Stateroom' },
          { x: 648, y: 202, w: 30, h: 34, style: STYLES.cabin, n: '6', label: 'Passenger Stateroom' },
          { x: 606, y: 244, w: 40, h: 42, style: STYLES.lounge, n: '5', label: 'Passenger Common Area', grid: 16 },
          { x: 606, y: 292, w: 40, h: 18, style: STYLES.bay, n: '8', label: 'Boarding Area' },
        ],
      },
    ],
    engineBlocks: [
      { x: 92, y: 272, w: 56, h: 54 },
      { x: 368, y: 272, w: 56, h: 54 },
      { x: 202, y: 306, w: 30, h: 32 },
      { x: 284, y: 306, w: 30, h: 32 },
    ],
    surfaceLines: [
      'M 158 104 L 358 104',
      'M 132 164 L 384 164',
      'M 100 256 L 416 256',
      'M 90 338 L 426 338',
    ],
    turretSlots: [
      { cx: 154, cy: 246, labelX: 60, labelY: 228 },
      { cx: 362, cy: 246, labelX: 450, labelY: 228 },
      { cx: 256, cy: 42, labelX: 470, labelY: 72 },
      { cx: 256, cy: 344, labelX: 470, labelY: 344 },
    ],
    legend: [
      ['1', 'Bridge'],
      ['2', "Ship's Locker"],
      ['3', 'Crew Quarters'],
      ['5', 'Passenger Common Area'],
      ['6', 'Passenger Staterooms'],
      ['8', 'Boarding Area'],
      ['9', 'Engineering'],
      ['11', 'Landing Strut Access'],
    ],
  },
  'Yacht': {
    viewBox: '0 0 900 360',
    legendX: 610,
    legendY: 86,
    hullPath: 'M 360 30 C 466 30 544 90 544 180 C 544 270 466 330 360 330 C 254 330 176 270 176 180 C 176 90 254 30 360 30 Z',
    hullVariants: [
      'M 360 30 C 466 30 544 90 544 180 C 544 270 466 330 360 330 C 254 330 176 270 176 180 C 176 90 254 30 360 30 Z',
      'M 360 34 C 486 36 536 92 532 180 C 536 268 486 324 360 326 C 234 324 184 268 188 180 C 184 92 234 36 360 34 Z',
      'M 360 26 C 452 26 552 86 552 180 C 552 274 452 334 360 334 C 268 334 168 274 168 180 C 168 86 268 26 360 26 Z',
      'M 360 34 C 478 42 530 104 548 180 C 530 256 478 318 360 326 C 242 318 190 256 172 180 C 190 104 242 42 360 34 Z',
    ],
    grid: { x: 190, y: 44, w: 340, h: 276, cell: 18 },
    zones: [
      { path: 'M 204 218 C 230 282 280 314 338 324 L 306 250 L 242 230 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 276, ly: 284 },
      { path: 'M 516 218 C 490 282 440 314 382 324 L 414 250 L 478 230 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 444, ly: 284 },
      { x: 322, y: 92, w: 76, h: 58, style: STYLES.lounge, label: '5', grid: 18 },
      { x: 306, y: 160, w: 108, h: 62, style: STYLES.lounge, label: 'OWNER SUITE', grid: 18 },
      { x: 322, y: 234, w: 76, h: 50, style: STYLES.cargo, label: 'CARGO', subKind: 'cargo', grid: 18 },
    ],
    sections: [
      { x: 318, y: 48, w: 84, h: 34, style: STYLES.bridge, n: '1', label: 'Bridge', grid: 18 },
      { x: 238, y: 106, w: 42, h: 36, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 440, y: 106, w: 42, h: 36, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 232, y: 156, w: 46, h: 38, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 442, y: 156, w: 46, h: 38, style: STYLES.cabin, n: '4', label: 'Stateroom' },
      { x: 248, y: 206, w: 42, h: 34, style: STYLES.cabin, n: '6', label: 'Steward / Service' },
      { x: 430, y: 206, w: 42, h: 34, style: STYLES.cabin, n: '6', label: 'Steward / Service' },
      { x: 306, y: 292, w: 108, h: 28, style: STYLES.engine, n: '8', label: 'Engineering' },
    ],
    engineBlocks: [
      { x: 314, y: 296, w: 34, h: 20 },
      { x: 372, y: 296, w: 34, h: 20 },
    ],
    surfaceLines: [
      'M 264 70 C 320 96 400 96 456 70',
      'M 216 180 L 504 180',
      'M 262 290 C 318 258 402 258 458 290',
      'M 232 116 C 286 58 434 58 488 116',
    ],
    turretSlots: [
      { cx: 214, cy: 184, labelX: 96, labelY: 174 },
      { cx: 506, cy: 184, labelX: 596, labelY: 174 },
    ],
    legend: [
      ['1', 'Bridge'],
      ['4', 'Luxury Staterooms'],
      ['5', 'Reception Lounge'],
      ['6', 'Service Spaces'],
      ['8', 'Engineering'],
      ['C', 'Cargo Bay'],
    ],
  },
  "Ship's Boat": {
    viewBox: '0 0 820 250',
    legendX: 590,
    legendY: 78,
    hullPath: 'M 92 126 C 92 72 130 42 190 42 L 442 42 C 502 42 548 78 548 126 C 548 174 502 208 442 208 L 190 208 C 130 208 92 180 92 126 Z',
    hullVariants: [
      'M 92 126 C 92 72 130 42 190 42 L 442 42 C 502 42 548 78 548 126 C 548 174 502 208 442 208 L 190 208 C 130 208 92 180 92 126 Z',
      'M 84 126 C 84 78 136 48 206 48 L 430 48 C 500 48 558 82 558 126 C 558 170 500 202 430 202 L 206 202 C 136 202 84 174 84 126 Z',
      'M 102 126 C 102 68 154 36 236 38 L 426 44 C 500 48 542 84 542 126 C 542 168 500 204 426 208 L 236 214 C 154 216 102 184 102 126 Z',
      'M 88 126 C 88 84 126 54 178 44 L 458 44 C 512 56 552 88 552 126 C 552 164 512 196 458 208 L 178 208 C 126 198 88 168 88 126 Z',
    ],
    grid: { x: 110, y: 54, w: 420, h: 144, cell: 18 },
    zones: [
      { x: 176, y: 82, w: 74, h: 86, style: STYLES.bridge, label: 'COCKPIT', grid: 18 },
      { x: 270, y: 74, w: 126, h: 102, style: STYLES.cargo, label: 'CARGO', subKind: 'cargo', grid: 18 },
      { path: 'M 408 60 L 492 60 C 522 72 536 96 536 126 C 536 156 522 180 492 194 L 408 194 Z', style: STYLES.engine, label: 'DRIVES', subKind: 'drives', lx: 456, ly: 126 },
      { path: 'M 104 126 C 104 92 130 70 164 62 L 164 190 C 130 182 104 160 104 126 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 136, ly: 126 },
    ],
    sections: [
      { x: 178, y: 176, w: 72, h: 20, style: STYLES.cabin, n: '2', label: 'Crew Stations' },
      { x: 270, y: 180, w: 126, h: 16, style: STYLES.bay, n: '3', label: 'Load Ramp' },
    ],
    engineBlocks: [
      { x: 426, y: 74, w: 30, h: 104 },
      { x: 470, y: 74, w: 30, h: 104 },
    ],
    surfaceLines: [
      'M 184 42 L 184 208',
      'M 256 54 L 256 198',
      'M 404 54 L 404 198',
      'M 124 88 C 210 62 430 62 516 88',
      'M 124 164 C 210 190 430 190 516 164',
    ],
    turretSlots: [],
    legend: [
      ['1', 'Cockpit'],
      ['2', 'Crew Stations'],
      ['3', 'Load Ramp'],
      ['C', 'Cargo Bay'],
      ['D', 'Maneuver Drive'],
    ],
  },
};

// Pure export - used in tests to verify layout data without rendering.
export function getSchematicLayout(ship) {
  return LAYOUTS[ship?.type] ?? null;
}

function parseViewBox(viewBox) {
  const [x, y, w, h] = viewBox.split(/\s+/).map(Number);
  return { x, y, w, h };
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash += hash << 13;
  hash ^= hash >>> 7;
  hash += hash << 3;
  hash ^= hash >>> 17;
  hash += hash << 5;
  return hash >>> 0;
}

function variantIndex(ship, count) {
  if (count <= 1) return 0;
  return hashString(shipIdentity(ship)) % count;
}

function shipIdentity(ship) {
  return [
    ship?.type ?? '',
    ship?.seed ?? '',
    ship?.name ?? '',
    ship?.condition ?? '',
    ship?.ownershipType ?? '',
  ].join('|');
}

function seededIndex(ship, salt, count) {
  if (count <= 1) return 0;
  return hashString(`${shipIdentity(ship)}|${salt}`) % count;
}

function snap(value) {
  const rounded = Math.round(value * 2) / 2;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function shipHullPath(layout, ship) {
  const variants = layout.hullVariants ?? [layout.hullPath];
  return variants[variantIndex(ship, variants.length)];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const DEFAULT_STATEROOMS = {
  'Scout/Courier': 6,
  'Free Trader': 9,
  'Subsidized Merchant': 13,
  Yacht: 8,
  "Ship's Boat": 4,
};

const DEFAULT_CARGO = {
  'Scout/Courier': 3,
  'Free Trader': 82,
  'Subsidized Merchant': 200,
  Yacht: 22,
  "Ship's Boat": 7,
};

const DEFAULT_FUEL = {
  'Scout/Courier': 40,
  'Free Trader': 62,
  'Subsidized Merchant': 90,
  Yacht: 66,
  "Ship's Boat": 3,
};

function numericStat(ship, key, fallbackByType) {
  const value = Number(ship?.[key]);
  if (Number.isFinite(value) && value >= 0) return value;
  return fallbackByType[ship?.type] ?? 0;
}

function stateroomCount(ship) {
  return Math.round(numericStat(ship, 'staterooms', DEFAULT_STATEROOMS));
}

function cargoTons(ship) {
  return numericStat(ship, 'cargo', DEFAULT_CARGO);
}

function fuelTons(ship) {
  return numericStat(ship, 'fuelCapacity', DEFAULT_FUEL);
}

function rect({ x, y, w, h, style, n, label, grid, role, subKind }) {
  return { x: snap(x), y: snap(y), w: snap(w), h: snap(h), style, n, label, grid, role, subKind };
}

function pathZone({ path, style, label, subKind, lx, ly }) {
  return { path, style, label, subKind, lx, ly };
}

function cargoSize(ship, baseline, baseW, baseH, minW, maxW, minH, maxH) {
  const factor = Math.sqrt(clamp(cargoTons(ship) / baseline, 0.45, 1.4));
  return {
    w: snap(clamp(baseW * factor, minW, maxW)),
    h: snap(clamp(baseH * factor, minH, maxH)),
  };
}

function pairedCabins(count, {
  leftX,
  rightX,
  startY,
  roomW,
  roomH,
  rowGap,
  n,
  label,
  rightFirst = false,
}) {
  const rooms = [];
  for (let index = 0; index < count; index++) {
    const row = Math.floor(index / 2);
    const right = index % 2 === (rightFirst ? 0 : 1);
    rooms.push(rect({
      x: right ? rightX : leftX,
      y: startY + row * (roomH + rowGap),
      w: roomW,
      h: roomH,
      style: STYLES.cabin,
      n,
      label,
      role: 'stateroom',
    }));
  }
  return rooms;
}

function cabinGrid(count, {
  x,
  y,
  cols,
  roomW,
  roomH,
  colGap,
  rowGap,
  n,
  label,
  role = 'stateroom',
  keyFor,
  labelForRoom,
}) {
  const rooms = [];
  for (let index = 0; index < count; index++) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    rooms.push(rect({
      x: x + col * (roomW + colGap),
      y: y + row * (roomH + rowGap),
      w: roomW,
      h: roomH,
      style: STYLES.cabin,
      n: keyFor ? keyFor(index) : n,
      label: labelForRoom ? labelForRoom(index) : label,
      role,
    }));
  }
  return rooms;
}

function machineryBlocks(section, count = 3) {
  const gap = 14;
  const blockW = (section.w - gap * (count + 1)) / count;
  return Array.from({ length: count }, (_, index) => ({
    x: snap(section.x + gap + index * (blockW + gap)),
    y: snap(section.y + 10),
    w: snap(blockW),
    h: snap(Math.max(14, section.h - 20)),
  }));
}

function buildPassengerInset(ship, count, variant) {
  if (count <= 0) return [];
  const x = variant === 2 ? 528 : 535;
  const y = variant === 1 ? 202 : 214;
  const w = count > 6 ? 148 : 128;
  const h = count > 4 ? 118 : 102;
  const cols = count > 6 ? 3 : 2;
  const roomW = count > 6 ? 30 : 36;
  const roomH = count > 4 ? 20 : 28;
  const colGap = count > 6 ? 8 : 30;
  const rowGap = count > 4 ? 6 : 8;
  const totalW = cols * roomW + (cols - 1) * colGap;
  const startX = x + (w - totalW) / 2;
  const startY = y + 12;
  const lounge = count > 4
    ? rect({ x: x + w / 2 - 18, y: y + h - 26, w: 36, h: 18, style: STYLES.lounge, n: '10', label: 'Passenger Common Area', grid: 16 })
    : rect({ x: x + w / 2 - 11, y: y + 28, w: 22, h: 64, style: STYLES.lounge, n: '10', label: 'Passenger Common Area', grid: 16 });
  return [{
    title: 'PASSENGER DECK',
    x,
    y,
    w,
    h,
    hullPath: `M ${x + 22} ${y + 2} L ${x + w - 22} ${y + 2} L ${x + w} ${y + 24} L ${x + w} ${y + h} L ${x} ${y + h} L ${x} ${y + 24} Z`,
    sections: [
      ...cabinGrid(count, {
        x: startX,
        y: startY,
        cols,
        roomW,
        roomH,
        colGap,
        rowGap,
        n: '9',
        label: 'Passenger Stateroom',
      }),
      lounge,
    ],
  }];
}

function buildMerchantInset(ship, variant) {
  const count = stateroomCount(ship);
  const x = variant === 1 ? 548 : 556;
  const y = 58;
  const w = 158;
  const h = 274;
  const crewCount = Math.min(5, count);
  return [{
    title: 'CREW / PASSENGER DECK',
    x,
    y,
    w,
    h,
    hullPath: `M ${x + w / 2} ${y} Q ${x + w} ${y} ${x + w} ${y + 60} L ${x + w} ${y + h} L ${x} ${y + h} L ${x} ${y + 60} Q ${x} ${y} ${x + w / 2} ${y} Z`,
    sections: [
      rect({ x: x + 58, y: y + 18, w: 42, h: 28, style: STYLES.bridge, n: '1', label: 'Bridge', grid: 16 }),
      rect({ x: x + 18, y: y + 56, w: 34, h: 24, style: STYLES.cabin, n: '2', label: "Ship's Locker" }),
      rect({ x: x + w - 52, y: y + 56, w: 34, h: 24, style: STYLES.cabin, n: '2', label: "Ship's Locker" }),
      ...cabinGrid(count, {
        x: x + 24,
        y: y + 86,
        cols: 2,
        roomW: 34,
        roomH: 18,
        colGap: 42,
        rowGap: 4,
        n: '6',
        label: 'Passenger Stateroom',
        keyFor: (index) => (index < crewCount ? '3' : '6'),
        labelForRoom: (index) => (index < crewCount ? 'Crew Quarters' : 'Passenger Stateroom'),
      }),
      rect({ x: x + 54, y: y + h - 28, w: 50, h: 18, style: STYLES.bay, n: '8', label: 'Boarding Area' }),
    ],
  }];
}

function buildScoutInterior(layout, ship) {
  const variant = seededIndex(ship, 'scout-interior', 3);
  const count = stateroomCount(ship);
  const cargo = cargoSize(ship, 3, 46, 48, 34, 58, 32, 58);
  const cargoX = variant === 1 ? 222 : 452;
  const cargoY = 96;
  const engine = rect({ x: 296, y: 278, w: 128, h: 34, style: STYLES.engine, n: '6', label: 'Engineering' });
  const cabinStart = variant === 2 ? 120 : 126;
  const cabins = pairedCabins(count, {
    leftX: variant === 1 ? 300 : 304,
    rightX: variant === 1 ? 376 : 374,
    startY: cabinStart,
    roomW: variant === 1 ? 42 : 40,
    roomH: 32,
    rowGap: 8,
    n: '4',
    label: 'Stateroom',
    rightFirst: variant === 2,
  });
  return {
    zones: [
      pathZone({ path: 'M 228 164 L 286 164 L 286 306 L 238 306 L 204 286 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 254, ly: 238 }),
      pathZone({ path: 'M 492 164 L 434 164 L 434 306 L 482 306 L 516 286 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 466, ly: 238 }),
      rect({ x: cargoX, y: cargoY, w: cargo.w, h: cargo.h, style: STYLES.cargo, label: '9', subKind: 'cargo', grid: 18 }),
    ],
    sections: [
      rect({ x: 330, y: 42, w: 60, h: 28, style: STYLES.bridge, n: '1', label: 'Avionics' }),
      rect({ x: variant === 2 ? 292 : 304, y: 74, w: variant === 2 ? 136 : 112, h: 40, style: STYLES.bridge, n: '2', label: 'Bridge', grid: 18 }),
      ...cabins,
      rect({ x: variant === 1 ? 318 : 304, y: 246, w: variant === 1 ? 84 : 112, h: 26, style: STYLES.lounge, n: '5', label: 'Common Area', grid: 18 }),
      engine,
    ],
    engineBlocks: machineryBlocks(engine, 3),
    surfaceLines: variant === 1
      ? ['M 256 72 L 238 156', 'M 464 72 L 482 156', 'M 292 116 L 428 116', 'M 250 292 L 470 292']
      : layout.surfaceLines,
    insets: [],
  };
}

function buildFreeTraderInterior(layout, ship) {
  const variant = seededIndex(ship, 'free-trader-interior', 3);
  const count = stateroomCount(ship);
  const crewCount = Math.min(count, 4);
  const passengerCount = Math.max(0, count - crewCount);
  const cargo = cargoSize(ship, 82, variant === 2 ? 126 : 148, variant === 1 ? 92 : 112, 96, 178, 70, 120);
  const cargoX = 360 - cargo.w / 2;
  const cargoY = variant === 1 ? 150 : 126;
  const engine = rect({ x: variant === 2 ? 292 : 286, y: 256, w: variant === 2 ? 136 : 148, h: 62, style: STYLES.engine, n: '7', label: 'Engineering' });
  const cabins = pairedCabins(crewCount, {
    leftX: variant === 1 ? 246 : 252,
    rightX: variant === 1 ? 444 : 438,
    startY: 156,
    roomW: variant === 1 ? 32 : 30,
    roomH: 34,
    rowGap: variant === 2 ? 8 : 6,
    n: '6',
    label: 'Crew Quarters',
    rightFirst: variant === 1,
  });
  return {
    zones: [
      pathZone({ path: 'M 210 238 L 268 238 L 268 318 L 242 328 L 204 302 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 238, ly: 284 }),
      pathZone({ path: 'M 510 238 L 452 238 L 452 318 L 478 328 L 516 302 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 482, ly: 284 }),
      rect({ x: cargoX, y: cargoY, w: cargo.w, h: cargo.h, style: STYLES.cargo, label: 'CARGO BAY', subKind: 'cargo', grid: 18 }),
    ],
    sections: [
      rect({ x: 326, y: 46, w: 68, h: 24, style: STYLES.bridge, n: '1', label: 'Avionics' }),
      rect({ x: variant === 2 ? 288 : 300, y: 74, w: variant === 2 ? 144 : 120, h: 42, style: STYLES.bridge, n: '2', label: 'Bridge', grid: 18 }),
      rect({ x: 252, y: 116, w: 30, h: 34, style: STYLES.cabin, n: '3', label: "Ship's Locker" }),
      rect({ x: 438, y: 116, w: 30, h: 34, style: STYLES.cabin, n: '4', label: 'Air Lock' }),
      ...cabins,
      engine,
    ],
    engineBlocks: machineryBlocks(engine, 3),
    surfaceLines: variant === 1
      ? ['M 268 64 L 244 116', 'M 452 64 L 476 116', 'M 238 104 L 482 104', 'M 240 300 L 480 300']
      : layout.surfaceLines,
    insets: buildPassengerInset(ship, passengerCount, variant),
  };
}

function buildMerchantInterior(layout, ship) {
  const variant = seededIndex(ship, 'merchant-interior', 3);
  const cargo = cargoSize(ship, 200, 166, 166, 132, 202, 136, 176);
  const cargoX = variant === 1 ? 150 : 258 - cargo.w / 2;
  const cargoY = variant === 2 ? 106 : 100;
  const portEngine = rect({ x: 92, y: 276, w: 56, h: 50, style: STYLES.engine, n: '9', label: 'Engineering' });
  const starboardEngine = rect({ x: 368, y: 276, w: 56, h: 50, style: STYLES.engine, n: '9', label: 'Engineering' });
  return {
    zones: [
      rect({ x: cargoX, y: cargoY, w: cargo.w, h: cargo.h, style: STYLES.cargo, label: 'MAIN CARGO BAY', subKind: 'cargo', grid: 18 }),
      pathZone({ path: 'M 72 256 L 90 256 L 90 338 L 66 314 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 80, ly: 306 }),
      pathZone({ path: 'M 444 256 L 426 256 L 426 338 L 450 314 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 436, ly: 306 }),
      rect({ x: variant === 1 ? 204 : 182, y: 288, w: variant === 1 ? 110 : 152, h: 48, style: STYLES.cargo, label: 'AFT CARGO', subKind: 'cargo', grid: 18 }),
    ],
    sections: [
      rect({ x: variant === 2 ? 190 : 208, y: 48, w: variant === 2 ? 136 : 100, h: 42, style: STYLES.bridge, n: '1', label: 'Bridge', grid: 18 }),
      portEngine,
      starboardEngine,
      rect({ x: 150, y: 314, w: 30, h: 24, style: STYLES.cabin, n: '11', label: 'Landing Strut Access' }),
      rect({ x: 336, y: 314, w: 30, h: 24, style: STYLES.cabin, n: '11', label: 'Landing Strut Access' }),
    ],
    engineBlocks: [...machineryBlocks(portEngine, 2), ...machineryBlocks(starboardEngine, 2)],
    surfaceLines: variant === 2
      ? ['M 148 108 L 368 108', 'M 124 176 L 392 176', 'M 96 256 L 420 256', 'M 90 338 L 426 338']
      : layout.surfaceLines,
    insets: buildMerchantInset(ship, variant),
  };
}

function buildYachtInterior(layout, ship) {
  const variant = seededIndex(ship, 'yacht-interior', 3);
  const count = stateroomCount(ship);
  const cargo = cargoSize(ship, 22, 76, 42, 54, 96, 30, 54);
  const engine = rect({ x: 306, y: 294, w: 108, h: 26, style: STYLES.engine, n: '8', label: 'Engineering' });
  const cabins = pairedCabins(count, {
    leftX: variant === 1 ? 228 : 238,
    rightX: variant === 1 ? 448 : 440,
    startY: variant === 2 ? 100 : 98,
    roomW: variant === 1 ? 48 : 42,
    roomH: 28,
    rowGap: 12,
    n: '4',
    label: 'Luxury Stateroom',
    rightFirst: variant === 2,
  });
  return {
    zones: [
      pathZone({ path: 'M 210 260 C 236 302 266 318 300 322 L 278 276 L 236 260 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 260, ly: 298 }),
      pathZone({ path: 'M 510 260 C 484 302 454 318 420 322 L 442 276 L 484 260 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 460, ly: 298 }),
      rect({ x: 360 - cargo.w / 2, y: variant === 1 ? 244 : 238, w: cargo.w, h: cargo.h, style: STYLES.cargo, label: 'CARGO', subKind: 'cargo', grid: 18 }),
      rect({ x: variant === 2 ? 300 : 312, y: 92, w: variant === 2 ? 120 : 96, h: 44, style: STYLES.lounge, label: '5', grid: 18 }),
      rect({ x: 304, y: 150, w: 112, h: 58, style: STYLES.lounge, label: 'OWNER SUITE', grid: 18 }),
    ],
    sections: [
      rect({ x: 318, y: 48, w: 84, h: 34, style: STYLES.bridge, n: '1', label: 'Bridge', grid: 18 }),
      ...cabins,
      rect({ x: 292, y: 216, w: 36, h: 22, style: STYLES.cabin, n: '6', label: 'Steward / Service' }),
      rect({ x: 392, y: 216, w: 36, h: 22, style: STYLES.cabin, n: '6', label: 'Steward / Service' }),
      engine,
    ],
    engineBlocks: machineryBlocks(engine, 2),
    surfaceLines: variant === 1
      ? ['M 254 78 C 318 104 402 104 466 78', 'M 216 180 L 504 180', 'M 262 290 C 318 258 402 258 458 290', 'M 240 124 C 292 64 428 64 480 124']
      : layout.surfaceLines,
    insets: [],
  };
}

function buildShipsBoatInterior(layout, ship) {
  const variant = seededIndex(ship, 'ships-boat-interior', 3);
  const count = stateroomCount(ship);
  const cargo = cargoSize(ship, 7, 118, 86, 84, 150, 64, 100);
  const drives = pathZone({
    path: variant === 1
      ? 'M 398 62 L 492 62 C 526 74 540 98 540 126 C 540 154 526 178 492 192 L 398 192 Z'
      : 'M 408 60 L 492 60 C 522 72 536 96 536 126 C 536 156 522 180 492 194 L 408 194 Z',
    style: STYLES.engine,
    label: 'DRIVES',
    subKind: 'drives',
    lx: 456,
    ly: 126,
  });
  const cargoX = variant === 1 ? 258 : 270;
  const cargoY = variant === 2 ? 84 : 74;
  const rampX = cargoX + Math.min(52, cargo.w - 34);
  return {
    zones: [
      rect({ x: variant === 2 ? 164 : 176, y: 76, w: variant === 2 ? 86 : 74, h: 82, style: STYLES.bridge, label: 'COCKPIT', grid: 18 }),
      rect({ x: cargoX, y: cargoY, w: cargo.w, h: cargo.h, style: STYLES.cargo, label: 'CARGO', subKind: 'cargo', grid: 18 }),
      drives,
      pathZone({ path: 'M 104 126 C 104 92 130 70 164 62 L 164 190 C 130 182 104 160 104 126 Z', style: STYLES.fuel, label: 'FUEL', subKind: 'fuel', lx: 136, ly: 126 }),
    ],
    sections: [
      ...cabinGrid(count, {
        x: variant === 2 ? 166 : 174,
        y: 166,
        cols: Math.min(2, Math.max(1, count)),
        roomW: 24,
        roomH: 18,
        colGap: 6,
        rowGap: 4,
        n: '2',
        label: 'Crew Station',
      }),
      rect({ x: rampX, y: 182, w: Math.max(34, cargo.w - (rampX - cargoX)), h: 14, style: STYLES.bay, n: '3', label: 'Load Ramp' }),
    ],
    engineBlocks: [
      { x: 426, y: 74, w: 30, h: 104 },
      { x: 470, y: 74, w: 30, h: 104 },
    ],
    surfaceLines: variant === 1
      ? ['M 174 44 L 174 206', 'M 248 54 L 248 198', 'M 396 54 L 396 198', 'M 124 90 C 210 62 430 62 516 90', 'M 124 162 C 210 190 430 190 516 162']
      : layout.surfaceLines,
    insets: [],
  };
}

function buildInteriorLayout(layout, ship) {
  if (ship?.type === 'Scout/Courier') return buildScoutInterior(layout, ship);
  if (ship?.type === 'Free Trader') return buildFreeTraderInterior(layout, ship);
  if (ship?.type === 'Subsidized Merchant') return buildMerchantInterior(layout, ship);
  if (ship?.type === 'Yacht') return buildYachtInterior(layout, ship);
  if (ship?.type === "Ship's Boat") return buildShipsBoatInterior(layout, ship);

  return {
    zones: layout.zones,
    sections: layout.sections,
    engineBlocks: layout.engineBlocks,
    surfaceLines: layout.surfaceLines,
    insets: layout.insets ?? [],
  };
}

export function buildSchematicInterior(ship) {
  const layout = LAYOUTS[ship?.type];
  return layout ? buildInteriorLayout(layout, ship) : null;
}

function resolveSub(kind, ship) {
  if (kind === 'cargo') return `${cargoTons(ship)}T`;
  if (kind === 'fuel') return `${fuelTons(ship)}T`;
  if (kind === 'drives') {
    return ship.jumpRating ? `J${ship.jumpRating} / M${ship.maneuverRating}` : `M${ship.maneuverRating}`;
  }
  return null;
}

function labelFor(item, ship) {
  const [key, value] = item;
  if (key === 'C') return `${value} (${cargoTons(ship)}T)`;
  if (key === 'D') return `${value} (${ship.jumpRating ? `J${ship.jumpRating} / ` : ''}M${ship.maneuverRating})`;
  return value;
}

function GridLines({ x, y, w, h, cell = 18, opacity = 1 }) {
  const lines = [];
  for (let xx = x; xx <= x + w + 0.1; xx += cell) {
    lines.push(<line key={`v-${xx}`} x1={xx} y1={y} x2={xx} y2={y + h} />);
  }
  for (let yy = y; yy <= y + h + 0.1; yy += cell) {
    lines.push(<line key={`h-${yy}`} x1={x} y1={yy} x2={x + w} y2={yy} />);
  }
  return <g stroke={GRID} strokeWidth="0.8" opacity={opacity}>{lines}</g>;
}

function Shape({ shape, fill, stroke = INK, strokeWidth = 1.4 }) {
  if (shape.path) {
    return <path d={shape.path} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
  }
  return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
}

function CenterLabel({ x, y, text, sub, fill = INK, size = 10 }) {
  return (
    <>
      <text
        x={x}
        y={sub ? y - 2 : y + 3.5}
        textAnchor="middle"
        fontFamily={PLAN_FONT}
        fontSize={size}
        fontWeight="700"
        fill={fill}
        letterSpacing="0"
      >
        {text}
      </text>
      {sub && (
        <text x={x} y={y + 11} textAnchor="middle" fontFamily={PLAN_FONT} fontSize="7.5" fill={fill} letterSpacing="0">
          {sub}
        </text>
      )}
    </>
  );
}

function Zone({ zone, ship }) {
  const sub = resolveSub(zone.subKind, ship);
  const cx = zone.lx ?? zone.x + zone.w / 2;
  const cy = zone.ly ?? zone.y + zone.h / 2;
  const dark = zone.style === STYLES.engine;
  return (
    <g transform={zone.transform}>
      <Shape shape={zone} fill={zone.style.fill} stroke={zone.style.stroke} strokeWidth="1.5" />
      {zone.grid && !dark && <GridLines x={zone.x} y={zone.y} w={zone.w} h={zone.h} cell={zone.grid} opacity={0.9} />}
      {zone.label && (
        <CenterLabel
          x={cx}
          y={cy}
          text={zone.label}
          sub={sub}
          fill={dark ? PAPER : INK}
          size={zone.label.length > 8 ? 8.5 : 9.5}
        />
      )}
    </g>
  );
}

function Section({ section }) {
  const cx = section.x + section.w / 2;
  const cy = section.y + section.h / 2;
  const dark = section.style === STYLES.engine;
  return (
    <g transform={section.transform}>
      <Shape shape={section} fill={section.style.fill} stroke={section.style.stroke} strokeWidth="1.5" />
      {section.grid && !dark && <GridLines x={section.x} y={section.y} w={section.w} h={section.h} cell={section.grid} opacity={0.75} />}
      {section.n && (
        <CenterLabel
          x={cx}
          y={cy}
          text={section.n}
          fill={dark ? PAPER : INK}
          size={section.n.length > 1 ? 8.5 : 10}
        />
      )}
    </g>
  );
}

function Machinery({ x, y, w, h, transform }) {
  const tooth = 6;
  const marks = [];
  const columns = Math.max(2, Math.floor(w / 13));
  const rows = Math.max(3, Math.floor(h / 11));
  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < rows; row++) {
      const mx = x + 3 + col * ((w - 8) / columns);
      const my = y + 4 + row * ((h - 8) / rows);
      marks.push(
        <rect
          key={`${col}-${row}`}
          x={mx}
          y={my}
          width={tooth + (row % 2) * 3}
          height={tooth}
          fill={PAPER}
          opacity="0.72"
        />,
      );
    }
  }
  return (
    <g transform={transform}>
      <rect x={x} y={y} width={w} height={h} fill="rgba(244,241,233,0.14)" stroke={INK} strokeWidth="1" />
      {marks}
      <line x1={x + w / 2} y1={y + 2} x2={x + w / 2} y2={y + h - 2} stroke={PAPER} strokeWidth="1.2" opacity="0.35" />
    </g>
  );
}

function TurretMarker({ cx, cy, labelX, labelY, index }) {
  const lx = labelX ?? cx + 46;
  const ly = labelY ?? cy - 18;
  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill={PAPER} stroke={INK} strokeWidth="1.7" />
      <line x1={cx - 7} y1={cy} x2={cx + 7} y2={cy} stroke={INK} strokeWidth="1.2" />
      <line x1={cx} y1={cy - 7} x2={cx} y2={cy + 7} stroke={INK} strokeWidth="1.2" />
      <line x1={cx + (lx > cx ? 10 : -10)} y1={cy} x2={lx} y2={ly - 4} stroke={INK} strokeWidth="1" />
      <text x={lx} y={ly} fontFamily={FONT} fontSize="10" fontStyle="italic" fontWeight="700" fill={INK}>
        Turret {index + 1}
      </text>
    </g>
  );
}

function Legend({ layout, ship }) {
  const x = layout.legendX ?? 545;
  const y = layout.legendY ?? 58;
  const columns = layout.legendColumns ?? 1;
  const rowsPerColumn = Math.ceil(layout.legend.length / columns);
  return (
    <g fontFamily={FONT} fill={INK}>
      <text x={x} y={y - 16} fontSize="11" fontWeight="800" letterSpacing="0">
        DECK KEY
      </text>
      {layout.legend.map((item, index) => {
        const column = Math.floor(index / rowsPerColumn);
        const row = index % rowsPerColumn;
        const itemX = x + column * 142;
        const itemY = y + row * 15;
        return (
          <g key={`${item[0]}-${index}`}>
            <text x={itemX} y={itemY} fontSize="11" fontWeight="800" letterSpacing="0">
              {item[0]}.
            </text>
            <text x={itemX + 22} y={itemY} fontSize="11" letterSpacing="0">
              {labelFor(item, ship)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function InsetDeck({ inset }) {
  return (
    <g>
      <text x={inset.x + inset.w / 2} y={inset.y - 12} textAnchor="middle" fontFamily={FONT} fontSize="12" fontStyle="italic" fontWeight="800" fill={INK} letterSpacing="0">
        {inset.title}
      </text>
      <path d={inset.hullPath} fill={ROOM_FILL} stroke={INK} strokeWidth="1.8" />
      <g clipPath={`url(#${inset.clipId})`}>
        <GridLines x={inset.x} y={inset.y} w={inset.w} h={inset.h} cell={16} opacity={0.7} />
        {inset.sections.map((section, index) => <Section key={index} section={section} />)}
      </g>
      <path d={inset.hullPath} fill="none" stroke={INK} strokeWidth="2" />
    </g>
  );
}

export function ShipSchematic({ ship }) {
  const rawId = useId();
  const id = rawId.replace(/:/g, '');
  const layout = LAYOUTS[ship?.type];
  if (!layout) return null;

  const viewBox = parseViewBox(layout.viewBox);
  const hullPath = shipHullPath(layout, ship);
  const interior = buildInteriorLayout(layout, ship);
  const turrets = layout.turretSlots.slice(0, ship.hardpoints);
  const insets = (interior.insets ?? []).map((inset, index) => ({
    ...inset,
    clipId: `${id}-inset-${index}`,
  }));
  const scaleY = viewBox.y + viewBox.h - 28;

  return (
    <svg
      viewBox={layout.viewBox}
      width="100%"
      style={{ display: 'block', width: '100%', height: 'auto' }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${id}-hull`}>
          <path d={hullPath} />
        </clipPath>
        {insets.map((inset) => (
          <clipPath id={inset.clipId} key={inset.clipId}>
            <path d={inset.hullPath} />
          </clipPath>
        ))}
      </defs>

      <g>
        <path d={hullPath} fill={ROOM_FILL} stroke={INK} strokeWidth="2.4" />
        <g clipPath={`url(#${id}-hull)`}>
          <GridLines {...layout.grid} opacity={0.82} />
          {interior.zones.map((zone, index) => <Zone key={index} zone={zone} ship={ship} />)}
          {interior.sections.map((section, index) => <Section key={index} section={section} />)}
          {interior.engineBlocks.map((block, index) => <Machinery key={index} {...block} />)}
          <g stroke={MUTED_INK} strokeWidth="1.2" fill="none" transform={interior.surfaceTransform}>
            {interior.surfaceLines.map((line, index) => <path key={index} d={line} />)}
          </g>
        </g>
        <path d={hullPath} fill="none" stroke={INK} strokeWidth="2.7" />
      </g>

      {insets.map((inset) => <InsetDeck key={inset.clipId} inset={inset} />)}
      {turrets.map((turret, index) => <TurretMarker key={index} {...turret} index={index} />)}
      <Legend layout={layout} ship={ship} />

      <g fontFamily={PLAN_FONT} fontSize="7.5" fill={MUTED_INK} letterSpacing="0">
        <line x1="38" y1={scaleY} x2="100" y2={scaleY} stroke={MUTED_INK} strokeWidth="1" />
        <line x1="38" y1={scaleY - 3} x2="38" y2={scaleY + 3} stroke={MUTED_INK} strokeWidth="1" />
        <line x1="100" y1={scaleY - 3} x2="100" y2={scaleY + 3} stroke={MUTED_INK} strokeWidth="1" />
        <text x="69" y={scaleY - 5} textAnchor="middle">6m</text>
      </g>
    </svg>
  );
}
