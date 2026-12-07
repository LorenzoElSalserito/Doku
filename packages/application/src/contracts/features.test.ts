import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@doku/schemas';
import { RELEASED_FEATURE_FLAGS, applyFeatureReleases } from './features.js';
import { vaultErrorCodeOf } from './vault.js';

describe('feature releases', () => {
  it('ships the vault flag with Sprint K1 and the links flag with Sprint K2', () => {
    expect(RELEASED_FEATURE_FLAGS).toEqual(['vault', 'links']);
  });

  it('turns a released flag on once and records it', () => {
    const next = applyFeatureReleases(DEFAULT_SETTINGS);
    expect(next?.features.vault).toBe(true);
    expect(next?.features.links).toBe(true);
    expect(next?.featureReleasesApplied).toEqual(['vault', 'links']);
    expect(next?.features.search).toBe(false);
  });

  it('applies only the releases a profile has not seen yet', () => {
    const k1Profile = {
      ...DEFAULT_SETTINGS,
      features: { ...DEFAULT_SETTINGS.features, vault: false },
      featureReleasesApplied: ['vault' as const],
    };
    const next = applyFeatureReleases(k1Profile);
    expect(next?.features.vault).toBe(false);
    expect(next?.features.links).toBe(true);
    expect(next?.featureReleasesApplied).toEqual(['vault', 'links']);
  });

  it('never overrides a user who later turned the flag off', () => {
    const userChoice = {
      ...DEFAULT_SETTINGS,
      features: { ...DEFAULT_SETTINGS.features, vault: false, links: false },
      featureReleasesApplied: ['vault' as const, 'links' as const],
    };
    expect(applyFeatureReleases(userChoice)).toBeNull();
  });
});

describe('vault error codes across IPC', () => {
  it('reads the code behind the Electron "Error invoking remote method" prefix', () => {
    const error = new Error("Error invoking remote method 'vault:open': Error: not-a-directory");
    expect(vaultErrorCodeOf(error)).toBe('not-a-directory');
    expect(vaultErrorCodeOf(new Error('boom'))).toBe('index-failed');
  });
});
