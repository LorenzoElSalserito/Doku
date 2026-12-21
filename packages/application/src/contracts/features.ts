import {
  DEFAULT_FEATURE_FLAGS,
  FEATURE_FLAG_IDS,
  type FeatureFlagId,
  type FeatureFlags,
} from '@doku/schemas';

export { DEFAULT_FEATURE_FLAGS, FEATURE_FLAG_IDS };
export type { FeatureFlagId, FeatureFlags };

/**
 * Flags whose sprint is closed: offered in Preferences and switched on once
 * by default (PLAN P2.1). An unreleased capability is never exposed to users.
 */
export const RELEASED_FEATURE_FLAGS: readonly FeatureFlagId[] = ['vault', 'links', 'search', 'properties', 'outline', 'journal', 'queries', 'templates', 'graph', 'cards', 'canvas', 'pdf', 'history', 'scripts', 'import'];

/**
 * Switches on, once, every released flag not yet applied to these settings,
 * and records it in `featureReleasesApplied`. Returns null when nothing
 * changes, so a user who later turns a flag off keeps it off.
 */
export function applyFeatureReleases<
  T extends { features: FeatureFlags; featureReleasesApplied: FeatureFlagId[] },
>(settings: T, released: readonly FeatureFlagId[] = RELEASED_FEATURE_FLAGS): T | null {
  const pending = released.filter((id) => !settings.featureReleasesApplied.includes(id));
  if (pending.length === 0) return null;
  const features = { ...settings.features };
  for (const id of pending) features[id] = true;
  return {
    ...settings,
    features,
    featureReleasesApplied: [...settings.featureReleasesApplied, ...pending],
  };
}

/** Whether a v2 capability is on. Missing flags (older settings) count as off. */
export function isFeatureEnabled(
  flags: Partial<FeatureFlags> | undefined,
  id: FeatureFlagId,
): boolean {
  return flags?.[id] === true;
}

/** A new flag set with one capability switched. */
export function withFeature(
  flags: FeatureFlags,
  id: FeatureFlagId,
  enabled: boolean,
): FeatureFlags {
  return { ...flags, [id]: enabled };
}
