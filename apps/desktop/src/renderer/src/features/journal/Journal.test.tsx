// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TaskItem } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { en } from '../../i18n/dictionaries/en.js';
import { MarkdownPreview, type PreviewTasks } from '../workspace/MarkdownPreview.js';
import { AgendaView } from './AgendaView.js';
import { DueTasks } from './DueTasks.js';
import { MiniCalendar } from './MiniCalendar.js';
import { TaskList } from './TaskList.js';

const TODAY = '2026-12-17';

function previewTasks(overrides: Partial<PreviewTasks> = {}): PreviewTasks {
  return { today: TODAY, language: 'en', labels: en.tasks, toggle: vi.fn(), ...overrides };
}

function preview(content: string, tasks: PreviewTasks | null = previewTasks()) {
  return render(
    <I18nProvider language="en">
      <MarkdownPreview content={content} emptyLabel="" tasks={tasks ?? undefined} />
    </I18nProvider>,
  );
}

function task(overrides: Partial<TaskItem>): TaskItem {
  return {
    path: 'Project.md',
    title: 'Project',
    line: 0,
    lineText: '- TODO Task',
    text: 'Task',
    marker: 'TODO',
    priority: null,
    scheduled: null,
    deadline: null,
    tags: [],
    ...overrides,
  };
}

afterEach(cleanup);

describe('tasks in the preview', () => {
  it('draws a checkbox that marks the task on its source line', () => {
    const tasks = previewTasks();
    preview('# Day\n\n- TODO Call Anna\n- [ ] Buy coffee\n- DONE Book the room', tasks);
    const call = screen.getByRole('checkbox', { name: 'Mark as done: Call Anna' });
    expect(call).not.toBeChecked();
    fireEvent.click(call);
    expect(tasks.toggle).toHaveBeenCalledWith(2, true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mark as done: Buy coffee' }));
    expect(tasks.toggle).toHaveBeenCalledWith(3, true);
    const booked = screen.getByRole('checkbox', { name: 'Mark as not done: Book the room' });
    expect(booked).toBeChecked();
    fireEvent.click(booked);
    expect(tasks.toggle).toHaveBeenCalledWith(4, false);
  });

  it('shows the marker word only when the checkbox does not say it', () => {
    const { container } = preview('- DOING Draft\n- TODO Plan\n- WAITING Legal');
    const chips = [...container.querySelectorAll('.task-chip--marker')].map((chip) => chip.textContent);
    expect(chips).toEqual(['Doing', 'Waiting']);
    expect(screen.queryByText(/^TODO/)).toBeNull();
  });

  it('turns priorities and dates into chips, late dates included', () => {
    const { container } = preview(
      '- TODO Ship [#A]\n  DEADLINE: <2026-12-16 Wed>\n- TODO Demo\n  SCHEDULED: <2026-12-19 Sat 10:00>',
    );
    expect(container.querySelector('.task-chip--priority-a')?.textContent).toBe('A');
    const late = container.querySelector('.task-chip--late');
    expect(late?.textContent).toContain('Deadline');
    expect(late?.textContent).toContain('yesterday');
    const scheduled = container.querySelector('.task-chip--scheduled:not(.task-chip--late)');
    expect(scheduled?.querySelector('time')?.getAttribute('datetime')).toBe('2026-12-19');
    expect(scheduled?.textContent).toContain('10:00');
    expect(container.textContent).not.toContain('DEADLINE:');
    expect(container.textContent).not.toContain('[#A]');
  });

  it('never marks a finished task late', () => {
    const { container } = preview('- DONE Shipped\n  DEADLINE: <2026-12-01 Tue>');
    expect(container.querySelector('.task-chip--late')).toBeNull();
    expect(container.querySelector('.task-chip--deadline')).not.toBeNull();
  });

  it('draws dates on any block, and leaves priorities of plain text alone', () => {
    const { container } = preview('- Meeting [#A]\n  SCHEDULED: <2026-12-18 Fri>');
    expect(container.querySelector('.task-chip--scheduled')).not.toBeNull();
    expect(container.querySelector('.task-chip--priority')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('marks a paragraph task without a checkbox', () => {
    const { container } = preview('TODO Write the report\n\nPlain text.');
    const paragraph = container.querySelector('.markdown-preview__task-paragraph');
    expect(paragraph?.getAttribute('data-task')).toBe('open');
    expect(paragraph?.textContent).toContain('To do');
  });

  it('is read-only without a toggle, and plain without the feature', () => {
    preview('- TODO Read only', previewTasks({ toggle: undefined }));
    expect(screen.queryByRole('checkbox')).toBeNull();
    cleanup();
    const { container } = preview('- TODO Off\n  SCHEDULED: <2026-12-18 Fri>', null);
    expect(container.querySelector('.task-chip')).toBeNull();
    expect(container.textContent).toContain('TODO Off');
  });

  it('leaves code alone', () => {
    const { container } = preview('```\nTODO not a task\n```\n\n`TODO inline`');
    expect(container.querySelector('.task-chip')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

describe('MiniCalendar', () => {
  function calendar(onPick = vi.fn(), onSelect = vi.fn(), selected = TODAY) {
    render(
      <I18nProvider language="en">
        <MiniCalendar
          today={TODAY}
          selected={selected}
          onSelect={onSelect}
          onPick={onPick}
          label="Calendar"
          marks={{
            notes: new Set(['2026-12-16']),
            due: new Map([['2026-12-15', { count: 2, overdue: true }]]),
          }}
        />
      </I18nProvider>,
    );
    return { onPick, onSelect };
  }

  it('names each day with its note and tasks due', () => {
    calendar();
    const grid = screen.getByRole('grid', { name: 'Calendar' });
    expect(within(grid).getByRole('button', { name: /^Thursday, December 17, 2026/ })).toHaveAttribute(
      'aria-current',
      'date',
    );
    expect(within(grid).getByRole('button', { name: /December 16, 2026, daily note/ })).toBeInTheDocument();
    expect(within(grid).getByRole('button', { name: /December 15, 2026, 2 due, overdue/ })).toBeInTheDocument();
  });

  it('keeps one day in the tab order and moves it with the keyboard', () => {
    const { onSelect, onPick } = calendar();
    const today = screen.getByRole('button', { name: /^Thursday, December 17/ });
    const focusable = screen.getAllByRole('button').filter((button) => button.tabIndex === 0);
    expect(focusable.filter((button) => button.closest('table'))).toEqual([today]);
    fireEvent.keyDown(today, { key: 'ArrowRight' });
    expect(onSelect).toHaveBeenLastCalledWith('2026-12-18');
    fireEvent.keyDown(today, { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenLastCalledWith('2026-12-24');
    fireEvent.click(today);
    expect(onPick).toHaveBeenCalledWith(TODAY);
    fireEvent.keyDown(today, { key: 'PageDown' });
    expect(onSelect).toHaveBeenLastCalledWith('2027-01-17');
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
  });

  it('pages months with the arrows', () => {
    calendar();
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
  });
});

describe('TaskList', () => {
  it('completes a task once, keeps it ticked while writing, and opens it at its line', async () => {
    let finish: () => void = () => undefined;
    const actions = {
      complete: vi.fn(() => new Promise<void>((resolve) => (finish = resolve))),
      open: vi.fn(),
    };
    const item = task({ text: 'Ship the beta', priority: 'B', deadline: '2026-12-16', line: 4 });
    render(
      <I18nProvider language="en">
        <TaskList tasks={[item]} today={TODAY} actions={actions} />
      </I18nProvider>,
    );
    const box = screen.getByRole('checkbox', { name: 'Mark as done: Ship the beta' });
    fireEvent.click(box);
    expect(actions.complete).toHaveBeenCalledWith(item);
    expect(box).toBeChecked();
    expect(box).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(box);
    expect(actions.complete).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(box).not.toHaveAttribute('aria-disabled'));
    fireEvent.click(screen.getByRole('button', { name: 'Ship the beta' }));
    expect(actions.open).toHaveBeenCalledWith(item);
    expect(screen.getByText('Project')).toBeInTheDocument();
  });

  it('names a daily note by its date', () => {
    render(
      <I18nProvider language="en">
        <TaskList
          tasks={[task({ path: 'journals/2026-12-16.md', title: '2026-12-16' })]}
          today={TODAY}
          actions={{ complete: vi.fn(async () => undefined), open: vi.fn() }}
        />
      </I18nProvider>,
    );
    expect(screen.queryByText('2026-12-16')).toBeNull();
    expect(screen.getByText(/Dec 16/)).toBeInTheDocument();
  });
});

describe('AgendaView', () => {
  const TASKS = [
    task({ path: 'A.md', title: 'Alpha', text: 'Late one', deadline: '2026-12-10', tags: ['work'], line: 1 }),
    task({ path: 'A.md', title: 'Alpha', text: 'Due today', scheduled: TODAY, priority: 'A', line: 2 }),
    task({ path: 'B.md', title: 'Beta', text: 'Soon', scheduled: '2026-12-20', tags: ['work'], line: 3 }),
    task({ path: 'B.md', title: 'Beta', text: 'Someday', line: 4 }),
  ];

  function agenda(tasks: TaskItem[] | null, failed = false) {
    const onClose = vi.fn();
    render(
      <I18nProvider language="en">
        <AgendaView
          tasks={tasks}
          failed={failed}
          today={TODAY}
          actions={{ complete: vi.fn(async () => undefined), open: vi.fn() }}
          onClose={onClose}
        />
      </I18nProvider>,
    );
    return onClose;
  }

  it('lists open tasks in date buckets, overdue first', () => {
    agenda(TASKS);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
    expect(headings).toEqual(['Overdue1', 'Today1', 'Next 7 days1', 'No date1']);
    expect(screen.getByRole('heading', { level: 2, name: 'Agenda' })).toHaveFocus();
    expect(screen.getByText('4 open tasks')).toBeInTheDocument();
  });

  it('groups by note, tag or priority', () => {
    agenda(TASKS);
    fireEvent.click(screen.getByRole('radio', { name: 'Tag' }));
    const groups = screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent);
    expect(groups).toEqual(['#work', en.agenda.noTag, '#work', en.agenda.noTag]);
    fireEvent.click(screen.getByRole('radio', { name: 'Note' }));
    expect(screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)).toEqual([
      'Alpha',
      'Alpha',
      'Beta',
      'Beta',
    ]);
  });

  it('says when nothing is open, when it loads and when it fails', () => {
    agenda([]);
    expect(screen.getByText(en.agenda.empty)).toBeInTheDocument();
    cleanup();
    agenda(null);
    expect(screen.getByText(en.agenda.loading)).toBeInTheDocument();
    cleanup();
    agenda(null, true);
    expect(screen.getByRole('alert')).toHaveTextContent(en.agenda.error);
  });

  it('closes with Escape', () => {
    const onClose = agenda(TASKS);
    fireEvent.keyDown(screen.getByRole('heading', { level: 2 }), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('DueTasks', () => {
  it('lists tasks due by today from other notes only', () => {
    render(
      <I18nProvider language="en">
        <DueTasks
          today={TODAY}
          notePath="journals/2026-12-17.md"
          actions={{ complete: vi.fn(async () => undefined), open: vi.fn() }}
          tasks={[
            task({ text: 'Overdue elsewhere', deadline: '2026-12-01' }),
            task({ text: 'Due today elsewhere', scheduled: TODAY }),
            task({ text: 'Tomorrow', scheduled: '2026-12-18' }),
            task({ text: 'No date' }),
            task({ path: 'journals/2026-12-17.md', text: 'On this page', scheduled: TODAY }),
          ]}
        />
      </I18nProvider>,
    );
    const section = screen.getByRole('region', { name: en.journal.dueTitle });
    const names = within(section)
      .getAllByRole('checkbox')
      .map((box) => box.getAttribute('aria-label'));
    expect(names).toEqual(['Mark as done: Overdue elsewhere', 'Mark as done: Due today elsewhere']);
  });

  it('draws nothing when nothing is due', () => {
    const { container } = render(
      <I18nProvider language="en">
        <DueTasks today={TODAY} notePath="" actions={{ complete: vi.fn(), open: vi.fn() }} tasks={[task({})]} />
      </I18nProvider>,
    );
    expect(container.innerHTML).toBe('');
  });
});
