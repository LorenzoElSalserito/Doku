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
      inlineFormula: 'Inline-Formel',
      formulaBlock: 'Formelblock',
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
      tableHeader: 'Tabellenkopf',
      tableText: 'Tabellentext',
      math: 'Formeln',
      readable: 'Gelten auch im PDF Web/Print. Ist eine Farbe auf der Seite schlecht lesbar, hellt Doku sie auf oder dunkelt sie ab.',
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
      unreadable: 'Dieser Ordner konnte nicht gelesen werden. Prüfe, ob er noch da ist und ob du ihn öffnen darfst.',
      draftHint: 'Speichere diesen Entwurf, damit die linke Leiste zu einem echten Workspace-Explorer wird.',
      openFolder: 'Aktueller Ordner',
      newFile: 'Neue Datei',
      newFolder: 'Neuer Ordner',
      newFilePrompt: 'Name der neuen Markdown-Datei',
      newFolderPrompt: 'Name des neuen Ordners',
      createFileError: 'Die Datei konnte nicht erstellt werden. Prüfe den Namen und versuche es erneut.',
      createFolderError: 'Der Ordner konnte nicht erstellt werden. Prüfe den Namen und versuche es erneut.',
      openCreatedError: 'Die Datei wurde erstellt, konnte aber nicht geöffnet werden. Öffne sie aus der Ordnerliste.',
      cancel: "Abbrechen",
      create: "Erstellen",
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
    outsideEditKept: 'Diese Notiz wurde auch außerhalb des Editors an denselben Zeilen geändert. Dein Text ist geblieben; die andere Version steht im Verlauf der Notiz.',
    outsideEditReplaced: 'Diese Datei wurde auch außerhalb des Editors geändert. Deine Version ist geblieben und hat die andere ersetzt.',
    leaveUnsavedTitle: 'Ohne Speichern schließen?',
    leaveUnsavedMessage:
      'Einige Änderungen konnten nicht gespeichert werden. Prüfe, ob der Ordner verfügbar ist und ob du darin schreiben darfst. Wenn du Doku jetzt schließt, gehen diese Änderungen verloren.',
    leaveUnsavedConfirm: 'Ohne Speichern schließen',
    leaveUnsavedCancel: 'Doku offen lassen',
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
    zoomHint: 'Skaliert die gesamte Oberfläche, ohne die gewählte Doku-Schrift zu ändern.',
    restartNotice: 'Starte Doku neu, um visuelle Änderungen sauber anzuwenden.',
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
    fontAccessibilityMode: 'Barrierefreie Schrift für Oberfläche und Schreibbereich verwenden',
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
    errorGlibc:
      'Der PDF-Export braucht eine neuere C-Bibliothek, als dieses Linux-System hat: glibc {{required}} oder neuer, dieses System hat {{system}}. Aktualisiere das System oder nutze Doku auf einer neueren Linux-Version.',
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
      readyAnnouncement: 'Index bereit. Notizen: {{count}}',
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
    countLabelOne: '{{count}} Verweis',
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
    fileLinksOne: "{{count}} Link",
    renameConfirm: 'Umbenennen und aktualisieren',
    cancel: 'Abbrechen',
    snapshotNote: 'Vor dem Schreiben legt Doku eine Kopie jeder Datei in .doku/history ab.',
    renameDone: 'Notiz umbenannt. Aktualisierte Notizen: {{count}}.',
    planning: 'Suche die zu aktualisierenden Links…',
    missingNote: 'Fehlende Notiz: zum Erstellen klicken',
    missingPicture: "Im Vault gibt es kein Bild namens {{name}}.",
    createConfirmTitle: 'Diese Notiz erstellen?',
    createConfirmBody: 'Doku erstellt „{{name}}“ in {{folder}}.',
    create: 'Erstellen',
    ambiguous: 'Mehrere Notizen heißen so: {{list}}. Ergänze den Ordner im Link.',
    aliasOf: 'Alias von {{title}}',
    blockRef: 'Block',
    followHint: 'Strg+Klick zum Öffnen',
    beside: {
      pane: "Notiz daneben",
      open: "In einem Tab öffnen",
      close: "Schließen",
      missing: "Diese Notiz oder dieser Abschnitt ist nicht mehr im Vault.",
    },
    blockReferences: {
      one: "1 Verweis auf diesen Block",
      other: "{{count}} Verweise auf diesen Block",
      only: "Nur die Verweise auf einen Block",
      all: "Alle anzeigen",
    },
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
    summaryOne: "{{count}} Tagesnotiz",
    noToday: "Für heute gibt es noch keine Notiz.",
    createToday: "Heutige Notiz schreiben",
    loadOlder: "Ältere Tage anzeigen",
    loading: "Wird geladen…",
    empty: "Noch keine Tagesnotizen: Strg/Cmd+Umschalt+D öffnet die von heute.",
    emptyDay: "Diese Notiz ist leer.",
    error: "Doku konnte diesen Tag nicht lesen.",
    dueTitle: "Fristen und Geplantes",
    dueHint: "Aus allen Notizen des Vaults; wird nicht in diese Datei geschrieben.",
    openNote: "{{title}} öffnen",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} offene Aufgaben",
    summaryOne: "{{count}} offene Aufgabe",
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
  assistants: {
    title: "KI-Assistenten",
    description: "Erlaube einem Assistenten auf diesem Computer, etwa Claude oder Codex, über MCP mit einem Vault zu arbeiten. Doku teilt nichts, bis du hier einen Vault freigibst.",
    notice: "Was ein Assistent liest, wird an das Unternehmen gesendet, das ihn betreibt.",
    empty: "Öffne zuerst einen Vault: Er erscheint dann hier.",
    accessLabel: "Zugriff auf {{name}}",
    off: "Aus",
    read: "Lesen",
    write: "Lesen und schreiben",
    readHint: "Er kann die Notizen durchsuchen und lesen, aber nicht ändern.",
    writeHint: "Er kann auch Notizen anlegen, Text hinzufügen, Eigenschaften setzen und Aufgaben erledigen. Löschen oder umbenennen kann er nicht. Der vorherige Text bleibt im Verlauf der Notiz.",
    connect: "Assistenten verbinden",
    formatLabel: "Assistent",
    others: "Andere",
    formats: {
      claude: "Führe diesen Befehl einmal in einem Terminal aus.",
      codex: "Füge diese Zeilen in ~/.codex/config.toml ein.",
      json: "Für Claude Desktop, Gemini CLI und andere Assistenten: Füge dies in ihre MCP-Konfigurationsdatei ein.",
    },
    configLabel: "Konfiguration zum Kopieren",
    copy: "Kopieren",
    copied: "Kopiert",
    unavailable: "Doku konnte den Server für Assistenten nicht vorbereiten. Starte Doku neu und versuche es noch einmal.",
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
    unchanged: "Unveränderte Zeilen zeigen ({{count}})",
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
    more: "Weitere Zeilen zeigen ({{count}})",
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
  book: {
    title: "Buch exportieren",
    subtitle: "Mehrere Notizen in einem PDF: Titelseite, Inhaltsverzeichnis und Links, die zwischen den Kapiteln springen.",
    sourceHeading: "Notizen",
    modes: {
      pick: "Auswählen",
      folder: "Ordner",
      query: "Abfrage",
      contents: "Inhaltsnotiz",
    },
    modeHints: {
      pick: "Im Vault suchen und Notizen einzeln hinzufügen.",
      folder: "Alle Notizen eines Ordners und seiner Unterordner, nach Pfad sortiert.",
      query: "Die Notizen, die eine Abfrage findet, in ihrer Reihenfolge.",
      contents: "Die Notizen, auf die eine Notiz verlinkt, in der Reihenfolge ihrer Links.",
    },
    searchLabel: "Notizen suchen",
    searchPlaceholder: "Titel oder Pfad",
    contentsLabel: "Notiz mit dem Inhalt",
    add: "Hinzufügen",
    addNamed: "{{title}} hinzufügen",
    added: "Hinzugefügt",
    useLinks: "Ihre Links hinzufügen",
    useLinksNamed: "Die Notizen hinzufügen, auf die {{title}} verlinkt",
    moreMatches: "{{count}} weitere: Suche eingrenzen, um sie zu sehen.",
    noMatches: "Keine Notiz passt.",
    loading: "Notizen werden geladen…",
    folderLabel: "Ordner",
    vaultRoot: "Der ganze Vault",
    addFolder: "Notizen hinzufügen ({{count}})",
    queryLabel: "Abfrage, geschrieben wie in einem doku-query-Block",
    queryPlaceholder: "from: notes\nwhere:\n  - tags contains \"buch\"\nsort: [title asc]",
    runQuery: "Ergebnisse hinzufügen",
    queryEmpty: "Die Abfrage findet keine Notizen.",
    linksEmpty: "Diese Notiz verlinkt auf keine andere Notiz.",
    bookHeading: "Das Buch",
    titleLabel: "Titel",
    subtitleLabel: "Untertitel",
    authorLabel: "Autor",
    optional: "optional",
    tocLabel: "Inhaltsverzeichnis",
    tagIndexLabel: "Tag-Register am Ende",
    chapters: "Kapitel: {{count}}",
    clear: "Alle entfernen",
    empty: "Noch keine Kapitel. Füge Notizen aus der Liste links hinzu.",
    reorderHint: "Ziehe ein Kapitel, um es zu verschieben, oder wähle es aus und drücke Alt mit den Pfeiltasten.",
    moveUp: "{{title}} nach oben",
    moveDown: "{{title}} nach unten",
    remove: "{{title}} entfernen",
    moved: "{{title}} ist jetzt Kapitel {{position}}.",
    cancel: "Abbrechen",
    continue: "Weiter zum PDF…",
    preparing: "Kapitel werden vorbereitet…",
    contentsTitle: "Inhalt",
    tagIndexTitle: "Tag-Register",
    errors: {
      read: "Doku konnte „{{title}}“ nicht lesen. Prüfe, ob die Notiz noch im Vault ist.",
      generic: "Etwas ist schiefgelaufen. Versuche es erneut.",
    },
  },
  vaultExport: {
    title: "Vault exportieren",
    subtitle: "Eine Kopie aller Notizen, als Website oder als Markdown-Dateien. Der Vault selbst bleibt unverändert.",
    formatHeading: "Format",
    formats: {
      site: {
        name: "Website",
        hint: "Seiten, die sich in jedem Browser öffnen, auch offline, mit Links zwischen den Notizen, einer Liste der Notizen, die auf jede Seite verweisen, und einer Suche.",
      },
      markdown: {
        name: "Markdown-Dateien",
        hint: "Die Notizen als einfache Dateien mit ihren Anhängen, für eine andere App oder ein Archiv.",
      },
    },
    siteTitleLabel: "Titel der Website",
    linksHeading: "Links zwischen Notizen",
    linkStyles: {
      wiki: {
        name: "Wikilinks",
        hint: "[[Notiz]], wie Doku und Obsidian sie schreiben.",
      },
      relative: {
        name: "Markdown-Links",
        hint: "[Notiz](Notiz.md), die jede Markdown-App liest.",
      },
    },
    destinationHeading: "Ordner",
    destinationHint: "Ein neuer oder leerer Ordner außerhalb des Vaults.",
    chooseFolder: "Ordner wählen…",
    noFolder: "Kein Ordner gewählt",
    cancel: "Abbrechen",
    close: "Schließen",
    export: "Exportieren",
    showFolder: "Ordner zeigen",
    preparing: "Notizen werden vorbereitet",
    writing: "Dateien werden geschrieben",
    progress: "{{done}} von {{total}}",
    doneSite: "Website fertig: {{pages}} {{pages:Seite|Seiten}} und {{files}} {{files:Datei|Dateien}}.",
    doneMarkdown: "Export fertig: {{pages}} {{pages:Notiz|Notizen}} und {{files}} weitere {{files:Datei|Dateien}}.",
    site: {
      search: "Suchen",
      searchPlaceholder: "In den Notizen suchen",
      noResults: "Keine Notizen gefunden.",
      backlinks: "Verlinkt von",
      allNotes: "Alle Notizen",
      theme: "Dunkles Design",
      vaultRoot: "Vault",
      skipToContent: "Zum Inhalt springen",
    },
    errors: {
      'no-vault': "Öffne zuerst einen Vault.",
      'destination-not-empty': "Dieser Ordner ist nicht leer. Wähle einen neuen oder leeren Ordner.",
      'destination-in-vault': "Dieser Ordner liegt im Vault. Wähle einen außerhalb.",
      'write-failed': "Doku konnte den Export nicht schreiben. Prüfe, ob der Ordner beschreibbar ist.",
      busy: "Ein anderer Export läuft gerade. Warte, bis er fertig ist.",
      'runtime-missing': "Doku findet die Werkzeuge nicht, die es zum Schreiben der Website braucht. Installiere Doku neu und versuche es noch einmal.",
      empty: "Der Vault enthält keine Notizen zum Exportieren.",
      read: "Doku konnte „{{title}}“ nicht lesen. Prüfe, ob die Notiz noch im Vault ist.",
    },
  },
  importer: {
    title: "Notizen importieren",
    stepLabel: "Schritt {{step}} von 3: {{name}}",
    steps: {
      source: "Quelle",
      report: "Bericht",
      destination: "Ziel",
    },
    sourceHeading: "Woher kommen die Notizen?",
    kinds: {
      obsidian: {
        name: "Obsidian",
        hint: "Ein Vault-Ordner.",
        empty: "Wähle den Ordner des Vaults.",
      },
      logseq: {
        name: "Logseq",
        hint: "Ein Graph-Ordner mit Seiten und Journalen.",
        empty: "Wähle den Ordner des Graphen.",
      },
      notion: {
        name: "Notion",
        hint: "Ein ZIP-Archiv, exportiert als „Markdown & CSV“.",
        empty: "Wähle das Archiv, das Notion exportiert hat.",
      },
    },
    chooseFolder: "Ordner wählen…",
    chooseArchive: "Archiv wählen…",
    archiveFilter: "ZIP-Archive",
    readOnly: "Doku liest die Quelle nur: Darin ändert sich nichts.",
    reading: "Wird gelesen…",
    next: "Weiter",
    back: "Zurück",
    cancel: "Abbrechen",
    close: "Schließen",
    reportHeading: "Was importiert wird",
    summary: {
      notes: "Notizen",
      attachments: "Andere Dateien",
      journals: "Tagesnotizen",
      databases: "Datenbanken",
    },
    allClear: "Alles wird unverändert übernommen.",
    warningsTitle: "Übernommen, mit einem Hinweis",
    skippedTitle: "Nicht importiert",
    issues: {
      renamed: "Namen geändert, damit sie auf jedem System funktionieren: {{count}}",
      "org-not-supported": "Org-mode-Seiten, die Doku nicht umwandelt: {{count}}",
      "whiteboard-not-supported": "Logseq-Whiteboards, die Doku nicht umwandelt: {{count}}",
      "advanced-query-kept": "Erweiterte Abfragen als Code behalten, nicht ausgeführt: {{count}}",
      "inline-field-kept": "Notizen mit Dataview-Feldern in einer Zeile, als Text behalten: {{count}}",
      "app-file-skipped": "Ordner mit den Einstellungen der App, ausgelassen: {{count}}",
      "link-not-found": "Links auf Dateien, die nicht in der Quelle sind: {{count}}",
      "row-without-page": "Datenbankzeilen ohne Seite, zu Notizen gemacht: {{count}}",
      unreadable: "Dateien, die nicht gelesen werden konnten: {{count}}",
      "link-skipped": "Verknüpfungen auf andere Ordner, nicht gefolgt: {{count}}",
      "too-large": "Dateien, die zu groß zum Importieren sind: {{count}}",
    },
    issueDetail: "→ {{detail}}",
    moreIssues: "und {{count}} weitere",
    destinationHeading: "Wohin soll der neue Vault?",
    destinationHint: "Wähle einen neuen oder leeren Ordner. Doku schreibt die Notizen dorthin, dann kannst du ihn als Vault öffnen.",
    chooseDestination: "Ordner wählen…",
    noDestination: "Noch kein Ordner gewählt.",
    importAction: "Importieren",
    writing: "Import läuft",
    progress: "{{done}} von {{total}} Dateien geschrieben",
    done: "{{notes}} {{notes:Notiz|Notizen}} und {{attachments}} andere {{attachments:Datei|Dateien}} importiert.",
    openVault: "Vault öffnen",
    bookmarksTitle: "Lesezeichen",
    errors: {
      "source-not-found": "Die Quelle ist nicht mehr zu finden. Wähle sie erneut.",
      "not-a-zip": "Diese Datei ist kein ZIP-Archiv. Exportiere in Notion als „Markdown & CSV“ und wähle die erzeugte .zip-Datei.",
      "too-large": "Die Quelle ist zu groß, um sie auf einmal zu importieren.",
      corrupt: "Das Archiv ist beschädigt. Exportiere es erneut.",
      "destination-not-empty": "Dieser Ordner ist nicht leer. Wähle einen neuen oder leeren Ordner.",
      "destination-in-source": "Der neue Vault kann nicht in der Quelle liegen und die Quelle nicht in ihm. Wähle einen anderen Ordner.",
      "write-failed": "Doku konnte die Notizen dort nicht schreiben. Prüfe den freien Speicher und die Rechte des Ordners.",
      busy: "Ein anderer Import läuft. Warte, bis er fertig ist.",
    },
  },
  scripts: {
    title: "Skripte",
    intro: "Skripte sind .js-Dateien im Ordner .doku/scripts des Vaults. Sie laufen erst, wenn du sie auf diesem Computer erlaubst, und zwar in einer Sandbox: Sie können Notizen lesen und schreiben, aber weder ins Netzwerk noch auf andere Dateien zugreifen.",
    empty: "Dieser Vault hat noch keine Skripte. Lege eine .js-Datei in seinen Ordner .doku/scripts; die Hilfe zeigt die API und drei Beispiele.",
    guide: "Hilfe öffnen",
    allowAria: "{{script}} auf diesem Computer erlauben",
    writes: "Schreiben in Notizen",
    writesAsk: "Vorher fragen",
    writesAllow: "Ohne Nachfrage",
    changedHint: "Sein Text hat sich geändert, seit du es erlaubt hast, deshalb läuft es nicht.",
    allowAgain: "Diese Fassung erlauben",
    startAgain: "Neu starten",
    limitHint: "Höchstens 16 Skripte laufen gleichzeitig: Schalte eines aus, um dieses zu erlauben.",
    limitWaiting: "Erlaubt, aber wartend: Höchstens 16 Skripte laufen gleichzeitig. Schalte ein anderes aus, um dieses zu starten.",
    tooLargeHint: "Größer als 256 KB: Doku führt es nicht aus.",
    noDescription: "Keine Beschreibung.",
    commands: "Befehle: {{list}}",
    errorTimeout: "Es lief länger als 2 Sekunden und wurde angehalten.",
    errorMemory: "Es brauchte mehr Speicher als erlaubt und wurde angehalten.",
    errorStopped: "Doku hat die Skripte nach einem Problem angehalten. Schalte ein Skript aus und wieder ein, um es neu zu starten.",
    errorOwn: "Fehler: {{message}}",
    activity: "Letzte Schreibvorgänge",
    activityEmpty: "Noch hat kein Skript in eine Notiz geschrieben.",
    activityRow: "{{script}} hat {{note}} geschrieben",
    close: "Schließen",
    notice: "{{script}}: {{text}}",
    failedNotice: "{{script}} hatte ein Problem: {{message}}",
    promptTitle: "{{script}} fragt",
    promptOk: "OK",
    promptCancel: "Abbrechen",
    writeTitle: "Ein Skript schreiben lassen?",
    writeMessage: "{{script}} möchte die Notiz {{note}} ändern.",
    createMessage: "{{script}} möchte die Notiz {{note}} anlegen.",
    writeAllow: "Erlauben",
    writeDeny: "Nicht erlauben",
    commandCategory: "Skripte",
    listAria: "Skripte des Vaults",
    status: { off: "Nicht erlaubt", waiting: "Wartet auf den Index", running: "Aktiv", changed: "Geändert", failed: "Angehalten", 'too-large': "Zu groß" },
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
    label: "Leinwand {{name}}: {{nodes}} {{nodes:Karte|Karten}} und {{edges}} {{edges:Verbindung|Verbindungen}}.",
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
    canvasLabel: "Graph mit {{notes}} {{notes:Notiz|Notizen}} und {{links}} {{links:Link|Links}}. Pfeiltasten verschieben ihn, Plus und Minus zoomen, 0 passt ihn an die Ansicht an.",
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
      'file.exportBook': "Buch exportieren…",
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
      'vault.scripts': "Skripte verwalten…",
      'vault.import': "Notizen importieren…",
      'vault.export': "Vault exportieren…",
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
    tryAfterIndexing: 'Doku indiziert den Vault noch: Versuche es gleich noch einmal.',
    exportWhileIndexing: 'Doku indiziert den Vault noch. Exportiere gleich noch einmal: Jetzt würden Links und eingebettete Inhalte fehlen.',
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
    commandShortcutsTitle: "Befehle mit Tastenkürzel",
    liveQueriesNeedVault: "Öffne einen Vault, um diese Abfragen auf deinen Notizen zu sehen.",
    stepsTitle: "Schritt für Schritt",
    offTitle: "Funktionen zum Einschalten",
    offBody: "Diese Teile von Doku sind gerade aus. Schalte eine hier ein, oder unter Einstellungen → Vorschaufunktionen: Ihr Abschnitt kommt sofort in diese Anleitung, mit einem Tutorial Schritt für Schritt. Jede Funktion arbeitet in einem Vault, deshalb wird der Vault mit eingeschaltet.",
    turnOn: "Einschalten",
    turnOnLabel: "{{name}} einschalten",
    resultsCount: '{{count}} Abschnitte',
    resultsCountOne: "{{count}} Abschnitt",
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
          'Formeln schreibst du wie auf GitHub und Obsidian: `$E = mc^2$` in einer Zeile, `$$ … $$` in einer eigenen Zeile. Ein Preis wie $5 bleibt Text. Beide Befehle stehen in der Schnellaktionsleiste und im Menü `/`.',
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
        steps: [
          "Öffne eine Notiz deines Vaults und führe Gliederungsmodus ein- oder ausschalten über die Befehlspalette aus: Jeder Listeneintrag wird zu einem Block mit Aufzählungspunkt. Tagesnotizen öffnen sich schon so.",
          "Schreibe eine Zeile und drücke Enter für den nächsten Block; Tab rückt den Block unter den darüber ein, Umschalt+Tab holt ihn wieder heraus.",
          "Drücke Ctrl/Cmd+↑, um einen Block samt Unterblöcken einzuklappen, und Ctrl/Cmd+↓, um ihn auszuklappen.",
          "Klicke auf einen Aufzählungspunkt, um in seinen Block hineinzuzoomen; der Pfad über dem Editor führt zurück zur ganzen Notiz.",
          "Führe Blockverweis kopieren über die Palette aus und füge die `((id))` in eine andere Notiz ein: Deren Vorschau zeigt den Text des Blocks.",
        ],
        items: [
          { keys: "Eingabe", action: "Neuer Block (am Blockanfang ein neuer Block darüber)" },
          { keys: "Tab / Umschalt + Tab", action: "Block mit seinen Kindern ein- oder ausrücken" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Block unter seinen Geschwistern verschieben" },
          { keys: "Strg/Cmd + ↑ / Strg/Cmd + ↓", action: "Block falten oder aufklappen" },
          { keys: "Alt + → / Alt + ←", action: "In den Block zoomen oder zurück" },
          { keys: "Esc", action: "Ganzen Block auswählen: ↑ ↓ verschieben die Auswahl, Esc kehrt zum Text zurück" },
        ],
        snippetLabel: "Eine Gliederung zum Kopieren",
        snippet: "- Reise nach Neapel\n  - Zug buchen\n  - Packen\n    - Kamera\n    - Ladegerät\n- Ideen\n  collapsed:: true\n  - Das Museum besuchen",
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
        steps: [
          "Drücke bei geöffnetem Vault Ctrl/Cmd+Umschalt+D oder klicke im Vault-Bereich auf Heute: Die Notiz von heute öffnet sich und wird angelegt, falls es sie noch nicht gibt.",
          "Schreibe eine Aufgabe: `- TODO Druckerei anrufen`.",
          "Tippe in der nächsten Zeile `/deadline` und wähle einen Tag im Kalender.",
          "Setze den Cursor auf die Aufgabe und drücke Ctrl/Cmd+Enter: TODO wird zu DOING, dann zu DONE.",
          "Öffne Agenda, im Vault-Bereich oder in der Palette, um alle offenen Aufgaben nach Datum zu sehen; der Tab Kalender im rechten Panel zeigt den Monat.",
        ],
        items: [
          { keys: "Strg/Cmd+Umschalt+D", action: "Heutige Notiz öffnen" },
          { keys: "Strg/Cmd+Eingabe", action: "Markierung der Aufgabe weiterschalten" },
          { keys: "/scheduled, /deadline", action: "Datum für die Aufgabe wählen" },
          { keys: "Pfeiltasten, Bild auf/ab", action: "Im Kalender bewegen" },
          { keys: "Eingabe", action: "Notiz des gewählten Tages öffnen" },
        ],
        snippetLabel: "Aufgaben für eine Tagesnotiz",
        snippet: "- TODO [#A] Angebot senden\n  DEADLINE: <2026-12-22 Tue>\n- DOING Bericht schreiben\n- LATER Druckerei anrufen\n  SCHEDULED: <2026-12-21 Mon>\n- DONE Raum buchen",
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
        steps: [
          "Öffne eine Notiz deines Vaults und wähle die Ansicht Split, damit die Vorschau neben dem Text steht.",
          "Klicke beim Beispiel unten auf Snippet kopieren und füge es in die Notiz ein.",
          "Die Vorschau zeigt die Tabelle deiner offenen Aufgaben: Klicke auf einen Spaltentitel, um sie zu sortieren.",
          "Ändere `view: table` in `view: kanban`, `list`, `calendar` oder `gallery`, um dieselben Aufgaben anders zu sehen.",
          "Klicke in der Kopfzeile der Abfrage auf Als Notiz öffnen, um sie als Ansicht zu behalten; sie steht dann unter Ansichten im Vault-Bereich.",
        ],
        items: [
          { keys: "Enter", action: "Tabellenzelle bearbeiten und schreiben" },
          { keys: "Esc", action: "Zelle ohne Änderung verlassen" },
          { keys: "Alt+← / Alt+→", action: "Karte in die Nachbarspalte, Eintrag um einen Tag verschieben" },
          { keys: "Alt+↑ / Alt+↓", action: "Kalendereintrag um eine Woche verschieben" },
        ],
        snippetLabel: "Eine Live-Abfrage: deine offenen Aufgaben",
        snippet: "```doku-query\nfrom: tasks\nwhere:\n  - task in [TODO, DOING]\nsort: [deadline asc, priority asc]\nview: table\ncolumns: [text, task, priority, deadline, title]\ntitle: Offene Aufgaben\n```\n\n{{query (task TODO DOING)}}",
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
        steps: [
          "Öffne eine Notiz auf oberster Ebene deines Vaults, drücke Ctrl/Cmd+O, tippe `templates/Besprechung` und wähle die letzte Zeile: Doku legt den Ordner templates und die Notiz an.",
          "Klicke beim Beispiel unten auf Snippet kopieren und füge es in die neue Notiz ein.",
          "Öffne eine andere Notiz, tippe `/template` und wähle Besprechung: Sie wird mit dem heutigen Datum und dem Titel der Notiz eingefügt.",
          "Um eine ganze Notiz daraus zu beginnen, führe Neue Notiz aus Vorlage in der Palette aus und gib der Notiz einen Namen.",
          "Für Text, den du oft tippst, lege unter Einstellungen → Textbausteine einen Textbaustein an, auf Wunsch mit eigenem Kurzbefehl.",
        ],
        items: [
          { keys: "/template", action: "Eine Vorlage im Editor einfügen" },
          { keys: "{{cursor}}", action: "Wo der Cursor nach dem Einfügen steht" },
          { keys: "Strg/⌘+K", action: "Einen Textbaustein aus der Palette ausführen" },
        ],
        snippetLabel: "Eine Vorlage für templates/",
        snippet: "---\ntype: Besprechung\n---\n# {{title}}\n\n{{date:dddd D MMMM}} · {{time}}\n\n## Notizen\n\n## Nächste Schritte\n- TODO ",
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
        steps: [
          "Schreibe in einer Notiz deines Vaults eine Frage als Listeneintrag, der mit `#card` endet.",
          "Schreibe darunter die Antwort als Listeneintrag, eine Stufe eingerückt.",
          "Öffne den Abschnitt Karten im Vault-Bereich und klicke auf Wiederholen.",
          "Drücke die Leertaste, um die Antwort zu zeigen, und dann eine Taste von 1 bis 4, um zu sagen, wie gut du sie wusstest.",
          "Komm an den folgenden Tagen wieder: Der Abschnitt Karten zählt die Karten, die heute fällig sind.",
        ],
        items: [
          { keys: "Leertaste", action: "Antwort zeigen" },
          { keys: "1 · 2 · 3 · 4", action: "Vergessen · Schwer · Gut · Leicht" },
          { keys: "Esc", action: "Sitzung beenden" },
        ],
        snippetLabel: "Zwei Karteikarten zum Kopieren",
        snippet: "- Was ist die Hauptstadt von Australien? #card\n  - Canberra\n- Das Herz hat {{cloze vier}} Kammern. #card",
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
        steps: [
          "Klicke bei geöffnetem Vault im Vault-Bereich auf Neue Leinwand und gib dem Board einen Namen.",
          "Doppelklicke auf das Board oder drücke N, um eine Karte hinzuzufügen, und schreibe etwas Markdown hinein.",
          "Ziehe eine Notiz aus dem Vault-Bereich auf das Board, um sie dort anzuzeigen.",
          "Ziehe vom Punkt an der Seite einer Karte auf eine andere Karte, um beide zu verbinden.",
          "Drücke 0, um das ganze Board in die Ansicht einzupassen; Als Bild speichern liefert dir ein PNG oder ein SVG.",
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
        steps: [
          "Öffne eine Notiz deines Vaults, ändere ein paar Wörter und warte, bis sie gespeichert ist.",
          "Öffne das Menü ⋯ und wähle Verlauf, oder führe Verlauf der Notiz in der Befehlspalette aus.",
          "Wähle eine frühere Version: Die Wörter, die sich seitdem geändert haben, sind markiert.",
          "Klicke auf Diese Version wiederherstellen und bestätige, um den Text zurückzuholen; was die Notiz direkt davor enthielt, bleibt ebenfalls als Version erhalten.",
          "Um eine Notiz zu löschen, wähle sie im Vault-Bereich aus und drücke Entf: Sie landet im Abschnitt Papierkorb, wo Wiederherstellen sie zurückholt.",
        ],
        items: [
          { keys: "Entf, oder Cmd+Rücktaste auf macOS (im Vault-Bereich)", action: "Die ausgewählte Datei oder den Ordner in den Papierkorb" },
          { keys: "⋯ › Verlauf", action: "Versionen der geöffneten Notiz" },
          { keys: "Esc", action: "Verlauf schließen" },
        ],
      },
      scripts: {
        title: "Automatisierungen",
        summary: "Kleine Skripte, die für dich mit den Notizen des Vaults arbeiten.",
        intro: "Ein Skript ist eine .js-Datei im Ordner .doku/scripts des Vaults. Es läuft erst, wenn du es auf diesem Computer erlaubst (Befehlspalette › Skripte verwalten…), in einer Sandbox ohne Netzwerk und ohne andere Dateien: nur mit dem Objekt doku unten.",
        bullets: [
          "`doku.vault.list()` liefert die Notizen (`{ path, title }`); `doku.notes.read(pfad)` und `doku.notes.write(pfad, text)` lesen und schreiben Markdown-Notizen des Vaults.",
          "`doku.index.query(text)` führt eine Abfrage wie ein Abfrageblock aus und gibt ihre Zeilen zurück; `doku.templates.render(name, werte)` füllt eine Vorlage aus dem Ordner templates.",
          "`doku.ui.notify(text)` zeigt eine Meldung, `doku.ui.prompt(beschriftung)` fragt nach einer Textzeile (`null` bei Abbruch); `doku.commands.register(id, name, funktion)` fügt der Befehlspalette einen Befehl hinzu.",
          "`doku.events.on(name, funktion)` läuft bei `'note:saved'` (`{ path, auto }`), `'journal:created'` (`{ path, date }`) und `'vault:opened'` (`{ name }`).",
          "Jeder Schreibvorgang fragt dich vorher, außer du hast für dieses Skript „Ohne Nachfrage“ gewählt; bei eingeschaltetem Notizverlauf behält Doku eine Fassung der Notiz davor und danach und listet die Schreibvorgänge im Skriptfenster.",
          "Ein Skript, das länger als 2 Sekunden läuft oder zu viel Speicher braucht, wird angehalten. Ändert sich sein Text, wartet es, bis du die neue Fassung erlaubst.",
        ],
        steps: [
          "Lege mit deinem Dateimanager oder einem anderen Editor den Ordner `.doku/scripts` in deinem Vault an und darin eine Datei `hallo.js`.",
          "Kopiere eines der Beispiele unten in die Datei und speichere sie.",
          "Führe in Doku Skripte verwalten… in der Befehlspalette aus: Das Skript steht in der Liste, läuft aber noch nicht.",
          "Erlaube es auf diesem Computer und wähle, ob seine Schreibzugriffe vorher nachfragen.",
          "Öffne die Palette noch einmal: Die Befehle, die das Skript hinzugefügt hat, stehen dort. Führe einen aus.",
        ],
        items: [
          { keys: "Befehlspalette › Skripte verwalten…", action: "Skripte erlauben, ihr Schreiben festlegen, ihre Fehler sehen" },
          { keys: "Befehlspalette › Befehl eines Skripts", action: "Den Befehl ausführen, den ein Skript angelegt hat" },
        ],
        snippetLabel: "Drei Beispiele (je eine Datei in .doku/scripts)",
        snippet: `// Sammelt die offenen Aufgaben des Vaults in einer Notiz.
// Der erste Kommentar ist das, was das Skriptfenster zeigt.
doku.commands.register('tasks-digest', 'Offene Aufgaben sammeln', () => {
  const result = doku.index.query('(task TODO)');
  const lines = result.ok ? result.rows.map((row) => \`- [[\${row.path}]] \${row.text ?? ''}\`) : [];
  doku.notes.write('Offene Aufgaben.md', \`# Offene Aufgaben\\n\\n\${lines.join('\\n')}\\n\`);
  doku.ui.notify(\`\${lines.length} offene Aufgaben gesammelt\`);
});

// Fragt nach einem Titel und legt eine Besprechungsnotiz aus der Vorlage "Besprechung" an.
doku.commands.register('new-meeting', 'Neue Besprechungsnotiz', () => {
  const title = doku.ui.prompt('Titel der Besprechung');
  if (!title) return;
  doku.notes.write(\`Besprechungen/\${title}.md\`, doku.templates.render('Besprechung', { title }));
});

// Grüßt, wenn eine neue Tagesnotiz entsteht.
doku.events.on('journal:created', ({ path }) => {
  doku.ui.notify(\`Neuer Tag: \${path}\`);
});`,
      },
      importExport: {
        title: "Import und Export",
        summary: "Notizen aus anderen Apps holen; den Vault als Buch, Website oder Markdown herausgeben.",
        intro: "Doku liest die Notizen anderer Apps nur und schreibt jeden Export in einen neuen oder leeren Ordner: Weder die Quelle noch der Vault ändern sich.",
        bullets: [
          "Notizen importieren… liest einen Obsidian-Vault, einen Logseq-Graphen oder einen Notion-Export (sein ZIP-Archiv), zeigt, was übernommen wird und was nicht, und schreibt die Notizen dann in einen neuen Ordner, der sich als Vault öffnet.",
          "Aus Logseq werden Seiten zu Notizen, Journale bleiben Tagesnotizen und `schlüssel:: wert`-Eigenschaften bleiben erhalten. Aus Notion verschwindet der Code am Ende jedes Namens, und eine Datenbank wird zu einem Ordner mit einer Notiz pro Zeile und einer Notiz, die ihre Zeilen als Tabelle zeigt.",
          "Buch exportieren… druckt mehrere Notizen als ein PDF: Wähle sie einzeln, oder nimm einen Ordner, die Ergebnisse einer Abfrage oder die Links einer Inhaltsnotiz. Ordne die Kapitel per Ziehen oder mit Alt und den Pfeiltasten.",
          "Das Buch hat eine Titelseite, ein Inhaltsverzeichnis mit Seitenzahlen, ein Kapitel pro Notiz und auf Wunsch ein Tag-Register; Links zwischen Kapiteln springen innerhalb des PDFs.",
          "Vault exportieren… schreibt eine Website, die sich in jedem Browser öffnet, auch ohne Netz: eine Seite pro Notiz, Links zwischen den Seiten, die Notizen, die auf jede Seite verweisen, eine Suche und ein helles und ein dunkles Design.",
          "Derselbe Befehl schreibt den Vault als Markdown-Dateien mit ihren Anhängen, mit den Links als Wikilinks oder als Markdown-Links, für eine andere App oder ein Archiv.",
        ],
        steps: [
          "Führe Notizen importieren… in der Befehlspalette aus und wähle, woher die Notizen kommen: Obsidian, Logseq oder Notion.",
          "Wähle den Vault-Ordner, den Logseq-Graphen oder den Notion-Export (auch sein .zip-Archiv geht).",
          "Lies, was importiert wird und was draußen bleibt, wähle einen neuen oder leeren Ordner und klicke auf Importieren: Er öffnet sich als dein Vault.",
          "Um mehrere Notizen als ein PDF zu drucken, führe Buch exportieren… aus, füge die Notizen oder einen Ordner hinzu, ziehe die Kapitel in die richtige Reihenfolge und exportiere.",
          "Um den Vault als Website zu veröffentlichen, die ohne Netz funktioniert, führe Vault exportieren… aus und wähle einen leeren Ordner.",
        ],
        items: [
          { keys: "Palette › Notizen importieren…", action: "Aus Obsidian, Logseq oder Notion importieren" },
          { keys: "Palette › Buch exportieren…", action: "Mehrere Notizen als ein PDF drucken" },
          { keys: "Palette › Vault exportieren…", action: "Den Vault als Website oder als Markdown schreiben" },
          { keys: "Alt+↑ / Alt+↓", action: "Das fokussierte Kapitel im Buch verschieben" },
        ],
      },
      assistants: {
        title: "KI-Assistenten",
        summary: "Lass Claude, Codex oder einen anderen Assistenten einen Vault durchsuchen und lesen, wenn du willst.",
        intro: "Assistenten, die MCP unterstützen, können über Doku mit deinen Notizen arbeiten: Sie suchen, lesen, folgen Links und listen deine Aufgaben auf. Das ist aus, bis du es einschaltest, Vault für Vault.",
        bullets: [
          "Alles geschieht auf diesem Computer: Doku öffnet keinen Port und verbindet sich mit nichts. Der Assistent startet den Server von Doku selbst, auch wenn Doku geschlossen ist.",
          "Was der Assistent liest, wird an das Unternehmen gesendet, das ihn betreibt: Teile nur Vaults, die du senden möchtest.",
          "Mit Lesen sucht er, liest Notizen, führt Abfragen aus und listet Aufgaben, Tags und Backlinks auf.",
          "Mit Lesen und schreiben legt er auch Notizen an, fügt Text am Ende einer Notiz hinzu, setzt Eigenschaften und erledigt Aufgaben. Er löscht nie und benennt nie um, und der vorherige Text bleibt im Verlauf der Notiz.",
          "Schalte den Vault in den Einstellungen aus, und der Assistent verliert sofort den Zugriff.",
        ],
        steps: [
          "Öffne die Einstellungen und gehe zu KI-Assistenten.",
          "Wähle Lesen für den Vault, den du teilen willst.",
          "Wähle unter Assistenten verbinden deinen Assistenten und kopiere die Konfiguration.",
          "Führe für Claude Code den Befehl in einem Terminal aus; füge bei den anderen den Text in ihre Konfigurationsdatei ein und starte sie neu.",
          "Frag den Assistenten etwas zu deinen Notizen, zum Beispiel welche Aufgaben diese Woche fällig sind.",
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
        steps: [
          "Kopiere mit deinem Dateimanager ein PDF in den Ordner deines Vaults: Es erscheint im Vault-Bereich.",
          "Klicke darauf: Der Viewer öffnet sich über dem Editor.",
          "Markiere einen Satz und drücke H: Die Markierung wird in der gewählten Farbe gespeichert.",
          "Öffne die Notiz „name.annotations.md“, die Doku neben dem PDF schreibt: Jede Markierung ist eine Zeile mit einem Link zurück auf ihre Seite.",
          "Schreibe in einer beliebigen Notiz `[[name.pdf#page=3]]`: Der Link öffnet das PDF auf dieser Seite.",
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
        snippetLabel: "Ein Link auf eine Seite eines PDFs",
        snippet: "Siehe [[Aufsatz.pdf#page=12]] für die Abbildung.",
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
        steps: [
          "Klicke bei geöffnetem Vault im Vault-Bereich auf Graph oder führe Graph in der Befehlspalette aus.",
          "Fahre auf einen Punkt, um seine Links zu sehen, und klicke darauf, um die Notiz zu öffnen.",
          "Tippe in das Suchfeld des Graphen, um passende Notizen hervorzuheben; Enter öffnet die erste.",
          "Mit den Filtern behältst du einen Ordner oder einen Tag, oder du schaltest Tags als Knoten ein.",
          "Öffne zurück in einer Notiz den Tab Graph im rechten Panel, um nur die Notizen in ihrer Umgebung zu sehen.",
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
          { keys: "Strg/Cmd + Klick auf einen Link", action: "Öffnet die verlinkte Notiz (Vault); mit Umschalt erscheint sie im rechten Bereich" },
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
        snippet: `## Diagramm

\`\`\`mermaid
flowchart LR
  A[Idee] --> B[Entwurf]
  B --> C[Überarbeitung]
  C --> D[PDF]
\`\`\`

## Mindmap

\`\`\`markmap
# Projekt
## Recherche
## Schreiben
### Kapitel
## Veröffentlichung
\`\`\`

## Säulendiagramm

\`\`\`chart
{
  "kind": "chart",
  "chartType": "bar",
  "title": "Wörter pro Kapitel",
  "xKey": "Kapitel",
  "yKeys": ["Wörter"],
  "data": [
    { "Kapitel": "1", "Wörter": 1200 },
    { "Kapitel": "2", "Wörter": 1850 },
    { "Kapitel": "3", "Wörter": 940 }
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
          "Folgen: In der Vorschau genügt ein Klick, im Editor Strg+Klick (⌘+Klick auf dem Mac). Bleibst du auf einem Link stehen, siehst du den Anfang der Notiz, ohne sie zu öffnen. Umschalt+Klick (im Editor Strg+Umschalt+Klick) zeigt die Notiz im rechten Bereich neben der, die du gerade liest.",
          "Ein gestrichelter Link führt zu einer Notiz, die es noch nicht gibt: Klick darauf, und Doku fragt, ob und wo sie angelegt werden soll. So wächst eine Idee am schnellsten.",
          "Verweise: Im rechten Bereich zeigt der Reiter mit dem Link-Symbol die Notizen, die auf die geöffnete verweisen, mit der Zeile des Links, und jene, die sie ohne Link nennen; „Verlinken“ macht die Erwähnung nach einer Bestätigung zum Link.",
          "Umbenennen oder verschieben: Datei → Umbenennen oder verschieben…, oder die Notiz auf einen Ordner ziehen. Doku listet zuerst die betroffenen Notizen auf, korrigiert dann alle Links und legt eine Kopie der Dateien in .doku/history ab.",
          "Eine `^id` am Zeilenende benennt diesen Block, damit du ihn anderswo mit `((id))` oder `[[Notiz#^id]]` zitieren kannst. Die ID bleibt in der Datei, ist aber in der Vorschau und im PDF unsichtbar. Die Zahl hinter einem Block sagt, wie oft andere Notizen auf ihn verweisen: Klick darauf, um zu sehen, wo.",
          "Bilder: `![[karte.png]]` zeigt ein Bild des Vaults, wo immer es liegt, gefunden über seinen Namen; `![[karte.png|Eine Karte]]` ergänzt den vorgelesenen Text und `![[karte.png|300]]` legt die Breite fest. PDFs drucken es so, wie die Vorschau es zeigt.",
          "In PDFs von Vault-Notizen erscheinen Links als Text ohne Adresse. Vault und Links lassen sich unter Einstellungen → Vorschaufunktionen abschalten; „Notizen mit Warnungen“ auf der Karte weist auf Front Matter hin, das korrigiert werden sollte.",
        ],
        steps: [
          "Wähle im Menü Datei den Eintrag Vault öffnen… und such einen Ordner für deine Notizen aus: einen leeren oder einen, den du schon mit Obsidian oder Logseq nutzt.",
          "Warte, bis die Vault-Karte links meldet, dass der Index aktuell ist, und klicke dann im Vault-Bereich auf eine Notiz, um sie zu öffnen.",
          "Für eine neue Notiz drückst du Ctrl/Cmd+O, tippst ihren Namen und wählst die letzte Zeile: Doku legt sie an und öffnet sie.",
          "Tippe in der Notiz `[[`, wähle eine andere Notiz aus der Liste und drücke Enter: Der Link wird für dich geschrieben.",
          "Öffne das rechte Panel und wähle den Tab mit dem Link-Symbol: Er listet die Notizen auf, die auf die gerade gelesene verweisen.",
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
        steps: [
          "Drücke Ctrl/Cmd+K oder klicke auf die Lupe in der Werkzeugleiste: Die Befehlspalette öffnet sich.",
          "Tippe ein paar Buchstaben einer Aktion, zum Beispiel „expo“ für Als PDF exportieren…, und drücke Enter, um sie auszuführen.",
          "Drücke bei geöffnetem Vault Ctrl/Cmd+O und tippe einen Teil des Notiznamens, um direkt dorthin zu springen.",
          "Drücke Ctrl/Cmd+Umschalt+F, tippe ein Wort oder einen Operator wie `tag:projekt` und drücke Enter auf einer Zeile, um die Notiz genau dort zu öffnen.",
          "Um ein Wort in vielen Notizen auf einmal zu ändern, drücke Ctrl/Cmd+Umschalt+H, prüfe die Vorschau Notiz für Notiz und bestätige.",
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
        steps: [
          "Öffne eine Notiz deines Vaults und zeige das rechte Panel an.",
          "Wähle den Tab Eigenschaften und klicke auf Eigenschaft hinzufügen: Nenne sie `status` und gib ihr den Wert `entwurf`. Doku schreibt den Front Matter für dich.",
          "Schreibe `#idee` irgendwo in den Text: Der Tag erscheint im Abschnitt Tags des Vault-Bereichs, mit der Zahl der Notizen, die ihn tragen.",
          "Klicke auf den Tag, in diesem Baum oder in der Vorschau, um seine Seite mit allen Notizen und Blöcken zu öffnen, die ihn tragen; Esc schließt sie.",
          "Schreibe unter einem Listeneintrag in die nächste Zeile eingerückt `page:: 12`: Steht der Cursor in diesem Block, zeigt der Tab Eigenschaften auch seine Eigenschaft.",
        ],
        snippetLabel: "Eigenschaften zum Kopieren",
        snippet: "---\nstatus: am Lesen\nbewertung: 4\ntags: [buch, roman]\n---\n# Dune\n\n- Notizen zum ersten Kapitel\n  seite:: 12",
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
