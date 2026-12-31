// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SettingsPatch } from '@doku/application';
import { DEFAULT_SETTINGS } from '@doku/schemas';
import { MARKDOWN_ACTION_SPECS } from './markdownActions.js';
import { MathView } from './MathView.js';
import { installDokuWindow, renderWorkspace } from './workspaceTestHarness.js';

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({}));
vi.mock('./MonacoEditor.js', () => import('./workspaceTestMocks.js'));
vi.mock('./MarkdownPreview.js', () => ({
  MarkdownPreview: () => <div data-testid="mock-markdown-preview" />,
}));

const { actionSnippet } = await import('../outline/monacoSlash.js');
const spec = (id: string) => MARKDOWN_ACTION_SPECS.find((item) => item.id === id)!;

afterEach(cleanup);

describe('formula commands', () => {
  it('insert a formula the preview can draw, with the formula selected', () => {
    const inline = spec('inline-formula');
    expect(`${inline.before}${inline.placeholder}${inline.after}`).toBe('$E = mc^2$');

    const block = spec('formula-block');
    expect(block.text).toBe('$$\n\\frac{a}{b}\n$$');
    expect(block.text!.slice(block.selectionStartOffset, block.selectionEndOffset)).toBe('\\frac{a}{b}');

    for (const source of [inline.placeholder!, '\\frac{a}{b}']) {
      const { container } = render(<MathView source={source} display />);
      expect(container.querySelector('.katex')).not.toBeNull();
    }
  });

  it('become snippets of the `/` menu with the dollars kept as text', () => {
    expect(actionSnippet(spec('inline-formula'))).toBe('\\$${1:E = mc^2}\\$');
    expect(actionSnippet(spec('formula-block'))).toBe('\\$\\$\n${1:\\\\frac{a\\}{b\\}}\n\\$\\$');
  });
});

describe('formulas and tables in the workspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installDokuWindow();
  });

  async function openWorkspace(contentColors = DEFAULT_SETTINGS.contentColors) {
    const onUpdate = vi.fn<(patch: SettingsPatch) => Promise<void>>().mockResolvedValue(undefined);
    const view = renderWorkspace({
      onUpdate,
      settings: { ...DEFAULT_SETTINGS, firstRunCompleted: true, workspaceQuickActionsVisible: true, contentColors },
    });
    await waitFor(() => expect(window.doku.documents.loadDocument).toHaveBeenCalled());
    return { onUpdate, view };
  }

  it('offers both formula commands in the quick actions bar, next to the code ones', async () => {
    await openWorkspace();
    const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent);
    const code = names.indexOf('Code block');
    expect(code).toBeGreaterThan(-1);
    expect(names.slice(code + 1, code + 3)).toEqual(['Inline formula', 'Formula block']);
  });

  it('lets the person pick the colours of table headers, table text and formulas', async () => {
    const user = userEvent.setup();
    const { onUpdate, view } = await openWorkspace();
    await user.click(screen.getByRole('button', { name: 'Colors' }));
    const popover = screen.getByRole('dialog', { name: 'Content colors' });
    const pane = () => view.container.querySelector('.workspace__editor-pane--preview')?.getAttribute('style') ?? '';

    fireEvent.change(within(popover).getByLabelText('Table text'), { target: { value: '#0b3d2e' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ contentColors: expect.objectContaining({ tableText: '#0B3D2E' }) });
    expect(pane()).toContain('--content-color-table-text: #0B3D2E');

    fireEvent.change(within(popover).getByLabelText('Formulas'), { target: { value: '#5b1a8b' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ contentColors: expect.objectContaining({ math: '#5B1A8B' }) });

    fireEvent.change(within(popover).getByLabelText('Table header'), { target: { value: '#102a43' } });
    expect(onUpdate).toHaveBeenLastCalledWith({ contentColors: expect.objectContaining({ tableHeader: '#102A43' }) });
    // A dark header gets a light ink of its own.
    expect(pane()).toMatch(/--content-color-table-head-ink: #(?:[c-f][0-9a-f]){3}/i);
  });

  it('never lets a picked colour make the text unreadable', async () => {
    const { view } = await openWorkspace({ ...DEFAULT_SETTINGS.contentColors, tableText: '#FFFFFF', math: '#FFFF00' });
    const style = view.container.querySelector('.workspace__editor-pane--preview')?.getAttribute('style') ?? '';
    expect(style).toContain('--content-color-table-text:');
    expect(style).not.toMatch(/--content-color-table-text: #fff(?:fff)?/i);
    expect(style).not.toMatch(/--content-color-math: #ffff00/i);
  });
});
