/**
 * The Agenda (PRD V2.8.3): the open tasks of the vault in date buckets,
 * optionally grouped by note, tag or priority. A pure view over the index;
 * nothing is written.
 */
import type { TaskMarker } from '../vault/types';
import { addDays, type IsoDate } from './dates';

export interface AgendaTask {
  path: string;
  title: string;
  /** 0-based first line of the block. */
  line: number;
  /** Block text without marker, priority and dates. */
  text: string;
  marker: TaskMarker;
  priority: 'A' | 'B' | 'C' | null;
  scheduled: IsoDate | null;
  deadline: IsoDate | null;
  /** Tags of the block and of its note. */
  tags: string[];
}

export type AgendaBucket = 'overdue' | 'today' | 'upcoming' | 'later' | 'undated';
export const AGENDA_BUCKETS: readonly AgendaBucket[] = ['overdue', 'today', 'upcoming', 'later', 'undated'];
export type AgendaGrouping = 'none' | 'note' | 'tag' | 'priority';

/** Days after today that count as "upcoming". */
export const AGENDA_UPCOMING_DAYS = 7;

/** The date a task is due: the earlier of its deadline and its scheduled date. */
export function taskDueDate(task: Pick<AgendaTask, 'scheduled' | 'deadline'>): IsoDate | null {
  if (task.scheduled && task.deadline) return task.scheduled < task.deadline ? task.scheduled : task.deadline;
  return task.scheduled ?? task.deadline;
}

export function agendaBucket(task: Pick<AgendaTask, 'scheduled' | 'deadline'>, today: IsoDate): AgendaBucket {
  const due = taskDueDate(task);
  if (!due) return 'undated';
  if (due < today) return 'overdue';
  if (due === today) return 'today';
  return due <= addDays(today, AGENDA_UPCOMING_DAYS) ? 'upcoming' : 'later';
}

/** Tasks due today or earlier: the "Deadlines and scheduled" section of today's journal. */
export function dueByToday<T extends AgendaTask>(tasks: readonly T[], today: IsoDate): T[] {
  return sortTasks(tasks.filter((task) => {
    const due = taskDueDate(task);
    return due !== null && due <= today;
  }));
}

const PRIORITY_RANK = { A: 0, B: 1, C: 2 } as const;

function priorityRank(task: AgendaTask): number {
  return task.priority ? PRIORITY_RANK[task.priority] : 3;
}

/** By due date, then priority, then note (title, then path) and line. */
export function sortTasks<T extends AgendaTask>(tasks: readonly T[]): T[] {
  return [...tasks].sort((a, b) => {
    const da = taskDueDate(a) ?? '9999-99-99';
    const db = taskDueDate(b) ?? '9999-99-99';
    if (da !== db) return da < db ? -1 : 1;
    const pa = priorityRank(a);
    const pb = priorityRank(b);
    if (pa !== pb) return pa - pb;
    if (a.title !== b.title) return a.title.localeCompare(b.title);
    if (a.path !== b.path) return a.path < b.path ? -1 : 1;
    return a.line - b.line;
  });
}

export interface AgendaGroup<T extends AgendaTask = AgendaTask> {
  /** Note path, tag, priority letter, or `''` for "no tag"/"no priority"/no grouping. */
  key: string;
  label: string;
  tasks: T[];
}

export interface AgendaSection<T extends AgendaTask = AgendaTask> {
  bucket: AgendaBucket;
  count: number;
  groups: AgendaGroup<T>[];
}

function groupKeys(task: AgendaTask, grouping: AgendaGrouping): { key: string; label: string }[] {
  switch (grouping) {
    case 'note':
      return [{ key: task.path, label: task.title }];
    case 'tag':
      return task.tags.length > 0 ? task.tags.map((tag) => ({ key: tag, label: `#${tag}` })) : [{ key: '', label: '' }];
    case 'priority':
      return [{ key: task.priority ?? '', label: task.priority ?? '' }];
    default:
      return [{ key: '', label: '' }];
  }
}

function compareGroups(grouping: AgendaGrouping) {
  return (a: AgendaGroup<AgendaTask>, b: AgendaGroup<AgendaTask>): number => {
    // The "none" group (no tag, no priority) goes last.
    if ((a.key === '') !== (b.key === '')) return a.key === '' ? 1 : -1;
    return grouping === 'priority' ? a.key.localeCompare(b.key) : a.label.localeCompare(b.label);
  };
}

/** Open tasks in buckets (empty buckets left out), grouped inside each bucket. */
export function buildAgenda<T extends AgendaTask>(
  tasks: readonly T[],
  today: IsoDate,
  grouping: AgendaGrouping = 'none',
): AgendaSection<T>[] {
  const sections: AgendaSection<T>[] = [];
  for (const bucket of AGENDA_BUCKETS) {
    const inBucket = sortTasks(tasks.filter((task) => agendaBucket(task, today) === bucket));
    if (inBucket.length === 0) continue;
    const groups = new Map<string, AgendaGroup<T>>();
    for (const task of inBucket) {
      for (const { key, label } of groupKeys(task, grouping)) {
        const group = groups.get(key) ?? { key, label, tasks: [] };
        group.tasks.push(task);
        groups.set(key, group);
      }
    }
    sections.push({ bucket, count: inBucket.length, groups: [...groups.values()].sort(compareGroups(grouping)) });
  }
  return sections;
}

