import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { buildSchematicInterior, getSchematicLayout, ShipSchematic } from './ShipSchematic.jsx';

const SHIP_TYPES = ['Scout/Courier', 'Free Trader', 'Subsidized Merchant', 'Yacht', "Ship's Boat"];

function renderFreeTrader(seed) {
  return renderToString(React.createElement(ShipSchematic, {
    ship: {
      type: 'Free Trader',
      seed,
      name: `Test Free Trader ${seed}`,
      hardpoints: 2,
      cargo: 82,
      fuelCapacity: 62,
      jumpRating: 1,
      maneuverRating: 1,
    },
  }));
}

function rectPlan(markup) {
  return [...markup.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)]
    .map((match) => match.slice(1).join(','))
    .join('|');
}

function allSections(interior) {
  return [
    ...interior.sections,
    ...interior.insets.flatMap((inset) => inset.sections),
  ];
}

function cargoArea(interior) {
  const zone = interior.zones.find((item) => item.subKind === 'cargo' && item.label !== 'AFT CARGO');
  return zone.w * zone.h;
}

function itemBox(item) {
  if (item.path) {
    const numbers = item.path.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const xs = [];
    const ys = [];
    for (let index = 0; index < numbers.length - 1; index += 2) {
      xs.push(numbers[index]);
      ys.push(numbers[index + 1]);
    }
    return {
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    };
  }
  return { x: item.x, y: item.y, w: item.w, h: item.h };
}

function overlapRatio(a, b) {
  const boxA = itemBox(a);
  const boxB = itemBox(b);
  const x = Math.max(0, Math.min(boxA.x + boxA.w, boxB.x + boxB.w) - Math.max(boxA.x, boxB.x));
  const y = Math.max(0, Math.min(boxA.y + boxA.h, boxB.y + boxB.h) - Math.max(boxA.y, boxB.y));
  const area = x * y;
  if (!area) return 0;
  return area / Math.min(boxA.w * boxA.h, boxB.w * boxB.h);
}

function functionalComponents(interior) {
  return [
    ...interior.zones.map((item) => ({ ...item, source: 'zone' })),
    ...interior.sections.map((item) => ({ ...item, source: 'section' })),
    ...interior.insets.flatMap((inset) => inset.sections.map((item) => ({ ...item, source: inset.title }))),
  ];
}

function overlappingPairs(interior) {
  const items = functionalComponents(interior);
  const overlaps = [];
  for (let first = 0; first < items.length; first++) {
    for (let second = first + 1; second < items.length; second++) {
      const ratio = overlapRatio(items[first], items[second]);
      if (ratio > 0.01) {
        overlaps.push([
          `${items[first].source}:${items[first].label ?? items[first].n}`,
          `${items[second].source}:${items[second].label ?? items[second].n}`,
          ratio,
        ]);
      }
    }
  }
  return overlaps;
}

describe('getSchematicLayout', () => {
  it('returns null for unknown ship types', () => {
    expect(getSchematicLayout({ type: 'Unknown' })).toBeNull();
    expect(getSchematicLayout(null)).toBeNull();
  });

  it.each(SHIP_TYPES)('has a layout for %s', (type) => {
    const layout = getSchematicLayout({ type });
    expect(layout).not.toBeNull();
    expect(layout.viewBox).toMatch(/^0 0 \d+ \d+$/);
    expect(layout.hullPath).toContain('M');
    expect(layout.hullVariants.length).toBeGreaterThan(1);
    expect(layout.grid).toEqual(expect.objectContaining({
      x: expect.any(Number),
      y: expect.any(Number),
      w: expect.any(Number),
      h: expect.any(Number),
      cell: expect.any(Number),
    }));
    expect(layout.zones.length).toBeGreaterThan(0);
    expect(layout.sections.length).toBeGreaterThan(0);
    expect(layout.engineBlocks.length).toBeGreaterThan(0);
    expect(layout.surfaceLines.length).toBeGreaterThan(0);
    expect(layout.legend.length).toBeGreaterThan(0);
    expect(layout.turretSlots).toBeInstanceOf(Array);
  });

  it.each(SHIP_TYPES)('uses a numbered deck key for %s', (type) => {
    const layout = getSchematicLayout({ type });
    const sectionNumbers = new Set(layout.sections.map((section) => section.n).filter(Boolean));
    const zoneLabels = new Set(layout.zones.map((zone) => zone.label).filter(Boolean));
    const legendKeys = layout.legend.map(([key]) => key);

    expect(legendKeys.length).toBeGreaterThanOrEqual(5);
    expect(legendKeys.some((key) => sectionNumbers.has(key) || zoneLabels.has(key))).toBe(true);
  });

  it('includes cargo and fuel zones for every schematic', () => {
    for (const type of SHIP_TYPES) {
      const layout = getSchematicLayout({ type });
      expect(layout.zones.some((zone) => zone.subKind === 'cargo')).toBe(true);
      expect(layout.zones.some((zone) => zone.subKind === 'fuel')).toBe(true);
    }
  });

  it('turret slot count >= max hardpoints per type', () => {
    const maxHardpointsByType = {
      'Scout/Courier': 1,
      'Free Trader': 2,
      'Subsidized Merchant': 4,
      'Yacht': 2,
      "Ship's Boat": 0,
    };
    for (const [type, hp] of Object.entries(maxHardpointsByType)) {
      const layout = getSchematicLayout({ type });
      expect(layout.turretSlots.length).toBeGreaterThanOrEqual(hp);
    }
  });

  it('is deterministic - same input returns structurally identical layout', () => {
    const a = getSchematicLayout({ type: 'Free Trader' });
    const b = getSchematicLayout({ type: 'Free Trader' });
    expect(a).toEqual(b);
  });

  it('renders a monochrome deckplan-style SVG', () => {
    const markup = renderToString(React.createElement(ShipSchematic, {
      ship: {
        type: 'Free Trader',
        hardpoints: 2,
        cargo: 82,
        fuelCapacity: 62,
        jumpRating: 1,
        maneuverRating: 1,
      },
    }));

    expect(markup).not.toContain('FREE TRADER, TYPE A');
    expect(markup).toContain('DECK KEY');
    expect(markup).toContain('CARGO BAY');
    expect(markup).toContain('62T');
    expect(markup).not.toContain('calc(');
    expect(markup).not.toContain('feDropShadow');
    expect(markup).not.toContain('filter=');
    expect(markup).toContain('clip-path="url(#');
    expect(markup).not.toContain('transform="translate(');
  });

  it('varies the hull silhouette within the same ship type', () => {
    const variants = ['0', '1', '2', '3'].map((seed) => renderFreeTrader(seed));

    expect(new Set(variants).size).toBeGreaterThan(1);
  });

  it('varies the internal compartment plan within the same ship type', () => {
    const plans = ['internal-a', 'internal-b', 'internal-c', 'internal-d'].map((seed) => rectPlan(renderFreeTrader(seed)));

    expect(plans.every((plan) => plan.length > 0)).toBe(true);
    expect(new Set(plans).size).toBeGreaterThan(1);
  });

  it.each([
    ['Scout/Courier', 6],
    ['Free Trader', 9],
    ['Subsidized Merchant', 13],
    ['Yacht', 8],
    ["Ship's Boat", 4],
  ])('generates %s with %i stateroom-derived compartments', (type, staterooms) => {
    const interior = buildSchematicInterior({
      type,
      seed: `stateroom-count-${type}`,
      staterooms,
      cargo: 80,
      fuelCapacity: 60,
      jumpRating: 1,
      maneuverRating: 1,
    });

    expect(allSections(interior).filter((section) => section.role === 'stateroom')).toHaveLength(staterooms);
  });

  it('sizes the main cargo bay from the ship cargo rating', () => {
    const small = buildSchematicInterior({
      type: 'Free Trader',
      seed: 'cargo-low',
      staterooms: 9,
      cargo: 30,
      fuelCapacity: 62,
      jumpRating: 1,
      maneuverRating: 1,
    });
    const large = buildSchematicInterior({
      type: 'Free Trader',
      seed: 'cargo-low',
      staterooms: 9,
      cargo: 120,
      fuelCapacity: 62,
      jumpRating: 1,
      maneuverRating: 1,
    });

    expect(cargoArea(large)).toBeGreaterThan(cargoArea(small));
  });

  it('keeps generated functional components from overlapping across sampled seeds', () => {
    const failures = [];
    for (const type of SHIP_TYPES) {
      for (let index = 0; index < 40; index++) {
        const interior = buildSchematicInterior({
          type,
          seed: `${type}-overlap-${index}`,
          staterooms: {
            'Scout/Courier': 6,
            'Free Trader': 9,
            'Subsidized Merchant': 13,
            Yacht: 8,
            "Ship's Boat": 4,
          }[type],
          cargo: {
            'Scout/Courier': 3,
            'Free Trader': 82,
            'Subsidized Merchant': 200,
            Yacht: 22,
            "Ship's Boat": 7,
          }[type],
          fuelCapacity: 60,
          jumpRating: type === "Ship's Boat" ? 0 : 1,
          maneuverRating: type === "Ship's Boat" ? 2 : 1,
        });
        const overlaps = overlappingPairs(interior);
        if (overlaps.length) failures.push({ type, index, overlaps });
      }
    }

    expect(failures).toEqual([]);
  });
});
