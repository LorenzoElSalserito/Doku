import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useI18n } from '../../i18n/I18nProvider.js';

/**
 * The language new daily notes and folder notes fill their templates in,
 * sent with `vault.openJournal` and `vault.createEntry`; undefined while
 * templates are off, so the vault copies the journal template as it is and
 * leaves new notes empty.
 */
export function useTemplateLocale(): string | undefined {
  const { language } = useI18n();
  return useFeatureFlag('templates') ? language : undefined;
}
