// @vitest-environment jsdom

import type { ReactNode } from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import type { TaggedNote } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { TagPage } from './TagPage.js';
import { TagsSection } from './TagsSection.js';

const TAGS = [
  { name: 'casa', count: 1 },
  { name: 'lavoro', count: 3 },
  { name: 'lavoro/clienti', count: 2 },
  { name: 'lavoro/clienti/acme', count: 1 },
];

const PAGE: TaggedNote[] = [
  {
    path: 'Diario.md',
    title: 'Diario',
    noteTagged: false,
    blocks: [{ line: 2, text: 'Chiamata con Acme #lavoro/clienti e #casa' }],
  },
  { path: 'Progetti/Piano.md', title: 'Piano', noteTagged: true, blocks: [] },
];

function wrap(node: ReactNode) {
  return render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">{node}</ThemeProvider>
    </I18nProvider>,
  );
}

describe('TagsSection', () => {
  afterEach(cleanup);

  it('shows the top tags with counts and opens one on click', () => {
    const onOpenTag = vi.fn();
    wrap(<TagsSection tags={TAGS} activeTag={null} onOpenTag={onOpenTag} />);
    const tree = screen.getByRole('tree', { name: 'Tags of the vault' });
    const items = within(tree).getAllByRole('treeitem');
    expect(items.map((item) => item.textContent)).toEqual(['casa1', 'lavoro3']);
    expect(items[1]!.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(items[1]!);
    expect(onOpenTag).toHaveBeenCalledWith('lavoro');
  });

  it('unfolds a branch with the arrow keys and keeps one tab stop', () => {
    wrap(<TagsSection tags={TAGS} activeTag="casa" onOpenTag={vi.fn()} />);
    const lavoro = screen.getByRole('treeitem', { name: /lavoro/ });
    fireEvent.keyDown(lavoro, { key: 'ArrowRight' });
    expect(lavoro.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByRole('treeitem').map((item) => item.getAttribute('data-path'))).toEqual([
      'casa',
      'lavoro',
      'lavoro/clienti',
    ]);
    const tabStops = screen.getAllByRole('treeitem').filter((item) => item.tabIndex === 0);
    expect(tabStops.map((item) => item.getAttribute('data-path'))).toEqual(['casa']);
    expect(screen.getByRole('treeitem', { name: /casa/ }).getAttribute('aria-current')).toBe('page');
  });

  it('explains how to add tags when there are none', () => {
    wrap(<TagsSection tags={[]} activeTag={null} onOpenTag={vi.fn()} />);
    expect(screen.getByText(/No tags yet/)).toBeTruthy();
  });
});

describe('TagPage', () => {
  let changeListener: (() => void) | null = null;
  const tagged = vi.fn();

  beforeEach(() => {
    tagged.mockReset();
    tagged.mockResolvedValue(PAGE);
    (window as unknown as { doku: unknown }).doku = {
      index: { tagged },
      vault: {
        onChange: (listener: () => void) => {
          changeListener = listener;
          return () => {
            changeListener = null;
          };
        },
      },
    };
  });
  afterEach(cleanup);

  async function renderPage(tag = 'lavoro') {
    const props = { onClose: vi.fn(), onOpenTag: vi.fn(), onOpenNote: vi.fn() };
    wrap(<TagPage tag={tag} tags={TAGS} {...props} />);
    await act(async () => undefined);
    return props;
  }

  it('lists notes and tagged blocks, and opens a note at a block', async () => {
    const props = await renderPage();
    expect(tagged).toHaveBeenCalledWith({ tag: 'lavoro' });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('lavoro');
    expect(screen.getByText('Notes: 2 · tagged blocks: 1')).toBeTruthy();
    expect(screen.getByText('#lavoro/clienti').tagName).toBe('MARK');
    expect(screen.getByText(/#casa/).tagName).not.toBe('MARK');
    expect(screen.getByText('Whole note')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /open at line 3/ }));
    expect(props.onOpenNote).toHaveBeenCalledWith('Diario.md', 2);
    fireEvent.click(screen.getByRole('button', { name: 'Piano' }));
    expect(props.onOpenNote).toHaveBeenLastCalledWith('Progetti/Piano.md');
  });

  it('offers child and parent tags, and closes with Escape', async () => {
    const props = await renderPage('lavoro/clienti');
    fireEvent.click(screen.getByRole('button', { name: /#acme/ }));
    expect(props.onOpenTag).toHaveBeenCalledWith('lavoro/clienti/acme');
    fireEvent.click(screen.getByRole('button', { name: 'lavoro' }));
    expect(props.onOpenTag).toHaveBeenLastCalledWith('lavoro');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }));
    fireEvent.keyDown(screen.getByTestId('tag-page'), { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalled();
  });

  it('reloads when the vault changes and reports errors', async () => {
    await renderPage();
    tagged.mockResolvedValueOnce([]);
    await act(async () => changeListener?.());
    expect(screen.getByText('No note carries this tag any more.')).toBeTruthy();
    tagged.mockRejectedValueOnce(new Error('index-failed'));
    await act(async () => changeListener?.());
    expect(screen.getByRole('alert').textContent).toContain('could not be read');
  });
});
