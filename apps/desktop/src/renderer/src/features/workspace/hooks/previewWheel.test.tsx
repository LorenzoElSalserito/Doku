// @vitest-environment jsdom

import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ViewMode } from '../workspaceTypes.js';
import { useViewMode } from './useViewMode.js';

describe('the wheel over the preview of the split view', () => {
  const scrollBy = vi.fn(() => true);
  afterEach(() => {
    cleanup();
    scrollBy.mockReset().mockReturnValue(true);
  });

  const turn = (init: WheelEventInit, mode: ViewMode = 'split', inside?: HTMLElement) => {
    const preview = document.createElement('div');
    if (inside) preview.append(inside);
    const { result } = renderHook(() =>
      useViewMode(mode, async () => undefined, { current: preview }, { current: { scrollBy } as never }),
    );
    const event = new WheelEvent('wheel', { cancelable: true, ...init });
    Object.defineProperty(event, 'target', { value: inside ?? preview });
    result.current.handlePreviewWheel(event);
    return event.defaultPrevented;
  };

  it('scrolls the text, which brings the preview along, and nothing twice', () => {
    expect(turn({ deltaY: 120 })).toBe(true);
    expect(scrollBy).toHaveBeenCalledWith(120);
  });

  it('leaves the preview alone when the text has no more room', () => {
    scrollBy.mockReturnValue(false);
    expect(turn({ deltaY: 120 })).toBe(false);
  });

  it.each([
    ['in the full preview', { deltaY: 120 }, 'preview' as const],
    ['to zoom', { deltaY: 120, ctrlKey: true }, 'split' as const],
    ['sideways', { deltaY: 10, deltaX: 80 }, 'split' as const],
    ['with Shift', { deltaY: 120, shiftKey: true }, 'split' as const],
  ])('does nothing %s', (_name, init, mode) => {
    expect(turn(init, mode)).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('scrolls a table of its own first, until its end', () => {
    const table = document.createElement('div');
    table.style.overflowY = 'auto';
    Object.defineProperties(table, { scrollHeight: { value: 900 }, clientHeight: { value: 300 } });
    expect(turn({ deltaY: 120 }, 'split', table)).toBe(false);
    table.scrollTop = 600;
    expect(turn({ deltaY: 120 }, 'split', table)).toBe(true);
    expect(turn({ deltaY: -120 }, 'split', table)).toBe(false);
  });
});
