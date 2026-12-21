// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { besideNote, withNotePictures } from './notePictures.js';

/** The PDF of a note prints the pictures its preview shows, found the same way. */
function fakeIndex(answers: Record<string, { status: 'resolved'; path: string } | { status: 'missing' } | { status: 'ambiguous'; candidates: string[] }>) {
  const resolveLinks = vi.fn(async ({ links }: { links: { kind: string; target: string }[] }) =>
    links.map((link) => answers[link.target] ?? { status: 'missing' as const }),
  );
  (window as unknown as { doku: unknown }).doku = { index: { resolveLinks } };
  return resolveLinks;
}

describe('pictures of a note for its PDF', () => {
  afterEach(() => {
    delete (window as unknown as { doku?: unknown }).doku;
  });

  it('places embeds where the index finds them and relative pictures beside the note', async () => {
    const resolveLinks = fakeIndex({ 'coast.png': { status: 'resolved', path: 'Photos/coast.png' }, 'twin.png': { status: 'ambiguous', candidates: ['A/twin.png', 'B/twin.png'] } });
    const note = '![[coast.png]] ![[twin.png]] ![Map](img/map.png) ![Up](../../shared/logo.png)\n';
    const printed = await withNotePictures(note, '/home/ada/Vault/Atlas/Plan.md', { root: '/home/ada/Vault/', notePath: 'Atlas/Plan.md' });
    expect(printed).toBe(
      '![](</home/ada/Vault/Photos/coast.png>) ![[twin.png]] ![Map](</home/ada/Vault/Atlas/img/map.png>) ![Up](</home/ada/shared/logo.png>)\n',
    );
    expect(resolveLinks).toHaveBeenCalledWith({ from: 'Atlas/Plan.md', links: [{ kind: 'embed', target: 'coast.png' }, { kind: 'embed', target: 'twin.png' }] });
  });

  it('asks the index nothing when the note embeds no pictures', async () => {
    const resolveLinks = fakeIndex({});
    const note = '# Plan\n\n![Map](img/map.png) and [[Other]]\n';
    await withNotePictures(note, '/v/Plan.md', { root: '/v', notePath: 'Plan.md' });
    expect(resolveLinks).not.toHaveBeenCalled();
  });

  it('outside a vault places relative pictures only', async () => {
    const printed = await withNotePictures('![[coast.png]] ![A](<photos/a b.png>)\n', 'C:\\Users\\Ada\\Trip\\Day 1.md', null);
    expect(printed).toBe('![[coast.png]] ![A](<C:/Users/Ada/Trip/photos/a b.png>)\n');
  });

  it('reads a relative path as the preview URL does', () => {
    expect(besideNote('/v/a/Note.md', '100% #1?.png')).toBe('/v/a/100% #1?.png');
    expect(besideNote('/v/a/Note.md', './b/../c.png')).toBe('/v/a/c.png');
    expect(besideNote('//server/share/Note.md', 'x.png')).toBe('//server/share/x.png');
  });
});
