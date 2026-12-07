import type { FeatureFlagId, VaultErrorCode } from '@doku/application';

/** Master shape of all translatable strings. Ogni lingua soddisfa questo tipo. */
export interface Dictionary {
  app: {
    name: string;
    loading: string;
    errorTitle: string;
    unknownError: string;
    skipToEditor: string;
  };
  languages: {
    it: string;
    en: string;
    es: string;
    de: string;
    fr: string;
    pt: string;
  };
  themes: {
    light: string;
    lightDescription: string;
    dark: string;
    darkDescription: string;
    custom: string;
    customDescription: string;
    system: string;
    systemDescription: string;
  };
  wizard: {
    eyebrow: string;
    steps: {
      language: string;
      theme: string;
      font: string;
      confirm: string;
    };
    language: {
      title: string;
      subtitle: string;
    };
    theme: {
      title: string;
      subtitle: string;
      previewHeading: string;
      previewBody: string;
    };
    font: {
      title: string;
      subtitle: string;
      previewLabel: string;
      sampleText: string;
    };
    confirm: {
      title: string;
      subtitle: string;
      languageLabel: string;
      themeLabel: string;
      fontLabel: string;
      nextSteps: string;
    };
    actions: {
      back: string;
      next: string;
      finish: string;
    };
  };
  workspace: {
    breadcrumbHome: string;
    breadcrumbWorkspace: string;
    untitledDocument: string;
    statusLocal: string;
    statusReady: string;
    documentTitleLabel: string;
    documentTitlePlaceholder: string;
    leftPanelLabel: string;
    rightPanelLabel: string;
    guide: string;
    export: string;
    settings: string;
    info: string;
    fileMenu: {
      trigger: string;
      newDocument: string;
      openFile: string;
      recentHeading: string;
      recentEmpty: string;
      openVault: string;
      closeVault: string;
      recentVaultsHeading: string;
    };
    tabs: {
      label: string;
      close: string;
      closeDirtyConfirm: string;
      closeDirtyTitle: string;
      closeDirtyAction: string;
      closeDirtyCancel: string;
      missingDocumentFile: string;
      reopenFromDisk: string;
      scrollPrev: string;
      scrollNext: string;
    };
    quickActions: {
      toggleShow: string;
      toggleHide: string;
      barLabel: string;
      tableButton: string;
      tableRows: string;
      tableColumns: string;
      tableInsert: string;
      h1: string;
      h2: string;
      bold: string;
      italic: string;
      link: string;
      image: string;
      bulletList: string;
      orderedList: string;
      checklist: string;
      quote: string;
      inlineCode: string;
      codeBlock: string;
      divider: string;
      mermaidDiagram: string;
      markmapMindmap: string;
      chartBlock: string;
    };
    immersive: {
      enter: string;
      exit: string;
    };
    contentColors: {
      button: string;
      title: string;
      link: string;
      heading: string;
      code: string;
      quote: string;
      reset: string;
    };
    previewZoom: {
      label: string;
      zoomIn: string;
      zoomOut: string;
      reset: string;
      fitWidth: string;
      fitPage: string;
    };
    previewInvert: {
      invert: string;
      restore: string;
    };
    visualBlocks: {
      loading: string;
      fallback: string;
      errorTitle: string;
      footnoteBack: string;
      mermaidLabel: string;
      markmapLabel: string;
      chartLabel: string;
    };
    workspaceExplorer: {
      title: string;
      body: string;
      empty: string;
      draftHint: string;
      openFolder: string;
      newFile: string;
      newFolder: string;
      newFilePrompt: string;
      newFolderPrompt: string;
      createFileError: string;
      createFolderError: string;
      directory: string;
      markdown: string;
      asset: string;
      other: string;
    };
    inspector: { label: string; document: string };
    moreActions: string;
    projectPanelTitle: string;
    projectPanelBody: string;
    projectPanelMeta: string;
    outlineTitle: string;
    outlineBody: string;
    notesTitle: string;
    notesBody: string;
    previewTitle: string;
    previewBody: string;
    editorEyebrow: string;
    editorTitle: string;
    editorBody: string;
    editorHint: string;
    editorLoading: string;
    editorErrorTitle: string;
    editorErrorBody: string;
    missingDocumentNotice: string;
    save: string;
    saveAs: string;
    writeMode: string;
    previewMode: string;
    splitMode: string;
    previewEyebrow: string;
    previewEmpty: string;
    imageDropzoneEyebrow: string;
    imageDropzoneTitle: string;
    imageImportSuccess: string;
    imageImportSaveFirst: string;
    imageImportUnsupported: string;
    imageImportMissingSource: string;
    imageImportAllocationFailed: string;
    savedStatus: string;
    dirtyStatus: string;
    savingStatus: string;
    errorStatus: string;
    savedAtLabel: string;
    autosaveLabel: string;
    draftLabel: string;
    fileLabel: string;
    wordCountLabel: string;
    charCountLabel: string;
    recentDocumentsTitle: string;
    recentDocumentsBody: string;
    sessionBody: string;
    sessionUpdatedLabel: string;
    sessionViewModeLabel: string;
    sessionStorageLabel: string;
    sessionStorageDraft: string;
    sessionStorageFile: string;
    untitledPlaceholderBody: string;
    leftPanelToggleCollapse: string;
    leftPanelToggleExpand: string;
    rightPanelToggleCollapse: string;
    rightPanelToggleExpand: string;
    resizeLeftPanel: string;
    resizeRightPanel: string;
  };
  settings: {
    sections: {
      navLabel: string;
      general: string;
      appearance: string;
      files: string;
      advanced: string;
    };
    title: string;
    subtitle: string;
    languageLabel: string;
    languageHint: string;
    themeLabel: string;
    themeHint: string;
    zoomLabel: string;
    zoomHint: string;
    restartNotice: string;
    fontLabel: string;
    fontHint: string;
    fontLoading: string;
    fontDefault: string;
    fontLatexNotice: string;
    fontProfileLabel: string;
    fontUiLabel: string;
    fontPdfLabel: string;
    fontMonoLabel: string;
    fontAccessibilityLabel: string;
    fontAccessibilityMode: string;
    fontProfiles: {
      professional: string;
      allPurpose: string;
    };
    openDefaultApps: string;
    defaultAppLabel: string;
    defaultAppsHint: string;
    uninstallPreparationLabel: string;
    uninstallPreparationButton: string;
    uninstallPreparationWorking: string;
    uninstallPreparationHint: string;
    uninstallPreparationConfirm: string;
    uninstallPreparationTitle: string;
    uninstallPreparationAction: string;
    uninstallPreparationCancel: string;
    vault: {
      title: string;
      reopenLast: string;
      reopenLastHint: string;
    };
    previewFeatures: {
      title: string;
      hint: string;
      flags: Record<FeatureFlagId, { label: string; description: string }>;
    };
    customThemeOpen: string;
    customThemeHint: string;
    close: string;
    customTheme: {
      title: string;
      adjusted: string;
      subtitle: string;
      reset: string;
      apply: string;
      close: string;
      modeLabel: string;
      previewLabel: string;
      fields: {
        base: string;
        surface: string;
        elevated: string;
        accent: string;
        accentSoft: string;
        textPrimary: string;
        textSecondary: string;
        border: string;
        focusRing: string;
      };
    };
  };
  defaultAppPrompt: {
    title: string;
    subtitle: string;
    openPreferences: string;
    notNow: string;
    dontAskAgain: string;
    linuxHint: string;
  };
  exportDialog: {
    title: string;
    subtitle: string;
    profileLabel: string;
    profiles: {
      lualatex: {
        label: string;
        title: string;
        description: string;
      };
      weasy: {
        label: string;
        title: string;
        description: string;
      };
    };
    documentLabel: string;
    outputLabel: string;
    outputHint: string;
    confirm: string;
    exporting: string;
    close: string;
    successTitle: string;
    successBody: string;
    errorTitle: string;
    errorGeneric: string;
    resultEngineLabel: string;
    capturing: string;
    visualNote: string;
    a4Note: string;
  };
  vault: {
    empty: { title: string; body: string; action: string; moreRecent: string };
    counts: { label: string; notes: string; tags: string; openTasks: string; warnings: string; warningsHint: string };
    sections: { files: string };
    index: {
      opening: string;
      indexing: string;
      indexingUnknown: string;
      reconciling: string;
      ready: string;
      readyAnnouncement: string;
    };
    errors: Record<VaultErrorCode, string> & { title: string; retry: string; removeRecent: string };
    announce: { opened: string };
  };
  info: {
    title: string;
    subtitle: string;
    versionLabel: string;
    licenseLabel: string;
    local: string;
    support: {
      title: string;
      body: string;
      cta: string;
      note: string;
    };
    reportBug: string;
    close: string;
  };
  /** Links, references and rename (PLAN K2, features/links/). `{{x}}` are placeholders. */
  links: {
    pane: string;
    linkedTitle: string;
    unlinkedTitle: string;
    filterLabel: string;
    filterPlaceholder: string;
    loading: string;
    emptyLinked: string;
    emptyUnlinked: string;
    emptyFilter: string;
    notInVault: string;
    countLabel: string;
    openNote: string;
    link: string;
    linkConfirmTitle: string;
    linkConfirmBody: string;
    linkDone: string;
    unsavedBlocked: string;
    rename: string;
    renameTitle: string;
    renameSubtitle: string;
    nameLabel: string;
    folderLabel: string;
    rootFolder: string;
    filesHeading: string;
    noFiles: string;
    fileLinks: string;
    renameConfirm: string;
    cancel: string;
    snapshotNote: string;
    renameDone: string;
    planning: string;
    missingNote: string;
    createConfirmTitle: string;
    createConfirmBody: string;
    create: string;
    ambiguous: string;
    aliasOf: string;
    blockRef: string;
    followHint: string;
  };
  /** Monthly support appeal (features/support/SupportPromptDialog.tsx). */
  supportPrompt: {
    title: string;
    lead: string;
    body: string;
    signature: string;
    tiersLabel: string;
    suggested: string;
    /** What each amount pays for, keyed by the amount in euro. */
    effects: Record<5 | 10 | 25 | 50, string>;
    other: string;
    otherEffect: string;
    /** `{{amount}}` is the formatted sum, e.g. "10 €". */
    donate: string;
    donateOther: string;
    later: string;
    note: string;
    thanksTitle: string;
    thanksBody: string;
    close: string;
  };
  fontCatalog: {
    /** Recommended use, keyed by font family name from the schema catalog. */
    use: Record<string, string>;
    /** Name of each catalog category, as a group heading. */
    categories: Record<'sans' | 'serif' | 'monospace' | 'accessibility', string>;
    /** Specimen sentence per catalog category. */
    preview: Record<'sans' | 'serif' | 'monospace' | 'accessibility', string>;
  };
  guideCenter: {
    title: string;
    subtitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    navLabel: string;
    noResults: string;
    close: string;
    copy: string;
    copied: string;
    livePreview: string;
    resultsCount: string;
    outlineTitle: string;
    outlineBody: string;
    shortcutKeysHeader: string;
    shortcutActionHeader: string;
    sections: {
      quickStart: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        snippetLabel: string;
        snippet: string;
      };
      uiTour: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
      };
      markdown: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        snippetLabel: string;
        snippet: string;
      };
      shortcuts: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        items: { keys: string; action: string }[];
      };
      visualBlocks: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        snippetLabel: string;
        snippet: string;
      };
      exportPdf: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
      };
      typography: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
      };
      workspace: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
      };
      notes: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        snippetLabel: string;
        snippet: string;
      };
      manual: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        snippetLabel: string;
        snippet: string;
      };
    };
  };
}

export const LANGUAGES = ['it', 'en', 'es', 'de', 'fr', 'pt'] as const;
export type LanguageCode = (typeof LANGUAGES)[number];

export const LANGUAGE_FLAGS: Record<LanguageCode, string> = {
  it: '🇮🇹',
  en: '🇬🇧',
  es: '🇪🇸',
  de: '🇩🇪',
  fr: '🇫🇷',
  pt: '🇵🇹',
};
