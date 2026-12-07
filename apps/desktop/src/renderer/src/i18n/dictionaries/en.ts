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
      draftHint: 'Save this draft to turn the left rail into a live workspace explorer.',
      openFolder: 'Current folder',
      newFile: 'New file',
      newFolder: 'New folder',
      newFilePrompt: 'New Markdown file name',
      newFolderPrompt: 'New folder name',
      createFileError: 'The file could not be created. Check the name and try again.',
      createFolderError: 'The folder could not be created. Check the name and try again.',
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
    editorTitle: 'The editor arrives next',
    editorBody:
      'This shell establishes the proportions, transitions and calm needed for the real Markdown workspace.',
    editorHint: 'Next sprint: Monaco, open/save, and the first editable page.',
    editorLoading: 'Preparing the page…',
    editorErrorTitle: 'The document could not be loaded',
    editorErrorBody: 'Check the file path or reopen it from the launcher.',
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
      readyAnnouncement: 'Index ready: {{count}} notes',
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
    renameConfirm: 'Rename and update',
    cancel: 'Cancel',
    snapshotNote: 'Before writing, Doku keeps a copy of every file in .doku/history.',
    renameDone: 'Note renamed, {{count}} notes updated.',
    planning: 'Finding the links to update…',
    missingNote: 'Missing note: click to create it',
    createConfirmTitle: 'Create this note?',
    createConfirmBody: 'Doku creates “{{name}}” in {{folder}}.',
    create: 'Create',
    ambiguous: 'Several notes have this name: {{list}}. Add the folder to the link.',
    aliasOf: 'alias of {{title}}',
    blockRef: 'block',
    followHint: 'Ctrl+click to open',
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
    resultsCount: '{{count}} sections',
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
        ],
        snippetLabel: 'Markdown example',
        snippet: `# Chapter one

One paragraph with **emphasis** and \`inline code\`.

> A short quote to set the tone.

1. First idea
2. Second idea
3. Closing line`,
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
          { keys: "Ctrl/Cmd + click on a link", action: "Opens the linked note (vault)" },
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
        snippet: `## Diagramma

\`\`\`mermaid
flowchart LR
  A[Idea] --> B[Bozza]
  B --> C[Revisione]
  C --> D[PDF]
\`\`\`

## Mappa mentale

\`\`\`markmap
# Progetto
## Ricerca
## Scrittura
### Capitoli
## Pubblicazione
\`\`\`

## Grafico

\`\`\`chart
{
  "kind": "chart",
  "chartType": "bar",
  "title": "Parole per capitolo",
  "xKey": "capitolo",
  "yKeys": ["parole"],
  "data": [
    { "capitolo": "1", "parole": 1200 },
    { "capitolo": "2", "parole": 1850 },
    { "capitolo": "3", "parole": 940 }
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
          "Following: in the preview a click is enough; in the editor use Ctrl+click (⌘+click on Mac). Rest on a link to see the start of the note without opening it.",
          "A dashed link leads to a note that does not exist yet: click it and Doku asks whether to create it, and where. It is the quickest way to grow an idea.",
          "References: in the right panel, the tab with the link icon lists the notes that point to the open one, with the line of the link, and those that name it without a link; “Link” turns the mention into a link after a confirmation.",
          "Renaming or moving: File → Rename or move…, or drag the note onto a folder. Doku first lists the notes to update, then fixes every link and keeps a copy of the files in .doku/history.",
          "A `^id` at the end of a line names that block, to quote elsewhere with `((id))` or `[[Note#^id]]`. The id stays in the file but is hidden in the preview and in the PDF.",
          "In PDFs of vault notes, links read as text, without an address. Vault and links can be turned off in Preferences → Preview features; “Notes with warnings” on the card flags front matter to fix.",
        ],
        snippetLabel: "A note to save in your vault",
        snippet: `# Project Alpha

Goal: ship the first version by March. ^goal

Kick-off meeting in [[Journal#Monday]], details in the [[Plan|work plan]].
Ideas still to write: [[Risks]].

In another note, ((goal)) recalls the sentence with the id.`,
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
