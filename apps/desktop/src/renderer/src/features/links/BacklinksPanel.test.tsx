// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { BacklinksPanel } from './BacklinksPanel.js';

const BACKLINKS = [
  { sourcePath: 'a/Diario.md', sourceTitle: 'Diario', line: 0, context: 'Oggi ho visto [[Lorenzo]].' },
  { sourcePath: 'a/Diario.md', sourceTitle: 'Diario', line: 4, context: 'Ancora [[Lorenzo]] al lavoro.' },
  { sourcePath: 'Progetti.md', sourceTitle: 'Progetti', line: 2, context: 'Con [[Lorenzo|Lori]].' },
];
const UNLINKED = [
  {
    sourcePath: 'Note.md',
    sourceTitle: 'Note',
    line: 1,
    start: 4,
    end: 11,
    text: 'lorenzo',
    context: 'Con lorenzo oggi',
  },
];

function renderPanel(props: Partial<Parameters<typeof BacklinksPanel>[0]> = {}) {
  const onOpenNote = vi.fn();
  const onLinkMention = vi.fn();
  render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <BacklinksPanel
          notePath="Lorenzo.md"
          backlinks={BACKLINKS}
          unlinked={UNLINKED}
          loading={false}
          onOpenNote={onOpenNote}
          onLinkMention={onLinkMention}
          {...props}
        />
      </ThemeProvider>
    </I18nProvider>,
  );
  return { onOpenNote, onLinkMention };
}

/** Context lines as read: links show their label, not their syntax. */
function contexts(): string[] {
  return [...document.querySelectorAll('.links-panel__context')].map((line) => line.textContent ?? '');
}

describe('BacklinksPanel', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('groups linked references by note with counts and context', () => {
    const { onOpenNote } = renderPanel();
    const linked = screen.getByRole('button', { name: /Linked references/ });
    expect(linked.textContent).toContain('3');
    const diario = screen.getByRole('button', { name: /Diario.*2 references/ });
    expect(contexts()).toContain('Ancora Lorenzo al lavoro.');
    expect(screen.getAllByText('Lorenzo', { selector: '.links-panel__ref' }).length).toBeGreaterThan(0);
    fireEvent.click(diario);
    expect(onOpenNote).toHaveBeenCalledWith('a/Diario.md');
  });

  it('filters both sections', () => {
    renderPanel();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Filter references' }), { target: { value: 'lori' } });
    expect(contexts()).not.toContain('Oggi ho visto Lorenzo.');
    expect(contexts()).toContain('Con Lori.');
    expect(screen.getAllByText('No reference matches the filter.')).toHaveLength(1);
  });

  it('marks unlinked mentions and offers Link', () => {
    const { onLinkMention } = renderPanel();
    const list = screen.getByRole('button', { name: /Unlinked references/ }).closest('section')!;
    expect(within(list).getByText('lorenzo').tagName).toBe('MARK');
    fireEvent.click(within(list).getByRole('button', { name: 'Link: lorenzo — Note' }));
    expect(onLinkMention).toHaveBeenCalledWith(UNLINKED[0]);
  });

  it('explains when the note is not in the vault', () => {
    renderPanel({ notePath: null });
    expect(screen.getByText('Open a note from the vault to see who mentions it.')).toBeTruthy();
  });
});
