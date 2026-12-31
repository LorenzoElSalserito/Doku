// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { EMPTY_INDEX_STATUS } from '@doku/application';
import { useVault } from './useVault.js';

vi.mock('../featureFlags/FeatureFlags.js', () => ({ useFeatureFlag: () => true }));
vi.mock('../templates/useTemplateLocale.js', () => ({ useTemplateLocale: () => undefined }));

it('keeps the list of the notes and says so when the folder of the vault cannot be read', async () => {
  const vault = { rootPath: '/vaults/work', name: 'work' };
  const note = { name: 'Home.md', path: '/vaults/work/Home.md', kind: 'markdown' };
  const tree = vi.fn(async () => [note]);
  let changed = (): void => undefined;
  window.doku = {
    vault: { current: async () => vault, tree, onChange: (listener: () => void) => ((changed = listener), () => undefined) },
    index: { onStatus: () => () => undefined, status: async () => EMPTY_INDEX_STATUS },
  } as never;
  const settings = { vault: { recent: [], lastOpenedPath: null, reopenLastOnStartup: false } } as never;
  const onUpdate = () => undefined;
  const { result } = renderHook(() => useVault(settings, onUpdate));
  await act(async () => undefined);
  expect(result.current.tree).toEqual([note]);
  expect(result.current.failure).toBeNull();

  tree.mockRejectedValueOnce(new Error('vault:not-found'));
  await act(async () => changed());
  expect(result.current.tree).toEqual([note]);
  expect(result.current.failure).toMatchObject(vault);

  await act(async () => changed());
  expect(result.current.failure).toBeNull();
});
