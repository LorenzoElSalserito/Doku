// @vitest-environment jsdom

import type { ReactNode } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LinkResolution } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { IndexReady } from '../vault/indexReady.js';
import { usePreviewLinks } from './usePreviewLinks.js';

const forget = vi.hoisted(() => vi.fn());
vi.mock('./monacoLinks.js', () => ({ invalidateLinkCompletion: forget }));

const LINK = { kind: 'wiki', target: 'Zeta', heading: null, blockId: null, alias: null } as never;

describe('links read while the index is being built', () => {
  let ready: boolean;
  let known: boolean;
  const openNote = vi.fn();
  const createNote = vi.fn(async () => undefined);
  const notify = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    ready = false;
    known = false;
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: {
        vault: { onChange: () => () => undefined },
        index: {
          resolveLinks: vi.fn(async ({ links }: { links: unknown[] }) =>
            links.map((): LinkResolution => (known ? { status: 'resolved', path: 'Zeta.md' } : { status: 'missing' })),
          ),
        },
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider language="en">
      <IndexReady.Provider value={ready}>{children}</IndexReady.Provider>
    </I18nProvider>
  );
  const start = () =>
    renderHook(() => usePreviewLinks({ notePath: 'Nota.md', content: 'testo [[Zeta]]', openNote, createNote, notify }), {
      wrapper,
    });
  const settle = () => act(async () => vi.advanceTimersByTimeAsync(300));

  it('are pending, not missing, and are read again when the index is complete', async () => {
    const { result, rerender } = start();
    await settle();
    expect(result.current.links!.statusOf(LINK)).toBe('pending');
    await act(async () => result.current.links!.activate(LINK, { newPane: false }));
    expect(createNote).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('is indexing the vault'));

    forget.mockClear();
    ready = true;
    known = true;
    rerender();
    await settle();
    expect(result.current.links!.statusOf(LINK)).toBe('resolved');
    expect(forget).toHaveBeenCalled();
    await act(async () => result.current.links!.activate(LINK, { newPane: false }));
    expect(openNote).toHaveBeenCalledWith('Zeta.md');
    expect(createNote).not.toHaveBeenCalled();
  });

  it('are missing, and can be created, when the complete index does not know them', async () => {
    ready = true;
    const { result } = start();
    await settle();
    expect(result.current.links!.statusOf(LINK)).toBe('missing');
    await act(async () => result.current.links!.activate(LINK, { newPane: false }));
    expect(createNote).toHaveBeenCalledWith('Zeta');
  });
});
