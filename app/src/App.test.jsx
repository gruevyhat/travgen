import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App, { appStateFromSearch, buildSkillEntries, formatCharacterMarkdown, parseCharacterMarkdown, queryForActiveState } from './App.jsx';
import { CharacterBuilder } from './CharacterBuilder.jsx';
import { generateCharacter } from './generators/character.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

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
    expect(markup).toContain('aria-label="Build options"');
    expect(markup).toContain('aria-label="Upload Markdown"');
    expect(markup).toContain('aria-label="Edit character sheet"');
    expect(markup).not.toContain('aria-label="Character build options"');
    expect(markup).toContain('Play assets');
    expect(markup).toContain('Contacts');
    expect(markup).toContain('Enemies');
    expect(markup).toContain('Tech Level');
    expect(markup).toContain('Psi Tech');
  });

  it('renders the world schematic on the World generator', () => {
    const previousUrl = window.location.href;
    try {
      window.history.pushState(null, '', '?tool=world&seed=world-schematic');
      const markup = renderToString(<App />);

      expect(markup).toContain('World Generator');
      expect(markup).toContain('role="img"');
      expect(markup).toContain('schematic');
      expect(markup).not.toContain('WORLD SCHEMATIC');
      expect(markup).not.toContain('COMPOSITION');
      expect(markup).not.toContain('LAND MASSES');
    } finally {
      window.history.pushState(null, '', previousUrl);
    }
  });

  it('keeps spaceship schematics separate from world schematics', () => {
    const previousUrl = window.location.href;
    try {
      window.history.pushState(null, '', '?tool=spaceship&seed=ship-schematic');
      const markup = renderToString(<App />);

      expect(markup).toContain('Spaceship Generator');
      expect(markup).toContain('DECK KEY');
      expect(markup).not.toContain('WORLD SCHEMATIC');
    } finally {
      window.history.pushState(null, '', previousUrl);
    }
  });

  it('renders the pointcrawl map on the Adventure generator', () => {
    const previousUrl = window.location.href;
    try {
      window.history.pushState(null, '', '?tool=adventure&seed=pointcrawl-demo');
      const markup = renderToString(<App />);

      expect(markup).toContain('Adventure Generator');
      expect(markup).toContain('Pointcrawl Map');
      expect(markup).toContain('aria-label="Pointcrawl routes"');
      expect(markup).toContain('role="img"');
      expect(markup).toContain('Objective');
      expect(markup).toContain('Opposition');
    } finally {
      window.history.pushState(null, '', previousUrl);
    }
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

  it('lets edited sheet markdown replace the rendered character sheet', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    try {
      await act(async () => {
        root.render(<App />);
      });

      const editButton = container.querySelector('button[aria-label="Edit character sheet"]');
      expect(editButton).not.toBeNull();

      await act(async () => {
        editButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      const textarea = container.querySelector('textarea[aria-label="Character sheet markdown"]');
      expect(textarea).not.toBeNull();

      const editedMarkdown = textarea.value
        .replace(/^# .+ \[/m, '# Editable Name [')
        .replace(/^- Cash: .+$/m, '- Cash: 99 Cr.')
        .replace(/^- Seed: .+$/m, '- Seed: editable-seed');
      const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;

      await act(async () => {
        valueSetter.call(textarea, editedMarkdown);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      });

      const applyButton = [...container.querySelectorAll('button')]
        .find((button) => button.textContent === 'Apply');
      expect(applyButton).not.toBeNull();

      await act(async () => {
        applyButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      expect(container.textContent).toContain('Editable Name');
      expect(container.textContent).toContain('99 Cr.');
      expect(container.textContent).toContain('editable-seed');
      expect(container.textContent).toContain('Build Transcript');
      expect(container.textContent).toContain('Sheet edits applied.');
    } finally {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    }
  });

  it('opens character build options from the gear icon', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    try {
      await act(async () => {
        root.render(<App />);
      });

      expect(container.querySelector('section[aria-label="Character build options"]')).toBeNull();

      const optionsButton = container.querySelector('button[aria-label="Build options"]');
      expect(optionsButton).not.toBeNull();

      await act(async () => {
        optionsButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      expect(container.querySelector('section[aria-label="Character build options"]')).not.toBeNull();
      expect(container.textContent).toContain('Build Options');
      expect(container.querySelector('button[aria-label="Close build options"]')).not.toBeNull();

      const cancelButton = [...container.querySelectorAll('button')]
        .find((button) => button.textContent === 'Cancel');
      expect(cancelButton).not.toBeNull();

      await act(async () => {
        cancelButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      expect(container.querySelector('section[aria-label="Character build options"]')).toBeNull();
    } finally {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    }
  });
});
