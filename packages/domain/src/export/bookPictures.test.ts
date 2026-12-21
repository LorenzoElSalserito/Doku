import { describe, expect, it } from 'vitest';
import { createLinkCatalog } from '../links/resolve';
import { assembleBook } from './book';
import { createFileCatalog } from './markdown';

const chapter = (path: string, content: string) => ({ path, title: path, content, tags: [] });

describe('book pictures', () => {
  it('finds a picture by its name, as Obsidian keeps them, and keeps # and % in its file name', () => {
    const files = createFileCatalog(['Pasted image 1.png', 'img/Fig #1 100%.png']);
    const book = assembleBook([chapter('Projects/Plan.md', '![[Pasted image 1.png]]\n\n![Fig](<../img/Fig %231 100%25.png>)\n\n![[missing.png]]')], {
      catalog: createLinkCatalog([{ path: 'Projects/Plan.md' }]),
      tagIndex: null,
      files,
      attachment: (path) => `/vault/${path}`,
    });
    expect(book).toContain('![](</vault/Pasted image 1.png>)');
    expect(book).toContain('![Fig](</vault/img/Fig %231 100%25.png>)');
    expect(book).toContain('![[missing.png]]');
  });
});

describe('book pictures in an unusual folder', () => {
  it('keeps a > or < of the vault path inside the destination', () => {
    const book = assembleBook([chapter('A.md', '![[a.png]]')], {
      catalog: createLinkCatalog([{ path: 'A.md' }]),
      tagIndex: null,
      files: createFileCatalog(['a.png']),
      attachment: (path) => `/home/x/<v>/${path}`,
    });
    expect(book).toContain('![](</home/x/%3Cv%3E/a.png>)');
  });
});
