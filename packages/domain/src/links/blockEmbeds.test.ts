import { describe, expect, it } from 'vitest';
import { createLinkCatalog, planLinkRewrites, resolveLink } from './index';

const diary = { path: 'Diary.md' };

describe('a block embedded with {{embed ((id))}}', () => {
  const embed = { kind: 'embed' as const, target: 'goal', blockId: 'goal' };

  it('goes to the note that holds the block', () => {
    const catalog = createLinkCatalog([diary, { path: 'Plan.md', blockIds: ['goal'] }]);
    expect(resolveLink(embed, 'Diary.md', catalog)).toEqual({ status: 'resolved', path: 'Plan.md' });
    expect(resolveLink(embed, 'Diary.md', createLinkCatalog([diary]))).toEqual({ status: 'missing' });
  });

  it('leaves embeds of notes as they were, a missing one included', () => {
    const catalog = createLinkCatalog([diary, { path: 'idea.md' }, { path: 'Plan.md', blockIds: ['idea', 'gone'] }]);
    const idea = { kind: 'embed' as const, target: 'idea', blockId: 'idea' };
    expect(resolveLink(idea, 'Diary.md', catalog)).toEqual({ status: 'resolved', path: 'idea.md' });
    expect(resolveLink({ kind: 'embed', target: 'gone', blockId: null }, 'Diary.md', catalog)).toEqual({ status: 'missing' });
  });

  it('is not rewritten when its note moves', () => {
    const edits = planLinkRewrites({
      source: '{{embed ((goal))}}\n',
      sourcePath: 'Diary.md',
      sourcePathAfter: 'Diary.md',
      moves: new Map([['Plan.md', 'Done/Plan 2.md']]),
      before: createLinkCatalog([diary, { path: 'Plan.md', blockIds: ['goal'] }]),
      after: createLinkCatalog([diary, { path: 'Done/Plan 2.md' }]),
    });
    expect(edits).toEqual([]);
  });
});
