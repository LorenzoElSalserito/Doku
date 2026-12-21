import { describe, expect, it, vi } from 'vitest';

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({}));

const { actionSnippet, continuationIndent } = await import('./monacoSlash.js');

describe('slash menu helpers', () => {
  it('turns the formatting bar inserts into snippets with the selection as first stop', () => {
    expect(actionSnippet({ id: 'bold', label: () => '', kind: 'surround', before: '**', after: '**', placeholder: 'bold text' })).toBe(
      '**${1:bold text}**',
    );
    expect(
      actionSnippet({ id: 'h1', label: () => '', kind: 'replace', text: '# Heading', selectionStartOffset: 2, selectionEndOffset: 9 }),
    ).toBe('# ${1:Heading}');
    expect(actionSnippet({ id: 'divider', label: () => '', kind: 'replace', text: '\n---\n' })).toBe('\n---\n$0');
    expect(actionSnippet({ id: 'code-block', label: () => '', kind: 'replace', text: 'a $x }' })).toBe('a \\$x \\}$0');
  });

  it('continues a line inside its list item or quote indentation', () => {
    expect(continuationIndent('- item')).toBe('  ');
    expect(continuationIndent('  12. item')).toBe('      ');
    expect(continuationIndent('\t- item')).toBe('\t  ');
    expect(continuationIndent('    plain')).toBe('    ');
    expect(continuationIndent('text')).toBe('');
  });
});
