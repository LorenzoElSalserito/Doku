import { describe, expect, it } from 'vitest';
import { bodyRange, insertTemplate, renderTemplate, replaceRange, type TemplateContext } from './index';

const context: TemplateContext = {
  title: 'Note',
  now: new Date(2026, 11, 18, 9, 30),
  vault: 'Vault',
  folder: '',
  selection: '',
  properties: {},
  locale: 'en',
  uuid: () => 'id',
};

describe('a template put into a note, as one change', () => {
  it('replaces a selection that starts the note and still adds the properties', () => {
    const rendered = renderTemplate('---\ntype: quote\n---\n> {{cursor}}\n', context);
    const source = 'old text';
    const result = insertTemplate(source, 0, source.length, rendered, '\n');
    expect(result.text).toBe('---\ntype: quote\n---\n> \n');
    expect(result.caret).toBe(result.text.indexOf('> ') + 2);
  });

  it('puts the caret on {{cursor}} whatever the line endings of the template and the note', () => {
    const crlfTemplate = renderTemplate('## T\r\n- {{cursor}}x\r\n', context);
    const lf = insertTemplate('A\n', 2, 2, crlfTemplate, '\n');
    expect(lf.text).toBe('A\n## T\n- x\n');
    expect(lf.text.slice(lf.caret)).toBe('x\n');

    const lfTemplate = renderTemplate('---\nk: v\n---\n## T\n- {{cursor}}x\n', context);
    const crlf = insertTemplate('A\r\n', 3, 3, lfTemplate, '\r\n');
    expect(crlf.text).toBe('---\r\nk: v\r\n---\r\nA\r\n## T\r\n- x\r\n');
    expect(crlf.text.slice(crlf.caret)).toBe('x\r\n');
  });

  it('keeps the note’s own values and adds nothing when it has every property', () => {
    const rendered = renderTemplate('---\ntype: quote\n---\nbody', context);
    const source = '---\ntype: book\n---\nx';
    const result = insertTemplate(source, source.length, source.length, rendered, '\n');
    expect(result.text).toBe('---\ntype: book\n---\nxbody');
    expect(result.caret).toBe(result.text.length);
  });

  it('places a snippet with the note’s line endings and its cursor', () => {
    const result = replaceRange('a\r\nb', 1, 1, 'X\nY|Z', 3, '\r\n');
    expect(result.text).toBe('aX\r\nY|Z\r\nb');
    expect(result.text.slice(result.caret)).toBe('|Z\r\nb');
    expect(replaceRange('ab', 1, 1, 'XY', null, '\n')).toEqual({ text: 'aXYb', caret: 3 });
  });
});

describe('long lines', () => {
  it('reads an unclosed variable followed by a long run of spaces in linear time', () => {
    const source = `{{date:${' '.repeat(100_000)}`;
    const started = performance.now();
    expect(renderTemplate(source, context).text).toBe(source);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it('still reads variables with spaces around their name and argument', () => {
    expect(renderTemplate('{{ title }} {{date: YYYY }} {{ prop:k }}', { ...context, properties: { k: 'v' } }).text).toBe(
      'Note 2026 v',
    );
  });
});

describe('a caret at the start of a note with front matter', () => {
  it('keeps the note’s front matter on top and its values first', () => {
    const source = '---\ntype: book\n---\nText';
    const quote = insertTemplate(source, 0, 0, renderTemplate('---\ntype: quote\nby: x\n---\n> {{cursor}}\n', context), '\n');
    expect(quote.text).toBe('---\ntype: book\nby: x\n---\n> \nText');
    expect(quote.text.slice(quote.caret)).toBe('\nText');

    const heading = insertTemplate(source, 0, 4, renderTemplate('## Heading\n', context), '\n');
    expect(heading.text).toBe('---\ntype: book\n---\n## Heading\nText');
  });

  it('keeps a BOM first', () => {
    const result = insertTemplate('\uFEFFText', 0, 0, renderTemplate('A ', context), '\n');
    expect(result.text).toBe('\uFEFFA Text');
  });

  it('starts the body on its own line in a note that is only front matter', () => {
    const heading = renderTemplate('## H\n', context);
    expect(insertTemplate('---\na: 1\n---', 0, 0, heading, '\n').text).toBe('---\na: 1\n---\n## H\n');
    expect(insertTemplate('---\r\na: 1\r\n---', 0, 0, heading, '\r\n').text).toBe('---\r\na: 1\r\n---\r\n## H\r\n');

    const withProps = insertTemplate('---\na: 1\n---', 0, 0, renderTemplate('---\nby: x\n---\n- {{cursor}}', context), '\n');
    expect(withProps.text).toBe('---\na: 1\nby: x\n---\n- ');
    expect(withProps.caret).toBe(withProps.text.length);
  });

  it('takes only the body part of a selection that starts in the front matter', () => {
    expect(bodyRange('---\na: 1\n---\nBody text', 4, 18)).toEqual({ start: 13, end: 18 });
    expect(bodyRange('Plain', 1, 3)).toEqual({ start: 1, end: 3 });
  });
});

