import { describe, it, expect } from 'vitest';
import { getSchematicLayout } from './ShipSchematic.jsx';

const SHIP_TYPES = ['Scout/Courier', 'Free Trader', 'Subsidized Merchant', 'Yacht', "Ship's Boat"];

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
    expect(layout.sections.length).toBeGreaterThan(0);
    expect(layout.turretSlots).toBeInstanceOf(Array);
  });

  it('stateroom area cols×rows >= max stateroom count per type', () => {
    const maxStateroomsByType = {
      'Scout/Courier': 6,
      'Free Trader': 9,
      'Subsidized Merchant': 13,
      'Yacht': 8,
      "Ship's Boat": 4,
    };
    for (const [type, count] of Object.entries(maxStateroomsByType)) {
      const layout = getSchematicLayout({ type });
      const { cols, rows } = layout.stateroomArea;
      expect(cols * rows).toBeGreaterThanOrEqual(count);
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

  it('is deterministic — same input returns structurally identical layout', () => {
    const a = getSchematicLayout({ type: 'Free Trader' });
    const b = getSchematicLayout({ type: 'Free Trader' });
    expect(a).toEqual(b);
  });
});
