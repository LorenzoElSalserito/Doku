// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocumentSaveRequest, DocumentSession } from '@doku/application';
import { readyToLeave, trackWrite } from '../../../leaving.js';
import { WorkspaceStoreProvider, useWorkspaceStore } from '../state/workspaceStore.js';
import { useAutosave } from './useAutosave.js';
import { useDocumentTabs } from './useDocumentTabs.js';
import { useWindowClosing } from './useWindowClosing.js';

const LABELS = new Proxy({}, { get: () => 'label' }) as never;
const DICT = { workspace: { editorErrorBody: 'error', outsideEditKept: 'kept', outsideEditReplaced: 'replaced' } } as never;
const wrapper = ({ children }: { children: ReactNode }) => <WorkspaceStoreProvider restoringTabs={false}>{children}</WorkspaceStoreProvider>;

const note = (name: string, content: string): DocumentSession => ({
  id: `/vault/${name}.md`,
  kind: 'file',
  title: name,
  path: `/vault/${name}.md`,
  content,
  snippet: content,
  lastOpenedAt: '2026-12-30T10:00:00.000Z',
  lastSavedAt: '2026-12-30T10:00:00.000Z',
  savedContent: content,
});

describe('text typed just before leaving it', () => {
  const saveDocument = vi.fn();
  const notify = vi.fn();
  const confirm = vi.fn(async () => true);
  const persistSession = vi.fn(async () => undefined);
  const askToLeave = vi.fn(async () => false);
  let closeWindow: () => Promise<boolean>;

  const renderTabs = () =>
    renderHook(
      () => {
        const store = useWorkspaceStore();
        const tabs = useDocumentTabs(LABELS, confirm);
        const autosave = useAutosave({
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
        useWindowClosing({ saveAll: autosave.saveAll, persistSession, askToLeave });
        return { store, tabs, autosave };
      },
      { wrapper },
    );
  type Hook = ReturnType<typeof renderTabs>['result'];
  const type = (result: Hook, content: string) =>
    act(() => result.current.tabs.editActiveTabDocument((current) => ({ ...current, content })));
  const tab = (result: Hook, name: string) => result.current.store.tabs.find((item) => item.document?.title === name);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    askToLeave.mockResolvedValue(false);
    saveDocument.mockImplementation(async (input: DocumentSaveRequest) => ({
      document: { ...note(input.title, input.content), savedContent: input.content },
      launcher: {},
    }));
    window.doku = {
      documents: { saveDocument },
      system: {
        logEvent: vi.fn(async () => undefined),
        onWindowClosing: (listener: typeof closeWindow) => ((closeWindow = listener), () => undefined),
      },
    } as never;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('is saved when another tab comes to the front at once', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    type(result, 'soup and bread');
    act(() => result.current.tabs.handleActivateTab('file:/vault/Recipe.md'));
    await act(() => vi.advanceTimersByTimeAsync(5000));

    expect(saveDocument.mock.calls.map(([input]) => [input.title, input.content])).toEqual([['Menu', 'soup and bread']]);
    expect(tab(result, 'Menu')?.saveState).toBe('saved');
    expect(result.current.store.tabs.map((item) => item.document?.title)).toEqual(['Recipe', 'Menu']);
    expect(result.current.tabs.document?.title).toBe('Recipe');
    expect(tab(result, 'Recipe')?.document?.content).toBe('flour');
  });

  it('is saved once more when it was typed during the save, however busy the other tab is', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    type(result, 'soup and');
    const answers: (() => void)[] = [];
    saveDocument.mockImplementation(
      (input: DocumentSaveRequest) =>
        new Promise((resolve) =>
          answers.push(() => resolve({ document: { ...note(input.title, input.content), savedContent: input.content }, launcher: {} })),
        ),
    );
    await act(() => vi.advanceTimersByTimeAsync(900));
    type(result, 'soup and bread');
    act(() => result.current.tabs.handleActivateTab('file:/vault/Recipe.md'));
    type(result, 'flour, eggs');
    type(result, 'flour, eggs, salt');
    await act(async () => answers.shift()!());
    await act(async () => answers.shift()!());

    expect(saveDocument.mock.calls.map(([input]) => input.content)).toEqual(['soup and', 'soup and bread']);
    expect(tab(result, 'Menu')?.saveState).toBe('saved');
    expect(tab(result, 'Recipe')?.document?.content).toBe('flour, eggs, salt');
  });

  it('is kept, and the person is told, when the tab left cannot be saved', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    type(result, 'soup and bread');
    saveDocument.mockRejectedValue(new Error('EACCES'));
    act(() => result.current.tabs.handleActivateTab('file:/vault/Recipe.md'));
    await act(() => vi.advanceTimersByTimeAsync(5000));

    expect(saveDocument).toHaveBeenCalledTimes(1);
    expect(tab(result, 'Menu')).toMatchObject({ saveState: 'error', document: { content: 'soup and bread' } });
    expect(tab(result, 'Recipe')?.saveState).toBe('saved');
    expect(notify.mock.calls).toEqual([[expect.stringMatching(/^Menu: /)]]);
  });

  it('names its note when the file had changed too and another tab is on screen', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    saveDocument.mockResolvedValue({ document: note('Menu', 'soup and bread'), launcher: {}, outsideEdit: 'kept' });
    type(result, 'soup and bread');
    await act(() => vi.advanceTimersByTimeAsync(900));
    type(result, 'soup and bread');
    act(() => result.current.tabs.handleActivateTab('file:/vault/Recipe.md'));
    await act(() => vi.advanceTimersByTimeAsync(0));

    expect(notify.mock.calls).toEqual([['kept'], ['Menu: kept']]);
  });

  it('is saved in every tab before the window closes, with the list of the tabs', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
    type(result, 'flour, eggs');
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    type(result, 'soup and bread');
    let closes = false;
    await act(async () => (closes = await closeWindow()));

    expect(closes).toBe(true);
    expect(saveDocument.mock.calls.map(([input]) => input.content)).toEqual(['flour, eggs', 'soup and bread']);
    expect(persistSession).toHaveBeenCalledTimes(1);
    expect(askToLeave).not.toHaveBeenCalled();
  });

  it('counts as unsaved before React has drawn it: closing the window saves it, closing its tab asks', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    let closed: Promise<boolean> | undefined;
    await act(async () => {
      result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'soup and bread' }));
      closed = closeWindow();
    });
    expect(await closed).toBe(true);
    expect(saveDocument.mock.calls.map(([input]) => input.content)).toEqual(['soup and bread']);

    confirm.mockResolvedValueOnce(false);
    await act(async () => {
      result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: 'soup, bread, salt' }));
      await result.current.tabs.handleCloseTab('file:/vault/Menu.md');
    });
    expect(confirm).toHaveBeenCalledOnce();
    expect(tab(result, 'Menu')?.document?.content).toBe('soup, bread, salt');
  });

  describe('while Doku asks whether to close its tab without saving', () => {
    let answers: ((close: boolean) => void)[];
    const close = async (result: Hook) => {
      await act(async () => void result.current.tabs.handleCloseTab('file:/vault/Menu.md'));
    };
    const answer = (value: boolean) => act(async () => answers.at(-1)!(value));
    const written = () => saveDocument.mock.calls.map(([input]) => input.content);

    beforeEach(() => {
      answers = [];
      // As the real dialog does, a new question answers no to the one before.
      confirm.mockImplementation(() => {
        answers.at(-1)?.(false);
        return new Promise<boolean>((resolve) => answers.push(resolve));
      });
    });
    afterEach(() => void confirm.mockImplementation(async () => true));

    it.each(['stays on screen', 'is left for another one'])('is not written, however long the answer takes, when the tab %s', async (then) => {
      const { result } = renderTabs();
      act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
      act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
      type(result, 'soup and bread');
      await close(result);
      // Asked twice, with Ctrl+W pressed again.
      await close(result);
      if (then === 'is left for another one') act(() => result.current.tabs.handleActivateTab('file:/vault/Recipe.md'));
      await act(() => vi.advanceTimersByTimeAsync(5000));
      await answer(true);
      await act(() => vi.advanceTimersByTimeAsync(5000));

      expect(written()).toEqual([]);
      expect(tab(result, 'Menu')).toBeUndefined();
    });

    it('is saved after all when the person keeps the tab', async () => {
      const { result } = renderTabs();
      act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
      type(result, 'soup and bread');
      await close(result);
      await act(() => vi.advanceTimersByTimeAsync(5000));
      await answer(false);
      await act(() => vi.advanceTimersByTimeAsync(900));

      expect(written()).toEqual(['soup and bread']);
      expect(tab(result, 'Menu')?.saveState).toBe('saved');
    });

    it('is not written by a save that was only waiting for the one before', async () => {
      const { result } = renderTabs();
      act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
      let end = () => undefined as void;
      saveDocument.mockImplementationOnce(
        (input: DocumentSaveRequest) =>
          new Promise((resolve) => {
            end = () => resolve({ document: { ...note(input.title, input.content), savedContent: input.content }, launcher: {} });
          }),
      );
      type(result, 'soup and');
      await act(() => vi.advanceTimersByTimeAsync(900));
      type(result, 'soup and bread');
      await act(() => vi.advanceTimersByTimeAsync(900));
      await close(result);
      await act(async () => end());
      await act(() => vi.advanceTimersByTimeAsync(5000));
      expect(written()).toEqual(['soup and']);

      await answer(false);
      await act(() => vi.advanceTimersByTimeAsync(900));
      expect(written()).toEqual(['soup and', 'soup and bread']);
    });

    it('is saved when the window closes before the answer', async () => {
      const { result } = renderTabs();
      act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
      type(result, 'soup and bread');
      await close(result);
      await act(async () => expect(await closeWindow()).toBe(true));
      expect(written()).toEqual(['soup and bread']);
    });
  });

  it('keeps the window open when it cannot be saved, until the person chooses to leave without it', async () => {
    const closeAgain = vi.spyOn(window, 'close').mockImplementation(() => undefined);
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    type(result, 'soup and bread');
    saveDocument.mockRejectedValue(new Error('EACCES'));
    const answers: boolean[] = [];
    const close = () => act(async () => void answers.push(await closeWindow()));
    await close();
    expect(closeAgain).not.toHaveBeenCalled();
    askToLeave.mockResolvedValue(true);
    await close();
    expect(closeAgain).toHaveBeenCalledTimes(1);
    await close();

    expect(answers).toEqual([false, false, true]);
    expect(askToLeave).toHaveBeenCalledTimes(2);
  });

  it('waits for the writes still running, such as a snippet', async () => {
    renderTabs();
    let written = () => {};
    void trackWrite(new Promise<void>((resolve) => (written = resolve)));
    let closes: boolean | null = null;
    await act(async () => void closeWindow().then((answer) => (closes = answer)));
    expect(closes).toBeNull();
    await act(async () => written());
    expect(closes).toBe(true);
  });

  it('asks when the disk does not answer in time', async () => {
    renderTabs();
    let end = (): void => undefined;
    void trackWrite(new Promise<void>((resolve) => (end = resolve)));
    const answer = vi.fn();
    void closeWindow().then(answer);
    await act(() => vi.advanceTimersByTimeAsync(7_900));
    expect(answer).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(answer).toHaveBeenCalledWith(false);
    expect(askToLeave).toHaveBeenCalledTimes(1);
    end();
  });

  it('is saved before a command that ends Doku, which the person can stop', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    type(result, 'soup and bread');
    saveDocument.mockRejectedValue(new Error('EACCES'));
    let ready: boolean | null = null;
    await act(async () => (ready = await readyToLeave()));
    expect(ready).toBe(false);
    askToLeave.mockResolvedValue(true);
    await act(async () => (ready = await readyToLeave()));
    expect(ready).toBe(true);
  });

  it('goes from the field being edited to its own note before another tab comes to the front', async () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Recipe', 'flour')));
    act(() => result.current.tabs.activateDocumentTab(note('Menu', 'soup')));
    const field = document.body.appendChild(document.createElement('input'));
    field.dataset.draft = '';
    field.addEventListener('blur', () => result.current.tabs.editActiveTabDocument((current) => ({ ...current, content: `${current.content} #lunch` })), { once: true });
    field.focus();
    act(() => result.current.tabs.handleActivateTab('file:/vault/Recipe.md'));
    await act(() => vi.advanceTimersByTimeAsync(5000));
    field.remove();

    expect(tab(result, 'Menu')?.document?.content).toBe('soup #lunch');
    expect(tab(result, 'Recipe')?.document?.content).toBe('flour');
    expect(saveDocument.mock.calls.map(([input]) => input.title)).toEqual(['Menu']);
  });
});
