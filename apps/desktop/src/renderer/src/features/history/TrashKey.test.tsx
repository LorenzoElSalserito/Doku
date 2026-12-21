// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import type { WorkspaceNode } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { WorkspaceExplorer } from '../workspace/WorkspaceExplorer.js';

const nodes: WorkspaceNode[] = [
  { name: 'A.md', path: '/v/A.md', kind: 'markdown' },
  { name: 'B.md', path: '/v/B.md', kind: 'markdown' },
];

function renderTree(onTrash: (path: string) => Promise<boolean>) {
  render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <WorkspaceExplorer nodes={nodes} onOpenFile={vi.fn()} onCreateFile={vi.fn()} onCreateFolder={vi.fn()} onTrash={onTrash} />
      </ThemeProvider>
    </I18nProvider>,
  );
  return { a: screen.getByRole('treeitem', { name: /A\.md/ }), b: screen.getByRole('treeitem', { name: /B\.md/ }) };
}

afterEach(cleanup);

describe('Delete in the vault tree', () => {
  it('moves the focus to the next item once the item is in the trash', async () => {
    const onTrash = vi.fn(async () => true);
    const { a, b } = renderTree(onTrash);
    a.focus();
    fireEvent.keyDown(a, { key: 'Delete' });
    expect(onTrash).toHaveBeenCalledWith('/v/A.md');
    await waitFor(() => expect(document.activeElement).toBe(b));
  });

  it('leaves the focus where it was when the trash refuses (an unsaved tab)', async () => {
    const onTrash = vi.fn(async () => false);
    const { a } = renderTree(onTrash);
    a.focus();
    fireEvent.keyDown(a, { key: 'Delete' });
    await waitFor(() => expect(onTrash).toHaveBeenCalled());
    await Promise.resolve();
    expect(document.activeElement).toBe(a);
  });

  it('ignores Delete with a modifier, and Backspace without Cmd', () => {
    const onTrash = vi.fn(async () => true);
    const { a } = renderTree(onTrash);
    fireEvent.keyDown(a, { key: 'Delete', ctrlKey: true });
    fireEvent.keyDown(a, { key: 'Backspace' });
    expect(onTrash).not.toHaveBeenCalled();
  });
});
