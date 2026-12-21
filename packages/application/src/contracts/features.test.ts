import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@doku/schemas';
import { RELEASED_FEATURE_FLAGS, applyFeatureReleases } from './features.js';
import { vaultErrorCodeOf } from './vault.js';

describe('feature releases', () => {
  it('ships the vault, links, search, properties, outline, journal, queries, templates, graph, cards, canvas, pdf, history, scripts and import flags, in that order', () => {
    expect(RELEASED_FEATURE_FLAGS).toEqual(['vault', 'links', 'search', 'properties', 'outline', 'journal', 'queries', 'templates', 'graph', 'cards', 'canvas', 'pdf', 'history', 'scripts', 'import']);
  });

  it('turns a released flag on once and records it', () => {
    const next = applyFeatureReleases(DEFAULT_SETTINGS);
    expect(next?.features.vault).toBe(true);
    expect(next?.features.links).toBe(true);
    expect(next?.features.search).toBe(true);
    expect(next?.features.properties).toBe(true);
    expect(next?.features.outline).toBe(true);
    expect(next?.features.journal).toBe(true);
    expect(next?.features.queries).toBe(true);
    expect(next?.features.templates).toBe(true);
    expect(next?.features.graph).toBe(true);
    expect(next?.features.cards).toBe(true);
    expect(next?.features.canvas).toBe(true);
    expect(next?.features.pdf).toBe(true);
    expect(next?.features.history).toBe(true);
    expect(next?.features.scripts).toBe(true);
    expect(next?.features.import).toBe(true);
    expect(next?.featureReleasesApplied).toEqual(['vault', 'links', 'search', 'properties', 'outline', 'journal', 'queries', 'templates', 'graph', 'cards', 'canvas', 'pdf', 'history', 'scripts', 'import']);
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
    expect(next?.features.search).toBe(true);
    expect(next?.featureReleasesApplied).toEqual(['vault', 'links', 'search', 'properties', 'outline', 'journal', 'queries', 'templates', 'graph', 'cards', 'canvas', 'pdf', 'history', 'scripts', 'import']);
  });

  it('never overrides a user who later turned the flag off', () => {
    const userChoice = {
      ...DEFAULT_SETTINGS,
      features: {
        ...DEFAULT_SETTINGS.features,
        vault: false,
        links: false,
        search: false,
        properties: false,
        outline: false,
        journal: false,
        queries: false,
        templates: false,
        graph: false,
        cards: false,
        canvas: false,
        pdf: false,
        history: false,
        scripts: false,
        import: false,
      },
      featureReleasesApplied: [
        'vault' as const,
        'links' as const,
        'search' as const,
        'properties' as const,
        'outline' as const,
        'journal' as const,
        'queries' as const,
        'templates' as const,
        'graph' as const,
        'cards' as const,
        'canvas' as const,
        'pdf' as const,
        'history' as const,
        'scripts' as const,
        'import' as const,
      ],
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
