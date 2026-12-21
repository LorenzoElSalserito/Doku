// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NameDialog } from '../../vault/NameDialog.js';
import { useWorkspaceTree } from './useWorkspaceTree.js';

const documents = {
  listWorkspaceTree: vi.fn(async () => []),
  watchWorkspaceTree: vi.fn(() => () => {}),
  createWorkspaceFile: vi.fn(async () => ({ path: '/work/chapter-2.md' })),
  createWorkspaceFolder: vi.fn(async () => undefined),
};

beforeEach(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
  Object.assign(window, { doku: { documents, system: { logEvent: vi.fn(async () => undefined) } } });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function setup(openWorkspaceFile = vi.fn(async () => undefined)) {
  const onOpenCreatedFailed = vi.fn();
  const hook = renderHook(() =>
    useWorkspaceTree({ documentPath: '/work/chapter-1.md', lastSavedAt: null, openWorkspaceFile, onOpenCreatedFailed }),
  );
  return { hook, openWorkspaceFile, onOpenCreatedFailed };
}

describe('useWorkspaceTree, new entries', () => {
  it('creates a folder in the document folder and closes the dialog', async () => {
    const { hook, openWorkspaceFile } = setup();
    act(() => hook.result.current.handleCreateWorkspaceFolder());
    expect(hook.result.current.creating).toEqual({ open: true, kind: 'folder' });
    await act(() => hook.result.current.createWorkspaceEntry('Pictures'));
    expect(documents.createWorkspaceFolder).toHaveBeenCalledWith('/work/chapter-1.md', 'Pictures');
    expect(hook.result.current.creating.open).toBe(false);
    expect(openWorkspaceFile).not.toHaveBeenCalled();
  });

  it('a file that is created but does not open is said in the workspace, not in the closed dialog', async () => {
    const { hook, onOpenCreatedFailed } = setup(vi.fn(async () => Promise.reject(new Error('EIO'))));
    act(() => hook.result.current.handleCreateWorkspaceFile());
    await act(() => hook.result.current.createWorkspaceEntry('chapter-2'));
    expect(hook.result.current.creating.open).toBe(false);
    expect(onOpenCreatedFailed).toHaveBeenCalledTimes(1);
  });

  it('a refused name keeps the dialog open and rejects, so the dialog shows its error', async () => {
    documents.createWorkspaceFile.mockRejectedValueOnce(new Error('exists'));
    const { hook, onOpenCreatedFailed } = setup();
    act(() => hook.result.current.handleCreateWorkspaceFile());
    await expect(act(() => hook.result.current.createWorkspaceEntry('chapter-1'))).rejects.toThrow('exists');
    expect(hook.result.current.creating.open).toBe(true);
    expect(onOpenCreatedFailed).not.toHaveBeenCalled();
  });
});

describe('NameDialog', () => {
  const copy = { title: 'New file', label: 'Name', error: 'Could not create it.', cancel: 'Cancel', create: 'Create' };

  it('keeps Create off for a blank name, and drops the error once the name changes', async () => {
    const onCreate = vi.fn(async () => Promise.reject(new Error('exists')));
    render(<NameDialog open copy={copy} onClose={() => {}} onCreate={onCreate} />);
    const field = screen.getByLabelText('Name');
    const create = screen.getByRole('button', { name: 'Create' });
    expect(create).toBeDisabled();
    fireEvent.change(field, { target: { value: '   ' } });
    expect(create).toBeDisabled();
    fireEvent.change(field, { target: { value: 'chapter-1' } });
    fireEvent.click(create);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not create it.');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    fireEvent.change(field, { target: { value: 'chapter-3' } });
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(field).not.toHaveAttribute('aria-invalid');
  });
});
