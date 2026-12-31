// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MarkdownPreview } from './MarkdownPreview.js';

describe('formulas of the preview that the exports draw too', () => {
  afterEach(cleanup);

  it('draws a block of code marked math, and a $$ block with blank lines', () => {
    const { container } = render(
      <MarkdownPreview emptyLabel="Empty" content={'```math\na = b\n\nc = d\n```\n\n$$\ne\n\nf\n$$\n\n```tex\ng\n```\n\n```math\n```\n'} />,
    );
    expect(container.querySelectorAll('.markdown-preview__math-block .katex-display')).toHaveLength(2);
    expect([...container.querySelectorAll('pre')].map((block) => block.textContent)).toEqual(['g', '']);
  });
});
