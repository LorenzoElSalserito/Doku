// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COMMAND_DEFINITIONS, DEFAULT_FEATURE_FLAGS } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { dictionaries } from '../../i18n/dictionaries/index.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { GuideDialog } from './GuideDialog.js';

vi.mock('../workspace/MarkdownPreview.js', () => ({ MarkdownPreview: () => null }));

const LANGUAGES = ['en', 'it', 'es', 'de', 'fr', 'pt'] as const;

const ALL_ON = { ...DEFAULT_FEATURE_FLAGS, search: true, vault: true, journal: true };

function shortcutTables(language: (typeof LANGUAGES)[number], flags = ALL_ON) {
  render(
    <I18nProvider language={language}>
      <ThemeProvider preference="light">
        <FeatureFlagsProvider flags={flags}>
          <GuideDialog open onClose={vi.fn()} />
        </FeatureFlagsProvider>
      </ThemeProvider>
    </I18nProvider>,
  );
  const nav = screen.getByRole('navigation');
  const title = dictionaries[language].guideCenter.sections.shortcuts.title;
  fireEvent.click(within(nav).getByRole('button', { name: new RegExp(title) }));
  return screen.getAllByRole('table');
}

describe('Guide shortcuts with the command palette on', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
  });
  afterEach(cleanup);

  it.each(LANGUAGES)('lists every command shortcut once, in %s', (language) => {
    const tables = shortcutTables(language);
    // The section's own keys, then the commands, under a heading that names their table.
    expect(tables).toHaveLength(2);
    expect(tables[1]).toHaveAccessibleName(dictionaries[language].guideCenter.commandShortcutsTitle);
    const rows = tables
      .flatMap((table) => within(table).getAllByRole('row'))
      .map((row) => [...row.querySelectorAll('kbd')].map((key) => key.textContent).join('+'));
    for (const definition of COMMAND_DEFINITIONS) {
      const shortcut = 'shortcut' in definition ? definition.shortcut : undefined;
      if (!shortcut) continue;
      const keys = shortcut.replace('Mod', 'Ctrl/Cmd');
      expect(rows.filter((row) => row === keys), `${definition.id} (${keys})`).toHaveLength(1);
    }
  });

  it('leaves out the keys of features that are off', () => {
    const [, commands] = shortcutTables('en', { ...ALL_ON, vault: false, journal: false });
    const keys = within(commands!)
      .getAllByRole('row')
      .map((row) => [...row.querySelectorAll('kbd')].map((key) => key.textContent).join('+'));
    expect(keys).toContain('Ctrl/Cmd+K');
    for (const off of ['Ctrl/Cmd+O', 'Ctrl/Cmd+Shift+F', 'Ctrl/Cmd+Shift+D', 'Ctrl/Cmd+Enter']) expect(keys).not.toContain(off);
  });

  it('names the palette in the words of the palette', () => {
    const [, commands] = shortcutTables('en');
    expect(within(commands!).getByText('Command palette')).toBeInTheDocument();
    expect(within(commands!).getByText('Go to note')).toBeInTheDocument();
  });
});
