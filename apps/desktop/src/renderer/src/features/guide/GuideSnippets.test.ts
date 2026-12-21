import { describe, expect, it } from 'vitest';
import { buildQueryNote, evaluateQuery, parseDokuQuery, parseNote, parseSimpleQuery, type QueryParse } from '@doku/domain';
import { dictionaries } from '../../i18n/dictionaries/index.js';

const TASKS = '# Tasks\n\n- TODO Call the printer\n- DOING Draft the brief\n- DONE Book the room\n- CANCELED Rent a van\n';
const tasksNote = buildQueryNote(parseNote('Tasks.md', TASKS), TASKS, { modified: '2026-12-01', created: null, journalDate: null });

/** The task texts a parsed example query finds in a note with an open, a started, a done and a canceled task. */
function openTasks(parse: QueryParse): string[] {
  if (!parse.ok) throw new Error(parse.error.code);
  const result = evaluateQuery(parse.query, [tasksNote], { today: '2026-12-19', weekStart: 1, namesOf: (name) => [name.toLowerCase()] });
  return result.rows.map((row) => String(row.values.text)).sort();
}

/** The v2 sections whose guide shows an example to copy (and, where it makes sense, see live). */
const WITH_EXAMPLE = ['notes', 'outline', 'journal', 'queries', 'templates', 'cards', 'properties', 'pdf', 'scripts'] as const;

describe('guide examples', () => {
  for (const [language, dictionary] of Object.entries(dictionaries)) {
    it(`gives every v2 section an example in ${language}`, () => {
      for (const id of WITH_EXAMPLE) {
        const section = dictionary.guideCenter.sections[id] as { snippetLabel?: string; snippet?: string };
        expect(section.snippetLabel?.trim(), `${language} ${id}`).toBeTruthy();
        expect(section.snippet?.trim(), `${language} ${id}`).toBeTruthy();
      }
    });

    it(`writes queries that run, in ${language}`, () => {
      const snippet = dictionary.guideCenter.sections.queries.snippet;
      const fenced = /```doku-query\n([\s\S]*?)\n```/.exec(snippet)?.[1];
      expect(fenced).toBeTruthy();
      const simple = /\{\{query (.+)\}\}/.exec(snippet)?.[1];
      // Both list the tasks still open, never the done or canceled ones.
      expect(openTasks(parseDokuQuery(fenced!))).toEqual(['Call the printer', 'Draft the brief']);
      expect(openTasks(parseSimpleQuery(simple!))).toEqual(['Call the printer', 'Draft the brief']);
    });
  }
});
