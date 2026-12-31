import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThemeProvider } from '@doku/ui';
import {
  DEFAULT_FEATURE_FLAGS,
  isSupportPromptDue,
  monospaceFontFor,
  monthKey,
  type DokuTypography,
  type FeatureFlagId,
  type Settings,
  type SettingsPatch,
  type ThemePreference,
} from '@doku/application';
import { useSettings } from '../hooks/useSettings.js';
import { I18nProvider, useDict } from '../i18n/I18nProvider.js';
import { SetupWizard } from '../features/wizard/SetupWizard.js';
import { Workspace } from '../features/workspace/Workspace.js';
import type { ExportDraft } from '../features/workspace/workspaceTypes.js';
import type { PreviewQueries } from '../features/workspace/MarkdownPreview.js';
import { FeatureFlagsProvider } from '../features/featureFlags/FeatureFlags.js';
import { AppLoading } from './AppLoading.js';
import { AppError } from './AppError.js';
import type { LanguageCode } from '../i18n/keys.js';

const SettingsDialog = lazy(async () => {
  const module = await import('../features/settings/SettingsDialog.js');
  return { default: module.SettingsDialog };
});
const InfoDialog = lazy(async () => {
  const module = await import('../features/info/InfoDialog.js');
  return { default: module.InfoDialog };
});
const ExportDialog = lazy(async () => {
  const module = await import('../features/export/ExportDialog.js');
  return { default: module.ExportDialog };
});
const GuideDialog = lazy(async () => {
  const module = await import('../features/guide/GuideDialog.js');
  return { default: module.GuideDialog };
});
const SupportPromptDialog = lazy(async () => {
  const module = await import('../features/support/SupportPromptDialog.js');
  return { default: module.SupportPromptDialog };
});

function logAppEvent(event: string, context?: Record<string, unknown>): void {
  void (window.doku.system as { logEvent?: (event: string, context?: Record<string, unknown>) => Promise<void> })
    .logEvent?.(event, context);
}

interface AppProps {
  initialSettings?: Settings;
}

export function App({ initialSettings }: AppProps) {
  const { status, settings, error, update } = useSettings(initialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportDraft, setExportDraft] = useState<ExportDraft | null>(null);
  const appShellLoggedRef = useRef(false);
  const appReadyLoggedRef = useRef(false);
  const bootstrapLanguage = settings?.language ?? resolvePreferredLanguage();

  useEffect(() => {
    if (status === 'ready' && !appShellLoggedRef.current) {
      appShellLoggedRef.current = true;
      logAppEvent('renderer-app-mounted');
      logAppEvent('app-shell-ready');
    }
    // The error page must not wait behind the splash window.
    if (status === 'error') logAppEvent('renderer-app-error');
  }, [status]);

  const handleOperationalReady = useCallback((context?: Record<string, unknown>) => {
    if (appReadyLoggedRef.current) {
      return;
    }
    appReadyLoggedRef.current = true;
    logAppEvent('app-ready', context);
  }, []);

  const handleThemeChange = useCallback(
    (next: ThemePreference) => {
      void update({ theme: next });
    },
    [update],
  );

  if (status === 'loading' || !settings) {
    return (
      <I18nProvider language={bootstrapLanguage}>
        <AppLoading />
      </I18nProvider>
    );
  }

  if (status === 'error') {
    return (
      <I18nProvider language={bootstrapLanguage}>
        <AppError error={error} />
      </I18nProvider>
    );
  }

  const safeMode = window.doku.system.safeMode;
  const typography = normalizeUnifiedTypography(settings.typography);

  return (
    <I18nProvider language={settings.language}>
      <ThemeProvider
        preference={settings.theme}
        customTheme={settings.customTheme}
        appZoom={settings.appZoom}
        writingFontFamily={settings.writingFontFamily}
        uiFontFamily={typography.uiFontFamily}
        contentFontFamily={typography.pdfFontFamily}
        monospaceFontFamily={typography.monospaceFontFamily}
        accessibilityFontFamily={safeMode ? undefined : typography.accessibilityFontFamily}
        accessibilityMode={!safeMode && typography.accessibilityMode}
        onPreferenceChange={handleThemeChange}
      >
        <AppShell
          settings={settings}
          settingsOpen={settingsOpen}
          infoOpen={infoOpen}
          guideOpen={guideOpen}
          exportOpen={exportOpen}
          onUpdate={update}
          onOpenSettings={() => {
            logAppEvent('dialog-opened', { dialog: 'settings' });
            setSettingsOpen(true);
          }}
          onCloseSettings={() => setSettingsOpen(false)}
          onOpenInfo={() => {
            logAppEvent('dialog-opened', { dialog: 'info' });
            setInfoOpen(true);
          }}
          onCloseInfo={() => setInfoOpen(false)}
          onOpenGuide={() => {
            logAppEvent('dialog-opened', { dialog: 'guide' });
            setGuideOpen(true);
          }}
          onCloseGuide={() => setGuideOpen(false)}
          onOpenExport={(document) => {
            logAppEvent('dialog-opened', {
              dialog: 'export',
              title: document.title,
              hasPath: Boolean(document.path),
            });
            setExportDraft(document);
            setExportOpen(true);
          }}
          onCloseExport={() => setExportOpen(false)}
          exportDraft={exportDraft}
          onOperationalReady={handleOperationalReady}
        />
      </ThemeProvider>
    </I18nProvider>
  );
}

interface AppShellProps {
  settings: Settings;
  settingsOpen: boolean;
  infoOpen: boolean;
  guideOpen: boolean;
  exportOpen: boolean;
  exportDraft: ExportDraft | null;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onOpenInfo: () => void;
  onCloseInfo: () => void;
  onOpenGuide: () => void;
  onCloseGuide: () => void;
  onOpenExport: (document: ExportDraft) => void;
  onCloseExport: () => void;
  onOperationalReady: (context?: Record<string, unknown>) => void;
}

function AppShell({
  settings,
  settingsOpen,
  infoOpen,
  guideOpen,
  exportOpen,
  exportDraft,
  onUpdate,
  onOpenSettings,
  onCloseSettings,
  onOpenInfo,
  onCloseInfo,
  onOpenGuide,
  onCloseGuide,
  onOpenExport,
  onCloseExport,
  onOperationalReady,
}: AppShellProps) {
  const dict = useDict();
  // Once opened, the guide stays mounted so closing can play its exit
  // animation instead of vanishing with the unmount.
  const [guideMounted, setGuideMounted] = useState(guideOpen);
  if (guideOpen && !guideMounted) setGuideMounted(true);
  const quickResumeDocument = useMemo(
    () =>
      settings.launcher.recentDocuments.find(
        (document) => document.id === settings.launcher.quickResumeId,
      ) ??
      settings.launcher.recentDocuments[0] ??
      null,
    [settings.launcher],
  );
  const initialTabs = useMemo(
    () =>
      settings.sessionTabs.length > 0
        ? settings.sessionTabs
        : quickResumeDocument
          ? [quickResumeDocument]
          : [],
    [quickResumeDocument, settings.sessionTabs],
  );
  const initialActiveTabId = settings.sessionTabs.length > 0 ? settings.activeSessionTabId : null;
  const [supportPromptOpen, setSupportPromptOpen] = useState(false);
  const [liveQueries, setLiveQueries] = useState<PreviewQueries | undefined>(undefined);
  const supportPromptCheckedRef = useRef(false);
  const lastShownMonth = settings.supportPrompt.lastShownMonth;

  // Monthly support appeal: once the workspace has restored its documents,
  // at the first launch of a new month. The month is saved as soon as it
  // shows, so closing the app or the dialog never brings it back this month.
  const handleWorkspaceReady = useCallback(
    (context?: Record<string, unknown>) => {
      onOperationalReady(context);
      if (supportPromptCheckedRef.current) return;
      supportPromptCheckedRef.current = true;
      const now = new Date();
      if (window.doku.system.safeMode || !isSupportPromptDue(lastShownMonth, now)) return;
      logAppEvent('dialog-opened', { dialog: 'support-prompt' });
      setSupportPromptOpen(true);
      void onUpdate({ supportPrompt: { lastShownMonth: monthKey(now) } });
    },
    [lastShownMonth, onOperationalReady, onUpdate],
  );

  useEffect(() => {
    logAppEvent('app-route-selected', {
      route: settings.firstRunCompleted ? 'workspace' : 'wizard',
      sessionTabs: settings.sessionTabs.length,
      hasQuickResume: Boolean(quickResumeDocument),
      activeSessionTabId: settings.activeSessionTabId,
    });
  }, [
    quickResumeDocument,
    settings.activeSessionTabId,
    settings.firstRunCompleted,
    settings.sessionTabs.length,
  ]);

  // The guide turns features on in place, like Preferences → Preview features.
  // Builds on the flags asked last, so two quick clicks both count before the
  // settings come back; new settings replace them.
  const features = settings.features;
  const askedRef = useRef({ seen: features, asked: features });
  if (askedRef.current.seen !== features) askedRef.current = { seen: features, asked: features };
  const turnOnFeatures = useCallback(
    (flags: FeatureFlagId[]) => {
      const next = { ...(askedRef.current.asked ?? DEFAULT_FEATURE_FLAGS) };
      for (const flag of flags) next[flag] = true;
      askedRef.current.asked = next;
      void onUpdate({ features: next });
    },
    [onUpdate],
  );

  if (!settings.firstRunCompleted) {
    return <SetupWizardReady initialSettings={settings} onComplete={onUpdate} onReady={onOperationalReady} />;
  }

  return (
    <FeatureFlagsProvider flags={settings.features}>
      <div className="app-root">
        <a className="app-skip-link" href="#workspace-editor">
          {dict.app.skipToEditor}
        </a>

        <Workspace
          settings={settings}
          initialTabs={initialTabs}
          initialActiveTabId={initialActiveTabId}
          onUpdate={onUpdate}
          onOpenSettings={onOpenSettings}
          onOpenInfo={onOpenInfo}
          onOpenGuide={onOpenGuide}
          onOpenExport={onOpenExport}
          onReady={handleWorkspaceReady}
          onLiveQueries={setLiveQueries}
        />

        <Suspense fallback={null}>
          {settingsOpen ? (
            <SettingsDialog
              open={settingsOpen}
              onClose={onCloseSettings}
              settings={settings}
              onUpdate={onUpdate}
            />
          ) : null}
        </Suspense>

        <Suspense fallback={null}>
          {infoOpen ? <InfoDialog open={infoOpen} onClose={onCloseInfo} /> : null}
        </Suspense>
        <Suspense fallback={null}>
          {guideMounted ? (
            <GuideDialog open={guideOpen} onClose={onCloseGuide} liveQueries={liveQueries} onTurnOn={turnOnFeatures} />
          ) : null}
        </Suspense>
        <Suspense fallback={null}>
          {supportPromptOpen ? (
            <SupportPromptDialog open={supportPromptOpen} onClose={() => setSupportPromptOpen(false)} />
          ) : null}
        </Suspense>
        <Suspense fallback={null}>
          {exportOpen ? (
            <ExportDialog
              open={exportOpen}
              onClose={onCloseExport}
              documentTitle={exportDraft?.title ?? quickResumeDocument?.title}
              documentContent={exportDraft?.content ?? ''}
              documentPath={exportDraft?.path}
              noteLinks={exportDraft?.noteLinks ?? false}
              book={exportDraft?.book}
              typography={normalizeUnifiedTypography(settings.typography)}
              contentColors={settings.contentColors}
            />
          ) : null}
        </Suspense>
      </div>
    </FeatureFlagsProvider>
  );
}

function SetupWizardReady({
  initialSettings,
  onComplete,
  onReady,
}: {
  initialSettings: Settings;
  onComplete: (patch: SettingsPatch) => Promise<void>;
  onReady: (context?: Record<string, unknown>) => void;
}) {
  useEffect(() => {
    logAppEvent('wizard-ready');
    onReady({ route: 'wizard' });
  }, [onReady]);

  return <SetupWizard initialSettings={initialSettings} onComplete={onComplete} />;
}

function normalizeUnifiedTypography(typography: DokuTypography): DokuTypography {
  const fontFamily = typography.uiFontFamily;

  return {
    ...typography,
    pdfFontFamily: fontFamily,
    monospaceFontFamily: monospaceFontFor(fontFamily),
    accessibilityFontFamily: fontFamily,
    accessibilityMode: false,
  };
}

export function resolvePreferredLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') {
    return 'en';
  }

  const language = navigator.language.toLowerCase();
  if (language.startsWith('it')) return 'it';
  if (language.startsWith('es')) return 'es';
  if (language.startsWith('de')) return 'de';
  if (language.startsWith('fr')) return 'fr';
  if (language.startsWith('pt')) return 'pt';
  return 'en';
}
