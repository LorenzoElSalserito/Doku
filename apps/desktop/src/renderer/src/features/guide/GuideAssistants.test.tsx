// @vitest-environment jsdom

import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEATURE_FLAGS } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { dictionaries } from '../../i18n/dictionaries/index.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { GuideDialog } from './GuideDialog.js';

vi.mock('../workspace/MarkdownPreview.js', () => ({ MarkdownPreview: () => null }));

describe('AI assistants in the guide', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    window.sessionStorage.clear();
  });
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(window, 'doku');
  });

  const title = dictionaries.en.guideCenter.sections.assistants.title;
  const isOffered = (vault: boolean, assistants: unknown) => {
    Object.defineProperty(window, 'doku', { configurable: true, value: { assistants } });
    render(
      <I18nProvider language="en">
        <ThemeProvider preference="light">
          <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, vault }}>
            <GuideDialog open onClose={vi.fn()} />
          </FeatureFlagsProvider>
        </ThemeProvider>
      </I18nProvider>,
    );
    const nav = screen.getByRole('navigation', { name: 'Guide sections', hidden: true });
    const shown = within(nav).queryByText(title) !== null;
    // Not a feature to turn on: the quick start never lists it among the ones that are off.
    expect(within(document.querySelector('dialog')!).queryAllByText(title).length).toBe(shown ? 1 : 0);
    cleanup();
    return shown;
  };

  it('is explained only where Preferences offers it', () => {
    expect(isOffered(true, { launch: vi.fn() })).toBe(true);
    expect(isOffered(false, { launch: vi.fn() })).toBe(false);
    expect(isOffered(true, undefined)).toBe(false);
  });
});
