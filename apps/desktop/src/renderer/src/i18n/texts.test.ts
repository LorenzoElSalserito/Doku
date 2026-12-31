import { describe, expect, it } from 'vitest';
import { countsText, countText } from './countText.js';
import { de } from './dictionaries/de.js';
import { en } from './dictionaries/en.js';
import { es } from './dictionaries/es.js';
import { fr } from './dictionaries/fr.js';
import { it as italian } from './dictionaries/it.js';
import { pt } from './dictionaries/pt.js';

/** Every text of a dictionary, without the code and the placeholders it quotes. */
function texts(value: unknown): string[] {
  if (typeof value === 'string') return [value.replace(/`[^`]*`|\{\{\w+\}\}/g, '')];
  if (value && typeof value === 'object') return Object.values(value).flatMap(texts);
  return [];
}

describe('texts with a number', () => {
  it('use the singular where the language does', () => {
    expect(countText('{{count}} open task', '{{count}} open tasks', 1, 'en')).toBe('1 open task');
    expect(countText('{{count}} open task', '{{count}} open tasks', 0, 'en')).toBe('0 open tasks');
    expect(countText('{{count}} tâche ouverte', '{{count}} tâches ouvertes', 0, 'fr')).toBe('0 tâche ouverte');
    expect(countText('{{count}} Notiz', '{{count}} Notizen', 1200, 'de')).toBe('1.200 Notizen');
  });

  it('agree with every number they hold', () => {
    expect(countsText(en.importer.done, { notes: 1, attachments: 0 }, 'en')).toBe('Imported 1 note and 0 other files.');
    expect(countsText(italian.importer.done, { notes: 1, attachments: 1 }, 'it')).toBe('Importata 1 nota e 1 altro file.');
    expect(countsText(fr.vaultExport.doneSite, { pages: 0, files: 2 }, 'fr')).toBe('Site prêt : 0 page et 2 fichiers.');
    expect(countsText(de.vaultExport.doneMarkdown, { pages: 1200, files: 1 }, 'de')).toBe('Export fertig: 1.200 Notizen und 1 weitere Datei.');
    expect(countsText('{{name}}: {{nodes}} {{nodes:card|cards}}', { nodes: 1 }, 'en')).toBe('{{name}}: 1 card');
  });
});

describe('one word for one thing', () => {
  it.each([
    ['French', fr],
    ['Spanish', es],
    ['Portuguese', pt],
  ])('%s translates "vault" everywhere', (_name, dictionary) => {
    expect(texts(dictionary).filter((text) => /\bvaults?\b/i.test(text))).toEqual([]);
  });

  it('French and Portuguese say "tag"', () => {
    expect(texts(fr).filter((text) => /étiquette/i.test(text))).toEqual([]);
    expect(texts(pt).filter((text) => /etiqueta(?! da ligação)/i.test(text))).toEqual([]);
  });

  it('Portuguese keeps to the European forms', () => {
    const brazilian = /(?<!\p{L})(arquivos|salvar|salv[ao]s?|você|excluir|seç(ão|ões)|(carreg|prepar|import|export|grav)ando|continua \p{L}+ndo|abas?|pressione|em uma?|tanto .{1,30} quanto|pegue|precisam? \p{L}+r)(?!\p{L})/iu;
    expect(texts(pt).filter((text) => brazilian.test(text))).toEqual([]);
  });

  it('writes the accents', () => {
    const missing: Record<string, RegExp> = {
      de: /(?<!\p{L})(fur|uber|Oberflache|gewahlt\p{L}*|andern|Anderung\p{L}*)(?!\p{L})/u,
      es: /(?<!\p{L})(\p{L}+cion|codigo|tipografia|area)(?!\p{L})/iu,
      fr: /(?<!\p{L})(selectionnee?|redemarrez|apercu|accessibilite|ecriture)(?!\p{L})/iu,
      pt: /(?<!\p{L})(\p{L}+(cao|coes)|nao|codigo|area|acessivel|versatil)(?!\p{L})/iu,
    };
    const prose = (value: unknown) => texts(value).filter((text) => !text.includes('](#'));
    expect(prose(de).filter((text) => missing.de!.test(text))).toEqual([]);
    expect(prose(es).filter((text) => missing.es!.test(text))).toEqual([]);
    expect(prose(fr).filter((text) => missing.fr!.test(text))).toEqual([]);
    expect(prose(pt).filter((text) => missing.pt!.test(text))).toEqual([]);
  });
});
