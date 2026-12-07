import { describe, expect, it } from 'vitest';
import {
  applyTextEdits,
  createLinkCatalog,
  findUnlinkedMentions,
  folderDistance,
  isNoteLink,
  linkMentionEdit,
  linkSpanAt,
  planLinkRewrites,
  relativeVaultPath,
  resolveLink,
  wikiTarget,
  type LinkCatalog,
} from './index';

const VAULT = [
  { path: 'Home.md' },
  { path: 'Progetti/Doku.md', aliases: ['Editor', 'Doku App'] },
  { path: 'Progetti/Piano (2026).md' },
  { path: 'Archivio/Doku.md' },
  { path: 'Persone/Lorenzo.md', blockIds: ['abc123'] },
  { path: 'Persone/Città.md' },
  { path: 'a/b/Note.md' },
  { path: 'a/c/Note.md' },
  { path: 'Libri/Il nome della rosa.md' },
  { path: 'Note.v2.md' },
];

const catalog = createLinkCatalog(VAULT);

function resolve(target: string, from = 'Home.md', kind: 'wiki' | 'markdown' | 'embed' | 'blockRef' = 'wiki') {
  return resolveLink({ kind, target }, from, catalog);
}

function rename(
  source: string,
  sourcePath: string,
  from: string,
  to: string,
  notes = VAULT,
): string {
  const before = createLinkCatalog(notes);
  const after = createLinkCatalog(notes.map((note) => (note.path === from ? { ...note, path: to } : note)));
  const sourcePathAfter = sourcePath === from ? to : sourcePath;
  const edits = planLinkRewrites({
    source,
    sourcePath,
    sourcePathAfter,
    moves: new Map([[from, to]]),
    before,
    after,
  });
  return applyTextEdits(source, edits);
}

describe('resolveLink', () => {
  it('resolves a title case-insensitively', () => {
    expect(resolve('home')).toEqual({ status: 'resolved', path: 'Home.md' });
    expect(resolve('LORENZO')).toEqual({ status: 'resolved', path: 'Persone/Lorenzo.md' });
  });

  it('resolves titles with parentheses, spaces and Unicode', () => {
    expect(resolve('Piano (2026)')).toEqual({ status: 'resolved', path: 'Progetti/Piano (2026).md' });
    expect(resolve('il nome della rosa')).toEqual({ status: 'resolved', path: 'Libri/Il nome della rosa.md' });
    expect(resolve('CITTÀ')).toEqual({ status: 'resolved', path: 'Persone/Città.md' });
  });

  it('resolves an alias', () => {
    expect(resolve('editor')).toEqual({ status: 'resolved', path: 'Progetti/Doku.md' });
    expect(resolve('Doku App')).toEqual({ status: 'resolved', path: 'Progetti/Doku.md' });
  });

  it('prefers a title over an alias with the same name', () => {
    const local = createLinkCatalog([{ path: 'Editor.md' }, { path: 'X.md', aliases: ['Editor'] }]);
    expect(resolveLink({ kind: 'wiki', target: 'editor' }, 'X.md', local)).toEqual({
      status: 'resolved',
      path: 'Editor.md',
    });
  });

  it('picks the nearest of two notes with the same name', () => {
    expect(resolve('Doku', 'Progetti/Piano (2026).md')).toEqual({ status: 'resolved', path: 'Progetti/Doku.md' });
    expect(resolve('Doku', 'Archivio/Vecchio.md')).toEqual({ status: 'resolved', path: 'Archivio/Doku.md' });
    expect(resolve('Note', 'a/b/x/Deep.md')).toEqual({ status: 'resolved', path: 'a/b/Note.md' });
  });

  it('reports a tie as ambiguous with every candidate', () => {
    expect(resolve('Doku', 'Home.md')).toEqual({
      status: 'ambiguous',
      candidates: ['Archivio/Doku.md', 'Progetti/Doku.md'],
    });
    expect(resolve('Note', 'a/Index.md')).toEqual({ status: 'ambiguous', candidates: ['a/b/Note.md', 'a/c/Note.md'] });
  });

  it('narrows by the folders written in the link', () => {
    expect(resolve('Archivio/Doku')).toEqual({ status: 'resolved', path: 'Archivio/Doku.md' });
    expect(resolve('progetti/doku.md')).toEqual({ status: 'resolved', path: 'Progetti/Doku.md' });
    expect(resolve('c/Note')).toEqual({ status: 'resolved', path: 'a/c/Note.md' });
    expect(resolve('Altrove/Doku')).toEqual({ status: 'missing' });
  });

  it('keeps dots that belong to the title', () => {
    expect(resolve('Note.v2')).toEqual({ status: 'resolved', path: 'Note.v2.md' });
  });

  it('resolves Markdown links relative to the linking note', () => {
    expect(resolve('../Persone/Lorenzo.md', 'Progetti/Doku.md', 'markdown')).toEqual({
      status: 'resolved',
      path: 'Persone/Lorenzo.md',
    });
    expect(resolve('Doku.md', 'Progetti/Piano (2026).md', 'markdown')).toEqual({
      status: 'resolved',
      path: 'Progetti/Doku.md',
    });
    expect(resolve('Doku', 'Archivio/X.md', 'markdown')).toEqual({ status: 'resolved', path: 'Archivio/Doku.md' });
    expect(resolve('../../Home.md', 'Home.md', 'markdown')).toEqual({ status: 'missing' });
  });

  it('resolves Markdown paths ignoring case when no exact match exists', () => {
    expect(resolve('persone/lorenzo.md', 'Home.md', 'markdown')).toEqual({
      status: 'resolved',
      path: 'Persone/Lorenzo.md',
    });
  });

  it('resolves embeds by name and by relative path', () => {
    expect(resolve('Lorenzo', 'Home.md', 'embed')).toEqual({ status: 'resolved', path: 'Persone/Lorenzo.md' });
    expect(resolve('Persone/Città.md', 'Home.md', 'embed')).toEqual({ status: 'resolved', path: 'Persone/Città.md' });
  });

  it('resolves block references through the block owner', () => {
    expect(resolve('abc123', 'Home.md', 'blockRef')).toEqual({ status: 'resolved', path: 'Persone/Lorenzo.md' });
    expect(resolve('zzz', 'Home.md', 'blockRef')).toEqual({ status: 'missing' });
  });

  it('reports a missing note', () => {
    expect(resolve('Inesistente')).toEqual({ status: 'missing' });
    expect(resolve('')).toEqual({ status: 'missing' });
  });

  it('tells note links from attachments', () => {
    expect(isNoteLink({ kind: 'embed', target: 'img/foto.png' })).toBe(false);
    expect(isNoteLink({ kind: 'markdown', target: 'doc.pdf' })).toBe(false);
    expect(isNoteLink({ kind: 'markdown', target: 'nota.md' })).toBe(true);
    expect(isNoteLink({ kind: 'markdown', target: 'cartella/nota' })).toBe(true);
    expect(isNoteLink({ kind: 'wiki', target: 'Note.v2' })).toBe(true);
  });

  it('measures folder distance through the common ancestor', () => {
    expect(folderDistance('', '')).toBe(0);
    expect(folderDistance('a/b', 'a/c')).toBe(2);
    expect(folderDistance('', 'a/b')).toBe(2);
  });
});

describe('linkSpanAt', () => {
  it('finds the target of a wikilink with heading and alias', () => {
    const line = 'Vedi [[Doku#Piano|il piano]] ora';
    const span = linkSpanAt(line, { column: 5 })!;
    expect(line.slice(span.start, span.end)).toBe('[[Doku#Piano|il piano]]');
    expect(line.slice(span.targetStart, span.targetEnd)).toBe('Doku');
  });

  it('finds the target of an embed and of a table wikilink', () => {
    const embed = '![[ Lorenzo ]]';
    const span = linkSpanAt(embed, { column: 0 })!;
    expect(embed.slice(span.targetStart, span.targetEnd)).toBe('Lorenzo');
    const table = '| [[Doku\\|alias]] |';
    const cell = linkSpanAt(table, { column: 2 })!;
    expect(table.slice(cell.targetStart, cell.targetEnd)).toBe('Doku');
  });

  it('finds the destination of Markdown links, angle brackets and titles', () => {
    const line = '[a [b]](../x/y.md#h "title") e [c](<dir/nome con spazi.md>)';
    const first = linkSpanAt(line, { column: 0 })!;
    expect(line.slice(first.targetStart, first.targetEnd)).toBe('../x/y.md');
    const second = linkSpanAt(line, { column: line.indexOf('[c]') })!;
    expect(second.angle).toBe(true);
    expect(line.slice(second.targetStart, second.targetEnd)).toBe('dir/nome con spazi.md');
  });

  it('returns null where no link starts', () => {
    expect(linkSpanAt('testo', { column: 0 })).toBeNull();
  });
});

describe('planLinkRewrites', () => {
  it('renames the target and keeps alias, heading and block id', () => {
    const source = 'A [[Lorenzo]], [[lorenzo|Lori]], [[Lorenzo#Bio]] e [[Lorenzo#^abc123]].';
    expect(rename(source, 'Home.md', 'Persone/Lorenzo.md', 'Persone/Lorenzo De Marco.md')).toBe(
      'A [[Lorenzo De Marco]], [[Lorenzo De Marco|Lori]], [[Lorenzo De Marco#Bio]] e [[Lorenzo De Marco#^abc123]].',
    );
  });

  it('keeps embeds and the written extension', () => {
    expect(rename('![[Lorenzo]] [[Lorenzo.md]]', 'Home.md', 'Persone/Lorenzo.md', 'Persone/Enzo.md')).toBe(
      '![[Enzo]] [[Enzo.md]]',
    );
  });

  it('leaves a title link alone when only the folder changes', () => {
    const source = 'Vedi [[Lorenzo]].';
    expect(rename(source, 'Home.md', 'Persone/Lorenzo.md', 'Archivio/Lorenzo.md')).toBe(source);
  });

  it('rewrites a folder-qualified wikilink to the new folder', () => {
    expect(rename('[[Persone/Lorenzo]]', 'Home.md', 'Persone/Lorenzo.md', 'Team/Lorenzo.md')).toBe('[[Lorenzo]]');
  });

  it('writes the path when the new title would be ambiguous', () => {
    // From `a/`, a/b/Note and a/c/Note are nearer than the renamed note: the path is written.
    expect(rename('[[Lorenzo]]', 'a/Index.md', 'Persone/Lorenzo.md', 'Persone/Note.md')).toBe('[[Persone/Note]]');
    // From the root the nearest Note is the renamed one: the bare title is enough.
    expect(rename('[[Lorenzo]]', 'Home.md', 'Persone/Lorenzo.md', 'Persone/Note.md')).toBe('[[Note]]');
  });

  it('rewrites relative Markdown links, with and without extension', () => {
    const source = '[L](Persone/Lorenzo.md#bio) e [M](Persone/Lorenzo)';
    expect(rename(source, 'Home.md', 'Persone/Lorenzo.md', 'Team/Enzo.md')).toBe(
      '[L](Team/Enzo.md#bio) e [M](Team/Enzo)',
    );
  });

  it('percent-encodes spaces unless the destination uses angle brackets', () => {
    expect(rename('[L](Persone/Lorenzo.md)', 'Home.md', 'Persone/Lorenzo.md', 'Persone/Lorenzo DM.md')).toBe(
      '[L](Persone/Lorenzo%20DM.md)',
    );
    expect(rename('[L](<Persone/Lorenzo.md>)', 'Home.md', 'Persone/Lorenzo.md', 'Persone/Lorenzo DM.md')).toBe(
      '[L](<Persone/Lorenzo DM.md>)',
    );
  });

  it('keeps the moved note’s own relative links working', () => {
    const source = '[Casa](../Home.md) e [[Città]]';
    expect(rename(source, 'Persone/Lorenzo.md', 'Persone/Lorenzo.md', 'Persone/Team/Lorenzo.md')).toBe(
      '[Casa](../../Home.md) e [[Città]]',
    );
  });

  it('never touches block references, missing or ambiguous links, or code', () => {
    const source = '((abc123)) [[Inesistente]] [[Doku]] `[[Lorenzo]]`\n```\n[[Lorenzo]]\n```';
    expect(rename(source, 'Home.md', 'Persone/Lorenzo.md', 'Persone/Enzo.md')).toBe(source);
  });

  it('rewrites links with parentheses and Unicode titles', () => {
    expect(
      rename('[[Piano (2026)]] [P](Progetti/Piano%20(2026).md)', 'Home.md', 'Progetti/Piano (2026).md', 'Progetti/Piano (2027).md'),
    ).toBe('[[Piano (2027)]] [P](Progetti/Piano%20(2027).md)');
    expect(rename('[[città]]', 'Home.md', 'Persone/Città.md', 'Persone/Città natale.md')).toBe('[[Città natale]]');
  });

  it('rewrites several links on one line right to left', () => {
    expect(rename('[[Lorenzo]][[Lorenzo]] [[Lorenzo|x]]', 'Home.md', 'Persone/Lorenzo.md', 'Persone/Ugo.md')).toBe(
      '[[Ugo]][[Ugo]] [[Ugo|x]]',
    );
  });
});

describe('path helpers', () => {
  it('builds relative paths between folders', () => {
    expect(relativeVaultPath('', 'a/b.md')).toBe('a/b.md');
    expect(relativeVaultPath('a', 'a/b.md')).toBe('b.md');
    expect(relativeVaultPath('a/x', 'a/b.md')).toBe('../b.md');
    expect(relativeVaultPath('x/y', 'z.md')).toBe('../../z.md');
  });

  it('names a note by title when unique, by path otherwise', () => {
    const local: LinkCatalog = catalog;
    expect(wikiTarget('Persone/Lorenzo.md', 'Home.md', local)).toBe('Lorenzo');
    expect(wikiTarget('Archivio/Doku.md', 'Home.md', local)).toBe('Archivio/Doku');
    expect(wikiTarget('Persone/Lorenzo.md', 'Home.md', local, true)).toBe('Lorenzo.md');
  });
});

describe('findUnlinkedMentions', () => {
  it('finds whole words, case-insensitively, with their written form', () => {
    const mentions = findUnlinkedMentions('Ho parlato con lorenzo e con LORENZO.', ['Lorenzo']);
    expect(mentions.map((m) => [m.text, m.start])).toEqual([
      ['lorenzo', 15],
      ['LORENZO', 29],
    ]);
  });

  it('ignores partial words and Unicode word neighbours', () => {
    expect(findUnlinkedMentions('Lorenzone, xLorenzo, Lorenzo_2, àLorenzo', ['Lorenzo'])).toEqual([]);
    expect(findUnlinkedMentions('La città è bella', ['Città']).map((m) => m.text)).toEqual(['città']);
  });

  it('skips links, code, URLs, HTML and front matter', () => {
    const source = [
      '---',
      'title: Lorenzo',
      '---',
      '[[Lorenzo]] [Lorenzo](x.md) `Lorenzo` https://x.org/Lorenzo <a title="Lorenzo">',
      '```',
      'Lorenzo',
      '```',
      'Lorenzo qui',
    ].join('\n');
    expect(findUnlinkedMentions(source, ['Lorenzo'])).toEqual([{ line: 7, start: 0, end: 7, text: 'Lorenzo' }]);
  });

  it('matches aliases and prefers the longest name', () => {
    const mentions = findUnlinkedMentions('Uso Doku App ogni giorno, Doku è veloce', ['Doku', 'Doku App']);
    expect(mentions.map((m) => m.text)).toEqual(['Doku App', 'Doku']);
  });

  it('handles names with regex characters and ignores one-letter names', () => {
    expect(findUnlinkedMentions('Il Piano (2026) è pronto', ['Piano (2026)']).map((m) => m.text)).toEqual([
      'Piano (2026)',
    ]);
    expect(findUnlinkedMentions('a b c', ['a'])).toEqual([]);
  });

  it('links a mention without changing the visible text', () => {
    const [mention] = findUnlinkedMentions('Con lorenzo oggi', ['Lorenzo']);
    const edit = linkMentionEdit(mention!, 'Home.md', 'Persone/Lorenzo.md', catalog);
    expect(applyTextEdits('Con lorenzo oggi', [edit])).toBe('Con [[lorenzo]] oggi');
  });

  it('links with the path when the text alone is ambiguous', () => {
    const [mention] = findUnlinkedMentions('Doku', ['Doku']);
    const edit = linkMentionEdit(mention!, 'Home.md', 'Archivio/Doku.md', catalog);
    expect(applyTextEdits('Doku', [edit])).toBe('[[Archivio/Doku|Doku]]');
  });
});
