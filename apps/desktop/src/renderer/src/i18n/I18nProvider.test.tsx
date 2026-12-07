// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from './I18nProvider.js';

describe('I18nProvider', () => {
  it('keeps <html lang> in sync with the interface language', () => {
    const view = render(<I18nProvider language="it">x</I18nProvider>);
    expect(document.documentElement.lang).toBe('it');
    view.rerender(<I18nProvider language="de">x</I18nProvider>);
    expect(document.documentElement.lang).toBe('de');
  });
});
