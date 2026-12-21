// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarkdownPreview, type PreviewProperties } from '../workspace/MarkdownPreview.js';

const LABELS = { properties: 'Properties', openTag: 'Notes tagged #{{tag}}', yes: 'Yes', no: 'No' };

function preview(content: string, properties?: PreviewProperties) {
  return render(<MarkdownPreview content={content} emptyLabel="Empty" properties={properties} />);
}

describe('preview with properties', () => {
  afterEach(cleanup);

  it('draws the front matter as a card instead of raw YAML', () => {
    const { container } = preview(
      '---\nstatus: open\ndone: true\ntags: [Lavoro/Clienti, idea]\nitems: [a, b]\nempty:\n---\n# Title\n',
      { labels: LABELS },
    );
    const card = container.querySelector<HTMLElement>('dl.markdown-preview__properties')!;
    expect(card.getAttribute('aria-label')).toBe('Properties');
    expect(within(card).getByText('status')).toBeTruthy();
    expect(within(card).getByText('open')).toBeTruthy();
    expect(within(card).getByRole('img', { name: 'Yes' })).toBeTruthy();
    expect(within(card).getByText('#Lavoro/Clienti').getAttribute('data-doku-tag')).toBe('lavoro/clienti');
    expect(within(card).getByText('a').className).toBe('markdown-preview__value-chip');
    expect(container.querySelector('hr')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Title');
  });

  it('keeps the v1 rendering without the feature', () => {
    const { container } = preview('---\nstatus: open\n---\nText #tag\n');
    expect(container.querySelector('.markdown-preview__properties')).toBeNull();
    expect(container.querySelector('hr')).not.toBeNull();
    expect(container.textContent).toContain('Text #tag');
  });

  it('turns tags into chips that open the tag page', () => {
    const openTag = vi.fn();
    const { container } = preview('A note #Area/Sub and #[[two words]], not a#b nor #123 nor `#code`.\n', {
      openTag,
      labels: LABELS,
    });
    const chips = [...container.querySelectorAll('.markdown-preview__tag')];
    expect(chips.map((chip) => [chip.textContent, chip.getAttribute('data-doku-tag')])).toEqual([
      ['#Area/Sub', 'area/sub'],
      ['#[[two words]]', 'two words'],
    ]);
    fireEvent.click(screen.getByTitle('Notes tagged #area/sub'));
    expect(openTag).toHaveBeenCalledWith('area/sub');
    expect(container.textContent).toContain('a#b nor #123 nor #code');
  });

  it('moves key:: value lines into a compact row under their block', () => {
    const { container } = preview(
      '- Task one\n  owner:: [[Ada]]\n  id:: 65f0\n  status:: open\n- Second\n\nalias:: Page\n\nParagraph\nk:: v\n',
      { labels: LABELS },
    );
    const rows = [...container.querySelectorAll('.markdown-preview__block-props')];
    expect(rows.map((row) => row.textContent)).toEqual(['ownerAdastatusopen', 'aliasPage', 'kv']);
    expect(container.textContent).not.toContain('::');
    expect(container.textContent).not.toContain('65f0');
    const items = container.querySelectorAll('li');
    expect(items[0]!.textContent).toBe('Task oneownerAdastatusopen');
    expect(container.querySelectorAll('p')).toHaveLength(1);
  });
});
