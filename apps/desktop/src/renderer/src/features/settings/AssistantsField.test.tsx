// @vitest-environment jsdom

import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type AssistantLaunch, type Settings } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { dictionaries } from '../../i18n/dictionaries/index.js';
import { AssistantsField } from './AssistantsField.js';
import { assistantConfig, assistantServerName } from './assistantConfigs.js';
import { SettingsDialog } from './SettingsDialog.js';

const LAUNCH: AssistantLaunch = {
  command: '/home/p/My Apps/Doku.AppImage',
  args: ['/home/p/.config/Doku/mcp/doku-mcp.cjs', '--vault', "/home/p/Anna's notes"],
  env: { ELECTRON_RUN_AS_NODE: '1', DOKU_DATA_DIR: '/home/p/Documents/Doku' },
};
const RECENT = [
  { rootPath: '/v/Work', name: 'Work', lastOpenedAt: '2026-12-29T09:00:00.000Z' },
  { rootPath: '/v/Home', name: 'Home', lastOpenedAt: '2026-12-28T09:00:00.000Z' },
];

const withVaults = (vaults: Settings['assistants']['vaults'], recent = RECENT): Settings => ({
  ...DEFAULT_SETTINGS,
  vault: { ...DEFAULT_SETTINGS.vault, recent },
  assistants: { vaults },
});

describe('AI assistants in Preferences', () => {
  const launch = vi.fn<(rootPath: string) => Promise<AssistantLaunch>>();
  const onUpdate = vi.fn();

  function stubBridge(assistants: unknown) {
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: { system: { platform: 'linux', logEvent: vi.fn() }, assistants },
    });
  }
  const renderField = (settings: Settings) =>
    render(
      <I18nProvider language="en">
        <AssistantsField settings={settings} onUpdate={onUpdate} />
      </I18nProvider>,
    );
  const access = (name: string) => screen.getByRole('radiogroup', { name: `Access to ${name}` });

  beforeEach(() => {
    launch.mockReset().mockResolvedValue(LAUNCH);
    onUpdate.mockReset().mockResolvedValue(undefined);
    stubBridge({ launch });
  });
  afterEach(cleanup);

  it('shares nothing by default and says where the notes go', () => {
    renderField(withVaults([]));
    for (const name of ['Work', 'Home']) {
      expect(within(access(name)).getByRole('radio', { name: 'Off' })).toBeChecked();
    }
    expect(screen.getByText('What an assistant reads is sent to the company that runs it.')).toBeInTheDocument();
    expect(launch).not.toHaveBeenCalled();
  });

  it('turns a vault on and off, and a second quick choice keeps the first', async () => {
    const user = userEvent.setup();
    let finish = () => {};
    onUpdate.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    renderField(withVaults([]));
    await user.click(within(access('Work')).getByRole('radio', { name: 'Read' }));
    await user.click(within(access('Home')).getByRole('radio', { name: 'Read and write' }));
    await user.click(within(access('Work')).getByRole('radio', { name: 'Off' }));
    finish();
    expect(onUpdate.mock.calls.map(([patch]) => patch.assistants.vaults)).toEqual([
      [{ rootPath: '/v/Work', access: 'read' }],
      [
        { rootPath: '/v/Home', access: 'write' },
        { rootPath: '/v/Work', access: 'read' },
      ],
      [{ rootPath: '/v/Home', access: 'write' }],
    ]);
  });

  it('still lists a shared vault that left the recent ones, so it can be turned off', async () => {
    const user = userEvent.setup();
    renderField(withVaults([{ rootPath: '/old/Archive', access: 'write' }], []));
    await user.click(within(access('Archive')).getByRole('radio', { name: 'Off' }));
    expect(onUpdate).toHaveBeenCalledWith({ assistants: { vaults: [] } });
  });

  it('gives a configuration to copy for each assistant', async () => {
    const user = userEvent.setup();
    renderField(withVaults([{ rootPath: '/v/Work', access: 'read' }]));
    await user.click(screen.getByText('Connect an assistant'));
    const code = await screen.findByLabelText('Configuration to copy');
    expect(launch).toHaveBeenCalledWith('/v/Work');
    expect(code).toHaveTextContent('claude mcp add --scope user doku-work');
    await user.click(screen.getByRole('radio', { name: 'Codex' }));
    expect(code).toHaveTextContent('[mcp_servers.doku-work]');
    await user.click(screen.getByRole('radio', { name: 'Others' }));
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({ mcpServers: { 'doku-work': LAUNCH } });
  });

  it('says so when the server cannot be prepared', async () => {
    launch.mockRejectedValue(new Error('assistants-unavailable'));
    renderField(withVaults([{ rootPath: '/v/Work', access: 'read' }]));
    await waitFor(() => expect(screen.getByText(/could not prepare the server/)).toBeInTheDocument());
  });

  it('shows in Preferences only with vaults on and a window that has it', () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    const renderDialog = (vault: boolean) =>
      render(
        <I18nProvider language="en">
          <ThemeProvider preference="light">
            <SettingsDialog
              open
              onClose={vi.fn()}
              settings={{ ...withVaults([]), features: { ...DEFAULT_SETTINGS.features, vault } }}
              onUpdate={onUpdate}
            />
          </ThemeProvider>
        </I18nProvider>,
      );
    renderDialog(true);
    expect(document.getElementById('settings-section-assistants')).not.toBeNull();
    cleanup();
    renderDialog(false);
    expect(document.getElementById('settings-section-assistants')).toBeNull();
    cleanup();
    stubBridge(undefined);
    renderDialog(true);
    expect(document.getElementById('settings-section-assistants')).toBeNull();
  });
});

describe('assistant configurations', () => {
  it('names each server after its vault', () => {
    const named = (name: string, rootPath = `/v/${name}`) => ({ name, rootPath });
    expect(assistantServerName(named('Città & Lavoro 2026'))).toBe('doku-citta-lavoro-2026');
    expect(assistantServerName(named('x'.repeat(90)))).toHaveLength(45);
    // Names that would be the same are told apart, the same way each time.
    const vaults = [named('Notes', '/work/Notes'), named('Notes', '/home/notes'), named('日本'), named('中文'), named('Diary')];
    const names = vaults.map((vault) => assistantServerName(vault, vaults));
    expect(new Set(names).size).toBe(vaults.length);
    expect(names[4]).toBe('doku-diary');
    for (const name of names) expect(name).toMatch(/^doku-[a-z0-9-]+$/);
    expect(assistantServerName(vaults[0]!, [...vaults].reverse())).toBe(names[0]);
  });

  it('quotes the command for the terminal of each system', () => {
    expect(assistantConfig('claude', 'doku-notes', LAUNCH, 'linux')).toBe(
      "claude mcp add --scope user doku-notes -e ELECTRON_RUN_AS_NODE=1 -e DOKU_DATA_DIR=/home/p/Documents/Doku -- '/home/p/My Apps/Doku.AppImage' /home/p/.config/Doku/mcp/doku-mcp.cjs --vault '/home/p/Anna'\\''s notes'",
    );
    const windows = { ...LAUNCH, command: 'C:\\Program Files\\Doku\\Doku.exe', args: ['C:\\d\\doku-mcp.cjs'] };
    expect(assistantConfig('claude', 'doku-notes', windows, 'win32')).toContain('-- "C:\\Program Files\\Doku\\Doku.exe" "C:\\d\\doku-mcp.cjs"');
    // A drive, and signs PowerShell would read as its own.
    const drives = { ...windows, args: ['--vault', 'D:\\', "D:\\Anna's $notes"] };
    expect(assistantConfig('claude', 'doku-notes', drives, 'win32')).toMatch(/ --vault "D:\\\\" 'D:\\Anna''s \$notes'$/);
  });

  it('writes TOML and JSON that keep backslashes and quotes', () => {
    const windows = { ...LAUNCH, command: 'C:\\Program Files\\Doku\\Doku.exe' };
    expect(assistantConfig('codex', 'doku-notes', windows, 'win32').split('\n')).toEqual([
      '[mcp_servers.doku-notes]',
      'command = "C:\\\\Program Files\\\\Doku\\\\Doku.exe"',
      `args = ["/home/p/.config/Doku/mcp/doku-mcp.cjs", "--vault", "/home/p/Anna's notes"]`,
      'env = { ELECTRON_RUN_AS_NODE = "1", DOKU_DATA_DIR = "/home/p/Documents/Doku" }',
    ]);
    expect(JSON.parse(assistantConfig('json', 'doku-notes', windows, 'win32')).mcpServers['doku-notes'].command).toBe(windows.command);
  });
});

it('explains assistants in the guide of every language, step for step', () => {
  const english = dictionaries.en.guideCenter.sections.assistants;
  for (const { guideCenter, assistants } of Object.values(dictionaries)) {
    const { steps, bullets } = guideCenter.sections.assistants;
    expect([steps.length, bullets.length]).toEqual([english.steps.length, english.bullets.length]);
    // The guide names the choices and the section as Preferences shows them.
    expect(steps[0]).toContain(assistants.title);
    expect(steps[1]).toContain(assistants.read);
    expect(steps[2]).toContain(assistants.connect);
  }
});
