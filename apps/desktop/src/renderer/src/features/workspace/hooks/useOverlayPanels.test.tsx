// @vitest-environment jsdom

import { act, cleanup, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOverlayPanels } from './useOverlayPanels.js';

const LAYOUT = {
  leftPanelCollapsed: false,
  rightPanelCollapsed: false,
  leftPanelWidth: 280,
  rightPanelWidth: 320,
} as never;

function mockWidth(narrow: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: narrow,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

describe('useOverlayPanels', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('keeps the saved layout and its toggles in wide windows', () => {
    mockWidth(false);
    const toggleLeft = vi.fn();
    const { result } = renderHook(() =>
      useOverlayPanels({ layout: LAYOUT, toggleLeft, toggleRight: vi.fn() }),
    );
    expect(result.current.narrow).toBe(false);
    expect(result.current.leftVisible).toBe(true);
    result.current.toggleLeft();
    expect(toggleLeft).toHaveBeenCalled();
  });

  it('opens one drawer at a time in narrow windows and closes it on Escape', () => {
    mockWidth(true);
    const toggleLeft = vi.fn();
    const { result } = renderHook(() =>
      useOverlayPanels({ layout: LAYOUT, toggleLeft, toggleRight: vi.fn() }),
    );
    // Saved "open" panels do not cover the editor at startup.
    expect(result.current.leftVisible).toBe(false);
    expect(result.current.rightVisible).toBe(false);

    act(() => result.current.toggleLeft());
    expect(result.current.overlay).toBe('left');
    act(() => result.current.toggleRight());
    expect(result.current.leftVisible).toBe(false);
    expect(result.current.rightVisible).toBe(true);
    expect(toggleLeft).not.toHaveBeenCalled();

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(result.current.overlay).toBeNull();
  });
});
