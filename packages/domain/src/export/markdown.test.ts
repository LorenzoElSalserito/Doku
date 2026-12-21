import { describe, expect, it } from 'vitest';
import { createLinkCatalog } from '../links/resolve';
import { createFileCatalog, normalizeNoteLinks } from './markdown';

const catalog = createLinkCatalog([
  { path: 'Atlas/Plan.md' },
  { path: 'Atlas/My notes.md' },
  { path: 'Home.md' },
  { path: 'Archive/Plan.md' },
]);
const files = createFileCatalog(['img/map.png', 'Atlas/pics/sketch.png', 'Board.canvas']);

describe('normalizeNoteLinks', () => {
  it('writes wikilinks as relative Markdown links, keeping labels and headings', () => {
    const text = normalizeNoteLinks(
      'Atlas/Plan.md',
      'See [[My notes]], [[Home|the start]], [[My notes#Next steps]], [[My notes#^b1]] and [[Gone]].\n\n`[[Home]]` stays.',
      { style: 'relative', catalog, files },
    );
    expect(text).toBe(
      'See [My notes](<My notes.md>), [the start](../Home.md), [My notes › Next steps](<My notes.md#next-steps>), ' +
        '[My notes](<My notes.md>) and [[Gone]].\n\n`[[Home]]` stays.',
    );
  });

  it('writes embeds of pictures and notes as Markdown images, found by file name', () => {
    const text = normalizeNoteLinks('Atlas/Plan.md', '![[map.png]] ![[sketch.png|A sketch]] ![[Home]] ![[nowhere.png]]', {
      style: 'relative',
      catalog,
      files,
    });
    expect(text).toBe('![](../img/map.png) ![A sketch](pics/sketch.png) ![Home](../Home.md) ![[nowhere.png]]');
  });

  it('writes Markdown links to notes as wikilinks, with the path when the title is not enough', () => {
    const text = normalizeNoteLinks(
      'Home.md',
      'Go to [the plan](Atlas/Plan.md), [Plan](Archive/Plan.md#Old), [notes](<Atlas/My notes.md>), [site](https://x.org) and ![](img/map.png).',
      { style: 'wiki', catalog, files },
    );
    expect(text).toBe('Go to [[Atlas/Plan|the plan]], [[Archive/Plan#Old]], [[My notes|notes]], [site](https://x.org) and ![](img/map.png).');
  });

  it('leaves a note that already uses the chosen style as it is', () => {
    const wiki = 'See [[Plan]] and [[Home|start]].';
    expect(normalizeNoteLinks('Atlas/Plan.md', wiki, { style: 'wiki', catalog, files })).toBe(wiki);
    const relative = 'See [start](../Home.md).';
    expect(normalizeNoteLinks('Atlas/Plan.md', relative, { style: 'relative', catalog, files })).toBe(relative);
  });

  it('writes a picture size as no words', () => {
    const files = createFileCatalog(['img/map.png']);
    const text = normalizeNoteLinks('A.md', '![[map.png|300]] ![[map.png|A map]]', { style: 'relative', catalog: createLinkCatalog([{ path: 'A.md' }]), files });
    expect(text).toBe('![](img/map.png) ![A map](img/map.png)');
  });
});
