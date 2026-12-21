const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp, readSettings } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const fs = require('node:fs/promises');
const { join } = require('node:path');

/**
 * Vault scripts: a .js file of .doku/scripts runs only once allowed on this
 * computer, inside the sandbox; its commands show in the palette, its writes
 * ask first, it hears of saves, and a script that runs too long is stopped
 * without stopping the others.
 */

const DIGEST = `// Collects the open tasks in one note.
doku.commands.register('tasks-digest', 'Collect open tasks', () => {
  const result = doku.index.query('(task TODO)');
  const count = result.ok ? result.rows.length : -1;
  doku.notes.write('Open tasks.md', '# Open tasks\\n\\n' + count + ' found\\n');
  doku.ui.notify('tasks collected');
});
doku.commands.register('ask-name', 'Say hello', () => {
  const name = doku.ui.prompt('Your name');
  if (name) doku.ui.notify('hello ' + name);
});
doku.events.on('note:saved', ({ path, auto }) => {
  if (!auto) doku.ui.notify('saved ' + path);
});
`;

const LOOP = `// Never ends.
doku.commands.register('spin', 'Spin forever', () => { for (;;) {} });
`;

async function runCommand(page, query, name) {
  await page.keyboard.press('Control+K');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await palette.getByRole('combobox').fill(query);
  await expect(palette.getByRole('option', { selected: true })).toContainText(name);
  await page.keyboard.press('Enter');
  await expect(palette).toBeHidden();
}

async function openScripts(page) {
  await runCommand(page, 'manage scripts', 'Manage scripts…');
  const dialog = page.getByRole('dialog', { name: 'Scripts' });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe('vault scripts', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('allows a script, runs its command after asking, tells it of saves and waits for a changed text', async () => {
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, scripts: true },
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(join(vault.vaultDir, '.doku', 'scripts'), { recursive: true });
    await vault.write('.doku/scripts/digest.js', DIGEST);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);

      let dialog = await openScripts(page);
      const row = dialog.getByRole('list', { name: 'Scripts of the vault' }).getByRole('listitem').filter({ hasText: 'digest.js' });
      await expect(row).toContainText('Collects the open tasks in one note.');
      await expect(row).toContainText('Not allowed');
      await row.getByRole('switch', { name: 'Allow digest.js on this computer' }).click();
      await expect(row.getByRole('switch', { name: 'Allow digest.js on this computer' })).toBeChecked();
      await expect(row).toContainText('Running');
      await expect(row).toContainText('Commands: Collect open tasks, Say hello');
      await dialog.getByRole('button', { name: 'Close' }).last().click();
      await expect(dialog).toBeHidden();

      // The yes is for this computer, this vault and this text.
      const consent = (await readSettings(context)).vault.scripts;
      expect(consent).toEqual([{ root: expect.any(String), file: 'digest.js', hash: expect.stringMatching(/^[0-9a-f]{64}$/), writes: 'ask' }]);

      await runCommand(page, 'collect open tasks', 'Collect open tasks');
      const ask = page.getByRole('dialog', { name: 'Let a script write?' });
      await expect(ask).toContainText('digest.js wants to create the note Open tasks.md.');
      await ask.getByRole('button', { name: 'Allow', exact: true }).click();
      await expect.poll(() => vault.read('Open tasks.md').catch(() => '')).toMatch(/^# Open tasks\n\n\d+ found\n$/);
      await expect(page.getByRole('status').filter({ hasText: 'digest.js: tasks collected' })).toBeVisible();

      await runCommand(page, 'say hello', 'Say hello');
      const prompt = page.getByRole('dialog', { name: 'digest.js asks' });
      await prompt.getByLabel('Your name').fill('Ada');
      await prompt.getByRole('button', { name: 'OK' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'digest.js: hello Ada' })).toBeVisible();

      // A save made with Save reaches the script.
      const editor = page.locator('.monaco-editor').first();
      await editor.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.type(' Saved by hand.');
      await page.keyboard.press('Control+S');
      await expect(page.getByRole('status').filter({ hasText: 'digest.js: saved Home.md' })).toBeVisible();

      dialog = await openScripts(page);
      await expect(dialog.getByRole('button', { name: /digest\.js wrote Open tasks\.md/ })).toBeVisible();
      await dialog.getByRole('button', { name: 'Close' }).last().click();

      // A new text waits for a new yes.
      await vault.write('.doku/scripts/digest.js', DIGEST.replace('tasks collected', 'tasks gathered'));
      dialog = await openScripts(page);
      await expect(row).toContainText('Changed');
      await row.getByRole('button', { name: 'Allow this version' }).click();
      await expect(row).toContainText('Running');
      await dialog.getByRole('button', { name: 'Close' }).last().click();
      await runCommand(page, 'collect open tasks', 'Collect open tasks');
      await page.getByRole('dialog', { name: 'Let a script write?' }).getByRole('button', { name: 'Allow', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'digest.js: tasks gathered' })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('stops a script that runs too long and keeps the others running', async () => {
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, scripts: true },
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(join(vault.vaultDir, '.doku', 'scripts'), { recursive: true });
    await vault.write('.doku/scripts/digest.js', DIGEST);
    await vault.write('.doku/scripts/loop.js', LOOP);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      let dialog = await openScripts(page);
      await dialog.getByRole('switch', { name: 'Allow digest.js on this computer' }).click();
      await expect(dialog.getByRole('switch', { name: 'Allow digest.js on this computer' })).toBeChecked();
      await dialog.getByRole('switch', { name: 'Allow loop.js on this computer' }).click();
      await expect(dialog.getByRole('switch', { name: 'Allow loop.js on this computer' })).toBeChecked();
      const loop = dialog.getByRole('list', { name: 'Scripts of the vault' }).getByRole('listitem').filter({ hasText: 'loop.js' });
      await expect(loop).toContainText('Running');
      // Its writes need no question from now on.
      const digest = dialog.getByRole('list', { name: 'Scripts of the vault' }).getByRole('listitem').filter({ hasText: 'digest.js' });
      await digest.getByRole('radio', { name: 'Without asking' }).click();
      await dialog.getByRole('button', { name: 'Close' }).last().click();

      await runCommand(page, 'spin forever', 'Spin forever');
      await expect(page.getByRole('status').filter({ hasText: 'loop.js ran into a problem: It ran longer than 2 seconds and was stopped.' })).toBeVisible({ timeout: 10_000 });

      await runCommand(page, 'collect open tasks', 'Collect open tasks');
      await expect.poll(() => vault.read('Open tasks.md').catch(() => '')).toContain('# Open tasks');
      await expect(page.getByRole('dialog', { name: 'Let a script write?' })).toBeHidden();

      dialog = await openScripts(page);
      // The run was stopped; the script stays loaded for its next command.
      await expect(loop).toContainText('Running');
      await expect(loop).toContainText('It ran longer than 2 seconds and was stopped.');
      await expect(digest).toContainText('Running');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
