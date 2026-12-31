import { useState, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  SegmentedControl,
  Switch,
  quoteFontFamily,
  useConfirm,
  type SegmentedOption,
} from '@doku/ui';
import {
  DOKU_FONT_CATALOG,
  DEFAULT_FEATURE_FLAGS,
  RELEASED_FEATURE_FLAGS,
  buildUnifiedDokuTypography,
  isFeatureEnabled,
  withFeature,
  type AppZoom,
  type DokuFontFamily,
  type FeatureFlagId,
  type Language,
  type Settings,
  type SettingsPatch,
  type ThemePreference,
} from '@doku/application';
import { LANGUAGES } from '../../i18n/keys.js';
import { useDict } from '../../i18n/I18nProvider.js';
import { readyToLeave } from '../../leaving.js';
import { CustomThemeDialog } from './CustomThemeDialog.js';
import { SnippetsField } from './SnippetsField.js';
import { AssistantsField } from './AssistantsField.js';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
  /**
   * Capabilities offered under "Preview features". Defaults to the released
   * ones; the section is hidden while the list is empty.
   */
  previewFeatures?: readonly FeatureFlagId[];
}

function logSettingsDialogEvent(event: string, context?: Record<string, unknown>): void {
  void (
    window.doku.system as {
      logEvent?: (event: string, context?: Record<string, unknown>) => Promise<void>;
    }
  ).logEvent?.(event, context);
}

type AppZoomOption = '75' | '100' | '125' | '150';

const FONT_CATEGORIES = ['sans', 'serif', 'monospace', 'accessibility'] as const;

export function SettingsDialog({
  open,
  onClose,
  settings,
  onUpdate,
  previewFeatures = RELEASED_FEATURE_FLAGS,
}: SettingsDialogProps) {
  const dict = useDict();
  const [customThemeOpen, setCustomThemeOpen] = useState(false);
  const [uninstallPreparing, setUninstallPreparing] = useState(false);
  const [confirm, confirmElement] = useConfirm();
  const [restartNoticeVisible, setRestartNoticeVisible] = useState(false);
  const [currentSection, setCurrentSection] = useState<SettingsSectionId>('general');
  const sectionLabels = dict.settings.sections;
  const vaultEnabled = isFeatureEnabled(settings.features, 'vault');
  const snippetsEnabled = isFeatureEnabled(settings.features, 'templates');
  const assistantsEnabled = vaultEnabled && window.doku.assistants !== undefined;
  const sections: Array<{ id: SettingsSectionId; label: string }> = [
    { id: 'general', label: sectionLabels.general },
    { id: 'appearance', label: sectionLabels.appearance },
    { id: 'files', label: sectionLabels.files },
    ...(vaultEnabled ? [{ id: 'vault' as const, label: dict.settings.vault.title }] : []),
    ...(snippetsEnabled ? [{ id: 'snippets' as const, label: dict.snippets.title }] : []),
    ...(assistantsEnabled ? [{ id: 'assistants' as const, label: dict.assistants.title }] : []),
    ...(previewFeatures.length > 0
      ? [{ id: 'features' as const, label: dict.settings.previewFeatures.title }]
      : []),
    { id: 'advanced', label: sectionLabels.advanced },
  ];

  const jumpTo = (id: SettingsSectionId) => {
    setCurrentSection(id);
    const target = window.document.getElementById(`settings-section-${id}`);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Optional call: jsdom has no scrollIntoView.
    target?.scrollIntoView?.({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
    target?.focus({ preventScroll: true });
  };

  const languageOptions: SegmentedOption<Language>[] = LANGUAGES.map((code) => ({
    value: code,
    // Each language by its own name (endonym): readable without knowing flags.
    label: dict.languages[code],
  }));

  const themeOptions: SegmentedOption<ThemePreference>[] = [
    { value: 'light', label: dict.themes.light, description: dict.themes.lightDescription },
    { value: 'dark', label: dict.themes.dark, description: dict.themes.darkDescription },
    { value: 'custom', label: dict.themes.custom, description: dict.themes.customDescription },
    { value: 'system', label: dict.themes.system, description: dict.themes.systemDescription },
  ];

  const zoomOptions: SegmentedOption<AppZoomOption>[] = [
    { value: '75', label: '75%' },
    { value: '100', label: '100%' },
    { value: '125', label: '125%' },
    { value: '150', label: '150%' },
  ];

  const updateWithRestartNotice = (patch: SettingsPatch) => {
    setRestartNoticeVisible(true);
    void onUpdate(patch);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={dict.settings.title}
      subtitle={dict.settings.subtitle}
      footer={
        <div className="settings-dialog__footer">
          {restartNoticeVisible ? (
            <div className="settings-restart-notice settings-restart-notice--footer" role="alert">
              {dict.settings.restartNotice}
            </div>
          ) : null}
          <Button variant="primary" onClick={onClose}>
            {dict.settings.close}
          </Button>
        </div>
      }
      className="settings-dialog"
    >
      <div className="settings-layout">
        <nav className="settings-nav" aria-label={sectionLabels.navLabel}>
          <ul>
            {sections.map((section) => (
              <li key={section.id}>
                <button
                  type="button"
                  className="settings-nav__item"
                  aria-current={currentSection === section.id ? 'true' : undefined}
                  onClick={() => jumpTo(section.id)}
                >
                  {section.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="settings-sections">
          <SettingsSection id="general" title={sectionLabels.general}>
            <div className="settings-field">
              <label className="settings-field__label">{dict.settings.languageLabel}</label>
              <SegmentedControl
                value={settings.language}
                options={languageOptions}
                onChange={(lang) => {
                  void onUpdate({ language: lang });
                }}
                ariaLabel={dict.settings.languageLabel}
                fullWidth
                idPrefix="settings-lang"
              />
              <span className="settings-field__hint">{dict.settings.languageHint}</span>
            </div>

            <div className="settings-field">
              <label className="settings-field__label">{dict.settings.zoomLabel}</label>
              <SegmentedControl
                value={String(settings.appZoom) as AppZoomOption}
                options={zoomOptions}
                onChange={(appZoom) => {
                  updateWithRestartNotice({ appZoom: Number(appZoom) as AppZoom });
                }}
                ariaLabel={dict.settings.zoomLabel}
                fullWidth
                idPrefix="settings-zoom"
              />
              <span className="settings-field__hint">{dict.settings.zoomHint}</span>
            </div>
          </SettingsSection>

          <SettingsSection id="appearance" title={sectionLabels.appearance}>
            <div className="settings-field">
              <label className="settings-field__label">{dict.settings.themeLabel}</label>
              <SegmentedControl
                value={settings.theme}
                options={themeOptions}
                onChange={(t) => {
                  updateWithRestartNotice({ theme: t });
                }}
                ariaLabel={dict.settings.themeLabel}
                fullWidth
                idPrefix="settings-theme"
              />
              <span className="settings-field__hint">{dict.settings.themeHint}</span>
              <div className="settings-field__actions">
                <Button variant="secondary" size="sm" onClick={() => setCustomThemeOpen(true)}>
                  {dict.settings.customThemeOpen}
                </Button>
                <span className="settings-field__hint">{dict.settings.customThemeHint}</span>
              </div>
            </div>

            <div className="settings-field">
              <FontSelect
                id="settings-font-family"
                label={dict.settings.fontLabel}
                value={settings.typography.uiFontFamily}
                onChange={(fontFamily) => {
                  void onUpdate({
                    typography: buildUnifiedDokuTypography(fontFamily),
                    writingFontFamily: null,
                  });
                }}
              />
              <span className="settings-field__hint">{dict.settings.fontHint}</span>
              <span className="settings-field__hint">{dict.settings.fontLatexNotice}</span>
            </div>
          </SettingsSection>

          <SettingsSection id="files" title={sectionLabels.files}>
            <div className="settings-field">
              <label className="settings-field__label">{dict.settings.defaultAppLabel}</label>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  void window.doku.system.openDefaultAppsPreferences();
                }}
              >
                {dict.settings.openDefaultApps}
              </Button>
              <span className="settings-field__hint">{dict.settings.defaultAppsHint}</span>
            </div>
          </SettingsSection>

          {vaultEnabled ? (
            <SettingsSection id="vault">
              <VaultField settings={settings} onUpdate={onUpdate} />
            </SettingsSection>
          ) : null}

          {snippetsEnabled ? (
            <SettingsSection id="snippets">
              <SnippetsField settings={settings} onUpdate={onUpdate} />
            </SettingsSection>
          ) : null}

          {assistantsEnabled ? (
            <SettingsSection id="assistants">
              <AssistantsField settings={settings} onUpdate={onUpdate} />
            </SettingsSection>
          ) : null}

          {previewFeatures.length > 0 ? (
            <SettingsSection id="features">
              <PreviewFeaturesField
                features={previewFeatures}
                settings={settings}
                onUpdate={onUpdate}
              />
            </SettingsSection>
          ) : null}

          <SettingsSection id="advanced" title={sectionLabels.advanced}>
            <div className="settings-field">
              <label className="settings-field__label">
                {dict.settings.uninstallPreparationLabel}
              </label>
              <Button
                variant="danger"
                size="sm"
                className="settings-danger-button"
                disabled={uninstallPreparing}
                onClick={async () => {
                  const confirmed = await confirm({
                    title: dict.settings.uninstallPreparationTitle,
                    message: dict.settings.uninstallPreparationConfirm,
                    confirmLabel: dict.settings.uninstallPreparationAction,
                    cancelLabel: dict.settings.uninstallPreparationCancel,
                    tone: 'danger',
                  });
                  if (!confirmed) {
                    return;
                  }
                  setUninstallPreparing(true);
                  // Once the preparation starts nothing is saved any more.
                  if (!(await readyToLeave())) {
                    setUninstallPreparing(false);
                    return;
                  }
                  logSettingsDialogEvent('uninstall-preparation-confirmed');
                  void window.doku.system.prepareForUninstall();
                }}
              >
                {uninstallPreparing
                  ? dict.settings.uninstallPreparationWorking
                  : dict.settings.uninstallPreparationButton}
              </Button>
              <span className="settings-field__hint">{dict.settings.uninstallPreparationHint}</span>
            </div>
          </SettingsSection>
        </div>
      </div>

      {confirmElement}

      <CustomThemeDialog
        open={customThemeOpen}
        initialTheme={settings.customTheme}
        onClose={() => setCustomThemeOpen(false)}
        onApply={async (customTheme) => {
          setRestartNoticeVisible(true);
          await onUpdate({ theme: 'custom', customTheme });
          setCustomThemeOpen(false);
        }}
      />
    </Dialog>
  );
}

function PreviewFeaturesField({
  features,
  settings,
  onUpdate,
}: {
  features: readonly FeatureFlagId[];
  settings: Settings;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
}) {
  const dict = useDict();
  const labels = dict.settings.previewFeatures;
  const flags = settings.features ?? DEFAULT_FEATURE_FLAGS;

  return (
    <fieldset className="settings-field settings-features">
      <legend className="settings-field__label">{labels.title}</legend>
      <span className="settings-field__hint">{labels.hint}</span>
      <ul className="settings-features__list">
        {features.map((id) => {
          const inputId = `settings-feature-${id}`;
          const enabled = isFeatureEnabled(flags, id);
          return (
            <li key={id} className="settings-features__item">
              <label className="settings-features__row" htmlFor={inputId}>
                <span className="settings-features__copy">
                  <span className="settings-features__name">{labels.flags[id].label}</span>
                  <span className="settings-field__hint">{labels.flags[id].description}</span>
                </span>
                <Switch
                  id={inputId}
                  checked={enabled}
                  onChange={(event) => {
                    logSettingsDialogEvent('preview-feature-toggled', {
                      feature: id,
                      enabled: event.target.checked,
                    });
                    void onUpdate({ features: withFeature(flags, id, event.target.checked) });
                  }}
                />
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** "Vault" section (PLAN K1.4): reopen the last vault at startup. */
function VaultField({
  settings,
  onUpdate,
}: {
  settings: Settings;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
}) {
  const dict = useDict();
  const labels = dict.settings.vault;
  const inputId = 'settings-vault-reopen';
  const enabled = settings.vault.reopenLastOnStartup;

  return (
    <fieldset className="settings-field settings-features">
      <legend className="settings-field__label">{labels.title}</legend>
      <label className="settings-features__row" htmlFor={inputId}>
        <span className="settings-features__copy">
          <span className="settings-features__name">{labels.reopenLast}</span>
          <span className="settings-field__hint">{labels.reopenLastHint}</span>
        </span>
        <Switch
          id={inputId}
          checked={enabled}
          onChange={(event) =>
            void onUpdate({
              vault: { ...settings.vault, reopenLastOnStartup: event.target.checked },
            })
          }
        />
      </label>
    </fieldset>
  );
}

function FontSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: DokuFontFamily;
  onChange: (next: DokuFontFamily) => void;
}) {
  const dict = useDict();
  const selected = DOKU_FONT_CATALOG.find((font) => font.family === value);
  return (
    <label className="settings-font-select" htmlFor={id}>
      <span className="settings-field__label">{label}</span>
      <select
        id={id}
        className="settings-select"
        value={value}
        onChange={(event) => onChange(event.target.value as DokuFontFamily)}
      >
        {FONT_CATEGORIES.map((category) => (
          <optgroup key={category} label={dict.fontCatalog.categories[category]}>
            {DOKU_FONT_CATALOG.filter((font) => font.category === category).map((font) => (
              <option key={font.family} value={font.family}>
                {font.family}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <span className="font-select-preview" style={{ fontFamily: quoteFontFamily(value) }}>
        {selected ? dict.fontCatalog.preview[selected.category] : value}
      </span>
    </label>
  );
}

type SettingsSectionId = 'general' | 'appearance' | 'files' | 'vault' | 'snippets' | 'assistants' | 'features' | 'advanced';

/** One group of preferences; the side navigation scrolls to it. */
function SettingsSection({
  id,
  title,
  children,
}: {
  id: SettingsSectionId;
  /** Omitted when the content brings its own heading (a fieldset legend). */
  title?: string;
  children: ReactNode;
}) {
  const titleId = `settings-section-${id}-title`;
  return (
    <section
      id={`settings-section-${id}`}
      className="settings-section"
      tabIndex={-1}
      aria-labelledby={title ? titleId : undefined}
    >
      {title && (
        <h3 id={titleId} className="settings-section__title">
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}
