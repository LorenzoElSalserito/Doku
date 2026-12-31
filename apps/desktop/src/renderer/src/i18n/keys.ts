import type {
  CommandCategory,
  CommandId,
  FeatureFlagId,
  PropertySchemaProblem,
  PropertyValueType,
  VaultErrorCode,
} from '@doku/application';
import type { QueryErrorCode } from '@doku/domain';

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
      inlineFormula: string;
      formulaBlock: string;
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
      tableHeader: string;
      tableText: string;
      math: string;
      readable: string;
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
      unreadable: string;
      draftHint: string;
      openFolder: string;
      newFile: string;
      newFolder: string;
      newFilePrompt: string;
      newFolderPrompt: string;
      createFileError: string;
      createFolderError: string;
      openCreatedError: string;
      /** The buttons of the dialog that asks the name of a new file or folder. */
      cancel: string;
      create: string;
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
    editorBody: string;
    editorLoading: string;
    editorErrorTitle: string;
    editorErrorBody: string;
    outsideEditKept: string;
    outsideEditReplaced: string;
    leaveUnsavedTitle: string;
    leaveUnsavedMessage: string;
    leaveUnsavedConfirm: string;
    leaveUnsavedCancel: string;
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
    /** Linux, glibc older than the bundled programs need. With `{{required}}` and `{{system}}`. */
    errorGlibc: string;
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
    warnings: {
      open: string;
      title: string;
      body: string;
      close: string;
      loading: string;
      empty: string;
      line: string;
      codes: Record<'frontmatter-malformed' | 'frontmatter-unclosed', string>;
    };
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
    countLabelOne: string;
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
    fileLinksOne: string;
    renameConfirm: string;
    cancel: string;
    snapshotNote: string;
    renameDone: string;
    planning: string;
    missingNote: string;
    /** A picture embedded with `![[…]]` that the vault does not have; `{{name}}`. */
    missingPicture: string;
    createConfirmTitle: string;
    createConfirmBody: string;
    create: string;
    ambiguous: string;
    aliasOf: string;
    blockRef: string;
    followHint: string;
    /** A note read beside the open one (Shift+click on a link). */
    beside: { pane: string; open: string; close: string; missing: string };
    /** The number after a block other notes point to (`{{count}}`), and the References pane limited to it. */
    blockReferences: { one: string; other: string; only: string; all: string };
  };
  /** Labels of the command registry (packages/application/src/contracts/commands.ts). */
  properties: {
    pane: string;
    noteSection: string;
    blockSection: string;
    namespaceSection: string;
    empty: string;
    blockEmpty: string;
    blockNone: string;
    blockUntitled: string;
    noDocument: string;
    malformed: string;
    unclosed: string;
    addProperty: string;
    addToBlock: string;
    keyLabel: string;
    keyPlaceholder: string;
    add: string;
    cancel: string;
    remove: string;
    addItem: string;
    addItemPlaceholder: string;
    removeItem: string;
    openLink: string;
    linkPlaceholder: string;
    emptyValue: string;
    yes: string;
    no: string;
    types: Record<PropertyValueType, string>;
    mismatchType: string;
    mismatchValue: string;
    keyProblems: Record<'empty' | 'invalid' | 'duplicate', string>;
    schemaProblem: string;
    schemaProblems: Record<PropertySchemaProblem['code'], string>;
    namespaceLabel: string;
    namespaceChildren: string;
  };
  tags: {
    section: string;
    treeLabel: string;
    empty: string;
    notesCount: string;
    summary: string;
    close: string;
    children: string;
    noteTagged: string;
    loading: string;
    pageEmpty: string;
    error: string;
    openTag: string;
    openAtLine: string;
  };
  /** Outline mode (features/outline). */
  outline: {
    toggle: string;
    bullet: string;
    breadcrumb: string;
    wholeNote: string;
    looseText: string;
    convert: string;
    /** With `{{reference}}`. */
    referenceCopied: string;
    referenceUnavailable: string;
  };
  /** The editor's `/` and `<` insert menus. */
  slash: {
    tableColumn: string;
    items: {
      todo: string;
      doing: string;
      later: string;
      now: string;
      done: string;
      today: string;
      tomorrow: string;
      yesterday: string;
      time: string;
      scheduled: string;
      deadline: string;
      pageReference: string;
      blockReference: string;
      pageEmbed: string;
      blockEmbed: string;
      table: string;
      query: string;
      template: string;
      card: string;
      cloze: string;
      quote: string;
      code: string;
      note: string;
      tip: string;
      important: string;
      warning: string;
      caution: string;
    };
  };
  /** Embeds and callouts in the preview and in the PDFs. */
  embeds: {
    /** With `{{title}}`. */
    from: string;
    loop: string;
    missing: string;
    loading: string;
    callouts: { note: string; tip: string; important: string; warning: string; caution: string };
  };
  /** Daily notes, calendar and journal view (features/journal). */
  journal: {
    section: string;
    today: string;
    view: string;
    agenda: string;
    close: string;
    calendar: string;
    previousMonth: string;
    nextMonth: string;
    backToToday: string;
    hasNote: string;
    /** With `{{count}}`. */
    dueCount: string;
    overdue: string;
    /** With `{{date}}`. */
    dueOn: string;
    nothingDue: string;
    /** With `{{count}}`. */
    summary: string;
    summaryOne: string;
    noToday: string;
    createToday: string;
    loadOlder: string;
    loading: string;
    empty: string;
    emptyDay: string;
    error: string;
    dueTitle: string;
    dueHint: string;
    /** With `{{title}}`. */
    openNote: string;
  };
  /** The Agenda view of open tasks. */
  agenda: {
    title: string;
    /** With `{{count}}`. */
    summary: string;
    summaryOne: string;
    groupBy: string;
    groups: { none: string; note: string; tag: string; priority: string };
    buckets: { overdue: string; today: string; upcoming: string; later: string; undated: string };
    noTag: string;
    noPriority: string;
    empty: string;
    loading: string;
    error: string;
    /** With `{{title}}` and `{{line}}`. */
    openAt: string;
  };
  /** Tasks in the editor, the preview and the Agenda. */
  tasks: {
    markers: Record<'TODO' | 'DOING' | 'LATER' | 'NOW' | 'WAITING' | 'IN-PROGRESS' | 'DONE' | 'CANCELED' | 'CANCELLED', string>;
    /** With `{{text}}`. */
    markDone: string;
    /** With `{{text}}`. */
    markOpen: string;
    scheduled: string;
    deadline: string;
    /** With `{{priority}}`. */
    priority: string;
    stale: string;
    /** With `{{title}}`. */
    unsaved: string;
    failed: string;
    removeDate: string;
  };
  /** Query blocks and their views (features/queries). */
  queries: {
    untitled: string;
    /** With `{{count}}`. */
    count: string;
    countOne: string;
    /** With `{{count}}` and `{{total}}`. */
    countLimited: string;
    loading: string;
    empty: string;
    failed: string;
    openAsNote: string;
    /** With `{{title}}`. */
    savedAs: string;
    views: Record<'list' | 'table' | 'kanban' | 'calendar' | 'gallery', string>;
    fields: Record<'title' | 'path' | 'tags' | 'created' | 'modified' | 'text' | 'task' | 'priority' | 'scheduled' | 'deadline', string>;
    noValue: string;
    yes: string;
    no: string;
    compact: string;
    /** With `{{field}}`. */
    sortBy: string;
    /** With `{{field}}`. */
    resize: string;
    /** With `{{field}}` and `{{title}}`. */
    editCell: string;
    /** With `{{title}}`. */
    openNote: string;
    moveHint: string;
    /** With `{{value}}`. */
    movedTo: string;
    month: string;
    week: string;
    previous: string;
    next: string;
    today: string;
    /** With `{{date}}`. */
    openDay: string;
    /** With `{{count}}`. */
    more: string;
    dayHint: string;
    advanced: string;
    errorTitle: string;
    /** With `{{line}}` and `{{column}}`. */
    errorAt: string;
    /** Some with `{{detail}}`. */
    errors: Record<QueryErrorCode, string>;
    viewsTitle: string;
    noViews: string;
  };
  /** The template picker (features/templates). */
  templates: {
    insertTitle: string;
    newTitle: string;
    search: string;
    name: string;
    namePlaceholder: string;
    nameRequired: string;
    /** With `{{folder}}`. */
    inFolder: string;
    root: string;
    untitled: string;
    empty: string;
    noMatch: string;
    loading: string;
    /** With `{{count}}`. */
    count: string;
    countOne: string;
    preview: string;
    previewEmpty: string;
    insert: string;
    create: string;
    cancel: string;
    /** With `{{title}}` and `{{template}}`. */
    created: string;
    failed: string;
    exists: string;
    invalidName: string;
    noEditor: string;
    hint: string;
  };
  /** Snippets in Preferences (features/settings/SnippetsField). */
  assistants: {
    title: string;
    description: string;
    notice: string;
    empty: string;
    accessLabel: string;
    off: string;
    read: string;
    write: string;
    readHint: string;
    writeHint: string;
    connect: string;
    formatLabel: string;
    others: string;
    formats: { claude: string; codex: string; json: string };
    configLabel: string;
    copy: string;
    copied: string;
    unavailable: string;
  };
  snippets: {
    title: string;
    description: string;
    empty: string;
    add: string;
    untitled: string;
    name: string;
    namePlaceholder: string;
    shortcut: string;
    shortcutNone: string;
    shortcutRecord: string;
    shortcutClear: string;
    body: string;
    bodyHint: string;
    /** With `{{name}}`. */
    remove: string;
    /** With `{{shortcut}}` and `{{command}}`. */
    conflict: string;
    /** With `{{shortcut}}`: a key text editing keeps (copy, paste, undo…). */
    reserved: string;
    noEditor: string;
  };
  /** Graph view and local graph (features/graph). */
  /** Flashcards and their review (features/cards). */
  cards: {
    title: string;
    section: string;
    review: string;
    reviewTag: string;
    counts: string;
    tagCounts: string;
    none: string;
    nothingDue: string;
    progress: string;
    show: string;
    noBack: string;
    source: string;
    interval: string;
    intervalLabel: string;
    doneTitle: string;
    done: string;
    doneGrades: string;
    close: string;
    failed: string;
    saveFailed: string;
    unsaved: string;
    stale: string;
    skip: string;
    hidden: string;
    macro: string;
    macroReview: string;
    macroError: string;
    keys: string;
    grades: { again: string; hard: string; good: string; easy: string };
  };
  history: {
    title: string;
    heading: string;
    close: string;
    loading: string;
    failed: string;
    versions: string;
    commits: string;
    noVersions: string;
    versionAria: string;
    commitAria: string;
    left: string;
    right: string;
    same: string;
    summary: string;
    unchanged: string;
    restore: string;
    restoreTitle: string;
    restoreMessage: string;
    restoreConfirm: string;
    cancel: string;
    restored: string;
    failedRestore: string;
    openAsNote: string;
    openedAsNote: string;
    copyName: string;
    failedOpen: string;
    noteUnsaved: string;
    failedVersion: string;
    autoCommitAsk: string;
    autoCommitAllow: string;
    autoCommitOn: string;
    autoCommitStop: string;
    autoCommitBlocked: string;
    more: string;
  };
  trash: {
    title: string;
    empty: string;
    moveToTrash: string;
    moved: string;
    restoreAria: string;
    restored: string;
    restoredAs: string;
    deleteAria: string;
    deleteTitle: string;
    deleteMessage: string;
    emptyTrash: string;
    emptyTitle: string;
    emptyMessage: string;
    deleteConfirm: string;
    cancel: string;
    deletedAt: string;
    root: string;
    failed: string;
    failedRestore: string;
    failedDelete: string;
    unsaved: string;
  };
  book: {
    title: string;
    subtitle: string;
    sourceHeading: string;
    modes: {
      pick: string;
      folder: string;
      query: string;
      contents: string;
    };
    modeHints: {
      pick: string;
      folder: string;
      query: string;
      contents: string;
    };
    searchLabel: string;
    searchPlaceholder: string;
    contentsLabel: string;
    add: string;
    addNamed: string;
    added: string;
    useLinks: string;
    useLinksNamed: string;
    moreMatches: string;
    noMatches: string;
    loading: string;
    folderLabel: string;
    vaultRoot: string;
    addFolder: string;
    queryLabel: string;
    queryPlaceholder: string;
    runQuery: string;
    queryEmpty: string;
    linksEmpty: string;
    bookHeading: string;
    titleLabel: string;
    subtitleLabel: string;
    authorLabel: string;
    optional: string;
    tocLabel: string;
    tagIndexLabel: string;
    chapters: string;
    clear: string;
    empty: string;
    reorderHint: string;
    moveUp: string;
    moveDown: string;
    remove: string;
    moved: string;
    cancel: string;
    continue: string;
    preparing: string;
    contentsTitle: string;
    tagIndexTitle: string;
    errors: {
      read: string;
      generic: string;
    };
  };
  vaultExport: {
    title: string;
    subtitle: string;
    formatHeading: string;
    formats: {
      site: {
        name: string;
        hint: string;
      };
      markdown: {
        name: string;
        hint: string;
      };
    };
    siteTitleLabel: string;
    linksHeading: string;
    linkStyles: {
      wiki: {
        name: string;
        hint: string;
      };
      relative: {
        name: string;
        hint: string;
      };
    };
    destinationHeading: string;
    destinationHint: string;
    chooseFolder: string;
    noFolder: string;
    cancel: string;
    close: string;
    export: string;
    showFolder: string;
    preparing: string;
    writing: string;
    progress: string;
    doneSite: string;
    doneMarkdown: string;
    site: {
      search: string;
      searchPlaceholder: string;
      noResults: string;
      backlinks: string;
      allNotes: string;
      theme: string;
      vaultRoot: string;
      skipToContent: string;
    };
    errors: {
      'no-vault': string;
      'destination-not-empty': string;
      'destination-in-vault': string;
      'write-failed': string;
      busy: string;
      'runtime-missing': string;
      empty: string;
      read: string;
    };
  };
  importer: {
    title: string;
    stepLabel: string;
    steps: { source: string; report: string; destination: string };
    sourceHeading: string;
    kinds: Record<'obsidian' | 'logseq' | 'notion', { name: string; hint: string; empty: string }>;
    chooseFolder: string;
    chooseArchive: string;
    archiveFilter: string;
    readOnly: string;
    reading: string;
    next: string;
    back: string;
    cancel: string;
    close: string;
    reportHeading: string;
    summary: { notes: string; attachments: string; journals: string; databases: string };
    allClear: string;
    warningsTitle: string;
    skippedTitle: string;
    issues: Record<
      | 'renamed'
      | 'org-not-supported'
      | 'whiteboard-not-supported'
      | 'advanced-query-kept'
      | 'inline-field-kept'
      | 'app-file-skipped'
      | 'link-not-found'
      | 'row-without-page'
      | 'unreadable'
      | 'link-skipped'
      | 'too-large',
      string
    >;
    issueDetail: string;
    moreIssues: string;
    destinationHeading: string;
    destinationHint: string;
    chooseDestination: string;
    noDestination: string;
    importAction: string;
    writing: string;
    progress: string;
    done: string;
    openVault: string;
    bookmarksTitle: string;
    errors: Record<
      'source-not-found' | 'not-a-zip' | 'too-large' | 'corrupt' | 'destination-not-empty' | 'destination-in-source' | 'write-failed' | 'busy',
      string
    >;
  };
  scripts: {
    title: string;
    intro: string;
    empty: string;
    guide: string;
    allowAria: string;
    writes: string;
    writesAsk: string;
    writesAllow: string;
    changedHint: string;
    allowAgain: string;
    startAgain: string;
    limitHint: string;
    limitWaiting: string;
    tooLargeHint: string;
    noDescription: string;
    commands: string;
    errorTimeout: string;
    errorMemory: string;
    errorStopped: string;
    errorOwn: string;
    activity: string;
    activityEmpty: string;
    activityRow: string;
    close: string;
    notice: string;
    failedNotice: string;
    promptTitle: string;
    promptOk: string;
    promptCancel: string;
    writeTitle: string;
    writeMessage: string;
    createMessage: string;
    writeAllow: string;
    writeDeny: string;
    commandCategory: string;
    listAria: string;
    status: Record<'off' | 'waiting' | 'running' | 'changed' | 'failed' | 'too-large', string>;
  };
  pdf: {
    fileLabel: string;
    title: string;
    opening: string;
    failed: string;
    close: string;
    zoomIn: string;
    zoomOut: string;
    fitWidth: string;
    zoomValue: string;
    page: string;
    pageOf: string;
    previousPage: string;
    nextPage: string;
    searchLabel: string;
    searchPrevious: string;
    searchNext: string;
    highlightMatch: string;
    found: string;
    notFound: string;
    invert: string;
    sidebar: string;
    outline: string;
    highlights: string;
    noOutline: string;
    noHighlights: string;
    highlight: string;
    highlightArea: string;
    color: string;
    areaLabel: string;
    openBlock: string;
    remove: string;
    added: string;
    failedHighlight: string;
    failedRemove: string;
    noteUnsaved: string;
    colorValue: string;
    missing: string;
    pageAria: string;
    highlightAria: string;
    keys: string;
    colors: { yellow: string; green: string; blue: string; red: string; purple: string };
  };
  canvas: {
    newCanvas: string;
    newCanvasPrompt: string;
    createError: string;
    fileLabel: string;
    label: string;
    keys: string;
    nodeRole: string;
    selectedCount: string;
    toolbar: string;
    addText: string;
    addNote: string;
    addLink: string;
    linkPrompt: string;
    linkInvalid: string;
    add: string;
    noteSearch: string;
    noNotes: string;
    group: string;
    color: string;
    align: string;
    toNote: string;
    untitledNote: string;
    toNoteError: string;
    delete: string;
    undo: string;
    redo: string;
    zoomIn: string;
    zoomOut: string;
    zoomLevel: string;
    fit: string;
    exportImage: string;
    png: string;
    svg: string;
    exported: string;
    exportFailed: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCard: string;
    brokenTitle: string;
    brokenBody: string;
    brokenReadOnly: string;
    /** Name of an embedded canvas drawn as a picture; {{name}} is its file name. */
    figureLabel: string;
    connectSelected: string;
    /** Accessible name of a connection; {{from}} and {{to}} are its cards. */
    edgeName: string;
    create: string;
    cancel: string;
    textNode: string;
    fileNode: string;
    linkNode: string;
    groupNode: string;
    untitledGroup: string;
    missingFile: string;
    openNote: string;
    openLink: string;
    editText: string;
    groupLabel: string;
    edgeLabel: string;
    connect: string;
    colors: { none: string; '1': string; '2': string; '3': string; '4': string; '5': string; '6': string };
    aligns: { left: string; center: string; right: string; top: string; middle: string; bottom: string };
  };
  graph: {
    title: string;
    /** Row of the vault sidebar that opens the graph. */
    open: string;
    close: string;
    /** With `{{notes}}` and `{{links}}`. */
    summary: string;
    laying: string;
    failed: string;
    empty: string;
    emptyVault: string;
    searchLabel: string;
    searchPlaceholder: string;
    /** With `{{count}}`. */
    found: string;
    /** With `{{query}}`. */
    notFound: string;
    folder: string;
    allFolders: string;
    tag: string;
    allTags: string;
    orphans: string;
    journal: string;
    tagNodes: string;
    colorBy: string;
    byFolder: string;
    byTag: string;
    zoomIn: string;
    zoomOut: string;
    fit: string;
    exportPng: string;
    exportSvg: string;
    exportMenu: string;
    /** With `{{path}}`. */
    exported: string;
    exportFailed: string;
    /** Accessible name of the drawing, with `{{notes}}` and `{{links}}`. */
    canvasLabel: string;
    /** Hover card of a note, with `{{backlinks}}` and `{{outlinks}}`. */
    hover: string;
    /** Hover card of a tag, with `{{count}}`. */
    hoverTag: string;
    local: {
      pane: string;
      title: string;
      depth: string;
      noNote: string;
      alone: string;
      openFull: string;
      /** With `{{notes}}` and `{{depth}}`. */
      summary: string;
    };
  };
  commands: {
    categories: Record<CommandCategory, string>;
    /** Every command but the `insert.*` of the formatting bar, whose labels are the bar's. */
    labels: Record<Exclude<CommandId, `insert.${string}`> | 'insert.cycleTask' | 'insert.template', string>;
  };
  /** Command palette, quick switcher and vault search (features/search). */
  palette: {
    title: string;
    modes: { commands: string; notes: string; search: string };
    placeholders: { commands: string; notes: string; search: string };
    recent: string;
    noResults: string;
    noVault: string;
    openVault: string;
    indexing: string;
    tryAfterIndexing: string;
    exportWhileIndexing: string;
    createNote: string;
    notesCount: string;
    resultsCount: string;
    moreLines: string;
    line: string;
    keyboardHint: string;
    operatorsTitle: string;
    operators: { syntax: string; description: string }[];
    replace: {
      toggle: string;
      label: string;
      placeholder: string;
      include: string;
      apply: string;
      confirmTitle: string;
      confirmBody: string;
      confirm: string;
      cancel: string;
      done: string;
      failed: string;
      nothing: string;
    };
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
    /** Heading of the table of the palette's commands that have a shortcut. */
    commandShortcutsTitle: string;
    /** Under the live preview of the queries section, without an open vault. */
    liveQueriesNeedVault: string;
    /** Heading of a section's numbered tutorial. */
    stepsTitle: string;
    /** Quick start: the panel listing the features that are off. */
    offTitle: string;
    offBody: string;
    /** The button that turns one of them on, and its accessible name (`{{name}}`). */
    turnOn: string;
    turnOnLabel: string;
    resultsCount: string;
    resultsCountOne: string;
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
        steps: string[];
        snippetLabel: string;
        snippet: string;
      };
      search: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
      };
      properties: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        snippetLabel: string;
        snippet: string;
      };
      outline: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      journal: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      queries: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      templates: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      cards: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      canvas: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
      };
      history: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
      };
      scripts: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      importExport: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
      };
      assistants: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
      };
      pdf: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
        snippetLabel: string;
        snippet: string;
      };
      graph: {
        title: string;
        summary: string;
        intro: string;
        bullets: string[];
        steps: string[];
        items: { keys: string; action: string }[];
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
