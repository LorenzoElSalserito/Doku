import type { Dictionary } from '../keys.js';

export const en: Dictionary = {
  app: {
    name: 'Doku',
    loading: 'Opening workspace…',
    errorTitle: 'Something went wrong.',
    unknownError: 'Unknown error',
    skipToEditor: 'Skip to editor',
  },
  languages: {
    it: 'Italiano',
    en: 'English',
    es: 'Español',
    de: 'Deutsch',
    fr: 'Français',
    pt: 'Português',
  },
  themes: {
    light: 'Light',
    lightDescription: 'Warm Ivory — daylight editorial tone with azure accents',
    dark: 'Dark',
    darkDescription: 'Deep Slate — dim, focused tone with azure accents',
    custom: 'Custom',
    customDescription: 'An editorial palette tailored by you',
    system: 'System',
    systemDescription: 'Follow your operating system',
  },
  wizard: {
    eyebrow: 'Welcome to Doku',
    steps: {
      language: 'Language',
      theme: 'Theme',
      font: 'Font',
      confirm: 'Ready',
    },
    language: {
      title: 'Choose your language',
      subtitle: 'Doku will speak to you in the language you prefer. You can change it later.',
    },
    theme: {
      title: 'Pick the atmosphere',
      subtitle: 'Two editorial identities of equal quality. Preview updates live.',
      previewHeading: 'A page worth keeping',
      previewBody:
        'Doku treats the page as the heart of your craft. Every surface, every spacing, every line of type is tuned to let words stay in focus.',
    },
    font: {
      title: 'Choose your writing font',
      subtitle: 'Pick the typography Doku will use for the interface, editor, preview, and PDF export.',
      previewLabel: 'Preview',
      sampleText: 'A clear paragraph makes long notes easier to scan, edit, and export.',
    },
    confirm: {
      title: 'All set — open your studio',
      subtitle: 'Your preferences are saved on this device.',
      languageLabel: 'Language',
      themeLabel: 'Theme',
      fontLabel: 'Font',
      nextSteps:
        'After the wizard you land directly on the page. You can change these choices any time in Preferences.',
    },
    actions: {
      back: 'Back',
      next: 'Continue',
      finish: 'Enter Doku',
    },
  },
  workspace: {
    breadcrumbHome: 'Home',
    breadcrumbWorkspace: 'Workspace',
    untitledDocument: 'Untitled document',
    statusLocal: 'Local-first',
    statusReady: 'Shell ready',
    documentTitleLabel: 'Document title',
    documentTitlePlaceholder: 'Document Title',
    leftPanelLabel: 'Left panel',
    rightPanelLabel: 'Right panel',
    guide: 'Guide',
    export: 'Export',
    settings: 'Preferences',
    info: 'About',
    fileMenu: {
      trigger: 'File',
      newDocument: 'New document',
      openFile: 'Open file…',
      recentHeading: 'Recent',
      recentEmpty: 'No recent documents',
      openVault: 'Open vault…',
      closeVault: 'Close vault',
      recentVaultsHeading: 'Recent vaults',
    },
    tabs: {
      label: 'Open documents',
      close: 'Close document',
      closeDirtyConfirm: 'This document has unsaved changes. Close it anyway?',
      closeDirtyTitle: 'Close without saving?',
      closeDirtyAction: 'Close without saving',
      closeDirtyCancel: 'Keep editing',
      missingDocumentFile: 'The file is no longer available on disk.',
      reopenFromDisk: 'Reopen from disk',
      scrollPrev: 'Scroll tabs left',
      scrollNext: 'Scroll tabs right',
    },
    quickActions: {
      toggleShow: 'Show quick actions',
      toggleHide: 'Hide quick actions',
      barLabel: 'Markdown quick actions',
      tableButton: 'Table',
      tableRows: 'Rows',
      tableColumns: 'Columns',
      tableInsert: 'Insert table',
      h1: 'H1',
      h2: 'H2',
      bold: 'Bold',
      italic: 'Italic',
      link: 'Link',
      image: 'Image',
      bulletList: 'Bullets',
      orderedList: 'Numbered',
      checklist: 'Checklist',
      quote: 'Quote',
      inlineCode: 'Inline code',
      codeBlock: 'Code block',
      inlineFormula: 'Inline formula',
      formulaBlock: 'Formula block',
      divider: 'Divider',
      mermaidDiagram: 'Diagram',
      markmapMindmap: 'Mind map',
      chartBlock: 'Chart',
    },
    immersive: {
      enter: 'Immersive mode',
      exit: 'Exit immersive mode',
    },
    contentColors: {
      button: 'Colors',
      title: 'Content colors',
      link: 'Links',
      heading: 'Headings',
      code: 'Code blocks',
      quote: 'Quotes',
      tableHeader: 'Table header',
      tableText: 'Table text',
      math: 'Formulas',
      readable: 'Also used in the Web/print PDF. When a colour would be hard to read on the page, Doku makes it lighter or darker.',
      reset: 'Reset',
    },
    previewZoom: {
      label: 'Preview zoom',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      reset: 'Reset zoom',
      fitWidth: 'Fit width',
      fitPage: 'Fit height',
    },
    previewInvert: {
      invert: 'Invert preview colours',
      restore: 'Restore preview colours',
    },
    visualBlocks: {
      loading: 'Loading visual block…',
      fallback: 'Visual block',
      errorTitle: 'Invalid visual block',
      footnoteBack: 'Back to the footnote reference',
      mermaidLabel: 'Mermaid diagram',
      markmapLabel: 'Markmap mind map',
      chartLabel: 'Recharts chart',
    },
    workspaceExplorer: {
      title: 'Workspace',
      body: 'Files from the current document folder stay close so you can move through the project without leaving the page.',
      empty: 'No visible files in this folder yet.',
      unreadable: 'This folder could not be read. Check that it is still there and that you can open it.',
      draftHint: 'Save this draft to turn the left rail into a live workspace explorer.',
      openFolder: 'Current folder',
      newFile: 'New file',
      newFolder: 'New folder',
      newFilePrompt: 'New Markdown file name',
      newFolderPrompt: 'New folder name',
      createFileError: 'The file could not be created. Check the name and try again.',
      createFolderError: 'The folder could not be created. Check the name and try again.',
      openCreatedError: 'The file was created but could not be opened. Open it from the folder list.',
      cancel: "Cancel",
      create: "Create",
      directory: 'Folder',
      markdown: 'Markdown file',
      asset: 'Asset',
      other: 'File',
    },
    inspector: { label: 'Inspector', document: 'Document' },
    moreActions: 'More',
    projectPanelTitle: 'Your Second Mind',
    projectPanelBody:
      'This side will host navigation, recent sections and project context. For now it defines rhythm, hierarchy and breathing space.',
    projectPanelMeta: 'Panel width is already persistent across sessions.',
    outlineTitle: 'Outline placeholder',
    outlineBody: 'Headings, structure and quick jumps are available here so you can move through content without losing context.',
    notesTitle: 'Context placeholder',
    notesBody: 'Notes, metadata and editorial context can live on this side without stealing focus from the page.',
    previewTitle: 'Preview rail placeholder',
    previewBody: 'Exports, style checks and reading aids will arrive here progressively.',
    editorEyebrow: 'Writing area',
    editorBody:
      'This shell establishes the proportions, transitions and calm needed for the real Markdown workspace.',
    editorLoading: 'Preparing the page…',
    editorErrorTitle: 'The document could not be loaded',
    editorErrorBody: 'Check the file path or reopen it from the launcher.',
    outsideEditKept: 'This note also changed outside the editor, on the same lines. Your text stayed; the other version is in the history of the note.',
    outsideEditReplaced: 'This file also changed outside the editor. Your version stayed and replaced the other one.',
    leaveUnsavedTitle: 'Close without saving?',
    leaveUnsavedMessage:
      'Some changes could not be saved. Check that the folder is available and that you can write in it. If you close Doku now, those changes are lost.',
    leaveUnsavedConfirm: 'Close without saving',
    leaveUnsavedCancel: 'Keep Doku open',
    missingDocumentNotice:
      'The selected document is no longer available. Doku kept the tab open and removed the stale entry from recents.',
    save: 'Save',
    saveAs: 'Save as',
    writeMode: 'Write',
    previewMode: 'Preview',
    splitMode: 'Split',
    previewEyebrow: 'Preview',
    previewEmpty: 'Start writing and the editorial preview will appear here.',
    imageDropzoneEyebrow: 'Image drop',
    imageDropzoneTitle: 'Drop the image to import it into this document.',
    imageImportSuccess: 'Image added: {{fileName}}',
    imageImportSaveFirst: 'Save the document before importing images.',
    imageImportUnsupported: 'This image format is not supported.',
    imageImportMissingSource: 'The selected image is no longer available.',
    imageImportAllocationFailed: 'Doku could not reserve a clean local path for the image.',
    savedStatus: 'Saved',
    dirtyStatus: 'Unsaved changes',
    savingStatus: 'Saving…',
    errorStatus: 'Save error',
    savedAtLabel: 'Last saved',
    autosaveLabel: 'Autosave active',
    draftLabel: 'Draft',
    fileLabel: 'Markdown file',
    wordCountLabel: 'Words',
    charCountLabel: 'Characters',
    recentDocumentsTitle: 'Recent documents',
    recentDocumentsBody: 'Jump back into the pages you touched most recently.',
    sessionBody: 'A quick read of save state, active view, and the document local status.',
    sessionUpdatedLabel: 'Updated',
    sessionViewModeLabel: 'View',
    sessionStorageLabel: 'Storage',
    sessionStorageDraft: 'Local draft',
    sessionStorageFile: 'Linked file',
    untitledPlaceholderBody: 'A blank page, ready for the first line.',
    leftPanelToggleCollapse: 'Collapse left panel',
    leftPanelToggleExpand: 'Expand left panel',
    rightPanelToggleCollapse: 'Collapse right panel',
    rightPanelToggleExpand: 'Expand right panel',
    resizeLeftPanel: 'Resize left panel',
    resizeRightPanel: 'Resize right panel',
  },
  settings: {
    sections: {
      navLabel: 'Preference sections',
      general: 'General',
      appearance: 'Appearance',
      files: 'Files',
      advanced: 'Advanced',
    },
    title: 'Preferences',
    subtitle: 'Everything stays on this device.',
    languageLabel: 'Language',
    languageHint: 'Applied immediately, no restart needed.',
    themeLabel: 'Theme',
    themeHint: 'Light, dark, or follow your system.',
    zoomLabel: 'App zoom',
    zoomHint: 'Scales the whole interface without changing the selected Doku font.',
    restartNotice: 'Restart Doku to apply visual changes cleanly.',
    fontLabel: 'Typography',
    fontHint: 'Every font ships with Doku and works offline, grouped by kind.',
    fontLoading: 'Loading system fonts…',
    fontDefault: 'Doku default',
    fontLatexNotice: 'PDF export uses the same font for the text; code stays monospaced (JetBrains Mono when the chosen font is not).',
    fontProfileLabel: 'Font setup',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF and preview',
    fontMonoLabel: 'Code',
    fontAccessibilityLabel: 'Accessibility',
    fontAccessibilityMode: 'Use accessibility font across the interface and writing surface',
    fontProfiles: {
      professional: 'Professional',
      allPurpose: 'All-purpose',
    },
    openDefaultApps: 'Open default apps preferences',
    defaultAppLabel: 'Default app for .md files',
    defaultAppsHint: 'You can also configure Doku as the default app for .md files from your system settings.',
    uninstallPreparationLabel: 'Uninstall Preparation',
    uninstallPreparationButton: 'Uninstall Preparation',
    uninstallPreparationWorking: 'Cleaning up…',
    uninstallPreparationHint:
      'Deletes Doku settings, autosaves, logs, and local app data, then closes the app. Use this before uninstalling.',
    uninstallPreparationConfirm:
      'Permanently delete all Doku user data and close the app?',
    uninstallPreparationTitle: 'Delete all Doku data?',
    uninstallPreparationAction: 'Delete and close',
    uninstallPreparationCancel: 'Cancel',
    vault: {
      title: 'Vault',
      reopenLast: 'Reopen the last vault on startup',
      reopenLastHint: 'If the vault is no longer available, Doku still opens on your last document.',
    },
    previewFeatures: {
      title: 'Preview features',
      hint: 'The v2 features. Finished ones are on by default; you can turn them off at any time. None of them changes your files without asking you.',
      flags: {
        vault: {
          label: 'Vault',
          description: 'Open a folder as a vault with a local index of every note.',
        },
        links: {
          label: 'Links and backlinks',
          description: '[[Wikilinks]], aliases, backlinks and safe renames.',
        },
        search: {
          label: 'Search and command palette',
          description: 'Full-text search with operators, quick switcher and command palette.',
        },
        properties: {
          label: 'Properties and tags',
          description: 'Typed front matter, tags and namespaces.',
        },
        outline: {
          label: 'Outliner and blocks',
          description: 'Logseq-style blocks with ids, references and embeds.',
        },
        journal: {
          label: 'Journal and tasks',
          description: 'Daily notes, task markers, scheduled and deadline dates, agenda.',
        },
        queries: {
          label: 'Queries and views',
          description: 'Saved queries rendered as lists, tables, kanban, calendar and gallery.',
        },
        templates: {
          label: 'Templates',
          description: 'Templates, snippets and variables.',
        },
        graph: {
          label: 'Graph',
          description: 'Global and local graph of linked notes.',
        },
        cards: {
          label: 'Flashcards',
          description: 'Cards and cloze deletions with spaced repetition.',
        },
        canvas: {
          label: 'Canvas',
          description: 'Infinite canvas saved as JSON Canvas.',
        },
        pdf: {
          label: 'PDF viewer',
          description: 'Read and annotate PDFs inside the vault.',
        },
        history: {
          label: 'History and trash',
          description: 'Local version history with diff, restore and trash.',
        },
        scripts: {
          label: 'Local automations',
          description: 'Sandboxed local scripts with a restricted API.',
        },
        import: {
          label: 'Import and export',
          description: 'Import from Obsidian, Logseq and Notion; book PDF and static site.',
        },
      },
    },
    customThemeOpen: 'Edit custom theme',
    customThemeHint: 'Adjust the core palette tokens and apply them to Doku.',
    close: 'Done',
    customTheme: {
      title: 'Custom theme',
      adjusted: 'Adjusted for readability: {{ratio}}:1',
      subtitle: 'Build your own editorial palette and apply it without restarting the app.',
      reset: 'Reset',
      apply: 'Apply',
      close: 'Close',
      modeLabel: 'Theme base',
      previewLabel: 'Preview',
      fields: {
        base: 'Base',
        surface: 'Surface',
        elevated: 'Elevated',
        accent: 'Accent',
        accentSoft: 'Accent soft',
        textPrimary: 'Primary text',
        textSecondary: 'Secondary text',
        border: 'Border',
        focusRing: 'Focus ring',
      },
    },
  },
  defaultAppPrompt: {
    title: 'Set Doku as the default app for .md files',
    subtitle: 'Doku will only open your system preferences. It will not change anything silently.',
    openPreferences: 'Open system preferences',
    notNow: 'Not now',
    dontAskAgain: 'Do not ask again',
    linuxHint: 'On Linux, the exact path depends on your desktop environment.',
  },
  exportDialog: {
    title: 'Export PDF',
    subtitle: 'Choose the PDF style that fits this document and generate it locally.',
    profileLabel: 'PDF profile',
    profiles: {
      lualatex: {
        label: 'Typographic',
        title: 'PDF typographic',
        description: 'More editorial and book-like. Best when hierarchy, serif rhythm, and print tone matter most.',
      },
      weasy: {
        label: 'Web/print',
        title: 'PDF web-style',
        description: 'Closer to HTML and print CSS. Best when you want a more modern, browser-like page feel.',
      },
    },
    documentLabel: 'Document',
    outputLabel: 'Output path',
    outputHint: 'Doku is preparing the PDF and saving it to the chosen destination.',
    confirm: 'Export PDF',
    exporting: 'Exporting…',
    close: 'Close',
    successTitle: 'Export completed',
    successBody: 'The PDF was generated successfully at this path.',
    errorTitle: 'Export failed',
    errorGeneric: 'PDF export failed before the file could be generated.',
    errorGlibc:
      'PDF export needs a newer C library than this Linux system has: glibc {{required}} or later, and this system has {{system}}. Update the system, or use Doku on a more recent Linux release.',
    resultEngineLabel: 'Profile used',
    capturing: 'Rendering diagrams and charts for the PDF…',
    visualNote: 'Mermaid diagrams, Markmap mind maps and charts are embedded as pictures, exactly as the preview shows them.',
    a4Note: 'A4 sheet, mirrored binding margins, page numbers: the PDF matches the preview page.',
  },
  vault: {
    empty: {
      title: 'No vault open',
      body: 'Open a folder to link, search and find your notes again. You can keep writing single documents as always.',
      action: 'Open vault…',
      moreRecent: 'More in the File menu',
    },
    counts: {
      label: 'Vault contents',
      notes: 'Notes',
      tags: 'Tags',
      openTasks: 'Open tasks',
      warnings: 'Notes with warnings',
      warningsHint: 'Invalid front matter: these notes are indexed, but their properties need checking.',
    },
    sections: {
      files: 'Files',
    },
    index: {
      opening: 'Opening vault…',
      indexing: 'Indexing · {{indexed}} of {{total}} notes',
      indexingUnknown: 'Indexing…',
      reconciling: 'Updating the index…',
      ready: 'Index up to date',
      readyAnnouncement: 'Index ready. Notes: {{count}}',
    },
    errors: {
      title: 'Can’t read the vault',
      'not-found': 'The vault “{{name}}” is no longer available at this location.',
      'not-a-directory': 'This item isn’t a folder. Choose a folder to use as a vault.',
      'permission-denied': 'Doku doesn’t have permission to read this folder.',
      'index-failed': 'Something went wrong while indexing. Your notes have not been changed.',
      'outside-vault': 'This file is outside the open vault.',
      'no-vault-open': 'Something went wrong while indexing. Your notes have not been changed.',
      'already-exists': 'An item with this name already exists.',
      'invalid-name': 'This name can’t be used for a file.',
      'invalid-request': 'Invalid request.',
      'stale-content': 'The note changed in the meantime: refresh the list and try again.',
      retry: 'Try again',
      removeRecent: 'Remove from recents',
    },
    announce: {
      opened: 'Vault “{{name}}” opened',
    },
    warnings: {
      open: "Show the notes with warnings ({{count}})",
      title: "Notes with warnings",
      body: "Their front matter has lines Doku cannot read. The notes stay indexed; open one to fix it.",
      close: "Close",
      loading: "Loading…",
      empty: "No note has warnings now.",
      line: "line {{line}}",
      codes: {
        "frontmatter-malformed": "Front matter not readable",
        "frontmatter-unclosed": "Front matter not closed",
      },
    },
  },
  info: {
    title: 'Doku',
    subtitle: 'Your Second Mind',
    versionLabel: 'Version',
    licenseLabel: 'License',
    local: 'Everything stays on this device.',
    support: {
      title: 'Support Doku',
      body: 'Doku is free, open source and lives only on your device. A donation keeps it that way and funds the next features.',
      cta: 'Support me with a donation',
      note: 'Secure PayPal page, opens in your browser.',
    },
    reportBug: 'Report a bug',
    close: 'Close',
  },
  links: {
    pane: 'References',
    linkedTitle: 'Linked references',
    unlinkedTitle: 'Unlinked references',
    filterLabel: 'Filter references',
    filterPlaceholder: 'Filter…',
    loading: 'Loading references…',
    emptyLinked: 'No note links here yet.',
    emptyUnlinked: 'No mentions without a link.',
    emptyFilter: 'No reference matches the filter.',
    notInVault: 'Open a note from the vault to see who mentions it.',
    countLabel: '{{count}} references',
    countLabelOne: '{{count}} reference',
    openNote: 'Open “{{note}}”',
    link: 'Link',
    linkConfirmTitle: 'Link this mention?',
    linkConfirmBody: 'In “{{note}}”, the text “{{text}}” becomes a link to “{{target}}”. The visible text stays the same.',
    linkDone: 'Mention linked.',
    unsavedBlocked: 'Save your changes first in: {{titles}}.',
    rename: 'Rename or move…',
    renameTitle: 'Rename or move note',
    renameSubtitle: 'Links in other notes are updated.',
    nameLabel: 'Name',
    folderLabel: 'Folder',
    rootFolder: 'Vault root folder',
    filesHeading: 'Notes to update',
    noFiles: 'No other note links here: only the file changes.',
    fileLinks: '{{count}} links',
    fileLinksOne: "{{count}} link",
    renameConfirm: 'Rename and update',
    cancel: 'Cancel',
    snapshotNote: 'Before writing, Doku keeps a copy of every file in .doku/history.',
    renameDone: 'Note renamed. Notes updated: {{count}}.',
    planning: 'Finding the links to update…',
    missingNote: 'Missing note: click to create it',
    missingPicture: "The vault has no picture named {{name}}.",
    createConfirmTitle: 'Create this note?',
    createConfirmBody: 'Doku creates “{{name}}” in {{folder}}.',
    create: 'Create',
    ambiguous: 'Several notes have this name: {{list}}. Add the folder to the link.',
    aliasOf: 'alias of {{title}}',
    blockRef: 'block',
    followHint: 'Ctrl+click to open',
    beside: {
      pane: "Side note",
      open: "Open in a tab",
      close: "Close",
      missing: "This note or section is no longer in the vault.",
    },
    blockReferences: {
      one: "1 reference to this block",
      other: "{{count}} references to this block",
      only: "Only the references to one block",
      all: "Show all",
    },
  },
  properties: {
    pane: "Properties",
    noteSection: "Note",
    blockSection: "Block at the caret",
    namespaceSection: "Namespace",
    empty: "This note has no properties yet.",
    blockEmpty: "This block has no properties.",
    blockNone: "Put the caret in a block to see its properties.",
    blockUntitled: "Block without text",
    noDocument: "Open a note to see its properties.",
    malformed: "Some front matter lines cannot be read; Doku leaves them as they are.",
    unclosed: "The front matter opens with --- but never closes: close it in the editor to edit properties here.",
    addProperty: "Add property",
    addToBlock: "Add block property",
    keyLabel: "Property name",
    keyPlaceholder: "Name, e.g. status",
    add: "Add",
    cancel: "Cancel",
    remove: "Remove {{key}}",
    addItem: "Add a value to {{key}}",
    addItemPlaceholder: "Add…",
    removeItem: "Remove {{value}}",
    openLink: "Open {{note}}",
    linkPlaceholder: "Note name",
    emptyValue: "Empty",
    yes: "Yes",
    no: "No",
    types: {
      text: "Text",
      number: "Number",
      boolean: "Checkbox",
      date: "Date",
      datetime: "Date and time",
      list: "List",
      link: "Link",
      linkList: "Links",
    },
    mismatchType: "Expected type: {{type}}. This value is of another type.",
    mismatchValue: "Not an allowed value. Allowed: {{values}}.",
    keyProblems: {
      empty: "Write a name.",
      invalid: "“{{key}}” cannot be a name here: start with a letter or digit and avoid “:” and “#” (block properties also avoid spaces).",
      duplicate: "“{{key}}” is already there.",
    },
    schemaProblem: "Property schema in .doku/config.json: {{detail}}",
    schemaProblems: {
      "invalid-json": "the file is not valid JSON.",
      "invalid-shape": "“properties” must be an object of names and types.",
      "unknown-type": "“{{key}}” has an unknown type, “{{type}}”.",
      "invalid-entry": "“{{key}}” needs a type and, if any, a list of values.",
    },
    namespaceLabel: "Where this note sits",
    namespaceChildren: "Notes inside",
  },
  tags: {
    section: "Tags",
    treeLabel: "Tags of the vault",
    empty: "No tags yet: write #tag in a note or tags: in its front matter.",
    notesCount: "Notes: {{count}}",
    summary: "Notes: {{notes}} · tagged blocks: {{blocks}}",
    close: "Close the tag page",
    children: "Inside this tag",
    noteTagged: "Whole note",
    loading: "Loading the notes…",
    pageEmpty: "No note carries this tag any more.",
    error: "The notes of this tag could not be read. Try again in a moment.",
    openTag: "Notes tagged #{{tag}}",
    openAtLine: "open at line {{line}}",
  },
  outline: {
    toggle: "Outline mode",
    bullet: "Click to zoom into the block · drag to move it with its children",
    breadcrumb: "Path of the zoomed block",
    wholeNote: "Whole note",
    looseText: "Some text is outside the list: it stays as written, but it does not fold or move like a block.",
    convert: "Convert to blocks",
    referenceCopied: "Copied {{reference}}: paste it in any note to show this block.",
    referenceUnavailable: "Put the caret on a list item to copy its reference.",
  },
  slash: {
    tableColumn: "Column",
    items: {
      todo: "Task to do",
      doing: "Task in progress",
      later: "Task for later",
      now: "Task for now",
      done: "Task done",
      today: "Today's date",
      tomorrow: "Tomorrow's date",
      yesterday: "Yesterday's date",
      time: "Current time",
      scheduled: "Scheduled date",
      deadline: "Deadline",
      pageReference: "Link to a note",
      blockReference: "Block reference",
      pageEmbed: "Embed a note",
      blockEmbed: "Embed a block",
      table: "Table",
      query: "Query",
      template: "Template",
      card: "Flashcard",
      cloze: "Cloze",
      quote: "Quote",
      code: "Code block",
      note: "Note callout",
      tip: "Tip callout",
      important: "Important callout",
      warning: "Warning callout",
      caution: "Caution callout",
    },
  },
  embeds: {
    from: "From {{title}}",
    loop: "This embed contains itself, so it is shown only once.",
    missing: "Embedded content not found: the note, block or heading may have been renamed or removed.",
    loading: "Loading the embedded content…",
    callouts: {
      note: "Note",
      tip: "Tip",
      important: "Important",
      warning: "Warning",
      caution: "Caution",
    },
  },
  journal: {
    section: "Journal",
    today: "Today",
    view: "Journal",
    agenda: "Agenda",
    close: "Close",
    calendar: "Calendar",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    backToToday: "Back to today",
    hasNote: "daily note",
    dueCount: "{{count}} due",
    overdue: "overdue",
    dueOn: "Due on {{date}}",
    nothingDue: "Nothing due on this day.",
    summary: "{{count}} daily notes",
    summaryOne: "{{count}} daily note",
    noToday: "No note for today yet.",
    createToday: "Write today's note",
    loadOlder: "Show older days",
    loading: "Loading…",
    empty: "No daily notes yet: Ctrl/Cmd+Shift+D opens today's.",
    emptyDay: "This note is empty.",
    error: "Doku couldn't read this day.",
    dueTitle: "Deadlines and scheduled",
    dueHint: "From every note of the vault; not written in this file.",
    openNote: "Open {{title}}",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} open tasks",
    summaryOne: "{{count}} open task",
    groupBy: "Group by",
    groups: {
      none: "Date",
      note: "Note",
      tag: "Tag",
      priority: "Priority",
    },
    buckets: {
      overdue: "Overdue",
      today: "Today",
      upcoming: "Next 7 days",
      later: "Later",
      undated: "No date",
    },
    noTag: "No tag",
    noPriority: "No priority",
    empty: "No open tasks. Write TODO at the start of a block, or press Ctrl/Cmd+Enter on it.",
    loading: "Loading the tasks…",
    error: "Doku couldn't read the tasks.",
    openAt: "Open {{title}} at line {{line}}",
  },
  tasks: {
    markers: {
      TODO: "To do",
      DOING: "Doing",
      LATER: "Later",
      NOW: "Now",
      WAITING: "Waiting",
      "IN-PROGRESS": "In progress",
      DONE: "Done",
      CANCELED: "Canceled",
      CANCELLED: "Canceled",
    },
    markDone: "Mark as done: {{text}}",
    markOpen: "Mark as not done: {{text}}",
    scheduled: "Scheduled",
    deadline: "Deadline",
    priority: "Priority {{priority}}",
    stale: "The note changed in the meantime, so the task was left as it is.",
    unsaved: "{{title}} has unsaved changes: complete the task in the open note.",
    failed: "Doku couldn't change the task.",
    removeDate: "Remove the date",
  },
  queries: {
    untitled: "Query",
    count: "{{count}} results",
    countOne: "1 result",
    countLimited: "{{count}} of {{total}} results",
    loading: "Running the query…",
    empty: "Nothing matches this query.",
    failed: "Doku couldn't run this query.",
    openAsNote: "Open as note",
    savedAs: "Saved as {{title}} in the Views folder.",
    views: {
      list: "List",
      table: "Table",
      kanban: "Kanban",
      calendar: "Calendar",
      gallery: "Gallery",
    },
    fields: {
      title: "Title",
      path: "Path",
      tags: "Tags",
      created: "Created",
      modified: "Modified",
      text: "Block",
      task: "Task",
      priority: "Priority",
      scheduled: "Scheduled",
      deadline: "Deadline",
    },
    noValue: "No value",
    yes: "Yes",
    no: "No",
    compact: "Compact rows",
    sortBy: "Sort by {{field}}",
    resize: "Width of the {{field}} column",
    editCell: "{{field}} of {{title}}",
    openNote: "Open {{title}}",
    moveHint: "Drag a card to another column, or press Alt+← or Alt+→ on it.",
    movedTo: "Moved to {{value}}.",
    month: "Month",
    week: "Week",
    previous: "Previous",
    next: "Next",
    today: "Today",
    openDay: "Open the note of {{date}}",
    more: "+{{count}} more",
    dayHint: "Drag an item to another day, or press Alt with the arrow keys on it. Click a day to open its note.",
    advanced: "Advanced queries (#+BEGIN_QUERY) are not supported: the query is shown as code. Rewrite it as a {{query …}} or a doku-query block.",
    errorTitle: "This query has an error",
    errorAt: "Line {{line}}, column {{column}}",
    errors: {
      empty: "The query is empty.",
      "too-long": "The query is too long.",
      "too-deep": "The query nests too many parentheses.",
      "unclosed-paren": "A parenthesis is not closed.",
      "unexpected-close": "There is one closing parenthesis too many.",
      "unclosed-string": "A quote is not closed.",
      "unclosed-link": "A [[link]] is not closed.",
      "unknown-filter": "Unknown filter: {{detail}}.",
      "missing-argument": "{{detail}} needs a value.",
      "bad-argument": "Value not allowed here: {{detail}}.",
      "bad-date": "Not a date: {{detail}}. Write today, -7d, +2w or 2026-10-01.",
      "unknown-key": "Unknown key: {{detail}}. Use from, where, sort, group, view, columns, limit, title or date.",
      "duplicate-key": "{{detail}} is written twice.",
      "bad-value": "Value not allowed: {{detail}}.",
      "bad-line": "Write \"key: value\" or a \"- item\" of a list: {{detail}}.",
      "bad-condition": "Write a condition as \"field operator value\": {{detail}}.",
      "unknown-operator": "Unknown operator: {{detail}}. Use =, !=, <, <=, >, >=, contains, startswith, exists, between or in.",
      "kanban-group": "A kanban needs \"group:\" with the property that makes the columns.",
    },
    viewsTitle: "Views",
    noViews: "Notes made of one query appear here.",
  },
  templates: {
    insertTitle: "Insert template",
    newTitle: "New note from template",
    search: "Find a template",
    name: "Name of the note",
    namePlaceholder: "Meeting with Acme",
    nameRequired: "Give the new note a name.",
    inFolder: "In {{folder}}",
    root: "the vault root",
    untitled: "Untitled",
    empty: "No templates yet. Notes in the templates folder of the vault are templates.",
    noMatch: "No template matches.",
    loading: "Loading…",
    count: "{{count}} templates",
    countOne: "1 template",
    preview: "Preview",
    previewEmpty: "Choose a template to see it here.",
    insert: "Insert",
    create: "Create note",
    cancel: "Cancel",
    created: "{{title}} created from {{template}}.",
    failed: "Doku couldn't use this template.",
    exists: "A note with this name already exists here.",
    invalidName: "This name cannot be used for a note.",
    noEditor: "Open a note in the editor to insert a template.",
    hint: "↑ ↓ to choose, Enter to confirm, Esc to close",
  },
  assistants: {
    title: "AI assistants",
    description: "Let an assistant on this computer, such as Claude or Codex, work with a vault through MCP. Doku shares nothing until you turn a vault on here.",
    notice: "What an assistant reads is sent to the company that runs it.",
    empty: "Open a vault first: it will be listed here.",
    accessLabel: "Access to {{name}}",
    off: "Off",
    read: "Read",
    write: "Read and write",
    readHint: "It can search and read the notes, not change them.",
    writeHint: "It can also create notes, add text, set properties and complete tasks. It cannot delete or rename. The previous text stays in the history of the note.",
    connect: "Connect an assistant",
    formatLabel: "Assistant",
    others: "Others",
    formats: {
      claude: "Run this command in a terminal, once.",
      codex: "Add these lines to ~/.codex/config.toml.",
      json: "For Claude Desktop, Gemini CLI and other assistants: add this to their MCP configuration file.",
    },
    configLabel: "Configuration to copy",
    copy: "Copy",
    copied: "Copied",
    unavailable: "Doku could not prepare the server for assistants. Restart Doku and try again.",
  },
  snippets: {
    title: "Snippets",
    description: "Texts you insert often. Each one is a command of the palette, with an optional shortcut, and takes the same variables as templates.",
    empty: "No snippets yet.",
    add: "Add snippet",
    untitled: "New snippet",
    name: "Name",
    namePlaceholder: "Signature",
    shortcut: "Shortcut",
    shortcutNone: "None",
    shortcutRecord: "Press the keys…",
    shortcutClear: "Remove the shortcut",
    body: "Text",
    bodyHint: "Variables: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{today}}, {{title}}, {{selection}}, {{cursor}}, {{prop:key}}, {{uuid}}",
    remove: "Delete {{name}}",
    conflict: "{{shortcut}} is already used by {{command}}.",
    reserved: "{{shortcut}} is kept for editing text (copy, paste, undo…): choose another one.",
    noEditor: "Open a note in the editor to insert a snippet.",
  },
  cards: {
    title: "Flashcards",
    section: "Cards",
    review: "Review",
    reviewTag: "Review #{{tag}}",
    counts: "Due: {{due}} · new: {{new}} · all: {{total}}",
    tagCounts: "#{{tag}}: {{due}} due of {{total}}",
    none: "No cards yet: add #card to a block, and write the answer in the blocks under it.",
    nothingDue: "Nothing to review today.",
    progress: "Card {{current}} of {{total}}",
    show: "Show answer",
    noBack: "No answer is written under this card.",
    source: "From {{title}}",
    interval: "{{count}} d",
    intervalLabel: "Next review in days: {{count}}",
    doneTitle: "Session done",
    done: "Cards reviewed: {{count}}",
    doneGrades: "Forgot {{again}} · hard {{hard}} · good {{good}} · easy {{easy}}",
    close: "Close",
    failed: "The cards could not be loaded.",
    saveFailed: "The answer could not be saved.",
    unsaved: "“{{title}}” has unsaved changes: save it to keep this card’s progress, or skip the card.",
    stale: "This card changed in its note since the review started. Skip it, or close the review and open the note.",
    skip: "Skip",
    hidden: "hidden answer",
    macro: "Cards: {{due}} to review out of {{total}}",
    macroReview: "Review these cards",
    macroError: "Cards: {{message}}",
    keys: "Space shows the answer · 1 to 4 answer",
    grades: {
      again: "Forgot",
      hard: "Hard",
      good: "Good",
      easy: "Easy",
    },
  },
  history: {
    title: "History",
    heading: "History of {{title}}",
    close: "Close the history",
    loading: "Reading the history…",
    failed: "The history of this note could not be read.",
    versions: "Versions",
    commits: "Git commits",
    noVersions: "No earlier versions yet. Doku keeps one each time the note changes.",
    versionAria: "Version of {{time}}, {{size}}",
    commitAria: "Commit of {{time}} by {{author}}: {{subject}}",
    left: "This version",
    right: "Now",
    same: "This version is the same as the note now.",
    summary: "Changed lines: {{removed}} in this version, {{added}} now",
    unchanged: "Show the unchanged lines ({{count}})",
    restore: "Restore this version",
    restoreTitle: "Restore the version of {{time}}?",
    restoreMessage: "The note goes back to this text. What it says now is kept in its history.",
    restoreConfirm: "Restore",
    cancel: "Cancel",
    restored: "Restored the version of {{time}}.",
    failedRestore: "The version could not be restored.",
    openAsNote: "Open as a new note",
    openedAsNote: "Saved this version as {{name}}.",
    copyName: "{{title}} (version {{time}})",
    failedOpen: "The version could not be saved as a note.",
    noteUnsaved: "Save {{title}} first: the history works on the saved note.",
    failedVersion: "This version could not be read.",
    autoCommitAsk: "This vault asks for a Git commit every {{minutes}} minutes. Doku makes them only once you allow it on this computer.",
    autoCommitAllow: "Allow on this computer",
    autoCommitOn: "Doku commits this vault to Git every {{minutes}} minutes on this computer.",
    autoCommitStop: "Stop the commits",
    autoCommitBlocked: "This vault asks for a Git commit every {{minutes}} minutes, but its repository runs its own filter commands or keeps its Git data elsewhere, so Doku makes no automatic commits here.",
    more: "Show more lines ({{count}})",
  },
  trash: {
    title: "Trash",
    empty: "The trash is empty. Deleted notes wait here until you empty it.",
    moveToTrash: "Move to trash",
    moved: "{{name}} is in the trash.",
    restoreAria: "Restore {{name}}",
    restored: "{{name}} is back.",
    restoredAs: "{{name}} is back as {{path}}: its place was taken.",
    deleteAria: "Delete {{name}} for good",
    deleteTitle: "Delete {{name}} for good?",
    deleteMessage: "It leaves the vault and cannot be restored.",
    emptyTrash: "Empty the trash",
    emptyTitle: "Empty the trash?",
    emptyMessage: "Everything in the trash leaves the vault and cannot be restored.",
    deleteConfirm: "Delete",
    cancel: "Cancel",
    deletedAt: "Deleted {{time}} from {{folder}}",
    root: "the top of the vault",
    failed: "{{name}} could not be moved to the trash.",
    failedRestore: "{{name}} could not be restored.",
    failedDelete: "Deleting from the trash failed.",
    unsaved: "Save {{title}} first, then move it to the trash.",
  },
  book: {
    title: "Export a book",
    subtitle: "Several notes in one PDF: a title page, the contents, and links that jump between chapters.",
    sourceHeading: "Notes",
    modes: {
      pick: "Pick",
      folder: "Folder",
      query: "Query",
      contents: "Contents note",
    },
    modeHints: {
      pick: "Search the vault and add notes one by one.",
      folder: "Every note of a folder and its subfolders, in path order.",
      query: "The notes a query finds, in the order it gives.",
      contents: "The notes a note links to, in the order of its links.",
    },
    searchLabel: "Search notes",
    searchPlaceholder: "Title or path",
    contentsLabel: "Note with the contents",
    add: "Add",
    addNamed: "Add {{title}}",
    added: "Added",
    useLinks: "Add its links",
    useLinksNamed: "Add the notes {{title}} links to",
    moreMatches: "{{count}} more: narrow the search to see them.",
    noMatches: "No notes match.",
    loading: "Loading the notes…",
    folderLabel: "Folder",
    vaultRoot: "The whole vault",
    addFolder: "Add the notes ({{count}})",
    queryLabel: "Query, written as in a doku-query block",
    queryPlaceholder: "from: notes\nwhere:\n  - tags contains \"book\"\nsort: [title asc]",
    runQuery: "Add the results",
    queryEmpty: "The query finds no notes.",
    linksEmpty: "This note links to no other note.",
    bookHeading: "The book",
    titleLabel: "Title",
    subtitleLabel: "Subtitle",
    authorLabel: "Author",
    optional: "optional",
    tocLabel: "Table of contents",
    tagIndexLabel: "Tag index at the end",
    chapters: "Chapters: {{count}}",
    clear: "Remove all",
    empty: "No chapters yet. Add notes from the list on the left.",
    reorderHint: "Drag a chapter to move it, or focus it and press Alt with the arrow keys.",
    moveUp: "Move {{title}} up",
    moveDown: "Move {{title}} down",
    remove: "Remove {{title}}",
    moved: "{{title}} is now chapter {{position}}.",
    cancel: "Cancel",
    continue: "Continue to the PDF…",
    preparing: "Preparing the chapters…",
    contentsTitle: "Contents",
    tagIndexTitle: "Tag index",
    errors: {
      read: "Doku could not read “{{title}}”. Check that the note is still in the vault.",
      generic: "Something went wrong. Try again.",
    },
  },
  vaultExport: {
    title: "Export the vault",
    subtitle: "A copy of every note, as a website or as Markdown files. The vault itself does not change.",
    formatHeading: "Format",
    formats: {
      site: {
        name: "Website",
        hint: "Pages that open in any browser, even offline, with links between notes, a list of the notes that link to each page, and a search.",
      },
      markdown: {
        name: "Markdown files",
        hint: "The notes as plain files with their attachments, for another app or an archive.",
      },
    },
    siteTitleLabel: "Site title",
    linksHeading: "Links between notes",
    linkStyles: {
      wiki: {
        name: "Wikilinks",
        hint: "[[Note]], the way Doku and Obsidian write them.",
      },
      relative: {
        name: "Markdown links",
        hint: "[Note](Note.md), read by any Markdown app.",
      },
    },
    destinationHeading: "Folder",
    destinationHint: "A new or empty folder outside the vault.",
    chooseFolder: "Choose folder…",
    noFolder: "No folder chosen",
    cancel: "Cancel",
    close: "Close",
    export: "Export",
    showFolder: "Show folder",
    preparing: "Preparing the notes",
    writing: "Writing the files",
    progress: "{{done}} of {{total}}",
    doneSite: "Website ready: {{pages}} {{pages:page|pages}} and {{files}} {{files:file|files}}.",
    doneMarkdown: "Export ready: {{pages}} {{pages:note|notes}} and {{files}} other {{files:file|files}}.",
    site: {
      search: "Search",
      searchPlaceholder: "Search the notes",
      noResults: "No notes found.",
      backlinks: "Linked from",
      allNotes: "All notes",
      theme: "Dark theme",
      vaultRoot: "Vault",
      skipToContent: "Skip to content",
    },
    errors: {
      'no-vault': "Open a vault first.",
      'destination-not-empty': "This folder is not empty. Choose a new or empty folder.",
      'destination-in-vault': "This folder is inside the vault. Choose one outside it.",
      'write-failed': "Doku could not write the export. Check that the folder can be written to.",
      busy: "Another export is running. Wait for it to finish.",
      'runtime-missing': "Doku cannot find the tools it needs to write the website. Reinstall Doku and try again.",
      empty: "The vault has no notes to export.",
      read: "Doku could not read “{{title}}”. Check that the note is still in the vault.",
    },
  },
  importer: {
    title: "Import notes",
    stepLabel: "Step {{step}} of 3: {{name}}",
    steps: {
      source: "Source",
      report: "Report",
      destination: "Destination",
    },
    sourceHeading: "Where do the notes come from?",
    kinds: {
      obsidian: {
        name: "Obsidian",
        hint: "A vault folder.",
        empty: "Choose the folder of the vault.",
      },
      logseq: {
        name: "Logseq",
        hint: "A graph folder, with pages and journals.",
        empty: "Choose the folder of the graph.",
      },
      notion: {
        name: "Notion",
        hint: "A ZIP archive exported as “Markdown & CSV”.",
        empty: "Choose the archive Notion exported.",
      },
    },
    chooseFolder: "Choose folder…",
    chooseArchive: "Choose archive…",
    archiveFilter: "ZIP archives",
    readOnly: "Doku only reads the source: nothing in it changes.",
    reading: "Reading…",
    next: "Next",
    back: "Back",
    cancel: "Cancel",
    close: "Close",
    reportHeading: "What will be imported",
    summary: {
      notes: "Notes",
      attachments: "Other files",
      journals: "Daily notes",
      databases: "Databases",
    },
    allClear: "Everything converts as it is.",
    warningsTitle: "Converted, with something to know",
    skippedTitle: "Not imported",
    issues: {
      renamed: "Names changed so they work on every system: {{count}}",
      "org-not-supported": "Org-mode pages, which Doku does not convert: {{count}}",
      "whiteboard-not-supported": "Logseq whiteboards, which Doku does not convert: {{count}}",
      "advanced-query-kept": "Advanced queries kept as code, not run: {{count}}",
      "inline-field-kept": "Notes with Dataview fields inside a line, kept as text: {{count}}",
      "app-file-skipped": "Folders of the app’s own settings, left out: {{count}}",
      "link-not-found": "Links to files that are not in the source: {{count}}",
      "row-without-page": "Database rows without a page, made into notes: {{count}}",
      unreadable: "Files that could not be read: {{count}}",
      "link-skipped": "Links to other folders, not followed: {{count}}",
      "too-large": "Files too large to import: {{count}}",
    },
    issueDetail: "→ {{detail}}",
    moreIssues: "and {{count}} more",
    destinationHeading: "Where should the new vault go?",
    destinationHint: "Choose a new or empty folder. Doku writes the notes there, then you can open it as a vault.",
    chooseDestination: "Choose folder…",
    noDestination: "No folder chosen yet.",
    importAction: "Import",
    writing: "Importing",
    progress: "{{done}} of {{total}} files written",
    done: "Imported {{notes}} {{notes:note|notes}} and {{attachments}} other {{attachments:file|files}}.",
    openVault: "Open the vault",
    bookmarksTitle: "Bookmarks",
    errors: {
      "source-not-found": "The source cannot be found any more. Choose it again.",
      "not-a-zip": "This file is not a ZIP archive. In Notion, export as “Markdown & CSV” and choose the .zip it makes.",
      "too-large": "The source is too large to import at once.",
      corrupt: "The archive is damaged. Export it again.",
      "destination-not-empty": "This folder is not empty. Choose a new or empty folder.",
      "destination-in-source": "The new vault cannot be inside the source, nor the source inside it. Choose another folder.",
      "write-failed": "Doku could not write the notes there. Check the free space and the folder’s permissions.",
      busy: "Another import is running. Wait for it to finish.",
    },
  },
  scripts: {
    title: "Scripts",
    intro: "Scripts are .js files in the .doku/scripts folder of the vault. They run only once you allow them on this computer, inside a sandbox: they can read and write notes, never the network or other files.",
    empty: "This vault has no scripts yet. Add a .js file to its .doku/scripts folder; the Guide shows the API and three examples.",
    guide: "Open the Guide",
    allowAria: "Allow {{script}} on this computer",
    writes: "Writes to notes",
    writesAsk: "Ask first",
    writesAllow: "Without asking",
    changedHint: "Its text changed since you allowed it, so it does not run.",
    allowAgain: "Allow this version",
    startAgain: "Start again",
    limitHint: "Up to 16 scripts run at once: turn one off to allow this one.",
    limitWaiting: "Allowed, but waiting: up to 16 scripts run at once. Turn another one off to start this one.",
    tooLargeHint: "Over 256 KB: Doku does not run it.",
    noDescription: "No description.",
    commands: "Commands: {{list}}",
    errorTimeout: "It ran longer than 2 seconds and was stopped.",
    errorMemory: "It used more memory than allowed and was stopped.",
    errorStopped: "Doku stopped the scripts after a problem. Turn a script off and on again to restart it.",
    errorOwn: "Error: {{message}}",
    activity: "Recent writes",
    activityEmpty: "No script has written to a note yet.",
    activityRow: "{{script}} wrote {{note}}",
    close: "Close",
    notice: "{{script}}: {{text}}",
    failedNotice: "{{script}} ran into a problem: {{message}}",
    promptTitle: "{{script}} asks",
    promptOk: "OK",
    promptCancel: "Cancel",
    writeTitle: "Let a script write?",
    writeMessage: "{{script}} wants to change the note {{note}}.",
    createMessage: "{{script}} wants to create the note {{note}}.",
    writeAllow: "Allow",
    writeDeny: "Don't allow",
    commandCategory: "Scripts",
    listAria: "Scripts of the vault",
    status: { off: "Not allowed", waiting: "Waiting for the index", running: "Running", changed: "Changed", failed: "Stopped", 'too-large': "Too large" },
  },
  pdf: {
    fileLabel: "PDF",
    title: "PDF",
    opening: "Opening the PDF…",
    failed: "This PDF could not be opened. It may be damaged, protected by a password or larger than 200 MB.",
    close: "Close the PDF",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fitWidth: "Fit to width",
    zoomValue: "{{value}} %",
    page: "Page",
    pageOf: "of {{count}}",
    previousPage: "Previous page",
    nextPage: "Next page",
    searchLabel: "Search in the PDF",
    searchPrevious: "Previous match",
    searchNext: "Next match",
    highlightMatch: "Highlight the match",
    found: "{{current}} of {{count}}",
    notFound: "No match for “{{query}}”",
    invert: "Invert colors",
    sidebar: "Outline and highlights",
    outline: "Outline",
    highlights: "Highlights",
    noOutline: "This PDF has no outline.",
    noHighlights: "No highlights yet. Select some text and choose Highlight, or draw an area.",
    highlight: "Highlight",
    highlightArea: "Highlight an area",
    color: "Highlight color",
    areaLabel: "Area on page {{page}}",
    openBlock: "Open in the annotations note",
    remove: "Remove the highlight",
    added: "Highlight added to {{note}}.",
    failedHighlight: "The highlight could not be saved.",
    failedRemove: "The highlight could not be removed.",
    noteUnsaved: "Save {{title}} first: it has changes that are not saved yet.",
    colorValue: "Highlight color: {{color}}",
    missing: "{{name}} is not in the vault.",
    pageAria: "Page {{page}}",
    highlightAria: "Highlight on page {{page}}: {{text}}",
    keys: "Select text and press H to highlight it, or find text with Ctrl+F and press H to highlight the match. Page Up and Page Down turn the pages, plus and minus zoom, Escape leaves area mode or closes the PDF.",
    colors: { yellow: "Yellow", green: "Green", blue: "Blue", red: "Red", purple: "Purple" },
  },
  canvas: {
    newCanvas: "New canvas",
    newCanvasPrompt: "Name of the new canvas",
    createError: "The canvas could not be created.",
    fileLabel: "Canvas",
    label: "Canvas {{name}}: {{nodes}} {{nodes:card|cards}} and {{edges}} {{edges:connection|connections}}.",
    keys: "Double-click the board or press N to add a card. Tab moves between cards and then connections, arrows move the selected ones and Shift with the arrows resizes a card, Enter edits or opens them, Delete removes them. C connects the two selected cards. Plus and minus zoom, 0 fits the board to the view.",
    nodeRole: "card",
    selectedCount: "{{count}} cards selected",
    toolbar: "Canvas tools",
    addText: "Add card",
    addNote: "Add note",
    addLink: "Add web page",
    linkPrompt: "Web address",
    linkInvalid: "Write a web address starting with http:// or https://.",
    add: "Add",
    noteSearch: "Find a note",
    noNotes: "No notes found.",
    group: "Group",
    color: "Color",
    align: "Align",
    toNote: "Turn into note",
    untitledNote: "Untitled",
    toNoteError: "The note could not be created.",
    delete: "Delete",
    undo: "Undo",
    redo: "Redo",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    zoomLevel: "{{percent}}%",
    fit: "Fit to view",
    exportImage: "Save as image",
    png: "PNG image",
    svg: "SVG image",
    exported: "Saved to {{path}}",
    exportFailed: "The image could not be saved.",
    emptyTitle: "An empty canvas",
    emptyBody: "Double-click anywhere to add a card, or drag a note here from the vault panel.",
    emptyCard: "Empty card",
    brokenTitle: "This canvas could not be read.",
    brokenBody: "A copy of the file was kept as {{name}}; what you add now replaces it.",
    brokenReadOnly: "No copy of the file could be made, so it is shown read-only and left as it is.",
    figureLabel: "Canvas {{name}}",
    connectSelected: "Connect the two selected cards",
    edgeName: "Connection from {{from}} to {{to}}",
    create: "Create canvas",
    cancel: "Cancel",
    textNode: "Card",
    fileNode: "Note {{name}}",
    linkNode: "Web page {{url}}",
    groupNode: "Group {{label}}",
    untitledGroup: "Group",
    missingFile: "{{name}} is not in the vault.",
    openNote: "Open {{name}}",
    openLink: "Open in browser",
    editText: "Card text",
    groupLabel: "Group name",
    edgeLabel: "Connection label",
    connect: "Drag to another card to connect",
    colors: { none: "No color", '1': "Red", '2': "Orange", '3': "Yellow", '4': "Green", '5': "Cyan", '6': "Purple" },
    aligns: { left: "Left edges", center: "Centers", right: "Right edges", top: "Top edges", middle: "Middles", bottom: "Bottom edges" },
  },
  graph: {
    title: "Graph",
    open: "Graph",
    close: "Close the graph",
    summary: "Notes: {{notes}} · links: {{links}}",
    laying: "Laying out the graph…",
    failed: "The graph could not be loaded. Try again in a moment.",
    empty: "No note matches these filters.",
    emptyVault: "No notes in this vault yet: the graph appears with the first one.",
    searchLabel: "Find in the graph",
    searchPlaceholder: "Find a note…",
    found: "Found: {{count}} · Enter opens the first",
    notFound: "No note matches “{{query}}”.",
    folder: "Folder",
    allFolders: "Whole vault",
    tag: "Tag",
    allTags: "Every tag",
    orphans: "Notes without links",
    journal: "Daily notes",
    tagNodes: "Tags as nodes",
    colorBy: "Color by",
    byFolder: "Folder",
    byTag: "Tag",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to view",
    exportPng: "Save as PNG",
    exportSvg: "Save as SVG",
    exportMenu: "Save as image",
    exported: "Graph saved to {{path}}.",
    exportFailed: "The graph could not be saved.",
    canvasLabel: "Graph of {{notes}} {{notes:note|notes}} and {{links}} {{links:link|links}}. Arrow keys move it, plus and minus zoom, 0 fits it to the view.",
    hover: "Backlinks: {{backlinks}} · links out: {{outlinks}}",
    hoverTag: "Notes: {{count}}",
    local: {
      pane: "Graph",
      title: "Local graph",
      depth: "Depth",
      noNote: "Open a note of the vault to see the notes around it.",
      alone: "No links to or from this note yet.",
      openFull: "Open the full graph",
      summary: "Notes: {{notes}} · depth {{depth}}",
    },
  },
  commands: {
    categories: {
      search: 'Search',
      file: 'File',
      tabs: 'Tabs',
      view: 'View',
      insert: 'Insert',
      vault: 'Vault',
      app: 'Doku',
    },
    labels: {
      'search.commands': 'Command palette',
      'search.notes': 'Go to note…',
      'search.text': 'Search in the vault',
      'search.replace': 'Replace in the vault',
      'file.new': 'New document',
      'file.open': 'Open file…',
      'file.save': 'Save',
      'file.saveAs': 'Save as…',
      'file.export': 'Export to PDF…',
      'file.exportBook': "Export a book…",
      'tabs.next': 'Next tab',
      'tabs.previous': 'Previous tab',
      'tabs.close': 'Close tab',
      'view.write': 'Write view',
      'view.split': 'Split view',
      'view.preview': 'Preview view',
      'view.leftPanel': 'Show or hide the left panel',
      'view.rightPanel': 'Show or hide the right panel',
      'view.quickActions': 'Show or hide the formatting bar',
      'view.immersive': 'Immersive reading',
      'view.outline': "Outline mode on or off",
      'insert.cycleTask': "Cycle task: to do, doing, done",
      'vault.open': 'Open vault…',
      'vault.close': 'Close vault',
      'vault.rename': 'Rename or move note…',
      'vault.copyBlockReference': "Copy block reference",
      'vault.today': "Today's journal",
      'vault.journal': "Journal",
      'insert.template': "Insert template",
      'vault.newFromTemplate': "New note from template",
      'vault.agenda': "Agenda",
      'vault.graph': "Graph",
      'vault.reviewCards': "Review flashcards",
      'vault.newCanvas': "New canvas",
      'vault.history': "Note history",
      'vault.trash': "Move note to trash",
      'vault.scripts': "Manage scripts…",
      'vault.import': "Import notes…",
      'vault.export': "Export the vault…",
      'app.guide': 'Guide',
      'app.settings': 'Preferences',
      'app.about': 'About Doku',
    },
  },
  palette: {
    title: 'Command palette',
    modes: {
      commands: 'Commands',
      notes: 'Notes',
      search: 'Search',
    },
    placeholders: {
      commands: 'Type a command…',
      notes: 'Go to a note by title or alias…',
      search: 'Search the vault: words, "phrases", tag:, path:…',
    },
    recent: 'Recent',
    noResults: 'Nothing matches.',
    noVault: 'Open a vault to find notes and search their text.',
    openVault: 'Open vault…',
    indexing: 'Doku is indexing the vault: results will appear in a moment.',
    tryAfterIndexing: 'Doku is still indexing the vault: try again in a moment.',
    exportWhileIndexing: 'Doku is still indexing the vault. Export again in a moment: some links and embedded content would be missing now.',
    createNote: 'Create note “{{name}}”',
    notesCount: 'Notes: {{count}}',
    resultsCount: 'Notes: {{count}} · lines: {{lines}}',
    moreLines: '+{{count}} more in this note',
    line: 'Line {{line}}',
    keyboardHint: '↑ ↓ move · Enter opens · Tab switches section · Esc closes',
    operatorsTitle: 'Search operators',
    operators: [
      {
        syntax: '"exact phrase"',
        description: 'the words side by side, in this order',
      },
      {
        syntax: '-word',
        description: 'notes without this word (also -"phrase")',
      },
      {
        syntax: 'tag:name',
        description: 'notes with this tag or one nested under it',
      },
      {
        syntax: 'path:folder',
        description: 'notes whose path contains this text',
      },
      {
        syntax: 'prop:key=value',
        description: 'notes with this property value; prop:key for any value',
      },
      {
        syntax: 'task:todo',
        description: 'notes with open tasks; task:done for completed ones',
      },
      {
        syntax: 'has:link',
        description: 'notes with links; also has:image, has:tag, has:alias, has:task, has:canvas',
      },
    ],
    replace: {
      toggle: 'Replace',
      label: 'Replace with',
      placeholder: 'New text',
      include: 'Include {{name}}',
      apply: 'Replace all ({{count}})',
      confirmTitle: 'Replace in the vault?',
      confirmBody: 'New text: “{{text}}”. Occurrences: {{count}} · notes: {{files}}. Doku first keeps a copy of each note in .doku/history.',
      confirm: 'Replace',
      cancel: 'Cancel',
      done: 'Done. Occurrences replaced: {{count}} · notes updated: {{files}}.',
      failed: 'Nothing was replaced: {{error}}',
      nothing: 'The replacement applies to the words and phrases you search for: type at least one.',
    },
  },
  supportPrompt: {
    title: 'Doku lives thanks to the people who use it',
    lead: 'Doku is free and open source, with no ads and no tracking: your documents stay on your device.',
    body: 'Fixes, new features and upkeep on Linux, Windows and macOS are funded by donations from its users. If Doku is useful to you, this is a good moment to lend a hand: even a small amount makes a difference.',
    signature: 'Thank you, Lorenzo',
    tiersLabel: 'Choose how much to give',
    suggested: 'Suggested',
    effects: {
      5: 'An evening of fixes',
      10: 'A new feature, sooner',
      25: 'A month of upkeep on three systems',
      50: 'A funded development sprint',
    },
    other: 'Other amount',
    otherEffect: 'Choose the sum on PayPal',
    donate: 'Donate {{amount}}',
    donateOther: 'Donate with PayPal',
    later: 'Later',
    note: 'PayPal opens in your browser. This appeal returns once a month.',
    thanksTitle: 'Thank you so much',
    thanksBody: 'PayPal has opened in your browser. Your support keeps Doku free and alive.',
    close: 'Close',
  },
  fontCatalog: {
    categories: {
      sans: 'Sans serif',
      serif: 'Serif',
      monospace: 'Monospace',
      accessibility: 'Accessibility',
    },
    use: {
      'Inter': 'Modern interfaces and desktop apps',
      'Roboto': 'General-purpose interface text',
      'Open Sans': 'Professional apps and documents',
      'IBM Plex Sans': 'Enterprise software and product copy',
      'Ubuntu': 'Friendly desktop notes',
      'Source Sans 3': 'Long documents and interfaces',
      'Work Sans': 'Screen headings and UI',
      'Nunito': 'Informal, soft-toned notes',
      'Manrope': 'Minimal interfaces and dashboards',
      'Source Serif 4': 'Reports, manuals, professional PDFs',
      'Merriweather': 'Readable print and PDF pages',
      'Lora': 'Editorial long-form documents',
      'Libre Baskerville': 'Classic formal PDFs',
      'EB Garamond': 'Books, essays, classic PDFs',
      'Crimson Pro': 'Fiction and manuscripts',
      'Playfair Display': 'Editorial headings and covers',
      'JetBrains Mono': 'Code and technical data',
      'Fira Code': 'Code with ligatures',
      'Roboto Mono': 'Tables and code',
      'Source Code Pro': 'Code and technical documentation',
      'Inconsolata': 'Compact code and tables',
      'OpenDyslexic': 'Dyslexia-friendly reading',
      'Atkinson Hyperlegible': 'High legibility for everyone',
      'Lexend': 'Fluent reading, less fatigue',
      'Noto Sans': 'Universal coverage, any language',
      'Montserrat': 'Geometric headings and posters',
      'Raleway': 'Elegant titles and covers',
      'Rubik': 'Rounded, friendly interfaces',
      'Karla': 'Compact grotesque for notes',
      'Public Sans': 'Neutral institutional documents',
      'Outfit': 'Modern geometric headings',
      'DM Sans': 'Clean interface and body text',
      'Figtree': 'Light, friendly interface text',
      'Noto Serif': 'Universal serif for any language',
      'Literata': 'Long-form reading and e-books',
      'Bitter': 'Slab serif for screen reading',
      'Alegreya': 'Literary prose and essays',
      'Vollkorn': 'Classic body text with warmth',
      'Newsreader': 'Editorial and news typography',
      'Cormorant Garamond': 'Display serif for covers',
      'Red Hat Mono': 'Compact, legible code',
      'Atkinson Hyperlegible Next': 'Maximum legibility, more weights',
    },
    preview: {
      sans: 'Clear interface writing',
      serif: 'Editorial long-form prose',
      monospace: 'Code, tables, metadata',
      accessibility: 'Accessible reading flow',
    },
  },
  guideCenter: {
    title: 'Guide Center',
    subtitle: 'Doku explains itself without pushing you out of the page.',
    searchLabel: 'Search the guide',
    searchPlaceholder: 'Markdown, panels, shortcuts…',
    navLabel: 'Guide sections',
    noResults: 'No section matches the current search.',
    close: 'Close guide',
    copy: 'Copy snippet',
    copied: 'Snippet copied',
    livePreview: 'Live preview',
    commandShortcutsTitle: "Commands with a shortcut",
    liveQueriesNeedVault: "Open a vault to see these queries run on your notes.",
    stepsTitle: "Step by step",
    offTitle: "Features you can turn on",
    offBody: "These parts of Doku are off right now. Turn one on here, or in Preferences → Preview features: its section joins this guide at once, with a step-by-step tutorial. Each one works inside a vault, so the vault comes on with it.",
    turnOn: "Turn on",
    turnOnLabel: "Turn on {{name}}",
    resultsCount: '{{count}} sections',
    resultsCountOne: "{{count}} section",
    outlineTitle: 'Contents',
    outlineBody: 'Jump to any chapter of the manual.',
    shortcutKeysHeader: 'Keys',
    shortcutActionHeader: 'Action',
    sections: {
      quickStart: {
        title: 'Quick start',
        summary: 'Take the page and begin writing.',
        intro:
          'Doku is built to remove startup friction: open it, write, save. The shell stays quiet and supportive instead of demanding setup before work begins.',
        bullets: [
          'Use File to create a new document or open an existing Markdown file.',
          'Write in the center, monitor status and view mode from the header, and let autosave cover the routine work.',
          'Switch between Write, Preview, and Split to match drafting, reviewing, or editing moments.',
        ],
        snippetLabel: 'Starter snippet',
        snippet: `# Document title

Write the opening paragraph without hurry.

- One key point
- One useful detail
- One clean ending`,
      },
      uiTour: {
        title: 'UI tour',
        summary: 'Understand the shell in seconds.',
        intro:
          'Doku’s interface is split into simple zones: a light header, a central page, and optional side panels. Each part has one job.',
        bullets: [
          'The header gathers file actions, view modes, save actions, guide access, export, and settings.',
          'The left panel shows document context, metrics, and quick structure.',
          'The right panel hosts notes, reading support, and secondary surfaces.',
        ],
      },
      markdown: {
        title: 'Markdown basics',
        summary: 'The essential forms you use most.',
        intro:
          'You only need a small set of recurring patterns to write well in Markdown. Doku keeps them legible in both the editor and preview without making syntax feel hostile.',
        bullets: [
          'Use `#` and `##` to define a clear hierarchy before the longer text arrives.',
          'Lists and block quotes work well for notes, outlines, revisions, and supporting material.',
          'Inline code and fenced blocks are useful whenever you need exact syntax or paths.',
          'Write formulas as on GitHub and Obsidian: `$E = mc^2$` inside a line, `$$ … $$` on a line of their own. A price like $5 stays text. Both commands are in the quick actions bar and in the `/` menu.',
        ],
        snippetLabel: 'Markdown example',
        snippet: `# Chapter one

One paragraph with **emphasis** and \`inline code\`.

> A short quote to set the tone.

1. First idea
2. Second idea
3. Closing line`,
      },
      outline: {
        title: "Outline and blocks",
        summary: "Write in blocks, move and fold them, reuse them anywhere.",
        intro: "In outline mode a vault note is a tree of blocks: each list item is a block and the items indented under it are its children. The file stays a plain Markdown list that any editor can read. Notes in journals/ open as outlines; doku-mode: outline in the front matter, or \"defaultMode\": \"outline\" in .doku/config.json, does the same for other notes. The list button in the toolbar switches mode for the session without changing the file.",
        bullets: [
          "Click a bullet to zoom into its block: the rest of the note is hidden and the path above the editor leads back. Drag a bullet to move the block with its children.",
          "Fold a block with the arrow that appears in the margin, or with Ctrl/Cmd+↑ and ↓. Notes that Logseq saved with collapsed:: true open with those blocks folded.",
          "Copy block reference, in the command palette, gives the block an id and copies ((id)). Pasted elsewhere it shows the block text. {{embed ((id))}} or ![[Note#^id]] shows the whole block with its children; ![[Note]] and ![[Note#Heading]] show a note or a section, framed and headed by the note they come from.",
          "Type / for the insert menu (tasks, dates, links and embeds, tables, formatting) and < at the start of a line for quotes, code and callouts such as > [!NOTE]. The menus work in document mode too.",
          "Text outside the list stays as written; Convert to blocks turns each paragraph and heading into a block. In PDFs, embeds are printed in full as quotes and block references become their text with a footnote naming the note.",
        ],
        steps: [
          "Open a note of your vault and run Outline mode on or off from the command palette: each list item becomes a block with a bullet. Daily notes open this way already.",
          "Write a line and press Enter for the next block; Tab moves the block under the one above, Shift+Tab moves it back out.",
          "Press Ctrl/Cmd+↑ to fold a block with its children, and Ctrl/Cmd+↓ to unfold it.",
          "Click a bullet to zoom into its block; the path above the editor leads back to the whole note.",
          "Run Copy block reference from the palette, then paste the `((id))` into another note: its preview shows the text of the block.",
        ],
        items: [
          { keys: "Enter", action: "New block (at the start of a block, a new block above)" },
          { keys: "Tab / Shift + Tab", action: "Indent or outdent the block with its children" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Move the block among its siblings" },
          { keys: "Ctrl/Cmd + ↑ / Ctrl/Cmd + ↓", action: "Fold or unfold the block" },
          { keys: "Alt + → / Alt + ←", action: "Zoom into the block or back out" },
          { keys: "Esc", action: "Select the whole block: ↑ ↓ move the selection, Esc goes back to the text" },
        ],
        snippetLabel: "An outline to copy",
        snippet: "- Trip to Naples\n  - Book the train\n  - Pack\n    - Camera\n    - Charger\n- Ideas\n  collapsed:: true\n  - Visit the museum",
      },
      journal: {
        title: "Journal, tasks and agenda",
        summary: "A note for every day, tasks with dates, one list of what is due.",
        intro: "In a vault, every day has its own note in the journals folder, named after the date. Tasks are blocks that start with TODO, DOING, LATER, NOW, WAITING or DONE, or GitHub checkboxes: they can carry a priority ([#A], [#B], [#C]) and a scheduled date or a deadline on the line below, as Logseq writes them. The file stays plain Markdown.",
        bullets: [
          "Ctrl/Cmd+Shift+D opens today's note, and creates it from templates/Journal.md when the vault has that file. The Journal view shows the days one after another, newest first.",
          "The Calendar tab of the right panel marks the days with a note and the days with tasks due; click a day to open its note.",
          "Ctrl/Cmd+Enter cycles a task: TODO, DOING, DONE, then no marker. In the preview, tick the box to complete a task.",
          "Type /scheduled or /deadline to pick a date from a calendar.",
          "The Agenda lists every open task of the vault: overdue, today, next 7 days, later and without a date, grouped by note, tag or priority if you like. Today's note ends with the tasks due by today; that section is not written in the file.",
          "In .doku/config.json, \"journal\": {\"format\": \"yyyy_MM_dd\"} names the daily notes as Logseq does, and \"tasks\": {\"workflow\": \"now\"} starts the cycle at LATER instead of TODO.",
        ],
        steps: [
          "With a vault open, press Ctrl/Cmd+Shift+D, or click Today in the vault panel: today's note opens, and is created if it does not exist yet.",
          "Write a task: `- TODO Call the printer`.",
          "On the next line type `/deadline` and pick a day in the calendar.",
          "Put the caret on the task and press Ctrl/Cmd+Enter: TODO becomes DOING, then DONE.",
          "Open Agenda, in the vault panel or in the palette, to see every open task by date; the Calendar tab of the right panel shows the month.",
        ],
        items: [
          { keys: "Ctrl/Cmd+Shift+D", action: "Open today's note" },
          { keys: "Ctrl/Cmd+Enter", action: "Cycle the task marker" },
          { keys: "/scheduled, /deadline", action: "Pick a date for the task" },
          { keys: "Arrow keys, Page Up/Down", action: "Move in the calendar" },
          { keys: "Enter", action: "Open the note of the selected day" },
        ],
        snippetLabel: "Tasks to copy into a daily note",
        snippet: "- TODO [#A] Send the quote\n  DEADLINE: <2026-12-22 Tue>\n- DOING Write the report\n- LATER Call the printer\n  SCHEDULED: <2026-12-21 Mon>\n- DONE Book the room",
      },
      queries: {
        title: "Queries and views",
        summary: "Lists, tables, boards and calendars built from your notes.",
        intro: "A query block finds notes or blocks by tag, link, property, task or date, and shows them in the preview in place of the block. Logseq queries are written {{query (and #project (task TODO))}}; Doku queries are a fenced doku-query block with from, where, sort, group, view and columns. The files stay plain Markdown.",
        bullets: [
          "A doku-query can be shown as a list, a table, a kanban board, a calendar or a gallery of the first image of each note.",
          "In a table, click a column title to sort and drag its edge to resize it; edit a cell to write that property in the note it belongs to.",
          "On a kanban, moving a card to another column changes the property the board is grouped by; on a calendar, moving an item changes its date.",
          "A note made only of a query is a saved view: it is listed under Views in the vault panel. Open as note turns any query into one.",
          "Errors name the line and the column; in PDFs every view is printed as a table or a list.",
        ],
        steps: [
          "Open a note of your vault and choose the Split view, so the preview sits beside the text.",
          "Click Copy snippet on the example below and paste it into the note.",
          "The preview shows the table of your open tasks: click a column title to sort it.",
          "Change `view: table` into `view: kanban`, `list`, `calendar` or `gallery` to see the same tasks another way.",
          "Click Open as note in the header of the query to keep it as a view, listed under Views in the vault panel.",
        ],
        items: [
          { keys: "Enter", action: "Edit a table cell, then write it" },
          { keys: "Escape", action: "Leave a cell without changing it" },
          { keys: "Alt+← / Alt+→", action: "Move a card to the next column, or an item by one day" },
          { keys: "Alt+↑ / Alt+↓", action: "Move a calendar item by one week" },
        ],
        snippetLabel: "A live query: your open tasks",
        snippet: "```doku-query\nfrom: tasks\nwhere:\n  - task in [TODO, DOING]\nsort: [deadline asc, priority asc]\nview: table\ncolumns: [text, task, priority, deadline, title]\ntitle: Open tasks\n```\n\n{{query (task TODO DOING)}}",
      },
      templates: {
        title: "Templates and snippets",
        summary: "Notes that start already structured, and text you never type twice.",
        intro: "Every note in the templates folder of a vault is a template. Inserting one, or starting a new note from one, fills in its variables: {{title}}, {{date}} or {{date:dddd D MMMM}}, {{time}}, {{today}}, {{tomorrow}}, {{yesterday}}, {{vault}}, {{folder}}, {{selection}}, {{prop:key}}, {{uuid}}, and {{cursor}} for where the caret goes. Logseq’s <% today %> works too.",
        bullets: [
          "Type /template in a note, or run Insert template from the palette, to put a template where the caret is; its properties are added to the note’s front matter when missing.",
          "New note from template asks for a name and creates the note next to the one you are reading.",
          "Daily notes start from templates/Journal.md. In .doku/config.json, \"templates\": { \"journal\": \"…\", \"byFolder\": { \"Projects\": \"templates/Project.md\" } } picks another one, and gives the new notes of a folder their own.",
          "Snippets live in Preferences: a name for the palette, an optional shortcut and a text with the same variables.",
        ],
        steps: [
          "Open a note at the top of your vault, press Ctrl/Cmd+O, type `templates/Meeting` and choose the last row: Doku creates the templates folder and the note.",
          "Click Copy snippet on the example below and paste it into the new note.",
          "Open another note, type `/template` and pick Meeting: it is inserted with today's date and the title of the note.",
          "To start a whole note from it, run New note from template in the palette and give the note a name.",
          "For text you type often, add a snippet in Preferences → Snippets, with its own shortcut if you like.",
        ],
        items: [
          { keys: "/template", action: "Insert a template in the editor" },
          { keys: "{{cursor}}", action: "Where the caret lands after inserting" },
          { keys: "Ctrl/⌘+K", action: "Run a snippet from the palette" },
        ],
        snippetLabel: "A template to save in templates/",
        snippet: "---\ntype: meeting\n---\n# {{title}}\n\n{{date:dddd D MMMM}} · {{time}}\n\n## Notes\n\n## Next steps\n- TODO ",
      },
      cards: {
        title: "Flashcards",
        summary: "Learn with spaced repetition, from your own notes.",
        intro: "A block tagged #card is a flashcard: its text is the question and the blocks under it are the answer. Write {{cloze words}} to hide those words until the answer is shown. Doku plans each review with the SM-2 method and keeps the progress in .doku/cards.json, never in your notes.",
        bullets: [
          "Cards in the vault panel shows what is due today, the new cards and all of them, also for each tag; Review starts with the oldest due cards, then the new ones.",
          "After each answer, choose how well you remembered: Forgot brings the card back tomorrow, Easy pushes it furthest away.",
          "A card gets a block id (^id) the first time you review it, so moving or renaming the note keeps its progress.",
          "{{cards (and [[Anatomy]] (property level hard))}} in a note shows how many of those cards are due, with a button to review only them.",
          "PDFs print cards as ordinary blocks, with the hidden words in place.",
        ],
        steps: [
          "In a note of your vault, write a question as a list item that ends with `#card`.",
          "Under it, write the answer as a list item indented one step.",
          "Open the Cards section of the vault panel and click Review.",
          "Press Space to show the answer, then a key from 1 to 4 to say how well you remembered it.",
          "Come back on the following days: the Cards section counts the cards due today.",
        ],
        items: [
          { keys: "Space", action: "Show the answer" },
          { keys: "1 · 2 · 3 · 4", action: "Forgot · Hard · Good · Easy" },
          { keys: "Esc", action: "End the session" },
        ],
        snippetLabel: "Two cards to copy",
        snippet: "- What is the capital of Australia? #card\n  - Canberra\n- The heart has {{cloze four}} chambers. #card",
      },
      canvas: {
        title: "Canvas",
        summary: "Lay out ideas, notes and links on a board.",
        intro: "A canvas is a board of cards saved as a .canvas file in the JSON Canvas format, the one Obsidian uses: you can open the same file in both apps. Create one with New canvas in the vault panel.",
        bullets: [
          "Double-click the board to add a card and write Markdown in it; drag a note from the vault panel to show it on the board.",
          "Drag a card to move it and its corners to resize it; cards line up on a grid (hold Alt to place them freely). Drag a box to select several, then group, color or align them.",
          "Drag from the dot on the side of a card to another card to connect them; double-click a connection to name it.",
          "A note shown on a canvas lists the canvas among its backlinks, and moving or renaming the note updates the canvas.",
          "Save as image gives a PNG or SVG of the whole board.",
        ],
        steps: [
          "With a vault open, click New canvas in the vault panel and give the board a name.",
          "Double-click the board, or press N, to add a card, and write some Markdown in it.",
          "Drag a note from the vault panel onto the board to show it there.",
          "Drag from the dot on the side of a card onto another card to connect them.",
          "Press 0 to fit the whole board to the view; Save as image gives you a PNG or an SVG.",
        ],
        items: [
          { keys: "Double-click · N", action: "Add a card" },
          { keys: "Enter", action: "Edit or open the selected card" },
          { keys: "C", action: "Connect the two selected cards" },
          { keys: "Space + drag · wheel", action: "Move around the board" },
          { keys: "Ctrl + wheel · + · −", action: "Zoom" },
          { keys: "0", action: "Fit the board to the view" },
        ],
      },
      history: {
        title: "History and trash",
        summary: "Go back to an earlier version of a note, and get deleted notes back.",
        intro: "Each time a note changes, Doku keeps the new text in the vault (.doku/versions). Deleted notes and folders go to the trash, inside the vault too, until you empty it.",
        bullets: [
          "Open History from the ⋯ menu or the palette: pick a version to see, word by word, what changed since then.",
          "Restore puts that text back; what the note said just before is kept as a version, so nothing is lost.",
          "Open as a new note saves the old version beside the note, to copy from it.",
          "Doku keeps one version a minute for ten minutes, one every ten minutes for the hour, one an hour for the day and then one a day, up to 100 per note and 30 days (history.keep and history.days in .doku/config.json).",
          "When the vault is in a Git repository and Git is installed, the history also lists the commits that touched the note; when git.autoCommitMinutes in .doku/config.json asks for automatic commits, Doku makes them only after you allow it on this computer, from the history.",
        ],
        steps: [
          "Open a note of your vault, change a few words and wait for it to save.",
          "Open the ⋯ menu and choose History, or run Note history from the command palette.",
          "Pick an earlier version: the words that changed since then are marked.",
          "Click Restore this version and confirm to bring that text back; what the note said just before is kept as a version too.",
          "To delete a note, select it in the vault panel and press Delete: it goes to the Trash section, where Restore brings it back.",
        ],
        items: [
          { keys: "Delete, or Cmd+Backspace on macOS (in the vault panel)", action: "Move the selected file or folder to the trash" },
          { keys: "⋯ › History", action: "Versions of the open note" },
          { keys: "Esc", action: "Close the history" },
        ],
      },
      scripts: {
        title: "Automations",
        summary: "Small scripts that work on the notes of the vault for you.",
        intro: "A script is a .js file in the .doku/scripts folder of the vault. It runs only after you allow it on this computer (palette › Manage scripts…), inside a sandbox with no network and no other files: only the doku object below.",
        bullets: [
          "`doku.vault.list()` gives the notes (`{ path, title }`); `doku.notes.read(path)` and `doku.notes.write(path, text)` read and write Markdown notes of the vault.",
          "`doku.index.query(text)` runs a query like a query block and returns its rows; `doku.templates.render(name, values)` fills a template of the templates folder.",
          "`doku.ui.notify(text)` shows a message, `doku.ui.prompt(label)` asks for a line of text (`null` if you cancel); `doku.commands.register(id, name, run)` adds a command to the palette.",
          "`doku.events.on(name, run)` runs on `'note:saved'` (`{ path, auto }`), `'journal:created'` (`{ path, date }`) and `'vault:opened'` (`{ name }`).",
          "Each write asks you first unless you chose “Without asking” for that script; with the note history on, Doku keeps a version of the note before and after, and lists the writes in the scripts window.",
          "A script that runs over 2 seconds or uses too much memory is stopped. If its text changes, it waits until you allow the new version.",
        ],
        steps: [
          "With your file manager or another editor, create the folder `.doku/scripts` inside your vault, and a file `hello.js` in it.",
          "Copy one of the examples below into the file and save it.",
          "In Doku, run Manage scripts… from the command palette: the script is listed, but it does not run yet.",
          "Allow it on this computer, and choose whether its writes ask you first.",
          "Open the palette again: the commands the script added are listed there. Run one.",
        ],
        items: [
          { keys: "Palette › Manage scripts…", action: "Allow scripts, choose how they write, see their errors" },
          { keys: "Palette › a script command", action: "Run the command a script registered" },
        ],
        snippetLabel: "Three examples (one file each in .doku/scripts)",
        snippet: `// Collects the open tasks of the vault in one note.
// The first comment is what the scripts window shows.
doku.commands.register('tasks-digest', 'Collect open tasks', () => {
  const result = doku.index.query('(task TODO)');
  const lines = result.ok ? result.rows.map((row) => \`- [[\${row.path}]] \${row.text ?? ''}\`) : [];
  doku.notes.write('Open tasks.md', \`# Open tasks\\n\\n\${lines.join('\\n')}\\n\`);
  doku.ui.notify(\`\${lines.length} open tasks collected\`);
});

// Asks for a title and creates a meeting note from the template "Meeting".
doku.commands.register('new-meeting', 'New meeting note', () => {
  const title = doku.ui.prompt('Meeting title');
  if (!title) return;
  doku.notes.write(\`Meetings/\${title}.md\`, doku.templates.render('Meeting', { title }));
});

// Says hello when a new daily note is created.
doku.events.on('journal:created', ({ path }) => {
  doku.ui.notify(\`New day: \${path}\`);
});`,
      },
      importExport: {
        title: "Import and export",
        summary: "Bring notes in from other apps; take the vault out as a book, a website or Markdown.",
        intro: "Doku only reads the notes of other apps, and writes every export into a new or empty folder: neither the source nor the vault changes.",
        bullets: [
          "Import notes… reads an Obsidian vault, a Logseq graph or a Notion export (its ZIP archive), shows what it will bring in and what it leaves out, then writes the notes into a new folder that opens as a vault.",
          "From Logseq, pages become notes, journals stay daily notes and `key:: value` properties are kept. From Notion, the code at the end of each name goes, and a database becomes a folder of notes, one per row, with a note that shows its rows in a table.",
          "Export a book… prints several notes as one PDF: pick them one by one, or take a folder, the results of a query or the links of a contents note. Order the chapters by dragging them, or with Alt and the arrow keys.",
          "The book has a title page, the contents with page numbers, a chapter per note and, if you want it, a tag index; links between chapters jump inside the PDF.",
          "Export the vault… writes a website that opens in any browser, even with no network: a page per note, links between the pages, the notes that link to each page, a search, and a light and a dark theme.",
          "The same command writes the vault as Markdown files with their attachments, with the links as wikilinks or as Markdown links, for another app or an archive.",
        ],
        steps: [
          "Run Import notes… from the command palette and pick where the notes come from: Obsidian, Logseq or Notion.",
          "Choose the vault folder, the Logseq graph or the Notion export (its .zip archive works too).",
          "Read what will be imported and what stays out, choose a new or empty folder and click Import: it opens as your vault.",
          "To print several notes as one PDF, run Export a book…, add the notes or a folder, drag the chapters into order and export.",
          "To publish the vault as a website that works without a network, run Export the vault… and choose an empty folder.",
        ],
        items: [
          { keys: "Palette › Import notes…", action: "Import from Obsidian, Logseq or Notion" },
          { keys: "Palette › Export a book…", action: "Print several notes as one PDF" },
          { keys: "Palette › Export the vault…", action: "Write the vault as a website or as Markdown" },
          { keys: "Alt+↑ / Alt+↓", action: "Move the chapter in focus in the book" },
        ],
      },
      assistants: {
        title: "AI assistants",
        summary: "Let Claude, Codex or another assistant search and read a vault, if you want.",
        intro: "Assistants that support MCP can work with your notes through Doku: they search, read, follow links and list your tasks. It is off until you turn it on, one vault at a time.",
        bullets: [
          "Everything happens on this computer: Doku opens no port and connects to nothing. The assistant starts Doku’s server by itself, even while Doku is closed.",
          "What the assistant reads is sent to the company that runs it: share only the vaults you are happy to send.",
          "With Read, it searches, reads notes, runs queries and lists tasks, tags and backlinks.",
          "With Read and write, it also creates notes, adds text at the end of a note, sets properties and completes tasks. It never deletes or renames, and the previous text stays in the history of the note.",
          "Turn the vault off in Preferences and the assistant loses access at once.",
        ],
        steps: [
          "Open Preferences and go to AI assistants.",
          "Choose Read for the vault you want to share.",
          "Under Connect an assistant, pick yours and copy the configuration.",
          "For Claude Code, run the command in a terminal; for the others, paste the text into their configuration file and restart them.",
          "Ask the assistant something about your notes, for example which tasks are due this week.",
        ],
      },
      pdf: {
        title: "PDF",
        summary: "Read PDFs of the vault and highlight what matters.",
        intro: "PDFs in the vault open in a viewer over the editor: click one in the vault panel or follow a link to it. Highlights are saved as a note next to the PDF, so they show up in search, backlinks and the graph like any other note.",
        bullets: [
          "Select text and choose Highlight (or press H) to save it in the chosen color; draw an area to highlight a figure or a table.",
          "Each highlight becomes a line of the note “name.annotations.md”, with a link back to its page: [[Paper.pdf#page=3&hl=…]].",
          "Link to a page from any note with [[Paper.pdf#page=12]]: the viewer opens at that page.",
          "Search finds words in the whole PDF; the side panel shows its outline and your highlights.",
          "Invert colors reads a light PDF comfortably in a dark theme.",
        ],
        steps: [
          "With your file manager, copy a PDF into the folder of your vault: it appears in the vault panel.",
          "Click it: the viewer opens over the editor.",
          "Select a sentence and press H: the highlight is saved in the color you chose.",
          "Open the note “name.annotations.md” that Doku writes beside the PDF: each highlight is a line with a link back to its page.",
          "In any note, write `[[name.pdf#page=3]]`: following the link opens the PDF at that page.",
        ],
        items: [
          { keys: "H", action: "Highlight the selected text" },
          { keys: "Ctrl + F, then H", action: "Highlight the found text" },
          { keys: "Page Up · Page Down", action: "Previous or next page" },
          { keys: "+ · −", action: "Zoom" },
          { keys: "Ctrl + F", action: "Search in the PDF" },
          { keys: "Delete", action: "Remove the focused highlight" },
          { keys: "Esc", action: "Close the PDF" },
        ],
        snippetLabel: "A link to a page of a PDF",
        snippet: "See [[Paper.pdf#page=12]] for the figure.",
      },
      graph: {
        title: "Graph",
        summary: "See how your notes link to each other.",
        intro: "The graph draws every note of the vault as a dot and every link between two notes as a line. A dot grows with the notes that link to it, and takes the color of its folder or of its first tag.",
        bullets: [
          "Open it from Graph in the vault panel, or run Graph from the palette. Click a note to open it; point at it to see its links.",
          "Filters keep one folder or one tag, and hide notes without links or daily notes; Tags as nodes adds a node for each tag, joined to its notes.",
          "Type in the search field to highlight notes; Enter opens the first one.",
          "The Graph tab of the right panel shows the notes within one, two or three links of the note you are reading.",
          "Save as image keeps the graph as a PNG or an SVG.",
        ],
        steps: [
          "With a vault open, click Graph in the vault panel, or run Graph from the command palette.",
          "Point at a dot to see its links, and click it to open that note.",
          "Type in the search field of the graph to highlight the notes that match; Enter opens the first one.",
          "Use the filters to keep one folder or one tag, or turn on Tags as nodes.",
          "Back in a note, open the Graph tab of the right panel to see only the notes around it.",
        ],
        items: [
          { keys: "← ↑ → ↓", action: "Move the graph" },
          { keys: "+ / −", action: "Zoom in and out" },
          { keys: "0", action: "Fit the graph to the view" },
          { keys: "Esc", action: "Back to the editor" },
        ],
      },
      shortcuts: {
        title: 'Shortcuts and rhythm',
        summary: 'Less mouse, more continuity.',
        intro:
          'Doku rewards a calm flow. Frequent actions stay close, but the keyboard should be able to support the whole core path.',
        bullets: [
          'Use Escape to close menus and dialogs when you want to return to the page immediately.',
          'Use Cmd/Ctrl+S to save and Cmd/Ctrl+Shift+S to open Save as.',
          'Save regularly even with autosave on: the status feedback always tells you where you stand.',
          'Keep panels closed while drafting and reopen them only for review or structure checks.',
        ],
        items: [
          { keys: 'Ctrl/Cmd + S', action: 'Save the document' },
          { keys: 'Ctrl/Cmd + Shift + S', action: 'Save as…' },
          { keys: 'Ctrl/Cmd + N', action: 'New empty document' },
          { keys: 'Ctrl/Cmd + W', action: 'Close the active tab' },
          { keys: 'Ctrl/Cmd + Tab', action: 'Next tab (Shift for previous)' },
          { keys: 'Ctrl/Cmd + 1…9', action: 'Jump to tab 1…9' },
          { keys: 'Esc', action: 'Close menus, dialogs and immersive mode' },
          { keys: '↑ ↓ / PgUp PgDn / Home End / Space', action: 'Scroll the preview page' },
          { keys: '← →', action: 'Scroll the preview sideways when it overflows' },
          { keys: "Ctrl/Cmd + click on a link", action: "Opens the linked note (vault); with Shift, shows it in the right panel" },
        ],
      },
      visualBlocks: {
        title: 'Diagrams and charts',
        summary: 'Draw with text: Mermaid, Markmap, charts.',
        intro:
          'Three fenced blocks turn plain text into pictures rendered live in the preview and embedded as images in every PDF export.',
        bullets: [
          '`mermaid` draws flowcharts, sequences, class and state diagrams.',
          '`markmap` turns a heading outline into a mind map.',
          '`chart` takes a small JSON block (bar, line, area, pie) and renders it with the app palette.',
          'Insert a ready template from the quick actions bar; invalid blocks show a clear error instead of breaking the page.',
        ],
        snippetLabel: 'Three blocks to copy',
        snippet: `## Diagram

\`\`\`mermaid
flowchart LR
  A[Idea] --> B[Draft]
  B --> C[Review]
  C --> D[PDF]
\`\`\`

## Mind map

\`\`\`markmap
# Project
## Research
## Writing
### Chapters
## Publishing
\`\`\`

## Chart

\`\`\`chart
{
  "kind": "chart",
  "chartType": "bar",
  "title": "Words per chapter",
  "xKey": "chapter",
  "yKeys": ["words"],
  "data": [
    { "chapter": "1", "words": 1200 },
    { "chapter": "2", "words": 1850 },
    { "chapter": "3", "words": 940 }
  ]
}
\`\`\``,
      },
      exportPdf: {
        title: 'Export to PDF',
        summary: 'Two profiles, one A4 page.',
        intro:
          'The Export button produces a real A4 document, fully offline, from the bundled runtime. Nothing is ever clipped and the file matches what the preview shows.',
        bullets: [
          'Typographic (LuaLaTeX): book-like typesetting with microtypography, wrapped code, adaptive tables and mirrored binding margins.',
          'Web/print (WeasyPrint): the printed twin of the preview page — same type scale, spacing, colours and fonts.',
          'Wide tables shrink to the column, long words and URLs wrap, code never runs off the sheet, table headers repeat across pages.',
          'Mermaid, Markmap and chart blocks are embedded as pictures; the chosen writing font is used for body, headings and code.',
        ],
      },
      typography: {
        title: 'Typography, theme and zoom',
        summary: 'Make the page yours without leaving it.',
        intro:
          'Doku ships 42 open-source font families, three themes plus a custom palette, and interface zoom from 75% to 150%.',
        bullets: [
          'Choose the writing font in Preferences: it applies to the interface, the editor, the preview and the PDF export.',
          'Accessibility mode switches to OpenDyslexic, Atkinson Hyperlegible or Lexend for effortless reading.',
          'Light, dark and system themes follow the OS; the custom theme lets you set every colour of the shell.',
          'Content colours (links, headings, code, quotes) can be tuned from the quick actions bar and reset in one click.',
        ],
      },
      workspace: {
        title: 'Workspace, panels and data',
        summary: 'Where files and state live.',
        intro:
          'The left rail is a live explorer of the current folder; the right rail shows metrics, recent documents and session state. Everything is stored locally.',
        bullets: [
          'Open a saved file to turn the left rail into an explorer: create files and folders, expand directories, jump between documents.',
          'Tabs remember what was open; the session and the active view mode are restored on the next launch.',
          'Autosave keeps drafts safe; the status badge in the header always tells you whether the page is saved.',
          'Data lives in Documents/Doku (or in AppUser next to the executable in the portable Windows build).',
        ],
      },
      notes: {
        title: "Vault, links and references",
        summary: "Notes that talk to each other.",
        intro:
          "A vault is an ordinary folder of Markdown files that Doku indexes on your computer. It lets you connect notes: write [[Name]] and one note points to another, see what mentions what, and rename without breaking links. The files stay yours, readable in any editor, and Doku changes them only after asking you.",
        bullets: [
          "To start: File → Open vault… and pick a folder, even one you already use with Obsidian or Logseq. The card on the left counts notes, tags and open tasks; the index also follows changes made outside Doku.",
          "Linking: type `[[` and Doku suggests notes by title or alias; `[[Note#` suggests its headings, `((` the blocks that have an id. With `[[Note|other text]]` the link shows different text.",
          "Following: in the preview a click is enough; in the editor use Ctrl+click (⌘+click on Mac). Rest on a link to see the start of the note without opening it. Shift+click (Ctrl+Shift+click in the editor) shows the note in the right panel, beside the one you are reading.",
          "A dashed link leads to a note that does not exist yet: click it and Doku asks whether to create it, and where. It is the quickest way to grow an idea.",
          "References: in the right panel, the tab with the link icon lists the notes that point to the open one, with the line of the link, and those that name it without a link; “Link” turns the mention into a link after a confirmation.",
          "Renaming or moving: File → Rename or move…, or drag the note onto a folder. Doku first lists the notes to update, then fixes every link and keeps a copy of the files in .doku/history.",
          "A `^id` at the end of a line names that block, to quote elsewhere with `((id))` or `[[Note#^id]]`. The id stays in the file but is hidden in the preview and in the PDF. The number after a block says how many times other notes point to it: click it to see where.",
          "Pictures: `![[map.png]]` shows a picture of the vault wherever it is, found by its name; `![[map.png|A map]]` adds the text read aloud and `![[map.png|300]]` sets its width. PDFs print it as the preview shows it.",
          "In PDFs of vault notes, links read as text, without an address. Vault and links can be turned off in Preferences → Preview features; “Notes with warnings” on the card flags front matter to fix.",
        ],
        steps: [
          "In the File menu choose Open vault… and pick a folder for your notes: an empty one, or one you already use with Obsidian or Logseq.",
          "Wait until the vault card on the left says the index is up to date, then click a note in the vault panel to open it.",
          "To write a new note, press Ctrl/Cmd+O, type its name and choose the last row: Doku creates it and opens it.",
          "In the note, type `[[`, pick another note from the list and press Enter: the link is written for you.",
          "Open the right panel and pick the tab with the link icon: it lists the notes that point to the one you are reading.",
        ],
        snippetLabel: "A note to save in your vault",
        snippet: `# Project Alpha

Goal: ship the first version by March. ^goal

Kick-off meeting in [[Journal#Monday]], details in the [[Plan|work plan]].
Ideas still to write: [[Risks]].

In another note, ((goal)) recalls the sentence with the id.`,
      },
      search: {
        title: "Search and command palette",
        summary: "Any note, line or action from the keyboard.",
        intro:
          "One window with three tabs: commands, notes and full-text search of the vault. Open it from the keyboard or with the magnifier in the toolbar; Tab moves between the tabs, the arrows pick a row and Enter runs it.",
        bullets: [
          "Commands (Ctrl+K, ⌘K on Mac): every action of Doku by name, with its shortcut. A few letters are enough, even scattered: “sva” finds “Save as…”. The commands you used last come first.",
          "Notes (Ctrl+O): jump to a note by title or alias. If no note has that name, the last row creates it.",
          "Search (Ctrl+Shift+F): words in any order, “exact phrases” in quotes, -word to leave notes out. Each note shows the lines that match; Enter opens the note at that line.",
          "Operators narrow the search: tag:project, path:Archive/, prop:status=draft, task:todo or task:done, has:link, has:image… A minus in front excludes. With the field empty the list of operators appears, and a click inserts one.",
          "Replace (Ctrl+Shift+H): write what to find and what to put in its place, check the preview note by note and uncheck the ones to leave alone. Doku replaces whole words only, leaves front matter and links untouched (to rename a note use Rename or move…, which updates its links) and first keeps a copy of the files in .doku/history.",
          "Notes and search need an open vault; commands always work. Search and palette can be turned off in Preferences → Preview features.",
        ],
        steps: [
          "Press Ctrl/Cmd+K, or click the magnifier in the toolbar: the command palette opens.",
          "Type a few letters of an action, for example “exp” for Export to PDF, and press Enter to run it.",
          "With a vault open, press Ctrl/Cmd+O and type part of a note's name to jump to it.",
          "Press Ctrl/Cmd+Shift+F, type a word or an operator such as `tag:project`, and press Enter on a line to open the note right there.",
          "To change a word in many notes at once, press Ctrl/Cmd+Shift+H, check the preview note by note and confirm.",
        ],
        items: [
          { keys: "Ctrl/Cmd + K", action: "Command palette" },
          { keys: "Ctrl/Cmd + O", action: "Open a note by name" },
          { keys: "Ctrl/Cmd + Shift + F", action: "Search the vault" },
          { keys: "Ctrl/Cmd + Shift + H", action: "Replace in the vault" },
          { keys: "Tab / Shift + Tab", action: "Next or previous palette tab" },
          { keys: "↑ ↓ / PgUp PgDn", action: "Move through the rows" },
          { keys: "Enter", action: "Open or run the selected row" },
          { keys: "Esc", action: "Close the palette" },
        ],
      },
      properties: {
        title: "Properties, tags and namespaces",
        summary: "Typed metadata, edited without touching YAML.",
        intro: "The Properties pane in the right panel shows the front matter of the open vault note as rows of names and values, each with an editor for its type. Doku rewrites only the line you change: order, comments and formatting of the rest stay as written.",
        bullets: [
          "Types: text, number, checkbox, date, date and time, list, link and list of links. Doku infers the type of each property from the whole vault and suggests the names and values already in use.",
          "Add property creates the front matter if the note has none. The bin removes a property, and Ctrl+Z undoes any change, as in the editor.",
          "Block properties: put the caret in a block to see and edit its key:: value lines, as Logseq writes them. In the preview they show as a compact row under the block.",
          "#tag in the text and tags: in the front matter are the same tag. #area/sub is a child of #area: the Tags section of the vault shows the tree with the number of notes, and searching tag:area includes the children.",
          "Click a tag, in the tree or on a chip in the preview, to open its page: every note and block with that tag, without creating any file. Esc closes it.",
          "Namespace: a note in Project/Client/ shows the folders above it and the notes in the folder named like it. An optional schema in .doku/config.json sets types and allowed values; a value that does not fit gets a warning icon. Properties and tags can be turned off in Preferences → Preview features.",
        ],
        steps: [
          "Open a note of your vault and show the right panel.",
          "Pick the Properties tab and click Add property: name it `status` and give it the value `draft`. Doku writes the front matter for you.",
          "Write `#idea` anywhere in the text: the tag appears in the Tags section of the vault panel, with the number of notes that carry it.",
          "Click the tag, in that tree or in the preview, to open its page with every note and block that carries it; Esc closes it.",
          "Under a list item, write `page:: 12` on the next line, indented: with the caret in that block, the Properties tab shows its property too.",
        ],
        snippetLabel: "Properties to copy",
        snippet: "---\nstatus: reading\nrating: 4\ntags: [book, novel]\n---\n# Dune\n\n- Notes on the first chapter\n  page:: 12",
      },
      manual: {
        title: 'Markdown manual',
        summary: 'Integrated Italian reference authored by Lorenzo DM.',
        intro:
          'This section embeds the full Italian Markdown manual provided for Doku and presents it in-product as editorial reference material by Lorenzo DM.',
        bullets: [
          'The manual remains in Italian because that is the authored source text integrated into the product.',
          'You can copy any example block directly from this section and test it inside Doku.',
          'The live preview on the right lets you compare raw Markdown and rendered output immediately.',
        ],
        snippetLabel: 'Full manual',
        snippet: `# Markdown Manual

Version: 20201226  
By Lorenzo DM

This essential sheet starts from the reference material of [Markdown Guide](https://www.markdownguide.org) and has been adapted for practical use inside Doku.

## Summary

### Foundations

1. [Basic syntax](#basic-syntax)
2. [Headings](#headings)
3. [Bold](#bold)
4. [Italic](#italic)
5. [Block quote](#block-quote)
6. [Lists](#lists)
7. [Code](#code)
8. [Horizontal rule](#horizontal-rule)
9. [Links](#links)
10. [Images](#images)

### Useful extensions

1. [Extended syntax](#extended-syntax)
2. [Footnotes](#footnotes)
3. [Tables](#tables)
4. [Superscript and subscript](#superscript-and-subscript)
5. [Code blocks](#code-blocks)
6. [IDs and heading links](#ids-and-heading-links)
7. [Highlighted text](#highlighted-text)
8. [Special characters](#special-characters)

## Basic syntax

These are the elements defined by John Gruber's original Markdown. They are the ones that almost every application supports.

## Headings

Always leave a space between \`#\` and the text.

\`\`\`md
# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6
\`\`\`

## Bold

\`\`\`md
**bold text**
\`\`\`

Result: **bold text**

## Italic

\`\`\`md
_italic text_
*italic text*
\`\`\`

Result: _italic text_ or *italic text*

Useful combinations:

\`\`\`md
_text with **partial** emphasis_
**_very emphasized text_**
\`\`\`

## Block quote

\`\`\`md
> First paragraph.
>
> Second paragraph.
\`\`\`

> First paragraph.
>
> Second paragraph.

## Lists

### Ordered list

\`\`\`md
1. First item
2. Second item
    1. First sub-item
    2. Another sub-item
3. Third item
\`\`\`

### Unordered list

\`\`\`md
- First item
- Second item
    - Sub-item
    - Another sub-item
- Third item
\`\`\`

## Code

For inline code use the grave accent backtick.

\`\`\`md
\`code\`
\`\`\`

Result: \`code\`

## Horizontal rule

\`\`\`md
***
\`\`\`

***

Remember to leave a blank line after the rule.

## Links

\`\`\`md
[Liber Liber](https://www.liberliber.it)
<https://www.liberliber.it>
\`\`\`

## Images

\`\`\`md
![descriptive text](immagini/image.jpg)
_this is the caption_
\`\`\`

Or an image on the web:

\`\`\`md
![Liber Liber](https://www.liberliber.it/online/wp-content/uploads/2017/03/logo_liberliber.png)
*This is the Liber Liber logo*
\`\`\`

## Extended syntax

Many modern applications support additional features beyond basic Markdown.

## Footnotes

\`\`\`md
Here we have the reference to a note[^1].

[^1]: And this is the note.
\`\`\`

## Tables

\`\`\`md
| left | center | right |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |
\`\`\`

| left | center | right |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |

## Superscript and subscript

\`\`\`md
X^2^
H~2~O
\`\`\`

Expected result in compatible renderers: X^2^ and H~2~O

## Code blocks

\`\`\`\`md
\`\`\`
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}
\`\`\`
\`\`\`\`

## IDs and heading links

\`\`\`md
#### Example heading {#a-heading}
[Go to the heading](#a-heading)
[Go to a normal heading](#clickable-heading)
\`\`\`

## Highlighted text

\`\`\`md
==This is highlighted text==
\`\`\`

## Special characters

When needed, prefix symbols with a backslash:

\`\`\`md
\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\< \\> \\# \\+ \\. \\! \\|
\`\`\`

## Final note

Not every extension is supported by every converter, but this sheet covers the most useful forms for everyday editorial work inside Doku.`,
      },
    },
  },
};
