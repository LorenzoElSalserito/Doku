// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEATURE_FLAGS } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { en } from '../../i18n/dictionaries/en.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import type { PreviewQueries } from '../workspace/MarkdownPreview.js';
import { GuideDialog } from './GuideDialog.js';

function showQueries(liveQueries?: PreviewQueries) {
  render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, vault: true, queries: true }}>
          <GuideDialog open onClose={vi.fn()} liveQueries={liveQueries} />
        </FeatureFlagsProvider>
      </ThemeProvider>
    </I18nProvider>,
  );
  fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: new RegExp(en.guideCenter.sections.queries.title) }));
}

describe('live query examples in the guide', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
  });
  afterEach(cleanup);

  it('runs both example queries on the open vault', () => {
    const render_ = vi.fn((meta: { syntax: string }) => <div data-testid="live-query">{meta.syntax}</div>);
    showQueries({ render: render_ });
    expect(screen.getAllByTestId('live-query').map((node) => node.textContent)).toEqual(['doku', 'simple']);
    expect(screen.queryByText(en.guideCenter.liveQueriesNeedVault)).not.toBeInTheDocument();
  });

  it('without a vault, shows the examples as written and says why', () => {
    showQueries();
    expect(screen.getByText(en.guideCenter.liveQueriesNeedVault)).toBeInTheDocument();
    expect(screen.queryByTestId('live-query')).not.toBeInTheDocument();
  });
});
