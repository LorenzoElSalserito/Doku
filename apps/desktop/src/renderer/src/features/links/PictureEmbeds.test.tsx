// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { PreviewBlocks } from '../outline/PreviewEmbed.js';
import { toFileUrl } from '../workspace/fileUrl.js';
import type { PreviewLinks } from './previewLinks.js';

/** `![[map.png]]` draws the picture the vault has under that name, as the PDF prints it. */
const FOUND: Record<string, string | null> = {
  'coast.png': 'file:///vault/Photos/coast.png',
  'map.png': 'file:///vault/Atlas/img/map.png',
  'gone.png': null,
};

function links(): PreviewLinks {
  return {
    statusOf: (link) => (FOUND[link.target] === null ? 'missing' : 'resolved'),
    activate: vi.fn(),
    hover: vi.fn(),
    labels: { missing: 'Missing' },
    picture: (link) => FOUND[link.target],
  };
}

const blocks = (load = vi.fn(async () => null)): PreviewBlocks => ({
  load,
  blockText: () => undefined,
  revision: 0,
  trail: ['Note.md#'],
  openNote: vi.fn(),
  createNote: async () => undefined,
  notify: () => undefined,
  labels: { from: 'From {{title}}', loop: 'Loop', missing: 'Not found', loading: 'Loading', callouts: {} as PreviewBlocks['labels']['callouts'] },
});

describe('pictures embedded with ![[…]]', () => {
  afterEach(cleanup);

  it('draws a picture alone on its line, never as a missing note', () => {
    const load = vi.fn(async () => null);
    render(<MarkdownPreview content={'![[coast.png]]\n'} emptyLabel="" links={links()} blocks={blocks(load)} />);
    const picture = screen.getByRole('img', { name: 'coast.png' });
    expect(picture.getAttribute('src')).toBe('file:///vault/Photos/coast.png');
    expect(screen.queryByText('Not found')).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('draws pictures inside a sentence, with their text or their size', () => {
    render(<MarkdownPreview content={'A ![[map.png|The map]] and ![[coast.png|240x120]].'} emptyLabel="" links={links()} />);
    expect(screen.getByRole('img', { name: 'The map' }).getAttribute('src')).toBe('file:///vault/Atlas/img/map.png');
    const sized = screen.getByRole('img', { name: 'coast.png' });
    expect([sized.getAttribute('width'), sized.getAttribute('height')]).toEqual(['240', '120']);
  });

  it('keeps a missing picture as a link, and waits for the index quietly', () => {
    render(<MarkdownPreview content={'![[gone.png]] ![[later.png]]'} emptyLabel="" links={links()} />);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    expect(screen.getByRole('link', { name: 'gone.png' })).toBeTruthy();
    expect(screen.getByText('later.png').className).toContain('markdown-preview__image-fallback');
  });

  it('writes file URLs that keep # and ? in a name', () => {
    expect(toFileUrl('/vault/a #1?.png')).toBe('file:///vault/a%20%231%3F.png');
    expect(toFileUrl('C:\\Vault\\map.png')).toBe('file:///C:/Vault/map.png');
  });
});

describe('asking the index about picture embeds', () => {
  it('asks for embedded pictures apart from links to the same file', async () => {
    const { extractLinkTargets, linkKey } = await import('./linkSyntax.js');
    expect(extractLinkTargets('![[map.png]] [[map.png]] ![[Note]]')).toEqual([
      { kind: 'embed', target: 'map.png' },
      { kind: 'wiki', target: 'map.png' },
      { kind: 'wiki', target: 'Note' },
    ]);
    expect(linkKey('embed', 'map.png')).not.toBe(linkKey('wiki', 'map.png'));
    expect(linkKey('embed', 'Note')).toBe(linkKey('wiki', 'Note'));
  });
});
