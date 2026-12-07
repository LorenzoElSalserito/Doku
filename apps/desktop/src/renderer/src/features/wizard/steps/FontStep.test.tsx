// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../i18n/I18nProvider.js';
import { FontStep } from './FontStep.js';

describe('FontStep', () => {
  afterEach(cleanup);

  it('groups the fonts by kind and previews the chosen one', () => {
    const onChange = vi.fn();
    render(
      <I18nProvider language="en">
        <FontStep value="Lora" onChange={onChange} />
      </I18nProvider>,
    );
    for (const name of ['Sans serif', 'Serif', 'Monospace', 'Accessibility']) {
      expect(screen.getByRole('group', { name })).toBeTruthy();
    }
    expect((screen.getByRole('radio', { name: /^Lora/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole('region', { name: 'Preview' }).textContent).toContain('Lora');

    fireEvent.click(screen.getByRole('radio', { name: /^JetBrains Mono/ }));
    expect(onChange).toHaveBeenCalledWith('JetBrains Mono');
  });
});
