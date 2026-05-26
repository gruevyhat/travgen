import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App, { appStateFromSearch, buildSkillEntries, formatCharacterMarkdown, parseCharacterMarkdown, queryForActiveState } from './App.jsx';
import { CharacterBuilder } from './CharacterBuilder.jsx';
import { generateCharacter } from './generators/character.js';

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
    expect(markup).toContain('aria-label="Upload Markdown"');
    expect(markup).toContain('Play assets');
    expect(markup).toContain('Contacts');
    expect(markup).toContain('Enemies');
    expect(markup).toContain('Tech Level');
    expect(markup).toContain('Psi Tech');
  });

  it('hydrates generator state from URL search params', () => {
    const state = appStateFromSearch('?tool=character&seed=bead1234&terms=4&psi=science+fantasy&race=Vargr&exp=psion,agent&path=Agent:Law+Enforcement');

    expect(state.active).toBe('Character');
    expect(state.characterForm.seed).toBe('bead1234');
    expect(state.characterForm.terms).toBe(4);
    expect(state.characterForm.psi).toBe('science fantasy');
    expect(state.characterForm.race).toBe('Vargr');
    expect(state.characterForm.expansions.psion).toBe(true);
    expect(state.characterForm.expansions.agent).toBe(true);
    expect(state.characterForm.careerPlan[0]).toEqual({ career: 'Agent', spec: 'Law Enforcement' });
  });

  it('renders race choices in the interactive build starting options', () => {
    const markup = renderToString(<CharacterBuilder onViewCharacter={() => {}} />);

    expect(markup).toContain('Starting Options');
    expect(markup).toContain('<span>Race</span>');
    expect(markup).toContain('Aslan');
    expect(markup).toContain('Vargr');
    expect(markup).toContain('Uplifted Dolphin');
  });

  it('uses traditional psi as the default character option', () => {
    const state = appStateFromSearch('?tool=character');

    expect(state.characterForm.psi).toBe('traditional');
  });

  it('adds expanded Psion skills only when known and psionic talents only when known', () => {
    const withoutBook = buildSkillEntries({});
    const withBook = buildSkillEntries({}, { psionBookEnabled: true });
    const withDiscipline = buildSkillEntries({ Discipline: 0 }, { psionBookEnabled: true });
    const withLoreSpecialty = buildSkillEntries({ 'Lore (order)': 0 }, { psionBookEnabled: true });
    const withTalent = buildSkillEntries({ Telepathy: 0 }, { psionBookEnabled: true });

    expect(withoutBook.some((entry) => entry.base === 'Discipline')).toBe(false);
    expect(withBook.some((entry) => entry.base === 'Discipline')).toBe(false);
    expect(withDiscipline.find((entry) => entry.base === 'Discipline')).toMatchObject({
      level: 0,
      absent: false,
    });
    expect(withLoreSpecialty.find((entry) => entry.base === 'Lore')).toMatchObject({
      level: 0,
      absent: false,
      specs: [],
    });
    expect(withBook.some((entry) => entry.base === 'Telepathy')).toBe(false);
    expect(withTalent.find((entry) => entry.base === 'Telepathy')).toMatchObject({
      level: 0,
      absent: false,
    });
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
          race: 'Aslan',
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
    expect(params.get('race')).toBe('Aslan');
    expect(params.get('exp')).toBe('psion');
    expect(params.get('path').split('::')[0]).toBe('Agent:Law Enforcement');
  });

  it('exports sheet-only character markdown with the career transcript', () => {
    const character = generateCharacter({ seed: 'markdown-export', terms: 2, personality: true });
    const markdown = formatCharacterMarkdown(character);

    expect(markdown).toContain('## Character Record');
    expect(markdown).toContain('## Characteristics');
    expect(markdown).toContain('## Career History');
    expect(markdown).toContain('## Build Transcript');
    expect(markdown).toContain('### Term 1:');
    expect(markdown).not.toContain('## Bio');
    expect(markdown).not.toContain('## Benefits');
    expect(markdown).not.toContain('## Personality');
  });

  it('parses edited character markdown back into renderable sheet data', () => {
    const character = generateCharacter({ seed: 'markdown-upload', terms: 2 });
    const markdown = formatCharacterMarkdown(character)
      .replace(/^# .+ \[/m, '# Uploaded Name [')
      .replace(/^- Cash: .+$/m, '- Cash: 42 Cr.')
      .replace(/^- Seed: .+$/m, '- Seed: uploaded-seed')
      .replace(/\| Admin \| [^|]+ \|/, '| Admin | 2 |');

    const parsed = parseCharacterMarkdown(markdown);

    expect(parsed.name).toBe('Uploaded Name');
    expect(parsed.cash).toBe(42);
    expect(parsed.seed).toBe('uploaded-seed');
    expect(parsed.skills.Admin).toBe(2);
    expect(parsed.terms.length).toBe(character.terms.length);
    expect(parsed.careerHistory.length).toBe(character.careerHistory.length);
  });
});
