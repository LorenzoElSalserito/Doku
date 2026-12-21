// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceNode } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { WorkspaceExplorer } from '../workspace/WorkspaceExplorer.js';

const NODES: WorkspaceNode[] = [
  { name: 'Paper.pdf', path: '/vault/Paper.pdf', kind: 'other' },
  { name: 'data.csv', path: '/vault/data.csv', kind: 'other' },
  { name: 'Note.md', path: '/vault/Note.md', kind: 'markdown' },
];

function renderTree(onOpenPdf?: (path: string) => void) {
  const onOpenFile = vi.fn();
  render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <WorkspaceExplorer nodes={NODES} onOpenFile={onOpenFile} onCreateFile={vi.fn()} onCreateFolder={vi.fn()} onOpenPdf={onOpenPdf} />
      </ThemeProvider>
    </I18nProvider>,
  );
  return onOpenFile;
}

afterEach(() => cleanup());

describe('PDFs in the file tree', () => {
  it('open in the viewer when PDFs are on, labelled as PDFs', async () => {
    const user = userEvent.setup();
    const onOpenPdf = vi.fn();
    const onOpenFile = renderTree(onOpenPdf);
    const item = screen.getByRole('treeitem', { name: /Paper\.pdf/ });
    expect(item.getAttribute('title')).toBe('PDF: Paper.pdf');
    await user.click(item);
    expect(onOpenPdf).toHaveBeenCalledWith('/vault/Paper.pdf');
    await user.click(screen.getByRole('treeitem', { name: /data\.csv/ }));
    await user.click(screen.getByRole('treeitem', { name: /Note\.md/ }));
    expect(onOpenPdf).toHaveBeenCalledTimes(1);
    expect(onOpenFile).toHaveBeenCalledWith('/vault/Note.md');
    expect(onOpenFile).toHaveBeenCalledTimes(1);
  });

  it('stay plain files when PDFs are off', async () => {
    const user = userEvent.setup();
    const onOpenFile = renderTree(undefined);
    const item = screen.getByRole('treeitem', { name: /Paper\.pdf/ });
    expect(item.getAttribute('title')).not.toBe('PDF: Paper.pdf');
    await user.click(item);
    expect(onOpenFile).not.toHaveBeenCalled();
  });
});
