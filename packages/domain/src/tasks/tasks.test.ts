import { describe, expect, it } from 'vitest';
import {
  addDays,
  agendaBucket,
  buildAgenda,
  cycleTaskLine,
  daysBetween,
  dueByToday,
  isoDate,
  isJournalFormat,
  journalDateOf,
  journalPath,
  logseqStamp,
  monthGrid,
  parseIsoDate,
  parseJournalSettings,
  readTaskLine,
  setPlanning,
  setTaskLineDone,
  taskDueDate,
  taskStatus,
  type AgendaTask,
} from './index';

describe('task markers', () => {
  it('reads words and checkboxes as one model', () => {
    expect(readTaskLine('- TODO Buy milk')).toMatchObject({ marker: 'TODO', checkbox: null, textStart: 2, markerEnd: 7 });
    expect(readTaskLine('  * [x] Done thing')).toMatchObject({ marker: 'DONE', checkbox: 'x', textStart: 4, markerEnd: 8 });
    expect(readTaskLine('1. IN-PROGRESS Draft')).toMatchObject({ marker: 'IN-PROGRESS', listItem: true });
    expect(readTaskLine('TODO paragraph task')).toMatchObject({ marker: 'TODO', listItem: false, textStart: 0 });
    expect(readTaskLine('> - WAITING reply')).toMatchObject({ marker: 'WAITING' });
    expect(readTaskLine('- TODOS are not tasks').marker).toBeNull();
    expect(readTaskLine('- todo lower case').marker).toBeNull();
    expect(readTaskLine('[ ] a box outside a list').marker).toBeNull();
  });

  it('maps every marker to a status', () => {
    expect(['TODO', 'LATER', 'DOING', 'NOW', 'IN-PROGRESS', 'WAITING', 'DONE', 'CANCELED', 'CANCELLED'].map((m) =>
      taskStatus(m as Parameters<typeof taskStatus>[0]),
    )).toEqual(['open', 'open', 'active', 'active', 'active', 'waiting', 'done', 'canceled', 'canceled']);
  });

  it('cycles TODO → DOING → DONE → none and back to TODO', () => {
    let line = '- Call Anna';
    const seen: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      line = cycleTaskLine(line)!;
      seen.push(line);
    }
    expect(seen).toEqual(['- TODO Call Anna', '- DOING Call Anna', '- DONE Call Anna', '- Call Anna']);
  });

  it('cycles LATER → NOW → DONE with the "now" workflow', () => {
    expect(cycleTaskLine('- Call Anna', 'now')).toBe('- LATER Call Anna');
    expect(cycleTaskLine('- LATER Call Anna', 'now')).toBe('- NOW Call Anna');
    expect(cycleTaskLine('- NOW Call Anna')).toBe('- DONE Call Anna');
    // Each family keeps its own cycle whatever the workflow.
    expect(cycleTaskLine('- TODO Call Anna', 'now')).toBe('- DOING Call Anna');
  });

  it('toggles a checkbox and keeps the rest of the line', () => {
    expect(cycleTaskLine('- [ ] Pay [#A] rent  ')).toBe('- [x] Pay [#A] rent  ');
    expect(cycleTaskLine('- [x] Pay')).toBe('- [ ] Pay');
  });

  it('handles empty items, paragraphs, headings and odd markers', () => {
    expect(cycleTaskLine('- ')).toBe('- TODO');
    expect(cycleTaskLine('Plain paragraph')).toBe('TODO Plain paragraph');
    expect(cycleTaskLine('')).toBeNull();
    expect(cycleTaskLine('## Heading')).toBeNull();
    expect(cycleTaskLine('- WAITING reply')).toBe('- DOING reply');
    expect(cycleTaskLine('- CANCELED old')).toBe('- old');
    expect(cycleTaskLine('\t- TODO tab')).toBe('\t- DOING tab');
  });

  it('marks done and reopens from the preview or the Agenda', () => {
    expect(setTaskLineDone('- DOING Draft', true)).toBe('- DONE Draft');
    expect(setTaskLineDone('- DONE Draft', false)).toBe('- TODO Draft');
    expect(setTaskLineDone('- DONE Draft', false, 'now')).toBe('- LATER Draft');
    expect(setTaskLineDone('- [ ] Box', true)).toBe('- [x] Box');
    expect(setTaskLineDone('- [X] Box', false)).toBe('- [ ] Box');
    expect(setTaskLineDone('- DONE Draft', true)).toBe('- DONE Draft');
    expect(setTaskLineDone('- Not a task', true)).toBeNull();
  });
});

describe('dates in the local time zone', () => {
  it('reads and writes ISO dates without UTC shifts', () => {
    expect(isoDate(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
    expect(isoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2028-02-29')?.getDate()).toBe(29);
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('26-01-01')).toBeNull();
  });

  it('adds days across month, year and daylight saving changes', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-12-20', '2026-12-17')).toBe(-3);
  });

  it('writes Logseq stamps with the English weekday', () => {
    expect(logseqStamp('2026-11-03')).toBe('<2026-11-03 Tue>');
    expect(logseqStamp('2026-11-03', '14:00')).toBe('<2026-11-03 Tue 14:00>');
  });

  it('lays out a month for the calendar', () => {
    const december = monthGrid(2026, 11, 1);
    expect(december[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(december.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(monthGrid(2026, 11, 0)[0]![2]).toBe('2026-12-01');
    expect(monthGrid(2026, 1, 1).flat().filter(Boolean)).toHaveLength(28);
    expect(monthGrid(2027, 1, 1)).toHaveLength(4);
  });
});

describe('SCHEDULED and DEADLINE', () => {
  it('adds the line under the block first line, at the text column', () => {
    const text = '- TODO Report\n  - child\n- Other';
    expect(setPlanning(text, 0, 'DEADLINE', '2026-12-18')).toEqual({
      text: '- TODO Report\n  DEADLINE: <2026-12-18 Fri>\n  - child\n- Other',
      line: 1,
    });
  });

  it('updates, joins and clears stamps on the existing line', () => {
    const text = '- TODO Report\n  SCHEDULED: <2026-12-10 Thu 09:30>\n';
    const moved = setPlanning(text, 0, 'SCHEDULED', '2026-12-11');
    expect(moved.text).toBe('- TODO Report\n  SCHEDULED: <2026-12-11 Fri 09:30>\n');
    const both = setPlanning(moved.text, 0, 'DEADLINE', '2026-12-20');
    expect(both.text).toBe('- TODO Report\n  SCHEDULED: <2026-12-11 Fri 09:30> DEADLINE: <2026-12-20 Sun>\n');
    expect(setPlanning(both.text, 1, 'SCHEDULED', null).text).toBe('- TODO Report\n  DEADLINE: <2026-12-20 Sun>\n');
    expect(setPlanning(text, 0, 'SCHEDULED', null)).toEqual({ text: '- TODO Report\n', line: null });
  });

  it('works on the last line, on paragraphs and with CRLF', () => {
    expect(setPlanning('- TODO Last', 0, 'SCHEDULED', '2026-12-17').text).toBe('- TODO Last\n  SCHEDULED: <2026-12-17 Thu>');
    expect(setPlanning('TODO Para\r\nNext', 0, 'SCHEDULED', '2026-12-17').text).toBe(
      'TODO Para\r\nSCHEDULED: <2026-12-17 Thu>\r\nNext',
    );
    expect(setPlanning('- TODO x', 0, 'DEADLINE', null)).toEqual({ text: '- TODO x', line: null });
  });
});

function task(over: Partial<AgendaTask>): AgendaTask {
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
    ...over,
  };
}

describe('Agenda', () => {
  const today = '2026-12-17';

  it('is due on the earlier of deadline and scheduled date', () => {
    expect(taskDueDate({ scheduled: '2026-12-20', deadline: '2026-12-18' })).toBe('2026-12-18');
    expect(taskDueDate({ scheduled: '2026-12-16', deadline: null })).toBe('2026-12-16');
    expect(taskDueDate({ scheduled: null, deadline: null })).toBeNull();
  });

  it('puts tasks in buckets around today', () => {
    expect(agendaBucket({ scheduled: '2026-12-16', deadline: null }, today)).toBe('overdue');
    expect(agendaBucket({ scheduled: null, deadline: today }, today)).toBe('today');
    expect(agendaBucket({ scheduled: '2026-12-24', deadline: null }, today)).toBe('upcoming');
    expect(agendaBucket({ scheduled: '2026-12-25', deadline: null }, today)).toBe('later');
    expect(agendaBucket({ scheduled: null, deadline: null }, today)).toBe('undated');
  });

  it('orders by date, then priority, and drops empty buckets', () => {
    const sections = buildAgenda(
      [
        task({ text: 'b', scheduled: today, priority: 'B' }),
        task({ text: 'a', scheduled: today, priority: 'A' }),
        task({ text: 'old', deadline: '2026-12-01' }),
        task({ text: 'none' }),
      ],
      today,
    );
    expect(sections.map((s) => s.bucket)).toEqual(['overdue', 'today', 'undated']);
    expect(sections[1]!.groups[0]!.tasks.map((t) => t.text)).toEqual(['a', 'b']);
  });

  it('groups by note, tag and priority with the empty group last', () => {
    const tasks = [
      task({ path: 'B.md', title: 'B', tags: ['work'] }),
      task({ path: 'A.md', title: 'A', priority: 'A', tags: ['home', 'work'] }),
      task({ path: 'A.md', title: 'A', line: 4 }),
    ];
    expect(buildAgenda(tasks, today, 'note')[0]!.groups.map((g) => g.label)).toEqual(['A', 'B']);
    expect(buildAgenda(tasks, today, 'tag')[0]!.groups.map((g) => [g.key, g.tasks.length])).toEqual([
      ['home', 1],
      ['work', 2],
      ['', 1],
    ]);
    expect(buildAgenda(tasks, today, 'priority')[0]!.groups.map((g) => g.key)).toEqual(['A', '']);
    expect(buildAgenda(tasks, today, 'tag')[0]!.count).toBe(3);
  });

  it('lists what is due by today for the journal section', () => {
    const due = dueByToday(
      [task({ text: 'late', deadline: '2026-12-10' }), task({ text: 'now', scheduled: today }), task({ text: 'next', scheduled: '2026-12-18' })],
      today,
    );
    expect(due.map((t) => t.text)).toEqual(['late', 'now']);
  });
});

describe('journal files', () => {
  it('names files with the vault format', () => {
    expect(journalPath('2026-12-17')).toBe('journals/2026-12-17.md');
    expect(journalPath('2026-12-17', 'yyyy_MM_dd')).toBe('journals/2026_12_17.md');
    expect(journalPath('2026-12-17', 'dd.MM.yyyy')).toBe('journals/17.12.2026.md');
    expect(journalPath('2026-12-17', 'yyyy-MM')).toBe('journals/2026-12-17.md');
    expect(isJournalFormat('yyyy-yyyy-dd')).toBe(false);
  });

  it('reads the date back from ISO, Logseq and custom names', () => {
    expect(journalDateOf('journals/2026-12-17.md')).toBe('2026-12-17');
    expect(journalDateOf('journals/2026_12_17.md')).toBe('2026-12-17');
    expect(journalDateOf('journals/17.12.2026.md', 'dd.MM.yyyy')).toBe('2026-12-17');
    expect(journalDateOf('journals/2026-02-30.md')).toBeNull();
    expect(journalDateOf('journals/sub/2026-12-17.md')).toBeNull();
    expect(journalDateOf('notes/2026-12-17.md')).toBeNull();
  });

  it('reads the journal format and task workflow from the vault config', () => {
    expect(parseJournalSettings('{"journal":{"format":"yyyy_MM_dd"},"tasks":{"workflow":"now"}}')).toEqual({
      format: 'yyyy_MM_dd',
      workflow: 'now',
    });
    expect(parseJournalSettings('{"journal":{"format":"bad"}}')).toEqual({ format: 'yyyy-MM-dd', workflow: 'todo' });
    expect(parseJournalSettings('not json')).toEqual({ format: 'yyyy-MM-dd', workflow: 'todo' });
    expect(parseJournalSettings(null).format).toBe('yyyy-MM-dd');
  });
});
