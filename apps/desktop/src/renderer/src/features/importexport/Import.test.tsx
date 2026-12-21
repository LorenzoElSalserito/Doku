// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImportsBridge } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS, type ImportProgressInfo, type ImportReportInfo } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { useImportTools } from './useImportTools.js';

function Wrapper({ children, flag = true }: { children: ReactNode; flag?: boolean }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, import: flag }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const REPORT: ImportReportInfo = {
  kind: 'notion',
  notes: 12,
  attachments: 3,
  journals: 0,
  databases: 1,
  warnings: [
    { code: 'renamed', path: 'Untitled 0123.md', detail: 'Untitled (2).md' },
    { code: 'row-without-page', path: 'Tasks.csv', detail: 'Plan' },
  ],
  skipped: [{ code: 'unreadable', path: 'img.png' }],
  counts: { renamed: 250, 'row-without-page': 1, unreadable: 1 },
};

function makeBridge(overrides: Partial<ImportsBridge> = {}) {
  let progress: ((value: ImportProgressInfo) => void) | null = null;
  const bridge: ImportsBridge = {
    pickSource: vi.fn(async ({ kind }) => (kind === 'notion' ? '/home/ada/Export.zip' : '/home/ada/Vault')),
    pickDestination: vi.fn(async () => '/home/ada/Imported'),
    preview: vi.fn(async () => ({ ok: true as const, report: REPORT })),
    run: vi.fn(async () => {
      progress?.({ done: 8, total: 16 });
      return { ok: true as const, report: REPORT };
    }),
    onProgress: vi.fn((listener) => {
      progress = listener;
      return () => {
        progress = null;
      };
    }),
    ...overrides,
  };
  return bridge;
}

function Harness({ onOpen }: { onOpen: (root: string) => void }) {
  const tools = useImportTools({ openVault: onOpen });
  return (
    <>
      <button type="button" onClick={() => tools.handlers['vault.import']?.()} disabled={!tools.handlers['vault.import']}>
        import
      </button>
      {tools.overlay}
    </>
  );
}

function install(bridge: ImportsBridge | undefined) {
  Object.defineProperty(window, 'doku', { configurable: true, value: bridge ? { imports: bridge } : undefined });
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
});

afterEach(() => {
  cleanup();
  install(undefined);
});

describe('import wizard', () => {
  it('reads a Notion archive, shows its report, and imports into the folder chosen', async () => {
    const bridge = makeBridge();
    install(bridge);
    const onOpen = vi.fn();
    render(<Harness onOpen={onOpen} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'import' }));
    const dialog = await screen.findByRole('dialog', { name: 'Import notes' });
    expect(within(dialog).getByText('Step 1 of 3: Source')).toBeTruthy();

    // Next waits for a source.
    const next = within(dialog).getByRole('button', { name: 'Next' }) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole('radio', { name: /Notion/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose archive…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Export.zip')).toBeTruthy());
    expect(bridge.pickSource).toHaveBeenCalledWith({ kind: 'notion', archiveLabel: 'ZIP archives' });
    fireEvent.click(next);
    await waitFor(() => expect(within(dialog).getByText('Step 2 of 3: Report')).toBeTruthy());
    expect(bridge.preview).toHaveBeenCalledWith({ kind: 'notion', source: '/home/ada/Export.zip', labels: { bookmarks: 'Bookmarks' } });

    // The counts, and each kind of issue with its full count (the list keeps the first ones).
    expect(within(dialog).getByText('Notes').nextSibling?.textContent).toBe('12');
    expect(within(dialog).getByText('Databases').nextSibling?.textContent).toBe('1');
    expect(within(dialog).queryByText('Daily notes')).toBeNull();
    expect(within(dialog).getByText('Names changed so they work on every system: 250')).toBeTruthy();
    expect(within(dialog).getByText('and 249 more')).toBeTruthy();
    expect(within(dialog).getByText('→ Untitled (2).md')).toBeTruthy();
    expect(within(dialog).getByRole('region', { name: 'Not imported' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    const importButton = within(dialog).getByRole('button', { name: 'Import' }) as HTMLButtonElement;
    expect(importButton.disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(importButton.disabled).toBe(false));
    await act(async () => {
      fireEvent.click(importButton);
    });
    expect(bridge.run).toHaveBeenCalledWith({ kind: 'notion', source: '/home/ada/Export.zip', destination: '/home/ada/Imported', labels: { bookmarks: 'Bookmarks' } });
    expect(await within(dialog).findByText('Imported 12 notes and 3 other files.')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Open the vault' }));
    expect(onOpen).toHaveBeenCalledWith('/home/ada/Imported');
  });

  it('words what went wrong and how to go on, and lets the person choose again', async () => {
    const bridge = makeBridge({
      preview: vi.fn(async () => ({ ok: false as const, error: 'not-a-zip' as const })),
    });
    install(bridge);
    render(<Harness onOpen={() => {}} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'import' }));
    const dialog = await screen.findByRole('dialog', { name: 'Import notes' });
    fireEvent.click(within(dialog).getByRole('radio', { name: /Notion/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose archive…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Export.zip')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('This file is not a ZIP archive.');
    expect(within(dialog).getByText('Step 1 of 3: Source')).toBeTruthy();
    // Another app: the chosen source is forgotten.
    fireEvent.click(within(dialog).getByRole('radio', { name: /Obsidian/ }));
    expect(within(dialog).getByText('Choose the folder of the vault.')).toBeTruthy();
    expect(within(dialog).queryByRole('alert')).toBeNull();
  });

  it('refuses a folder that is not empty, then imports into another', async () => {
    const run = vi
      .fn<ImportsBridge['run']>()
      .mockResolvedValueOnce({ ok: false, error: 'destination-not-empty' })
      .mockResolvedValueOnce({ ok: true, report: { ...REPORT, kind: 'obsidian' } });
    const bridge = makeBridge({ run });
    install(bridge);
    render(<Harness onOpen={() => {}} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'import' }));
    const dialog = await screen.findByRole('dialog', { name: 'Import notes' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Vault')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(within(dialog).getByText('Step 2 of 3: Report')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect((within(dialog).getByRole('button', { name: 'Import' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));
    expect((await within(dialog).findByRole('alert')).textContent).toContain('This folder is not empty.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));
    expect(await within(dialog).findByRole('status')).toBeTruthy();
  });

  it('offers nothing while the flag is off or the window has no import', () => {
    install(makeBridge());
    const { unmount } = render(<Harness onOpen={() => {}} />, { wrapper: ({ children }) => <Wrapper flag={false}>{children}</Wrapper> });
    expect((screen.getByRole('button', { name: 'import' }) as HTMLButtonElement).disabled).toBe(true);
    unmount();
    install(undefined);
    render(<Harness onOpen={() => {}} />, { wrapper: Wrapper });
    expect((screen.getByRole('button', { name: 'import' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
