import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRAPH_FILTERS,
  buildGraph,
  colorGroups,
  colorKey,
  folderOfPath,
  graphCounts,
  localGraph,
  matchGraphNodes,
  nodeRadius,
  type GraphSource,
} from './build';

const note = (path: string, tags: string[] = [], journal = false) => ({
  path,
  title: path.replace(/^.*\//, '').replace(/\.md$/, ''),
  tags,
  journal,
});

const VAULT: GraphSource = {
  notes: [
    note('Home.md', ['hub']),
    note('Projects/Doku.md', ['project', 'area/work']),
    note('Projects/Kite.md', ['project']),
    note('Areas/Health.md', ['area/life']),
    note('journals/2026_12_18.md', [], true),
    note('Lonely.md'),
  ],
  links: [
    { from: 'Home.md', to: 'Projects/Doku.md' },
    { from: 'Home.md', to: 'Projects/Doku.md' },
    { from: 'Home.md', to: 'Projects/Kite.md' },
    { from: 'Projects/Kite.md', to: 'Projects/Doku.md' },
    { from: 'journals/2026_12_18.md', to: 'Areas/Health.md' },
    { from: 'Home.md', to: 'Home.md' },
    { from: 'Home.md', to: 'Missing.md' },
  ],
};

const ids = (model: { nodes: { id: string }[] }) => model.nodes.map((node) => node.id);
const pairs = (model: { edges: { source: string; target: string }[] }) => model.edges.map((edge) => `${edge.source}>${edge.target}`);

describe('buildGraph', () => {
  it('makes a node per note and one edge per distinct link between notes', () => {
    const model = buildGraph(VAULT);
    expect(ids(model)).toEqual(VAULT.notes.map((n) => n.path));
    expect(pairs(model)).toEqual([
      'Home.md>Projects/Doku.md',
      'Home.md>Projects/Kite.md',
      'Projects/Kite.md>Projects/Doku.md',
      'journals/2026_12_18.md>Areas/Health.md',
    ]);
    const doku = model.nodes.find((n) => n.id === 'Projects/Doku.md')!;
    expect(doku).toMatchObject({ kind: 'note', label: 'Doku', folder: 'Projects', tag: 'project', backlinks: 2, outlinks: 0 });
    expect(model.nodes.find((n) => n.id === 'Home.md')!.outlinks).toBe(2);
  });

  it('counts notes and links between notes, never tag nodes or their edges', () => {
    const plain = graphCounts(buildGraph(VAULT));
    expect(plain).toEqual({ notes: VAULT.notes.length, links: 4 });
    expect(graphCounts(buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, tagNodes: true }))).toEqual(plain);
  });

  it('filters by tag (children included), folder, daily notes and orphans', () => {
    expect(ids(buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, tags: ['area'] }))).toEqual(['Projects/Doku.md', 'Areas/Health.md']);
    expect(ids(buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, folder: 'Projects' }))).toEqual(['Projects/Doku.md', 'Projects/Kite.md']);
    const noJournal = buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, journal: false });
    expect(ids(noJournal)).not.toContain('journals/2026_12_18.md');
    expect(pairs(noJournal)).not.toContain('journals/2026_12_18.md>Areas/Health.md');
    // Health keeps its backlink count from the whole vault.
    expect(noJournal.nodes.find((n) => n.id === 'Areas/Health.md')!.backlinks).toBe(1);
    expect(ids(buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, orphans: false }))).not.toContain('Lonely.md');
  });

  it('a folder filter does not match a folder that only starts the same', () => {
    const source: GraphSource = { notes: [note('Pro/a.md'), note('Projects/b.md')], links: [] };
    expect(ids(buildGraph(source, { ...DEFAULT_GRAPH_FILTERS, folder: 'Pro' }))).toEqual(['Pro/a.md']);
  });

  it('adds tag nodes joined to their notes', () => {
    const model = buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, folder: 'Projects', tagNodes: true });
    expect(ids(model)).toEqual(['Projects/Doku.md', 'Projects/Kite.md', '#area/work', '#project']);
    expect(model.nodes.find((n) => n.id === '#project')).toMatchObject({ kind: 'tag', path: null, backlinks: 2 });
    expect(model.edges.filter((e) => e.kind === 'tag').map((e) => `${e.source}>${e.target}`)).toEqual([
      'Projects/Doku.md>#area/work',
      'Projects/Doku.md>#project',
      'Projects/Kite.md>#project',
    ]);
  });
});

describe('localGraph', () => {
  it('takes the notes within the depth, links both ways, center first', () => {
    expect(ids(localGraph(VAULT, 'Projects/Kite.md', 1))).toEqual(['Projects/Kite.md', 'Home.md', 'Projects/Doku.md']);
    expect(ids(localGraph(VAULT, 'Areas/Health.md', 1))).toEqual(['Areas/Health.md', 'journals/2026_12_18.md']);
    expect(ids(localGraph(VAULT, 'Lonely.md', 3))).toEqual(['Lonely.md']);
    expect(localGraph(VAULT, 'Nope.md', 2)).toEqual({ nodes: [], edges: [] });
  });

  it('goes as deep as asked and stops at the limit, nearest first', () => {
    const chain: GraphSource = {
      notes: ['a', 'b', 'c', 'd', 'e'].map((name) => note(`${name}.md`)),
      links: [
        { from: 'a.md', to: 'b.md' },
        { from: 'b.md', to: 'c.md' },
        { from: 'c.md', to: 'd.md' },
        { from: 'd.md', to: 'e.md' },
      ],
    };
    expect(ids(localGraph(chain, 'a.md', 2))).toEqual(['a.md', 'b.md', 'c.md']);
    expect(ids(localGraph(chain, 'c.md', 1))).toEqual(['c.md', 'b.md', 'd.md']);
    expect(pairs(localGraph(chain, 'a.md', 3))).toEqual(['a.md>b.md', 'b.md>c.md', 'c.md>d.md']);
    expect(ids(localGraph(chain, 'a.md', 3, { limit: 2 }))).toEqual(['a.md', 'b.md']);
  });
});

describe('search, colours and sizes', () => {
  it('matches labels and paths without minding accents or case', () => {
    const source: GraphSource = { notes: [note('Città.md'), note('Work/Plan.md')], links: [] };
    const model = buildGraph(source);
    expect([...matchGraphNodes(model, 'citta')]).toEqual(['Città.md']);
    expect([...matchGraphNodes(model, 'work/')]).toEqual(['Work/Plan.md']);
    expect(matchGraphNodes(model, '  ').size).toBe(0);
  });

  it('colours the biggest top folders or first tags, the rest neutral', () => {
    const model = buildGraph(VAULT, { ...DEFAULT_GRAPH_FILTERS, tagNodes: true });
    expect([...colorGroups(model, 'folder', 2)]).toEqual([
      ['Projects', 0],
      ['Areas', 1],
    ]);
    expect(colorGroups(model, 'tag', 1).get('project')).toBe(0);
    expect(colorKey(model.nodes.find((n) => n.id === 'Home.md')!, 'folder')).toBeNull();
    expect(colorKey(model.nodes.find((n) => n.id === '#project')!, 'folder')).toBeNull();
    expect(colorKey(model.nodes.find((n) => n.id === '#project')!, 'tag')).toBe('project');
  });

  it('grows nodes with backlinks, within bounds', () => {
    expect(nodeRadius(0)).toBe(4);
    expect(nodeRadius(4)).toBeGreaterThan(nodeRadius(1));
    expect(nodeRadius(10_000)).toBe(18);
    expect(folderOfPath('a/b/c.md')).toBe('a/b');
    expect(folderOfPath('c.md')).toBe('');
  });
});
