import { promises as fs } from 'node:fs';
import { basename } from 'node:path';
import { BrowserWindow, dialog, ipcMain, type SaveDialogOptions } from 'electron';
import {
  ImageExportRequestSchema,
  PdfExportRequestSchema,
  type ImageExportResult,
  type PdfExportRequest,
  type PdfExportResult,
} from '@doku/schemas';
import { LatexPdfExportService } from '../export/latexPdfExportService.js';
import { WeasyPdfExportService } from '../export/weasyPdfExportService.js';
import type { SessionLogger } from '../logging/sessionLogger.js';
import { IPC_CHANNELS } from './channels.js';

export function registerExportChannel(
  services = {
    lualatex: new LatexPdfExportService(),
    weasy: new WeasyPdfExportService(),
  },
  logger?: SessionLogger,
  options: {
    /** Why the export programs cannot run here (null when they can); checked before the save dialog. */
    runtimeProblem?: () => string | null;
  } = {},
): () => void {
  let runtimeProblem: string | null | undefined;
  const exportPdfHandler = async (
    event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<PdfExportResult> => {
    const input = PdfExportRequestSchema.parse(raw);
    const ownerWindow = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    logger?.info('export:pdf-requested', {
      engine: input.engine,
      title: input.title ?? null,
      hasSourcePath: Boolean(input.sourcePath),
      contentLength: input.content.length,
    });
    runtimeProblem ??= options.runtimeProblem?.() ?? null;
    if (runtimeProblem) {
      logger?.warn('export:pdf-runtime-unsupported', { reason: runtimeProblem });
      throw new Error(runtimeProblem);
    }
    const outputPath = await requestPdfSavePath(ownerWindow, input);

    if (!outputPath) {
      logger?.info('export:pdf-cancelled', { engine: input.engine });
      throw new Error('Export operation canceled.');
    }

    if (input.engine === 'weasy') {
      const result = await services.weasy.exportPdf(input, outputPath);
      logger?.info('export:pdf-completed', result);
      return result;
    }

    const result = await services.lualatex.exportPdf(input, outputPath);
    logger?.info('export:pdf-completed', result);
    return result;
  };

  ipcMain.handle(IPC_CHANNELS.exportsPdf, exportPdfHandler);
  ipcMain.handle(IPC_CHANNELS.exportsImage, (event, raw: unknown) => exportImage(event, raw, logger));

  return () => {
    ipcMain.removeHandler(IPC_CHANNELS.exportsPdf);
    ipcMain.removeHandler(IPC_CHANNELS.exportsImage);
  };
}

/** Saves a PNG or SVG where the user picks (PRD V2.13: graph export). */
async function exportImage(
  event: Electron.IpcMainInvokeEvent,
  raw: unknown,
  logger?: SessionLogger,
): Promise<ImageExportResult> {
  const input = ImageExportRequestSchema.parse(raw);
  const ownerWindow = BrowserWindow.fromWebContents(event.sender) ?? undefined;
  const dialogOptions: SaveDialogOptions = {
    defaultPath: `${sanitizeFileName(input.name)}.${input.format}`,
    filters: [{ name: input.format.toUpperCase(), extensions: [input.format] }],
  };
  const result = ownerWindow
    ? await dialog.showSaveDialog(ownerWindow, dialogOptions)
    : await dialog.showSaveDialog(dialogOptions);
  if (result.canceled || !result.filePath) return { outputPath: null };
  const bytes = input.format === 'png' ? Buffer.from(input.data, 'base64') : Buffer.from(input.data, 'utf-8');
  await fs.writeFile(result.filePath, bytes);
  logger?.info('export:image-completed', { format: input.format, bytes: bytes.length });
  return { outputPath: result.filePath };
}

async function requestPdfSavePath(
  ownerWindow: BrowserWindow | undefined,
  input: PdfExportRequest,
): Promise<string | null> {
  const dialogOptions: SaveDialogOptions = {
    defaultPath: buildDefaultPdfName(input),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  };

  const result = ownerWindow
    ? await dialog.showSaveDialog(ownerWindow, dialogOptions)
    : await dialog.showSaveDialog(dialogOptions);

  return result.canceled ? null : (result.filePath ?? null);
}

function buildDefaultPdfName(input: PdfExportRequest): string {
  if (input.sourcePath) {
    return basename(input.sourcePath).replace(/\.[^.]+$/, '.pdf');
  }

  return `${sanitizeFileName(input.title ?? 'document')}.pdf`;
}

function sanitizeFileName(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, '-')
    .toLowerCase();
}
