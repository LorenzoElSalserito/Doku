// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TransclusionRef, TransclusionSource } from '@doku/domain';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import { OutlineBar } from './OutlineBar.js';
import type { PreviewBlocks } from './PreviewEmbed.js';

const SOURCES: Record<string, TransclusionSource> = {
  goal: { path: 'Progetto.md', title: 'Progetto', markdown: '- Obiettivo\n  - Rilascio' },
  Self: { path: 'Self.md', title: 'Self', markdown: 'Testo\n\n![[Self]]' },
};

function blocks(overrides: Partial<PreviewBlocks> = {}): PreviewBlocks {
  return {
    load: vi.fn(async (ref: TransclusionRef) => SOURCES[ref.kind === 'block' ? ref.id : ref.target] ?? null),
    blockText: (id) => (id === 'goal' ? 'Obiettivo' : undefined),
    revision: 0,
    trail: ['Self.md#'],
    openNote: vi.fn(),
    createNote: vi.fn(async () => undefined),
    notify: vi.fn(),
    labels: {
      from: 'From {{title}}',
      loop: 'Shown only once.',
      missing: 'Not found.',
      loading: 'Loading…',
      callouts: { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution' },
    },
    ...overrides,
  };
}

const LINKS: PreviewLinks = {
  statusOf: () => 'resolved',
  activate: vi.fn(),
  hover: vi.fn(),
  labels: { missing: 'Missing' },
};

function preview(content: string, options: { blocks?: PreviewBlocks; links?: PreviewLinks } = {}) {
  return render(
    <I18nProvider language="en">
      <MarkdownPreview content={content} emptyLabel="" links={options.links ?? LINKS} blocks={options.blocks} />
    </I18nProvider>,
  );
}

describe('blocks in the preview', () => {
  beforeEach(() => {
    (window as unknown as { doku: unknown }).doku = {
      vault: { onChange: () => () => undefined },
      index: { resolveLinks: vi.fn(async () => []), excerpt: vi.fn() },
    };
  });
  afterEach(cleanup);

  it('keeps embeds and callouts as written without the feature', () => {
    const { container } = preview('{{embed ((goal))}}\n\n> [!NOTE]\n> Testo');
    expect(container.textContent).toContain('{{embed');
    expect(container.querySelector('blockquote')?.textContent).toContain('[!NOTE]');
    expect(screen.getByRole('link', { name: '((goal))' })).toBeTruthy();
  });

  it('shows a block reference as the block text', () => {
    preview('Il punto: ((goal)).', { blocks: blocks() });
    const link = screen.getByRole('link', { name: 'Obiettivo' });
    expect(link.getAttribute('data-doku-link')).toBe('blockRef');
    expect(link.className).toContain('markdown-preview__blockref');
  });

  it('frames an embed under its note and opens the note from the header', async () => {
    const options = blocks();
    preview('{{embed ((goal))}}', { blocks: options });
    expect(screen.getByRole('note').textContent).toBe('Loading…');
    const region = await screen.findByRole('region', { name: 'From Progetto' });
    expect(within(region).getByText('Obiettivo')).toBeTruthy();
    expect(within(region).getByText('Rilascio')).toBeTruthy();
    fireEvent.click(within(region).getByRole('button', { name: 'From Progetto' }));
    expect(options.openNote).toHaveBeenCalledWith('Progetto.md');
  });

  it('stops an embed that contains itself and marks a missing one', async () => {
    preview('![[Self]]\n\n![[Gone]]', { blocks: blocks() });
    const self = await screen.findByRole('region', { name: 'From Self' });
    expect(within(self).getByText('Shown only once.')).toBeTruthy();
    expect(await screen.findByText('Not found.')).toBeTruthy();
  });

  it('draws callouts with their title or their type', () => {
    preview('> [!WARNING] Da rivedere\n> Le date.\n\n> [!TIP]\n> Prova.\n\n> [!NOTE]', { blocks: blocks() });
    const warning = screen.getByRole('complementary', { name: 'Da rivedere' });
    expect(warning.className).toContain('markdown-preview__callout--warning');
    expect(within(warning).getByText('Le date.')).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Tip' }).textContent).toContain('Prova.');
    expect(screen.getByRole('complementary', { name: 'Note' }).querySelectorAll('p')).toHaveLength(1);
  });
});

describe('OutlineBar', () => {
  afterEach(cleanup);
  const labels = { breadcrumb: 'Path', wholeNote: 'Whole note', looseText: 'Text outside the list.', convert: 'Convert' };

  it('renders nothing without zoom or loose text', () => {
    const { container } = render(
      <OutlineBar zoom={null} looseText={false} labels={labels} onZoom={vi.fn()} onConvert={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('zooms to each step of the path and back to the whole note', () => {
    const onZoom = vi.fn();
    render(
      <OutlineBar
        zoom={{ line: 4, title: 'Agenda', crumbs: [{ line: 0, title: 'Riunione' }] }}
        looseText
        labels={labels}
        onZoom={onZoom}
        onConvert={vi.fn()}
      />,
    );
    const nav = screen.getByRole('navigation', { name: 'Path' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Riunione' }));
    fireEvent.click(within(nav).getByRole('button', { name: 'Whole note' }));
    expect(onZoom.mock.calls).toEqual([[0], [null]]);
    expect(within(nav).getByText('Agenda').getAttribute('aria-current')).toBe('location');
    // While zoomed the notice about loose text waits.
    expect(screen.queryByText('Text outside the list.')).toBeNull();
  });

  it('offers to convert loose text', () => {
    const onConvert = vi.fn();
    render(<OutlineBar zoom={null} looseText labels={labels} onZoom={vi.fn()} onConvert={onConvert} />);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Convert' }));
    });
    expect(screen.getByRole('status').textContent).toContain('Text outside the list.');
    expect(onConvert).toHaveBeenCalledOnce();
  });
});
