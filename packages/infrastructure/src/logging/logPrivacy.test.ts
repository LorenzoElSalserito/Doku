// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { consoleKind, createLogRedactor } from './logPrivacy.js';

const redact = createLogRedactor([
  { name: 'app', dir: '/opt/Doku' },
  { name: 'user-data', dir: '/home/ada/.config/Doku' },
  { name: 'data', dir: '/home/ada/Documents/Doku', only: /^settings\.json/ },
  { name: 'logs', dir: '/home/ada/Documents/Doku/logs' },
]);
const CODE = /^…\/[0-9a-f]{8}\.md$/;

describe('createLogRedactor', () => {
  it('replaces titles and text with their length', () => {
    expect(redact({ title: 'My therapy', rawText: 'secret body', kind: 'file' })).toEqual({
      title: { redacted: true, length: 10 },
      rawText: { redacted: true, length: 11 },
      kind: 'file',
    });
  });

  it('gives a document the same code wherever its path appears, and no name', () => {
    const path = '/home/ada/Notes/My therapy.md';
    const { id, nested, other } = redact({ id: path, nested: [{ path }], other: '/home/ada/Notes/Diary.md' }) as {
      id: string;
      nested: Array<{ path: string }>;
      other: string;
    };
    expect(id).toMatch(CODE);
    expect(nested[0]!.path).toBe(id);
    expect(other).toMatch(CODE);
    expect(other).not.toBe(id);
  });

  it('keeps the paths inside the folders of Doku', () => {
    expect(redact('/opt/Doku/resources/app.asar/dist/main/index.js')).toBe('<app>/resources/app.asar/dist/main/index.js');
    expect(redact('/home/ada/.config/Doku')).toBe('<user-data>');
    expect(redact('/home/ada/Documents/Doku/settings.json.bak')).toBe('<data>/settings.json.bak');
    expect(redact('/home/ada/Documents/Doku/logs/session-1.log')).toBe('<logs>/session-1.log');
    // A note kept in the data folder is still a person's.
    expect(redact('/home/ada/Documents/Doku/My therapy.md')).toMatch(CODE);
    expect(redact('/opt/Dokument/My therapy.md')).toMatch(CODE);
  });

  it.each([
    ["ENOENT: no such file or directory, open '/home/ada/Notes/My therapy.md'", "ENOENT: no such file or directory, open '…'"],
    ["EACCES: permission denied, rename '/opt/Doku/x' -> '/home/ada/Notes/My therapy.md'", "EACCES: permission denied, rename '…'"],
    ["ENOENT: no such file or directory, open '/home/ada/L'isola di Ada.md'", "ENOENT: no such file or directory, open '…'"],
    ['Command failed: /opt/Doku/bin/weasyprint /home/ada/My therapy.md --pdf', 'Command failed: <app>/bin/weasyprint …'],
    ['/opt/Doku/doku /home/ada/My therapy.md', '<app>/doku …'],
    ['cannot read C:\\Users\\Ada\\My therapy.md', 'cannot read …'],
    ['Not allowed to load local resource: file:///home/ada/My%20therapy.md', 'Not allowed to load local resource: …'],
    ['--user-data-dir=/home/ada/My therapy', '--user-data-dir=…'],
    ['pandoc:/home/ada/My therapy.md: no', 'pandoc:…'],
    ['image </home/ada/My therapy.png>', 'image <…'],
    ['~/Notes/My therapy.md', '~…'],
    ['a->/home/ada/My therapy.md', 'a->…'],
    ['{"path":"/home/ada/My therapy.md"}', '{"path":"…"}'],
    ["Received 'C:\\\\Users\\\\Ada\\\\My therapy.md'", "Received '…'"],
    ["open '\\\\server\\Ada\\My therapy.md'", "open '…'"],
    ['/opt/Doku/../../home/ada/My therapy.md', '…'],
    ['/home/ada/My therapy.js:12:3', '…'],
    ['Not loaded: https://clinic.example/ada/My%20therapy?x=1 (blocked)', 'Not loaded: https://clinic.example/… (blocked)'],
    ["Not loaded: 'https://ada:secret@clinic.example/Report_(Ada)_My-therapy.png'", "Not loaded: 'https://clinic.example/…'"],
    ['Not loaded: app://local/home/ada/My%20therapy.png.', 'Not loaded: app://….'],
    ['Not loaded: ftp://nas.local/ada/My%20therapy.png', 'Not loaded: ftp://…'],
    ['PYTHONPATH=/opt/Doku/resources/py:/home/ada/therapy', 'PYTHONPATH=…'],
    ['//server/share/My therapy.md', '…'],
    ['Not loaded: file:////server/Ada/My%20therapy.png', 'Not loaded: …'],
    [`Unexpected token 'x', ..."tle":"My therapy"x" is not valid JSON`, "Unexpected token 'x', … is not valid JSON"],
  ])('hides the documents named in “%s”', (message, expected) => {
    const said = redact(message) as string;
    // Outside the codes: eight random digits can spell a name.
    const plain = said.replace(/…\/[0-9a-f]{8}(\.\w+)?/g, '…');
    expect(plain).not.toMatch(/therapy|Ada|ada|isola/);
    expect(plain).toBe(expected);
  });

  it('hides the path in the id of a tab, with the code the same file has elsewhere', () => {
    for (const path of ['/home/ada/Notes/My therapy.md', 'C:\\Users\\Ada\\My therapy.md', '/home/ada/100% mine.md']) {
      const said = redact({ tabId: `file:${path}`, fromId: `file:${path}`, path }) as Record<string, string>;
      expect(said.path).toMatch(CODE);
      expect(said).toEqual({ tabId: `file:${said.path}`, fromId: `file:${said.path}`, path: said.path });
    }
    expect(redact({ tabId: 'document:draft:1' })).toEqual({ tabId: 'document:draft:1' });
  });

  it('hides a name written without its folder, and keeps the kind of an error', () => {
    const said = redact({ name: 'My therapy', fileName: 'My therapy.png', file: 'therapy.js' }) as Record<string, string>;
    expect(said.name).toMatch(/^…\/[0-9a-f]{8}$/);
    expect(said.fileName).toMatch(/^…\/[0-9a-f]{8}\.png$/);
    expect(said.file).toMatch(/^…\/[0-9a-f]{8}\.js$/);
    expect(redact({ assetPath: 'assets/My therapy.png' })).toEqual({ assetPath: expect.stringMatching(/^…\/[0-9a-f]{8}\.png$/) });
    expect(redact({ name: 'TypeError', kind: 'file', path: '' })).toEqual({ name: 'TypeError', kind: 'file', path: '' });
  });

  it('takes for the app, in the folder of the portable copy, only its own files', () => {
    const portable = createLogRedactor([
      { name: 'app', dir: 'D:\\Doku\\resources\\app.asar' },
      { name: 'app', dir: 'D:\\Doku', only: /^(?:locales|resources)\/|^doku(?:\.exe)?$/i },
      { name: 'data', dir: 'D:\\Doku\\AppUser', only: /^settings\.json/ },
    ]);
    expect(portable('D:\\Doku\\resources\\app.asar\\dist\\main\\index.js')).toBe('<app>/dist/main/index.js');
    expect(portable('D:\\Doku\\Doku.exe')).toBe('<app>/Doku.exe');
    expect(portable('D:\\Doku\\AppUser\\settings.json')).toBe('<data>/settings.json');
    expect(portable('D:\\Doku\\notes\\My therapy.md')).toMatch(CODE);
    expect(portable('D:\\Doku\\AppUser\\My therapy.md')).toMatch(CODE);
  });

  it('drops the heading in the address of the page', () => {
    expect(redact({ sourceId: 'file:///opt/Doku/resources/app.asar/out/renderer/index.html#my-therapy' })).toEqual({ sourceId: '<app>/resources/app.asar/out/renderer/index.html' });
    expect(redact('at file:///opt/Doku/resources/app.asar/index.html?note=therapy#my-therapy now')).toBe('at <app>/resources/app.asar/index.html now');
  });

  it('keeps a stack readable', () => {
    const error = new Error("open '/home/ada/My therapy.md'");
    error.stack = [
      "Error: open '/home/ada/My therapy.md'",
      '    at read (/opt/Doku/resources/app.asar/dist/main/index.js:12:3)',
      '    at async file:///home/ada/dev/doku/src/main.ts:4:9',
      '    at node:internal/process/task_queues:95:5',
    ].join('\n');
    const lines = (redact({ error }) as { error: { stack: string } }).error.stack.split('\n');
    expect(lines[0]).toMatch(/^Error: open '…\/[0-9a-f]{8}\.md'$/);
    expect(lines.slice(1)).toEqual([
      '    at read (<app>/resources/app.asar/dist/main/index.js:12:3)',
      '    at async …/main.ts:4:9',
      '    at node:internal/process/task_queues:95:5',
    ]);
  });

  it('writes an object that holds itself', () => {
    const loop: Record<string, unknown> = { path: '/home/ada/My therapy.md' };
    loop.self = [loop];
    expect(redact(loop)).toEqual({ path: expect.stringMatching(CODE), self: ['…'] });
  });

  it('keeps of the console only what the browser itself always writes', () => {
    expect(consoleKind(`Loading the image 'attachment:therapy.png' violates the following Content Security Policy directive: "img-src 'self' data:".`)).toBe('Loading the image');
    expect(consoleKind('Unable to preventDefault inside passive event listener invocation.')).toBe('Unable to preventDefault inside passive event listener');
    expect(consoleKind('Uncaught (in promise) TypeError: My therapy is not a function')).toBe('Uncaught (in promise) TypeError');
    for (const message of ['WARNING: area Ada,Therapy,Work not represented on screen', 'My therapy', 'YAMLWarning: Unresolved tag: !therapy', '{"title":"My therapy"}', 'Loading My therapy', 'Loading the therapy', 'Refused to Ada', 'ResizeObserver loop therapy', 'Uncaught TherapyError', '']) {
      expect(consoleKind(message)).toBe('…');
    }
  });

  it('stays quick, and never fails, on a line without end', () => {
    for (const piece of [' /opt/Doku/x', ' /a', '(/a:1', "'/a"]) {
      const started = performance.now();
      expect(redact(piece.repeat(40_000))).toBeTypeOf('string');
      expect(performance.now() - started).toBeLessThan(2000);
    }
  });

  it('leaves the rest of a message as it is', () => {
    for (const text of ['app:ready', 'https://example.com', 'and/or, 3 / 4', 'Notes // draft', '100 %', '<div> inside </p>', 'http://localhost:5173/src/main.tsx']) {
      expect(redact(text)).toBe(text);
    }
    expect(redact({ count: 3, ok: true, none: null })).toEqual({ count: 3, ok: true, none: null });
  });
});
