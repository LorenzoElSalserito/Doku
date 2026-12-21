/**
 * Which snapshots of a note to keep (PRD V2.16): one a minute for the last ten minutes, one every
 * ten minutes for the last hour, one an hour for the last day, then one a day; none older than the
 * age limit and no more than the count limit. In each of those slots the oldest snapshot stays (the
 * text as it was when the slot began, such as when the note was opened), and the newest snapshot is
 * always kept, so a note never loses its last version. A snapshot marked `kept` (the text a restore
 * replaced) skips the slots. An afternoon of autosaves therefore stays under the count limit
 * instead of pushing out last week's versions.
 */

export interface SnapshotStamp {
  id: string;
  /** When it was taken (ms since the epoch). */
  time: number;
  /** Stays whatever its slot holds (only the age and count limits apply). */
  kept?: boolean;
}

export interface HistoryLimits {
  /** Most snapshots kept for one note. */
  maxPerNote: number;
  /** Snapshots older than this many days go. */
  maxAgeDays: number;
}

export const DEFAULT_HISTORY_LIMITS: HistoryLimits = { maxPerNote: 100, maxAgeDays: 30 };

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The slot a snapshot of `age` falls in: finer for recent ones. */
function slotOf(time: number, age: number): string {
  if (age <= 10 * MINUTE) return `m${Math.floor(time / MINUTE)}`;
  if (age <= HOUR) return `t${Math.floor(time / (10 * MINUTE))}`;
  if (age <= DAY) return `h${Math.floor(time / HOUR)}`;
  return `d${Math.floor(time / DAY)}`;
}

/** The ids of the snapshots to remove, given the time now. */
export function snapshotsToPrune(snapshots: readonly SnapshotStamp[], now: number, limits: HistoryLimits = DEFAULT_HISTORY_LIMITS): string[] {
  const newestFirst = [...snapshots].sort((left, right) => right.time - left.time);
  const newest = newestFirst[0];
  if (!newest) return [];
  const kept = new Set<string>([newest.id]);
  const slots = new Set<string>();
  for (const snapshot of [...newestFirst].reverse()) {
    const age = now - snapshot.time;
    if (snapshot === newest || age > limits.maxAgeDays * DAY) continue;
    if (snapshot.kept) {
      kept.add(snapshot.id);
      continue;
    }
    const slot = slotOf(snapshot.time, age);
    if (slots.has(slot)) continue;
    slots.add(slot);
    kept.add(snapshot.id);
  }
  const keep = new Set(
    newestFirst
      .filter((snapshot) => kept.has(snapshot.id))
      .slice(0, Math.max(1, limits.maxPerNote))
      .map((snapshot) => snapshot.id),
  );
  return newestFirst.filter((snapshot) => !keep.has(snapshot.id)).map((snapshot) => snapshot.id);
}

export interface HistorySettings {
  limits: HistoryLimits;
  /** Minutes between automatic Git commits of the vault; 0 when off (the default). */
  autoCommitMinutes: number;
}

export const DEFAULT_HISTORY_SETTINGS: HistorySettings = { limits: DEFAULT_HISTORY_LIMITS, autoCommitMinutes: 0 };

function whole(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;
}

/**
 * `history.keep`, `history.days` and `git.autoCommitMinutes` of a vault config (`.doku/config.json`);
 * defaults for anything missing or out of range.
 */
export function parseHistorySettings(configText: string | null): HistorySettings {
  let config: unknown = null;
  try {
    if (configText) config = JSON.parse(configText);
  } catch {
    // unreadable config: defaults
  }
  const section = (key: string): Record<string, unknown> => {
    const value = typeof config === 'object' && config !== null ? (config as Record<string, unknown>)[key] : null;
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  };
  const history = section('history');
  const minutes = whole(section('git').autoCommitMinutes, 0, 1440) ?? 0;
  return {
    limits: {
      maxPerNote: whole(history.keep, 1, 1000) ?? DEFAULT_HISTORY_LIMITS.maxPerNote,
      maxAgeDays: whole(history.days, 1, 3650) ?? DEFAULT_HISTORY_LIMITS.maxAgeDays,
    },
    autoCommitMinutes: minutes > 0 && minutes < 5 ? 5 : minutes,
  };
}
