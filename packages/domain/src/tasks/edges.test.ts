import { describe, expect, it } from 'vitest';
import {
  addDays,
  agendaBucket,
  buildAgenda,
  cycleTaskLine,
  daysBetween,
  isTaskClosed,
  journalDateOf,
  journalFileName,
  logseqStamp,
  monthGrid,
  parseIsoDate,
  parseJournalSettings,
  readTaskLine,
  setPlanning,
  setTaskLineDone,
  sortTasks,
  weekdayOf,
  type AgendaTask,
} from './index';

/** Edge cases of tasks, dates, agenda and journal names, beside the main cases in tasks.test.ts. */

function task(overrides: Partial<AgendaTask>): AgendaTask {
  return {
    path: 'Note.md',
    title: 'Note',
    line: 0,
    text: 'Task',
    marker: 'TODO',
    priority: null,
    scheduled: null,
    deadline: null,
    tags: [],
    ...overrides,
  };
}

describe('markers: edge cases', () => {
  it('cycles the less common markers', () => {
    expect(cycleTaskLine('- IN-PROGRESS Draft')).toBe('- DONE Draft');
    expect(cycleTaskLine('- WAITING Legal')).toBe('- DOING Legal');
    expect(cycleTaskLine('- CANCELED Old')).toBe('- Old');
    expect(cycleTaskLine('- CANCELLED Old')).toBe('- Old');
  });

  it('keeps quote prefixes, ordered markers and indentation', () => {
    expect(cycleTaskLine('> - Quoted')).toBe('> - TODO Quoted');
    expect(cycleTaskLine('    3. Third')).toBe('    3. TODO Third');
    expect(cycleTaskLine('\t- Tabbed')).toBe('\t- TODO Tabbed');
  });

  it('reads a marker only as a whole word at the start', () => {
    expect(readTaskLine('- TODOS for later').marker).toBeNull();
    expect(readTaskLine('- Not a TODO here').marker).toBeNull();
    expect(readTaskLine('- todo lower case').marker).toBeNull();
    expect(readTaskLine('- TODO').marker).toBe('TODO');
  });

  it('reads a checkbox only on a list item', () => {
    expect(readTaskLine('[ ] not a list').checkbox).toBeNull();
    expect(readTaskLine('- [X] Upper case').checkbox).toBe('x');
  });

  it('closes and reopens in the "now" workflow', () => {
    expect(setTaskLineDone('- NOW Read', true, 'now')).toBe('- DONE Read');
    expect(setTaskLineDone('- DONE Read', false, 'now')).toBe('- LATER Read');
    expect(setTaskLineDone('- Plain', true)).toBeNull();
  });

  it('counts DONE and CANCELED as closed, nothing else', () => {
    expect(isTaskClosed('DONE')).toBe(true);
    expect(isTaskClosed('CANCELED')).toBe(true);
    expect(isTaskClosed('CANCELLED')).toBe(true);
    expect(isTaskClosed('WAITING')).toBe(false);
    expect(isTaskClosed('NOW')).toBe(false);
  });
});

describe('dates: edge cases', () => {
  it('refuses impossible dates', () => {
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('2026-04-31')).toBeNull();
    expect(parseIsoDate('26-01-01')).toBeNull();
    expect(parseIsoDate('2028-02-29')).not.toBeNull();
  });

  it('crosses month ends and leap days', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2028-02-01', '2028-03-01')).toBe(29);
  });

  it('counts whole days over a year', () => {
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
    expect(daysBetween('2027-01-01', '2026-01-01')).toBe(-365);
  });

  it('knows the weekday and writes it with a time', () => {
    expect(weekdayOf('2026-12-17')).toBe(4);
    expect(logseqStamp('2026-12-20', '09:30')).toBe('<2026-12-20 Sun 09:30>');
  });

  it('lays out a February that starts on a Sunday, both week starts', () => {
    const sunday = monthGrid(2026, 1, 0);
    expect(sunday).toHaveLength(4);
    expect(sunday[0]![0]).toBe('2026-02-01');
    const monday = monthGrid(2026, 1, 1);
    expect(monday).toHaveLength(5);
    expect(monday[0]!.slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-02-01']);
    expect(monday.flat().filter(Boolean)).toHaveLength(28);
  });

  it('orders a new DEADLINE after SCHEDULED and keeps the repeater', () => {
    const text = '- TODO Pay\n  SCHEDULED: <2026-12-01 Tue .+1m>\n';
    const result = setPlanning(text, 0, 'DEADLINE', '2026-12-05');
    expect(result.text).toBe('- TODO Pay\n  SCHEDULED: <2026-12-01 Tue .+1m> DEADLINE: <2026-12-05 Sat>\n');
    const moved = setPlanning(result.text, 0, 'SCHEDULED', '2026-12-03');
    expect(moved.text).toBe('- TODO Pay\n  SCHEDULED: <2026-12-03 Thu .+1m> DEADLINE: <2026-12-05 Sat>\n');
  });

  it('puts the date of a child block under that child, not its parent', () => {
    const text = '- Parent\n  - TODO Child\n    - Grandchild\n';
    expect(setPlanning(text, 1, 'SCHEDULED', '2026-12-18')).toEqual({
      text: '- Parent\n  - TODO Child\n    SCHEDULED: <2026-12-18 Fri>\n    - Grandchild\n',
      line: 2,
    });
  });

  it('leaves the text alone for a line out of range or nothing to clear', () => {
    expect(setPlanning('- A\n', 5, 'SCHEDULED', '2026-12-18')).toEqual({ text: '- A\n', line: null });
    expect(setPlanning('- A\n', 0, 'DEADLINE', null)).toEqual({ text: '- A\n', line: null });
  });
});

describe('agenda: edge cases', () => {
  it('puts the seventh day in "upcoming" and the eighth in "later"', () => {
    expect(agendaBucket({ scheduled: '2026-12-24', deadline: null }, '2026-12-17')).toBe('upcoming');
    expect(agendaBucket({ scheduled: '2026-12-25', deadline: null }, '2026-12-17')).toBe('later');
    expect(agendaBucket({ scheduled: '2027-01-02', deadline: '2026-12-16' }, '2026-12-17')).toBe('overdue');
  });

  it('sorts undated tasks by priority, then note and line', () => {
    const sorted = sortTasks([
      task({ path: 'B.md', line: 1 }),
      task({ path: 'A.md', line: 9 }),
      task({ path: 'A.md', line: 2, priority: 'C' }),
      task({ path: 'Z.md', line: 0, priority: 'A' }),
    ]);
    expect(sorted.map((item) => `${item.path}:${item.line}`)).toEqual(['Z.md:0', 'A.md:2', 'A.md:9', 'B.md:1']);
  });

  it('lists a task with two tags in both tag groups', () => {
    const [section] = buildAgenda([task({ tags: ['home', 'work'] })], '2026-12-17', 'tag');
    expect(section!.groups.map((group) => group.label)).toEqual(['#home', '#work']);
    expect(section!.count).toBe(1);
  });
});

describe('journal names: edge cases', () => {
  it('writes custom separators and orders, and falls back on a format it cannot read back', () => {
    expect(journalFileName('2026-01-05', 'dd.MM.yyyy')).toBe('05.01.2026.md');
    expect(journalFileName('2026-01-05', 'MM_dd_yyyy')).toBe('01_05_2026.md');
    expect(journalFileName('2026-01-05', 'yyyyMMdd')).toBe('2026-01-05.md');
  });

  it('reads only files directly in journals/, with a real date', () => {
    expect(journalDateOf('journals/2026-12-17.md')).toBe('2026-12-17');
    expect(journalDateOf('journals/old/2026-12-17.md')).toBeNull();
    expect(journalDateOf('notes/2026-12-17.md')).toBeNull();
    expect(journalDateOf('journals/2026-02-30.md')).toBeNull();
    expect(journalDateOf('journals/17.12.2026.md', 'dd.MM.yyyy')).toBe('2026-12-17');
  });

  it('falls back to the defaults on a broken or odd config', () => {
    expect(parseJournalSettings('{ not json')).toEqual({ format: 'yyyy-MM-dd', workflow: 'todo' });
    expect(parseJournalSettings(JSON.stringify({ journal: { format: 'yyyy/MM/dd' } })).format).toBe('yyyy-MM-dd');
    expect(parseJournalSettings(JSON.stringify({ tasks: { workflow: 'NOW' } })).workflow).toBe('todo');
  });
});
