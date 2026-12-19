import type { Dictionary } from '../keys.js';

export const it: Dictionary = {
  app: {
    name: 'Doku',
    loading: 'Avvio area di lavoro…',
    errorTitle: 'Qualcosa è andato storto.',
    unknownError: 'Errore sconosciuto',
    skipToEditor: 'Vai direttamente all’editor',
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
    light: 'Chiaro',
    lightDescription: 'Warm Ivory — tono editoriale diurno con accento azzurro',
    dark: 'Scuro',
    darkDescription: 'Deep Slate — tono soffuso con accento azzurro',
    custom: 'Personalizzato',
    customDescription: 'Palette editoriale definita da te',
    system: 'Sistema',
    systemDescription: 'Segue le preferenze del tuo sistema',
  },
  wizard: {
    eyebrow: 'Benvenuto in Doku',
    steps: {
      language: 'Lingua',
      theme: 'Tema',
      font: 'Font',
      confirm: 'Pronto',
    },
    language: {
      title: 'Scegli la tua lingua',
      subtitle:
        'Doku parlerà la lingua che preferisci. Puoi cambiarla in qualsiasi momento dalle impostazioni.',
    },
    theme: {
      title: 'Scegli l’atmosfera',
      subtitle: 'Due identità editoriali di pari dignità. L’anteprima si aggiorna dal vivo.',
      previewHeading: 'Una pagina che vale la cura',
      previewBody:
        'Doku considera la pagina il cuore del tuo mestiere. Ogni superficie, ogni spazio, ogni dettaglio tipografico è pensato per lasciare le parole in primo piano.',
    },
    font: {
      title: 'Scegli il font di scrittura',
      subtitle:
        'Scegli la tipografia che Doku userà per interfaccia, editor, anteprima ed export PDF.',
      previewLabel: 'Anteprima',
      sampleText:
        'Un paragrafo chiaro rende più semplice leggere, modificare ed esportare appunti lunghi.',
    },
    confirm: {
      title: 'Tutto pronto — apri il tuo studio',
      subtitle: 'Le preferenze sono salvate su questo dispositivo.',
      languageLabel: 'Lingua',
      themeLabel: 'Tema',
      fontLabel: 'Font',
      nextSteps:
        'Dopo il wizard entri subito nel foglio. Puoi cambiare queste scelte quando vuoi dalle Preferenze.',
    },
    actions: {
      back: 'Indietro',
      next: 'Continua',
      finish: 'Entra in Doku',
    },
  },
  workspace: {
    breadcrumbHome: 'Home',
    breadcrumbWorkspace: 'Workspace',
    untitledDocument: 'Documento senza titolo',
    statusLocal: 'Local-first',
    statusReady: 'Shell pronta',
    documentTitleLabel: 'Titolo del documento',
    documentTitlePlaceholder: 'Titolo del Documento',
    leftPanelLabel: 'Pannello sinistro',
    rightPanelLabel: 'Pannello destro',
    guide: 'Guida',
    export: 'Export',
    settings: 'Impostazioni',
    info: 'Informazioni',
    fileMenu: {
      trigger: 'File',
      newDocument: 'Nuovo documento',
      openFile: 'Apri file…',
      recentHeading: 'Recenti',
      recentEmpty: 'Nessun documento recente',
      openVault: 'Apri vault…',
      closeVault: 'Chiudi vault',
      recentVaultsHeading: 'Vault recenti',
    },
    tabs: {
      label: 'Documenti aperti',
      close: 'Chiudi documento',
      closeDirtyConfirm: 'Questo documento contiene modifiche non salvate. Chiuderlo comunque?',
      closeDirtyTitle: 'Chiudere senza salvare?',
      closeDirtyAction: 'Chiudi senza salvare',
      closeDirtyCancel: 'Continua a scrivere',
      missingDocumentFile: 'Il file non è più disponibile sul disco.',
      reopenFromDisk: 'Riapri da disco',
      scrollPrev: 'Scorri schede a sinistra',
      scrollNext: 'Scorri schede a destra',
    },
    quickActions: {
      toggleShow: 'Mostra azioni rapide',
      toggleHide: 'Nascondi azioni rapide',
      barLabel: 'Azioni rapide Markdown',
      tableButton: 'Tabella',
      tableRows: 'Righe',
      tableColumns: 'Colonne',
      tableInsert: 'Inserisci tabella',
      h1: 'H1',
      h2: 'H2',
      bold: 'Grassetto',
      italic: 'Corsivo',
      link: 'Link',
      image: 'Immagine',
      bulletList: 'Puntato',
      orderedList: 'Numerato',
      checklist: 'Checklist',
      quote: 'Citazione',
      inlineCode: 'Codice inline',
      codeBlock: 'Blocco codice',
      divider: 'Separatore',
      mermaidDiagram: 'Diagramma',
      markmapMindmap: 'Mappa mentale',
      chartBlock: 'Grafico',
    },
    immersive: {
      enter: 'Modalità immersiva',
      exit: 'Esci da modalità immersiva',
    },
    contentColors: {
      button: 'Colori',
      title: 'Colori contenuto',
      link: 'Link',
      heading: 'Titoli',
      code: 'Riquadri codice',
      quote: 'Citazioni',
      reset: 'Ripristina',
    },
    previewZoom: {
      label: 'Zoom anteprima',
      zoomIn: 'Aumenta zoom',
      zoomOut: 'Riduci zoom',
      reset: 'Zoom 100%',
      fitWidth: 'Adatta larghezza',
      fitPage: 'Adatta lunghezza',
    },
    previewInvert: {
      invert: 'Inverti i colori dell’anteprima',
      restore: 'Ripristina i colori dell’anteprima',
    },
    visualBlocks: {
      loading: 'Caricamento blocco visuale…',
      fallback: 'Blocco visuale',
      errorTitle: 'Blocco visuale non valido',
      footnoteBack: 'Torna al richiamo della nota',
      mermaidLabel: 'Diagramma Mermaid',
      markmapLabel: 'Mappa mentale Markmap',
      chartLabel: 'Grafico Recharts',
    },
    workspaceExplorer: {
      title: 'Workspace',
      body: 'I file della cartella corrente restano vicini, così puoi muoverti nel progetto senza uscire dalla pagina.',
      empty: 'In questa cartella non ci sono ancora file visibili.',
      draftHint: 'Salva questa bozza per trasformare il pannello sinistro in uno workspace explorer reale.',
      openFolder: 'Cartella corrente',
      newFile: 'Nuovo file',
      newFolder: 'Nuova cartella',
      newFilePrompt: 'Nome del nuovo file Markdown',
      newFolderPrompt: 'Nome della nuova cartella',
      createFileError: 'Impossibile creare il file. Controlla il nome e riprova.',
      createFolderError: 'Impossibile creare la cartella. Controlla il nome e riprova.',
      directory: 'Cartella',
      markdown: 'File Markdown',
      asset: 'Asset',
      other: 'File',
    },
    inspector: { label: 'Ispettore', document: 'Documento' },
    moreActions: 'Altro',
    projectPanelTitle: 'La tua seconda mente',
    projectPanelBody:
      'Questo lato ospiterà navigazione, sezioni recenti e contesto di progetto. Per ora definisce ritmo, gerarchia e respiro.',
    projectPanelMeta: 'La larghezza del pannello è già persistente tra le sessioni.',
    outlineTitle: 'Placeholder struttura',
    outlineBody: 'Titoli, struttura e salti rapidi sono disponibili qui per muoversi nel contenuto senza perdere il contesto.',
    notesTitle: 'Placeholder contesto',
    notesBody: 'Note, metadati e contesto editoriale si appoggiano su questo lato senza rubare spazio alla pagina.',
    previewTitle: 'Placeholder colonna preview',
    previewBody: 'Export, controlli stilistici e strumenti di lettura arriveranno qui in modo progressivo.',
    editorEyebrow: 'Area di scrittura',
    editorBody:
      'Questa shell definisce proporzioni, transizioni e calma necessarie per il vero workspace Markdown.',
    editorLoading: 'Preparo la pagina…',
    editorErrorTitle: 'Impossibile caricare il documento',
    editorErrorBody: 'Controlla il percorso del file o riaprilo dal launcher.',
    missingDocumentNotice:
      'Il documento selezionato non è più disponibile. Doku ha mantenuto aperta la tab e ha rimosso il riferimento non valido dai recenti.',
    save: 'Salva',
    saveAs: 'Salva con nome',
    writeMode: 'Scrivi',
    previewMode: 'Anteprima',
    splitMode: 'Split',
    previewEyebrow: 'Anteprima',
    previewEmpty: 'Inizia a scrivere e qui apparirà l’anteprima editoriale.',
    imageDropzoneEyebrow: 'Drop immagine',
    imageDropzoneTitle: 'Rilascia l’immagine per importarla in questo documento.',
    imageImportSuccess: 'Immagine aggiunta: {{fileName}}',
    imageImportSaveFirst: 'Salva il documento prima di importare immagini.',
    imageImportUnsupported: 'Questo formato immagine non è supportato.',
    imageImportMissingSource: 'L’immagine selezionata non è più disponibile.',
    imageImportAllocationFailed: 'Doku non è riuscito a riservare un percorso locale pulito per l’immagine.',
    savedStatus: 'Salvato',
    dirtyStatus: 'Modifiche non salvate',
    savingStatus: 'Salvataggio…',
    errorStatus: 'Errore di salvataggio',
    savedAtLabel: 'Ultimo salvataggio',
    autosaveLabel: 'Autosave attivo',
    draftLabel: 'Bozza',
    fileLabel: 'File Markdown',
    wordCountLabel: 'Parole',
    charCountLabel: 'Caratteri',
    recentDocumentsTitle: 'Documenti recenti',
    recentDocumentsBody: 'Rientra rapidamente nelle pagine toccate più di recente.',
    sessionBody: 'Uno sguardo rapido su salvataggio, vista attiva e stato locale del documento.',
    sessionUpdatedLabel: 'Aggiornato',
    sessionViewModeLabel: 'Vista',
    sessionStorageLabel: 'Archiviazione',
    sessionStorageDraft: 'Bozza locale',
    sessionStorageFile: 'File collegato',
    untitledPlaceholderBody: 'Una pagina vuota, pronta per la prima riga.',
    leftPanelToggleCollapse: 'Chiudi pannello sinistro',
    leftPanelToggleExpand: 'Apri pannello sinistro',
    rightPanelToggleCollapse: 'Chiudi pannello destro',
    rightPanelToggleExpand: 'Apri pannello destro',
    resizeLeftPanel: 'Ridimensiona pannello sinistro',
    resizeRightPanel: 'Ridimensiona pannello destro',
  },
  settings: {
    sections: {
      navLabel: 'Sezioni delle preferenze',
      general: 'Generale',
      appearance: 'Aspetto',
      files: 'File',
      advanced: 'Avanzate',
    },
    title: 'Impostazioni',
    subtitle: 'Tutto rimane su questo dispositivo.',
    languageLabel: 'Lingua',
    languageHint: 'Applicata subito, nessun riavvio necessario.',
    themeLabel: 'Tema',
    themeHint: 'Chiaro, scuro o allineato al sistema.',
    zoomLabel: 'Zoom app',
    zoomHint: 'Scala tutta l’interfaccia senza cambiare il font Doku selezionato.',
    restartNotice: 'Riavvia Doku per applicare le modifiche visive in modo pulito.',
    fontLabel: 'Tipografia',
    fontHint: 'Tutti i font sono inclusi in Doku e funzionano anche senza rete, raggruppati per tipo.',
    fontLoading: 'Carico i font di sistema…',
    fontDefault: 'Default Doku',
    fontLatexNotice: 'L’export PDF usa lo stesso font per il testo; il codice resta monospaziato (JetBrains Mono se il font scelto non lo è).',
    fontProfileLabel: 'Setup font',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF e anteprima',
    fontMonoLabel: 'Codice',
    fontAccessibilityLabel: 'Accessibilità',
    fontAccessibilityMode: 'Usa il font accessibile in interfaccia e area di scrittura',
    fontProfiles: {
      professional: 'Professionale',
      allPurpose: 'Tuttofare',
    },
    openDefaultApps: 'Apri preferenze app predefinite',
    defaultAppLabel: 'App predefinita per i file .md',
    defaultAppsHint: 'Puoi anche configurare Doku come app predefinita per i file .md dalle impostazioni di sistema.',
    uninstallPreparationLabel: 'Preparazione alla Disinstallazione',
    uninstallPreparationButton: 'Preparazione alla Disinstallazione',
    uninstallPreparationWorking: 'Pulizia in corso…',
    uninstallPreparationHint:
      'Elimina impostazioni, autosalvataggi, log e dati locali di Doku, poi chiude l’app. Usa questa opzione prima di disinstallare.',
    uninstallPreparationConfirm:
      'Eliminare definitivamente tutti i dati utente di Doku e chiudere l’app?',
    uninstallPreparationTitle: 'Eliminare tutti i dati di Doku?',
    uninstallPreparationAction: 'Elimina e chiudi',
    uninstallPreparationCancel: 'Annulla',
    vault: {
      title: 'Vault',
      reopenLast: 'Riapri l’ultimo vault all’avvio',
      reopenLastHint: 'Se il vault non è più disponibile, Doku si apre comunque sul tuo ultimo documento.',
    },
    previewFeatures: {
      title: 'Funzioni in anteprima',
      hint: 'Le funzioni della v2. Quelle completate sono attive di default; puoi spegnerle quando vuoi. Nessuna modifica i tuoi file senza chiedertelo.',
      flags: {
        vault: {
          label: 'Vault',
          description: 'Apri una cartella come vault con un indice locale di tutte le note.',
        },
        links: {
          label: 'Link e backlink',
          description: '[[Wikilink]], alias, backlink e rinomina sicura.',
        },
        search: {
          label: 'Ricerca e palette comandi',
          description: 'Ricerca full-text con operatori, cambio rapido e palette comandi.',
        },
        properties: {
          label: 'Proprietà e tag',
          description: 'Front matter tipizzato, tag e namespace.',
        },
        outline: {
          label: 'Outliner e blocchi',
          description: 'Blocchi in stile Logseq con id, riferimenti e incorporamenti.',
        },
        journal: {
          label: 'Journal e attività',
          description: 'Note giornaliere, marcatori di attività, date pianificate e scadenze, agenda.',
        },
        queries: {
          label: 'Query e viste',
          description: 'Query salvate mostrate come elenco, tabella, kanban, calendario e galleria.',
        },
        templates: {
          label: 'Modelli',
          description: 'Modelli, snippet e variabili.',
        },
        graph: {
          label: 'Grafo',
          description: 'Grafo globale e locale delle note collegate.',
        },
        cards: {
          label: 'Flashcard',
          description: 'Schede e cloze con ripetizione dilazionata.',
        },
        canvas: {
          label: 'Canvas',
          description: 'Canvas infinito salvato in formato JSON Canvas.',
        },
        pdf: {
          label: 'Visualizzatore PDF',
          description: 'Leggi e annota i PDF dentro il vault.',
        },
        history: {
          label: 'Storico e cestino',
          description: 'Storico locale delle versioni con differenze, ripristino e cestino.',
        },
        scripts: {
          label: 'Automazioni locali',
          description: 'Script locali in sandbox con un’API limitata.',
        },
        import: {
          label: 'Importa ed esporta',
          description: 'Importa da Obsidian, Logseq e Notion; PDF libro e sito statico.',
        },
      },
    },
    customThemeOpen: 'Modifica tema personalizzato',
    customThemeHint: 'Scegli i token principali della palette e applicali a Doku.',
    close: 'Fatto',
    customTheme: {
      title: 'Tema personalizzato',
      adjusted: 'Regolato per la leggibilità: {{ratio}}:1',
      subtitle: 'Definisci una palette editoriale tua e applicala senza riavviare l’app.',
      reset: 'Ripristina',
      apply: 'Applica',
      close: 'Chiudi',
      modeLabel: 'Base del tema',
      previewLabel: 'Anteprima',
      fields: {
        base: 'Base',
        surface: 'Surface',
        elevated: 'Elevated',
        accent: 'Accent',
        accentSoft: 'Accent soft',
        textPrimary: 'Testo primario',
        textSecondary: 'Testo secondario',
        border: 'Bordo',
        focusRing: 'Focus ring',
      },
    },
  },
  defaultAppPrompt: {
    title: 'Imposta Doku come app predefinita per i file .md',
    subtitle: 'Doku apre solo le preferenze di sistema. Non cambia nulla in modo silenzioso.',
    openPreferences: 'Apri preferenze di sistema',
    notNow: 'Non ora',
    dontAskAgain: 'Non chiedermelo nuovamente',
    linuxHint: 'Su Linux il percorso esatto dipende dall’ambiente desktop in uso.',
  },
  exportDialog: {
    title: 'Esporta PDF',
    subtitle: 'Scegli lo stile PDF più adatto al documento e generarlo in locale.',
    profileLabel: 'Profilo PDF',
    profiles: {
      lualatex: {
        label: 'Tipografico',
        title: 'PDF tipografico',
        description:
          'Più editoriale e vicino alla pagina stampata. Ideale quando contano gerarchia, ritmo serif e tono da libro.',
      },
      weasy: {
        label: 'Web/print',
        title: 'PDF stile web',
        description:
          'Più vicino a HTML e print CSS. Utile quando vuoi una pagina moderna, con resa più simile al browser.',
      },
    },
    documentLabel: 'Documento',
    outputLabel: 'Percorso output',
    outputHint: 'Doku sta preparando il PDF e lo sta salvando nella destinazione scelta.',
    confirm: 'Esporta PDF',
    exporting: 'Esporto…',
    close: 'Chiudi',
    successTitle: 'Export completato',
    successBody: 'Il PDF è stato generato correttamente in questo percorso.',
    errorTitle: 'Export non riuscito',
    errorGeneric: 'L’export PDF non è riuscito prima di generare il file.',
    resultEngineLabel: 'Profilo usato',
    capturing: 'Rendering di diagrammi e grafici per il PDF…',
    visualNote: 'Diagrammi Mermaid, mappe Markmap e grafici vengono incorporati come immagini, esattamente come li mostra l’anteprima.',
    a4Note: 'Foglio A4, margini di rilegatura speculari, numeri di pagina: il PDF rispecchia la pagina dell’anteprima.',
  },
  vault: {
    empty: {
      title: 'Nessun vault aperto',
      body: 'Apri una cartella per collegare, cercare e ritrovare le tue note. Puoi continuare a scrivere documenti singoli come sempre.',
      action: 'Apri vault…',
      moreRecent: 'Altri nel menu File',
    },
    counts: {
      label: 'Contenuto del vault',
      notes: 'Note',
      tags: 'Tag',
      openTasks: 'Task aperti',
      warnings: 'Note con avvisi',
      warningsHint: 'Front matter non valido: queste note sono indicizzate, ma le loro proprietà vanno controllate.',
    },
    sections: {
      files: 'File',
    },
    index: {
      opening: 'Apertura del vault…',
      indexing: 'Indicizzazione · {{indexed}} di {{total}} note',
      indexingUnknown: 'Indicizzazione…',
      reconciling: 'Aggiornamento dell’indice…',
      ready: 'Indice aggiornato',
      readyAnnouncement: 'Indice pronto: {{count}} note',
    },
    errors: {
      title: 'Impossibile leggere il vault',
      'not-found': 'Il vault «{{name}}» non è più disponibile in questa posizione.',
      'not-a-directory': 'Questo elemento non è una cartella. Scegli una cartella da usare come vault.',
      'permission-denied': 'Doku non ha i permessi per leggere questa cartella.',
      'index-failed': 'Qualcosa non ha funzionato durante l’indicizzazione. Le tue note non sono state modificate.',
      'outside-vault': 'Questo file si trova fuori dal vault aperto.',
      'no-vault-open': 'Qualcosa non ha funzionato durante l’indicizzazione. Le tue note non sono state modificate.',
      'already-exists': 'Esiste già un elemento con questo nome.',
      'invalid-name': 'Questo nome non si può usare per un file.',
      'invalid-request': 'Richiesta non valida.',
      'stale-content': 'La nota è cambiata nel frattempo: ricarica l’elenco e riprova.',
      retry: 'Riprova',
      removeRecent: 'Rimuovi dai recenti',
    },
    announce: {
      opened: 'Vault «{{name}}» aperto',
    },
    warnings: {
      open: "Mostra le note con avvisi ({{count}})",
      title: "Note con avvisi",
      body: "Il loro front matter ha righe che Doku non riesce a leggere. Le note restano indicizzate; aprine una per correggerla.",
      close: "Chiudi",
      loading: "Caricamento…",
      empty: "Nessuna nota ha avvisi ora.",
      line: "riga {{line}}",
      codes: {
        "frontmatter-malformed": "Front matter non leggibile",
        "frontmatter-unclosed": "Front matter non chiuso",
      },
    },
  },
  info: {
    title: 'Doku',
    subtitle: 'La tua seconda mente',
    versionLabel: 'Versione',
    licenseLabel: 'Licenza',
    local: 'Tutto rimane su questo dispositivo.',
    support: {
      title: 'Sostieni Doku',
      body: 'Doku è gratuito, open source e vive solo sul tuo dispositivo. Una donazione lo mantiene così e finanzia le prossime funzioni.',
      cta: 'Sostienimi donando',
      note: 'Pagina PayPal sicura, si apre nel browser.',
    },
    reportBug: 'Segnala un bug',
    close: 'Chiudi',
  },
  links: {
    pane: 'Riferimenti',
    linkedTitle: 'Riferimenti collegati',
    unlinkedTitle: 'Riferimenti non collegati',
    filterLabel: 'Filtra i riferimenti',
    filterPlaceholder: 'Filtra…',
    loading: 'Carico i riferimenti…',
    emptyLinked: 'Nessuna nota rimanda a questa.',
    emptyUnlinked: 'Nessuna menzione senza link.',
    emptyFilter: 'Nessun riferimento corrisponde al filtro.',
    notInVault: 'Apri una nota del vault per vedere chi la cita.',
    countLabel: '{{count}} riferimenti',
    openNote: 'Apri “{{note}}”',
    link: 'Collega',
    linkConfirmTitle: 'Collegare questa menzione?',
    linkConfirmBody: 'In “{{note}}” il testo “{{text}}” diventa un link a “{{target}}”. Il testo visibile non cambia.',
    linkDone: 'Menzione collegata.',
    unsavedBlocked: 'Salva prima le modifiche in: {{titles}}.',
    rename: 'Rinomina o sposta…',
    renameTitle: 'Rinomina o sposta la nota',
    renameSubtitle: 'I link nelle altre note vengono aggiornati.',
    nameLabel: 'Nome',
    folderLabel: 'Cartella',
    rootFolder: 'Cartella principale del vault',
    filesHeading: 'Note da aggiornare',
    noFiles: 'Nessun’altra nota rimanda a questa: cambia solo il file.',
    fileLinks: '{{count}} link',
    renameConfirm: 'Rinomina e aggiorna',
    cancel: 'Annulla',
    snapshotNote: 'Prima di scrivere, Doku salva una copia di ogni file in .doku/history.',
    renameDone: 'Nota rinominata, {{count}} note aggiornate.',
    planning: 'Calcolo i link da aggiornare…',
    missingNote: 'Nota inesistente: clic per crearla',
    createConfirmTitle: 'Creare questa nota?',
    createConfirmBody: 'Doku crea “{{name}}” in {{folder}}.',
    create: 'Crea',
    ambiguous: 'Più note si chiamano così: {{list}}. Scrivi anche la cartella nel link.',
    aliasOf: 'alias di {{title}}',
    blockRef: 'blocco',
    followHint: 'Ctrl+clic per aprire',
  },
  properties: {
    pane: "Proprietà",
    noteSection: "Nota",
    blockSection: "Blocco del cursore",
    namespaceSection: "Namespace",
    empty: "Questa nota non ha ancora proprietà.",
    blockEmpty: "Questo blocco non ha proprietà.",
    blockNone: "Metti il cursore in un blocco per vederne le proprietà.",
    blockUntitled: "Blocco senza testo",
    noDocument: "Apri una nota per vederne le proprietà.",
    malformed: "Alcune righe del front matter non si leggono; Doku le lascia come sono.",
    unclosed: "Il front matter si apre con --- ma non si chiude: chiudilo nell’editor per modificare qui le proprietà.",
    addProperty: "Aggiungi proprietà",
    addToBlock: "Aggiungi proprietà al blocco",
    keyLabel: "Nome della proprietà",
    keyPlaceholder: "Nome, per esempio stato",
    add: "Aggiungi",
    cancel: "Annulla",
    remove: "Rimuovi {{key}}",
    addItem: "Aggiungi un valore a {{key}}",
    addItemPlaceholder: "Aggiungi…",
    removeItem: "Rimuovi {{value}}",
    openLink: "Apri {{note}}",
    linkPlaceholder: "Nome della nota",
    emptyValue: "Vuoto",
    yes: "Sì",
    no: "No",
    types: {
      text: "Testo",
      number: "Numero",
      boolean: "Casella",
      date: "Data",
      datetime: "Data e ora",
      list: "Elenco",
      link: "Link",
      linkList: "Link multipli",
    },
    mismatchType: "Tipo atteso: {{type}}. Questo valore è di un altro tipo.",
    mismatchValue: "Valore non ammesso. Ammessi: {{values}}.",
    keyProblems: {
      empty: "Scrivi un nome.",
      invalid: "“{{key}}” non può essere un nome qui: inizia con una lettera o una cifra ed evita “:” e “#” (nelle proprietà di blocco anche gli spazi).",
      duplicate: "“{{key}}” c’è già.",
    },
    schemaProblem: "Schema delle proprietà in .doku/config.json: {{detail}}",
    schemaProblems: {
      "invalid-json": "il file non è JSON valido.",
      "invalid-shape": "“properties” deve essere un oggetto di nomi e tipi.",
      "unknown-type": "“{{key}}” ha un tipo sconosciuto, “{{type}}”.",
      "invalid-entry": "“{{key}}” richiede un tipo ed eventualmente un elenco di valori.",
    },
    namespaceLabel: "Dove si trova la nota",
    namespaceChildren: "Note contenute",
  },
  tags: {
    section: "Tag",
    treeLabel: "Tag del vault",
    empty: "Ancora nessun tag: scrivi #tag in una nota o tags: nel suo front matter.",
    notesCount: "Note: {{count}}",
    summary: "Note: {{notes}} · blocchi con il tag: {{blocks}}",
    close: "Chiudi la pagina del tag",
    children: "Dentro questo tag",
    noteTagged: "Nota intera",
    loading: "Carico le note…",
    pageEmpty: "Nessuna nota ha più questo tag.",
    error: "Non è stato possibile leggere le note di questo tag. Riprova tra poco.",
    openTag: "Note con il tag #{{tag}}",
    openAtLine: "apri alla riga {{line}}",
  },
  outline: {
    toggle: "Modalità outline",
    bullet: "Clic per zoomare nel blocco · trascina per spostarlo con i figli",
    breadcrumb: "Percorso del blocco zoomato",
    wholeNote: "Nota intera",
    looseText: "Parte del testo è fuori dall’elenco: resta com’è scritta, ma non si piega e non si sposta come un blocco.",
    convert: "Converti in blocchi",
    referenceCopied: "Copiato {{reference}}: incollalo in una nota qualsiasi per mostrare questo blocco.",
    referenceUnavailable: "Metti il cursore su una voce dell’elenco per copiarne il riferimento.",
  },
  slash: {
    tableColumn: "Colonna",
    items: {
      todo: "Attività da fare",
      doing: "Attività in corso",
      later: "Attività per dopo",
      now: "Attività per adesso",
      done: "Attività fatta",
      today: "Data di oggi",
      tomorrow: "Data di domani",
      yesterday: "Data di ieri",
      time: "Ora attuale",
      scheduled: "Data pianificata",
      deadline: "Scadenza",
      pageReference: "Link a una nota",
      blockReference: "Riferimento a un blocco",
      pageEmbed: "Incorpora una nota",
      blockEmbed: "Incorpora un blocco",
      table: "Tabella",
      query: "Query",
      template: "Template",
      card: "Flashcard",
      cloze: "Cloze",
      quote: "Citazione",
      code: "Blocco di codice",
      note: "Riquadro nota",
      tip: "Riquadro suggerimento",
      important: "Riquadro importante",
      warning: "Riquadro avviso",
      caution: "Riquadro attenzione",
    },
  },
  embeds: {
    from: "Da {{title}}",
    loop: "Questo incorporamento contiene sé stesso, quindi compare una volta sola.",
    missing: "Contenuto incorporato non trovato: la nota, il blocco o il titolo potrebbero essere stati rinominati o rimossi.",
    loading: "Caricamento del contenuto incorporato…",
    callouts: {
      note: "Nota",
      tip: "Suggerimento",
      important: "Importante",
      warning: "Avviso",
      caution: "Attenzione",
    },
  },
  journal: {
    section: "Diario",
    today: "Oggi",
    view: "Diario",
    agenda: "Agenda",
    close: "Chiudi",
    calendar: "Calendario",
    previousMonth: "Mese precedente",
    nextMonth: "Mese successivo",
    backToToday: "Torna a oggi",
    hasNote: "nota del giorno",
    dueCount: "{{count}} in scadenza",
    overdue: "scaduti",
    dueOn: "In scadenza il {{date}}",
    nothingDue: "Niente in scadenza in questo giorno.",
    summary: "{{count}} note del giorno",
    noToday: "Non c’è ancora una nota per oggi.",
    createToday: "Scrivi la nota di oggi",
    loadOlder: "Mostra i giorni precedenti",
    loading: "Caricamento…",
    empty: "Ancora nessuna nota del giorno: Ctrl/Cmd+Maiusc+D apre quella di oggi.",
    error: "Doku non è riuscito a leggere questo giorno.",
    dueTitle: "Scadenze e pianificati",
    dueHint: "Da tutte le note del vault; non è scritto in questo file.",
    openNote: "Apri {{title}}",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} task aperti",
    groupBy: "Raggruppa per",
    groups: {
      none: "Data",
      note: "Nota",
      tag: "Tag",
      priority: "Priorità",
    },
    buckets: {
      overdue: "Scaduti",
      today: "Oggi",
      upcoming: "Prossimi 7 giorni",
      later: "Più avanti",
      undated: "Senza data",
    },
    noTag: "Senza tag",
    noPriority: "Senza priorità",
    empty: "Nessun task aperto. Scrivi TODO all’inizio di un blocco, oppure premi Ctrl/Cmd+Invio sul blocco.",
    loading: "Caricamento dei task…",
    error: "Doku non è riuscito a leggere i task.",
    openAt: "Apri {{title}} alla riga {{line}}",
  },
  tasks: {
    markers: {
      TODO: "Da fare",
      DOING: "In corso",
      LATER: "Più tardi",
      NOW: "Adesso",
      WAITING: "In attesa",
      "IN-PROGRESS": "In corso",
      DONE: "Fatto",
      CANCELED: "Annullato",
      CANCELLED: "Annullato",
    },
    markDone: "Segna come fatto: {{text}}",
    markOpen: "Segna come da fare: {{text}}",
    scheduled: "Pianificato",
    deadline: "Scadenza",
    priority: "Priorità {{priority}}",
    stale: "Nel frattempo la nota è cambiata, quindi il task è rimasto com’era.",
    unsaved: "{{title}} ha modifiche non salvate: completa il task nella nota aperta.",
    failed: "Doku non è riuscito a modificare il task.",
    removeDate: "Togli la data",
  },
  queries: {
    untitled: "Query",
    count: "{{count}} risultati",
    countOne: "1 risultato",
    countLimited: "{{count}} di {{total}} risultati",
    loading: "Esecuzione della query…",
    empty: "Nessun risultato per questa query.",
    failed: "Doku non è riuscito a eseguire questa query.",
    openAsNote: "Apri come nota",
    savedAs: "Salvata come {{title}} nella cartella Views.",
    views: {
      list: "Elenco",
      table: "Tabella",
      kanban: "Kanban",
      calendar: "Calendario",
      gallery: "Galleria",
    },
    fields: {
      title: "Titolo",
      path: "Percorso",
      tags: "Tag",
      created: "Creata",
      modified: "Modificata",
      text: "Blocco",
      task: "Task",
      priority: "Priorità",
      scheduled: "Pianificato",
      deadline: "Scadenza",
    },
    noValue: "Nessun valore",
    yes: "Sì",
    no: "No",
    compact: "Righe compatte",
    sortBy: "Ordina per {{field}}",
    resize: "Larghezza della colonna {{field}}",
    editCell: "{{field}} di {{title}}",
    openNote: "Apri {{title}}",
    moveHint: "Trascina una scheda in un’altra colonna, oppure premi Alt+← o Alt+→ su di essa.",
    movedTo: "Spostata in {{value}}.",
    month: "Mese",
    week: "Settimana",
    previous: "Precedente",
    next: "Successivo",
    today: "Oggi",
    openDay: "Apri la nota del {{date}}",
    more: "+{{count}} altri",
    dayHint: "Trascina un elemento in un altro giorno, oppure premi Alt con le frecce su di esso. Clic su un giorno per aprirne la nota.",
    advanced: "Le query avanzate (#+BEGIN_QUERY) non sono supportate: la query è mostrata come codice. Riscrivila come {{query …}} o come blocco doku-query.",
    errorTitle: "Questa query contiene un errore",
    errorAt: "Riga {{line}}, colonna {{column}}",
    errors: {
      empty: "La query è vuota.",
      "too-long": "La query è troppo lunga.",
      "too-deep": "La query annida troppe parentesi.",
      "unclosed-paren": "Una parentesi non è chiusa.",
      "unexpected-close": "C’è una parentesi chiusa di troppo.",
      "unclosed-string": "Una virgoletta non è chiusa.",
      "unclosed-link": "Un [[link]] non è chiuso.",
      "unknown-filter": "Filtro sconosciuto: {{detail}}.",
      "missing-argument": "{{detail}} richiede un valore.",
      "bad-argument": "Valore non ammesso qui: {{detail}}.",
      "bad-date": "Non è una data: {{detail}}. Scrivi today, -7d, +2w o 2026-10-01.",
      "unknown-key": "Chiave sconosciuta: {{detail}}. Usa from, where, sort, group, view, columns, limit, title o date.",
      "duplicate-key": "{{detail}} è scritto due volte.",
      "bad-value": "Valore non ammesso: {{detail}}.",
      "bad-line": "Scrivi \"chiave: valore\" o una voce \"- elemento\" di un elenco: {{detail}}.",
      "bad-condition": "Scrivi una condizione come \"campo operatore valore\": {{detail}}.",
      "unknown-operator": "Operatore sconosciuto: {{detail}}. Usa =, !=, <, <=, >, >=, contains, startswith, exists, between o in.",
      "kanban-group": "Un kanban richiede \"group:\" con la proprietà che forma le colonne.",
    },
    viewsTitle: "Viste",
    noViews: "Qui compaiono le note fatte di una sola query.",
  },
  templates: {
    insertTitle: "Inserisci template",
    newTitle: "Nuova nota da template",
    search: "Cerca un template",
    name: "Nome della nota",
    namePlaceholder: "Riunione con Acme",
    nameRequired: "Dai un nome alla nuova nota.",
    inFolder: "Cartella: {{folder}}",
    root: "radice del vault",
    untitled: "Senza titolo",
    empty: "Ancora nessun template. Le note nella cartella templates del vault sono template.",
    noMatch: "Nessun template corrisponde.",
    loading: "Caricamento…",
    count: "{{count}} template",
    countOne: "1 template",
    preview: "Anteprima",
    previewEmpty: "Scegli un template per vederlo qui.",
    insert: "Inserisci",
    create: "Crea nota",
    cancel: "Annulla",
    created: "{{title}} creata da {{template}}.",
    failed: "Doku non è riuscito a usare questo template.",
    exists: "Qui esiste già una nota con questo nome.",
    invalidName: "Questo nome non si può usare per una nota.",
    noEditor: "Apri una nota nell’editor per inserire un template.",
    hint: "↑ ↓ per scegliere, Invio per confermare, Esc per chiudere",
  },
  snippets: {
    title: "Snippet",
    description: "Testi che inserisci spesso. Ognuno è un comando della palette, con una scorciatoia facoltativa, e usa le stesse variabili dei template.",
    empty: "Ancora nessuno snippet.",
    add: "Aggiungi snippet",
    untitled: "Nuovo snippet",
    name: "Nome",
    namePlaceholder: "Firma",
    shortcut: "Scorciatoia",
    shortcutNone: "Nessuna",
    shortcutRecord: "Premi i tasti…",
    shortcutClear: "Togli la scorciatoia",
    body: "Testo",
    bodyHint: "Variabili: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{today}}, {{title}}, {{selection}}, {{cursor}}, {{prop:key}}, {{uuid}}",
    remove: "Elimina {{name}}",
    conflict: "{{shortcut}} è già usata da {{command}}.",
    reserved: "{{shortcut}} serve già per scrivere (copia, incolla, annulla…): scegline un’altra.",
    noEditor: "Apri una nota nell’editor per inserire uno snippet.",
  },
  cards: {
    title: "Flashcard",
    section: "Schede",
    review: "Ripassa",
    reviewTag: "Ripassa #{{tag}}",
    counts: "Da ripassare: {{due}} · nuove: {{new}} · tutte: {{total}}",
    tagCounts: "#{{tag}}: {{due}} da ripassare su {{total}}",
    none: "Ancora nessuna scheda: aggiungi #card a un blocco e scrivi la risposta nei blocchi sotto.",
    nothingDue: "Niente da ripassare oggi.",
    progress: "Scheda {{current}} di {{total}}",
    show: "Mostra la risposta",
    noBack: "Sotto questa scheda non c’è una risposta.",
    source: "Da {{title}}",
    interval: "{{count}} g",
    intervalLabel: "Prossimo ripasso tra giorni: {{count}}",
    doneTitle: "Sessione finita",
    done: "Schede ripassate: {{count}}",
    doneGrades: "Dimenticate {{again}} · difficili {{hard}} · buone {{good}} · facili {{easy}}",
    close: "Chiudi",
    failed: "Impossibile caricare le schede.",
    saveFailed: "Impossibile salvare la risposta.",
    unsaved: "“{{title}}” ha modifiche non salvate: salvala per conservare i progressi di questa scheda, oppure salta la scheda.",
    stale: "La scheda è cambiata nella nota dopo l’inizio del ripasso. Saltala, oppure chiudi il ripasso e apri la nota.",
    skip: "Salta",
    hidden: "risposta nascosta",
    macro: "Schede: {{due}} da ripassare su {{total}}",
    macroReview: "Ripassa queste schede",
    macroError: "Schede: {{message}}",
    keys: "Spazio mostra la risposta · da 1 a 4 rispondi",
    grades: {
      again: "Dimenticata",
      hard: "Difficile",
      good: "Buona",
      easy: "Facile",
    },
  },
  history: {
    title: "Storico",
    heading: "Storico di {{title}}",
    close: "Chiudi lo storico",
    loading: "Lettura dello storico…",
    failed: "Impossibile leggere lo storico di questa nota.",
    versions: "Versioni",
    commits: "Commit Git",
    noVersions: "Ancora nessuna versione precedente. Doku ne conserva una ogni volta che la nota cambia.",
    versionAria: "Versione del {{time}}, {{size}}",
    commitAria: "Commit del {{time}} di {{author}}: {{subject}}",
    left: "Questa versione",
    right: "Adesso",
    same: "Questa versione è uguale alla nota di adesso.",
    summary: "Righe cambiate: {{removed}} in questa versione, {{added}} adesso",
    unchanged: "Mostra {{count}} righe invariate",
    restore: "Ripristina questa versione",
    restoreTitle: "Ripristinare la versione del {{time}}?",
    restoreMessage: "La nota torna a questo testo. Quello che dice adesso resta nel suo storico.",
    restoreConfirm: "Ripristina",
    cancel: "Annulla",
    restored: "Versione del {{time}} ripristinata.",
    failedRestore: "Impossibile ripristinare la versione.",
    openAsNote: "Apri come nuova nota",
    openedAsNote: "Versione salvata come {{name}}.",
    copyName: "{{title}} (versione {{time}})",
    failedOpen: "Impossibile salvare la versione come nota.",
    noteUnsaved: "Salva prima {{title}}: lo storico lavora sulla nota salvata.",
    failedVersion: "Impossibile leggere questa versione.",
    autoCommitAsk: "Questo vault chiede un commit Git ogni {{minutes}} minuti. Doku li fa solo dopo che li consenti su questo computer.",
    autoCommitAllow: "Consenti su questo computer",
    autoCommitOn: "Doku fa un commit Git di questo vault ogni {{minutes}} minuti su questo computer.",
    autoCommitStop: "Ferma i commit",
    autoCommitBlocked: "Questo vault chiede un commit Git ogni {{minutes}} minuti, ma il suo repository esegue comandi filtro propri o tiene i dati Git altrove: qui Doku non fa commit automatici.",
    more: "Mostra altre {{count}} righe",
  },
  trash: {
    title: "Cestino",
    empty: "Il cestino è vuoto. Le note eliminate restano qui finché non lo svuoti.",
    moveToTrash: "Sposta nel cestino",
    moved: "{{name}} è nel cestino.",
    restoreAria: "Ripristina {{name}}",
    restored: "{{name}} è tornato.",
    restoredAs: "{{name}} è tornato come {{path}}: il suo posto era occupato.",
    deleteAria: "Elimina definitivamente {{name}}",
    deleteTitle: "Eliminare definitivamente {{name}}?",
    deleteMessage: "Lascia il vault e non si potrà ripristinare.",
    emptyTrash: "Svuota il cestino",
    emptyTitle: "Svuotare il cestino?",
    emptyMessage: "Tutto ciò che è nel cestino lascia il vault e non si potrà ripristinare.",
    deleteConfirm: "Elimina",
    cancel: "Annulla",
    deletedAt: "Eliminato {{time}} da {{folder}}",
    root: "la radice del vault",
    failed: "Impossibile spostare {{name}} nel cestino.",
    failedRestore: "Impossibile ripristinare {{name}}.",
    failedDelete: "Impossibile eliminare dal cestino.",
    unsaved: "Salva prima {{title}}, poi spostalo nel cestino.",
  },
  pdf: {
    fileLabel: "PDF",
    title: "PDF",
    opening: "Apertura del PDF…",
    failed: "Impossibile aprire questo PDF. Potrebbe essere danneggiato, protetto da password o più grande di 200 MB.",
    close: "Chiudi il PDF",
    zoomIn: "Ingrandisci",
    zoomOut: "Riduci",
    fitWidth: "Adatta alla larghezza",
    zoomValue: "{{value}} %",
    page: "Pagina",
    pageOf: "di {{count}}",
    previousPage: "Pagina precedente",
    nextPage: "Pagina successiva",
    searchLabel: "Cerca nel PDF",
    searchPrevious: "Risultato precedente",
    searchNext: "Risultato successivo",
    highlightMatch: "Evidenzia il risultato",
    found: "{{current}} di {{count}}",
    notFound: "Nessun risultato per “{{query}}”",
    invert: "Inverti i colori",
    sidebar: "Sommario ed evidenziazioni",
    outline: "Sommario",
    highlights: "Evidenziazioni",
    noOutline: "Questo PDF non ha un sommario.",
    noHighlights: "Ancora nessuna evidenziazione. Seleziona del testo e scegli Evidenzia, oppure disegna un'area.",
    highlight: "Evidenzia",
    highlightArea: "Evidenzia un'area",
    color: "Colore dell'evidenziazione",
    areaLabel: "Area a pagina {{page}}",
    openBlock: "Apri nella nota delle annotazioni",
    remove: "Rimuovi l'evidenziazione",
    added: "Evidenziazione aggiunta a {{note}}.",
    failedHighlight: "Impossibile salvare l'evidenziazione.",
    failedRemove: "Impossibile rimuovere l'evidenziazione.",
    noteUnsaved: "Salva prima {{title}}: ha modifiche non ancora salvate.",
    colorValue: "Colore dell'evidenziazione: {{color}}",
    missing: "{{name}} non è nel vault.",
    pageAria: "Pagina {{page}}",
    highlightAria: "Evidenziazione a pagina {{page}}: {{text}}",
    keys: "Seleziona del testo e premi H per evidenziarlo, oppure trova il testo con Ctrl+F e premi H per evidenziare il risultato. Pag su e Pag giù sfogliano le pagine, più e meno cambiano lo zoom, Esc esce dalla modalità area o chiude il PDF.",
    colors: { yellow: "Giallo", green: "Verde", blue: "Blu", red: "Rosso", purple: "Viola" },
  },
  canvas: {
    newCanvas: "Nuova lavagna",
    newCanvasPrompt: "Nome della nuova lavagna",
    createError: "Impossibile creare la lavagna.",
    fileLabel: "Lavagna",
    label: "Lavagna {{name}}: {{nodes}} schede e {{edges}} collegamenti.",
    keys: "Doppio clic sulla lavagna o N per aggiungere una scheda. Tab passa da una scheda all'altra e poi ai collegamenti, le frecce spostano quelle selezionate e Maiusc con le frecce ridimensiona una scheda, Invio le modifica o le apre, Canc le toglie. C collega le due schede selezionate. Più e meno cambiano lo zoom, 0 adatta la lavagna alla vista.",
    nodeRole: "scheda",
    selectedCount: "{{count}} schede selezionate",
    toolbar: "Strumenti della lavagna",
    addText: "Aggiungi scheda",
    addNote: "Aggiungi nota",
    addLink: "Aggiungi pagina web",
    linkPrompt: "Indirizzo web",
    linkInvalid: "Scrivi un indirizzo web che inizi con http:// o https://.",
    add: "Aggiungi",
    noteSearch: "Cerca una nota",
    noNotes: "Nessuna nota trovata.",
    group: "Raggruppa",
    color: "Colore",
    align: "Allinea",
    toNote: "Trasforma in nota",
    untitledNote: "Senza titolo",
    toNoteError: "Impossibile creare la nota.",
    delete: "Elimina",
    undo: "Annulla",
    redo: "Ripeti",
    zoomIn: "Ingrandisci",
    zoomOut: "Riduci",
    zoomLevel: "{{percent}}%",
    fit: "Adatta alla vista",
    exportImage: "Salva come immagine",
    png: "Immagine PNG",
    svg: "Immagine SVG",
    exported: "Salvata in {{path}}",
    exportFailed: "Impossibile salvare l'immagine.",
    emptyTitle: "Una lavagna vuota",
    emptyBody: "Fai doppio clic in un punto qualsiasi per aggiungere una scheda, o trascina qui una nota dalla barra del vault.",
    emptyCard: "Scheda vuota",
    brokenTitle: "Impossibile leggere questa lavagna.",
    brokenBody: "Una copia del file è stata conservata come {{name}}; ciò che aggiungi ora lo sostituisce.",
    brokenReadOnly: "Non è stato possibile fare una copia del file, quindi è mostrato in sola lettura e lasciato com'è.",
    figureLabel: "Lavagna {{name}}",
    connectSelected: "Collega le due schede selezionate",
    edgeName: "Collegamento da {{from}} a {{to}}",
    create: "Crea lavagna",
    cancel: "Annulla",
    textNode: "Scheda",
    fileNode: "Nota {{name}}",
    linkNode: "Pagina web {{url}}",
    groupNode: "Gruppo {{label}}",
    untitledGroup: "Gruppo",
    missingFile: "{{name}} non è nel vault.",
    openNote: "Apri {{name}}",
    openLink: "Apri nel browser",
    editText: "Testo della scheda",
    groupLabel: "Nome del gruppo",
    edgeLabel: "Etichetta del collegamento",
    connect: "Trascina su un'altra scheda per collegarle",
    colors: { none: "Nessun colore", '1': "Rosso", '2': "Arancione", '3': "Giallo", '4': "Verde", '5': "Ciano", '6': "Viola" },
    aligns: { left: "Bordi sinistri", center: "Centri", right: "Bordi destri", top: "Bordi superiori", middle: "Mezzerie", bottom: "Bordi inferiori" },
  },
  graph: {
    title: "Grafo",
    open: "Grafo",
    close: "Chiudi il grafo",
    summary: "Note: {{notes}} · collegamenti: {{links}}",
    laying: "Disposizione del grafo…",
    failed: "Impossibile caricare il grafo. Riprova tra poco.",
    empty: "Nessuna nota corrisponde a questi filtri.",
    emptyVault: "Questo vault non ha ancora note: il grafo appare con la prima.",
    searchLabel: "Cerca nel grafo",
    searchPlaceholder: "Cerca una nota…",
    found: "Trovate: {{count}} · Invio apre la prima",
    notFound: "Nessuna nota corrisponde a “{{query}}”.",
    folder: "Cartella",
    allFolders: "Tutto il vault",
    tag: "Tag",
    allTags: "Tutti i tag",
    orphans: "Note senza collegamenti",
    journal: "Note del giorno",
    tagNodes: "Tag come nodi",
    colorBy: "Colora per",
    byFolder: "Cartella",
    byTag: "Tag",
    zoomIn: "Ingrandisci",
    zoomOut: "Riduci",
    fit: "Adatta alla vista",
    exportPng: "Salva come PNG",
    exportSvg: "Salva come SVG",
    exportMenu: "Salva come immagine",
    exported: "Grafo salvato in {{path}}.",
    exportFailed: "Impossibile salvare il grafo.",
    canvasLabel: "Grafo di {{notes}} note e {{links}} collegamenti. Le frecce lo spostano, più e meno cambiano lo zoom, 0 lo adatta alla vista.",
    hover: "Backlink: {{backlinks}} · collegamenti in uscita: {{outlinks}}",
    hoverTag: "Note: {{count}}",
    local: {
      pane: "Grafo",
      title: "Grafo locale",
      depth: "Profondità",
      noNote: "Apri una nota del vault per vedere le note intorno.",
      alone: "Nessun collegamento da o verso questa nota, per ora.",
      openFull: "Apri il grafo completo",
      summary: "Note: {{notes}} · profondità {{depth}}",
    },
  },
  commands: {
    categories: {
      search: 'Ricerca',
      file: 'File',
      tabs: 'Schede',
      view: 'Vista',
      insert: 'Inserisci',
      vault: 'Vault',
      app: 'Doku',
    },
    labels: {
      'search.commands': 'Palette dei comandi',
      'search.notes': 'Vai alla nota…',
      'search.text': 'Cerca nel vault',
      'search.replace': 'Sostituisci nel vault',
      'file.new': 'Nuovo documento',
      'file.open': 'Apri file…',
      'file.save': 'Salva',
      'file.saveAs': 'Salva con nome…',
      'file.export': 'Esporta in PDF…',
      'tabs.next': 'Scheda successiva',
      'tabs.previous': 'Scheda precedente',
      'tabs.close': 'Chiudi scheda',
      'view.write': 'Vista Scrittura',
      'view.split': 'Vista Divisa',
      'view.preview': 'Vista Anteprima',
      'view.leftPanel': 'Mostra o nascondi il pannello sinistro',
      'view.rightPanel': 'Mostra o nascondi il pannello destro',
      'view.quickActions': 'Mostra o nascondi la barra di formattazione',
      'view.immersive': 'Lettura immersiva',
      'view.outline': "Attiva o disattiva la modalità outline",
      'insert.cycleTask': "Ciclo del task: da fare, in corso, fatto",
      'vault.open': 'Apri vault…',
      'vault.close': 'Chiudi vault',
      'vault.rename': 'Rinomina o sposta…',
      'vault.copyBlockReference': "Copia riferimento al blocco",
      'vault.today': "Diario di oggi",
      'vault.journal': "Diario",
      'insert.template': "Inserisci template",
      'vault.newFromTemplate': "Nuova nota da template",
      'vault.agenda': "Agenda",
      'vault.graph': "Grafo",
      'vault.reviewCards': "Ripassa le flashcard",
      'vault.newCanvas': "Nuova lavagna",
      'vault.history': "Storico della nota",
      'vault.trash': "Sposta la nota nel cestino",
      'app.guide': 'Guida',
      'app.settings': 'Preferenze',
      'app.about': 'Informazioni su Doku',
    },
  },
  palette: {
    title: 'Palette dei comandi',
    modes: {
      commands: 'Comandi',
      notes: 'Note',
      search: 'Cerca',
    },
    placeholders: {
      commands: 'Scrivi un comando…',
      notes: 'Vai a una nota per titolo o alias…',
      search: 'Cerca nel vault: parole, "frasi", tag:, path:…',
    },
    recent: 'Recenti',
    noResults: 'Nessun risultato.',
    noVault: 'Apri un vault per trovare le note e cercare nel loro testo.',
    openVault: 'Apri vault…',
    indexing: 'Doku sta indicizzando il vault: i risultati arrivano tra un momento.',
    createNote: 'Crea la nota “{{name}}”',
    notesCount: 'Note: {{count}}',
    resultsCount: 'Note: {{count}} · righe: {{lines}}',
    moreLines: '+{{count}} in questa nota',
    line: 'Riga {{line}}',
    keyboardHint: '↑ ↓ per muoverti · Invio apre · Tab cambia sezione · Esc chiude',
    operatorsTitle: 'Operatori di ricerca',
    operators: [
      {
        syntax: '"frase esatta"',
        description: 'le parole una accanto all’altra, in quest’ordine',
      },
      {
        syntax: '-parola',
        description: 'le note senza questa parola (anche -"frase")',
      },
      {
        syntax: 'tag:nome',
        description: 'le note con questo tag o con uno annidato sotto',
      },
      {
        syntax: 'path:cartella',
        description: 'le note il cui percorso contiene questo testo',
      },
      {
        syntax: 'prop:chiave=valore',
        description: 'le note con questo valore di proprietà; prop:chiave per qualsiasi valore',
      },
      {
        syntax: 'task:todo',
        description: 'le note con attività aperte; task:done per quelle completate',
      },
      {
        syntax: 'has:link',
        description: 'le note con link; anche has:image, has:tag, has:alias, has:task, has:canvas',
      },
    ],
    replace: {
      toggle: 'Sostituisci',
      label: 'Sostituisci con',
      placeholder: 'Nuovo testo',
      include: 'Includi {{name}}',
      apply: 'Sostituisci tutto ({{count}})',
      confirmTitle: 'Sostituire nel vault?',
      confirmBody: 'Testo nuovo: “{{text}}”. Occorrenze: {{count}} · note: {{files}}. Prima Doku tiene una copia di ogni nota in .doku/history.',
      confirm: 'Sostituisci',
      cancel: 'Annulla',
      done: 'Fatto. Occorrenze sostituite: {{count}} · note aggiornate: {{files}}.',
      failed: 'Nessuna sostituzione: {{error}}',
      nothing: 'La sostituzione vale per le parole e le frasi che cerchi: scrivine almeno una.',
    },
  },
  supportPrompt: {
    title: 'Doku vive grazie a chi lo usa',
    lead: 'Doku è gratuito e open source, senza pubblicità e senza tracciamento: i tuoi documenti restano sul tuo dispositivo.',
    body: 'Correzioni, nuove funzioni e la manutenzione su Linux, Windows e macOS si reggono sulle donazioni di chi lo usa. Se Doku ti è utile, questo è un buon momento per dargli una mano: anche un piccolo importo fa la differenza.',
    signature: 'Grazie, Lorenzo',
    tiersLabel: 'Scegli quanto donare',
    suggested: 'Suggerito',
    effects: {
      5: 'Una sera di correzioni',
      10: 'Una nuova funzione più vicina',
      25: 'Un mese di manutenzione su tre sistemi',
      50: 'Uno sprint di sviluppo sostenuto',
    },
    other: 'Altro importo',
    otherEffect: 'Scegli tu la cifra su PayPal',
    donate: 'Dona {{amount}}',
    donateOther: 'Dona con PayPal',
    later: 'Più tardi',
    note: 'PayPal si apre nel browser. L’invito torna una volta al mese.',
    thanksTitle: 'Grazie di cuore',
    thanksBody: 'PayPal si è aperto nel browser. Il tuo sostegno tiene Doku libero e vivo.',
    close: 'Chiudi',
  },
  fontCatalog: {
    categories: {
      sans: 'Senza grazie',
      serif: 'Con grazie',
      monospace: 'Monospaziati',
      accessibility: 'Accessibilità',
    },
    use: {
      'Inter': 'Interfacce moderne e app desktop',
      'Roboto': 'Testo di interfaccia general purpose',
      'Open Sans': 'App professionali e documenti',
      'IBM Plex Sans': 'Software enterprise e testi di prodotto',
      'Ubuntu': 'Note desktop dal tono amichevole',
      'Source Sans 3': 'Documenti lunghi e interfacce',
      'Work Sans': 'Titoli a schermo e UI',
      'Nunito': 'Note informali dal tono morbido',
      'Manrope': 'Interfacce minimali e dashboard',
      'Source Serif 4': 'Report, manuali, PDF professionali',
      'Merriweather': 'Pagine stampate e PDF leggibili',
      'Lora': 'Documenti editoriali di lunga lettura',
      'Libre Baskerville': 'PDF classici e formali',
      'EB Garamond': 'Libri, saggi, PDF classici',
      'Crimson Pro': 'Narrativa e manoscritti',
      'Playfair Display': 'Titoli editoriali e copertine',
      'JetBrains Mono': 'Codice e dati tecnici',
      'Fira Code': 'Codice con legature',
      'Roboto Mono': 'Tabelle e codice',
      'Source Code Pro': 'Codice e documentazione tecnica',
      'Inconsolata': 'Codice compatto e tabelle',
      'OpenDyslexic': 'Lettura facilitata per la dislessia',
      'Atkinson Hyperlegible': 'Alta leggibilità per tutti',
      'Lexend': 'Lettura fluida, meno affaticamento',
      'Noto Sans': 'Copertura universale, ogni lingua',
      'Montserrat': 'Titoli geometrici e poster',
      'Raleway': 'Titoli eleganti e copertine',
      'Rubik': 'Interfacce arrotondate e amichevoli',
      'Karla': 'Grottesco compatto per appunti',
      'Public Sans': 'Documenti istituzionali neutri',
      'Outfit': 'Titoli geometrici moderni',
      'DM Sans': 'Interfaccia e testo puliti',
      'Figtree': 'Testo d’interfaccia leggero e amichevole',
      'Noto Serif': 'Serif universale per ogni lingua',
      'Literata': 'Lettura lunga ed e-book',
      'Bitter': 'Slab serif per lettura a schermo',
      'Alegreya': 'Prosa letteraria e saggi',
      'Vollkorn': 'Testo classico e caldo',
      'Newsreader': 'Tipografia editoriale e giornalistica',
      'Cormorant Garamond': 'Serif display per copertine',
      'Red Hat Mono': 'Codice compatto e leggibile',
      'Atkinson Hyperlegible Next': 'Massima leggibilità, più pesi',
    },
    preview: {
      sans: 'Scrittura d’interfaccia pulita',
      serif: 'Prosa editoriale di lunga lettura',
      monospace: 'Codice, tabelle, metadati',
      accessibility: 'Lettura accessibile e fluida',
    },
  },
  guideCenter: {
    title: 'Guide Center',
    subtitle: 'Doku spiega se stesso senza farti uscire dal foglio.',
    searchLabel: 'Cerca nella guida',
    searchPlaceholder: 'Markdown, pannelli, scorciatoie…',
    navLabel: 'Sezioni guida',
    noResults: 'Nessuna sezione corrisponde alla ricerca corrente.',
    close: 'Chiudi guida',
    copy: 'Copia snippet',
    copied: 'Snippet copiato',
    livePreview: 'Anteprima live',
    resultsCount: '{{count}} sezioni',
    outlineTitle: 'Sommario',
    outlineBody: 'Salta a qualsiasi capitolo del manuale.',
    shortcutKeysHeader: 'Tasti',
    shortcutActionHeader: 'Azione',
    sections: {
      quickStart: {
        title: 'Avvio rapido',
        summary: 'Prendi il foglio e inizia a scrivere.',
        intro:
          'Doku è pensato per ridurre l’attrito iniziale: entri, scrivi, salvi. La shell resta quieta e ti accompagna senza chiederti configurazioni premature.',
        bullets: [
          'Usa File per creare un nuovo documento o aprire un Markdown esistente.',
          'Scrivi al centro, controlla stato e formato dall’header, lascia che l’autosave faccia il resto.',
          'Passa da Scrivi, Anteprima e Split per scegliere il ritmo giusto per il momento.',
        ],
        snippetLabel: 'Snippet di partenza',
        snippet: `# Titolo del documento

Scrivi il paragrafo iniziale con calma.

- Un punto chiave
- Un dettaglio utile
- Una chiusura pulita`,
      },
      uiTour: {
        title: 'Tour dell’interfaccia',
        summary: 'Capire la shell in pochi secondi.',
        intro:
          'L’interfaccia di Doku è divisa in zone semplici: header leggero, foglio centrale, pannelli laterali opzionali. Ogni elemento ha un solo compito.',
        bullets: [
          'L’header raccoglie file, modalità di vista, salvataggio, guida, export e impostazioni.',
          'Il pannello sinistro mostra contesto documento, metriche e struttura rapida.',
          'Il pannello destro ospita appunti, supporti di lettura e superfici secondarie.',
        ],
      },
      markdown: {
        title: 'Markdown base',
        summary: 'Le forme essenziali che usi più spesso.',
        intro:
          'Per scrivere bene in Markdown bastano pochi pattern ricorrenti. Doku li rende leggibili sia in editor sia in anteprima, senza trasformarli in una grammatica ostile.',
        bullets: [
          'Usa `#` e `##` per costruire una gerarchia chiara prima ancora del testo lungo.',
          'Liste e citazioni funzionano bene per appunti, strutture, revisioni e materiali preparatori.',
          'Il codice inline e i blocchi recintati servono quando devi mostrare sintassi o percorsi con precisione.',
        ],
        snippetLabel: 'Esempio Markdown',
        snippet: `# Capitolo uno

Un paragrafo con **enfasi** e \`codice inline\`.

> Una citazione breve per fissare il tono.

1. Prima idea
2. Seconda idea
3. Chiusura`,
      },
      outline: {
        title: "Outline e blocchi",
        summary: "Scrivi per blocchi, spostali, piegali e riusali ovunque.",
        intro: "In modalità outline una nota del vault è un albero di blocchi: ogni voce dell’elenco è un blocco e le voci rientrate sotto di essa sono i suoi figli. Il file resta un normale elenco Markdown, leggibile da qualsiasi editor. Le note in journals/ si aprono come outline; doku-mode: outline nel front matter, oppure \"defaultMode\": \"outline\" in .doku/config.json, fa lo stesso per le altre note. Il pulsante elenco nella barra cambia modalità per la sessione senza toccare il file.",
        bullets: [
          "Clic su un pallino per zoomare nel suo blocco: il resto della nota si nasconde e il percorso sopra l’editor riporta indietro. Trascina un pallino per spostare il blocco con i figli.",
          "Piega un blocco con la freccia che compare nel margine, oppure con Ctrl/Cmd+↑ e ↓. Le note salvate da Logseq con collapsed:: true si aprono con quei blocchi piegati.",
          "Copia riferimento al blocco, nella palette dei comandi, dà al blocco un id e copia ((id)). Incollato altrove mostra il testo del blocco. {{embed ((id))}} o ![[Nota#^id]] mostra tutto il blocco con i figli; ![[Nota]] e ![[Nota#Titolo]] mostrano una nota o una sezione, in un riquadro intestato alla nota di provenienza.",
          "Scrivi / per il menu di inserimento (attività, date, link e incorporamenti, tabelle, formattazione) e < a inizio riga per citazioni, codice e riquadri come > [!NOTE]. I menu funzionano anche in modalità documento.",
          "Il testo fuori dall’elenco resta com’è scritto; Converti in blocchi trasforma ogni paragrafo e titolo in un blocco. Nei PDF gli incorporamenti si stampano per intero come citazioni e i riferimenti ai blocchi diventano il loro testo, con una nota a piè di pagina che indica la nota.",
        ],
        items: [
          { keys: "Invio", action: "Nuovo blocco (a inizio blocco, un nuovo blocco sopra)" },
          { keys: "Tab / Maiusc + Tab", action: "Rientra o riporta fuori il blocco con i figli" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Sposta il blocco tra i fratelli" },
          { keys: "Ctrl/Cmd + ↑ / Ctrl/Cmd + ↓", action: "Piega o espandi il blocco" },
          { keys: "Alt + → / Alt + ←", action: "Zoom nel blocco o di nuovo fuori" },
          { keys: "Esc", action: "Seleziona tutto il blocco: ↑ ↓ spostano la selezione, Esc torna al testo" },
        ],
      },
      journal: {
        title: "Diario, task e agenda",
        summary: "Una nota per ogni giorno, task con le date, un solo elenco di ciò che scade.",
        intro: "In un vault ogni giorno ha la sua nota nella cartella journals, con la data come nome. I task sono blocchi che iniziano con TODO, DOING, LATER, NOW, WAITING o DONE, oppure caselle di GitHub: possono avere una priorità ([#A], [#B], [#C]) e una data pianificata o una scadenza nella riga sotto, come le scrive Logseq. Il file resta Markdown semplice.",
        bullets: [
          "Ctrl/Cmd+Maiusc+D apre la nota di oggi e, se il vault ha il file templates/Journal.md, la crea partendo da quello. La vista Diario mostra i giorni uno dopo l’altro, dal più recente.",
          "La scheda Calendario del pannello destro segna i giorni con una nota e quelli con task in scadenza; clic su un giorno per aprirne la nota.",
          "Ctrl/Cmd+Invio fa avanzare un task: TODO, DOING, DONE, poi nessun marcatore. Nell’anteprima, spunta la casella per completare un task.",
          "Scrivi /scheduled o /deadline per scegliere una data da un calendario.",
          "L’Agenda elenca tutti i task aperti del vault: scaduti, oggi, prossimi 7 giorni, più avanti e senza data, se vuoi raggruppati per nota, tag o priorità. La nota di oggi termina con i task in scadenza entro oggi; quella sezione non viene scritta nel file.",
          "In .doku/config.json, \"journal\": {\"format\": \"yyyy_MM_dd\"} dà alle note del giorno i nomi che usa Logseq, e \"tasks\": {\"workflow\": \"now\"} fa partire il ciclo da LATER invece che da TODO.",
        ],
        items: [
          { keys: "Ctrl/Cmd+Maiusc+D", action: "Apri la nota di oggi" },
          { keys: "Ctrl/Cmd+Invio", action: "Fai avanzare il marcatore del task" },
          { keys: "/scheduled, /deadline", action: "Scegli una data per il task" },
          { keys: "Frecce, Pag su/giù", action: "Muoviti nel calendario" },
          { keys: "Invio", action: "Apri la nota del giorno selezionato" },
        ],
      },
      queries: {
        title: "Query e viste",
        summary: "Elenchi, tabelle, bacheche e calendari costruiti dalle tue note.",
        intro: "Un blocco query trova note o blocchi per tag, link, proprietà, task o data e li mostra in anteprima al posto del blocco. Le query di Logseq si scrivono {{query (and #progetto (task TODO))}}; quelle di Doku sono un blocco recintato doku-query con from, where, sort, group, view e columns. I file restano Markdown semplice.",
        bullets: [
          "Una doku-query si può mostrare come elenco, tabella, kanban, calendario o galleria con la prima immagine di ogni nota.",
          "In una tabella, clic sul titolo di una colonna per ordinare e trascina il bordo per allargarla; modifica una cella per scrivere quella proprietà nella sua nota.",
          "In un kanban, spostare una scheda in un’altra colonna cambia la proprietà del raggruppamento; in un calendario, spostare un elemento ne cambia la data.",
          "Una nota fatta solo di una query è una vista salvata: compare sotto Viste nel pannello del vault. Apri come nota trasforma qualunque query in una vista.",
          "Gli errori indicano riga e colonna; nei PDF ogni vista è stampata come tabella o elenco.",
        ],
        items: [
          { keys: "Invio", action: "Modifica una cella della tabella, poi la scrive" },
          { keys: "Esc", action: "Esce dalla cella senza cambiarla" },
          { keys: "Alt+← / Alt+→", action: "Sposta una scheda nella colonna accanto, o un elemento di un giorno" },
          { keys: "Alt+↑ / Alt+↓", action: "Sposta un elemento del calendario di una settimana" },
        ],
      },
      templates: {
        title: "Template e snippet",
        summary: "Note che nascono già strutturate e testo che non scrivi mai due volte.",
        intro: "Ogni nota nella cartella templates di un vault è un template. Quando ne inserisci uno o crei una nota da un template, le variabili si compilano: {{title}}, {{date}} o {{date:dddd D MMMM}}, {{time}}, {{today}}, {{tomorrow}}, {{yesterday}}, {{vault}}, {{folder}}, {{selection}}, {{prop:chiave}}, {{uuid}} e {{cursor}} per dove va il cursore. Funziona anche <% today %> di Logseq.",
        bullets: [
          "Scrivi /template in una nota, oppure esegui Inserisci template dalla palette, per mettere un template dove si trova il cursore; le sue proprietà si aggiungono al front matter della nota se mancano.",
          "Nuova nota da template chiede un nome e crea la nota accanto a quella che stai leggendo.",
          "Le note del giorno nascono da templates/Journal.md. In .doku/config.json, \"templates\": { \"journal\": \"…\", \"byFolder\": { \"Progetti\": \"templates/Progetto.md\" } } ne sceglie un altro e dà alle nuove note di una cartella il loro.",
          "Gli snippet stanno nelle Preferenze: un nome per la palette, una scorciatoia facoltativa e un testo con le stesse variabili.",
        ],
        items: [
          { keys: "/template", action: "Inserisci un template nell’editor" },
          { keys: "{{cursor}}", action: "Dove finisce il cursore dopo l’inserimento" },
          { keys: "Ctrl/⌘+K", action: "Esegui uno snippet dalla palette" },
        ],
      },
      cards: {
        title: "Flashcard",
        summary: "Impara con la ripetizione dilazionata, dalle tue note.",
        intro: "Un blocco con il tag #card è una flashcard: il suo testo è la domanda e i blocchi sotto sono la risposta. Scrivi {{cloze parole}} per nascondere quelle parole finché non mostri la risposta. Doku pianifica ogni ripasso con il metodo SM-2 e tiene i progressi in .doku/cards.json, mai nelle note.",
        bullets: [
          "Schede, nel pannello del vault, mostra cosa c’è da ripassare oggi, le schede nuove e tutte, anche per tag; Ripassa parte dalle schede in ritardo da più tempo, poi le nuove.",
          "Dopo ogni risposta scegli quanto bene ricordavi: Dimenticata riporta la scheda domani, Facile la allontana di più.",
          "Una scheda riceve un id di blocco (^id) al primo ripasso, così spostare o rinominare la nota non ne perde i progressi.",
          "{{cards (and [[Anatomia]] (property livello difficile))}} in una nota mostra quante di quelle schede sono da ripassare, con un pulsante per ripassare solo quelle.",
          "Nei PDF le schede escono come blocchi normali, con le parole nascoste al loro posto.",
        ],
        items: [
          { keys: "Spazio", action: "Mostra la risposta" },
          { keys: "1 · 2 · 3 · 4", action: "Dimenticata · Difficile · Buona · Facile" },
          { keys: "Esc", action: "Chiude la sessione" },
        ],
      },
      canvas: {
        title: "Lavagna",
        summary: "Disponi idee, note e link su una lavagna.",
        intro: "Una lavagna è un piano di schede salvato come file .canvas nel formato JSON Canvas, lo stesso di Obsidian: puoi aprire lo stesso file con entrambe le app. Creane una con Nuova lavagna nella barra del vault.",
        bullets: [
          "Fai doppio clic sulla lavagna per aggiungere una scheda e scrivici in Markdown; trascina una nota dalla barra del vault per mostrarla sulla lavagna.",
          "Trascina una scheda per spostarla e i suoi angoli per ridimensionarla; le schede si allineano a una griglia (tieni premuto Alt per posarle liberamente). Trascina un riquadro per selezionarne più d'una, poi raggruppale, colorale o allineale.",
          "Trascina dal pallino sul lato di una scheda fino a un'altra per collegarle; fai doppio clic su un collegamento per dargli un nome.",
          "Una nota mostrata su una lavagna elenca la lavagna tra i suoi backlink, e spostare o rinominare la nota aggiorna la lavagna.",
          "Salva come immagine produce un PNG o un SVG dell'intera lavagna.",
        ],
        items: [
          { keys: "Doppio clic · N", action: "Aggiungi una scheda" },
          { keys: "Invio", action: "Modifica o apri la scheda selezionata" },
          { keys: "C", action: "Collega le due schede selezionate" },
          { keys: "Spazio + trascina · rotella", action: "Muoviti sulla lavagna" },
          { keys: "Ctrl + rotella · + · −", action: "Zoom" },
          { keys: "0", action: "Adatta la lavagna alla vista" },
        ],
      },
      history: {
        title: "Storico e cestino",
        summary: "Torna a una versione precedente di una nota e recupera le note eliminate.",
        intro: "Ogni volta che una nota cambia, Doku conserva il nuovo testo nel vault (.doku/versions). Note e cartelle eliminate vanno nel cestino, sempre dentro il vault, finché non lo svuoti.",
        bullets: [
          "Apri Storico dal menu ⋯ o dalla palette: scegli una versione per vedere, parola per parola, cosa è cambiato da allora.",
          "Ripristina rimette quel testo; quello che la nota diceva subito prima resta come versione, così non si perde nulla.",
          "Apri come nuova nota salva la vecchia versione accanto alla nota, per copiarne dei pezzi.",
          "Doku conserva una versione al minuto per dieci minuti, una ogni dieci minuti per l'ora, una all'ora per la giornata e poi una al giorno, fino a 100 per nota e 30 giorni (history.keep e history.days in .doku/config.json).",
          "Se il vault è in un repository Git e Git è installato, lo storico mostra anche i commit che hanno toccato la nota; se git.autoCommitMinutes in .doku/config.json chiede commit automatici, Doku li fa solo dopo che li consenti su questo computer, dallo storico.",
        ],
        items: [
          { keys: "Canc, o Cmd+Backspace su macOS (nel pannello del vault)", action: "Sposta il file o la cartella selezionati nel cestino" },
          { keys: "⋯ › Storico", action: "Versioni della nota aperta" },
          { keys: "Esc", action: "Chiudi lo storico" },
        ],
      },
      pdf: {
        title: "PDF",
        summary: "Leggi i PDF del vault ed evidenzia ciò che conta.",
        intro: "I PDF del vault si aprono in un visualizzatore sopra l'editor: fai clic su uno nel pannello del vault o segui un link che lo punta. Le evidenziazioni si salvano in una nota accanto al PDF, quindi compaiono nella ricerca, nei backlink e nel grafo come ogni altra nota.",
        bullets: [
          "Seleziona del testo e scegli Evidenzia (o premi H) per salvarlo nel colore scelto; disegna un'area per evidenziare una figura o una tabella.",
          "Ogni evidenziazione diventa una riga della nota “nome.annotations.md”, con un link alla sua pagina: [[Paper.pdf#page=3&hl=…]].",
          "Da qualsiasi nota puoi puntare una pagina con [[Paper.pdf#page=12]]: il visualizzatore si apre a quella pagina.",
          "La ricerca trova le parole in tutto il PDF; il pannello laterale mostra il sommario e le tue evidenziazioni.",
          "Inverti i colori rende comoda la lettura di un PDF chiaro con il tema scuro.",
        ],
        items: [
          { keys: "H", action: "Evidenzia il testo selezionato" },
          { keys: "Ctrl + F, poi H", action: "Evidenzia il testo trovato" },
          { keys: "Pag su · Pag giù", action: "Pagina precedente o successiva" },
          { keys: "+ · −", action: "Zoom" },
          { keys: "Ctrl + F", action: "Cerca nel PDF" },
          { keys: "Canc", action: "Rimuovi l'evidenziazione selezionata" },
          { keys: "Esc", action: "Chiudi il PDF" },
        ],
      },
      graph: {
        title: "Grafo",
        summary: "Guarda come le note si collegano tra loro.",
        intro: "Il grafo disegna ogni nota del vault come un punto e ogni collegamento tra due note come una linea. Un punto cresce con le note che lo collegano e prende il colore della sua cartella o del suo primo tag.",
        bullets: [
          "Si apre da Grafo nel pannello del vault, o con il comando Grafo della palette. Un clic su una nota la apre; passandoci sopra si vedono i suoi collegamenti.",
          "I filtri tengono una cartella o un tag e nascondono le note senza collegamenti o le note del giorno; Tag come nodi aggiunge un nodo per ogni tag, unito alle sue note.",
          "Scrivi nel campo di ricerca per evidenziare le note; Invio apre la prima.",
          "La scheda Grafo del pannello destro mostra le note a uno, due o tre collegamenti dalla nota che stai leggendo.",
          "Salva come immagine conserva il grafo in PNG o in SVG.",
        ],
        items: [
          { keys: "← ↑ → ↓", action: "Sposta il grafo" },
          { keys: "+ / −", action: "Ingrandisci e riduci" },
          { keys: "0", action: "Adatta il grafo alla vista" },
          { keys: "Esc", action: "Torna all’editor" },
        ],
      },
      shortcuts: {
        title: 'Scorciatoie e ritmo',
        summary: 'Meno mouse, più continuità.',
        intro:
          'Doku premia un flusso tranquillo. Le azioni frequenti restano vicine, ma la tastiera deve poter sostenere tutto il percorso base.',
        bullets: [
          'Usa Escape per chiudere menu e dialog quando vuoi tornare subito al foglio.',
          'Usa Cmd/Ctrl+S per salvare e Cmd/Ctrl+Shift+S per aprire Salva con nome.',
          'Salva con regolarità anche se l’autosave è attivo: il feedback di stato ti conferma sempre dove sei.',
          'Tieni i pannelli chiusi quando stai componendo e riaprili solo nei momenti di controllo o revisione.',
        ],
        items: [
          { keys: 'Ctrl/Cmd + S', action: 'Salva il documento' },
          { keys: 'Ctrl/Cmd + Maiusc + S', action: 'Salva con nome…' },
          { keys: 'Ctrl/Cmd + N', action: 'Nuovo documento vuoto' },
          { keys: 'Ctrl/Cmd + W', action: 'Chiudi la scheda attiva' },
          { keys: 'Ctrl/Cmd + Tab', action: 'Scheda successiva (Maiusc per la precedente)' },
          { keys: 'Ctrl/Cmd + 1…9', action: 'Vai alla scheda 1…9' },
          { keys: 'Esc', action: 'Chiude menu, finestre e modalità immersiva' },
          { keys: '↑ ↓ / PgSu PgGiù / Home Fine / Spazio', action: 'Scorre la pagina dell’anteprima' },
          { keys: '← →', action: 'Scorre l’anteprima in orizzontale quando sborda' },
          { keys: "Ctrl/Cmd + clic su un link", action: "Apre la nota collegata (vault)" },
        ],
      },
      visualBlocks: {
        title: 'Diagrammi e grafici',
        summary: 'Disegna con il testo: Mermaid, Markmap, grafici.',
        intro:
          'Tre blocchi recintati trasformano testo semplice in immagini renderizzate dal vivo nell’anteprima e incorporate come figure in ogni PDF esportato.',
        bullets: [
          '`mermaid` disegna flowchart, sequenze, diagrammi di classi e di stato.',
          '`markmap` trasforma una scaletta di titoli in una mappa mentale.',
          '`chart` prende un piccolo blocco JSON (barre, linee, aree, torta) e lo disegna con la palette dell’app.',
          'Inserisci un modello pronto dalla barra delle azioni rapide; i blocchi non validi mostrano un errore chiaro invece di rompere la pagina.',
        ],
        snippetLabel: 'Tre blocchi da copiare',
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
        title: 'Esporta in PDF',
        summary: 'Due profili, una pagina A4.',
        intro:
          'Il pulsante Esporta produce un vero documento A4, completamente offline, dal runtime incluso. Nulla viene mai tagliato e il file rispecchia ciò che mostra l’anteprima.',
        bullets: [
          'Tipografico (LuaLaTeX): impaginazione da libro con microtipografia, codice a capo, tabelle adattive e margini di rilegatura speculari.',
          'Web/stampa (WeasyPrint): il gemello stampato della pagina di anteprima — stessa scala tipografica, spaziature, colori e font.',
          'Le tabelle larghe si adattano alla colonna, parole lunghe e URL vanno a capo, il codice non esce mai dal foglio, le intestazioni delle tabelle si ripetono tra le pagine.',
          'I blocchi Mermaid, Markmap e chart sono incorporati come immagini; il font di scrittura scelto è usato per testo, titoli e codice.',
        ],
      },
      typography: {
        title: 'Tipografia, tema e zoom',
        summary: 'Rendi tua la pagina senza uscirne.',
        intro:
          'Doku include 42 famiglie di font open source, tre temi più una palette personalizzata e lo zoom dell’interfaccia dal 75% al 150%.',
        bullets: [
          'Scegli il font di scrittura nelle Preferenze: vale per interfaccia, editor, anteprima ed export PDF.',
          'La modalità accessibilità passa a OpenDyslexic, Atkinson Hyperlegible o Lexend per una lettura senza fatica.',
          'Tema chiaro, scuro e di sistema seguono il sistema operativo; il tema personalizzato lascia impostare ogni colore della shell.',
          'I colori dei contenuti (link, titoli, codice, citazioni) si regolano dalla barra delle azioni rapide e si ripristinano con un clic.',
        ],
      },
      workspace: {
        title: 'Workspace, pannelli e dati',
        summary: 'Dove vivono file e stato.',
        intro:
          'La barra sinistra è un explorer vivo della cartella corrente; la destra mostra metriche, documenti recenti e stato della sessione. Tutto resta in locale.',
        bullets: [
          'Apri un file salvato per trasformare la barra sinistra in un explorer: crea file e cartelle, espandi le directory, salta tra i documenti.',
          'Le schede ricordano cosa era aperto; sessione e modalità di vista vengono ripristinate al prossimo avvio.',
          'L’autosalvataggio protegge le bozze; il badge di stato nell’intestazione dice sempre se la pagina è salvata.',
          'I dati vivono in Documenti/Doku (o in AppUser accanto all’eseguibile nella versione portable per Windows).',
        ],
      },
      notes: {
        title: "Vault, link e riferimenti",
        summary: "Note che si parlano tra loro.",
        intro:
          "Un vault è una normale cartella di file Markdown che Doku indicizza sul tuo computer. Serve a collegare le note: scrivi [[Nome]] e una nota rimanda all’altra, vedi chi cita cosa e puoi rinominare senza rompere i collegamenti. I file restano tuoi, leggibili da qualsiasi editor, e Doku li modifica solo dopo avertelo chiesto.",
        bullets: [
          "Per iniziare: File → Apri vault… e scegli una cartella, anche una che usi già con Obsidian o Logseq. La card a sinistra conta note, tag e task aperti; l’indice segue da solo anche le modifiche fatte fuori da Doku.",
          "Collegare: scrivi `[[` e Doku propone le note per titolo o alias; `[[Nota#` propone i suoi titoli, `((` i blocchi con un id. Con `[[Nota|altro testo]]` il link mostra un testo diverso.",
          "Seguire: nell’anteprima basta un clic; nell’editor Ctrl+clic (⌘+clic su Mac). Fermandoti su un link vedi l’inizio della nota senza aprirla.",
          "Un link tratteggiato porta a una nota che non esiste ancora: cliccalo e Doku chiede se crearla e dove. È il modo più rapido per far crescere un’idea.",
          "Riferimenti: nel pannello destro, scheda con l’icona del link, trovi le note che rimandano a quella aperta, con la riga del link, e quelle che la nominano senza link; “Collega” trasforma la menzione in link dopo una conferma.",
          "Rinominare o spostare: File → Rinomina o sposta…, oppure trascina la nota su una cartella. Doku elenca prima le note da aggiornare, poi corregge tutti i link e salva una copia dei file in .doku/history.",
          "Un `^id` a fine riga dà un nome a quel blocco, da citare altrove con `((id))` o `[[Nota#^id]]`. L’id resta nel file ma non si vede nell’anteprima né nel PDF.",
          "Nei PDF delle note del vault i link si leggono come testo, senza indirizzo. Vault e link si spengono in Preferenze → Funzioni in anteprima; “Note con avvisi” nella card segnala un front matter da correggere.",
        ],
        snippetLabel: "Una nota da salvare nel vault",
        snippet: `# Progetto Alfa

Obiettivo: consegnare la prima versione entro marzo. ^obiettivo

Riunione di avvio in [[Diario#Lunedì]], dettagli nel [[Piano|piano di lavoro]].
Idee ancora da scrivere: [[Rischi]].

In un’altra nota, ((obiettivo)) richiama la frase con l’id.`,
      },
      search: {
        title: "Ricerca e palette dei comandi",
        summary: "Ogni nota, riga o azione dalla tastiera.",
        intro:
          "Una sola finestra con tre schede: comandi, note e ricerca nel testo del vault. Si apre dalla tastiera o con la lente nella barra in alto; Tab passa da una scheda all’altra, le frecce scelgono una riga e Invio la esegue.",
        bullets: [
          "Comandi (Ctrl+K, ⌘K su Mac): ogni azione di Doku per nome, con la sua scorciatoia. Bastano poche lettere, anche sparse: «slv» trova «Salva con nome…». I comandi usati per ultimi vengono per primi.",
          "Note (Ctrl+O): salta a una nota per titolo o alias. Se nessuna nota ha quel nome, l’ultima riga la crea.",
          "Cerca (Ctrl+Maiusc+F): parole in qualunque ordine, “frasi esatte” tra virgolette, -parola per escludere le note che la contengono. Ogni nota mostra le righe trovate; Invio apre la nota a quella riga.",
          "Gli operatori restringono la ricerca: tag:progetto, path:Archivio/, prop:stato=bozza, task:todo o task:done, has:link, has:image… Un meno davanti esclude. A campo vuoto compare l’elenco degli operatori, e un clic ne inserisce uno.",
          "Sostituisci (Ctrl+Maiusc+H): scrivi cosa cercare e cosa mettere al suo posto, controlla l’anteprima nota per nota e togli la spunta a quelle da lasciare stare. Doku sostituisce solo parole intere, non tocca front matter e link (per rinominare una nota c’è Rinomina o sposta…, che aggiorna i link) e prima tiene una copia dei file in .doku/history.",
          "Note e ricerca richiedono un vault aperto; i comandi funzionano sempre. Ricerca e palette si possono disattivare in Preferenze → Funzioni in anteprima.",
        ],
        items: [
          { keys: "Ctrl/Cmd + K", action: "Palette dei comandi" },
          { keys: "Ctrl/Cmd + O", action: "Apri una nota per nome" },
          { keys: "Ctrl/Cmd + Maiusc + F", action: "Cerca nel vault" },
          { keys: "Ctrl/Cmd + Maiusc + H", action: "Sostituisci nel vault" },
          { keys: "Tab / Maiusc + Tab", action: "Scheda successiva o precedente della palette" },
          { keys: "↑ ↓ / PagSu PagGiù", action: "Scorri le righe" },
          { keys: "Invio", action: "Apri o esegui la riga scelta" },
          { keys: "Esc", action: "Chiudi la palette" },
        ],
      },
      properties: {
        title: "Proprietà, tag e namespace",
        summary: "Metadati tipizzati, senza toccare lo YAML.",
        intro: "Il pannello Proprietà, a destra, mostra il front matter della nota del vault aperta come righe di nomi e valori, ognuna con un editor adatto al suo tipo. Doku riscrive solo la riga che cambi: ordine, commenti e formattazione del resto restano come li hai scritti.",
        bullets: [
          "Tipi: testo, numero, casella, data, data e ora, elenco, link ed elenco di link. Doku ricava il tipo di ogni proprietà da tutto il vault e suggerisce i nomi e i valori già in uso.",
          "Aggiungi proprietà crea il front matter se la nota non ce l’ha. Il cestino rimuove una proprietà, e Ctrl+Z annulla ogni modifica, come nell’editor.",
          "Proprietà di blocco: metti il cursore in un blocco per vedere e modificare le sue righe chiave:: valore, come le scrive Logseq. In anteprima compaiono come una riga compatta sotto il blocco.",
          "#tag nel testo e tags: nel front matter sono lo stesso tag. #area/sotto è figlio di #area: la sezione Tag del vault mostra l’albero con il numero di note, e cercare tag:area include i figli.",
          "Fai clic su un tag, nell’albero o su un chip dell’anteprima, per aprirne la pagina: tutte le note e i blocchi con quel tag, senza creare file. Esc la chiude.",
          "Namespace: una nota in Progetto/Cliente/ mostra le cartelle sopra di lei e le note nella cartella con il suo nome. Uno schema facoltativo in .doku/config.json fissa tipi e valori ammessi; un valore che non va bene riceve un’icona di avviso. Proprietà e tag si possono disattivare in Preferenze → Funzioni in anteprima.",
        ],
      },
      manual: {
        title: 'Manuale Markdown',
        summary: 'Guida completa in italiano firmata Lorenzo DM.',
        intro:
          'Questa guida integrata riprende il manuale essenziale Markdown fornito per Doku e viene presentata nel prodotto come testo editoriale di Lorenzo DM.',
        bullets: [
          'Copre sintassi di base ed estesa in italiano, con esempi pensati per chi scrive anche in semplici editor di testo.',
          'Ogni blocco è pensato per essere copiato, provato nel foglio e verificato subito nell’anteprima di Doku.',
          'Quando una funzione Markdown non è supportata ovunque, il manuale lo segnala in modo esplicito.',
        ],
        snippetLabel: 'Manuale completo',
        snippet: `# Manuale Markdown

Versione: 20201226  
Di Lorenzo DM

Questa scheda essenziale nasce dal materiale di riferimento di [Markdown Guide](https://www.markdownguide.org) ed è stata adattata per l'uso pratico dentro Doku.

## Sommario

### Fondamenti

1. [Sintassi di base](#sintassi-di-base)
2. [Titoli](#titoli)
3. [Grassetto](#grassetto)
4. [Corsivo](#corsivo)
5. [Blocco di citazione](#blocco-di-citazione)
6. [Liste](#liste)
7. [Codice](#codice)
8. [Linea di separazione](#linea-di-separazione)
9. [Link](#link)
10. [Immagini](#immagini)

### Estensioni utili

1. [Sintassi estesa](#sintassi-estesa)
2. [Note a pie' di pagina](#note-a-pie-di-pagina)
3. [Tabelle](#tabelle)
4. [Apice e pedice](#apice-e-pedice)
5. [Blocchi di codice](#blocchi-di-codice)
6. [ID e link alle intestazioni](#id-e-link-alle-intestazioni)
7. [Testo evidenziato](#testo-evidenziato)
8. [Caratteri speciali](#caratteri-speciali)

## Sintassi di base

Questi sono gli elementi definiti dal Markdown originale di John Gruber. Sono quelli che quasi ogni applicazione supporta.

## Titoli

Lascia sempre uno spazio tra \`#\` e il testo.

\`\`\`md
# Titolo 1
## Titolo 2
### Titolo 3
#### Titolo 4
##### Titolo 5
###### Titolo 6
\`\`\`

## Grassetto

\`\`\`md
**testo in grassetto**
\`\`\`

Risultato: **testo in grassetto**

## Corsivo

\`\`\`md
_testo in corsivo_
*testo in corsivo*
\`\`\`

Risultato: _testo in corsivo_ oppure *testo in corsivo*

Combinazioni utili:

\`\`\`md
_testo **parzialmente** enfatizzato_
**_testo molto enfatizzato_**
\`\`\`

## Blocco di citazione

\`\`\`md
> Primo capoverso.
>
> Secondo capoverso.
\`\`\`

> Primo capoverso.
>
> Secondo capoverso.

## Liste

### Lista numerata

\`\`\`md
1. Primo elemento
2. Secondo elemento
    1. Primo sotto-elemento
    2. Altro sotto-elemento
3. Terzo elemento
\`\`\`

### Lista non numerata

\`\`\`md
- Primo elemento
- Secondo elemento
    - Sotto-elemento
    - Altro sotto-elemento
- Terzo elemento
\`\`\`

## Codice

Per codice inline usa il backtick grave.

\`\`\`md
\`codice\`
\`\`\`

Risultato: \`codice\`

## Linea di separazione

\`\`\`md
***
\`\`\`

***

Ricorda di lasciare una riga vuota dopo la linea.

## Link

\`\`\`md
[Liber Liber](https://www.liberliber.it)
<https://www.liberliber.it>
\`\`\`

## Immagini

\`\`\`md
![testo descrittivo](immagini/image.jpg)
_questa è la didascalia_
\`\`\`

Oppure un'immagine in rete:

\`\`\`md
![Liber Liber](https://www.liberliber.it/online/wp-content/uploads/2017/03/logo_liberliber.png)
*Questo è il logo di Liber Liber*
\`\`\`

## Sintassi estesa

Molte applicazioni moderne supportano caratteristiche aggiuntive oltre al Markdown di base.

## Note a pie' di pagina

\`\`\`md
Qui abbiamo il riferimento a una nota[^1].

[^1]: E questa è la nota.
\`\`\`

## Tabelle

\`\`\`md
| sinistra | centro | destra |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |
\`\`\`

| sinistra | centro | destra |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |

## Apice e pedice

\`\`\`md
X^2^
H~2~O
\`\`\`

Risultato atteso in renderer compatibili: X^2^ e H~2~O

## Blocchi di codice

\`\`\`\`md
\`\`\`
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}
\`\`\`
\`\`\`\`

## ID e link alle intestazioni

\`\`\`md
#### Titolo di esempio {#un-titolo}
[Vai al titolo](#un-titolo)
[Vai a un titolo normale](#titolo-cliccabile)
\`\`\`

## Testo evidenziato

\`\`\`md
==Questo è un testo evidenziato==
\`\`\`

## Caratteri speciali

Quando serve, precedi i simboli con un backslash:

\`\`\`md
\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\< \\> \\# \\+ \\. \\! \\|
\`\`\`

## Nota finale

Non tutte le estensioni sono supportate da ogni convertitore, ma questa scheda copre le forme più utili nel lavoro editoriale quotidiano dentro Doku.`,
      },
    },
  },
};
