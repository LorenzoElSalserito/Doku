const { expect, test } = require('@playwright/test');
const { promises: fs } = require('node:fs');
const { join } = require('node:path');
const {
  chooseMoreMenuItem,
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
  openVault,
  prepareDokuProfile,
  readSettings,
} = require('./helpers/dokuApp.cjs');
const { VERSION, startAssistantServer } = require('./helpers/mcpClient.cjs');

/**
 * AI assistants: a vault is shared from Preferences, the configuration found
 * there starts a server that really answers, and every choice counts at once.
 */
test.describe('AI assistants', () => {
  let context;
  let vaultDir;
  let server = null;

  const profile = (patch = {}) => ({
    workspace: { leftPanelWidth: 320, rightPanelWidth: 340, leftPanelCollapsed: false, rightPanelCollapsed: true },
    vault: {
      recent: [{ rootPath: vaultDir, name: 'vault-small', lastOpenedAt: new Date().toISOString() }],
      lastOpenedPath: vaultDir,
      reopenLastOnStartup: true,
    },
    ...patch,
  });
  const openSection = async (page, more = 'More', preferences = 'Preferences') => {
    await chooseMoreMenuItem(page, preferences, more);
    const section = page.locator('#settings-section-assistants');
    await section.scrollIntoViewIfNeeded();
    return section;
  };

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    ({ vaultDir } = await openVault(context, 'vault-small'));
  });
  test.afterEach(async () => {
    server?.kill();
    server = null;
    await cleanupDokuE2EContext(context);
  });

  test('shares a vault, connects an assistant, and takes the access back', async () => {
    await prepareDokuProfile(context, profile());
    const { app, page } = await launchDokuApp(context);
    try {
      await expect(page.getByTestId('vault-index-status')).toHaveText('Index up to date');
      const section = await openSection(page);
      const access = section.getByRole('radiogroup', { name: 'Access to vault-small' });
      await expect(access.getByRole('radio', { name: 'Off' })).toBeChecked();
      await access.getByRole('radio', { name: 'Read', exact: true }).click();
      await section.getByRole('radio', { name: 'Others' }).click();
      const { mcpServers } = JSON.parse(await section.getByLabel('Configuration to copy').innerText());
      expect(Object.keys(mcpServers)).toEqual(['doku-vault-small']);
      await expect.poll(async () => (await readSettings(context)).assistants.vaults).toEqual([{ rootPath: vaultDir, access: 'read' }]);

      // The current protocol, with no handshake.
      server = startAssistantServer(mcpServers['doku-vault-small']);
      const { result } = await server.modern('server/discover');
      expect(result.supportedVersions).toEqual([VERSION]);
      const reading = await server.tools();
      expect(reading).toContain('read_note');
      expect(reading).not.toContain('create_note');
      expect((await server.call('read_note', { path: 'README.md' }))[0]).toBe(await fs.readFile(join(vaultDir, 'README.md'), 'utf-8'));
      expect(JSON.parse((await server.call('list_notes'))[0])).toHaveLength(31);
      await expect(server.call('create_note', { path: 'No.md', content: 'x' })).rejects.toThrow(/create_note/);

      // Writing is a second choice, and the same server follows it.
      await access.getByRole('radio', { name: 'Read and write' }).click();
      await expect.poll(() => server.tools()).toContain('create_note');
      await server.call('create_note', { path: 'From the assistant.md', content: '# Hello\n\nWritten by an assistant.\n' });
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('vault-card').getByText('From the assistant.md')).toBeVisible();
      await expect(page.getByTestId('vault-count-notes')).toHaveText('32');

      await openSection(page);
      await access.getByRole('radio', { name: 'Off' }).click();
      await expect.poll(async () => (await readSettings(context)).assistants.vaults).toEqual([]);
      await expect(server.call('list_notes')).rejects.toThrow(/The server ended \(1\).*does not share this vault/s);
      expect(server.strangers).toEqual([]);
    } finally {
      await closeDokuApp(app);
    }
  });

  test('writes in a note that is open: the editor follows, and what is typed meanwhile stays', async () => {
    const note = join(vaultDir, 'Shared.md');
    const lines = Array.from({ length: 60 }, (_, index) => `Line ${index + 1}`);
    await fs.writeFile(note, `# Shared\n\n${lines.join('\n')}\n`);
    await prepareDokuProfile(
      context,
      profile({
        workspaceViewMode: 'split',
        defaultMarkdownAppPrompt: { dismissed: true, shown: true },
        assistants: { vaults: [{ rootPath: vaultDir, access: 'write' }] },
      }),
    );
    const { app, page } = await launchDokuApp(context, note);
    try {
      await expect(page.getByTestId('vault-index-status')).toHaveText('Index up to date');
      const section = await openSection(page);
      await section.getByText('Connect an assistant').click();
      await section.getByRole('radio', { name: 'Others' }).click();
      const launch = JSON.parse(await section.getByLabel('Configuration to copy').innerText()).mcpServers['doku-vault-small'];
      await page.keyboard.press('Escape');
      server = startAssistantServer(launch);
      const text = () => fs.readFile(note, 'utf-8');
      // With nothing selected, copy takes the whole line of the caret.
      const caretLine = async () => {
        await page.keyboard.press('Control+C');
        return (await app.evaluate(({ clipboard }) => clipboard.readText())).replace(/\r?\n$/, '');
      };
      const editor = page.locator('.workspace__editor-pane--write .monaco-editor');
      await editor.locator('.view-lines').click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('End');
      expect(await caretLine()).toBe('Line 60');

      // Nothing unsaved: the text of the assistant shows, and the caret keeps its line.
      await server.call('set_property', { path: 'Shared.md', key: 'mood', value: 'calm' });
      await server.call('append_to_note', { path: 'Shared.md', text: 'Added while you read' });
      await expect(page.locator('.markdown-preview').getByText('Added while you read')).toBeVisible();
      expect(await caretLine()).toBe('Line 60');

      // Typing, with the assistant writing before the autosave: both stay.
      await page.keyboard.type(' typed by the person');
      await server.call('append_to_note', { path: 'Shared.md', text: 'Added while you type' });
      await page.keyboard.type(', and more', { delay: 30 });
      await expect.poll(text).toContain('Line 60 typed by the person, and more\nAdded while you read\nAdded while you type\n');
      expect(await text()).toMatch(/^---\nmood: calm\n---\n# Shared\n\nLine 1\n/);
      await expect(page.locator('.markdown-preview').getByText('Added while you type')).toBeVisible();
      expect(await caretLine()).toBe('Line 60 typed by the person, and more');
      await expect(page.getByText('This note also changed outside the editor')).toHaveCount(0);

      // The same line changed by both: the text of the person stays, the other is in the history.
      await page.keyboard.type('!');
      await fs.writeFile(note, (await text()).replace('Line 60 typed by the person, and more', 'Line 60 rewritten elsewhere'));
      await expect(page.getByText('This note also changed outside the editor')).toBeVisible();
      await expect.poll(text).toContain('Line 60 typed by the person, and more!\n');
      const kept = await page.evaluate(async () => {
        const { versions } = await window.doku.vault.historyList('Shared.md');
        return Promise.all(versions.map(async ({ id }) => (await window.doku.vault.historyRead({ path: 'Shared.md', ref: { source: 'snapshot', id } })).content));
      });
      expect(kept.some((version) => version.includes('Line 60 rewritten elsewhere'))).toBe(true);
    } finally {
      await closeDokuApp(app);
    }
  });

  test('keeps a long note whole when saves follow each other while it is being typed', async () => {
    test.setTimeout(90_000);
    const note = join(vaultDir, 'Long.md');
    const long = `# Long\n\n${Array.from({ length: 4000 }, (_, index) => `Line ${index + 1} of a note long enough to take time to write.`).join('\n')}\n`;
    await fs.writeFile(note, long);
    await prepareDokuProfile(context, profile({ defaultMarkdownAppPrompt: { shown: true, dismissed: true } }));
    const { app, page } = await launchDokuApp(context, note);
    try {
      await expect(page.getByTestId('vault-index-status')).toHaveText('Index up to date');
      await page.locator('.workspace__editor-pane--write .monaco-editor .view-lines').click();
      await page.keyboard.press('Control+End');
      const typed = [];
      for (let word = 1; word <= 25; word += 1) {
        await page.keyboard.type(`w${word} `);
        typed.push(`w${word} `);
        await page.keyboard.press('Control+S');
        if (word % 5 === 0) await page.keyboard.press('Control+S');
      }
      await expect.poll(() => fs.readFile(note, 'utf-8'), { timeout: 15_000 }).toBe(long + typed.join(''));
      await page.waitForTimeout(1500);
      expect(await fs.readFile(note, 'utf-8')).toBe(long + typed.join(''));
      await expect(page.getByText('changed outside the editor')).toHaveCount(0);
    } finally {
      await closeDokuApp(app);
    }
  });

  test('sends the whole of a long answer even when the assistant has already closed the input', async () => {
    await fs.writeFile(join(vaultDir, 'Long.md'), `${Array.from({ length: 3000 }, (_, index) => `Line ${index} ${'x'.repeat(60)}`).join('\n')}\n`);
    await prepareDokuProfile(context, profile({ assistants: { vaults: [{ rootPath: vaultDir, access: 'read' }] } }));
    const { app, page } = await launchDokuApp(context);
    const section = await openSection(page);
    await section.getByText('Connect an assistant').click();
    await section.getByRole('radio', { name: 'Others' }).click();
    const launch = JSON.parse(await section.getByLabel('Configuration to copy').innerText()).mcpServers['doku-vault-small'];
    await closeDokuApp(app);

    server = startAssistantServer(launch);
    const answer = server.call('read_note', { path: 'Long.md' });
    expect(await server.close()).toBe(0);
    const [body, more] = await answer;
    expect(body.length).toBeGreaterThan(90_000);
    expect(more).toMatch(/^Lines 1-\d+ of 3001\. Continue with startLine \d+\.$/);
  });

  test('answers with Doku closed, also to assistants that open with initialize, and ends with them', async () => {
    await prepareDokuProfile(context, profile({ assistants: { vaults: [{ rootPath: vaultDir, access: 'write' }] } }));
    const { app, page } = await launchDokuApp(context);
    const section = await openSection(page);
    await section.getByText('Connect an assistant').click();
    await section.getByRole('radio', { name: 'Others' }).click();
    const launch = JSON.parse(await section.getByLabel('Configuration to copy').innerText()).mcpServers['doku-vault-small'];
    await closeDokuApp(app);

    server = startAssistantServer(launch);
    const opened = await server.legacy('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'old', version: '1' } });
    expect(opened.result).toMatchObject({ protocolVersion: '2025-06-18', serverInfo: { name: 'doku' } });
    const { result } = await server.legacy('tools/call', { name: 'search_notes', arguments: { query: 'vault' } });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.content[0].text).length).toBeGreaterThan(0);

    const before = await fs.readFile(join(vaultDir, 'README.md'), 'utf-8');
    await server.call('append_to_note', { path: 'README.md', text: 'One more line.' });
    expect(await fs.readFile(join(vaultDir, 'README.md'), 'utf-8')).toBe(`${before}${before.endsWith('\n') ? '' : '\n'}One more line.\n`);
    expect(await server.close()).toBe(0);
    expect(server.strangers).toEqual([]);
  });

  for (const theme of ['light', 'dark']) {
    test(`the section reads well and never scrolls sideways (${theme}, German, narrow)`, async () => {
      await prepareDokuProfile(context, profile({ language: 'de', theme, assistants: { vaults: [{ rootPath: vaultDir, access: 'write' }] } }));
      const { app, page } = await launchDokuApp(context, undefined, { readyLabel: 'Geöffnete Dokumente' });
      try {
        await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(760, 760));
        const section = await openSection(page, 'Mehr', 'Einstellungen');
        await section.getByText('Assistenten verbinden').click();
        await expect(section.getByLabel('Konfiguration zum Kopieren')).toBeVisible();
        const found = await section.evaluate((root) => {
          const rgb = (value) => {
            const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
            canvas.fillStyle = value;
            canvas.fillRect(0, 0, 1, 1);
            return [...canvas.getImageData(0, 0, 1, 1).data];
          };
          const luminance = ([r, g, b]) =>
            [r, g, b].map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
          const backdrop = (node) => {
            for (let el = node; el; el = el.parentElement) {
              const color = rgb(getComputedStyle(el).backgroundColor);
              if (color[3] === 255) return color;
            }
            return [255, 255, 255];
          };
          const low = [];
          for (const el of root.querySelectorAll('legend, p, span, summary, pre, button')) {
            if (!el.textContent.trim()) continue;
            const [a, b] = [luminance(rgb(getComputedStyle(el).color)), luminance(backdrop(el))];
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            if (ratio < 4.5) low.push(`${el.className || el.tagName}: ${ratio.toFixed(2)}`);
          }
          const wide = [root, ...root.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline').map((el) => el.className || el.tagName);
          return { low, wide };
        });
        expect(found.low).toEqual([]);
        expect(found.wide).toEqual([]);
        if (process.env.DOKU_E2E_SHOTS) await section.screenshot({ path: join(process.env.DOKU_E2E_SHOTS, `assistenti-${theme}.png`) });
      } finally {
        await closeDokuApp(app);
      }
    });
  }
});
