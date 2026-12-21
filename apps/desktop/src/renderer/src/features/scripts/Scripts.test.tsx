// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScriptsBridge } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS, type ScriptConsent, type ScriptInfo, type ScriptsPush, type ScriptsState } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { useScriptTools } from './useScriptTools.js';

const ROOT = '/vaults/notes';

function Wrapper({ children, flag = true }: { children: ReactNode; flag?: boolean }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, vault: true, scripts: flag }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

function script(overrides: Partial<ScriptInfo> = {}): ScriptInfo {
  return {
    file: 'digest.js',
    description: 'Collects the open tasks in one note.',
    hash: 'a'.repeat(64),
    size: 120,
    status: 'off',
    error: null,
    writes: 'ask',
    commands: [],
    ...overrides,
  };
}

function makeBridge(state: ScriptsState) {
  let listener: ((push: ScriptsPush) => void) | null = null;
  const bridge = {
    configure: vi.fn(async () => state),
    emit: vi.fn(async () => undefined),
    run: vi.fn(async () => undefined),
    answer: vi.fn(async () => undefined),
    onPush: vi.fn((next: (push: ScriptsPush) => void) => {
      listener = next;
      return () => {
        listener = null;
      };
    }),
  } satisfies ScriptsBridge;
  return { bridge, push: (message: ScriptsPush) => act(() => listener?.(message)) };
}

interface HarnessProps {
  consents: ScriptConsent[];
  onConsents?: (next: ScriptConsent[]) => void;
  notify?: (message: string | null) => void;
  openNote?: (path: string) => void;
  root?: string | null;
  expose?: (tools: ReturnType<typeof useScriptTools>) => void;
}

function Harness({ consents, onConsents = vi.fn(), notify = vi.fn(), openNote = vi.fn(), root = ROOT, expose }: HarnessProps) {
  const tools = useScriptTools({
    root,
    consents,
    onConsentsChange: onConsents,
    locale: 'en',
    notify,
    openGuide: vi.fn(),
    openNote,
  });
  expose?.(tools);
  return (
    <>
      <button type="button" onClick={() => tools.handlers['vault.scripts']?.()}>
        open scripts
      </button>
      {tools.overlay}
    </>
  );
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
});

afterEach(() => {
  cleanup();
  delete (window as { doku?: unknown }).doku;
});

function install(bridge: ScriptsBridge) {
  (window as unknown as { doku: { scripts: ScriptsBridge } }).doku = { scripts: bridge };
}

describe('scripts window', () => {
  it('lists the scripts, allows one for the text shown and lets its writes go without asking', async () => {
    const { bridge } = makeBridge({ root: ROOT, scripts: [script()], activity: [] });
    install(bridge);
    const onConsents = vi.fn();
    const { rerender } = render(<Harness consents={[]} onConsents={onConsents} />, { wrapper: Wrapper });
    await waitFor(() => expect(bridge.configure).toHaveBeenCalledWith({ root: ROOT, allowed: [], locale: 'en' }));

    fireEvent.click(screen.getByRole('button', { name: 'open scripts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Scripts' });
    const list = within(dialog).getByRole('list', { name: 'Scripts of the vault' });
    expect(within(list).getByText('digest.js')).toBeTruthy();
    expect(within(list).getByText('Collects the open tasks in one note.')).toBeTruthy();
    expect(within(list).getByText('Not allowed')).toBeTruthy();
    // Writes are chosen once the script is allowed.
    expect(within(dialog).queryByRole('radiogroup')).toBeNull();

    fireEvent.click(within(list).getByRole('switch', { name: 'Allow digest.js on this computer' }));
    expect(onConsents).toHaveBeenLastCalledWith([{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }]);

    const allowed: ScriptConsent[] = [{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }];
    rerender(<Harness consents={allowed} onConsents={onConsents} />);
    await waitFor(() =>
      expect(bridge.configure).toHaveBeenLastCalledWith({ root: ROOT, allowed: [{ file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }], locale: 'en' }),
    );
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Without asking' }));
    expect(onConsents).toHaveBeenLastCalledWith([{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'allow' }]);

    // Turning it off forgets this computer's yes, and keeps the other vaults' ones.
    const other: ScriptConsent = { root: '/vaults/other', file: 'digest.js', hash: 'b'.repeat(64), writes: 'allow' };
    rerender(<Harness consents={[other, ...allowed]} onConsents={onConsents} />);
    fireEvent.click(within(list).getByRole('switch', { name: 'Allow digest.js on this computer' }));
    expect(onConsents).toHaveBeenLastCalledWith([other]);
  });

  it('says why a script does not run, and allows a changed one again for its new text', async () => {
    const { bridge } = makeBridge({
      root: ROOT,
      scripts: [
        script({ status: 'changed', hash: 'c'.repeat(64) }),
        script({ file: 'big.js', status: 'too-large', hash: '', description: '' }),
        script({ file: 'loop.js', status: 'failed', error: { kind: 'timeout', message: 'interrupted' } }),
        script({ file: 'own.js', status: 'running', error: { kind: 'error', message: 'cannot handle bad.md' } }),
      ],
      activity: [],
    });
    install(bridge);
    const onConsents = vi.fn();
    const consents: ScriptConsent[] = [
      { root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'allow' },
      { root: ROOT, file: 'loop.js', hash: 'a'.repeat(64), writes: 'ask' },
      { root: ROOT, file: 'own.js', hash: 'a'.repeat(64), writes: 'ask' },
    ];
    render(<Harness consents={consents} onConsents={onConsents} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'open scripts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Scripts' });
    await waitFor(() => expect(within(dialog).getByText('Changed')).toBeTruthy());
    expect(within(dialog).getByText('Its text changed since you allowed it, so it does not run.')).toBeTruthy();
    expect(within(dialog).getByText('Over 256 KB: Doku does not run it.')).toBeTruthy();
    expect((within(dialog).getByRole('switch', { name: 'Allow big.js on this computer' }) as HTMLInputElement).disabled).toBe(true);
    expect(within(dialog).getByText('It ran longer than 2 seconds and was stopped.')).toBeTruthy();
    expect(within(dialog).getByText('Error: cannot handle bad.md')).toBeTruthy();
    expect(within(dialog).getByText('No description.')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Allow this version' }));
    // The new text is allowed with the writes chosen before.
    expect(onConsents).toHaveBeenLastCalledWith([consents[1], consents[2], { root: ROOT, file: 'digest.js', hash: 'c'.repeat(64), writes: 'allow' }]);
  });

  it('reads the folder again each time the window opens', async () => {
    const { bridge } = makeBridge({ root: ROOT, scripts: [], activity: [] });
    install(bridge);
    render(<Harness consents={[]} />, { wrapper: Wrapper });
    await waitFor(() => expect(bridge.configure).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'open scripts' }));
    await waitFor(() => expect(bridge.configure).toHaveBeenCalledTimes(2));
    const dialog = await screen.findByRole('dialog', { name: 'Scripts' });
    expect(within(dialog).getByText(/This vault has no scripts yet/)).toBeTruthy();
    expect(within(dialog).getByText('No script has written to a note yet.')).toBeTruthy();
  });

  it('lists the writes scripts made and opens the note', async () => {
    const { bridge } = makeBridge({
      root: ROOT,
      scripts: [script({ status: 'running' })],
      activity: [{ time: Date.UTC(2026, 11, 19, 9, 30), file: 'digest.js', path: 'Open tasks.md' }],
    });
    install(bridge);
    const openNote = vi.fn();
    render(<Harness consents={[{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }]} openNote={openNote} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'open scripts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Scripts' });
    const row = await within(dialog).findByRole('button', { name: /digest\.js wrote Open tasks\.md/ });
    fireEvent.click(row);
    expect(openNote).toHaveBeenCalledWith('Open tasks.md');
  });
});

describe('scripts window limits', () => {
  it('starts a stopped script again, and allows no more than 16 at once', async () => {
    const running = Array.from({ length: 16 }, (_, i) => script({ file: `s${String(i).padStart(2, '0')}.js`, status: i === 0 ? 'failed' : 'running', error: i === 0 ? { kind: 'stopped', message: 'crash' } : null }));
    const { bridge } = makeBridge({ root: ROOT, scripts: [...running, script({ file: 'extra.js' })], activity: [] });
    install(bridge);
    const consents: ScriptConsent[] = running.map((entry) => ({ root: ROOT, file: entry.file, hash: entry.hash, writes: 'ask' }));
    render(<Harness consents={consents} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'open scripts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Scripts' });
    await waitFor(() => expect(within(dialog).getByText('Doku stopped the scripts after a problem. Turn a script off and on again to restart it.')).toBeTruthy());
    expect((within(dialog).getByRole('switch', { name: 'Allow extra.js on this computer' }) as HTMLInputElement).disabled).toBe(true);
    expect(within(dialog).getByText('Up to 16 scripts run at once: turn one off to allow this one.')).toBeTruthy();

    // Allowed before, but over the limit: it waits, and says why.
    expect(within(dialog).queryByText('Allowed, but waiting: up to 16 scripts run at once. Turn another one off to start this one.')).toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Start again' }));
    await waitFor(() => expect(bridge.configure).toHaveBeenLastCalledWith(expect.objectContaining({ retry: ['s00.js'] })));
    // Sent once: the next configuration asks for nothing again.
    await waitFor(() => expect(bridge.configure).toHaveBeenLastCalledWith(expect.not.objectContaining({ retry: expect.anything() })));
  });
});

describe('scripts window: allowed but waiting', () => {
  it('explains why an allowed script beyond the limit does not run', async () => {
    const waiting = script({ file: 'late.js', status: 'off' });
    const { bridge } = makeBridge({ root: ROOT, scripts: [waiting], activity: [] });
    install(bridge);
    render(<Harness consents={[{ root: ROOT, file: 'late.js', hash: waiting.hash, writes: 'ask' }]} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'open scripts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Scripts' });
    await waitFor(() => expect(within(dialog).getByText('Allowed, but waiting: up to 16 scripts run at once. Turn another one off to start this one.')).toBeTruthy());
  });
});

describe('script messages and commands', () => {
  it('keeps a question open while the settings change for another reason, and closes it when what runs changes', async () => {
    const { bridge, push } = makeBridge({ root: ROOT, scripts: [script({ status: 'running' })], activity: [] });
    install(bridge);
    const consent: ScriptConsent = { root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' };
    const { rerender } = render(<Harness consents={[consent]} />, { wrapper: Wrapper });
    await waitFor(() => expect(bridge.configure).toHaveBeenCalledTimes(1));
    push({ kind: 'prompt', id: 3, file: 'digest.js', label: 'Title?' });
    await screen.findByRole('dialog', { name: 'digest.js asks' });
    // The same consents in a new settings object (a save updated something else).
    rerender(<Harness consents={[{ ...consent }]} />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bridge.configure).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'digest.js asks' })).toBeTruthy();
    // The script turned off: the app ends its question, the window closes it.
    rerender(<Harness consents={[]} />);
    await waitFor(() => expect(bridge.configure).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'digest.js asks' })).toBeNull());
  });

  it('shows notices and errors, asks for text and asks before a write', async () => {
    const { bridge, push } = makeBridge({ root: ROOT, scripts: [script({ status: 'running' })], activity: [] });
    install(bridge);
    const notify = vi.fn();
    render(<Harness consents={[{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }]} notify={notify} />, { wrapper: Wrapper });
    await waitFor(() => expect(bridge.onPush).toHaveBeenCalled());

    push({ kind: 'notify', file: 'digest.js', text: '3 open tasks collected' });
    expect(notify).toHaveBeenLastCalledWith('digest.js: 3 open tasks collected');
    push({ kind: 'error', file: 'digest.js', error: { kind: 'memory', message: 'out of memory' } });
    expect(notify).toHaveBeenLastCalledWith('digest.js ran into a problem: It used more memory than allowed and was stopped.');

    push({ kind: 'prompt', id: 7, file: 'digest.js', label: 'Meeting title' });
    const prompt = await screen.findByRole('dialog', { name: 'digest.js asks' });
    fireEvent.change(within(prompt).getByLabelText('Meeting title'), { target: { value: 'Weekly' } });
    fireEvent.click(within(prompt).getByRole('button', { name: 'OK' }));
    expect(bridge.answer).toHaveBeenLastCalledWith({ id: 7, value: 'Weekly' });

    push({ kind: 'prompt', id: 8, file: 'digest.js', label: 'Again?' });
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'digest.js asks' })).getByRole('button', { name: 'Cancel' }));
    expect(bridge.answer).toHaveBeenLastCalledWith({ id: 8, value: null });

    push({ kind: 'confirm-write', id: 9, file: 'digest.js', path: 'Open tasks.md', creates: true });
    const ask = await screen.findByRole('dialog', { name: 'Let a script write?' });
    expect(within(ask).getByText('digest.js wants to create the note Open tasks.md.')).toBeTruthy();
    // Allow answers only after a moment, and the focus starts on Don't allow.
    const allow = within(ask).getByRole('button', { name: /^Allow$/ }) as HTMLButtonElement;
    expect(allow.disabled).toBe(true);
    await waitFor(() => expect(allow.disabled).toBe(false));
    fireEvent.click(allow);
    await waitFor(() => expect(bridge.answer).toHaveBeenLastCalledWith({ id: 9, value: true }));

    push({ kind: 'confirm-write', id: 10, file: 'digest.js', path: 'Home.md', creates: false });
    const again = await screen.findByRole('dialog', { name: 'Let a script write?' });
    await waitFor(() => expect(within(again).getByText('digest.js wants to change the note Home.md.')).toBeTruthy());
    fireEvent.click(within(again).getByRole('button', { name: "Don't allow" }));
    await waitFor(() => expect(bridge.answer).toHaveBeenLastCalledWith({ id: 10, value: false }));
  });

  it('offers the commands of running scripts and tells them of saves and new daily notes', async () => {
    const commands = [{ id: 'tasks-digest', name: 'Collect open tasks' }];
    const { bridge, push } = makeBridge({ root: ROOT, scripts: [script({ status: 'running', commands }), script({ file: 'off.js', commands })], activity: [] });
    install(bridge);
    let tools: ReturnType<typeof useScriptTools> | null = null;
    render(<Harness consents={[{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }]} expose={(next) => (tools = next)} />, { wrapper: Wrapper });
    await waitFor(() => expect(tools?.commands).toHaveLength(1));
    const command = tools!.commands[0]!;
    expect(command).toMatchObject({ id: 'script:digest.js#tasks-digest', label: 'Collect open tasks', categoryLabel: 'Scripts' });
    command.run();
    expect(bridge.run).toHaveBeenCalledWith({ file: 'digest.js', command: 'tasks-digest' });

    tools!.noteSaved(`${ROOT}/Projects/Plan.md`, true);
    expect(bridge.emit).toHaveBeenLastCalledWith({ event: 'note:saved', payload: { path: 'Projects/Plan.md', auto: true } });
    tools!.journalCreated(`${ROOT}/journal/2026-12-19.md`, '2026-12-19');
    expect(bridge.emit).toHaveBeenLastCalledWith({ event: 'journal:created', payload: { path: 'journal/2026-12-19.md', date: '2026-12-19' } });
    // Files outside the vault, Doku's own folder and other kinds of files are not reported.
    bridge.emit.mockClear();
    tools!.noteSaved('/elsewhere/Plan.md', false);
    tools!.noteSaved(`${ROOT}/.doku/scripts/digest.js`, false);
    tools!.noteSaved(`${ROOT}/canvas.canvas`, false);
    expect(bridge.emit).not.toHaveBeenCalled();

    // Nothing is reported while no script runs.
    push({ kind: 'state', state: { root: ROOT, scripts: [script()], activity: [] } });
    await waitFor(() => expect(tools?.commands).toHaveLength(0));
    tools!.noteSaved(`${ROOT}/Plan.md`, false);
    expect(bridge.emit).not.toHaveBeenCalled();
  });

  it('runs nothing while the flag is off or no vault is open', async () => {
    const { bridge } = makeBridge({ root: null, scripts: [], activity: [] });
    install(bridge);
    let tools: ReturnType<typeof useScriptTools> | null = null;
    const consents: ScriptConsent[] = [{ root: ROOT, file: 'digest.js', hash: 'a'.repeat(64), writes: 'ask' }];
    render(<Harness consents={consents} expose={(next) => (tools = next)} />, {
      wrapper: ({ children }) => <Wrapper flag={false}>{children}</Wrapper>,
    });
    await waitFor(() => expect(bridge.configure).toHaveBeenCalledWith({ root: null, allowed: [], locale: 'en' }));
    expect(tools!.enabled).toBe(false);
    expect(tools!.handlers['vault.scripts']).toBeUndefined();
    cleanup();

    render(<Harness consents={consents} root={null} expose={(next) => (tools = next)} />, { wrapper: Wrapper });
    await waitFor(() => expect(bridge.configure).toHaveBeenLastCalledWith({ root: null, allowed: [], locale: 'en' }));
    expect(tools!.enabled).toBe(false);
  });
});
