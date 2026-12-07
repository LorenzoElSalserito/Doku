// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { PreviewLinks } from './previewLinks.js';
import { popoverText } from './LinkPreviewPopover.js';

function links(statuses: Record<string, 'resolved' | 'missing' | 'ambiguous'>): PreviewLinks {
  return {
    statusOf: (link) => statuses[`${link.kind}:${link.target}`] ?? 'pending',
    activate: vi.fn(),
    hover: vi.fn(),
    labels: { missing: 'Missing note: click to create it' },
  };
}

describe('note links in the preview', () => {
  afterEach(cleanup);

  it('leaves [[...]] as text when links are off (v1 preview)', () => {
    render(<MarkdownPreview content="Vedi [[Nota]]." emptyLabel="" />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Vedi [[Nota]].')).toBeTruthy();
  });

  it('draws resolved, missing and block links and follows them', () => {
    const handlers = links({ 'wiki:Nota': 'resolved', 'wiki:Altra': 'missing', 'blockRef:abc': 'resolved' });
    render(
      <MarkdownPreview
        content={'Vedi [[Nota#Parte|la nota]], [[Altra]] e ((abc)) e [file](Nota.md).'}
        emptyLabel=""
        links={handlers}
      />,
    );
    const resolved = screen.getByRole('link', { name: 'la nota' });
    expect(resolved.getAttribute('data-link-status')).toBe('resolved');
    const missing = screen.getByRole('link', { name: 'Altra' });
    expect(missing.className).toContain('markdown-preview__note-link--missing');
    expect(missing.getAttribute('title')).toBe('Missing note: click to create it');
    expect(screen.getByRole('link', { name: '((abc))' }).getAttribute('data-doku-link')).toBe('blockRef');
    expect(screen.getByRole('link', { name: 'file' }).getAttribute('data-doku-link')).toBe('markdown');

    fireEvent.click(resolved, { shiftKey: true });
    expect(handlers.activate).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'wiki', target: 'Nota', heading: 'Parte', alias: 'la nota' }),
      { newPane: true },
    );
  });

  it('keeps external links external', () => {
    render(<MarkdownPreview content="[sito](https://example.org)" emptyLabel="" links={links({})} />);
    const external = screen.getByRole('link', { name: 'sito' });
    expect(external.getAttribute('href')).toBe('https://example.org');
    expect(external.getAttribute('data-doku-link')).toBeNull();
  });

  it('hides the block id that ends a paragraph or list item', () => {
    const { container } = render(
      <MarkdownPreview content={'Un paragrafo ^para\n\n- Obiettivo ^goal\n- costo 2^10'} emptyLabel="" links={links({})} />,
    );
    expect(container.textContent).toContain('Un paragrafo');
    expect(container.textContent).not.toContain('^para');
    expect(container.textContent).not.toContain('^goal');
    expect(container.textContent).toContain('costo 2^10');
  });
});

describe('link popover text', () => {
  it('drops a heading that repeats the title and the block ids', () => {
    expect(popoverText('# Progetto\n\nIl progetto.\n\n- Obiettivo ^goal', 'progetto')).toBe(
      'Il progetto.\n\n- Obiettivo',
    );
    expect(popoverText('## Altro\n\nTesto', 'Progetto')).toBe('## Altro\n\nTesto');
  });
});
