/**
 * Preview of a replace in the vault (PRD V2.9 SHOULD; PLAN K3.4): per note,
 * how many occurrences change and the first lines before and after, with a
 * check box to leave the note out. Nothing is written here.
 */
import type { ReplacePlan } from '@doku/application';
import type { Dictionary } from '../../i18n/keys.js';

const MAX_FILES = 200;

interface ReplacePanelProps {
  plan: ReplacePlan | null;
  /** The plan waits for the vault to be indexed. */
  waiting: boolean;
  excluded: ReadonlySet<string>;
  copy: Dictionary['palette'];
  onToggle: (path: string) => void;
}

export function ReplacePanel({ plan, waiting, excluded, copy, onToggle }: ReplacePanelProps) {
  if (!plan) return waiting ? <p className="palette__empty">{copy.indexing}</p> : null;
  if (plan.files.length === 0) return <p className="palette__empty">{copy.noResults}</p>;
  return (
    <ul className="palette__replace-list">
      {plan.files.slice(0, MAX_FILES).map((file) => {
        const id = `replace-${file.path}`;
        return (
          <li key={file.path} className="palette__replace-file">
            <div className="palette__replace-head">
              <input
                id={id}
                type="checkbox"
                checked={!excluded.has(file.path)}
                onChange={() => onToggle(file.path)}
                aria-label={copy.replace.include.replace('{{name}}', file.title)}
              />
              <label htmlFor={id} className="palette__replace-title">
                <span className="palette__primary">{file.title}</span>
                <span className="palette__secondary">{file.path}</span>
              </label>
              <span className="palette__count">{file.count}</span>
            </div>
            <ol className="palette__replace-changes">
              {file.changes.map((change) => (
                <li key={change.line} className="palette__replace-change">
                  <span
                    className="palette__line"
                    aria-label={copy.line.replace('{{line}}', String(change.line + 1))}
                  >
                    {change.line + 1}
                  </span>
                  <span className="palette__replace-diff">
                    <del>{change.before}</del>
                    <ins>{change.after}</ins>
                  </span>
                </li>
              ))}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}
