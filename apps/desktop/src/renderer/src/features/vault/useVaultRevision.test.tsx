// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { VaultChange } from '@doku/application';
import { useVaultRevision } from './useVault.js';

describe('useVaultRevision', () => {
  let report: (change: Partial<VaultChange>) => void;

  beforeEach(() => {
    const listeners = new Set<(change: VaultChange) => void>();
    report = (change) => act(() => listeners.forEach((listener) => listener({ added: [], changed: [], removed: [], ...change })));
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: { vault: { onChange: (listener: (change: VaultChange) => void) => (listeners.add(listener), () => listeners.delete(listener)) } },
    });
  });

  afterEach(cleanup);

  it('counts the changes of notes, and those of other files only for who asks for every file', () => {
    const notes = renderHook(() => useVaultRevision()).result;
    const everyFile = renderHook(() => useVaultRevision(true, true)).result;
    report({ others: ['Film.mp4'] });
    expect([notes.current, everyFile.current]).toEqual([0, 1]);
    report({ changed: ['a.md'], others: ['Film.mp4'] });
    report({ removed: ['b.md'] });
    expect([notes.current, everyFile.current]).toEqual([2, 3]);
  });
});
