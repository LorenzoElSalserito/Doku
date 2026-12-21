/**
 * Where a vault keeps its templates (PRD V2.11): `templates/*.md`, the
 * daily note's template and one per folder, read from `.doku/config.json`:
 *
 *   "templates": {
 *     "journal": "templates/Daily.md",
 *     "byFolder": { "Projects": "templates/Project.md" }
 *   }
 */
import { JOURNAL_TEMPLATE_PATH } from '../tasks/journal';

export const TEMPLATES_FOLDER = 'templates';

export interface TemplateSettings {
  /** Template of new daily notes. */
  journal: string;
  /** Template of the new notes of a folder (and its subfolders), by vault-relative folder. */
  byFolder: Readonly<Record<string, string>>;
}

const DEFAULT_TEMPLATE_SETTINGS: TemplateSettings = { journal: JOURNAL_TEMPLATE_PATH, byFolder: {} };

const clean = (path: string) => path.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');

/** A vault-relative `.md` path without `..`, or null. */
function notePath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const path = clean(value);
  if (!/\.md$/i.test(path) || path.split('/').some((part) => part === '..' || part === '.' || part === '')) return null;
  return path;
}

/** Is `path` a template: a `.md` file inside `templates/`. */
export function isTemplatePath(path: string): boolean {
  return /\.md$/i.test(path) && clean(path).toLowerCase().startsWith(`${TEMPLATES_FOLDER}/`);
}

/** The `templates` section of a vault config; defaults for what is missing or invalid. */
export function parseTemplateSettings(configText: string | null): TemplateSettings {
  if (!configText) return DEFAULT_TEMPLATE_SETTINGS;
  let config: unknown;
  try {
    config = JSON.parse(configText);
  } catch {
    return DEFAULT_TEMPLATE_SETTINGS;
  }
  const section = (config as { templates?: unknown } | null)?.templates;
  if (typeof section !== 'object' || section === null || Array.isArray(section)) return DEFAULT_TEMPLATE_SETTINGS;
  const { journal, byFolder } = section as { journal?: unknown; byFolder?: unknown };
  const folders: Record<string, string> = {};
  if (typeof byFolder === 'object' && byFolder !== null && !Array.isArray(byFolder)) {
    for (const [folder, template] of Object.entries(byFolder)) {
      const path = notePath(template);
      const key = clean(folder);
      if (path && !key.split('/').includes('..')) folders[key] = path;
    }
  }
  return { journal: notePath(journal) ?? JOURNAL_TEMPLATE_PATH, byFolder: folders };
}

/** The template of a new note in `folder`: the closest folder that has one, or null. */
export function templateForFolder(settings: TemplateSettings, folder: string): string | null {
  let current = clean(folder);
  for (;;) {
    const match = Object.entries(settings.byFolder).find(([key]) => key.toLowerCase() === current.toLowerCase());
    if (match) return match[1];
    if (current === '') return null;
    current = current.includes('/') ? current.slice(0, current.lastIndexOf('/')) : '';
  }
}
