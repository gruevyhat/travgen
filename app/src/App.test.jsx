import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App, { appStateFromSearch, queryForActiveState } from './App.jsx';

describe('App', () => {
  it('exports a React component', () => {
    expect(App).toBeTypeOf('function');
  });

  it('renders the application shell', () => {
    const markup = renderToString(<App />);

    expect(markup).toContain('Travgen frontier office');
    expect(markup).toContain('Character Generator');
    expect(markup).toContain('Character record');
    expect(markup).toContain('aria-label="Reroll"');
    expect(markup).toContain('aria-keyshortcuts="R"');
    expect(markup).toContain('Play assets');
    expect(markup).toContain('Contacts');
    expect(markup).toContain('Enemies');
    expect(markup).toContain('Tech Level');
  });

  it('hydrates generator state from URL search params', () => {
    const state = appStateFromSearch('?tool=character&seed=bead1234&terms=4&psi=science+fantasy&exp=psion,agent&path=Agent:Law+Enforcement');

    expect(state.active).toBe('Character');
    expect(state.characterForm.seed).toBe('bead1234');
    expect(state.characterForm.terms).toBe(4);
    expect(state.characterForm.psi).toBe('science fantasy');
    expect(state.characterForm.expansions.psion).toBe(true);
    expect(state.characterForm.expansions.agent).toBe(true);
    expect(state.characterForm.careerPlan[0]).toEqual({ career: 'Agent', spec: 'Law Enforcement' });
  });

  it('serializes generated share links with seed and character options', () => {
    const params = queryForActiveState(
      'Character',
      {
        characterForm: {
          seed: '',
          method: 'heroic',
          psi: 'traditional',
          terms: 4,
          name: 'Test Name',
          gender: '',
          ethnicity: '',
          homeworld: '',
          campaignMode: 'standard',
          upp: '',
          randAge: false,
          personality: true,
          showHistory: false,
          expansions: { psion: true },
          careerPlan: [{ career: 'Agent', spec: 'Law Enforcement' }],
        },
      },
      { character: { seed: 'abcd1234' } },
    );

    expect(params.get('tool')).toBe('character');
    expect(params.get('seed')).toBe('abcd1234');
    expect(params.get('method')).toBe('heroic');
    expect(params.get('psi')).toBe('traditional');
    expect(params.get('terms')).toBe('4');
    expect(params.get('exp')).toBe('psion');
    expect(params.get('path').split('::')[0]).toBe('Agent:Law Enforcement');
  });
});
