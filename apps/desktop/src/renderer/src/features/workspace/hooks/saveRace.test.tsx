// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DocumentSession } from '@doku/application';
import { WorkspaceStoreProvider, useWorkspaceStore } from '../state/workspaceStore.js';
import { useDocumentTabs } from './useDocumentTabs.js';

const LABELS = new Proxy({}, { get: () => 'label' }) as never;
const wrapper = ({ children }: { children: ReactNode }) => (
  <WorkspaceStoreProvider restoringTabs={false}>{children}</WorkspaceStoreProvider>
);

const note = (content: string, lastSavedAt: string | null = null): DocumentSession =>
  ({
    id: 'note-1',
    kind: 'file',
    title: 'Menu',
    path: '/vault/Menu.md',
    content,
    snippet: content,
    lastOpenedAt: '2026-12-18T10:00:00.000Z',
    lastSavedAt,
  }) as DocumentSession;

function renderTabs() {
  return renderHook(
    () => ({ tabs: useDocumentTabs(LABELS, vi.fn(async () => true)), store: useWorkspaceStore() }),
    { wrapper },
  );
}

describe('a save that ends while the user types', () => {
  afterEach(cleanup);

  it('keeps the text typed after the written one, even before it is rendered', () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('- Spesa'), 'dirty'));
    const written = note('- Spesa ');
    act(() => result.current.tabs.setActiveTabDocument(written));

    // The keystrokes and the end of the save land in the same batch.
    act(() => {
      result.current.tabs.setActiveTabDocument(note('- Spesa /tod'));
      result.current.tabs.replaceActiveTabWithDocument(note('- Spesa ', '2026-12-18T10:00:01.000Z'), 'saved', written);
    });

    const tab = result.current.store.tabs[0]!;
    expect(tab.document?.content).toBe('- Spesa /tod');
    expect(tab.document?.lastSavedAt).toBe('2026-12-18T10:00:01.000Z');
    expect(tab.saveState).toBe('dirty');
  });

  it('marks the tab saved when nothing was typed meanwhile', () => {
    const { result } = renderTabs();
    const written = note('- Spesa ');
    act(() => result.current.tabs.activateDocumentTab(written, 'dirty'));
    act(() => result.current.tabs.replaceActiveTabWithDocument(note('- Spesa ', '2026-12-18T10:00:01.000Z'), 'saved', written));

    const tab = result.current.store.tabs[0]!;
    expect(tab.document?.content).toBe('- Spesa ');
    expect(tab.saveState).toBe('saved');
  });

  it('takes an edit back to the rendered text, even when an earlier one is not rendered yet', () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Agenda\n'), 'saved'));
    const edit = (text: string) => (current: DocumentSession) => (current.content === text ? current : { ...current, content: text });

    // `/templ` typed, then taken away by the menu, before any render.
    act(() => {
      result.current.tabs.editActiveTabDocument(edit('Agenda\n/templ'));
      result.current.tabs.editActiveTabDocument(edit('Agenda\n'));
    });

    const tab = result.current.store.tabs[0]!;
    expect(tab.document?.content).toBe('Agenda\n');
    expect(tab.saveState).toBe('dirty');
  });

  it('leaves the tabs alone when the edit changes nothing', () => {
    const { result } = renderTabs();
    act(() => result.current.tabs.activateDocumentTab(note('Agenda\n'), 'saved'));
    const before = result.current.store.tabs;
    act(() => result.current.tabs.editActiveTabDocument((current) => current));
    expect(result.current.store.tabs).toBe(before);
    expect(result.current.store.tabs[0]!.saveState).toBe('saved');
  });
});
