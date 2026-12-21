import { describe, expect, it } from 'vitest';
import { parseLogseqConfig } from './logseq';

describe('Logseq config', () => {
  it('reads the settings, not the commented examples before them', () => {
    const config = parseLogseqConfig(
      [
        '{;; :journal/page-title-format "EEE do, yyyy"',
        ' ;; :file/name-format :triple-lowbar',
        ' :journal/page-title-format "yyyy-MM-dd" ; the one in use',
        ' :journal/file-name-format "yyyy_MM_dd"}',
      ].join('\n'),
    );
    expect(config).toEqual({ pageTitleFormat: 'yyyy-MM-dd', fileNameFormat: 'yyyy_MM_dd', tripleLowbar: false });
  });

  it('keeps a ; inside a string', () => {
    expect(parseLogseqConfig(':journal/page-title-format "d;M;yyyy"').pageTitleFormat).toBe('d;M;yyyy');
  });
});
