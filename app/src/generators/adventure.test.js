import { describe, expect, it } from 'vitest';
import { generateAdventure } from './adventure.js';

describe('generateAdventure', () => {
  it('adds a deterministic connected pointcrawl map', () => {
    const first = generateAdventure({ seed: 'pointcrawl-demo' });
    const second = generateAdventure({ seed: 'pointcrawl-demo' });

    expect(first.pointcrawl).toEqual(second.pointcrawl);
    expect(first.pointcrawl.nodes.length).toBeGreaterThanOrEqual(8);
    expect(first.pointcrawl.nodes.length).toBeLessThanOrEqual(10);
    expect(first.pointcrawl.routes.length).toBeGreaterThanOrEqual(first.pointcrawl.nodes.length);

    const ids = new Set(first.pointcrawl.nodes.map((node) => node.id));
    expect(ids.size).toBe(first.pointcrawl.nodes.length);
    expect(first.pointcrawl.nodes.map((node) => node.number)).toEqual(first.pointcrawl.nodes.map((node, index) => index + 1));
    expect(first.pointcrawl.nodes.every((node) => node.x >= 0 && node.x <= 100 && node.y >= 0 && node.y <= 100)).toBe(true);
    expect(first.pointcrawl.nodes.every((node) => !node.detail.includes('undefined'))).toBe(true);

    for (const route of first.pointcrawl.routes) {
      expect(ids.has(route.from)).toBe(true);
      expect(ids.has(route.to)).toBe(true);
      expect(['Low', 'Moderate', 'High']).toContain(route.risk);
      expect(route.detail.length).toBeGreaterThan(10);
    }

    const adjacency = new Map(first.pointcrawl.nodes.map((node) => [node.id, []]));
    for (const route of first.pointcrawl.routes) {
      adjacency.get(route.from).push(route.to);
      adjacency.get(route.to).push(route.from);
    }
    const seen = new Set(['arrival']);
    const queue = ['arrival'];
    while (queue.length) {
      const current = queue.shift();
      for (const next of adjacency.get(current)) {
        if (seen.has(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    expect(seen).toEqual(ids);

    const opposition = first.pointcrawl.nodes.find((node) => node.kind === 'Opposition');
    expect(opposition.label).toContain(first.antagonist);
  });

  it('varies the pointcrawl map for different adventures', () => {
    const seeds = [
      'pointcrawl-1', 'pointcrawl-2', 'pointcrawl-3', 'pointcrawl-4',
      'pointcrawl-5', 'pointcrawl-6', 'pointcrawl-7', 'pointcrawl-8',
      'pointcrawl-9', 'pointcrawl-10', 'pointcrawl-11', 'pointcrawl-12',
    ];
    const signatures = seeds.map((seed) => pointcrawlSignature(generateAdventure({ seed }).pointcrawl));

    expect(new Set(signatures).size).toBe(signatures.length);
  });
});

function pointcrawlSignature(pointcrawl) {
  return JSON.stringify({
    nodes: pointcrawl.nodes.map((node) => [node.id, node.kind, node.label, node.x, node.y]),
    routes: pointcrawl.routes.map((route) => [route.from, route.to, route.label, route.risk]),
  });
}
