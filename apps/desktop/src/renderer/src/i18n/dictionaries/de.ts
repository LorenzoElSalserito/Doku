import type { Dictionary } from '../keys.js';

export const de: Dictionary = {
  app: {
    name: 'Doku',
    loading: 'Arbeitsbereich wird geöffnet…',
    errorTitle: 'Etwas ist schiefgelaufen.',
    unknownError: 'Unbekannter Fehler',
    skipToEditor: 'Direkt zum Editor springen',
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
    light: 'Hell',
    lightDescription: 'Warm Ivory — redaktioneller Tagton mit azurblauem Akzent',
    dark: 'Dunkel',
    darkDescription: 'Deep Slate — gedämpft mit azurblauem Akzent',
    custom: 'Benutzerdefiniert',
    customDescription: 'Eine redaktionelle Palette nach deinen Vorgaben',
    system: 'System',
    systemDescription: 'Folgt den Systemeinstellungen',
  },
  wizard: {
    eyebrow: 'Willkommen bei Doku',
    steps: {
      language: 'Sprache',
      theme: 'Thema',
      font: 'Schrift',
      confirm: 'Bereit',
    },
    language: {
      title: 'Wähle deine Sprache',
      subtitle: 'Doku spricht mit dir in der Sprache deiner Wahl. Du kannst sie jederzeit ändern.',
    },
    theme: {
      title: 'Wähle die Atmosphäre',
      subtitle:
        'Zwei gleichwertige redaktionelle Identitäten. Die Vorschau aktualisiert sich sofort.',
      previewHeading: 'Eine Seite, die Sorgfalt verdient',
      previewBody:
        'Für Doku steht die Seite im Mittelpunkt deines Handwerks. Jede Fläche, jeder Abstand und jedes typografische Detail wurde so abgestimmt, dass die Worte im Vordergrund bleiben.',
    },
    font: {
      title: 'Wähle deine Schreibschrift',
      subtitle:
        'Wähle die Typografie für Oberfläche, Editor, Vorschau und PDF-Export.',
      previewLabel: 'Vorschau',
      sampleText:
        'Ein klarer Absatz macht lange Notizen leichter lesbar, bearbeitbar und exportierbar.',
    },
    confirm: {
      title: 'Alles bereit — öffne dein Studio',
      subtitle: 'Deine Einstellungen werden auf diesem Gerät gespeichert.',
      languageLabel: 'Sprache',
      themeLabel: 'Thema',
      fontLabel: 'Schrift',
      nextSteps:
        'Nach dem Assistenten landest du direkt auf der Seite. Du kannst diese Einstellungen jederzeit in den Einstellungen ändern.',
    },
    actions: {
      back: 'Zurück',
      next: 'Weiter',
      finish: 'Doku betreten',
    },
  },
  workspace: {
    breadcrumbHome: 'Start',
    breadcrumbWorkspace: 'Workspace',
    untitledDocument: 'Unbenanntes Dokument',
    statusLocal: 'Local-first',
    statusReady: 'Shell bereit',
    documentTitleLabel: 'Dokumenttitel',
    documentTitlePlaceholder: 'Dokumenttitel',
    leftPanelLabel: 'Linkes Panel',
    rightPanelLabel: 'Rechtes Panel',
    guide: 'Guide',
    export: 'Export',
    settings: 'Einstellungen',
    info: 'Über Doku',
    fileMenu: {
      trigger: 'Datei',
      newDocument: 'Neues Dokument',
      openFile: 'Datei öffnen…',
      recentHeading: 'Zuletzt',
      recentEmpty: 'Keine zuletzt geöffneten Dokumente',
      openVault: 'Vault öffnen…',
      closeVault: 'Vault schließen',
      recentVaultsHeading: 'Zuletzt geöffnete Vaults',
    },
    tabs: {
      label: 'Geöffnete Dokumente',
      close: 'Dokument schließen',
      closeDirtyConfirm: 'Dieses Dokument enthält ungespeicherte Änderungen. Trotzdem schließen?',
      closeDirtyTitle: 'Ohne Speichern schließen?',
      closeDirtyAction: 'Ohne Speichern schließen',
      closeDirtyCancel: 'Weiter bearbeiten',
      missingDocumentFile: 'Die Datei ist auf dem Datenträger nicht mehr verfügbar.',
      reopenFromDisk: 'Vom Datenträger erneut öffnen',
      scrollPrev: 'Tabs nach links scrollen',
      scrollNext: 'Tabs nach rechts scrollen',
    },
    quickActions: {
      toggleShow: 'Schnellaktionen anzeigen',
      toggleHide: 'Schnellaktionen ausblenden',
      barLabel: 'Markdown-Schnellaktionen',
      tableButton: 'Tabelle',
      tableRows: 'Zeilen',
      tableColumns: 'Spalten',
      tableInsert: 'Tabelle einfügen',
      h1: 'H1',
      h2: 'H2',
      bold: 'Fett',
      italic: 'Kursiv',
      link: 'Link',
      image: 'Bild',
      bulletList: 'Aufzählung',
      orderedList: 'Nummeriert',
      checklist: 'Checkliste',
      quote: 'Zitat',
      inlineCode: 'Inline-Code',
      codeBlock: 'Codeblock',
      divider: 'Trenner',
      mermaidDiagram: 'Diagramm',
      markmapMindmap: 'Mindmap',
      chartBlock: 'Diagramm',
    },
    immersive: {
      enter: 'Immersiver Modus',
      exit: 'Immersiven Modus beenden',
    },
    contentColors: {
      button: 'Farben',
      title: 'Inhaltsfarben',
      link: 'Links',
      heading: 'Überschriften',
      code: 'Codeblöcke',
      quote: 'Zitate',
      reset: 'Zurücksetzen',
    },
    previewZoom: {
      label: 'Vorschau-Zoom',
      zoomIn: 'Vergrößern',
      zoomOut: 'Verkleinern',
      reset: 'Zoom zurücksetzen',
      fitWidth: 'Breite anpassen',
      fitPage: 'Höhe anpassen',
    },
    previewInvert: {
      invert: 'Vorschaufarben umkehren',
      restore: 'Vorschaufarben zurücksetzen',
    },
    visualBlocks: {
      loading: 'Visueller Block lädt…',
      fallback: 'Visueller Block',
      errorTitle: 'Ungültiger visueller Block',
      footnoteBack: 'Zurück zur Fußnotenmarke',
      mermaidLabel: 'Mermaid-Diagramm',
      markmapLabel: 'Markmap-Mindmap',
      chartLabel: 'Recharts-Diagramm',
    },
    workspaceExplorer: {
      title: 'Workspace',
      body: 'Die Dateien des aktuellen Ordners bleiben nah, damit du dich durch das Projekt bewegen kannst, ohne die Seite zu verlassen.',
      empty: 'In diesem Ordner gibt es noch keine sichtbaren Dateien.',
      draftHint: 'Speichere diesen Entwurf, damit die linke Leiste zu einem echten Workspace-Explorer wird.',
      openFolder: 'Aktueller Ordner',
      newFile: 'Neue Datei',
      newFolder: 'Neuer Ordner',
      newFilePrompt: 'Name der neuen Markdown-Datei',
      newFolderPrompt: 'Name des neuen Ordners',
      createFileError: 'Die Datei konnte nicht erstellt werden. Prüfe den Namen und versuche es erneut.',
      createFolderError: 'Der Ordner konnte nicht erstellt werden. Prüfe den Namen und versuche es erneut.',
      directory: 'Ordner',
      markdown: 'Markdown-Datei',
      asset: 'Asset',
      other: 'Datei',
    },
    inspector: { label: 'Inspektor', document: 'Dokument' },
    moreActions: 'Mehr',
    projectPanelTitle: 'Dein zweiter Verstand',
    projectPanelBody:
      'Diese Seite wird Navigation, letzte Abschnitte und Projektkontext aufnehmen. Im Moment definiert sie Rhythmus, Hierarchie und Ruhe.',
    projectPanelMeta: 'Die Panelbreite bleibt bereits zwischen Sitzungen erhalten.',
    outlineTitle: 'Struktur-Platzhalter',
    outlineBody: 'Überschriften, Struktur und schnelle Sprünge sind hier verfügbar, damit du dich ohne Kontextverlust durch Inhalte bewegen kannst.',
    notesTitle: 'Kontext-Platzhalter',
    notesBody: 'Notizen, Metadaten und redaktioneller Kontext können hier liegen, ohne der Seite den Fokus zu nehmen.',
    previewTitle: 'Preview-Leiste Platzhalter',
    previewBody: 'Exporte, Stilprüfungen und Lesehilfen kommen schrittweise hierher.',
    editorEyebrow: 'Schreibbereich',
    editorBody:
      'Diese Shell legt Proportionen, Übergänge und die Ruhe für den echten Markdown-Workspace fest.',
    editorLoading: 'Die Seite wird vorbereitet…',
    editorErrorTitle: 'Das Dokument konnte nicht geladen werden',
    editorErrorBody: 'Prüfe den Dateipfad oder öffne es erneut aus dem Launcher.',
    missingDocumentNotice:
      'Das gewählte Dokument ist nicht mehr verfügbar. Doku hat den Tab geöffnet gelassen und den veralteten Eintrag aus den zuletzt verwendeten Dokumenten entfernt.',
    save: 'Speichern',
    saveAs: 'Speichern unter',
    writeMode: 'Schreiben',
    previewMode: 'Vorschau',
    splitMode: 'Split',
    previewEyebrow: 'Vorschau',
    previewEmpty: 'Beginne zu schreiben, dann erscheint hier die redaktionelle Vorschau.',
    imageDropzoneEyebrow: 'Bild ablegen',
    imageDropzoneTitle: 'Lege das Bild ab, um es in dieses Dokument zu importieren.',
    imageImportSuccess: 'Bild hinzugefügt: {{fileName}}',
    imageImportSaveFirst: 'Speichere das Dokument, bevor du Bilder importierst.',
    imageImportUnsupported: 'Dieses Bildformat wird nicht unterstützt.',
    imageImportMissingSource: 'Das ausgewählte Bild ist nicht mehr verfügbar.',
    imageImportAllocationFailed: 'Doku konnte keinen sauberen lokalen Pfad für das Bild reservieren.',
    savedStatus: 'Gespeichert',
    dirtyStatus: 'Ungespeicherte Änderungen',
    savingStatus: 'Speichert…',
    errorStatus: 'Speicherfehler',
    savedAtLabel: 'Zuletzt gespeichert',
    autosaveLabel: 'Autosave aktiv',
    draftLabel: 'Entwurf',
    fileLabel: 'Markdown-Datei',
    wordCountLabel: 'Wörter',
    charCountLabel: 'Zeichen',
    recentDocumentsTitle: 'Zuletzt verwendet',
    recentDocumentsBody: 'Springe schnell zu den Seiten zurück, die du zuletzt bearbeitet hast.',
    sessionBody: 'Ein schneller Überblick über Speichern, aktive Ansicht und lokalen Dokumentstatus.',
    sessionUpdatedLabel: 'Aktualisiert',
    sessionViewModeLabel: 'Ansicht',
    sessionStorageLabel: 'Speicher',
    sessionStorageDraft: 'Lokaler Entwurf',
    sessionStorageFile: 'Verknüpfte Datei',
    untitledPlaceholderBody: 'Eine leere Seite, bereit für die erste Zeile.',
    leftPanelToggleCollapse: 'Linkes Panel einklappen',
    leftPanelToggleExpand: 'Linkes Panel ausklappen',
    rightPanelToggleCollapse: 'Rechtes Panel einklappen',
    rightPanelToggleExpand: 'Rechtes Panel ausklappen',
    resizeLeftPanel: 'Linkes Panel in der Größe ändern',
    resizeRightPanel: 'Rechtes Panel in der Größe ändern',
  },
  settings: {
    sections: {
      navLabel: 'Bereiche der Einstellungen',
      general: 'Allgemein',
      appearance: 'Darstellung',
      files: 'Dateien',
      advanced: 'Erweitert',
    },
    title: 'Einstellungen',
    subtitle: 'Alles bleibt auf diesem Gerät.',
    languageLabel: 'Sprache',
    languageHint: 'Sofort wirksam, kein Neustart nötig.',
    themeLabel: 'Thema',
    themeHint: 'Hell, dunkel oder nach Systemeinstellung.',
    zoomLabel: 'App-Zoom',
    zoomHint: 'Skaliert die gesamte Oberflache, ohne die gewahlte Doku-Schrift zu andern.',
    restartNotice: 'Starte Doku neu, um visuelle Anderungen sauber anzuwenden.',
    fontLabel: 'Typografie',
    fontHint: 'Alle Schriften sind in Doku enthalten und funktionieren offline, nach Art gruppiert.',
    fontLoading: 'Systemschriften werden geladen…',
    fontDefault: 'Doku-Standard',
    fontLatexNotice: 'Der PDF-Export nutzt dieselbe Schrift für den Text; Code bleibt in Festbreite (JetBrains Mono, wenn die gewählte Schrift keine ist).',
    fontProfileLabel: 'Font-Setup',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF und Vorschau',
    fontMonoLabel: 'Code',
    fontAccessibilityLabel: 'Barrierefreiheit',
    fontAccessibilityMode: 'Barrierefreie Schrift fur Oberflache und Schreibbereich verwenden',
    fontProfiles: {
      professional: 'Professionell',
      allPurpose: 'Allround',
    },
    openDefaultApps: 'Standard-App-Einstellungen öffnen',
    defaultAppLabel: 'Standard-App für .md-Dateien',
    defaultAppsHint: 'Du kannst Doku auch in den Systemeinstellungen als Standard-App für .md-Dateien festlegen.',
    uninstallPreparationLabel: 'Vorbereitung der Deinstallation',
    uninstallPreparationButton: 'Vorbereitung der Deinstallation',
    uninstallPreparationWorking: 'Bereinigung läuft…',
    uninstallPreparationHint:
      'Löscht Doku-Einstellungen, Autosaves, Logs und lokale App-Daten und schließt danach die App. Vor der Deinstallation verwenden.',
    uninstallPreparationConfirm:
      'Alle Doku-Benutzerdaten endgültig löschen und die App schließen?',
    uninstallPreparationTitle: 'Alle Doku-Daten löschen?',
    uninstallPreparationAction: 'Löschen und schließen',
    uninstallPreparationCancel: 'Abbrechen',
    vault: {
      title: 'Vault',
      reopenLast: 'Letzten Vault beim Start wieder öffnen',
      reopenLastHint: 'Ist der Vault nicht mehr verfügbar, öffnet Doku trotzdem dein letztes Dokument.',
    },
    previewFeatures: {
      title: 'Vorschaufunktionen',
      hint: 'Die Funktionen der v2. Fertige sind standardmäßig aktiv; du kannst sie jederzeit ausschalten. Keine verändert deine Dateien, ohne dich zu fragen.',
      flags: {
        vault: {
          label: 'Vault',
          description: 'Einen Ordner als Vault mit lokalem Index aller Notizen öffnen.',
        },
        links: {
          label: 'Links und Backlinks',
          description: '[[Wikilinks]], Aliase, Backlinks und sicheres Umbenennen.',
        },
        search: {
          label: 'Suche und Befehlspalette',
          description: 'Volltextsuche mit Operatoren, Schnellwechsel und Befehlspalette.',
        },
        properties: {
          label: 'Eigenschaften und Tags',
          description: 'Typisiertes Front Matter, Tags und Namensräume.',
        },
        outline: {
          label: 'Gliederung und Blöcke',
          description: 'Blöcke im Logseq-Stil mit IDs, Verweisen und Einbettungen.',
        },
        journal: {
          label: 'Journal und Aufgaben',
          description: 'Tagesnotizen, Aufgabenmarker, geplante Termine und Fristen, Agenda.',
        },
        queries: {
          label: 'Abfragen und Ansichten',
          description: 'Gespeicherte Abfragen als Liste, Tabelle, Kanban, Kalender und Galerie.',
        },
        templates: {
          label: 'Vorlagen',
          description: 'Vorlagen, Snippets und Variablen.',
        },
        graph: {
          label: 'Graph',
          description: 'Globaler und lokaler Graph verknüpfter Notizen.',
        },
        cards: {
          label: 'Lernkarten',
          description: 'Karten und Lückentexte mit verteilter Wiederholung.',
        },
        canvas: {
          label: 'Canvas',
          description: 'Unendliche Arbeitsfläche, gespeichert als JSON Canvas.',
        },
        pdf: {
          label: 'PDF-Viewer',
          description: 'PDFs im Vault lesen und annotieren.',
        },
        history: {
          label: 'Verlauf und Papierkorb',
          description: 'Lokaler Versionsverlauf mit Vergleich, Wiederherstellung und Papierkorb.',
        },
        scripts: {
          label: 'Lokale Automatisierungen',
          description: 'Lokale Skripte in einer Sandbox mit eingeschränkter API.',
        },
        import: {
          label: 'Import und Export',
          description: 'Import aus Obsidian, Logseq und Notion; Buch-PDF und statische Website.',
        },
      },
    },
    customThemeOpen: 'Benutzerdefiniertes Thema bearbeiten',
    customThemeHint: 'Passe die zentralen Paletten-Tokens an und wende sie auf Doku an.',
    close: 'Fertig',
    customTheme: {
      title: 'Benutzerdefiniertes Thema',
      adjusted: 'Für Lesbarkeit angepasst: {{ratio}}:1',
      subtitle: 'Baue deine eigene redaktionelle Palette und übernimm sie ohne Neustart.',
      reset: 'Zurücksetzen',
      apply: 'Anwenden',
      close: 'Schließen',
      modeLabel: 'Themenbasis',
      previewLabel: 'Vorschau',
      fields: {
        base: 'Base',
        surface: 'Surface',
        elevated: 'Elevated',
        accent: 'Accent',
        accentSoft: 'Accent soft',
        textPrimary: 'Primärtext',
        textSecondary: 'Sekundärtext',
        border: 'Rahmen',
        focusRing: 'Focus ring',
      },
    },
  },
  defaultAppPrompt: {
    title: 'Doku als Standard-App für .md-Dateien festlegen',
    subtitle: 'Doku öffnet nur die Systemeinstellungen. Es ändert nichts still im Hintergrund.',
    openPreferences: 'Systemeinstellungen öffnen',
    notNow: 'Jetzt nicht',
    dontAskAgain: 'Nicht erneut fragen',
    linuxHint: 'Unter Linux hängt der genaue Pfad von deiner Desktop-Umgebung ab.',
  },
  exportDialog: {
    title: 'PDF exportieren',
    subtitle: 'Wähle das PDF-Profil, das am besten zu diesem Dokument passt, und erzeuge es lokal.',
    profileLabel: 'PDF-Profil',
    profiles: {
      lualatex: {
        label: 'Typografisch',
        title: 'Typografisches PDF',
        description:
          'Redaktioneller und näher an einer gedruckten Seite. Gut, wenn Hierarchie, Serif-Rhythmus und Buchcharakter wichtig sind.',
      },
      weasy: {
        label: 'Web/Print',
        title: 'PDF im Web-Stil',
        description:
          'Näher an HTML und Print-CSS. Gut für eine modernere Seite mit browserähnlicher Anmutung.',
      },
    },
    documentLabel: 'Dokument',
    outputLabel: 'Ausgabepfad',
    outputHint: 'Doku erstellt gerade das PDF und speichert es am gewählten Ziel.',
    confirm: 'PDF exportieren',
    exporting: 'Exportiere…',
    close: 'Schließen',
    successTitle: 'Export abgeschlossen',
    successBody: 'Das PDF wurde erfolgreich unter diesem Pfad erstellt.',
    errorTitle: 'Export fehlgeschlagen',
    errorGeneric: 'Der PDF-Export ist fehlgeschlagen, bevor die Datei erstellt werden konnte.',
    resultEngineLabel: 'Verwendetes Profil',
    capturing: 'Diagramme und Charts für das PDF werden gerendert…',
    visualNote: 'Mermaid-Diagramme, Markmap-Mindmaps und Charts werden als Bilder eingebettet – genau wie in der Vorschau.',
    a4Note: 'A4-Blatt, gespiegelte Bindungsränder, Seitenzahlen: das PDF entspricht der Vorschauseite.',
  },
  vault: {
    empty: {
      title: 'Kein Vault geöffnet',
      body: 'Öffne einen Ordner, um deine Notizen zu verknüpfen, zu durchsuchen und wiederzufinden. Einzelne Dokumente kannst du wie gewohnt weiter schreiben.',
      action: 'Vault öffnen…',
      moreRecent: 'Weitere im Menü Datei',
    },
    counts: {
      label: 'Inhalt des Vaults',
      notes: 'Notizen',
      tags: 'Tags',
      openTasks: 'Offene Aufgaben',
      warnings: 'Notizen mit Warnungen',
      warningsHint: 'Ungültiger Front Matter: Diese Notizen sind indiziert, ihre Eigenschaften sollten aber geprüft werden.',
    },
    sections: {
      files: 'Dateien',
    },
    index: {
      opening: 'Vault wird geöffnet…',
      indexing: 'Indexierung · {{indexed}} von {{total}} Notizen',
      indexingUnknown: 'Indexierung…',
      reconciling: 'Index wird aktualisiert…',
      ready: 'Index aktuell',
      readyAnnouncement: 'Index bereit: {{count}} Notizen',
    },
    errors: {
      title: 'Vault kann nicht gelesen werden',
      'not-found': 'Der Vault „{{name}}“ ist an diesem Ort nicht mehr verfügbar.',
      'not-a-directory': 'Dieses Element ist kein Ordner. Wähle einen Ordner als Vault.',
      'permission-denied': 'Doku hat keine Berechtigung, diesen Ordner zu lesen.',
      'index-failed': 'Bei der Indexierung ist ein Fehler aufgetreten. Deine Notizen wurden nicht verändert.',
      'outside-vault': 'Diese Datei liegt außerhalb des geöffneten Vaults.',
      'no-vault-open': 'Bei der Indexierung ist ein Fehler aufgetreten. Deine Notizen wurden nicht verändert.',
      'already-exists': 'Ein Element mit diesem Namen existiert bereits.',
      'invalid-name': 'Dieser Name kann nicht für eine Datei verwendet werden.',
      'invalid-request': 'Ungültige Anfrage.',
      'stale-content': 'Die Notiz hat sich inzwischen geändert: Aktualisiere die Liste und versuche es erneut.',
      retry: 'Erneut versuchen',
      removeRecent: 'Aus der Liste entfernen',
    },
    announce: {
      opened: 'Vault „{{name}}“ geöffnet',
    },
    warnings: {
      open: "Notizen mit Warnungen anzeigen ({{count}})",
      title: "Notizen mit Warnungen",
      body: "Ihr Front Matter hat Zeilen, die Doku nicht lesen kann. Die Notizen bleiben indiziert; öffne eine, um sie zu korrigieren.",
      close: "Schließen",
      loading: "Wird geladen…",
      empty: "Gerade hat keine Notiz Warnungen.",
      line: "Zeile {{line}}",
      codes: {
        "frontmatter-malformed": "Front Matter nicht lesbar",
        "frontmatter-unclosed": "Front Matter nicht geschlossen",
      },
    },
  },
  info: {
    title: 'Doku',
    subtitle: 'Dein zweiter Verstand',
    versionLabel: 'Version',
    licenseLabel: 'Lizenz',
    local: 'Alles bleibt auf diesem Gerät.',
    support: {
      title: 'Doku unterstützen',
      body: 'Doku ist kostenlos, Open Source und lebt nur auf deinem Gerät. Eine Spende hält es so und finanziert die nächsten Funktionen.',
      cta: 'Unterstütz mich mit einer Spende',
      note: 'Sichere PayPal-Seite, öffnet sich im Browser.',
    },
    reportBug: 'Fehler melden',
    close: 'Schließen',
  },
  links: {
    pane: 'Verweise',
    linkedTitle: 'Verlinkte Verweise',
    unlinkedTitle: 'Unverlinkte Verweise',
    filterLabel: 'Verweise filtern',
    filterPlaceholder: 'Filtern…',
    loading: 'Verweise werden geladen…',
    emptyLinked: 'Noch keine Notiz verlinkt hierher.',
    emptyUnlinked: 'Keine Erwähnungen ohne Link.',
    emptyFilter: 'Kein Verweis passt zum Filter.',
    notInVault: 'Öffne eine Notiz aus dem Vault, um zu sehen, wer sie erwähnt.',
    countLabel: '{{count}} Verweise',
    openNote: '„{{note}}“ öffnen',
    link: 'Verlinken',
    linkConfirmTitle: 'Diese Erwähnung verlinken?',
    linkConfirmBody: 'In „{{note}}“ wird der Text „{{text}}“ zu einem Link auf „{{target}}“. Der sichtbare Text bleibt gleich.',
    linkDone: 'Erwähnung verlinkt.',
    unsavedBlocked: 'Speichere zuerst deine Änderungen in: {{titles}}.',
    rename: 'Umbenennen oder verschieben…',
    renameTitle: 'Notiz umbenennen oder verschieben',
    renameSubtitle: 'Links in anderen Notizen werden aktualisiert.',
    nameLabel: 'Name',
    folderLabel: 'Ordner',
    rootFolder: 'Hauptordner des Vaults',
    filesHeading: 'Zu aktualisierende Notizen',
    noFiles: 'Keine andere Notiz verlinkt hierher: Nur die Datei ändert sich.',
    fileLinks: '{{count}} Links',
    renameConfirm: 'Umbenennen und aktualisieren',
    cancel: 'Abbrechen',
    snapshotNote: 'Vor dem Schreiben legt Doku eine Kopie jeder Datei in .doku/history ab.',
    renameDone: 'Notiz umbenannt, {{count}} Notizen aktualisiert.',
    planning: 'Suche die zu aktualisierenden Links…',
    missingNote: 'Fehlende Notiz: zum Erstellen klicken',
    createConfirmTitle: 'Diese Notiz erstellen?',
    createConfirmBody: 'Doku erstellt „{{name}}“ in {{folder}}.',
    create: 'Erstellen',
    ambiguous: 'Mehrere Notizen heißen so: {{list}}. Ergänze den Ordner im Link.',
    aliasOf: 'Alias von {{title}}',
    blockRef: 'Block',
    followHint: 'Strg+Klick zum Öffnen',
  },
  properties: {
    pane: "Eigenschaften",
    noteSection: "Notiz",
    blockSection: "Block am Cursor",
    namespaceSection: "Namensraum",
    empty: "Diese Notiz hat noch keine Eigenschaften.",
    blockEmpty: "Dieser Block hat keine Eigenschaften.",
    blockNone: "Setze den Cursor in einen Block, um seine Eigenschaften zu sehen.",
    blockUntitled: "Block ohne Text",
    noDocument: "Öffne eine Notiz, um ihre Eigenschaften zu sehen.",
    malformed: "Einige Zeilen des Front Matter sind nicht lesbar; Doku lässt sie, wie sie sind.",
    unclosed: "Der Front Matter beginnt mit ---, wird aber nie geschlossen: Schließe ihn im Editor, um die Eigenschaften hier zu bearbeiten.",
    addProperty: "Eigenschaft hinzufügen",
    addToBlock: "Blockeigenschaft hinzufügen",
    keyLabel: "Name der Eigenschaft",
    keyPlaceholder: "Name, z. B. status",
    add: "Hinzufügen",
    cancel: "Abbrechen",
    remove: "{{key}} entfernen",
    addItem: "Wert zu {{key}} hinzufügen",
    addItemPlaceholder: "Hinzufügen…",
    removeItem: "{{value}} entfernen",
    openLink: "{{note}} öffnen",
    linkPlaceholder: "Name der Notiz",
    emptyValue: "Leer",
    yes: "Ja",
    no: "Nein",
    types: {
      text: "Text",
      number: "Zahl",
      boolean: "Kontrollkästchen",
      date: "Datum",
      datetime: "Datum und Uhrzeit",
      list: "Liste",
      link: "Link",
      linkList: "Links",
    },
    mismatchType: "Erwarteter Typ: {{type}}. Dieser Wert hat einen anderen Typ.",
    mismatchValue: "Kein erlaubter Wert. Erlaubt: {{values}}.",
    keyProblems: {
      empty: "Gib einen Namen ein.",
      invalid: "„{{key}}“ geht hier nicht als Name: Beginne mit einem Buchstaben oder einer Ziffer und vermeide „:“ und „#“ (bei Blockeigenschaften auch Leerzeichen).",
      duplicate: "„{{key}}“ gibt es schon.",
    },
    schemaProblem: "Eigenschaftsschema in .doku/config.json: {{detail}}",
    schemaProblems: {
      "invalid-json": "Die Datei ist kein gültiges JSON.",
      "invalid-shape": "„properties“ muss ein Objekt aus Namen und Typen sein.",
      "unknown-type": "„{{key}}“ hat einen unbekannten Typ, „{{type}}“.",
      "invalid-entry": "„{{key}}“ braucht einen Typ und gegebenenfalls eine Liste von Werten.",
    },
    namespaceLabel: "Wo diese Notiz liegt",
    namespaceChildren: "Notizen darin",
  },
  tags: {
    section: "Tags",
    treeLabel: "Tags des Vaults",
    empty: "Noch keine Tags: Schreibe #tag in eine Notiz oder tags: in ihren Front Matter.",
    notesCount: "Notizen: {{count}}",
    summary: "Notizen: {{notes}} · getaggte Blöcke: {{blocks}}",
    close: "Tag-Seite schließen",
    children: "In diesem Tag",
    noteTagged: "Ganze Notiz",
    loading: "Notizen werden geladen…",
    pageEmpty: "Keine Notiz trägt diesen Tag mehr.",
    error: "Die Notizen dieses Tags konnten nicht gelesen werden. Versuche es gleich noch einmal.",
    openTag: "Notizen mit dem Tag #{{tag}}",
    openAtLine: "in Zeile {{line}} öffnen",
  },
  outline: {
    toggle: "Gliederungsmodus",
    bullet: "Klicken, um in den Block zu zoomen · ziehen, um ihn mit seinen Kindern zu verschieben",
    breadcrumb: "Pfad des gezoomten Blocks",
    wholeNote: "Ganze Notiz",
    looseText: "Ein Teil des Textes steht außerhalb der Liste: Er bleibt, wie er ist, lässt sich aber nicht wie ein Block falten oder verschieben.",
    convert: "In Blöcke umwandeln",
    referenceCopied: "{{reference}} kopiert: In eine beliebige Notiz einfügen, um diesen Block anzuzeigen.",
    referenceUnavailable: "Setze den Cursor auf einen Listeneintrag, um seinen Verweis zu kopieren.",
  },
  slash: {
    tableColumn: "Spalte",
    items: {
      todo: "Aufgabe zu erledigen",
      doing: "Aufgabe in Arbeit",
      later: "Aufgabe für später",
      now: "Aufgabe für jetzt",
      done: "Aufgabe erledigt",
      today: "Heutiges Datum",
      tomorrow: "Morgiges Datum",
      yesterday: "Gestriges Datum",
      time: "Aktuelle Uhrzeit",
      scheduled: "Geplantes Datum",
      deadline: "Frist",
      pageReference: "Link zu einer Notiz",
      blockReference: "Blockverweis",
      pageEmbed: "Notiz einbetten",
      blockEmbed: "Block einbetten",
      table: "Tabelle",
      query: "Abfrage",
      template: "Vorlage",
      card: "Lernkarte",
      cloze: "Lückentext",
      quote: "Zitat",
      code: "Codeblock",
      note: "Hinweiskasten",
      tip: "Tippkasten",
      important: "Kasten „Wichtig“",
      warning: "Warnkasten",
      caution: "Kasten „Vorsicht“",
    },
  },
  embeds: {
    from: "Aus {{title}}",
    loop: "Diese Einbettung enthält sich selbst und wird daher nur einmal gezeigt.",
    missing: "Eingebetteter Inhalt nicht gefunden: Notiz, Block oder Überschrift wurden vielleicht umbenannt oder entfernt.",
    loading: "Eingebetteter Inhalt wird geladen…",
    callouts: {
      note: "Hinweis",
      tip: "Tipp",
      important: "Wichtig",
      warning: "Warnung",
      caution: "Vorsicht",
    },
  },
  journal: {
    section: "Journal",
    today: "Heute",
    view: "Journal",
    agenda: "Agenda",
    close: "Schließen",
    calendar: "Kalender",
    previousMonth: "Vorheriger Monat",
    nextMonth: "Nächster Monat",
    backToToday: "Zurück zu heute",
    hasNote: "Tagesnotiz",
    dueCount: "{{count}} fällig",
    overdue: "überfällig",
    dueOn: "Fällig am {{date}}",
    nothingDue: "An diesem Tag ist nichts fällig.",
    summary: "{{count}} Tagesnotizen",
    noToday: "Für heute gibt es noch keine Notiz.",
    createToday: "Heutige Notiz schreiben",
    loadOlder: "Ältere Tage anzeigen",
    loading: "Wird geladen…",
    empty: "Noch keine Tagesnotizen: Strg/Cmd+Umschalt+D öffnet die von heute.",
    error: "Doku konnte diesen Tag nicht lesen.",
    dueTitle: "Fristen und Geplantes",
    dueHint: "Aus allen Notizen des Vaults; wird nicht in diese Datei geschrieben.",
    openNote: "{{title}} öffnen",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} offene Aufgaben",
    groupBy: "Gruppieren nach",
    groups: {
      none: "Datum",
      note: "Notiz",
      tag: "Tag",
      priority: "Priorität",
    },
    buckets: {
      overdue: "Überfällig",
      today: "Heute",
      upcoming: "Nächste 7 Tage",
      later: "Später",
      undated: "Ohne Datum",
    },
    noTag: "Ohne Tag",
    noPriority: "Ohne Priorität",
    empty: "Keine offenen Aufgaben. Schreib TODO an den Anfang eines Blocks oder drück darauf Strg/Cmd+Eingabe.",
    loading: "Aufgaben werden geladen…",
    error: "Doku konnte die Aufgaben nicht lesen.",
    openAt: "{{title}} in Zeile {{line}} öffnen",
  },
  tasks: {
    markers: {
      TODO: "Zu erledigen",
      DOING: "In Arbeit",
      LATER: "Später",
      NOW: "Jetzt",
      WAITING: "Wartet",
      "IN-PROGRESS": "In Arbeit",
      DONE: "Erledigt",
      CANCELED: "Abgebrochen",
      CANCELLED: "Abgebrochen",
    },
    markDone: "Als erledigt markieren: {{text}}",
    markOpen: "Als nicht erledigt markieren: {{text}}",
    scheduled: "Geplant",
    deadline: "Frist",
    priority: "Priorität {{priority}}",
    stale: "Die Notiz hat sich inzwischen geändert, deshalb bleibt die Aufgabe, wie sie war.",
    unsaved: "{{title}} hat ungespeicherte Änderungen: Erledige die Aufgabe in der geöffneten Notiz.",
    failed: "Doku konnte die Aufgabe nicht ändern.",
    removeDate: "Datum entfernen",
  },
  queries: {
    untitled: "Abfrage",
    count: "{{count}} Ergebnisse",
    countOne: "1 Ergebnis",
    countLimited: "{{count}} von {{total}} Ergebnissen",
    loading: "Abfrage läuft…",
    empty: "Nichts passt zu dieser Abfrage.",
    failed: "Doku konnte diese Abfrage nicht ausführen.",
    openAsNote: "Als Notiz öffnen",
    savedAs: "Als {{title}} im Ordner Views gespeichert.",
    views: {
      list: "Liste",
      table: "Tabelle",
      kanban: "Kanban",
      calendar: "Kalender",
      gallery: "Galerie",
    },
    fields: {
      title: "Titel",
      path: "Pfad",
      tags: "Tags",
      created: "Erstellt",
      modified: "Geändert",
      text: "Block",
      task: "Aufgabe",
      priority: "Priorität",
      scheduled: "Geplant",
      deadline: "Frist",
    },
    noValue: "Kein Wert",
    yes: "Ja",
    no: "Nein",
    compact: "Kompakte Zeilen",
    sortBy: "Nach {{field}} sortieren",
    resize: "Breite der Spalte {{field}}",
    editCell: "{{field}} von {{title}}",
    openNote: "{{title}} öffnen",
    moveHint: "Ziehe eine Karte in eine andere Spalte oder drücke Alt+← bzw. Alt+→ auf ihr.",
    movedTo: "Nach {{value}} verschoben.",
    month: "Monat",
    week: "Woche",
    previous: "Zurück",
    next: "Weiter",
    today: "Heute",
    openDay: "Notiz vom {{date}} öffnen",
    more: "+{{count}} weitere",
    dayHint: "Ziehe einen Eintrag auf einen anderen Tag oder drücke Alt mit den Pfeiltasten auf ihm. Klicke auf einen Tag, um seine Notiz zu öffnen.",
    advanced: "Erweiterte Abfragen (#+BEGIN_QUERY) werden nicht unterstützt: Die Abfrage wird als Code angezeigt. Schreibe sie als {{query …}} oder als doku-query-Block neu.",
    errorTitle: "Diese Abfrage enthält einen Fehler",
    errorAt: "Zeile {{line}}, Spalte {{column}}",
    errors: {
      empty: "Die Abfrage ist leer.",
      "too-long": "Die Abfrage ist zu lang.",
      "too-deep": "Die Abfrage verschachtelt zu viele Klammern.",
      "unclosed-paren": "Eine Klammer ist nicht geschlossen.",
      "unexpected-close": "Es gibt eine schließende Klammer zu viel.",
      "unclosed-string": "Ein Anführungszeichen ist nicht geschlossen.",
      "unclosed-link": "Ein [[Link]] ist nicht geschlossen.",
      "unknown-filter": "Unbekannter Filter: {{detail}}.",
      "missing-argument": "{{detail}} braucht einen Wert.",
      "bad-argument": "Wert hier nicht erlaubt: {{detail}}.",
      "bad-date": "Kein Datum: {{detail}}. Schreibe today, -7d, +2w oder 2026-10-01.",
      "unknown-key": "Unbekannter Schlüssel: {{detail}}. Verwende from, where, sort, group, view, columns, limit, title oder date.",
      "duplicate-key": "{{detail}} steht zweimal da.",
      "bad-value": "Wert nicht erlaubt: {{detail}}.",
      "bad-line": "Schreibe „Schlüssel: Wert“ oder einen Listeneintrag „- Eintrag“: {{detail}}.",
      "bad-condition": "Schreibe eine Bedingung als „Feld Operator Wert“: {{detail}}.",
      "unknown-operator": "Unbekannter Operator: {{detail}}. Verwende =, !=, <, <=, >, >=, contains, startswith, exists, between oder in.",
      "kanban-group": "Ein Kanban braucht „group:“ mit der Eigenschaft, die die Spalten bildet.",
    },
    viewsTitle: "Ansichten",
    noViews: "Hier erscheinen Notizen, die nur aus einer Abfrage bestehen.",
  },
  templates: {
    insertTitle: "Vorlage einfügen",
    newTitle: "Neue Notiz aus Vorlage",
    search: "Vorlage suchen",
    name: "Name der Notiz",
    namePlaceholder: "Besprechung mit Acme",
    nameRequired: "Gib der neuen Notiz einen Namen.",
    inFolder: "Ordner: {{folder}}",
    root: "Vault-Stammordner",
    untitled: "Ohne Titel",
    empty: "Noch keine Vorlagen. Notizen im Ordner templates des Vaults sind Vorlagen.",
    noMatch: "Keine Vorlage passt.",
    loading: "Wird geladen…",
    count: "{{count}} Vorlagen",
    countOne: "1 Vorlage",
    preview: "Vorschau",
    previewEmpty: "Wähle eine Vorlage, um sie hier zu sehen.",
    insert: "Einfügen",
    create: "Notiz anlegen",
    cancel: "Abbrechen",
    created: "{{title}} aus {{template}} angelegt.",
    failed: "Doku konnte diese Vorlage nicht verwenden.",
    exists: "Hier gibt es schon eine Notiz mit diesem Namen.",
    invalidName: "Dieser Name kann nicht für eine Notiz verwendet werden.",
    noEditor: "Öffne eine Notiz im Editor, um eine Vorlage einzufügen.",
    hint: "↑ ↓ zum Wählen, Eingabe zum Bestätigen, Esc zum Schließen",
  },
  snippets: {
    title: "Textbausteine",
    description: "Texte, die du oft einfügst. Jeder ist ein Befehl der Palette, mit optionalem Tastenkürzel, und kennt dieselben Variablen wie Vorlagen.",
    empty: "Noch keine Textbausteine.",
    add: "Textbaustein hinzufügen",
    untitled: "Neuer Textbaustein",
    name: "Name",
    namePlaceholder: "Signatur",
    shortcut: "Tastenkürzel",
    shortcutNone: "Keins",
    shortcutRecord: "Tasten drücken…",
    shortcutClear: "Tastenkürzel entfernen",
    body: "Text",
    bodyHint: "Variablen: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{today}}, {{title}}, {{selection}}, {{cursor}}, {{prop:key}}, {{uuid}}",
    remove: "{{name}} löschen",
    conflict: "{{shortcut}} wird schon von {{command}} verwendet.",
    reserved: "{{shortcut}} bleibt für die Textbearbeitung (Kopieren, Einfügen, Rückgängig …): wähle ein anderes.",
    noEditor: "Öffne eine Notiz im Editor, um einen Textbaustein einzufügen.",
  },
  cards: {
    title: "Karteikarten",
    section: "Karten",
    review: "Wiederholen",
    reviewTag: "#{{tag}} wiederholen",
    counts: "Fällig: {{due}} · neu: {{new}} · alle: {{total}}",
    tagCounts: "#{{tag}}: {{due}} fällig von {{total}}",
    none: "Noch keine Karten: Füge einem Block #card hinzu und schreib die Antwort in die Blöcke darunter.",
    nothingDue: "Heute ist nichts zu wiederholen.",
    progress: "Karte {{current}} von {{total}}",
    show: "Antwort zeigen",
    noBack: "Unter dieser Karte steht keine Antwort.",
    source: "Aus {{title}}",
    interval: "{{count}} T",
    intervalLabel: "Nächste Wiederholung in Tagen: {{count}}",
    doneTitle: "Sitzung beendet",
    done: "Wiederholte Karten: {{count}}",
    doneGrades: "Vergessen {{again}} · schwer {{hard}} · gut {{good}} · leicht {{easy}}",
    close: "Schließen",
    failed: "Die Karten konnten nicht geladen werden.",
    saveFailed: "Die Antwort konnte nicht gespeichert werden.",
    unsaved: "„{{title}}“ hat ungespeicherte Änderungen: Speichere sie, um den Fortschritt dieser Karte zu behalten, oder überspring die Karte.",
    stale: "Die Karte hat sich in ihrer Notiz geändert, seit die Wiederholung begann. Überspring sie oder schließ die Wiederholung und öffne die Notiz.",
    skip: "Überspringen",
    hidden: "verborgene Antwort",
    macro: "Karten: {{due}} von {{total}} fällig",
    macroReview: "Diese Karten wiederholen",
    macroError: "Karten: {{message}}",
    keys: "Leertaste zeigt die Antwort · 1 bis 4 antworten",
    grades: {
      again: "Vergessen",
      hard: "Schwer",
      good: "Gut",
      easy: "Leicht",
    },
  },
  history: {
    title: "Verlauf",
    heading: "Verlauf von {{title}}",
    close: "Verlauf schließen",
    loading: "Verlauf wird gelesen…",
    failed: "Der Verlauf dieser Notiz konnte nicht gelesen werden.",
    versions: "Versionen",
    commits: "Git-Commits",
    noVersions: "Noch keine früheren Versionen. Doku behält eine, sobald sich die Notiz ändert.",
    versionAria: "Version vom {{time}}, {{size}}",
    commitAria: "Commit vom {{time}} von {{author}}: {{subject}}",
    left: "Diese Version",
    right: "Jetzt",
    same: "Diese Version entspricht der Notiz von jetzt.",
    summary: "Geänderte Zeilen: {{removed}} in dieser Version, {{added}} jetzt",
    unchanged: "{{count}} unveränderte Zeilen zeigen",
    restore: "Diese Version wiederherstellen",
    restoreTitle: "Version vom {{time}} wiederherstellen?",
    restoreMessage: "Die Notiz kehrt zu diesem Text zurück. Was sie jetzt enthält, bleibt im Verlauf.",
    restoreConfirm: "Wiederherstellen",
    cancel: "Abbrechen",
    restored: "Version vom {{time}} wiederhergestellt.",
    failedRestore: "Die Version konnte nicht wiederhergestellt werden.",
    openAsNote: "Als neue Notiz öffnen",
    openedAsNote: "Version als {{name}} gespeichert.",
    copyName: "{{title}} (Version {{time}})",
    failedOpen: "Die Version konnte nicht als Notiz gespeichert werden.",
    noteUnsaved: "Speichere zuerst {{title}}: Der Verlauf arbeitet mit der gespeicherten Notiz.",
    failedVersion: "Diese Version konnte nicht gelesen werden.",
    autoCommitAsk: "Dieser Vault wünscht alle {{minutes}} Minuten einen Git-Commit. Doku macht sie erst, wenn du es auf diesem Computer erlaubst.",
    autoCommitAllow: "Auf diesem Computer erlauben",
    autoCommitOn: "Doku committet diesen Vault auf diesem Computer alle {{minutes}} Minuten in Git.",
    autoCommitStop: "Commits beenden",
    autoCommitBlocked: "Dieser Vault wünscht alle {{minutes}} Minuten einen Git-Commit, aber sein Repository führt eigene Filterbefehle aus oder hat seine Git-Daten woanders, daher macht Doku hier keine automatischen Commits.",
    more: "{{count}} weitere Zeilen zeigen",
  },
  trash: {
    title: "Papierkorb",
    empty: "Der Papierkorb ist leer. Gelöschte Notizen bleiben hier, bis du ihn leerst.",
    moveToTrash: "In den Papierkorb",
    moved: "{{name}} ist im Papierkorb.",
    restoreAria: "{{name}} wiederherstellen",
    restored: "{{name}} ist zurück.",
    restoredAs: "{{name}} ist als {{path}} zurück: Der Platz war belegt.",
    deleteAria: "{{name}} endgültig löschen",
    deleteTitle: "{{name}} endgültig löschen?",
    deleteMessage: "Es verlässt den Vault und kann nicht wiederhergestellt werden.",
    emptyTrash: "Papierkorb leeren",
    emptyTitle: "Papierkorb leeren?",
    emptyMessage: "Alles im Papierkorb verlässt den Vault und kann nicht wiederhergestellt werden.",
    deleteConfirm: "Löschen",
    cancel: "Abbrechen",
    deletedAt: "Gelöscht {{time}} aus {{folder}}",
    root: "der obersten Ebene des Vaults",
    failed: "{{name}} konnte nicht in den Papierkorb verschoben werden.",
    failedRestore: "{{name}} konnte nicht wiederhergestellt werden.",
    failedDelete: "Löschen aus dem Papierkorb fehlgeschlagen.",
    unsaved: "Speichere zuerst {{title}} und verschiebe es dann in den Papierkorb.",
  },
  pdf: {
    fileLabel: "PDF",
    title: "PDF",
    opening: "PDF wird geöffnet…",
    failed: "Dieses PDF konnte nicht geöffnet werden. Es ist vielleicht beschädigt, mit einem Passwort geschützt oder größer als 200 MB.",
    close: "PDF schließen",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    fitWidth: "An Breite anpassen",
    zoomValue: "{{value}} %",
    page: "Seite",
    pageOf: "von {{count}}",
    previousPage: "Vorherige Seite",
    nextPage: "Nächste Seite",
    searchLabel: "Im PDF suchen",
    searchPrevious: "Vorheriger Treffer",
    searchNext: "Nächster Treffer",
    highlightMatch: "Treffer markieren",
    found: "{{current}} von {{count}}",
    notFound: "Kein Treffer für „{{query}}“",
    invert: "Farben umkehren",
    sidebar: "Inhalt und Markierungen",
    outline: "Inhalt",
    highlights: "Markierungen",
    noOutline: "Dieses PDF hat kein Inhaltsverzeichnis.",
    noHighlights: "Noch keine Markierungen. Wähle Text aus und dann Markieren, oder ziehe einen Bereich auf.",
    highlight: "Markieren",
    highlightArea: "Bereich markieren",
    color: "Farbe der Markierung",
    areaLabel: "Bereich auf Seite {{page}}",
    openBlock: "In der Anmerkungsnotiz öffnen",
    remove: "Markierung entfernen",
    added: "Markierung zu {{note}} hinzugefügt.",
    failedHighlight: "Die Markierung konnte nicht gespeichert werden.",
    failedRemove: "Die Markierung konnte nicht entfernt werden.",
    noteUnsaved: "Speichere zuerst {{title}}: Es gibt noch nicht gespeicherte Änderungen.",
    colorValue: "Farbe der Markierung: {{color}}",
    missing: "{{name}} ist nicht im Vault.",
    pageAria: "Seite {{page}}",
    highlightAria: "Markierung auf Seite {{page}}: {{text}}",
    keys: "Wähle Text aus und drücke H, um ihn zu markieren, oder suche Text mit Strg+F und drücke H, um den Treffer zu markieren. Bild auf und Bild ab blättern, Plus und Minus zoomen, Esc beendet den Bereichsmodus oder schließt das PDF.",
    colors: { yellow: "Gelb", green: "Grün", blue: "Blau", red: "Rot", purple: "Lila" },
  },
  canvas: {
    newCanvas: "Neue Leinwand",
    newCanvasPrompt: "Name der neuen Leinwand",
    createError: "Die Leinwand konnte nicht erstellt werden.",
    fileLabel: "Leinwand",
    label: "Leinwand {{name}}: {{nodes}} Karten und {{edges}} Verbindungen.",
    keys: "Doppelklick auf die Leinwand oder N fügt eine Karte hinzu. Tab wechselt zwischen den Karten und dann den Verbindungen, die Pfeiltasten verschieben die ausgewählten und Umschalt mit den Pfeiltasten ändert die Größe einer Karte, Eingabe bearbeitet oder öffnet sie, Entf entfernt sie. C verbindet die zwei ausgewählten Karten. Plus und Minus zoomen, 0 passt die Leinwand an die Ansicht an.",
    nodeRole: "Karte",
    selectedCount: "{{count}} Karten ausgewählt",
    toolbar: "Werkzeuge der Leinwand",
    addText: "Karte hinzufügen",
    addNote: "Notiz hinzufügen",
    addLink: "Webseite hinzufügen",
    linkPrompt: "Webadresse",
    linkInvalid: "Gib eine Webadresse ein, die mit http:// oder https:// beginnt.",
    add: "Hinzufügen",
    noteSearch: "Notiz suchen",
    noNotes: "Keine Notizen gefunden.",
    group: "Gruppieren",
    color: "Farbe",
    align: "Ausrichten",
    toNote: "In Notiz umwandeln",
    untitledNote: "Ohne Titel",
    toNoteError: "Die Notiz konnte nicht erstellt werden.",
    delete: "Löschen",
    undo: "Rückgängig",
    redo: "Wiederholen",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    zoomLevel: "{{percent}} %",
    fit: "An Ansicht anpassen",
    exportImage: "Als Bild speichern",
    png: "PNG-Bild",
    svg: "SVG-Bild",
    exported: "Gespeichert unter {{path}}",
    exportFailed: "Das Bild konnte nicht gespeichert werden.",
    emptyTitle: "Eine leere Leinwand",
    emptyBody: "Doppelklicke irgendwo, um eine Karte hinzuzufügen, oder ziehe eine Notiz aus der Vault-Leiste hierher.",
    emptyCard: "Leere Karte",
    brokenTitle: "Diese Leinwand konnte nicht gelesen werden.",
    brokenBody: "Eine Kopie der Datei wurde als {{name}} aufbewahrt; was du jetzt hinzufügst, ersetzt sie.",
    brokenReadOnly: "Es konnte keine Kopie der Datei erstellt werden, daher wird sie schreibgeschützt angezeigt und bleibt unverändert.",
    figureLabel: "Leinwand {{name}}",
    connectSelected: "Die zwei ausgewählten Karten verbinden",
    edgeName: "Verbindung von {{from}} zu {{to}}",
    create: "Leinwand erstellen",
    cancel: "Abbrechen",
    textNode: "Karte",
    fileNode: "Notiz {{name}}",
    linkNode: "Webseite {{url}}",
    groupNode: "Gruppe {{label}}",
    untitledGroup: "Gruppe",
    missingFile: "{{name}} ist nicht im Vault.",
    openNote: "{{name}} öffnen",
    openLink: "Im Browser öffnen",
    editText: "Text der Karte",
    groupLabel: "Name der Gruppe",
    edgeLabel: "Beschriftung der Verbindung",
    connect: "Auf eine andere Karte ziehen, um sie zu verbinden",
    colors: { none: "Keine Farbe", '1': "Rot", '2': "Orange", '3': "Gelb", '4': "Grün", '5': "Cyan", '6': "Lila" },
    aligns: { left: "Linke Kanten", center: "Mitten", right: "Rechte Kanten", top: "Obere Kanten", middle: "Vertikale Mitten", bottom: "Untere Kanten" },
  },
  graph: {
    title: "Graph",
    open: "Graph",
    close: "Graph schließen",
    summary: "Notizen: {{notes}} · Links: {{links}}",
    laying: "Graph wird angeordnet…",
    failed: "Der Graph konnte nicht geladen werden. Versuche es gleich noch einmal.",
    empty: "Keine Notiz passt zu diesen Filtern.",
    emptyVault: "In diesem Vault gibt es noch keine Notizen: Der Graph erscheint mit der ersten.",
    searchLabel: "Im Graph suchen",
    searchPlaceholder: "Notiz suchen…",
    found: "Gefunden: {{count}} · Eingabe öffnet die erste",
    notFound: "Keine Notiz passt zu „{{query}}“.",
    folder: "Ordner",
    allFolders: "Ganzer Vault",
    tag: "Tag",
    allTags: "Alle Tags",
    orphans: "Notizen ohne Links",
    journal: "Tagesnotizen",
    tagNodes: "Tags als Knoten",
    colorBy: "Färben nach",
    byFolder: "Ordner",
    byTag: "Tag",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    fit: "An Ansicht anpassen",
    exportPng: "Als PNG speichern",
    exportSvg: "Als SVG speichern",
    exportMenu: "Als Bild speichern",
    exported: "Graph gespeichert unter {{path}}.",
    exportFailed: "Der Graph konnte nicht gespeichert werden.",
    canvasLabel: "Graph mit {{notes}} Notizen und {{links}} Links. Pfeiltasten verschieben ihn, Plus und Minus zoomen, 0 passt ihn an die Ansicht an.",
    hover: "Backlinks: {{backlinks}} · ausgehende Links: {{outlinks}}",
    hoverTag: "Notizen: {{count}}",
    local: {
      pane: "Graph",
      title: "Lokaler Graph",
      depth: "Tiefe",
      noNote: "Öffne eine Notiz des Vaults, um die Notizen um sie herum zu sehen.",
      alone: "Noch keine Links zu oder von dieser Notiz.",
      openFull: "Ganzen Graph öffnen",
      summary: "Notizen: {{notes}} · Tiefe {{depth}}",
    },
  },
  commands: {
    categories: {
      search: 'Suche',
      file: 'Datei',
      tabs: 'Tabs',
      view: 'Ansicht',
      insert: 'Einfügen',
      vault: 'Vault',
      app: 'Doku',
    },
    labels: {
      'search.commands': 'Befehlspalette',
      'search.notes': 'Zur Notiz…',
      'search.text': 'Im Vault suchen',
      'search.replace': 'Im Vault ersetzen',
      'file.new': 'Neues Dokument',
      'file.open': 'Datei öffnen…',
      'file.save': 'Speichern',
      'file.saveAs': 'Speichern unter…',
      'file.export': 'Als PDF exportieren…',
      'tabs.next': 'Nächster Tab',
      'tabs.previous': 'Vorheriger Tab',
      'tabs.close': 'Tab schließen',
      'view.write': 'Ansicht Schreiben',
      'view.split': 'Ansicht Geteilt',
      'view.preview': 'Ansicht Vorschau',
      'view.leftPanel': 'Linkes Panel ein- oder ausblenden',
      'view.rightPanel': 'Rechtes Panel ein- oder ausblenden',
      'view.quickActions': 'Formatierungsleiste ein- oder ausblenden',
      'view.immersive': 'Immersives Lesen',
      'view.outline': "Gliederungsmodus ein- oder ausschalten",
      'insert.cycleTask': "Aufgabe weiterschalten: zu erledigen, in Arbeit, erledigt",
      'vault.open': 'Vault öffnen…',
      'vault.close': 'Vault schließen',
      'vault.rename': 'Umbenennen oder verschieben…',
      'vault.copyBlockReference': "Blockverweis kopieren",
      'vault.today': "Journal von heute",
      'vault.journal': "Journal",
      'insert.template': "Vorlage einfügen",
      'vault.newFromTemplate': "Neue Notiz aus Vorlage",
      'vault.agenda': "Agenda",
      'vault.graph': "Graph",
      'vault.reviewCards': "Karteikarten wiederholen",
      'vault.newCanvas': "Neue Leinwand",
      'vault.history': "Verlauf der Notiz",
      'vault.trash': "Notiz in den Papierkorb",
      'app.guide': 'Hilfe',
      'app.settings': 'Einstellungen',
      'app.about': 'Über Doku',
    },
  },
  palette: {
    title: 'Befehlspalette',
    modes: {
      commands: 'Befehle',
      notes: 'Notizen',
      search: 'Suchen',
    },
    placeholders: {
      commands: 'Befehl eingeben…',
      notes: 'Zu einer Notiz nach Titel oder Alias…',
      search: 'Im Vault suchen: Wörter, "Phrasen", tag:, path:…',
    },
    recent: 'Zuletzt',
    noResults: 'Keine Treffer.',
    noVault: 'Öffne einen Vault, um Notizen zu finden und ihren Text zu durchsuchen.',
    openVault: 'Vault öffnen…',
    indexing: 'Doku indiziert den Vault: Die Ergebnisse kommen gleich.',
    createNote: 'Notiz „{{name}}“ anlegen',
    notesCount: 'Notizen: {{count}}',
    resultsCount: 'Notizen: {{count}} · Zeilen: {{lines}}',
    moreLines: '+{{count}} in dieser Notiz',
    line: 'Zeile {{line}}',
    keyboardHint: '↑ ↓ bewegen · Enter öffnet · Tab wechselt den Bereich · Esc schließt',
    operatorsTitle: 'Suchoperatoren',
    operators: [
      {
        syntax: '"genaue Phrase"',
        description: 'die Wörter direkt nacheinander, in dieser Reihenfolge',
      },
      {
        syntax: '-Wort',
        description: 'Notizen ohne dieses Wort (auch -"Phrase")',
      },
      {
        syntax: 'tag:Name',
        description: 'Notizen mit diesem Tag oder einem darunter verschachtelten',
      },
      {
        syntax: 'path:Ordner',
        description: 'Notizen, deren Pfad diesen Text enthält',
      },
      {
        syntax: 'prop:Schlüssel=Wert',
        description: 'Notizen mit diesem Eigenschaftswert; prop:Schlüssel für jeden Wert',
      },
      {
        syntax: 'task:todo',
        description: 'Notizen mit offenen Aufgaben; task:done für erledigte',
      },
      {
        syntax: 'has:link',
        description: 'Notizen mit Links; auch has:image, has:tag, has:alias, has:task, has:canvas',
      },
    ],
    replace: {
      toggle: 'Ersetzen',
      label: 'Ersetzen durch',
      placeholder: 'Neuer Text',
      include: '{{name}} einbeziehen',
      apply: 'Alle ersetzen ({{count}})',
      confirmTitle: 'Im Vault ersetzen?',
      confirmBody: 'Neuer Text: „{{text}}“. Vorkommen: {{count}} · Notizen: {{files}}. Vorher legt Doku von jeder Notiz eine Kopie in .doku/history ab.',
      confirm: 'Ersetzen',
      cancel: 'Abbrechen',
      done: 'Fertig. Ersetzte Vorkommen: {{count}} · aktualisierte Notizen: {{files}}.',
      failed: 'Nichts ersetzt: {{error}}',
      nothing: 'Ersetzt werden die Wörter und Phrasen, nach denen du suchst: Gib mindestens eines ein.',
    },
  },
  supportPrompt: {
    title: 'Doku lebt von den Menschen, die es nutzen',
    lead: 'Doku ist kostenlos und quelloffen, ohne Werbung und ohne Tracking: Deine Dokumente bleiben auf deinem Gerät.',
    body: 'Fehlerbehebungen, neue Funktionen und die Pflege für Linux, Windows und macOS werden durch Spenden der Nutzerinnen und Nutzer getragen. Wenn Doku dir hilft, ist jetzt ein guter Moment, mitzuhelfen: Schon ein kleiner Betrag macht einen Unterschied.',
    signature: 'Danke, Lorenzo',
    tiersLabel: 'Wähle deinen Betrag',
    suggested: 'Empfohlen',
    effects: {
      5: 'Ein Abend voller Fehlerbehebungen',
      10: 'Eine neue Funktion rückt näher',
      25: 'Ein Monat Pflege auf drei Systemen',
      50: 'Ein finanzierter Entwicklungssprint',
    },
    other: 'Anderer Betrag',
    otherEffect: 'Den Betrag auf PayPal wählen',
    donate: '{{amount}} spenden',
    donateOther: 'Mit PayPal spenden',
    later: 'Später',
    note: 'PayPal öffnet sich im Browser. Dieser Aufruf erscheint einmal im Monat.',
    thanksTitle: 'Herzlichen Dank',
    thanksBody: 'PayPal hat sich im Browser geöffnet. Deine Unterstützung hält Doku frei und lebendig.',
    close: 'Schließen',
  },
  fontCatalog: {
    categories: {
      sans: 'Serifenlos',
      serif: 'Mit Serifen',
      monospace: 'Festbreite',
      accessibility: 'Barrierefreiheit',
    },
    use: {
      'Inter': 'Moderne Oberflächen und Desktop-Apps',
      'Roboto': 'Allgemeiner Oberflächentext',
      'Open Sans': 'Professionelle Apps und Dokumente',
      'IBM Plex Sans': 'Unternehmenssoftware und Produkttexte',
      'Ubuntu': 'Freundliche Desktop-Notizen',
      'Source Sans 3': 'Lange Dokumente und Oberflächen',
      'Work Sans': 'Bildschirmtitel und UI',
      'Nunito': 'Lockere Notizen mit weichem Ton',
      'Manrope': 'Minimale Oberflächen und Dashboards',
      'Source Serif 4': 'Berichte, Handbücher, professionelle PDFs',
      'Merriweather': 'Gut lesbare Druck- und PDF-Seiten',
      'Lora': 'Redaktionelle Langtexte',
      'Libre Baskerville': 'Klassische, formelle PDFs',
      'EB Garamond': 'Bücher, Essays, klassische PDFs',
      'Crimson Pro': 'Belletristik und Manuskripte',
      'Playfair Display': 'Redaktionelle Titel und Cover',
      'JetBrains Mono': 'Code und technische Daten',
      'Fira Code': 'Code mit Ligaturen',
      'Roboto Mono': 'Tabellen und Code',
      'Source Code Pro': 'Code und technische Dokumentation',
      'Inconsolata': 'Kompakter Code und Tabellen',
      'OpenDyslexic': 'Erleichtertes Lesen bei Dyslexie',
      'Atkinson Hyperlegible': 'Hohe Lesbarkeit für alle',
      'Lexend': 'Flüssiges Lesen, weniger Ermüdung',
      'Noto Sans': 'Universelle Abdeckung, jede Sprache',
      'Montserrat': 'Geometrische Titel und Plakate',
      'Raleway': 'Elegante Titel und Cover',
      'Rubik': 'Runde, freundliche Oberflächen',
      'Karla': 'Kompakte Grotesk für Notizen',
      'Public Sans': 'Neutrale institutionelle Dokumente',
      'Outfit': 'Moderne geometrische Titel',
      'DM Sans': 'Klare Oberfläche und Fließtext',
      'Figtree': 'Leichter, freundlicher Oberflächentext',
      'Noto Serif': 'Universelle Serif für jede Sprache',
      'Literata': 'Langes Lesen und E-Books',
      'Bitter': 'Slab Serif fürs Lesen am Bildschirm',
      'Alegreya': 'Literarische Prosa und Essays',
      'Vollkorn': 'Klassischer, warmer Fließtext',
      'Newsreader': 'Redaktionelle und Zeitungstypografie',
      'Cormorant Garamond': 'Display-Serif für Cover',
      'Red Hat Mono': 'Kompakter, lesbarer Code',
      'Atkinson Hyperlegible Next': 'Maximale Lesbarkeit, mehr Schnitte',
    },
    preview: {
      sans: 'Klarer Oberflächentext',
      serif: 'Redaktionelle Langprosa',
      monospace: 'Code, Tabellen, Metadaten',
      accessibility: 'Barrierearmer Lesefluss',
    },
  },
  guideCenter: {
    title: 'Guide Center',
    subtitle: 'Doku erklärt sich selbst, ohne dich aus der Seite zu ziehen.',
    searchLabel: 'In der Hilfe suchen',
    searchPlaceholder: 'Markdown, Panels, Kurzbefehle…',
    navLabel: 'Hilfebereiche',
    noResults: 'Kein Bereich passt zur aktuellen Suche.',
    close: 'Hilfe schließen',
    copy: 'Snippet kopieren',
    copied: 'Snippet kopiert',
    livePreview: 'Live-Vorschau',
    resultsCount: '{{count}} Abschnitte',
    outlineTitle: 'Inhalt',
    outlineBody: 'Springe zu jedem Kapitel des Handbuchs.',
    shortcutKeysHeader: 'Tasten',
    shortcutActionHeader: 'Aktion',
    sections: {
      quickStart: {
        title: 'Schnellstart',
        summary: 'Seite öffnen und direkt schreiben.',
        intro:
          'Doku soll den Einstieg reibungsarm machen: öffnen, schreiben, speichern. Die Oberfläche bleibt ruhig und hilfreich, statt erst Konfiguration zu verlangen.',
        bullets: [
          'Nutze Datei, um ein neues Dokument anzulegen oder eine vorhandene Markdown-Datei zu öffnen.',
          'Schreibe in der Mitte, beobachte Status und Ansicht im Header und lass Autosave die Routine übernehmen.',
          'Wechsle zwischen Schreiben, Vorschau und Split, je nachdem ob du entwirfst oder überarbeitest.',
        ],
        snippetLabel: 'Start-Snippet',
        snippet: `# Dokumenttitel

Schreibe den ersten Absatz ohne Eile.

- Ein Kernpunkt
- Ein nützliches Detail
- Ein sauberer Abschluss`,
      },
      uiTour: {
        title: 'Oberflächenrundgang',
        summary: 'Die Shell in wenigen Sekunden verstehen.',
        intro:
          'Die Oberfläche von Doku besteht aus klaren Zonen: leichtem Header, zentraler Seite und optionalen Seitenleisten. Jeder Bereich hat genau eine Aufgabe.',
        bullets: [
          'Der Header bündelt Dateiaktionen, Ansichten, Speichern, Hilfe, Export und Einstellungen.',
          'Das linke Panel zeigt Dokumentkontext, Kennzahlen und schnelle Struktur.',
          'Das rechte Panel nimmt Notizen, Lesehilfen und sekundäre Flächen auf.',
        ],
      },
      markdown: {
        title: 'Markdown-Grundlagen',
        summary: 'Die wichtigsten Formen für den Alltag.',
        intro:
          'Für gutes Schreiben in Markdown brauchst du nur wenige wiederkehrende Muster. Doku hält sie im Editor und in der Vorschau gut lesbar.',
        bullets: [
          'Nutze `#` und `##`, um schon vor dem langen Text eine klare Hierarchie aufzubauen.',
          'Listen und Zitate eignen sich gut für Notizen, Gliederungen, Revisionen und Begleitmaterial.',
          'Inline-Code und Codeblöcke helfen, wenn Syntax oder Pfade exakt bleiben müssen.',
        ],
        snippetLabel: 'Markdown-Beispiel',
        snippet: `# Kapitel eins

Ein Absatz mit **Betonung** und \`Inline-Code\`.

> Ein kurzes Zitat für den Ton.

1. Erster Gedanke
2. Zweiter Gedanke
3. Schluss`,
      },
      outline: {
        title: "Gliederung und Blöcke",
        summary: "In Blöcken schreiben, sie verschieben, falten und überall wiederverwenden.",
        intro: "Im Gliederungsmodus ist eine Vault-Notiz ein Baum aus Blöcken: Jeder Listeneintrag ist ein Block, die darunter eingerückten Einträge sind seine Kinder. Die Datei bleibt eine normale Markdown-Liste, die jeder Editor lesen kann. Notizen in journals/ öffnen sich als Gliederung; doku-mode: outline im Front Matter oder \"defaultMode\": \"outline\" in .doku/config.json bewirkt dasselbe für andere Notizen. Die Listen-Schaltfläche in der Leiste wechselt den Modus für die Sitzung, ohne die Datei zu ändern.",
        bullets: [
          "Klicke auf einen Aufzählungspunkt, um in seinen Block zu zoomen: Der Rest der Notiz wird ausgeblendet, der Pfad über dem Editor führt zurück. Ziehe einen Aufzählungspunkt, um den Block mit seinen Kindern zu verschieben.",
          "Falte einen Block mit dem Pfeil, der am Rand erscheint, oder mit Strg/Cmd+↑ und ↓. Notizen, die Logseq mit collapsed:: true gespeichert hat, öffnen sich mit diesen Blöcken gefaltet.",
          "Blockverweis kopieren in der Befehlspalette gibt dem Block eine ID und kopiert ((id)). Woanders eingefügt zeigt er den Text des Blocks. {{embed ((id))}} oder ![[Notiz#^id]] zeigt den ganzen Block mit seinen Kindern; ![[Notiz]] und ![[Notiz#Überschrift]] zeigen eine Notiz oder einen Abschnitt, eingerahmt und mit der Herkunftsnotiz überschrieben.",
          "Tippe / für das Einfügemenü (Aufgaben, Daten, Links und Einbettungen, Tabellen, Formatierung) und < am Zeilenanfang für Zitate, Code und Kästen wie > [!NOTE]. Die Menüs funktionieren auch im Dokumentmodus.",
          "Text außerhalb der Liste bleibt, wie er ist; In Blöcke umwandeln macht aus jedem Absatz und jeder Überschrift einen Block. In PDFs werden Einbettungen vollständig als Zitate gedruckt, und Blockverweise werden zu ihrem Text mit einer Fußnote, die die Notiz nennt.",
        ],
        items: [
          { keys: "Eingabe", action: "Neuer Block (am Blockanfang ein neuer Block darüber)" },
          { keys: "Tab / Umschalt + Tab", action: "Block mit seinen Kindern ein- oder ausrücken" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Block unter seinen Geschwistern verschieben" },
          { keys: "Strg/Cmd + ↑ / Strg/Cmd + ↓", action: "Block falten oder aufklappen" },
          { keys: "Alt + → / Alt + ←", action: "In den Block zoomen oder zurück" },
          { keys: "Esc", action: "Ganzen Block auswählen: ↑ ↓ verschieben die Auswahl, Esc kehrt zum Text zurück" },
        ],
      },
      journal: {
        title: "Journal, Aufgaben und Agenda",
        summary: "Eine Notiz für jeden Tag, Aufgaben mit Datum, eine Liste mit allem Fälligen.",
        intro: "In einem Vault hat jeder Tag seine eigene Notiz im Ordner journals, benannt nach dem Datum. Aufgaben sind Blöcke, die mit TODO, DOING, LATER, NOW, WAITING oder DONE beginnen, oder GitHub-Kontrollkästchen: Sie können eine Priorität ([#A], [#B], [#C]) und in der Zeile darunter ein geplantes Datum oder eine Frist tragen, so wie Logseq sie schreibt. Die Datei bleibt einfaches Markdown.",
        bullets: [
          "Strg/Cmd+Umschalt+D öffnet die heutige Notiz und legt sie aus templates/Journal.md an, wenn der Vault diese Datei hat. Die Journal-Ansicht zeigt die Tage untereinander, den neuesten zuerst.",
          "Der Reiter Kalender im rechten Bereich markiert Tage mit Notiz und Tage mit fälligen Aufgaben; ein Klick auf einen Tag öffnet seine Notiz.",
          "Strg/Cmd+Eingabe schaltet eine Aufgabe weiter: TODO, DOING, DONE, dann ohne Markierung. In der Vorschau erledigst du eine Aufgabe mit dem Kontrollkästchen.",
          "Tippe /scheduled oder /deadline, um ein Datum aus einem Kalender zu wählen.",
          "Die Agenda zeigt alle offenen Aufgaben des Vaults: überfällig, heute, nächste 7 Tage, später und ohne Datum, auf Wunsch nach Notiz, Tag oder Priorität gruppiert. Die heutige Notiz endet mit den bis heute fälligen Aufgaben; dieser Abschnitt wird nicht in die Datei geschrieben.",
          "In .doku/config.json benennt \"journal\": {\"format\": \"yyyy_MM_dd\"} die Tagesnotizen wie Logseq, und \"tasks\": {\"workflow\": \"now\"} beginnt den Zyklus bei LATER statt bei TODO.",
        ],
        items: [
          { keys: "Strg/Cmd+Umschalt+D", action: "Heutige Notiz öffnen" },
          { keys: "Strg/Cmd+Eingabe", action: "Markierung der Aufgabe weiterschalten" },
          { keys: "/scheduled, /deadline", action: "Datum für die Aufgabe wählen" },
          { keys: "Pfeiltasten, Bild auf/ab", action: "Im Kalender bewegen" },
          { keys: "Eingabe", action: "Notiz des gewählten Tages öffnen" },
        ],
      },
      queries: {
        title: "Abfragen und Ansichten",
        summary: "Listen, Tabellen, Boards und Kalender aus deinen Notizen.",
        intro: "Ein Abfrageblock findet Notizen oder Blöcke nach Tag, Link, Eigenschaft, Aufgabe oder Datum und zeigt sie in der Vorschau an der Stelle des Blocks. Logseq-Abfragen schreibt man {{query (and #projekt (task TODO))}}; Doku-Abfragen sind ein umzäunter doku-query-Block mit from, where, sort, group, view und columns. Die Dateien bleiben schlichtes Markdown.",
        bullets: [
          "Eine doku-query lässt sich als Liste, Tabelle, Kanban-Board, Kalender oder Galerie mit dem ersten Bild jeder Notiz zeigen.",
          "In einer Tabelle sortiert ein Klick auf den Spaltentitel, Ziehen am Rand ändert die Breite; das Bearbeiten einer Zelle schreibt diese Eigenschaft in ihre Notiz.",
          "Im Kanban ändert das Verschieben einer Karte in eine andere Spalte die Eigenschaft, nach der gruppiert wird; im Kalender ändert das Verschieben eines Eintrags sein Datum.",
          "Eine Notiz, die nur aus einer Abfrage besteht, ist eine gespeicherte Ansicht: Sie steht unter Ansichten im Vault-Bereich. Als Notiz öffnen macht aus jeder Abfrage eine solche.",
          "Fehler nennen Zeile und Spalte; in PDFs wird jede Ansicht als Tabelle oder Liste gedruckt.",
        ],
        items: [
          { keys: "Enter", action: "Tabellenzelle bearbeiten und schreiben" },
          { keys: "Esc", action: "Zelle ohne Änderung verlassen" },
          { keys: "Alt+← / Alt+→", action: "Karte in die Nachbarspalte, Eintrag um einen Tag verschieben" },
          { keys: "Alt+↑ / Alt+↓", action: "Kalendereintrag um eine Woche verschieben" },
        ],
      },
      templates: {
        title: "Vorlagen und Textbausteine",
        summary: "Notizen, die schon gegliedert beginnen, und Text, den du nie zweimal tippst.",
        intro: "Jede Notiz im Ordner templates eines Vaults ist eine Vorlage. Beim Einfügen oder beim Anlegen einer Notiz daraus werden ihre Variablen ausgefüllt: {{title}}, {{date}} oder {{date:dddd D MMMM}}, {{time}}, {{today}}, {{tomorrow}}, {{yesterday}}, {{vault}}, {{folder}}, {{selection}}, {{prop:schlüssel}}, {{uuid}} und {{cursor}} für die Stelle des Cursors. Auch <% today %> aus Logseq funktioniert.",
        bullets: [
          "Tippe /template in einer Notiz oder führe „Vorlage einfügen“ aus der Palette aus, um eine Vorlage an der Cursorposition einzufügen; ihre Eigenschaften kommen in den Front Matter der Notiz, wenn sie fehlen.",
          "„Neue Notiz aus Vorlage“ fragt nach einem Namen und legt die Notiz neben der an, die du gerade liest.",
          "Tagesnotizen beginnen mit templates/Journal.md. In .doku/config.json wählt \"templates\": { \"journal\": \"…\", \"byFolder\": { \"Projekte\": \"templates/Projekt.md\" } } eine andere und gibt den neuen Notizen eines Ordners eine eigene.",
          "Textbausteine stehen in den Einstellungen: ein Name für die Palette, ein optionales Tastenkürzel und ein Text mit denselben Variablen.",
        ],
        items: [
          { keys: "/template", action: "Eine Vorlage im Editor einfügen" },
          { keys: "{{cursor}}", action: "Wo der Cursor nach dem Einfügen steht" },
          { keys: "Strg/⌘+K", action: "Einen Textbaustein aus der Palette ausführen" },
        ],
      },
      cards: {
        title: "Karteikarten",
        summary: "Lernen mit verteilter Wiederholung, aus deinen eigenen Notizen.",
        intro: "Ein Block mit dem Tag #card ist eine Karteikarte: Sein Text ist die Frage, die Blöcke darunter sind die Antwort. Schreib {{cloze Wörter}}, um diese Wörter zu verbergen, bis die Antwort gezeigt wird. Doku plant jede Wiederholung mit der SM-2-Methode und speichert den Fortschritt in .doku/cards.json, nie in deinen Notizen.",
        bullets: [
          "Karten im Vault-Bereich zeigt, was heute fällig ist, die neuen Karten und alle, auch pro Tag; Wiederholen beginnt mit den am längsten fälligen Karten, dann kommen die neuen.",
          "Wähle nach jeder Antwort, wie gut du dich erinnert hast: Vergessen bringt die Karte morgen zurück, Leicht schiebt sie am weitesten hinaus.",
          "Eine Karte bekommt bei der ersten Wiederholung eine Block-ID (^id), damit beim Verschieben oder Umbenennen der Notiz ihr Fortschritt bleibt.",
          "{{cards (and [[Anatomie]] (property stufe schwer))}} in einer Notiz zeigt, wie viele dieser Karten fällig sind, mit einer Schaltfläche, um nur diese zu wiederholen.",
          "In PDFs erscheinen Karten als normale Blöcke, mit den verborgenen Wörtern an ihrem Platz.",
        ],
        items: [
          { keys: "Leertaste", action: "Antwort zeigen" },
          { keys: "1 · 2 · 3 · 4", action: "Vergessen · Schwer · Gut · Leicht" },
          { keys: "Esc", action: "Sitzung beenden" },
        ],
      },
      canvas: {
        title: "Leinwand",
        summary: "Ideen, Notizen und Links auf einer Fläche anordnen.",
        intro: "Eine Leinwand ist eine Fläche mit Karten, gespeichert als .canvas-Datei im Format JSON Canvas, das auch Obsidian verwendet: Dieselbe Datei lässt sich in beiden Apps öffnen. Lege eine mit Neue Leinwand in der Vault-Leiste an.",
        bullets: [
          "Doppelklicke auf die Leinwand, um eine Karte hinzuzufügen, und schreibe Markdown hinein; ziehe eine Notiz aus der Vault-Leiste, um sie auf der Leinwand zu zeigen.",
          "Ziehe eine Karte, um sie zu verschieben, und ihre Ecken, um die Größe zu ändern; Karten rasten an einem Raster ein (mit Alt frei platzieren). Ziehe einen Rahmen, um mehrere auszuwählen, und gruppiere, färbe oder richte sie aus.",
          "Ziehe vom Punkt an der Seite einer Karte zu einer anderen, um sie zu verbinden; ein Doppelklick auf eine Verbindung gibt ihr einen Namen.",
          "Eine Notiz auf einer Leinwand führt die Leinwand unter ihren Backlinks auf, und wenn du die Notiz verschiebst oder umbenennst, wird die Leinwand angepasst.",
          "Als Bild speichern erzeugt ein PNG oder SVG der ganzen Leinwand.",
        ],
        items: [
          { keys: "Doppelklick · N", action: "Karte hinzufügen" },
          { keys: "Eingabe", action: "Ausgewählte Karte bearbeiten oder öffnen" },
          { keys: "C", action: "Die zwei ausgewählten Karten verbinden" },
          { keys: "Leertaste + ziehen · Mausrad", action: "Über die Leinwand bewegen" },
          { keys: "Strg + Mausrad · + · −", action: "Zoomen" },
          { keys: "0", action: "Leinwand an die Ansicht anpassen" },
        ],
      },
      history: {
        title: "Verlauf und Papierkorb",
        summary: "Kehre zu einer früheren Version einer Notiz zurück und hole gelöschte Notizen wieder.",
        intro: "Jedes Mal, wenn sich eine Notiz ändert, behält Doku den neuen Text im Vault (.doku/versions). Gelöschte Notizen und Ordner kommen in den Papierkorb, ebenfalls im Vault, bis du ihn leerst.",
        bullets: [
          "Öffne Verlauf über das Menü ⋯ oder die Palette: Wähle eine Version, um Wort für Wort zu sehen, was sich seitdem geändert hat.",
          "Wiederherstellen setzt diesen Text zurück; was die Notiz direkt davor enthielt, bleibt als Version erhalten, es geht also nichts verloren.",
          "Als neue Notiz öffnen speichert die alte Version neben der Notiz, um daraus zu kopieren.",
          "Doku behält eine Version pro Minute für zehn Minuten, eine alle zehn Minuten für die Stunde, eine pro Stunde für den Tag und danach eine pro Tag, bis zu 100 pro Notiz und 30 Tage (history.keep und history.days in .doku/config.json).",
          "Liegt der Vault in einem Git-Repository und ist Git installiert, zeigt der Verlauf auch die Commits, die die Notiz geändert haben; wünscht git.autoCommitMinutes in .doku/config.json automatische Commits, macht Doku sie erst, wenn du es im Verlauf auf diesem Computer erlaubst.",
        ],
        items: [
          { keys: "Entf, oder Cmd+Rücktaste auf macOS (im Vault-Bereich)", action: "Die ausgewählte Datei oder den Ordner in den Papierkorb" },
          { keys: "⋯ › Verlauf", action: "Versionen der geöffneten Notiz" },
          { keys: "Esc", action: "Verlauf schließen" },
        ],
      },
      pdf: {
        title: "PDF",
        summary: "PDFs im Vault lesen und Wichtiges markieren.",
        intro: "PDFs im Vault öffnen sich in einer Ansicht über dem Editor: Klicke eines im Vault-Bereich an oder folge einem Link darauf. Markierungen werden in einer Notiz neben dem PDF gespeichert und erscheinen so in Suche, Backlinks und Graph wie jede andere Notiz.",
        bullets: [
          "Wähle Text aus und dann Markieren (oder drücke H), um ihn in der gewählten Farbe zu speichern; ziehe einen Bereich auf, um eine Abbildung oder Tabelle zu markieren.",
          "Jede Markierung wird zu einer Zeile der Notiz „Name.annotations.md“, mit einem Link zurück zu ihrer Seite: [[Paper.pdf#page=3&hl=…]].",
          "Verlinke aus jeder Notiz eine Seite mit [[Paper.pdf#page=12]]: Die Ansicht öffnet sich auf dieser Seite.",
          "Die Suche findet Wörter im ganzen PDF; die Seitenleiste zeigt das Inhaltsverzeichnis und deine Markierungen.",
          "Farben umkehren macht ein helles PDF im dunklen Design angenehm lesbar.",
        ],
        items: [
          { keys: "H", action: "Ausgewählten Text markieren" },
          { keys: "Strg + F, dann H", action: "Gefundenen Text markieren" },
          { keys: "Bild auf · Bild ab", action: "Vorherige oder nächste Seite" },
          { keys: "+ · −", action: "Zoom" },
          { keys: "Strg + F", action: "Im PDF suchen" },
          { keys: "Entf", action: "Fokussierte Markierung entfernen" },
          { keys: "Esc", action: "PDF schließen" },
        ],
      },
      graph: {
        title: "Graph",
        summary: "Sieh, wie deine Notizen miteinander verlinkt sind.",
        intro: "Der Graph zeichnet jede Notiz des Vaults als Punkt und jeden Link zwischen zwei Notizen als Linie. Ein Punkt wächst mit den Notizen, die auf ihn verlinken, und nimmt die Farbe seines Ordners oder seines ersten Tags an.",
        bullets: [
          "Er öffnet sich über Graph im Vault-Bereich oder mit dem Befehl Graph in der Palette. Ein Klick auf eine Notiz öffnet sie; zeigst du darauf, siehst du ihre Links.",
          "Filter behalten einen Ordner oder einen Tag und blenden Notizen ohne Links oder Tagesnotizen aus; Tags als Knoten fügt für jeden Tag einen Knoten hinzu, verbunden mit seinen Notizen.",
          "Tippe ins Suchfeld, um Notizen hervorzuheben; die Eingabetaste öffnet die erste.",
          "Der Reiter Graph im rechten Bereich zeigt die Notizen, die einen, zwei oder drei Links von der gelesenen Notiz entfernt sind.",
          "Als Bild speichern sichert den Graph als PNG oder SVG.",
        ],
        items: [
          { keys: "← ↑ → ↓", action: "Graph verschieben" },
          { keys: "+ / −", action: "Vergrößern und verkleinern" },
          { keys: "0", action: "Graph an die Ansicht anpassen" },
          { keys: "Esc", action: "Zurück zum Editor" },
        ],
      },
      shortcuts: {
        title: 'Kurzbefehle und Rhythmus',
        summary: 'Weniger Maus, mehr Kontinuität.',
        intro:
          'Doku belohnt einen ruhigen Fluss. Häufige Aktionen bleiben nah, aber die Tastatur soll den gesamten Grundpfad tragen können.',
        bullets: [
          'Verwende Escape, um Menüs und Dialoge zu schließen und sofort zur Seite zurückzukehren.',
          'Verwende Cmd/Ctrl+S zum Speichern und Cmd/Ctrl+Shift+S für Speichern unter.',
          'Speichere regelmäßig, auch wenn Autosave aktiv ist: der Status zeigt dir immer, wo du stehst.',
          'Halte Panels beim Schreiben geschlossen und öffne sie nur für Struktur oder Überprüfung.',
        ],
        items: [
          { keys: 'Strg/Cmd + S', action: 'Dokument speichern' },
          { keys: 'Strg/Cmd + Umschalt + S', action: 'Speichern unter…' },
          { keys: 'Strg/Cmd + N', action: 'Neues leeres Dokument' },
          { keys: 'Strg/Cmd + W', action: 'Aktiven Tab schließen' },
          { keys: 'Strg/Cmd + Tab', action: 'Nächster Tab (Umschalt für den vorherigen)' },
          { keys: 'Strg/Cmd + 1…9', action: 'Zu Tab 1…9 springen' },
          { keys: 'Esc', action: 'Schließt Menüs, Dialoge und den Immersiv-Modus' },
          { keys: '↑ ↓ / Bild↑ Bild↓ / Pos1 Ende / Leertaste', action: 'Scrollt die Vorschauseite' },
          { keys: '← →', action: 'Scrollt die Vorschau seitlich, wenn sie überläuft' },
          { keys: "Strg/Cmd + Klick auf einen Link", action: "Öffnet die verlinkte Notiz (Vault)" },
        ],
      },
      visualBlocks: {
        title: 'Diagramme und Charts',
        summary: 'Zeichnen mit Text: Mermaid, Markmap, Charts.',
        intro:
          'Drei eingezäunte Blöcke verwandeln reinen Text in Bilder, die live in der Vorschau gerendert und in jedem PDF-Export als Abbildung eingebettet werden.',
        bullets: [
          '`mermaid` zeichnet Flussdiagramme, Sequenzen, Klassen- und Zustandsdiagramme.',
          '`markmap` macht aus einer Überschriftengliederung eine Mindmap.',
          '`chart` nimmt einen kleinen JSON-Block (Balken, Linien, Flächen, Kreis) und zeichnet ihn mit der App-Palette.',
          'Füge eine fertige Vorlage aus der Schnellaktionsleiste ein; ungültige Blöcke zeigen einen klaren Fehler statt die Seite zu zerstören.',
        ],
        snippetLabel: 'Drei Blöcke zum Kopieren',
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
        title: 'Als PDF exportieren',
        summary: 'Zwei Profile, eine A4-Seite.',
        intro:
          'Der Export-Button erzeugt ein echtes A4-Dokument, vollständig offline, aus der gebündelten Laufzeit. Nichts wird je abgeschnitten, und die Datei entspricht dem, was die Vorschau zeigt.',
        bullets: [
          'Typografisch (LuaLaTeX): Buchsatz mit Mikrotypografie, umbrechendem Code, adaptiven Tabellen und gespiegelten Bindungsrändern.',
          'Web/Druck (WeasyPrint): der gedruckte Zwilling der Vorschauseite – gleiche Schriftskala, Abstände, Farben und Schriften.',
          'Breite Tabellen passen sich der Spalte an, lange Wörter und URLs brechen um, Code läuft nie über das Blatt hinaus, Tabellenköpfe wiederholen sich über Seiten.',
          'Mermaid-, Markmap- und Chart-Blöcke werden als Bilder eingebettet; die gewählte Schreibschrift gilt für Text, Überschriften und Code.',
        ],
      },
      typography: {
        title: 'Typografie, Thema und Zoom',
        summary: 'Mach die Seite zu deiner, ohne sie zu verlassen.',
        intro:
          'Doku bringt 42 Open-Source-Schriftfamilien, drei Themen plus eine eigene Palette und Oberflächenzoom von 75 % bis 150 % mit.',
        bullets: [
          'Wähle die Schreibschrift in den Einstellungen: sie gilt für Oberfläche, Editor, Vorschau und PDF-Export.',
          'Der Barrierefreiheitsmodus wechselt zu OpenDyslexic, Atkinson Hyperlegible oder Lexend für müheloses Lesen.',
          'Helles, dunkles und System-Thema folgen dem Betriebssystem; das eigene Thema lässt jede Farbe der Oberfläche setzen.',
          'Inhaltsfarben (Links, Überschriften, Code, Zitate) lassen sich in der Schnellaktionsleiste anpassen und mit einem Klick zurücksetzen.',
        ],
      },
      workspace: {
        title: 'Arbeitsbereich, Panels und Daten',
        summary: 'Wo Dateien und Zustand leben.',
        intro:
          'Die linke Leiste ist ein Live-Explorer des aktuellen Ordners; die rechte zeigt Metriken, letzte Dokumente und den Sitzungsstatus. Alles bleibt lokal.',
        bullets: [
          'Öffne eine gespeicherte Datei, um die linke Leiste zum Explorer zu machen: Dateien und Ordner anlegen, Verzeichnisse aufklappen, zwischen Dokumenten springen.',
          'Tabs merken sich, was offen war; Sitzung und Ansichtsmodus werden beim nächsten Start wiederhergestellt.',
          'Autosave sichert Entwürfe; das Statusabzeichen in der Kopfzeile sagt immer, ob die Seite gespeichert ist.',
          'Daten liegen in Dokumente/Doku (oder in AppUser neben der ausführbaren Datei in der portablen Windows-Version).',
        ],
      },
      notes: {
        title: "Vault, Links und Verweise",
        summary: "Notizen, die miteinander sprechen.",
        intro:
          "Ein Vault ist ein gewöhnlicher Ordner mit Markdown-Dateien, den Doku auf deinem Computer indiziert. Er verbindet Notizen: Schreib [[Name]], und eine Notiz verweist auf eine andere; du siehst, wer was erwähnt, und kannst umbenennen, ohne Links zu zerstören. Die Dateien bleiben deine, in jedem Editor lesbar, und Doku ändert sie nur, nachdem es dich gefragt hat.",
        bullets: [
          "Zum Einstieg: Datei → Vault öffnen… und einen Ordner wählen, auch einen, den du schon mit Obsidian oder Logseq nutzt. Die Karte links zählt Notizen, Tags und offene Aufgaben; der Index folgt auch Änderungen außerhalb von Doku.",
          "Verlinken: Tippe `[[`, und Doku schlägt Notizen nach Titel oder Alias vor; `[[Notiz#` schlägt ihre Überschriften vor, `((` die Blöcke mit einer ID. Mit `[[Notiz|anderer Text]]` zeigt der Link einen anderen Text.",
          "Folgen: In der Vorschau genügt ein Klick, im Editor Strg+Klick (⌘+Klick auf dem Mac). Bleibst du auf einem Link stehen, siehst du den Anfang der Notiz, ohne sie zu öffnen.",
          "Ein gestrichelter Link führt zu einer Notiz, die es noch nicht gibt: Klick darauf, und Doku fragt, ob und wo sie angelegt werden soll. So wächst eine Idee am schnellsten.",
          "Verweise: Im rechten Bereich zeigt der Reiter mit dem Link-Symbol die Notizen, die auf die geöffnete verweisen, mit der Zeile des Links, und jene, die sie ohne Link nennen; „Verlinken“ macht die Erwähnung nach einer Bestätigung zum Link.",
          "Umbenennen oder verschieben: Datei → Umbenennen oder verschieben…, oder die Notiz auf einen Ordner ziehen. Doku listet zuerst die betroffenen Notizen auf, korrigiert dann alle Links und legt eine Kopie der Dateien in .doku/history ab.",
          "Eine `^id` am Zeilenende benennt diesen Block, damit du ihn anderswo mit `((id))` oder `[[Notiz#^id]]` zitieren kannst. Die ID bleibt in der Datei, ist aber in der Vorschau und im PDF unsichtbar.",
          "In PDFs von Vault-Notizen erscheinen Links als Text ohne Adresse. Vault und Links lassen sich unter Einstellungen → Vorschaufunktionen abschalten; „Notizen mit Warnungen“ auf der Karte weist auf Front Matter hin, das korrigiert werden sollte.",
        ],
        snippetLabel: "Eine Notiz für deinen Vault",
        snippet: `# Projekt Alpha

Ziel: die erste Version bis März liefern. ^ziel

Kick-off in [[Tagebuch#Montag]], Details im [[Plan|Arbeitsplan]].
Noch zu schreiben: [[Risiken]].

In einer anderen Notiz holt ((ziel)) den Satz mit der ID zurück.`,
      },
      search: {
        title: "Suche und Befehlspalette",
        summary: "Jede Notiz, Zeile oder Aktion per Tastatur.",
        intro:
          "Ein Fenster mit drei Tabs: Befehle, Notizen und Volltextsuche im Vault. Es öffnet sich per Tastatur oder über die Lupe in der Symbolleiste; Tab wechselt zwischen den Tabs, die Pfeiltasten wählen eine Zeile, Enter führt sie aus.",
        bullets: [
          "Befehle (Strg+K, ⌘K auf dem Mac): jede Aktion von Doku mit Namen und Tastenkürzel. Ein paar Buchstaben genügen, auch verstreut: „spu“ findet „Speichern unter…“. Die zuletzt benutzten Befehle stehen oben.",
          "Notizen (Strg+O): springt zu einer Notiz nach Titel oder Alias. Hat keine Notiz diesen Namen, legt die letzte Zeile sie an.",
          "Suchen (Strg+Umschalt+F): Wörter in beliebiger Reihenfolge, „exakte Phrasen“ in Anführungszeichen, -Wort schließt Notizen mit diesem Wort aus. Jede Notiz zeigt die gefundenen Zeilen; Enter öffnet die Notiz an dieser Zeile.",
          "Operatoren grenzen die Suche ein: tag:projekt, path:Archiv/, prop:status=entwurf, task:todo oder task:done, has:link, has:image… Ein Minus davor schließt aus. Bei leerem Feld erscheint die Liste der Operatoren, ein Klick fügt einen ein.",
          "Ersetzen (Strg+Umschalt+H): Suchtext und Ersatz eingeben, die Vorschau Notiz für Notiz prüfen und abhaken, was unverändert bleiben soll. Doku ersetzt nur ganze Wörter, lässt Front Matter und Links unberührt (zum Umbenennen einer Notiz gibt es „Umbenennen oder verschieben…“, das ihre Links anpasst) und legt vorher eine Kopie der Dateien in .doku/history ab.",
          "Notizen und Suche brauchen einen geöffneten Vault; Befehle funktionieren immer. Suche und Palette lassen sich unter Einstellungen → Vorschaufunktionen abschalten.",
        ],
        items: [
          { keys: "Strg/Cmd + K", action: "Befehlspalette" },
          { keys: "Strg/Cmd + O", action: "Notiz nach Namen öffnen" },
          { keys: "Strg/Cmd + Umschalt + F", action: "Im Vault suchen" },
          { keys: "Strg/Cmd + Umschalt + H", action: "Im Vault ersetzen" },
          { keys: "Tab / Umschalt + Tab", action: "Nächster oder vorheriger Tab der Palette" },
          { keys: "↑ ↓ / Bild↑ Bild↓", action: "Durch die Zeilen gehen" },
          { keys: "Enter", action: "Gewählte Zeile öffnen oder ausführen" },
          { keys: "Esc", action: "Palette schließen" },
        ],
      },
      properties: {
        title: "Eigenschaften, Tags und Namensräume",
        summary: "Typisierte Metadaten, ohne YAML anzufassen.",
        intro: "Der Bereich Eigenschaften rechts zeigt den Front Matter der offenen Notiz im Vault als Zeilen aus Namen und Werten, jede mit einem Editor für ihren Typ. Doku schreibt nur die Zeile neu, die du änderst: Reihenfolge, Kommentare und Formatierung des Rests bleiben, wie du sie geschrieben hast.",
        bullets: [
          "Typen: Text, Zahl, Kontrollkästchen, Datum, Datum und Uhrzeit, Liste, Link und Liste von Links. Doku leitet den Typ jeder Eigenschaft aus dem ganzen Vault ab und schlägt bereits benutzte Namen und Werte vor.",
          "Eigenschaft hinzufügen legt den Front Matter an, wenn die Notiz keinen hat. Der Papierkorb entfernt eine Eigenschaft, und Strg+Z macht jede Änderung rückgängig, wie im Editor.",
          "Blockeigenschaften: Setze den Cursor in einen Block, um seine Zeilen schlüssel:: wert zu sehen und zu bearbeiten, so wie Logseq sie schreibt. In der Vorschau erscheinen sie als kompakte Zeile unter dem Block.",
          "#tag im Text und tags: im Front Matter sind derselbe Tag. #bereich/unter ist ein Kind von #bereich: Der Abschnitt Tags des Vaults zeigt den Baum mit der Zahl der Notizen, und die Suche tag:bereich schließt die Kinder ein.",
          "Klicke auf einen Tag, im Baum oder auf einen Chip in der Vorschau, um seine Seite zu öffnen: alle Notizen und Blöcke mit diesem Tag, ohne eine Datei anzulegen. Esc schließt sie.",
          "Namensraum: Eine Notiz in Projekt/Kunde/ zeigt die Ordner darüber und die Notizen im gleichnamigen Ordner. Ein optionales Schema in .doku/config.json legt Typen und erlaubte Werte fest; ein Wert, der nicht passt, bekommt ein Warnsymbol. Eigenschaften und Tags lassen sich unter Einstellungen → Vorschaufunktionen abschalten.",
        ],
      },
      manual: {
        title: 'Markdown-Handbuch',
        summary: 'Vollständige integrierte Referenz von Lorenzo DM.',
        intro:
          'Dieser Abschnitt integriert das vollständige Markdown-Handbuch im Produkt und präsentiert es als redaktionelle Referenz von Lorenzo DM.',
        bullets: [
          'Die Struktur folgt dem vollständigen Handbuch mit Grundsyntax und erweiterter Syntax.',
          'Jeder Beispielblock kann direkt kopiert und im Doku-Arbeitsbereich getestet werden.',
          'Die Live-Vorschau zeigt sofort den Unterschied zwischen Rohsyntax und gerendertem Ergebnis.',
        ],
        snippetLabel: 'Vollständiges Handbuch',
        snippet: `# Markdown-Handbuch

Version: 20201226  
Von Lorenzo DM

Dieses grundlegende Blatt basiert auf dem Referenzmaterial von [Markdown Guide](https://www.markdownguide.org) und wurde für den praktischen Einsatz in Doku angepasst.

## Inhaltsverzeichnis

### Grundlagen

1. [Grundsyntax](#grundsyntax)
2. [Überschriften](#uberschriften)
3. [Fett](#fett)
4. [Kursiv](#kursiv)
5. [Blockzitat](#blockzitat)
6. [Listen](#listen)
7. [Code](#code)
8. [Trennlinie](#trennlinie)
9. [Links](#links)
10. [Bilder](#bilder)

### Nützliche Erweiterungen

1. [Erweiterte Syntax](#erweiterte-syntax)
2. [Fußnoten](#fußnoten)
3. [Tabellen](#tabellen)
4. [Hoch- und Tiefstellung](#hoch--und-tiefstellung)
5. [Codeblöcke](#codeblocke)
6. [IDs und Sprunglinks](#ids-und-sprunglinks)
7. [Hervorgehobener Text](#hervorgehobener-text)
8. [Sonderzeichen](#sonderzeichen)

## Grundsyntax

Dies sind die Elemente des ursprünglichen Markdown von John Gruber. Fast jede Anwendung unterstützt sie.

## Überschriften

Lasse immer ein Leerzeichen zwischen \`#\` und dem Text.

\`\`\`md
# Überschrift 1
## Überschrift 2
### Überschrift 3
#### Überschrift 4
##### Überschrift 5
###### Überschrift 6
\`\`\`

## Fett

\`\`\`md
**fetter Text**
\`\`\`

Ergebnis: **fetter Text**

## Kursiv

\`\`\`md
_kursiver Text_
*kursiver Text*
\`\`\`

Ergebnis: _kursiver Text_ oder *kursiver Text*

Nützliche Kombinationen:

\`\`\`md
_Text mit **teilweiser** Betonung_
**_stark betonter Text_**
\`\`\`

## Blockzitat

\`\`\`md
> Erster Absatz.
>
> Zweiter Absatz.
\`\`\`

> Erster Absatz.
>
> Zweiter Absatz.

## Listen

### Nummerierte Liste

\`\`\`md
1. Erstes Element
2. Zweites Element
    1. Erstes Unterelement
    2. Weiteres Unterelement
3. Drittes Element
\`\`\`

### Nicht nummerierte Liste

\`\`\`md
- Erstes Element
- Zweites Element
    - Unterelement
    - Weiteres Unterelement
- Drittes Element
\`\`\`

## Code

Für Inline-Code verwende den Backtick.

\`\`\`md
\`code\`
\`\`\`

Ergebnis: \`code\`

## Trennlinie

\`\`\`md
***
\`\`\`

***

Lass danach eine Leerzeile stehen.

## Links

\`\`\`md
[Liber Liber](https://www.liberliber.it)
<https://www.liberliber.it>
\`\`\`

## Bilder

\`\`\`md
![beschreibender Text](immagini/image.jpg)
_dies ist die Bildunterschrift_
\`\`\`

Oder ein Bild im Netz:

\`\`\`md
![Liber Liber](https://www.liberliber.it/online/wp-content/uploads/2017/03/logo_liberliber.png)
*Dies ist das Logo von Liber Liber*
\`\`\`

## Erweiterte Syntax

Viele moderne Anwendungen unterstützen zusätzliche Funktionen über das Basis-Markdown hinaus.

## Fußnoten

\`\`\`md
Hier steht der Verweis auf eine Fußnote[^1].

[^1]: Und dies ist die Fußnote.
\`\`\`

## Tabellen

\`\`\`md
| links | mitte | rechts |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |
\`\`\`

| links | mitte | rechts |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |

## Hoch- und Tiefstellung

\`\`\`md
X^2^
H~2~O
\`\`\`

Erwartetes Ergebnis in kompatiblen Renderern: X^2^ und H~2~O

## Codeblöcke

\`\`\`\`md
\`\`\`
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}
\`\`\`
\`\`\`\`

## IDs und Sprunglinks

\`\`\`md
#### Beispielüberschrift {#eine-uberschrift}
[Zur Überschrift](#eine-uberschrift)
[Zu einer normalen Überschrift](#klickbare-uberschrift)
\`\`\`

## Hervorgehobener Text

\`\`\`md
==Dies ist hervorgehobener Text==
\`\`\`

## Sonderzeichen

Wenn nötig, setze einen Backslash vor die Zeichen:

\`\`\`md
\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\< \\> \\# \\+ \\. \\! \\|
\`\`\`

## Schlussbemerkung

Nicht jede Erweiterung wird von jedem Konverter unterstützt, aber dieses Blatt deckt die nützlichsten Formen für den redaktionellen Alltag in Doku ab.`,
      },
    },
  },
};
