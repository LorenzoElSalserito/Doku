import type { ImportPickSourceRequest, ImportProgressInfo, ImportRequest, ImportResult, ImportRunRequest } from '@doku/schemas';

/** Import of notes from Obsidian, Logseq and Notion (PRD V2.19), as the window reaches it. */
export interface ImportsBridge {
  /** The system dialog for the source: a folder, or for Notion a ZIP archive. Null when cancelled. */
  pickSource(request: ImportPickSourceRequest): Promise<string | null>;
  /** The system dialog for the folder to import into. Null when cancelled. */
  pickDestination(): Promise<string | null>;
  /** The report of what the import would write, writing nothing. */
  preview(request: ImportRequest): Promise<ImportResult>;
  /** Imports into the destination (a new or empty folder). */
  run(request: ImportRunRequest): Promise<ImportResult>;
  /** Files written so far by a running import. */
  onProgress(listener: (progress: ImportProgressInfo) => void): () => void;
}
