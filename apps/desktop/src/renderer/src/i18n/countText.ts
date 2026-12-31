import type { LanguageCode } from './keys.js';

/** A text with a number in it: the singular where the language uses it, the plural elsewhere. */
export function countText(one: string, other: string, count: number, language: LanguageCode): string {
  const singular = new Intl.PluralRules(language).select(count) === 'one';
  return (singular ? one : other).replace('{{count}}', new Intl.NumberFormat(language).format(count));
}

/** A text with more than one number: in "{{notes}} {{notes:note|notes}}" the second part is the word that goes with the number. */
export function countsText(template: string, counts: Record<string, number>, language: LanguageCode): string {
  const rules = new Intl.PluralRules(language);
  const number = new Intl.NumberFormat(language);
  return template.replace(/\{\{(\w+)(?::([^|}]*)\|([^}]*))?\}\}/g, (match, key: string, one?: string, other?: string) => {
    const count = counts[key];
    if (count === undefined) return match;
    if (one === undefined || other === undefined) return number.format(count);
    return rules.select(count) === 'one' ? one : other;
  });
}
