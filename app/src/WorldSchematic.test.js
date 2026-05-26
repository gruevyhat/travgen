import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { buildWorldSchematicData, buildWorldSchematicProfile, WorldSchematic } from './WorldSchematic.jsx';

const BASE_WORLD = {
  name: 'Testworld',
  seed: 'world-schematic',
  upp: 'A867945-C',
  size: 8,
  atmosphere: 6,
  atmosphereDesc: 'Standard',
  hydrographics: 7,
  population: 9,
  techLevel: 12,
  tradeCodes: ['High Population'],
};

describe('WorldSchematic', () => {
  it('derives composition from world profile values', () => {
    const desert = buildWorldSchematicProfile({
      ...BASE_WORLD,
      hydrographics: 0,
      tradeCodes: ['Desert'],
    });
    const water = buildWorldSchematicProfile({
      ...BASE_WORLD,
      hydrographics: 10,
      tradeCodes: ['Water World'],
    });

    expect(desert.kind).toBe('desert world');
    expect(water.kind).toBe('water world');
    expect(desert.landCoverage).toBeGreaterThan(water.landCoverage);
    expect(water.waterCoverage).toBe(1);
    expect(water.visualLandCoverage).toBeGreaterThan(water.landCoverage);
  });

  it('builds deterministic surface features from seed and hydrographics', () => {
    const first = buildWorldSchematicData(BASE_WORLD);
    const second = buildWorldSchematicData(BASE_WORLD);
    const alternate = buildWorldSchematicData({ ...BASE_WORLD, seed: 'alternate-world-schematic' });

    expect(first).toEqual(second);
    expect(first.hemispheres).toHaveLength(2);
    expect(first.profile.surfaceMode).toBe('land-dominant');
    expect(first.surfaceFeatureSources.length).toBeGreaterThanOrEqual(3);
    expect(first.waterBodies.length).toBeGreaterThanOrEqual(4);
    expect(first.landMasses).toHaveLength(0);
    expect(first.hemispheres.every((hemisphere) => hemisphere.surfaceFeatures.length >= 2)).toBe(true);
    expect(first.hemispheres.every((hemisphere) => hemisphere.cityMarkers.length > 0)).toBe(true);
    expect(first.surfaceFeatureSources.map((feature) => feature.geoPoints))
      .not.toEqual(alternate.surfaceFeatureSources.map((feature) => feature.geoPoints));
  });

  it('randomizes surface feature count by seed', () => {
    const counts = new Set(Array.from({ length: 12 }, (_, index) => (
      buildWorldSchematicData({ ...BASE_WORLD, seed: `feature-count-${index}`, hydrographics: 5 }).surfaceFeatureSources.length
    )));

    expect(counts.size).toBeGreaterThan(1);
  });

  it('uses mostly green land with black water bodies for hydrographics 80 percent or less', () => {
    const dry = buildWorldSchematicData({
      ...BASE_WORLD,
      hydrographics: 0,
      tradeCodes: ['Desert'],
    });
    const temperate = buildWorldSchematicData({
      ...BASE_WORLD,
      hydrographics: 5,
      tradeCodes: [],
    });
    const water = buildWorldSchematicData({
      ...BASE_WORLD,
      hydrographics: 10,
      tradeCodes: ['Water World'],
    });

    expect(dry.profile.kind).toBe('desert world');
    expect(dry.profile.surfaceMode).toBe('land-dominant');
    expect(temperate.profile.surfaceMode).toBe('land-dominant');
    expect(water.profile.kind).toBe('water world');
    expect(water.profile.surfaceMode).toBe('water-dominant');
    expect(projectedFeatureArea(temperate, 'water')).toBeGreaterThan(projectedFeatureArea(dry, 'water'));
    expect(projectedFeatureArea({ ...temperate, surfaceFeatures: temperate.waterBodies }, 'water'))
      .toBeGreaterThan(0);
    expect(water.hemispheres.every((hemisphere) => hemisphere.landMasses.length > 0)).toBe(true);
  });

  it('scales projected water body area by hydrographics on land-dominant worlds', () => {
    const arid = buildWorldSchematicData({ ...BASE_WORLD, hydrographics: 1, tradeCodes: [] });
    const temperate = buildWorldSchematicData({ ...BASE_WORLD, hydrographics: 5, tradeCodes: [] });
    const wet = buildWorldSchematicData({ ...BASE_WORLD, hydrographics: 8, tradeCodes: [] });

    expect(projectedFeatureArea(wet, 'water')).toBeGreaterThan(projectedFeatureArea(temperate, 'water'));
    expect(projectedFeatureArea(temperate, 'water')).toBeGreaterThan(projectedFeatureArea(arid, 'water'));
  });

  it('continues edge-crossing surface features onto the opposite hemisphere', () => {
    const data = buildWorldSchematicData(BASE_WORLD);
    const sourceHemispheres = new Map();
    for (const feature of data.surfaceFeatures) {
      sourceHemispheres.set(feature.sourceId, new Set([...(sourceHemispheres.get(feature.sourceId) ?? []), feature.hemisphere]));
    }

    expect([...sourceHemispheres.values()].some((hemispheres) => (
      hemispheres.has('near') && hemispheres.has('far')
    ))).toBe(true);
  });

  it('places generated surface features so they do not overlap', () => {
    for (let seed = 0; seed < 30; seed++) {
      const data = buildWorldSchematicData({ ...BASE_WORLD, seed: `overlap-${seed}`, hydrographics: seed % 4 });
      for (const hemisphere of data.hemispheres) {
        for (let first = 0; first < hemisphere.surfaceFeatures.length; first++) {
          for (let second = first + 1; second < hemisphere.surfaceFeatures.length; second++) {
            expect(boxesOverlap(hemisphere.surfaceFeatures[first].box, hemisphere.surfaceFeatures[second].box)).toBe(false);
          }
        }
      }
    }
  });

  it('uses one planetoid belt schematic without hemispheres for asteroid worlds', () => {
    const data = buildWorldSchematicData({
      ...BASE_WORLD,
      size: 0,
      hydrographics: 0,
      tradeCodes: ['Asteroid', 'Vacuum'],
    });

    expect(data.profile.kind).toBe('planetoid belt');
    expect(data.landMasses).toHaveLength(0);
    expect(data.hemispheres).toHaveLength(0);
    expect(data.belt).not.toBeNull();
    expect(data.planetoids.length).toBeGreaterThan(10);
  });

  it('renders asteroid worlds as a single belt instead of hemisphere globes', () => {
    const markup = renderToString(React.createElement(WorldSchematic, {
      world: {
        ...BASE_WORLD,
        size: 0,
        hydrographics: 0,
        tradeCodes: ['Asteroid', 'Vacuum'],
      },
    }));

    expect((markup.match(/data-kind="planetoid-belt"/g) ?? []).length).toBe(1);
    expect((markup.match(/data-kind="planetoid"/g) ?? []).length).toBeGreaterThan(10);
    expect(markup).not.toContain('data-kind="continent"');
    expect(markup).not.toContain('data-kind="latitude-ring"');
    expect(markup).not.toContain('data-kind="longitude-line"');
    expect(markup).not.toContain('<clipPath');
    expect(markup).not.toContain('translate(96 92)');
    expect(markup).not.toContain('translate(244 92)');
  });

  it('renders a compact two-hemisphere schematic without embedded legend text', () => {
    const markup = renderToString(React.createElement(WorldSchematic, { world: BASE_WORLD }));

    expect(markup).toContain('viewBox="0 0 340 184"');
    expect(markup).toContain('role="img"');
    expect((markup.match(/data-kind="latitude-ring"/g) ?? []).length).toBe(14);
    expect((markup.match(/data-kind="longitude-line"/g) ?? []).length).toBe(14);
    expect(markup).toContain('data-surface-mode="land-dominant"');
    expect((markup.match(/data-kind="water-body"/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect((markup.match(/data-kind="continent"/g) ?? []).length).toBe(0);
    expect((markup.match(/data-kind="city"/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(markup).toContain('<radialGradient');
    expect(markup).toContain('<clipPath');
    expect(markup).toContain('<pattern');
    expect(markup).toContain('<filter');
    expect(markup).not.toContain('<rect');
    expect(markup).not.toContain('WORLD SCHEMATIC');
    expect(markup).not.toContain('SURFACE PROFILE');
    expect(markup).not.toContain('COMPOSITION');
    expect(markup).not.toContain('LAND MASSES');
    expect(markup).not.toContain('rotate(');
    expect(markup).not.toContain('<line');
  });

  it('renders high-hydro worlds as water with green continents', () => {
    const markup = renderToString(React.createElement(WorldSchematic, {
      world: {
        ...BASE_WORLD,
        hydrographics: 10,
        tradeCodes: ['Water World'],
      },
    }));

    expect(markup).toContain('data-surface-mode="water-dominant"');
    expect((markup.match(/data-kind="continent"/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(markup).not.toContain('data-kind="water-body"');
  });
});

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function projectedFeatureArea(data, kind) {
  return data.surfaceFeatures
    .filter((feature) => feature.kind === kind)
    .reduce((total, feature) => total + feature.box.w * feature.box.h, 0);
}
