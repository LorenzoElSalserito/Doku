// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEATURE_FLAGS, RELEASED_FEATURE_FLAGS, type FeatureFlags } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { dictionaries } from '../../i18n/dictionaries/index.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { GuideDialog } from './GuideDialog.js';

vi.mock('../workspace/MarkdownPreview.js', () => ({ MarkdownPreview: () => null }));

const LANGUAGES = ['en', 'it', 'es', 'de', 'fr', 'pt'] as const;

/** The sections that explain a feature you can turn off, and the flag of each. */
const FEATURE_SECTIONS = {
  notes: 'vault',
  search: 'search',
  properties: 'properties',
  outline: 'outline',
  journal: 'journal',
  queries: 'queries',
  templates: 'templates',
  graph: 'graph',
  cards: 'cards',
  canvas: 'canvas',
  pdf: 'pdf',
  history: 'history',
  scripts: 'scripts',
  importExport: 'import',
} as const;

const ALL_ON = Object.fromEntries(RELEASED_FEATURE_FLAGS.map((id) => [id, true])) as FeatureFlags;

function renderGuide(
  language: (typeof LANGUAGES)[number],
  flags: FeatureFlags,
  onTurnOn?: (flags: string[]) => void,
) {
  return render(
    <I18nProvider language={language}>
      <ThemeProvider preference="light">
        <FeatureFlagsProvider flags={flags}>
          <GuideDialog open onClose={vi.fn()} onTurnOn={onTurnOn} />
        </FeatureFlagsProvider>
      </ThemeProvider>
    </I18nProvider>,
  );
}

describe('Guide tutorials', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    window.sessionStorage.clear();
  });
  afterEach(cleanup);

  it.each(LANGUAGES)('gives every feature section a numbered tutorial, in %s', (language) => {
    const copy = dictionaries[language].guideCenter;
    renderGuide(language, ALL_ON);
    const nav = screen.getByRole('navigation', { name: copy.navLabel });
    for (const id of Object.keys(FEATURE_SECTIONS) as Array<keyof typeof FEATURE_SECTIONS>) {
      const section = copy.sections[id];
      // By the exact title: "PDF" is also part of "Export to PDF".
      const button = within(nav)
        .getAllByRole('button')
        .find((item) => item.querySelector('.guide-center__nav-title')?.textContent === section.title);
      fireEvent.click(button!);
      const tutorial = screen.getByRole('region', { name: copy.stepsTitle });
      const steps = within(tutorial).getAllByRole('listitem');
      expect(steps.length, `${language}:${id}`).toBe(section.steps.length);
      expect(steps.length, `${language}:${id}`).toBeGreaterThanOrEqual(4);
      expect(tutorial.querySelector('ol')).not.toBeNull();
    }
  });

  it('has the same tutorials, step for step, in every language', () => {
    const english = dictionaries.en.guideCenter.sections;
    for (const language of LANGUAGES) {
      const sections = dictionaries[language].guideCenter.sections;
      for (const id of Object.keys(FEATURE_SECTIONS) as Array<keyof typeof FEATURE_SECTIONS>) {
        expect(sections[id].steps.length, `${language}:${id}`).toBe(english[id].steps.length);
        for (const step of sections[id].steps) expect(step.trim(), `${language}:${id}`).not.toBe('');
      }
    }
  });

  it('lists the features that are off in the quick start, and turns one on', () => {
    const onTurnOn = vi.fn();
    const flags = { ...DEFAULT_FEATURE_FLAGS, vault: true, links: true, search: true };
    const view = renderGuide('en', flags, onTurnOn);
    const copy = dictionaries.en.guideCenter;
    const panel = screen.getByRole('region', { name: copy.offTitle });
    // Vault and search are on: every other feature is offered.
    const offered = within(panel).getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    expect(offered).toHaveLength(12);
    expect(offered).not.toContain(`Turn on ${copy.sections.notes.title}`);
    expect(offered).toContain(`Turn on ${copy.sections.graph.title}`);

    fireEvent.click(within(panel).getByRole('button', { name: `Turn on ${copy.sections.graph.title}` }));
    expect(onTurnOn).toHaveBeenCalledWith(['graph', 'vault', 'links']);

    // The flag arrives: the guide opens the graph section, with its tutorial.
    view.rerender(
      <I18nProvider language="en">
        <ThemeProvider preference="light">
          <FeatureFlagsProvider flags={{ ...flags, graph: true }}>
            <GuideDialog open onClose={vi.fn()} onTurnOn={onTurnOn} />
          </FeatureFlagsProvider>
        </ThemeProvider>
      </I18nProvider>,
    );
    expect(screen.getByRole('heading', { level: 3, name: copy.sections.graph.title })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: copy.stepsTitle })).toBeInTheDocument();
  });

  it('turns the vault on with its links', () => {
    const onTurnOn = vi.fn();
    renderGuide('en', DEFAULT_FEATURE_FLAGS, onTurnOn);
    const copy = dictionaries.en.guideCenter;
    fireEvent.click(screen.getByRole('button', { name: `Turn on ${copy.sections.notes.title}` }));
    expect(onTurnOn).toHaveBeenCalledWith(['vault', 'links']);
  });

  it('says where to turn features on even without the button, and nothing when all are on', () => {
    const copy = dictionaries.it.guideCenter;
    renderGuide('it', DEFAULT_FEATURE_FLAGS);
    const panel = screen.getByRole('region', { name: copy.offTitle });
    expect(within(panel).getByText(copy.offBody)).toBeInTheDocument();
    expect(within(panel).queryAllByRole('button')).toHaveLength(0);
    expect(within(panel).getAllByRole('listitem')).toHaveLength(Object.keys(FEATURE_SECTIONS).length);
    cleanup();

    renderGuide('it', ALL_ON, vi.fn());
    expect(screen.queryByRole('region', { name: copy.offTitle })).toBeNull();
  });

  it('finds a section by the words of its tutorial', () => {
    renderGuide('en', ALL_ON);
    fireEvent.change(screen.getByLabelText('Search the guide'), { target: { value: 'Come back on the following days' } });
    const nav = screen.getByRole('navigation', { name: 'Guide sections' });
    expect(within(nav).getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 3, name: 'Flashcards' })).toBeInTheDocument();
  });
});
