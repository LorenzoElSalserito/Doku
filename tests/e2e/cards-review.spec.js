const { join } = require('node:path');
const fs = require('node:fs/promises');
const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Flashcards: blocks tagged #card are counted in the vault panel, a review
 * session shows each front (cloze deletions hidden), then the answer and
 * the four grades; answers go to .doku/cards.json and each card gets a
 * block id in its note. A {{cards …}} macro reviews only the cards of its
 * query.
 */

const CARDS = {
  'Cards.md': '# Cards\n\n- What pumps blood? #card\n  - The heart\n- The heart has {{cloze four}} chambers #card\n',
  'Geo/France.md': '- Capital of France? #card #geo\n  - Paris\n',
  'Deck.md': '# Deck\n\nOnly France:\n\n{{cards (page [[France]])}}\n',
};

async function prepareCardsVault(context) {
  const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
  for (const [path, content] of Object.entries(CARDS)) {
    await fs.mkdir(join(vault.vaultDir, ...path.split('/').slice(0, -1)), { recursive: true });
    await vault.write(path, content);
  }
  return vault;
}

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });

test.describe('flashcards', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('a session from the vault panel reviews every card and saves the progress', async () => {
    const vault = await prepareCardsVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const section = leftPanel(page).getByRole('region', { name: 'Cards' });
      await expect(section.getByText('Due: 3 · new: 3 · all: 3')).toBeVisible();
      await expect(section.getByRole('button', { name: 'Review #geo' })).toContainText('#geo: 1 due of 1');

      await section.getByRole('button', { name: 'Review', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Flashcards' });
      const review = dialog.getByTestId('card-review');
      await expect(review.getByText('Card 1 of 3')).toBeVisible();
      await expect(review).toContainText('What pumps blood?');
      await expect(review).not.toContainText('The heart');
      await page.keyboard.press('Space');
      await expect(review).toContainText('The heart');
      await expect(review.getByRole('button', { name: 'Good, Next review in days: 1' })).toBeVisible();
      await page.keyboard.press('3');

      await expect(review.getByText('Card 2 of 3')).toBeVisible();
      await expect(review).not.toContainText('four');
      await review.getByRole('button', { name: 'Show answer' }).click();
      await expect(review.locator('mark.markdown-preview__cloze')).toHaveText('four');
      await review.getByRole('button', { name: /^Easy/ }).click();

      await expect(review.getByText('Card 3 of 3')).toBeVisible();
      await page.keyboard.press('Space');
      await page.keyboard.press('1');
      await expect(review.getByText('Session done')).toBeVisible();
      await expect(review.getByText('Cards reviewed: 3')).toBeVisible();
      await expect(review.getByText('Forgot 1 · hard 0 · good 1 · easy 1')).toBeVisible();
      await review.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();

      // Nothing is due any more; each card has its block id, the progress is outside the notes.
      await expect(section.getByText('Due: 0 · new: 0 · all: 3')).toBeVisible();
      const cardsNote = await vault.read('Cards.md');
      expect(cardsNote).toMatch(/^- What pumps blood\? #card \^[a-z0-9]{8}\n {2}- The heart\n- The heart has \{\{cloze four\}\} chambers #card \^[a-z0-9]{8}\n$/m);
      expect(await vault.read('Geo/France.md')).toMatch(/^- Capital of France\? #card #geo \^[a-z0-9]{8}\n/);
      const state = JSON.parse(await fs.readFile(join(vault.vaultDir, '.doku', 'cards.json'), 'utf-8'));
      expect(Object.values(state.cards).map((card) => card.repetitions).sort()).toEqual([0, 1, 1]);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a {{cards}} macro in the preview reviews only its cards', async () => {
    const vault = await prepareCardsVault(context);
    const run = await launchDokuApp(context, vault.notePath('Deck.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const macro = page.locator('.markdown-preview').first().getByTestId('cards-macro');
      await expect(macro).toContainText('Cards: 1 to review out of 1');
      await macro.getByRole('button', { name: 'Review these cards' }).click();
      const review = page.getByRole('dialog', { name: 'Flashcards' }).getByTestId('card-review');
      await expect(review.getByText('Card 1 of 1')).toBeVisible();
      await expect(review).toContainText('Capital of France?');
      await page.keyboard.press('Space');
      await expect(review).toContainText('Paris');
      await page.keyboard.press('4');
      await expect(review.getByText('Cards reviewed: 1')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(macro).toContainText('Cards: 0 to review out of 1');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
