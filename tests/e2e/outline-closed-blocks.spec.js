const { promises: fs } = require('node:fs');
const { dirname } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
  openMarkdownFileInRunningApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/** Blocks written `collapsed:: true`: closed in their own note, whichever note was in the editor before. */
const NOTES = {
  '2026-12-15': ['- Alfa', '  collapsed:: true', '  - Alfa uno', '- Beta', '  - Beta uno', ''],
  '2026-12-16': ['- Gamma', '  - Gamma uno', '- Delta', '  collapsed:: true', '  - Delta uno', ''],
  '2026-12-17': ['- Riunione', '  - Agenda', '  - Note', '- Spesa', ''],
};
const VISIBLE = {
  '2026-12-15': ['- Alfa', '- Beta', '  - Beta uno'],
  '2026-12-16': ['- Gamma', '  - Gamma uno', '- Delta'],
  '2026-12-17': ['- Riunione', '  - Agenda', '  - Note', '- Spesa'],
};

/** The editor's lines in visual order (hidden lines are not rendered). */
const editorLines = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.monaco-editor .view-line')]
      .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
      .map((line) => line.textContent.replace(/\u00a0/g, ' ').trimEnd())
      .filter(Boolean),
  );

test('blocks written as closed are closed in their own note, and only there', async () => {
  const context = createDokuE2EContext();
  let run;
  try {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      features: { vault: true, links: true, search: true, properties: true, outline: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const path = (day) => vault.notePath(`journals/${day}.md`);
    for (const [day, lines] of Object.entries(NOTES)) {
      await fs.mkdir(dirname(path(day)), { recursive: true });
      await fs.writeFile(path(day), lines.join('\n'), 'utf-8');
    }
    const [first, second, third] = Object.keys(NOTES);
    run = await launchDokuApp(context, path(first));
    const { page } = run;
    await waitForIndex(page);
    // Folding follows the text by a moment: what is on screen has to stay so.
    const shows = async (day) => {
      await expect.poll(() => editorLines(page)).toEqual(VISIBLE[day]);
      await page.waitForTimeout(600);
      expect(await editorLines(page)).toEqual(VISIBLE[day]);
    };
    await shows(first);
    await openMarkdownFileInRunningApp(context, path(second));
    await shows(second);
    await openMarkdownFileInRunningApp(context, path(third));
    await shows(third);
    await page.keyboard.press('Control+Shift+Tab');
    await shows(second);
    await page.keyboard.press('Control+Shift+Tab');
    await shows(first);
    for (const [day, lines] of Object.entries(NOTES)) expect(await fs.readFile(path(day), 'utf-8')).toBe(lines.join('\n'));
  } finally {
    if (run) await closeDokuApp(run.app);
    await cleanupDokuE2EContext(context);
  }
});

test('a closed block opened by hand stays open, with the caret in it, whichever way its note comes back', async () => {
  const context = createDokuE2EContext();
  let run;
  try {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      features: { vault: true, links: true, search: true, properties: true, outline: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Elenco.md', '---\ndoku-mode: outline\n---\n\n- Alfa\n  collapsed:: true\n  - Alfa uno\n- Vedi [[Elenco]]\n');
    run = await launchDokuApp(context, vault.notePath('Elenco.md'));
    const { page } = run;
    await waitForIndex(page);
    const editor = page.locator('.workspace__editor-pane--write .monaco-editor');
    const line = (text) => editor.locator('.view-line').filter({ hasText: text });
    const type = async (text) => {
      await editor.locator('.native-edit-context, textarea.inputarea').first().focus();
      await page.keyboard.type(text);
    };
    const saved = (name, text) => expect.poll(() => vault.read(name)).toContain(text);

    await expect(line('Alfa uno')).toHaveCount(0);
    await line('- Alfa').click();
    await page.keyboard.press('Control+ArrowDown');
    await line('Alfa uno').click();
    await page.keyboard.press('End');
    await type(' prima');
    await saved('Elenco.md', '  - Alfa uno prima\n');

    await openMarkdownFileInRunningApp(context, vault.notePath('Home.md'));
    await expect(line('Alfa')).toHaveCount(0);
    await page.keyboard.press('Control+Shift+Tab');
    await expect(line('Alfa uno prima')).toBeVisible();
    await page.waitForTimeout(600);
    await type(' poi');
    await saved('Elenco.md', '  - Alfa uno prima poi\n');

    await page.getByRole('radio', { name: 'Preview' }).click();
    await expect(editor).toHaveCount(0);
    await page.getByRole('radio', { name: 'Write' }).click();
    await expect(line('Alfa uno prima poi')).toBeVisible();
    await page.waitForTimeout(600);
    await type(' ancora');
    await saved('Elenco.md', '  - Alfa uno prima poi ancora\n');

    await page.getByRole('button', { name: 'File', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Rename or move…' }).click();
    const dialog = page.getByRole('dialog', { name: 'Rename or move note' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill('Lista');
    await dialog.getByRole('button', { name: 'Rename and update' }).click();
    await expect(dialog).toHaveCount(0);
    await saved('Lista.md', '- Vedi [[Lista]]');
    await page.waitForTimeout(600);
    await type(' sempre');
    await saved('Lista.md', '  - Alfa uno prima poi ancora sempre\n');
  } finally {
    if (run) await closeDokuApp(run.app);
    await cleanupDokuE2EContext(context);
  }
});
