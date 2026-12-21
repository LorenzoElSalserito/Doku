import { describe, expect, it } from 'vitest';
import { matchCalloutHead, printCallouts } from './callouts';

const LABELS = { note: 'Nota', tip: 'Suggerimento', important: 'Importante', warning: 'Avviso', caution: 'Attenzione' };

describe('callouts', () => {
  it('reads the type and the optional title of the first line', () => {
    expect(matchCalloutHead('> [!NOTE]')).toEqual({ prefix: '> ', type: 'note', title: null });
    expect(matchCalloutHead('- > [!warning] Check the dates')).toEqual({
      prefix: '- > ',
      type: 'warning',
      title: 'Check the dates',
    });
    expect(matchCalloutHead('> [!QUESTION]')).toBeNull();
    expect(matchCalloutHead('[!NOTE]')).toBeNull();
  });

  it('prints each callout as a quote headed by its title or its type, code aside', () => {
    const text = ['> [!TIP]', '> Use it.', '', '```md', '> [!NOTE]', '```', '', '  > [!CAUTION] *Hot* [x]', '  > Careful.'].join(
      '\n',
    );
    expect(printCallouts(text, LABELS)).toBe(
      ['> **Suggerimento**', '> Use it.', '', '```md', '> [!NOTE]', '```', '', '  > **\\*Hot\\* \\[x\\]**', '  > Careful.'].join('\n'),
    );
  });

  it('keeps Windows line ends', () => {
    expect(printCallouts('> [!NOTE]\r\n> a\r\n', LABELS)).toBe('> **Nota**\r\n> a\r\n');
  });
});
