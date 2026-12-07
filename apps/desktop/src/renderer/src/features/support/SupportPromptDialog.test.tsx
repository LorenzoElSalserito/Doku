// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { SupportPromptDialog } from './SupportPromptDialog.js';

const openExternal = vi.fn().mockResolvedValue(undefined);

function renderPrompt(language: 'en' | 'it' = 'en', onClose = vi.fn()) {
  render(
    <I18nProvider language={language}>
      <ThemeProvider preference="light">
        <SupportPromptDialog open onClose={onClose} />
      </ThemeProvider>
    </I18nProvider>,
  );
  return onClose;
}

describe('SupportPromptDialog', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    openExternal.mockClear();
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: { system: { openExternal } },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('offers four amounts that say what they pay for, ten euro suggested and preselected', () => {
    renderPrompt();
    const group = screen.getByRole('group', { name: 'Choose how much to give' });
    const amounts = within(group).getAllByRole('radio');
    expect(amounts).toHaveLength(5);
    expect(within(group).getByRole('radio', { name: /€10.*A new feature, sooner.*Suggested/ })).toBeChecked();
    expect(within(group).getByText('An evening of fixes')).toBeTruthy();
    expect(within(group).getByText('A month of upkeep on three systems')).toBeTruthy();
    expect(within(group).getByText('A funded development sprint')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Donate €10' })).toBeTruthy();
  });

  it('opens PayPal with the chosen amount, then thanks the donor', () => {
    renderPrompt();
    fireEvent.click(screen.getByRole('radio', { name: /€25/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Donate €25' }));
    expect(openExternal).toHaveBeenCalledWith('https://www.paypal.me/lorenzodemarco92/25EUR');
    expect(screen.getByRole('heading', { name: 'Thank you so much' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('PayPal has opened');
  });

  it('lets the donor choose any amount on PayPal', () => {
    renderPrompt();
    fireEvent.click(screen.getByRole('radio', { name: /Other amount/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Donate with PayPal' }));
    expect(openExternal).toHaveBeenCalledWith('https://www.paypal.me/lorenzodemarco92');
  });

  it('always closes with Later, and speaks the app language', () => {
    const onClose = renderPrompt('it');
    expect(screen.getByRole('heading', { name: 'Doku vive grazie a chi lo usa' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Dona 10\s€$/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Più tardi' }));
    expect(onClose).toHaveBeenCalled();
    expect(openExternal).not.toHaveBeenCalled();
  });
});
