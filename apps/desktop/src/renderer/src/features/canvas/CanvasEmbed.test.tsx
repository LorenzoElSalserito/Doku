// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { hasVisualBlocks } from '../export/captureVisualAssets.js';
import type { PreviewBlocks } from '../outline/PreviewEmbed.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import { printableCanvases, type CanvasLoader } from './CanvasEmbed.js';

const BOARD = {
  nodes: [
    { id: 'a', type: 'text', text: 'Plan <b>', x: 0, y: 0, width: 260, height: 140 },
    { id: 'b', type: 'text', text: 'Go', x: 400, y: 0, width: 260, height: 140 },
  ],
  edges: [{ id: 'e', fromNode: 'a', toNode: 'b', label: 'then' }],
};
const BOARD_TEXT = JSON.stringify(BOARD, null, '\t');

const load: CanvasLoader = async (target) =>
  target.toLowerCase() === 'trip.canvas' ? { path: 'Boards/Trip Plan.canvas', content: BOARD_TEXT } : null;

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, outline: true, canvas: true }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

afterEach(() => cleanup());

function blocks(openNote = vi.fn()): PreviewBlocks {
  return {
    load: async () => null,
    blockText: () => undefined,
    revision: 0,
    trail: ['Note.md#'],
    openNote,
    loadCanvas: load,
    createNote: async () => undefined,
    notify: () => undefined,
    labels: { from: 'From {{title}}', loop: 'Loop', missing: 'Not found', loading: 'Loading', callouts: {} as PreviewBlocks['labels']['callouts'] },
  };
}

describe('canvases embedded by a note', () => {
  it('prints each canvas embed as a canvas fence, leaving code, list items and other embeds alone', async () => {
    const note = [
      '# Note',
      '![[Trip.canvas]]',
      '```',
      '![[Trip.canvas]]',
      '```',
      '- ![[Trip.canvas]]',
      '![[Other.canvas]]',
      '![[Note B]]',
    ].join('\n');
    const printed = await printableCanvases(note, load);
    const lines = printed.split('\n');
    expect(JSON.parse(lines[2]!)).toEqual(BOARD);
    expect(lines).toEqual([
      '# Note',
      '```doku-canvas Trip%20Plan',
      lines[2],
      '```',
      '```',
      '![[Trip.canvas]]',
      '```',
      '- ![[Trip.canvas]]',
      '![[Other.canvas]]',
      '![[Note B]]',
    ]);
    expect(hasVisualBlocks(printed)).toBe(true);
    expect(hasVisualBlocks(note)).toBe(false);
  });

  it('leaves an embed of a broken canvas as written', async () => {
    expect(await printableCanvases('![[Trip.canvas]]', async () => ({ path: 'Trip.canvas', content: '{ nope' }))).toBe('![[Trip.canvas]]');
    expect(await printableCanvases('![[Trip.canvas]]', () => Promise.reject(new Error('x')))).toBe('![[Trip.canvas]]');
  });

  it('draws an embedded canvas in the preview, headed by a button that opens it', async () => {
    const openNote = vi.fn();
    render(
      <Wrapper>
        <MarkdownPreview content={'# Note\n\n![[Trip.canvas]]\n\n![[Gone.canvas]]\n'} emptyLabel="" blocks={blocks(openNote)} />
      </Wrapper>,
    );
    const figure = await screen.findByRole('img', { name: 'Canvas Trip Plan' });
    expect(figure.querySelector('svg')).not.toBeNull();
    expect(figure.innerHTML).toContain('Plan &lt;b&gt;');
    expect(figure.innerHTML).toContain('then');
    expect(await screen.findByText('Not found')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'From Trip Plan' }));
    expect(openNote).toHaveBeenCalledWith('Boards/Trip Plan.canvas');
  });

  it('draws a canvas fence as a picture to capture for print', () => {
    const { container } = render(
      <Wrapper>
        <MarkdownPreview content={'```doku-canvas Trip%20Plan\n' + JSON.stringify(BOARD) + '\n```\n'} emptyLabel="" />
      </Wrapper>,
    );
    const figure = screen.getByRole('img', { name: 'Canvas Trip Plan' });
    expect(figure).toHaveClass('markdown-preview__visual', 'markdown-preview__visual--canvas');
    expect(container.querySelectorAll('.markdown-preview__visual svg')).toHaveLength(1);
  });

  it('says so when a canvas fence holds no canvas', () => {
    render(
      <Wrapper>
        <MarkdownPreview content={'```doku-canvas\nnot json\n```\n'} emptyLabel="" />
      </Wrapper>,
    );
    expect(screen.getByText('This canvas could not be read.')).toBeInTheDocument();
  });
});
