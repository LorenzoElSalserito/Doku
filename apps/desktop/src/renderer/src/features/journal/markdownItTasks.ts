/**
 * Tasks in the preview (PRD V2.8.3): a list item or paragraph that starts
 * with a Logseq marker (`TODO`, `DOING`, …) or a GFM checkbox becomes a task
 * with its source line, `[#A]` becomes a priority token and
 * `SCHEDULED: <…>` / `DEADLINE: <…>` become date tokens. The file is not
 * touched: the preview only draws what is written.
 */
import type MarkdownIt from 'markdown-it';
import { PLANNING_STAMP_RE, isTaskClosed, type TaskMarker } from '@doku/domain';

type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];
type Token = StateCore['tokens'][number];

export interface TaskMeta {
  marker: TaskMarker;
  /** True for a GFM checkbox. */
  checkbox: boolean;
  done: boolean;
  /** 0-based source line of the block, when known. */
  line: number | null;
  /** First line of the task text, for accessible names. */
  text: string;
}

const MARKER_RE = /^(TODO|DOING|DONE|LATER|NOW|WAITING|IN-PROGRESS|CANCELED|CANCELLED)(?:[ \t]+|$)/;
const PRIORITY_RE = /\[#([ABC])\]/g;

function plainText(inline: Token): string {
  return (inline.content.split('\n')[0] ?? '')
    .replace(/^\[[ xX]\][ \t]*/, '')
    .replace(MARKER_RE, '')
    .replace(PRIORITY_RE, '')
    .trim();
}

/** Splits a text token on `re`, turning each match into a token built by `make`. */
function splitText(
  state: StateCore,
  token: Token,
  re: RegExp,
  make: (match: RegExpExecArray) => Token,
): Token[] {
  const out: Token[] = [];
  let last = 0;
  re.lastIndex = 0;
  for (let match = re.exec(token.content); match; match = re.exec(token.content)) {
    if (match.index > last) {
      const text = new state.Token('text', '', 0);
      text.content = token.content.slice(last, match.index);
      out.push(text);
    }
    out.push(make(match));
    last = match.index + match[0].length;
  }
  if (out.length === 0) return [token];
  if (last < token.content.length) {
    const text = new state.Token('text', '', 0);
    text.content = token.content.slice(last);
    out.push(text);
  }
  return out;
}

/** Date tokens (and, in a task, priority tokens) inside a block's inline children. */
function markInline(state: StateCore, inline: Token, task: boolean): void {
  const children: Token[] = [];
  for (const child of inline.children ?? []) {
    if (child.type !== 'text') {
      children.push(child);
      continue;
    }
    const parts = splitText(state, child, PLANNING_STAMP_RE, (match) => {
      const token = new state.Token('doku_planning', '', 0);
      token.meta = { kind: match[1], date: match[2], extra: (match[3] ?? '').trim() };
      return token;
    }).flatMap((part) =>
      task && part.type === 'text'
        ? splitText(state, part, PRIORITY_RE, (match) => {
            const token = new state.Token('doku_priority', '', 0);
            token.meta = { priority: match[1] };
            return token;
          })
        : [part],
    );
    children.push(...parts);
  }
  // A date line starts after a line break: the chip follows the text instead.
  inline.children = children.filter(
    (child, index) => !(child.type === 'softbreak' && children[index + 1]?.type === 'doku_planning'),
  );
}

function taskRule(state: StateCore): void {
  const tokens = state.tokens;
  for (let index = 0; index < tokens.length; index += 1) {
    const open = tokens[index]!;
    const isItem = open.type === 'list_item_open';
    if (!isItem && !(open.type === 'paragraph_open' && open.level === 0)) continue;
    const paragraph = isItem ? tokens[index + 1] : open;
    const inline = isItem ? tokens[index + 2] : tokens[index + 1];
    if (!paragraph || paragraph.type !== 'paragraph_open' || !inline || inline.type !== 'inline') continue;
    const line = open.map?.[0] ?? null;
    // `- [ ]` items were already marked by the task-list rule.
    const box = isItem ? open.attrGet('data-task') : null;
    let marker: TaskMarker | null = box === 'open' ? 'TODO' : box === 'done' ? 'DONE' : null;
    if (!marker) {
      const first = inline.children?.[0];
      const match = first?.type === 'text' ? MARKER_RE.exec(first.content) : null;
      if (!match || !first) {
        // Any block may carry dates, as Logseq writes them.
        if (/(?:SCHEDULED|DEADLINE):/.test(inline.content)) markInline(state, inline, false);
        continue;
      }
      marker = match[1] as TaskMarker;
      first.content = first.content.slice(match[0].length);
    }
    const meta: TaskMeta = {
      marker,
      checkbox: box !== null,
      done: isTaskClosed(marker),
      line,
      text: plainText(inline),
    };
    open.meta = { ...(open.meta as object | null), task: meta };
    if (isItem) open.attrSet('data-task', meta.done ? 'done' : 'open');
    markInline(state, inline, true);
  }
}

export function markdownItTasks(md: MarkdownIt): void {
  md.core.ruler.after('inline', 'doku_tasks', taskRule);
}
