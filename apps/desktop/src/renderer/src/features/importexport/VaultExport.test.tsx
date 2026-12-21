// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NoteSummary, VaultExportBridge } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS, type VaultExportProgress } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { useVaultExportTools } from './useVaultExportTools.js';

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, import: true }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const NOTES = [
  { path: 'Home.md', title: 'Home', aliases: [], tags: ['start'] },
  { path: 'Atlas/Plan.md', title: 'Plan', aliases: ['Roadmap'], tags: [] },
  { path: 'Board.canvas', title: 'Board', aliases: [], tags: [] },
] as unknown as NoteSummary[];

const TEXTS: Record<string, string> = { 'Home.md': 'See [[Plan]].', 'Atlas/Plan.md': 'Back [[Home]].' };

function makeBridge(overrides: Partial<VaultExportBridge> = {}) {
  let progress: ((value: VaultExportProgress) => void) | null = null;
  const bridge: VaultExportBridge = {
    pickFolder: vi.fn(async () => '/home/ada/Site'),
    markdown: vi.fn(async () => {
      progress?.({ done: 3, total: 6 });
      return { ok: true as const, destination: '/home/ada/Site', pages: 2, files: 4 };
    }),
    site: vi.fn(async () => ({ ok: true as const, destination: '/home/ada/Site', pages: 2, files: 1 })),
    reveal: vi.fn(async () => {}),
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

function install(bridge: VaultExportBridge, read = vi.fn(async (path: string) => ({ content: TEXTS[path] ?? '' }))) {
  Object.defineProperty(window, 'doku', {
    configurable: true,
    value: { vaultExport: bridge, index: { listNotes: vi.fn(async () => NOTES) }, vault: { read } },
  });
}

function Harness({ printable = async (content: string) => content }: { printable?: (content: string, path: string) => Promise<string> }) {
  const tools = useVaultExportTools({ root: '/home/ada/Vault', vaultName: 'Vault', printable });
  return (
    <>
      <button type="button" onClick={() => tools.handlers['vault.export']?.()}>
        export
      </button>
      {tools.overlay}
    </>
  );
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
  Object.defineProperty(window, 'doku', { configurable: true, value: undefined });
});

async function openDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'export' }));
  return screen.findByRole('dialog', { name: 'Export the vault' });
}

describe('vault export', () => {
  it('sends the printable notes of the vault, with the app theme and the site words, to the website export', async () => {
    const bridge = makeBridge();
    install(bridge);
    render(<Harness printable={async (content, path) => `${content} (${path})`} />, { wrapper: Wrapper });
    const dialog = await openDialog();

    const exportButton = within(dialog).getByRole('button', { name: 'Export' }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(true);
    expect((within(dialog).getByRole('radio', { name: /Website/ }) as HTMLInputElement).checked).toBe(true);
    const title = within(dialog).getByRole('textbox', { name: 'Site title' }) as HTMLInputElement;
    expect(title.value).toBe('Vault');
    fireEvent.change(title, { target: { value: 'Atlas of notes' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Site')).toBeTruthy());
    fireEvent.click(exportButton);

    await waitFor(() => expect(within(dialog).getByRole('status').textContent).toContain('Website ready: 2 pages and 1 files.'));
    const request = vi.mocked(bridge.site).mock.calls[0]![0];
    // The index lists at most 10 000 notes at a time.
    expect(window.doku.index.listNotes).toHaveBeenCalledWith({ limit: 10_000, offset: 0 });
    expect(request.title).toBe('Atlas of notes');
    expect(request.destination).toBe('/home/ada/Site');
    expect(request.language).toBe('en');
    expect(request.labels.backlinks).toBe('Linked from');
    // The token sheet itself (vitest loads CSS as empty text; the end-to-end test reads the real one).
    expect(typeof request.theme).toBe('string');
    // Notes only (no canvas files), each as the app prints it.
    expect(request.pages).toEqual([
      { path: 'Home.md', title: 'Home', aliases: [], tags: ['start'], content: 'See [[Plan]]. (Home.md)' },
      { path: 'Atlas/Plan.md', title: 'Plan', aliases: ['Roadmap'], tags: [], content: 'Back [[Home]]. (Atlas/Plan.md)' },
    ]);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Show folder' }));
    expect(bridge.reveal).toHaveBeenCalled();
  });

  it('exports Markdown files with the link style chosen', async () => {
    const bridge = makeBridge();
    install(bridge);
    render(<Harness />, { wrapper: Wrapper });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('radio', { name: /Markdown files/ }));
    expect(within(dialog).queryByRole('textbox', { name: 'Site title' })).toBeNull();
    expect((within(dialog).getByRole('radio', { name: /Wikilinks/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(within(dialog).getByRole('radio', { name: /Markdown links/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Site')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(within(dialog).getByRole('status').textContent).toContain('Export ready: 2 notes and 4 other files.'));
    expect(bridge.markdown).toHaveBeenCalledWith({ destination: '/home/ada/Site', linkStyle: 'relative' });
    expect(bridge.site).not.toHaveBeenCalled();
  });

  it('words what went wrong and lets the person choose again', async () => {
    const bridge = makeBridge({ site: vi.fn(async () => ({ ok: false as const, error: 'destination-not-empty' as const })) });
    install(bridge);
    render(<Harness />, { wrapper: Wrapper });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Site')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(within(dialog).getByRole('alert').textContent).toContain('This folder is not empty. Choose a new or empty folder.'));
    expect((within(dialog).getByRole('button', { name: 'Choose folder…' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('stops on a note it cannot read, naming it', async () => {
    const bridge = makeBridge();
    install(bridge, vi.fn(async (path: string) => {
      if (path === 'Atlas/Plan.md') throw new Error('gone');
      return { content: TEXTS[path] ?? '' };
    }));
    render(<Harness />, { wrapper: Wrapper });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Site')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(within(dialog).getByRole('alert').textContent).toContain('Doku could not read “Plan”.'));
    expect(bridge.site).not.toHaveBeenCalled();
  });

  it('says so when the notes of the vault cannot be listed, instead of waiting forever', async () => {
    const bridge = makeBridge();
    install(bridge);
    (window.doku as unknown as { index: { listNotes: () => Promise<never> } }).index.listNotes = vi.fn(async () => {
      throw new Error('index down');
    });
    render(<Harness />, { wrapper: Wrapper });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Choose folder…' }));
    await waitFor(() => expect(within(dialog).getByText('/home/ada/Site')).toBeTruthy());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(within(dialog).getByRole('alert').textContent).toContain('Doku could not write the export.'));
    expect((within(dialog).getByRole('button', { name: 'Export' }) as HTMLButtonElement).disabled).toBe(false);
    expect(bridge.site).not.toHaveBeenCalled();
  });
});
