import { describe, expect, it } from 'vitest';
import { frontmatterValues, renderTemplate, type TemplateContext } from './index';

const context = (properties: Record<string, unknown> = {}): TemplateContext => ({
  title: 'Note',
  now: new Date(2026, 11, 18, 9, 30),
  vault: 'Vault',
  folder: '',
  selection: '',
  properties,
  locale: 'en',
  uuid: () => 'id',
});

describe('names an object lends from its prototype', () => {
  it('leaves {{constructor}} and {{toString}} as written', () => {
    expect(renderTemplate('{{constructor}} {{toString}} {{__proto__}}', context()).text).toBe(
      '{{constructor}} {{toString}} {{__proto__}}',
    );
  });

  it('reads {{prop:constructor}} as a missing property', () => {
    expect(renderTemplate('[{{prop:constructor}}]', context(frontmatterValues('# No front matter\n'))).text).toBe('[]');
    expect(renderTemplate('[{{prop:constructor}}]', context(frontmatterValues('---\nconstructor: yes\n---\n'))).text).toBe('[yes]');
  });
});
