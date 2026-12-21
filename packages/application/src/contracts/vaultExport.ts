import type { MarkdownExportRequest, SiteExportRequestInput, VaultExportProgress, VaultExportResult } from '@doku/schemas';

/** Export of the open vault as Markdown or as a website (PRD V2.18), as the window reaches it. */
export interface VaultExportBridge {
  /** The system dialog for the folder to export into. Null when cancelled. */
  pickFolder(): Promise<string | null>;
  /** Paths of every file of the open vault (hidden folders left out); empty without a vault. */
  files?(): Promise<string[]>;
  /** The vault's files, with links written in one style. */
  markdown(request: MarkdownExportRequest): Promise<VaultExportResult>;
  /** A static website of the printable notes. */
  site(request: SiteExportRequestInput): Promise<VaultExportResult>;
  /** Shows the folder of the last export in the system's file manager. */
  reveal(): Promise<void>;
  /** Files written so far by a running export. */
  onProgress(listener: (progress: VaultExportProgress) => void): () => void;
}
