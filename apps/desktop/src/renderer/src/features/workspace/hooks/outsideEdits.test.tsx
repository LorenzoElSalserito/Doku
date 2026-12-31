// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocumentSession, VaultChange } from '@doku/application';
import { WorkspaceStoreProvider, useWorkspaceStore } from '../state/workspaceStore.js';
import { useAutosave } from './useAutosave.js';
import { useDocumentTabs } from './useDocumentTabs.js';
import { useOutsideEdits } from './useOutsideEdits.js';

const LABELS = new Proxy({}, { get: () => 'label' }) as never;
const DICT = { workspace: { editorErrorBody: 'error', outsideEditKept: 'kept', outsideEditReplaced: 'replaced' } } as never;
const wrapper = ({ children }: { children: ReactNode }) => <WorkspaceStoreProvider restoringTabs={false}>{children}</WorkspaceStoreProvider>;

const note = (content: string, savedContent = content): DocumentSession => ({
  id: '/vault/Menu.md',
  kind: 'file',
  title: 'Menu',
  path: '/vault/Menu.md',
  content,
  snippet: content,
  lastOpenedAt: '2026-12-29T10:00:00.000Z',
  lastSavedAt: '2026-12-29T10:00:00.000Z',
  savedContent,
});

describe('a note open in a tab that something else writes', () => {
  let changed: (change: VaultChange) => void = () => undefined;
  const loadDocument = vi.fn();
  const saveDocument = vi.fn();
  const notify = vi.fn();
  const confirm = vi.fn(async () => true);

  const renderTabs = () =>
    renderHook(
      () => {
        const store = useWorkspaceStore();
        const tabs = useDocumentTabs(LABELS, confirm);
        useOutsideEdits('/vault');
        const { saveDocument: save } = useAutosave({
          document: tabs.document,
          saveState: tabs.saveState,
          defaultMarkdownAppPrompt: { shown: true, dismissed: true },
          dict: DICT,
          onUpdate: async () => undefined,
          replaceActiveTabWithDocument: tabs.replaceActiveTabWithDocument,
          addDocumentTab: tabs.addDocumentTab,
          setActiveTabSaveState: tabs.setActiveTabSaveState,
          setActiveTabErrorMessage: tabs.setActiveTabErrorMessage,
          notify,
        });
        return { store, tabs, save };
      },
      { wrapper },
    );

  beforeEach(() => {
    vi.clearAllMocks();
    window.doku = {
      vault: { onChange: (listener: typeof changed) => ((changed = listener), () => undefined) },
      documents: { loadDocument, saveDocument },
      system: { log: vi.fn(async () => undefined) },
    } as never;
  });
  afterEach(cleanup);

  it('shows the new text when nothing is unsaved', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one\n')));
    loadDocument.mockResolvedValue(note('one\ntwo\n'));
    await act(async () => changed({ added: [], changed: ['Menu.md'], removed: [] }));
    await waitFor(() => expect(result.current.store.tabs[0]!.document).toMatchObject({ content: 'one\ntwo\n', savedContent: 'one\ntwo\n' }));
    expect(result.current.store.tabs[0]!.saveState).toBe('saved');
  });

  it('does not reload another note, one with unsaved edits, or one typed in meanwhile', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one\n')));
    await act(async () => changed({ added: [], changed: ['Other.md'], removed: [] }));
    expect(loadDocument).not.toHaveBeenCalled();

    let answer: (document: DocumentSession) => void = () => undefined;
    loadDocument.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await act(async () => changed({ added: [], changed: ['Menu.md'], removed: [] }));
    act(() => result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'one typed\n' })));
    await act(async () => answer(note('one\ntwo\n')));
    expect(result.current.store.tabs[0]!.document).toMatchObject({ content: 'one typed\n', savedContent: 'one\n' });

    loadDocument.mockClear();
    await act(async () => changed({ added: [], changed: ['Menu.md'], removed: [] }));
    expect(loadDocument).not.toHaveBeenCalled();
  });

  it('saves against the text it started from, and shows the joined one', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    saveDocument.mockResolvedValue({ document: note('one typed\ntwo\n'), launcher: {}, outsideEdit: 'merged' });
    await act(async () => result.current.save('save'));
    expect(saveDocument).toHaveBeenCalledWith(expect.objectContaining({ content: 'one typed\n', base: 'one\n' }));
    expect(result.current.store.tabs[0]).toMatchObject({ saveState: 'saved', document: { content: 'one typed\ntwo\n' } });
    expect(notify).not.toHaveBeenCalled();
  });

  it('keeps what is typed during that save, still started from the text that was written', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    let answer: (value: unknown) => void = () => undefined;
    saveDocument.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    let saving: Promise<void> = Promise.resolve();
    act(() => void (saving = result.current.save('save')));
    act(() => result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'one typed more\n' })));
    await act(async () => {
      answer({ document: note('one typed\ntwo\n'), launcher: {}, outsideEdit: 'merged' });
      await saving;
    });
    // Saved next against `one typed`, the line `two` is an edit of the file, not a line the person removed.
    expect(result.current.store.tabs[0]).toMatchObject({ saveState: 'dirty', document: { content: 'one typed more\n', savedContent: 'one typed\n' } });
  });

  it('saves one at a time, each from the text the one before left', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    const answers: ((value: unknown) => void)[] = [];
    saveDocument.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
    let saves: Promise<unknown> = Promise.resolve();
    act(() => {
      const first = result.current.save('autosave');
      saves = Promise.all([first, result.current.save('save')]);
    });
    act(() => result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'one typed more\n' })));
    expect(saveDocument).toHaveBeenCalledTimes(1);

    await act(async () => answers[0]!({ document: note('one typed\n'), launcher: {} }));
    expect(saveDocument).toHaveBeenCalledTimes(2);
    expect(saveDocument).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'save', content: 'one typed more\n', base: 'one typed\n' }));
    await act(async () => {
      answers[1]!({ document: note('one typed more\n'), launcher: {} });
      await saves;
    });
    expect(result.current.store.tabs[0]).toMatchObject({ saveState: 'saved', document: { content: 'one typed more\n' } });
    expect(notify).not.toHaveBeenCalled();
  });

  it('leaves the person in the tab they went to while a save was running', async () => {
    const { result } = renderTabs();
    const other = { ...note('other\n'), id: '/vault/Other.md', path: '/vault/Other.md', title: 'Other' };
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    let answer: (value: unknown) => void = () => undefined;
    saveDocument.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    let saves: Promise<unknown> = Promise.resolve();
    act(() => {
      const first = result.current.save('autosave');
      saves = Promise.all([first, result.current.save('autosave')]);
    });
    act(() => result.current.tabs.activateDocumentTab(other));
    await act(async () => {
      answer({ document: note('one typed\n'), launcher: {} });
      await saves;
    });
    expect(saveDocument.mock.calls.map(([request]) => request.path)).toEqual(['/vault/Menu.md', '/vault/Menu.md']);
    expect(result.current.store.activeTabId).toBe('file:/vault/Other.md');
    expect(result.current.store.tabs.map((tab) => [tab.document?.content, tab.saveState])).toEqual([
      ['one typed\n', 'saved'],
      ['other\n', 'saved'],
    ]);
  });

  it('does not bring back a tab closed while its save ran', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    let answer: (value: unknown) => void = () => undefined;
    saveDocument.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    let saving: Promise<void> = Promise.resolve();
    act(() => void (saving = result.current.save('save')));
    await act(async () => result.current.tabs.handleCloseTab('file:/vault/Menu.md'));
    await act(async () => {
      answer({ document: note('one typed\n'), launcher: {} });
      await saving;
    });
    expect(result.current.store.tabs).toEqual([]);
  });

  it.each([
    ['closed', false],
    ['closed and opened again', true],
  ])('brings back the text of a tab %s while its save ran when the save fails', async (_name, reopened) => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    let fail: (error: Error) => void = () => undefined;
    saveDocument.mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    let saving: Promise<void> = Promise.resolve();
    act(() => void (saving = result.current.save('save')));
    await act(async () => result.current.tabs.handleCloseTab('file:/vault/Menu.md'));
    expect(result.current.store.tabs).toEqual([]);
    if (reopened) act(() => result.current.tabs.activateDocumentTab(note('one\n')));
    await act(async () => {
      fail(new Error('No space left on the disk'));
      await saving;
    });
    expect(result.current.store.tabs).toMatchObject([{ saveState: 'error', errorMessage: 'No space left on the disk', document: { content: 'one typed\n' } }]);
    expect(notify).toHaveBeenCalledExactlyOnceWith('No space left on the disk');
  });

  it('keeps text not saved yet when its file is opened again', () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    act(() => result.current.tabs.activateDocumentTab(note('one\n')));
    expect(result.current.store.tabs).toMatchObject([{ saveState: 'dirty', document: { content: 'one typed\n' } }]);
  });

  it('keeps unsaved text unsaved when the person cancels, and asks before closing it when a save failed', async () => {
    const { result } = renderTabs();
    const fail = (message: string) =>
      saveDocument.mockRejectedValue(new Error(`Error invoking remote method 'documents:save': Error: ${message}`));
    act(() => result.current.tabs.activateDocumentTab(note('one typed\n', 'one\n'), 'dirty'));
    fail('Save operation canceled.');
    await act(async () => result.current.save('saveAs'));
    expect(result.current.store.tabs[0]).toMatchObject({ saveState: 'dirty', errorMessage: null });

    fail('No space left on the disk');
    await act(async () => result.current.save('save'));
    expect(result.current.store.tabs[0]).toMatchObject({ saveState: 'error', errorMessage: 'No space left on the disk' });
    confirm.mockResolvedValue(false);
    await act(async () => result.current.tabs.handleCloseTab('file:/vault/Menu.md'));
    expect(confirm).toHaveBeenCalledOnce();
    expect(result.current.store.tabs).toHaveLength(1);

    act(() => result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'one\n' })));
    fail('Save operation canceled.');
    await act(async () => result.current.save('saveAs'));
    expect(result.current.store.tabs[0]!.saveState).toBe('saved');
    // Typed right before the dialog was asked for, and not rendered yet.
    await act(async () => {
      result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'one typed\n' }));
      await result.current.save('saveAs');
    });
    expect(result.current.store.tabs[0]!.saveState).toBe('dirty');
  });

  it.each(['kept', 'replaced'] as const)('tells the person when the other text was %s', async (outsideEdit) => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('mine\n', 'one\n'), 'dirty'));
    saveDocument.mockResolvedValue({ document: note('mine\n'), launcher: {}, outsideEdit });
    await act(async () => result.current.save('save'));
    expect(notify).toHaveBeenCalledExactlyOnceWith(outsideEdit);
  });
});
