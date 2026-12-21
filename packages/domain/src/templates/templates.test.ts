import { describe, expect, it } from 'vitest';
import {
  formatDate,
  isTemplatePath,
  mergeTemplateProperties,
  normalizeTemplate,
  parseTemplateSettings,
  renderTemplate,
  splitTemplate,
  templateForFolder,
  type TemplateContext,
} from './index';

const NOW = new Date(2026, 11, 18, 9, 5, 7); // Friday 18 December 2026, 09:05:07 local

const context = (over: Partial<TemplateContext> = {}): TemplateContext => ({
  title: 'Weekly review',
  now: NOW,
  vault: 'Notes',
  folder: 'Work/Reviews',
  selection: '',
  properties: {},
  locale: 'en',
  uuid: () => '00000000-0000-4000-8000-000000000001',
  ...over,
});

const render = (source: string, over: Partial<TemplateContext> = {}) => renderTemplate(source, context(over));

describe('renderTemplate', () => {
  it.each([
    ['{{title}}', 'Weekly review'],
    ['{{date}}', '2026-12-18'],
    ['{{time}}', '09:05'],
    ['{{today}}', '[[2026-12-18]]'],
    ['{{tomorrow}}', '[[2026-12-19]]'],
    ['{{yesterday}}', '[[2026-12-17]]'],
    ['{{vault}}', 'Notes'],
    ['{{folder}}', 'Work/Reviews'],
    ['{{uuid}}', '00000000-0000-4000-8000-000000000001'],
    ['{{ title }}', 'Weekly review'],
    ['{{TITLE}}', 'Weekly review'],
  ])('fills %s', (source, expected) => {
    expect(render(source).text).toBe(expected);
  });

  it('formats dates and times with a pattern', () => {
    expect(render('{{date:DD/MM/YYYY}}').text).toBe('18/12/2026');
    expect(render('{{date:ddd D MMM YY}}').text).toBe('Fri 18 Dec 26');
    expect(render('{{date:dddd, MMMM D}}').text).toBe('Friday, December 18');
    expect(render('{{time:HH:mm:ss}}').text).toBe('09:05:07');
    expect(render('{{date:[Week of] YYYY-MM-DD}}').text).toBe('Week of 2026-12-18');
    expect(render('{{date:MMMM}}', { locale: 'it' }).text).toBe('dicembre');
  });

  it('speaks of the given day, keeping the time of now', () => {
    const day = new Date(2027, 0, 1, 12);
    expect(render('{{date}} {{today}} {{yesterday}} {{time}}', { day }).text).toBe('2027-01-01 [[2027-01-01]] [[2026-12-31]] 09:05');
  });

  it('crosses months and years', () => {
    const day = new Date(2026, 11, 31, 12);
    expect(render('{{tomorrow}}', { day }).text).toBe('[[2027-01-01]]');
    expect(render('{{yesterday}}', { day: new Date(2026, 2, 1, 12) }).text).toBe('[[2026-02-28]]');
  });

  it('puts the selection in place and reads properties', () => {
    expect(render('> {{selection}}', { selection: 'quoted' }).text).toBe('> quoted');
    expect(render('By {{prop:Author}}', { properties: { author: 'Ada' } }).text).toBe('By Ada');
    expect(render('{{prop:tags}}', { properties: { tags: ['a', 'b'] } }).text).toBe('a, b');
    expect(render('[{{prop:missing}}]').text).toBe('[]');
  });

  it('does not fill text that came from the selection', () => {
    expect(render('{{selection}}', { selection: '{{title}}' }).text).toBe('{{title}}');
  });

  it('reports the first cursor and removes the others', () => {
    expect(render('# {{title}}\n\n{{cursor}}')).toEqual({ text: '# Weekly review\n\n', cursor: 17 });
    expect(render('a{{cursor}}b{{cursor}}c')).toEqual({ text: 'abc', cursor: 1 });
    expect(render('none').cursor).toBeNull();
  });

  it('leaves macros and unknown variables as written', () => {
    const source = '{{query (task TODO)}} {{embed [[X]]}} {{unknown}} {{title:x}} {{cloze a}}';
    expect(render(source).text).toBe(source);
  });

  it('reads the Logseq placeholders', () => {
    expect(normalizeTemplate('<% today %> <%yesterday%> <% Tomorrow %> <% time %> <% current page %>')).toBe(
      '{{today}} {{yesterday}} {{tomorrow}} {{time}} {{title}}',
    );
    expect(render('Day: <% today %>').text).toBe('Day: [[2026-12-18]]');
    expect(normalizeTemplate('<% next monday %>')).toBe('<% next monday %>');
  });
});

describe('formatDate', () => {
  it('pads and falls back to English for an unknown language', () => {
    const date = new Date(2026, 0, 5, 7, 3, 9);
    expect(formatDate(date, 'YYYY-M-D H:mm')).toBe('2026-1-5 7:03');
    expect(formatDate(date, 'MMM', 'not a locale!')).toBe('Jan');
  });
});

describe('template settings', () => {
  it('reads the journal template and the folder templates', () => {
    const settings = parseTemplateSettings(
      JSON.stringify({ templates: { journal: 'templates/Daily.md', byFolder: { 'Projects/': 'templates/Project.md', Bad: '../x.md', Txt: 'a.txt' } } }),
    );
    expect(settings).toEqual({ journal: 'templates/Daily.md', byFolder: { Projects: 'templates/Project.md' } });
    expect(templateForFolder(settings, 'Projects/Alpha/Notes')).toBe('templates/Project.md');
    expect(templateForFolder(settings, 'projects')).toBe('templates/Project.md');
    expect(templateForFolder(settings, 'Other')).toBeNull();
  });

  it('falls back to the defaults', () => {
    for (const text of [null, '', '{', '[]', '{"templates": 3}', '{"templates": {"journal": "../a.md"}}']) {
      expect(parseTemplateSettings(text)).toEqual({ journal: 'templates/Journal.md', byFolder: {} });
    }
    expect(templateForFolder(parseTemplateSettings(JSON.stringify({ templates: { byFolder: { '': 'templates/Any.md' } } })), 'a/b')).toBe(
      'templates/Any.md',
    );
  });

  it('knows a template by its folder', () => {
    expect(isTemplatePath('templates/Meeting.md')).toBe(true);
    expect(isTemplatePath('Templates/Sub/Meeting.MD')).toBe(true);
    expect(isTemplatePath('notes/templates/Meeting.md')).toBe(false);
    expect(isTemplatePath('templates/image.png')).toBe(false);
  });
});

describe('inserting into a note', () => {
  it('splits the front matter from the body', () => {
    expect(splitTemplate('---\ntype: meeting\ntags:\n  - work\n---\n# Notes\n')).toEqual({
      properties: [
        { key: 'type', lines: ['type: meeting'] },
        { key: 'tags', lines: ['tags:', '  - work'] },
      ],
      body: '# Notes\n',
      bodyOffset: 37,
    });
    expect(splitTemplate('Plain')).toEqual({ properties: [], body: 'Plain', bodyOffset: 0 });
    expect(splitTemplate('---\r\na: 1\r\n---\r\nBody\r\n')).toMatchObject({ body: 'Body\r\n', bodyOffset: 16 });
  });

  it('adds the missing properties and moves the caret', () => {
    const parts = splitTemplate('---\ntype: meeting\nstatus: open\n---\nBody');
    const source = '---\nstatus: done\n---\nText';
    const merged = mergeTemplateProperties(source, parts, source.length);
    expect(merged.text).toBe('---\nstatus: done\ntype: meeting\n---\nText');
    expect(merged.offset).toBe(merged.text.length);
  });

  it('creates the front matter, keeping a BOM and CRLF', () => {
    const parts = splitTemplate('---\ntype: meeting\n---\n');
    expect(mergeTemplateProperties('\uFEFFHello\r\n', parts, 1)).toEqual({ text: '\uFEFF---\r\ntype: meeting\r\n---\r\nHello\r\n', offset: 26 });
    expect(mergeTemplateProperties('Hello', { properties: [] }, 2)).toEqual({ text: 'Hello', offset: 2 });
    expect(mergeTemplateProperties('---\r\na: 1\r\n---\r\nHi', parts, 20).text).toBe('---\r\na: 1\r\ntype: meeting\r\n---\r\nHi');
  });
});
