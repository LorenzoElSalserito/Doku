// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { useRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocumentSession, DocumentSummary } from '@doku/application';
import { DEFAULT_SETTINGS } from '@doku/schemas';
import { WorkspaceStoreProvider, useWorkspaceStore } from '../state/workspaceStore.js';
import { useDocumentLoader } from './useDocumentLoader.js';
import { useDocumentOpening } from './useDocumentOpening.js';
import { useDocumentTabs } from './useDocumentTabs.js';

const LABELS = new Proxy({}, { get: () => 'label' }) as never;
const DICT = {
  workspace: { editorErrorBody: 'error', missingDocumentNotice: 'missing', untitledDocument: 'Untitled', tabs: { missingDocumentFile: 'gone' } },
} as never;
const wrapper = ({ children }: { children: ReactNode }) => <WorkspaceStoreProvider restoringTabs={false}>{children}</WorkspaceStoreProvider>;

const note = (name: string, content: string, savedContent = content): DocumentSession => ({
  id: `/vault/${name}.md`,
  kind: 'file',
  title: name,
  path: `/vault/${name}.md`,
  content,
  snippet: content,
  lastOpenedAt: '2026-12-30T10:00:00.000Z',
  lastSavedAt: '2026-12-30T10:00:00.000Z',
  savedContent,
});
const recent = (name: string): DocumentSummary => {
  const { id, kind, title, path, snippet, lastOpenedAt } = note(name, name);
  return { id, kind, title, path, snippet, lastOpenedAt };
};

describe('documents asked for one after the other', () => {
  const reads = new Map<string, (document: DocumentSession | null) => void>();
  const openMarkdownFile = vi.fn();
  const onUpdate = vi.fn(async () => undefined);
  const confirm = vi.fn(async () => true);

  const renderWorkspaceHooks = () =>
    renderHook(
      () => {
        const store = useWorkspaceStore();
        const tabs = useDocumentTabs(LABELS, confirm);
        const launcherRef = useRef(DEFAULT_SETTINGS.launcher);
        useDocumentLoader(DICT, launcherRef, onUpdate);
        const opening = useDocumentOpening(onUpdate, tabs.activateDocumentTab, tabs.addDocumentTab);
        return { store, tabs, opening };
      },
      { wrapper },
    );
  const tabOf = (store: ReturnType<typeof useWorkspaceStore>, name: string) =>
    store.tabs.find((tab) => (tab.document ?? tab.summary)?.path === `/vault/${name}.md`);

  beforeEach(() => {
    vi.clearAllMocks();
    reads.clear();
    window.doku = {
      documents: {
        openMarkdownFile,
        loadDocument: vi.fn((summary: DocumentSummary) => new Promise((resolve) => reads.set(summary.title, resolve))),
        onOpenFileRequest: () => () => undefined,
      },
      system: { log: vi.fn(async () => undefined) },
    } as never;
  });
  afterEach(cleanup);

  it('fills both tabs when a recent document is chosen while another is read, and stays on the last', async () => {
    const { result } = renderWorkspaceHooks();
    act(() => result.current.opening.handleSelectRecent(recent('First')));
    act(() => result.current.opening.handleSelectRecent(recent('Second')));
    await act(async () => reads.get('Second')!(note('Second', 'two')));
    await act(async () => reads.get('First')!(note('First', 'one')));

    expect(tabOf(result.current.store, 'First')).toMatchObject({ loadState: 'ready', document: { content: 'one' } });
    expect(tabOf(result.current.store, 'Second')).toMatchObject({ loadState: 'ready', document: { content: 'two' } });
    expect(result.current.store.activeTabId).toBe(tabOf(result.current.store, 'Second')!.id);
  });

  it('says so in its own tab, without a notice, when the document left behind is missing', async () => {
    const { result } = renderWorkspaceHooks();
    act(() => result.current.opening.handleSelectRecent(recent('First')));
    act(() => result.current.opening.handleSelectRecent(recent('Second')));
    await act(async () => reads.get('Second')!(note('Second', 'two')));
    await act(async () => reads.get('First')!(null));

    expect(tabOf(result.current.store, 'First')).toMatchObject({ loadState: 'missing', errorMessage: 'gone' });
    expect(result.current.store.noticeMessage).toBeNull();
  });

  it('does not bring back a tab closed while its document was read', async () => {
    const { result } = renderWorkspaceHooks();
    act(() => result.current.tabs.activateDocumentTab(note('Open', 'open')));
    act(() => result.current.opening.handleSelectRecent(recent('First')));
    await act(async () => result.current.tabs.handleCloseTab(tabOf(result.current.store, 'First')!.id));
    await act(async () => reads.get('First')!(note('First', 'one')));

    expect(tabOf(result.current.store, 'First')).toBeUndefined();
    expect(result.current.store.activeSummary).toBeNull();
  });

  it('keeps the text not saved yet of a file already open when a missing tab is reopened on it', async () => {
    const { result } = renderWorkspaceHooks();
    act(() => result.current.opening.handleSelectRecent(recent('Lost')));
    await act(async () => reads.get('Lost')!(null));
    await waitFor(() => expect(tabOf(result.current.store, 'Lost')?.loadState).toBe('missing'));
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'typed', 'saved'), 'dirty'));

    openMarkdownFile.mockResolvedValue({ document: note('Menu', 'saved'), launcher: DEFAULT_SETTINGS.launcher });
    await act(async () => result.current.opening.handleReopenTabFromDisk(tabOf(result.current.store, 'Lost')!.id));

    expect(tabOf(result.current.store, 'Lost')).toBeUndefined();
    expect(tabOf(result.current.store, 'Menu')).toMatchObject({ saveState: 'dirty', document: { content: 'typed' } });
    expect(result.current.store.activeTabId).toBe(tabOf(result.current.store, 'Menu')!.id);
  });
});
