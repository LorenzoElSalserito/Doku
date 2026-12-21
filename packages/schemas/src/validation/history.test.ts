import { describe, expect, it } from 'vitest';
import { HistoryEnableSchema, TrashIdSchema, TrashPurgeRequestSchema } from './history';
import { MAX_NEW_NOTE_LENGTH, VaultCreateEntryRequestSchema, VaultSettingsSchema } from './vault';

describe('history and trash requests', () => {
  it('creates a note from an old version as long as any note', () => {
    const request = { parent: 'Notes', name: 'Plan (version).md', kind: 'markdown', content: 'x'.repeat(300_000) };
    expect(VaultCreateEntryRequestSchema.safeParse(request).success).toBe(true);
    expect(VaultCreateEntryRequestSchema.safeParse({ ...request, content: 'x'.repeat(MAX_NEW_NOTE_LENGTH + 1) }).success).toBe(false);
  });

  it('turns the automatic commit off unless asked, and keeps the allowed vaults in the settings', () => {
    expect(HistoryEnableSchema.parse({ enabled: true })).toEqual({ enabled: true, autoCommit: false, root: null });
    expect(VaultSettingsSchema.parse({}).autoCommit).toEqual([]);
    expect(VaultSettingsSchema.safeParse({ autoCommit: [''] }).success).toBe(false);
  });

  it('takes only trash ids it made', () => {
    expect(TrashIdSchema.safeParse('1765000000000-0a1b2c3d').success).toBe(true);
    for (const id of ['../../etc', '1765000000000-0A1B2C3D', '1-0a1b2c3d']) expect(TrashIdSchema.safeParse(id).success).toBe(false);
    expect(TrashPurgeRequestSchema.parse(null)).toBeNull();
  });
});
