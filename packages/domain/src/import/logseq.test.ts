import { describe, expect, it } from 'vitest';
import { convertOrgBlocks, journalTitleMatcher, parseLogseqConfig, planLogseqImport } from './logseq';
import type { ImportEntry } from './types';

const md = (path: string, text: string): ImportEntry => ({ path, size: text.length, text });
const bin = (path: string): ImportEntry => ({ path, size: 10 });

const CONFIG = `{:meta/version 1
 :preferred-format "Markdown"
 :journal/page-title-format "MMM do, yyyy"
 :journal/file-name-format "yyyy_MM_dd"
 :file/name-format :triple-lowbar}`;

describe('Logseq import', () => {
  it('reads the settings it needs from config.edn, with Logseq’s defaults', () => {
    expect(parseLogseqConfig(CONFIG)).toEqual({ pageTitleFormat: 'MMM do, yyyy', fileNameFormat: 'yyyy_MM_dd', tripleLowbar: true });
    expect(parseLogseqConfig(undefined)).toEqual({ pageTitleFormat: 'MMM do, yyyy', fileNameFormat: 'yyyy_MM_dd', tripleLowbar: false });
  });

  it('recognizes journal titles in the graph’s format', () => {
    expect(journalTitleMatcher('MMM do, yyyy')('Dec 19th, 2026')).toEqual({ y: 2026, m: 12, d: 19 });
    expect(journalTitleMatcher('MMM do, yyyy')('Jan 1st, 2024')).toEqual({ y: 2024, m: 1, d: 1 });
    expect(journalTitleMatcher('EEEE, dd.MM.yyyy')('Saturday, 19.12.2026')).toEqual({ y: 2026, m: 12, d: 19 });
    expect(journalTitleMatcher('MMMM d, yyyy')('Project plan')).toBeNull();
    expect(journalTitleMatcher('yyyy-MM-dd')('2026-13-01')).toBeNull();
  });

  it('puts pages at the root with namespaces as folders, keeps journals, properties, ids and queries', () => {
    const plan = planLogseqImport([
      md('logseq/config.edn', CONFIG),
      md('logseq/custom.css', ''),
      md('pages/Projects___Atlas.md', 'status:: active\n\n- Plan ((6571a3b2-0000-4000-8000-000000000001))\n- ![shot](../assets/shot_1.png)\n'),
      md('pages/Reading.md', 'title:: Reading list\n\n- {{query (task TODO)}}\n- [[Projects/Atlas]]\n'),
      md('journals/2026_12_19.md', '- Met about [[Projects/Atlas]]\n  id:: 6571a3b2-0000-4000-8000-000000000001\n- See [[Dec 18th, 2026]] and [[Reading list]]\n'),
      bin('assets/shot_1.png'),
    ]);
    const content = (path: string) => plan.files.find((file) => file.path === path)?.content;
    expect(plan.files.map((file) => file.path).sort()).toEqual(['Projects/Atlas.md', 'Reading list.md', 'assets/shot_1.png', 'journals/2026_12_19.md']);
    expect(content('Projects/Atlas.md')).toBe('status:: active\n\n- Plan ((6571a3b2-0000-4000-8000-000000000001))\n- ![shot](../assets/shot_1.png)\n');
    expect(content('Reading list.md')).toBe('title:: Reading list\n\n- {{query (task TODO)}}\n- [[Projects/Atlas]]\n');
    expect(content('journals/2026_12_19.md')).toBe(
      '- Met about [[Projects/Atlas]]\n  id:: 6571a3b2-0000-4000-8000-000000000001\n- See [[2026_12_18|Dec 18th, 2026]] and [[Reading list]]\n',
    );
    expect(plan.report).toMatchObject({ kind: 'logseq', notes: 3, attachments: 1, journals: 1 });
    expect(plan.report.skipped).toEqual([{ code: 'app-file-skipped', path: 'logseq' }]);
    expect(plan.config).toEqual({ journal: { format: 'yyyy_MM_dd' } });
  });

  it('decodes legacy names, follows pages whose name had to change, and leaves Org and whiteboards out', () => {
    const plan = planLogseqImport([
      md('pages/a%2Fb.md', '- inner\n'),
      md('pages/What%3F.md', '- question\n'),
      md('pages/Index.md', '- [[What?]] and [[a/b]] and [[What?|the question]]\n'),
      md('pages/Old.org', '* heading'),
      md('whiteboards/board.edn', '{}'),
    ]);
    expect(plan.files.map((file) => file.path).sort()).toEqual(['Index.md', 'What.md', 'a/b.md']);
    expect(plan.files.find((file) => file.path === 'Index.md')?.content).toBe('- [[What]] and [[a/b]] and [[What|the question]]\n');
    expect(plan.report.warnings).toEqual([{ code: 'renamed', path: 'pages/What%3F.md', detail: 'What.md' }]);
    expect(plan.report.skipped.map((issue) => issue.code)).toEqual(['org-not-supported', 'whiteboard-not-supported']);
  });

  it('turns #+BEGIN blocks into code, quotes and callouts, inside bullets too', () => {
    const text = [
      '- Open tasks',
      '  #+BEGIN_QUERY',
      '  {:query [:find (pull ?b [*]) :where [?b :block/marker "TODO"]]}',
      '  #+END_QUERY',
      '- #+BEGIN_QUOTE',
      '  To be or not.',
      '  #+END_QUOTE',
      '- #+BEGIN_TIP',
      '  Drink water.',
      '  #+END_TIP',
      '#+BEGIN_SRC clojure',
      '(+ 1 2)',
      '#+END_SRC',
    ].join('\n');
    const { text: out, queries } = convertOrgBlocks(text);
    expect(queries).toBe(1);
    expect(out.split('\n')).toEqual([
      '- Open tasks',
      '  ```logseq-query',
      '  {:query [:find (pull ?b [*]) :where [?b :block/marker "TODO"]]}',
      '  ```',
      '- > To be or not.',
      '- > [!tip]',
      '  > Drink water.',
      '```clojure',
      '(+ 1 2)',
      '```',
    ]);
    const plan = planLogseqImport([md('pages/Q.md', text)]);
    expect(plan.report.warnings).toEqual([{ code: 'advanced-query-kept', path: 'pages/Q.md', detail: '1' }]);
  });
});
