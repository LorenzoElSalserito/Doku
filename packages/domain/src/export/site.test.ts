import { describe, expect, it } from 'vitest';
import { createFileCatalog } from './markdown';
import { planSite } from './site';

const files = createFileCatalog(['img/map.png', 'docs/guide.pdf']);

describe('planSite', () => {
  it('gives every note a page at its path and links the pages to each other', () => {
    const plan = planSite(
      [
        { path: 'Atlas/Plan.md', title: 'Plan', content: 'See [[My notes#Next steps]], [[Home|home]] and [[Gone]].' },
        { path: 'Atlas/My notes.md', title: 'My notes', content: '# Next steps\n\nBack to [the plan](Plan.md).' },
        { path: 'Home.md', title: 'Home', content: 'Start: [[Plan]].' },
      ],
      files,
    );
    expect(plan.pages.map((page) => page.htmlPath)).toEqual(['Atlas/Plan.html', 'Atlas/My notes.html', 'Home.html']);
    expect(plan.pages[0]!.markdown).toBe('See [My notes › Next steps](<My notes.html#next-steps>), [home](../Home.html) and [[Gone]].');
    expect(plan.pages[1]!.markdown).toBe('# Next steps\n\nBack to [the plan](Plan.html).');
    expect(plan.pages[0]!.backlinks).toEqual([
      { htmlPath: 'Home.html', title: 'Home' },
      { htmlPath: 'Atlas/My notes.html', title: 'My notes' },
    ]);
    expect(plan.pages[2]!.backlinks).toEqual([{ htmlPath: 'Atlas/Plan.html', title: 'Plan' }]);
  });

  it('lists the files the pages show or link to, and nothing else', () => {
    const plan = planSite(
      [{ path: 'Atlas/Plan.md', title: 'Plan', content: '![[map.png]] [guide](../docs/guide.pdf) ![](../img/none.png) [web](https://x.org/a.pdf)' }],
      files,
    );
    expect(plan.pages[0]!.markdown).toBe('![](../img/map.png) [guide](../docs/guide.pdf) ![](../img/none.png) [web](https://x.org/a.pdf)');
    expect(plan.attachments).toEqual(['docs/guide.pdf', 'img/map.png']);
  });

  it('keeps two notes that would share a page apart', () => {
    const plan = planSite(
      [
        { path: 'Plan.md', title: 'Plan', content: 'a' },
        { path: 'Plan.markdown', title: 'Plan', content: 'b' },
      ],
      files,
    );
    expect(plan.pages.map((page) => page.htmlPath)).toEqual(['Plan.html', 'Plan (2).html']);
  });

  it('shows the body of a note, not its properties', () => {
    const plan = planSite([{ path: 'A.md', title: 'A', content: '---\ntags: [x]\n---\nBody.' }], files);
    expect(plan.pages[0]!.markdown).toBe('Body.');
  });

  it('does not repeat the title the page prints, but keeps any other first heading', () => {
    const plan = planSite(
      [
        { path: 'A.md', title: 'Atlas', content: '# Atlas\n\nBody.' },
        { path: 'B.md', title: 'B', content: '# Something else\n\nBody.' },
      ],
      files,
    );
    expect(plan.pages[0]!.markdown).toBe('Body.');
    expect(plan.pages[1]!.markdown).toBe('# Something else\n\nBody.');
  });

  it('keeps the site index for the site, and links pages whose names hold # or spaces', () => {
    const plan = planSite(
      [
        { path: 'index.md', title: 'index', content: 'See [Issue #12](<Issue %2312.md>) and [C#](C%23.md).' },
        { path: 'Issue #12.md', title: 'Issue #12', content: 'Back to [[index]].' },
        { path: 'C#.md', title: 'C#', content: 'x' },
      ],
      createFileCatalog(['Issue #12.html', 'notes.html']),
    );
    expect(plan.pages.map((page) => page.htmlPath)).toEqual(['index (2).html', 'Issue #12.html', 'C#.html']);
    expect(plan.pages[0]!.markdown).toBe('See [Issue #12](<Issue %2312.html>) and [C#](C%23.html).');
    expect(plan.pages[1]!.markdown).toBe('Back to [index](index%20%282%29.html).');
  });

  it('never copies a file of the vault over a page', () => {
    const plan = planSite(
      [{ path: 'Plan.md', title: 'Plan', content: '[old](Plan.html) [notes](notes.html)' }],
      createFileCatalog(['Plan.html', 'notes.html']),
    );
    expect(plan.attachments).toEqual(['notes.html']);
  });

  it('reads a note written with Windows line ends like any other', () => {
    const plan = planSite([{ path: 'A.md', title: 'A', content: '---\r\ntags: [x]\r\n---\r\n# A\r\n\r\nBody.' }], files);
    expect(plan.pages[0]!.markdown).toBe('Body.');
  });
});
