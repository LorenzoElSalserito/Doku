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
    editorTitle: 'L’editor arriva nel prossimo sprint',
    editorBody:
      'Questa shell definisce proporzioni, transizioni e calma necessarie per il vero workspace Markdown.',
    editorHint: 'Prossimo sprint: Monaco, apri/salva e prima pagina modificabile.',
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
          label: 'Cronologia e cestino',
          description: 'Cronologia locale delle versioni con differenze, ripristino e cestino.',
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
