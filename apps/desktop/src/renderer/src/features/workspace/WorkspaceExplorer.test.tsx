// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { WorkspaceExplorer } from './WorkspaceExplorer.js';
import type { WorkspaceNode } from '@doku/application';

describe('WorkspaceExplorer', () => {
  it('opens markdown files from the tree and keeps directories collapsible', async () => {
    const user = userEvent.setup();
    const onOpenFile = vi.fn();
    const onCreateFile = vi.fn();
    const onCreateFolder = vi.fn();

    const nodes: WorkspaceNode[] = [
      {
        name: 'assets',
        path: '/workspace/assets',
        kind: 'directory',
        children: [
          {
            name: 'cover.png',
            path: '/workspace/assets/cover.png',
            kind: 'asset',
          },
        ],
      },
      {
        name: 'chapter-1.md',
        path: '/workspace/chapter-1.md',
        kind: 'markdown',
      },
    ];

    render(
      <I18nProvider language="en">
        <ThemeProvider preference="light">
          <WorkspaceExplorer
            nodes={nodes}
            activePath="/workspace/chapter-1.md"
            onOpenFile={onOpenFile}
            onCreateFile={onCreateFile}
            onCreateFolder={onCreateFolder}
          />
        </ThemeProvider>
      </I18nProvider>,
    );

    expect(screen.getByRole('tree')).toBeInTheDocument();
    expect(screen.getByRole('treeitem', { name: /chapter-1\.md/i })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('treeitem', { name: /chapter-1\.md/i }));
    expect(onOpenFile).toHaveBeenCalledWith('/workspace/chapter-1.md');

    const directoryButton = screen.getByRole('treeitem', { name: /assets/i });
    expect(directoryButton).toHaveAttribute('aria-expanded', 'true');

    await user.click(directoryButton);
    expect(directoryButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('treeitem', { name: /cover\.png/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New file' }));
    await user.click(screen.getByRole('button', { name: 'New folder' }));
    expect(onCreateFile).toHaveBeenCalled();
    expect(onCreateFolder).toHaveBeenCalled();
  });

  it('moves through the tree with the WAI-ARIA keys and keeps one Tab stop', async () => {
    cleanup();
    const user = userEvent.setup();
    const onOpenFile = vi.fn();
    const nodes: WorkspaceNode[] = [
      {
        name: 'assets',
        path: '/w/assets',
        kind: 'directory',
        children: [{ name: 'cover.png', path: '/w/assets/cover.png', kind: 'asset' }],
      },
      { name: 'a.md', path: '/w/a.md', kind: 'markdown' },
    ];
    render(
      <I18nProvider language="en">
        <ThemeProvider preference="light">
          <WorkspaceExplorer
            nodes={nodes}
            activePath="/w/a.md"
            onOpenFile={onOpenFile}
            onCreateFile={vi.fn()}
            onCreateFolder={vi.fn()}
          />
        </ThemeProvider>
      </I18nProvider>,
    );
    const folder = screen.getByRole('treeitem', { name: /assets/ });
    const cover = screen.getByRole('treeitem', { name: /cover\.png/ });
    const note = screen.getByRole('treeitem', { name: /a\.md/ });

    // Only the active file is in the Tab order.
    expect(note).toHaveAttribute('tabindex', '0');
    expect(folder).toHaveAttribute('tabindex', '-1');

    note.focus();
    await user.keyboard('{Home}');
    expect(folder).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(cover).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(folder).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(folder).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('treeitem', { name: /cover\.png/ })).not.toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(folder).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{End}');
    expect(note).toHaveFocus();
    expect(note).toHaveAttribute('tabindex', '0');
    await user.keyboard('{Enter}');
    expect(onOpenFile).toHaveBeenCalledWith('/w/a.md');
  });

  it('says when the folder cannot be read, instead of showing it empty', () => {
    cleanup();
    const explorer = (unreadable: boolean) => (
      <I18nProvider language="en">
        <ThemeProvider preference="light">
          <WorkspaceExplorer nodes={[]} unreadable={unreadable} onOpenFile={vi.fn()} onCreateFile={vi.fn()} onCreateFolder={vi.fn()} />
        </ThemeProvider>
      </I18nProvider>
    );
    const { rerender } = render(explorer(true));
    expect(screen.getByText(/^This folder could not be read\./)).toBeInTheDocument();
    expect(screen.queryByText('No visible files in this folder yet.')).toBeNull();
    rerender(explorer(false));
    expect(screen.getByText('No visible files in this folder yet.')).toBeInTheDocument();
  });
});
