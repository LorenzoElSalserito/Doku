import type { Dictionary } from '../keys.js';

export const fr: Dictionary = {
  app: {
    name: 'Doku',
    loading: 'Ouverture de l’espace de travail…',
    errorTitle: 'Quelque chose a mal tourné.',
    unknownError: 'Erreur inconnue',
    skipToEditor: 'Aller directement à l’éditeur',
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
    light: 'Clair',
    lightDescription: 'Warm Ivory — ton éditorial diurne avec accent azur',
    dark: 'Sombre',
    darkDescription: 'Deep Slate — ton tamisé avec accent azur',
    custom: 'Personnalisé',
    customDescription: 'Une palette éditoriale définie par vous',
    system: 'Système',
    systemDescription: 'Suit les préférences du système',
  },
  wizard: {
    eyebrow: 'Bienvenue dans Doku',
    steps: {
      language: 'Langue',
      theme: 'Thème',
      font: 'Police',
      confirm: 'Prêt',
    },
    language: {
      title: 'Choisissez votre langue',
      subtitle: 'Doku s’adressera à vous dans la langue de votre choix. Vous pouvez la modifier à tout moment.',
    },
    theme: {
      title: 'Choisissez l’atmosphère',
      subtitle: 'Deux identités éditoriales à égalité. L’aperçu se met à jour en direct.',
      previewHeading: 'Une page qui mérite du soin',
      previewBody:
        'Doku place la page au cœur de votre métier. Chaque surface, chaque espace, chaque détail typographique est pensé pour que les mots restent au premier plan.',
    },
    font: {
      title: 'Choisissez votre police d’écriture',
      subtitle:
        'Choisissez la typographie utilisée par Doku pour l’interface, l’éditeur, l’aperçu et l’export PDF.',
      previewLabel: 'Aperçu',
      sampleText:
        'Un paragraphe clair rend les longues notes plus faciles à lire, modifier et exporter.',
    },
    confirm: {
      title: 'Tout est prêt — ouvrez votre studio',
      subtitle: 'Vos préférences sont enregistrées sur cet appareil.',
      languageLabel: 'Langue',
      themeLabel: 'Thème',
      fontLabel: 'Police',
      nextSteps:
        'Après l’assistant, vous arrivez directement sur la page. Vous pouvez modifier ces choix à tout moment dans les Préférences.',
    },
    actions: {
      back: 'Retour',
      next: 'Continuer',
      finish: 'Entrer dans Doku',
    },
  },
  workspace: {
    breadcrumbHome: 'Accueil',
    breadcrumbWorkspace: 'Workspace',
    untitledDocument: 'Document sans titre',
    statusLocal: 'Local-first',
    statusReady: 'Shell prête',
    documentTitleLabel: 'Titre du document',
    documentTitlePlaceholder: 'Titre du document',
    leftPanelLabel: 'Panneau gauche',
    rightPanelLabel: 'Panneau droit',
    guide: 'Guide',
    export: 'Exporter',
    settings: 'Préférences',
    info: 'À propos',
    fileMenu: {
      trigger: 'Fichier',
      newDocument: 'Nouveau document',
      openFile: 'Ouvrir un fichier…',
      recentHeading: 'Récents',
      recentEmpty: 'Aucun document récent',
      openVault: 'Ouvrir un coffre…',
      closeVault: 'Fermer le coffre',
      recentVaultsHeading: 'Coffres récents',
    },
    tabs: {
      label: 'Documents ouverts',
      close: 'Fermer le document',
      closeDirtyConfirm: 'Ce document contient des modifications non enregistrées. Le fermer quand même ?',
      closeDirtyTitle: 'Fermer sans enregistrer ?',
      closeDirtyAction: 'Fermer sans enregistrer',
      closeDirtyCancel: 'Continuer à modifier',
      missingDocumentFile: 'Le fichier n’est plus disponible sur le disque.',
      reopenFromDisk: 'Rouvrir depuis le disque',
      scrollPrev: 'Faire défiler les onglets vers la gauche',
      scrollNext: 'Faire défiler les onglets vers la droite',
    },
    quickActions: {
      toggleShow: 'Afficher les actions rapides',
      toggleHide: 'Masquer les actions rapides',
      barLabel: 'Actions rapides Markdown',
      tableButton: 'Tableau',
      tableRows: 'Lignes',
      tableColumns: 'Colonnes',
      tableInsert: 'Insérer le tableau',
      h1: 'H1',
      h2: 'H2',
      bold: 'Gras',
      italic: 'Italique',
      link: 'Lien',
      image: 'Image',
      bulletList: 'Puces',
      orderedList: 'Numérotée',
      checklist: 'Checklist',
      quote: 'Citation',
      inlineCode: 'Code inline',
      codeBlock: 'Bloc code',
      inlineFormula: 'Formule inline',
      formulaBlock: 'Bloc formule',
      divider: 'Séparateur',
      mermaidDiagram: 'Diagramme',
      markmapMindmap: 'Carte mentale',
      chartBlock: 'Graphique',
    },
    immersive: {
      enter: 'Mode immersif',
      exit: 'Quitter le mode immersif',
    },
    contentColors: {
      button: 'Couleurs',
      title: 'Couleurs du contenu',
      link: 'Liens',
      heading: 'Titres',
      code: 'Blocs de code',
      quote: 'Citations',
      tableHeader: 'En-tête des tableaux',
      tableText: 'Texte des tableaux',
      math: 'Formules',
      readable: 'Valent aussi pour le PDF Web/impression. Si une couleur est peu lisible sur la page, Doku l’éclaircit ou l’assombrit.',
      reset: 'Réinitialiser',
    },
    previewZoom: {
      label: 'Zoom de l’aperçu',
      zoomIn: 'Agrandir',
      zoomOut: 'Réduire',
      reset: 'Réinitialiser le zoom',
      fitWidth: 'Ajuster à la largeur',
      fitPage: 'Ajuster à la hauteur',
    },
    previewInvert: {
      invert: 'Inverser les couleurs de l’aperçu',
      restore: 'Rétablir les couleurs de l’aperçu',
    },
    visualBlocks: {
      loading: 'Chargement du bloc visuel…',
      fallback: 'Bloc visuel',
      errorTitle: 'Bloc visuel invalide',
      footnoteBack: 'Revenir à l’appel de note',
      mermaidLabel: 'Diagramme Mermaid',
      markmapLabel: 'Carte mentale Markmap',
      chartLabel: 'Graphique Recharts',
    },
    workspaceExplorer: {
      title: 'Workspace',
      body: 'Les fichiers du dossier courant restent proches pour que vous puissiez avancer dans le projet sans quitter la page.',
      empty: 'Aucun fichier visible dans ce dossier pour le moment.',
      unreadable: 'Ce dossier n’a pas pu être lu. Vérifiez qu’il existe toujours et que vous pouvez l’ouvrir.',
      draftHint: 'Enregistrez ce brouillon pour transformer le panneau gauche en véritable explorateur de workspace.',
      openFolder: 'Dossier courant',
      newFile: 'Nouveau fichier',
      newFolder: 'Nouveau dossier',
      newFilePrompt: 'Nom du nouveau fichier Markdown',
      newFolderPrompt: 'Nom du nouveau dossier',
      createFileError: 'Impossible de créer le fichier. Vérifiez le nom puis réessayez.',
      createFolderError: 'Impossible de créer le dossier. Vérifiez le nom puis réessayez.',
      openCreatedError: 'Le fichier a été créé, mais n’a pas pu être ouvert. Ouvrez-le depuis la liste du dossier.',
      cancel: "Annuler",
      create: "Créer",
      directory: 'Dossier',
      markdown: 'Fichier Markdown',
      asset: 'Asset',
      other: 'Fichier',
    },
    inspector: { label: 'Inspecteur', document: 'Document' },
    moreActions: 'Plus',
    projectPanelTitle: 'Votre second esprit',
    projectPanelBody:
      'Ce côté accueillera navigation, sections récentes et contexte du projet. Pour l’instant il pose le rythme, la hiérarchie et la respiration.',
    projectPanelMeta: 'La largeur du panneau est déjà conservée entre les sessions.',
    outlineTitle: 'Placeholder de structure',
    outlineBody: 'Titres, structure et accès rapides sont disponibles ici pour parcourir le contenu sans perdre le contexte.',
    notesTitle: 'Placeholder de contexte',
    notesBody: 'Notes, métadonnées et contexte éditorial peuvent vivre ici sans voler l’attention de la page.',
    previewTitle: 'Placeholder de preview',
    previewBody: 'Exports, vérifications de style et aides de lecture arriveront ici progressivement.',
    editorEyebrow: 'Zone d’écriture',
    editorBody:
      'Cette shell fixe les proportions, les transitions et le calme nécessaires au vrai workspace Markdown.',
    editorLoading: 'Préparation de la page…',
    editorErrorTitle: 'Impossible de charger le document',
    editorErrorBody: 'Vérifiez le chemin du fichier ou rouvrez-le depuis le launcher.',
    outsideEditKept: 'Cette note a aussi changé hors de l’éditeur, sur les mêmes lignes. Votre texte est resté ; l’autre version est dans l’historique de la note.',
    outsideEditReplaced: 'Ce fichier a aussi changé hors de l’éditeur. Votre version est restée et a remplacé l’autre.',
    leaveUnsavedTitle: 'Fermer sans enregistrer ?',
    leaveUnsavedMessage:
      'Certaines modifications n’ont pas pu être enregistrées. Vérifiez que le dossier est disponible et que vous pouvez y écrire. Si vous fermez Doku maintenant, ces modifications seront perdues.',
    leaveUnsavedConfirm: 'Fermer sans enregistrer',
    leaveUnsavedCancel: 'Garder Doku ouvert',
    missingDocumentNotice:
      'Le document sélectionné n’est plus disponible. Doku a gardé l’onglet ouvert et supprimé l’entrée obsolète des récents.',
    save: 'Enregistrer',
    saveAs: 'Enregistrer sous',
    writeMode: 'Écrire',
    previewMode: 'Aperçu',
    splitMode: 'Split',
    previewEyebrow: 'Aperçu',
    previewEmpty: 'Commencez à écrire et l’aperçu éditorial apparaîtra ici.',
    imageDropzoneEyebrow: 'Déposer une image',
    imageDropzoneTitle: 'Déposez l’image pour l’importer dans ce document.',
    imageImportSuccess: 'Image ajoutée : {{fileName}}',
    imageImportSaveFirst: 'Enregistrez le document avant d’importer des images.',
    imageImportUnsupported: 'Ce format d’image n’est pas pris en charge.',
    imageImportMissingSource: 'L’image sélectionnée n’est plus disponible.',
    imageImportAllocationFailed: 'Doku n’a pas pu réserver un chemin local propre pour l’image.',
    savedStatus: 'Enregistré',
    dirtyStatus: 'Modifications non enregistrées',
    savingStatus: 'Enregistrement…',
    errorStatus: 'Erreur d’enregistrement',
    savedAtLabel: 'Dernier enregistrement',
    autosaveLabel: 'Autosave actif',
    draftLabel: 'Brouillon',
    fileLabel: 'Fichier Markdown',
    wordCountLabel: 'Mots',
    charCountLabel: 'Caractères',
    recentDocumentsTitle: 'Documents récents',
    recentDocumentsBody: 'Revenez rapidement aux pages touchées le plus récemment.',
    sessionBody: 'Un aperçu rapide de l’enregistrement, de la vue active et de l’état local du document.',
    sessionUpdatedLabel: 'Mis à jour',
    sessionViewModeLabel: 'Vue',
    sessionStorageLabel: 'Stockage',
    sessionStorageDraft: 'Brouillon local',
    sessionStorageFile: 'Fichier lié',
    untitledPlaceholderBody: 'Une page blanche, prête pour la première ligne.',
    leftPanelToggleCollapse: 'Réduire le panneau gauche',
    leftPanelToggleExpand: 'Ouvrir le panneau gauche',
    rightPanelToggleCollapse: 'Réduire le panneau droit',
    rightPanelToggleExpand: 'Ouvrir le panneau droit',
    resizeLeftPanel: 'Redimensionner le panneau gauche',
    resizeRightPanel: 'Redimensionner le panneau droit',
  },
  settings: {
    sections: {
      navLabel: 'Sections des préférences',
      general: 'Général',
      appearance: 'Apparence',
      files: 'Fichiers',
      advanced: 'Avancé',
    },
    title: 'Préférences',
    subtitle: 'Tout reste sur cet appareil.',
    languageLabel: 'Langue',
    languageHint: 'Appliqué immédiatement, aucun redémarrage nécessaire.',
    themeLabel: 'Thème',
    themeHint: 'Clair, sombre ou aligné sur le système.',
    zoomLabel: 'Zoom de l’app',
    zoomHint: 'Agrandit toute l’interface sans changer la police Doku sélectionnée.',
    restartNotice: 'Redémarrez Doku pour appliquer proprement les changements visuels.',
    fontLabel: 'Typographie',
    fontHint: 'Toutes les polices sont incluses dans Doku et fonctionnent hors ligne, regroupées par type.',
    fontLoading: 'Chargement des polices système…',
    fontDefault: 'Police Doku par défaut',
    fontLatexNotice: 'L’export PDF utilise la même police pour le texte ; le code reste à chasse fixe (JetBrains Mono si la police choisie ne l’est pas).',
    fontProfileLabel: 'Configuration des polices',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF et aperçu',
    fontMonoLabel: 'Code',
    fontAccessibilityLabel: 'Accessibilité',
    fontAccessibilityMode: 'Utiliser la police accessible dans l’interface et la zone d’écriture',
    fontProfiles: {
      professional: 'Professionnel',
      allPurpose: 'Polyvalent',
    },
    openDefaultApps: 'Ouvrir les préférences des apps par défaut',
    defaultAppLabel: 'App par défaut pour les fichiers .md',
    defaultAppsHint: 'Vous pouvez aussi définir Doku comme app par défaut pour les fichiers .md depuis les réglages système.',
    uninstallPreparationLabel: 'Préparation à la désinstallation',
    uninstallPreparationButton: 'Préparation à la désinstallation',
    uninstallPreparationWorking: 'Nettoyage en cours…',
    uninstallPreparationHint:
      'Supprime les préférences, sauvegardes automatiques, logs et données locales de Doku, puis ferme l’app. À utiliser avant la désinstallation.',
    uninstallPreparationConfirm:
      'Supprimer définitivement toutes les données utilisateur de Doku et fermer l’app ?',
    uninstallPreparationTitle: 'Supprimer toutes les données de Doku ?',
    uninstallPreparationAction: 'Supprimer et fermer',
    uninstallPreparationCancel: 'Annuler',
    vault: {
      title: 'Coffre',
      reopenLast: 'Rouvrir le dernier coffre au démarrage',
      reopenLastHint: 'Si le coffre n’est plus disponible, Doku s’ouvre quand même sur votre dernier document.',
    },
    previewFeatures: {
      title: 'Fonctions en avant-première',
      hint: 'Les fonctions de la v2. Celles qui sont terminées sont actives par défaut ; vous pouvez les désactiver à tout moment. Aucune ne modifie vos fichiers sans vous le demander.',
      flags: {
        vault: {
          label: 'Coffre',
          description: 'Ouvrir un dossier comme coffre avec un index local de toutes les notes.',
        },
        links: {
          label: 'Liens et rétroliens',
          description: '[[Wikiliens]], alias, rétroliens et renommage sûr.',
        },
        search: {
          label: 'Recherche et palette de commandes',
          description: 'Recherche plein texte avec opérateurs, sélecteur rapide et palette de commandes.',
        },
        properties: {
          label: 'Propriétés et tags',
          description: 'Front matter typé, tags et espaces de noms.',
        },
        outline: {
          label: 'Plan et blocs',
          description: 'Blocs façon Logseq avec identifiants, références et intégrations.',
        },
        journal: {
          label: 'Journal et tâches',
          description: 'Notes quotidiennes, marqueurs de tâches, dates planifiées et échéances, agenda.',
        },
        queries: {
          label: 'Requêtes et vues',
          description: 'Requêtes enregistrées en liste, tableau, kanban, calendrier et galerie.',
        },
        templates: {
          label: 'Modèles',
          description: 'Modèles, extraits et variables.',
        },
        graph: {
          label: 'Graphe',
          description: 'Graphe global et local des notes liées.',
        },
        cards: {
          label: 'Cartes mémoire',
          description: 'Cartes et textes à trous avec répétition espacée.',
        },
        canvas: {
          label: 'Canevas',
          description: 'Canevas infini enregistré au format JSON Canvas.',
        },
        pdf: {
          label: 'Lecteur PDF',
          description: 'Lire et annoter des PDF dans le coffre.',
        },
        history: {
          label: 'Historique et corbeille',
          description: 'Historique local des versions avec différences, restauration et corbeille.',
        },
        scripts: {
          label: 'Automatisations locales',
          description: 'Scripts locaux isolés avec une API restreinte.',
        },
        import: {
          label: 'Import et export',
          description: 'Import depuis Obsidian, Logseq et Notion ; PDF livre et site statique.',
        },
      },
    },
    customThemeOpen: 'Modifier le thème personnalisé',
    customThemeHint: 'Ajustez les tokens principaux de la palette et appliquez-les à Doku.',
    close: 'Terminé',
    customTheme: {
      title: 'Thème personnalisé',
      adjusted: 'Ajusté pour la lisibilité : {{ratio}}:1',
      subtitle: 'Créez votre propre palette éditoriale et appliquez-la sans redémarrer l’application.',
      reset: 'Réinitialiser',
      apply: 'Appliquer',
      close: 'Fermer',
      modeLabel: 'Base du thème',
      previewLabel: 'Aperçu',
      fields: {
        base: 'Base',
        surface: 'Surface',
        elevated: 'Elevated',
        accent: 'Accent',
        accentSoft: 'Accent soft',
        textPrimary: 'Texte principal',
        textSecondary: 'Texte secondaire',
        border: 'Bordure',
        focusRing: 'Focus ring',
      },
    },
  },
  defaultAppPrompt: {
    title: 'Définir Doku comme app par défaut pour les fichiers .md',
    subtitle: 'Doku ouvre seulement les préférences système. Rien ne sera modifié en silence.',
    openPreferences: 'Ouvrir les préférences système',
    notNow: 'Pas maintenant',
    dontAskAgain: 'Ne plus demander',
    linuxHint: 'Sous Linux, le chemin exact dépend de votre environnement de bureau.',
  },
  exportDialog: {
    title: 'Exporter en PDF',
    subtitle: 'Choisissez le profil PDF le plus adapté au document et générez-le en local.',
    profileLabel: 'Profil PDF',
    profiles: {
      lualatex: {
        label: 'Typographique',
        title: 'PDF typographique',
        description:
          'Plus éditorial et plus proche d’une page imprimée. Idéal quand la hiérarchie, le rythme serif et le ton livre comptent.',
      },
      weasy: {
        label: 'Web/impression',
        title: 'PDF style web',
        description:
          'Plus proche de HTML et du print CSS. Utile pour une page plus moderne, proche du navigateur.',
      },
    },
    documentLabel: 'Document',
    outputLabel: 'Chemin de sortie',
    outputHint: 'Doku prépare le PDF et l’enregistre à l’emplacement choisi.',
    confirm: 'Exporter le PDF',
    exporting: 'Export en cours…',
    close: 'Fermer',
    successTitle: 'Export terminé',
    successBody: 'Le PDF a été généré avec succès à cet emplacement.',
    errorTitle: 'Échec de l’export',
    errorGeneric: 'L’export PDF a échoué avant la génération du fichier.',
    errorGlibc:
      'L’export PDF nécessite une bibliothèque C plus récente que celle de ce système Linux : glibc {{required}} ou ultérieure, alors que ce système a la {{system}}. Mettez à jour le système ou utilisez Doku sur une version de Linux plus récente.',
    resultEngineLabel: 'Profil utilisé',
    capturing: 'Rendu des diagrammes et graphiques pour le PDF…',
    visualNote: 'Les diagrammes Mermaid, les cartes Markmap et les graphiques sont intégrés en images, exactement comme l’aperçu les affiche.',
    a4Note: 'Feuille A4, marges de reliure en miroir, numéros de page : le PDF reflète la page de l’aperçu.',
  },
  vault: {
    empty: {
      title: 'Aucun coffre ouvert',
      body: 'Ouvrez un dossier pour relier, rechercher et retrouver vos notes. Vous pouvez continuer à écrire des documents isolés comme toujours.',
      action: 'Ouvrir un coffre…',
      moreRecent: 'D’autres dans le menu Fichier',
    },
    counts: {
      label: 'Contenu du coffre',
      notes: 'Notes',
      tags: 'Tags',
      openTasks: 'Tâches ouvertes',
      warnings: 'Notes avec avertissements',
      warningsHint: 'Front matter non valide : ces notes sont indexées, mais leurs propriétés sont à vérifier.',
    },
    sections: {
      files: 'Fichiers',
    },
    index: {
      opening: 'Ouverture du coffre…',
      indexing: 'Indexation · {{indexed}} sur {{total}} notes',
      indexingUnknown: 'Indexation…',
      reconciling: 'Mise à jour de l’index…',
      ready: 'Index à jour',
      readyAnnouncement: 'Index prêt. Notes : {{count}}',
    },
    errors: {
      title: 'Impossible de lire le coffre',
      'not-found': 'Le coffre « {{name}} » n’est plus disponible à cet emplacement.',
      'not-a-directory': 'Cet élément n’est pas un dossier. Choisissez un dossier à utiliser comme coffre.',
      'permission-denied': 'Doku n’a pas l’autorisation de lire ce dossier.',
      'index-failed': 'Un problème est survenu pendant l’indexation. Vos notes n’ont pas été modifiées.',
      'outside-vault': 'Ce fichier se trouve hors du coffre ouvert.',
      'no-vault-open': 'Un problème est survenu pendant l’indexation. Vos notes n’ont pas été modifiées.',
      'already-exists': 'Un élément portant ce nom existe déjà.',
      'invalid-name': 'Ce nom ne peut pas être utilisé pour un fichier.',
      'invalid-request': 'Requête non valide.',
      'stale-content': 'La note a changé entre-temps : actualisez la liste et réessayez.',
      retry: 'Réessayer',
      removeRecent: 'Retirer des récents',
    },
    announce: {
      opened: 'Coffre « {{name}} » ouvert',
    },
    warnings: {
      open: "Afficher les notes avec avertissements ({{count}})",
      title: "Notes avec avertissements",
      body: "Leur front matter contient des lignes que Doku ne sait pas lire. Les notes restent indexées ; ouvrez-en une pour la corriger.",
      close: "Fermer",
      loading: "Chargement…",
      empty: "Aucune note n’a d’avertissement pour l’instant.",
      line: "ligne {{line}}",
      codes: {
        "frontmatter-malformed": "Front matter illisible",
        "frontmatter-unclosed": "Front matter non fermé",
      },
    },
  },
  info: {
    title: 'Doku',
    subtitle: 'Votre second esprit',
    versionLabel: 'Version',
    licenseLabel: 'Licence',
    local: 'Tout reste sur cet appareil.',
    support: {
      title: 'Soutenir Doku',
      body: 'Doku est gratuit, open source et ne vit que sur votre appareil. Un don le maintient ainsi et finance les prochaines fonctions.',
      cta: 'Soutenez-moi par un don',
      note: 'Page PayPal sécurisée, ouverte dans votre navigateur.',
    },
    reportBug: 'Signaler un bug',
    close: 'Fermer',
  },
  links: {
    pane: 'Références',
    linkedTitle: 'Références liées',
    unlinkedTitle: 'Références non liées',
    filterLabel: 'Filtrer les références',
    filterPlaceholder: 'Filtrer…',
    loading: 'Chargement des références…',
    emptyLinked: 'Aucune note ne renvoie ici pour l’instant.',
    emptyUnlinked: 'Aucune mention sans lien.',
    emptyFilter: 'Aucune référence ne correspond au filtre.',
    notInVault: 'Ouvrez une note du coffre pour voir qui la mentionne.',
    countLabel: '{{count}} références',
    countLabelOne: '{{count}} référence',
    openNote: 'Ouvrir « {{note}} »',
    link: 'Lier',
    linkConfirmTitle: 'Lier cette mention ?',
    linkConfirmBody: 'Dans « {{note}} », le texte « {{text}} » devient un lien vers « {{target}} ». Le texte visible ne change pas.',
    linkDone: 'Mention liée.',
    unsavedBlocked: 'Enregistrez d’abord vos modifications dans : {{titles}}.',
    rename: 'Renommer ou déplacer…',
    renameTitle: 'Renommer ou déplacer la note',
    renameSubtitle: 'Les liens des autres notes sont mis à jour.',
    nameLabel: 'Nom',
    folderLabel: 'Dossier',
    rootFolder: 'Dossier racine du coffre',
    filesHeading: 'Notes à mettre à jour',
    noFiles: 'Aucune autre note ne renvoie ici : seul le fichier change.',
    fileLinks: '{{count}} liens',
    fileLinksOne: "{{count}} lien",
    renameConfirm: 'Renommer et mettre à jour',
    cancel: 'Annuler',
    snapshotNote: 'Avant d’écrire, Doku garde une copie de chaque fichier dans .doku/history.',
    renameDone: 'Note renommée. Notes mises à jour : {{count}}.',
    planning: 'Recherche des liens à mettre à jour…',
    missingNote: 'Note inexistante : cliquez pour la créer',
    missingPicture: "Le coffre ne contient aucune image nommée {{name}}.",
    createConfirmTitle: 'Créer cette note ?',
    createConfirmBody: 'Doku crée « {{name}} » dans {{folder}}.',
    create: 'Créer',
    ambiguous: 'Plusieurs notes portent ce nom : {{list}}. Ajoutez le dossier au lien.',
    aliasOf: 'alias de {{title}}',
    blockRef: 'bloc',
    followHint: 'Ctrl+clic pour ouvrir',
    beside: {
      pane: "Note en regard",
      open: "Ouvrir dans un onglet",
      close: "Fermer",
      missing: "Cette note ou cette section n’est plus dans le coffre.",
    },
    blockReferences: {
      one: "1 référence à ce bloc",
      other: "{{count}} références à ce bloc",
      only: "Seulement les références à un bloc",
      all: "Tout afficher",
    },
  },
  properties: {
    pane: "Propriétés",
    noteSection: "Note",
    blockSection: "Bloc du curseur",
    namespaceSection: "Espace de noms",
    empty: "Cette note n’a pas encore de propriétés.",
    blockEmpty: "Ce bloc n’a pas de propriétés.",
    blockNone: "Placez le curseur dans un bloc pour voir ses propriétés.",
    blockUntitled: "Bloc sans texte",
    noDocument: "Ouvrez une note pour voir ses propriétés.",
    malformed: "Certaines lignes du front matter sont illisibles ; Doku les laisse telles quelles.",
    unclosed: "Le front matter s’ouvre avec --- mais ne se ferme jamais : fermez-le dans l’éditeur pour modifier les propriétés ici.",
    addProperty: "Ajouter une propriété",
    addToBlock: "Ajouter une propriété au bloc",
    keyLabel: "Nom de la propriété",
    keyPlaceholder: "Nom, par exemple statut",
    add: "Ajouter",
    cancel: "Annuler",
    remove: "Supprimer {{key}}",
    addItem: "Ajouter une valeur à {{key}}",
    addItemPlaceholder: "Ajouter…",
    removeItem: "Retirer {{value}}",
    openLink: "Ouvrir {{note}}",
    linkPlaceholder: "Nom de la note",
    emptyValue: "Vide",
    yes: "Oui",
    no: "Non",
    types: {
      text: "Texte",
      number: "Nombre",
      boolean: "Case à cocher",
      date: "Date",
      datetime: "Date et heure",
      list: "Liste",
      link: "Lien",
      linkList: "Liens",
    },
    mismatchType: "Type attendu : {{type}}. Cette valeur est d’un autre type.",
    mismatchValue: "Valeur non autorisée. Autorisées : {{values}}.",
    keyProblems: {
      empty: "Saisissez un nom.",
      invalid: "« {{key}} » ne peut pas servir de nom ici : commencez par une lettre ou un chiffre et évitez « : » et « # » (et les espaces pour les propriétés de bloc).",
      duplicate: "« {{key}} » existe déjà.",
    },
    schemaProblem: "Schéma des propriétés dans .doku/config.json : {{detail}}",
    schemaProblems: {
      "invalid-json": "le fichier n’est pas du JSON valide.",
      "invalid-shape": "« properties » doit être un objet de noms et de types.",
      "unknown-type": "« {{key}} » a un type inconnu, « {{type}} ».",
      "invalid-entry": "« {{key}} » demande un type et, le cas échéant, une liste de valeurs.",
    },
    namespaceLabel: "Où se trouve cette note",
    namespaceChildren: "Notes à l’intérieur",
  },
  tags: {
    section: "Tags",
    treeLabel: "Tags du coffre",
    empty: "Pas encore de tags : écrivez #tag dans une note ou tags: dans son front matter.",
    notesCount: "Notes : {{count}}",
    summary: "Notes : {{notes}} · blocs tagués : {{blocks}}",
    close: "Fermer la page du tag",
    children: "Dans ce tag",
    noteTagged: "Note entière",
    loading: "Chargement des notes…",
    pageEmpty: "Plus aucune note ne porte ce tag.",
    error: "Impossible de lire les notes de ce tag. Réessayez dans un instant.",
    openTag: "Notes avec le tag #{{tag}}",
    openAtLine: "ouvrir à la ligne {{line}}",
  },
  outline: {
    toggle: "Mode plan",
    bullet: "Cliquer pour zoomer dans le bloc · glisser pour le déplacer avec ses enfants",
    breadcrumb: "Chemin du bloc zoomé",
    wholeNote: "Note entière",
    looseText: "Une partie du texte est hors de la liste : elle reste telle quelle, mais ne se replie pas et ne se déplace pas comme un bloc.",
    convert: "Convertir en blocs",
    referenceCopied: "{{reference}} copié : collez-le dans n’importe quelle note pour afficher ce bloc.",
    referenceUnavailable: "Placez le curseur sur un élément de liste pour copier sa référence.",
  },
  slash: {
    tableColumn: "Colonne",
    items: {
      todo: "Tâche à faire",
      doing: "Tâche en cours",
      later: "Tâche pour plus tard",
      now: "Tâche pour maintenant",
      done: "Tâche faite",
      today: "Date du jour",
      tomorrow: "Date de demain",
      yesterday: "Date d’hier",
      time: "Heure actuelle",
      scheduled: "Date prévue",
      deadline: "Échéance",
      pageReference: "Lien vers une note",
      blockReference: "Référence à un bloc",
      pageEmbed: "Intégrer une note",
      blockEmbed: "Intégrer un bloc",
      table: "Tableau",
      query: "Requête",
      template: "Modèle",
      card: "Carte mémoire",
      cloze: "Texte à trous",
      quote: "Citation",
      code: "Bloc de code",
      note: "Encadré note",
      tip: "Encadré astuce",
      important: "Encadré important",
      warning: "Encadré avertissement",
      caution: "Encadré prudence",
    },
  },
  embeds: {
    from: "Depuis {{title}}",
    loop: "Cette intégration se contient elle-même : elle n’est affichée qu’une fois.",
    missing: "Contenu intégré introuvable : la note, le bloc ou le titre a peut-être été renommé ou supprimé.",
    loading: "Chargement du contenu intégré…",
    callouts: {
      note: "Note",
      tip: "Astuce",
      important: "Important",
      warning: "Avertissement",
      caution: "Prudence",
    },
  },
  journal: {
    section: "Journal",
    today: "Aujourd’hui",
    view: "Journal",
    agenda: "Agenda",
    close: "Fermer",
    calendar: "Calendrier",
    previousMonth: "Mois précédent",
    nextMonth: "Mois suivant",
    backToToday: "Revenir à aujourd’hui",
    hasNote: "note du jour",
    dueCount: "{{count}} à échéance",
    overdue: "en retard",
    dueOn: "À échéance le {{date}}",
    nothingDue: "Rien à échéance ce jour-là.",
    summary: "{{count}} notes du jour",
    summaryOne: "{{count}} note du jour",
    noToday: "Pas encore de note pour aujourd’hui.",
    createToday: "Écrire la note du jour",
    loadOlder: "Afficher les jours précédents",
    loading: "Chargement…",
    empty: "Pas encore de note du jour : Ctrl/Cmd+Maj+D ouvre celle d’aujourd’hui.",
    emptyDay: "Cette note est vide.",
    error: "Doku n’a pas pu lire ce jour.",
    dueTitle: "Échéances et planifiées",
    dueHint: "Tirées de toutes les notes du coffre ; rien n’est écrit dans ce fichier.",
    openNote: "Ouvrir {{title}}",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} tâches ouvertes",
    summaryOne: "{{count}} tâche ouverte",
    groupBy: "Regrouper par",
    groups: {
      none: "Date",
      note: "Note",
      tag: "Tag",
      priority: "Priorité",
    },
    buckets: {
      overdue: "En retard",
      today: "Aujourd’hui",
      upcoming: "7 prochains jours",
      later: "Plus tard",
      undated: "Sans date",
    },
    noTag: "Sans tag",
    noPriority: "Sans priorité",
    empty: "Aucune tâche ouverte. Écrivez TODO au début d’un bloc, ou appuyez sur Ctrl/Cmd+Entrée dans ce bloc.",
    loading: "Chargement des tâches…",
    error: "Doku n’a pas pu lire les tâches.",
    openAt: "Ouvrir {{title}} à la ligne {{line}}",
  },
  tasks: {
    markers: {
      TODO: "À faire",
      DOING: "En cours",
      LATER: "Plus tard",
      NOW: "Maintenant",
      WAITING: "En attente",
      "IN-PROGRESS": "En cours",
      DONE: "Faite",
      CANCELED: "Annulée",
      CANCELLED: "Annulée",
    },
    markDone: "Marquer comme faite : {{text}}",
    markOpen: "Marquer comme non faite : {{text}}",
    scheduled: "Planifiée",
    deadline: "Échéance",
    priority: "Priorité {{priority}}",
    stale: "La note a changé entre-temps, la tâche est donc restée telle quelle.",
    unsaved: "{{title}} contient des modifications non enregistrées : terminez la tâche dans la note ouverte.",
    failed: "Doku n’a pas pu modifier la tâche.",
    removeDate: "Retirer la date",
  },
  queries: {
    untitled: "Requête",
    count: "{{count}} résultats",
    countOne: "1 résultat",
    countLimited: "{{count}} sur {{total}} résultats",
    loading: "Exécution de la requête…",
    empty: "Rien ne correspond à cette requête.",
    failed: "Doku n’a pas pu exécuter cette requête.",
    openAsNote: "Ouvrir comme note",
    savedAs: "Enregistrée sous {{title}} dans le dossier Views.",
    views: {
      list: "Liste",
      table: "Tableau",
      kanban: "Kanban",
      calendar: "Calendrier",
      gallery: "Galerie",
    },
    fields: {
      title: "Titre",
      path: "Chemin",
      tags: "Tags",
      created: "Créée",
      modified: "Modifiée",
      text: "Bloc",
      task: "Tâche",
      priority: "Priorité",
      scheduled: "Planifiée",
      deadline: "Échéance",
    },
    noValue: "Sans valeur",
    yes: "Oui",
    no: "Non",
    compact: "Lignes compactes",
    sortBy: "Trier par {{field}}",
    resize: "Largeur de la colonne {{field}}",
    editCell: "{{field}} de {{title}}",
    openNote: "Ouvrir {{title}}",
    moveHint: "Faites glisser une carte vers une autre colonne, ou appuyez sur Alt+← ou Alt+→ sur elle.",
    movedTo: "Déplacée vers {{value}}.",
    month: "Mois",
    week: "Semaine",
    previous: "Précédent",
    next: "Suivant",
    today: "Aujourd’hui",
    openDay: "Ouvrir la note du {{date}}",
    more: "Autres : {{count}}",
    dayHint: "Faites glisser un élément vers un autre jour, ou appuyez sur Alt avec les flèches sur lui. Cliquez sur un jour pour ouvrir sa note.",
    advanced: "Les requêtes avancées (#+BEGIN_QUERY) ne sont pas prises en charge : la requête est affichée comme du code. Réécrivez-la en {{query …}} ou en bloc doku-query.",
    errorTitle: "Cette requête contient une erreur",
    errorAt: "Ligne {{line}}, colonne {{column}}",
    errors: {
      empty: "La requête est vide.",
      "too-long": "La requête est trop longue.",
      "too-deep": "La requête imbrique trop de parenthèses.",
      "unclosed-paren": "Une parenthèse n’est pas fermée.",
      "unexpected-close": "Il y a une parenthèse fermante de trop.",
      "unclosed-string": "Un guillemet n’est pas fermé.",
      "unclosed-link": "Un [[lien]] n’est pas fermé.",
      "unknown-filter": "Filtre inconnu : {{detail}}.",
      "missing-argument": "{{detail}} demande une valeur.",
      "bad-argument": "Valeur non autorisée ici : {{detail}}.",
      "bad-date": "Ce n’est pas une date : {{detail}}. Écrivez today, -7d, +2w ou 2026-10-01.",
      "unknown-key": "Clé inconnue : {{detail}}. Utilisez from, where, sort, group, view, columns, limit, title ou date.",
      "duplicate-key": "{{detail}} est écrit deux fois.",
      "bad-value": "Valeur non autorisée : {{detail}}.",
      "bad-line": "Écrivez « clé: valeur » ou un élément « - item » de liste : {{detail}}.",
      "bad-condition": "Écrivez une condition sous la forme « champ opérateur valeur » : {{detail}}.",
      "unknown-operator": "Opérateur inconnu : {{detail}}. Utilisez =, !=, <, <=, >, >=, contains, startswith, exists, between ou in.",
      "kanban-group": "Un kanban demande « group: » avec la propriété qui forme les colonnes.",
    },
    viewsTitle: "Vues",
    noViews: "Les notes faites d’une seule requête apparaissent ici.",
  },
  templates: {
    insertTitle: "Insérer un modèle",
    newTitle: "Nouvelle note depuis un modèle",
    search: "Chercher un modèle",
    name: "Nom de la note",
    namePlaceholder: "Réunion avec Acme",
    nameRequired: "Donne un nom à la nouvelle note.",
    inFolder: "Dossier : {{folder}}",
    root: "racine du coffre",
    untitled: "Sans titre",
    empty: "Pas encore de modèles. Les notes du dossier templates du coffre sont des modèles.",
    noMatch: "Aucun modèle ne correspond.",
    loading: "Chargement…",
    count: "{{count}} modèles",
    countOne: "1 modèle",
    preview: "Aperçu",
    previewEmpty: "Choisis un modèle pour le voir ici.",
    insert: "Insérer",
    create: "Créer la note",
    cancel: "Annuler",
    created: "{{title}} créée depuis {{template}}.",
    failed: "Doku n'a pas pu utiliser ce modèle.",
    exists: "Une note porte déjà ce nom ici.",
    invalidName: "Ce nom ne peut pas servir pour une note.",
    noEditor: "Ouvre une note dans l'éditeur pour insérer un modèle.",
    hint: "↑ ↓ pour choisir, Entrée pour valider, Échap pour fermer",
  },
  assistants: {
    title: "Assistants IA",
    description: "Autorisez un assistant de cet ordinateur, comme Claude ou Codex, à travailler avec un coffre via MCP. Doku ne partage rien tant que vous n’activez pas un coffre ici.",
    notice: "Ce qu’un assistant lit est envoyé à l’entreprise qui le gère.",
    empty: "Ouvrez d’abord un coffre : il apparaîtra ici.",
    accessLabel: "Accès à {{name}}",
    off: "Désactivé",
    read: "Lecture",
    write: "Lecture et écriture",
    readHint: "Il peut chercher et lire les notes, pas les modifier.",
    writeHint: "Il peut aussi créer des notes, ajouter du texte, définir des propriétés et terminer des tâches. Il ne peut ni supprimer ni renommer. Le texte précédent reste dans l’historique de la note.",
    connect: "Connecter un assistant",
    formatLabel: "Assistant",
    others: "Autres",
    formats: {
      claude: "Exécutez cette commande dans un terminal, une seule fois.",
      codex: "Ajoutez ces lignes à ~/.codex/config.toml.",
      json: "Pour Claude Desktop, Gemini CLI et d’autres assistants : ajoutez ceci à leur fichier de configuration MCP.",
    },
    configLabel: "Configuration à copier",
    copy: "Copier",
    copied: "Copié",
    unavailable: "Doku n’a pas pu préparer le serveur pour les assistants. Redémarrez Doku et réessayez.",
  },
  snippets: {
    title: "Extraits",
    description: "Des textes que vous insérez souvent. Chacun est une commande de la palette, avec un raccourci facultatif, et accepte les mêmes variables que les modèles.",
    empty: "Pas encore d'extraits.",
    add: "Ajouter un extrait",
    untitled: "Nouvel extrait",
    name: "Nom",
    namePlaceholder: "Signature",
    shortcut: "Raccourci",
    shortcutNone: "Aucun",
    shortcutRecord: "Appuie sur les touches…",
    shortcutClear: "Retirer le raccourci",
    body: "Texte",
    bodyHint: "Variables : {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{today}}, {{title}}, {{selection}}, {{cursor}}, {{prop:key}}, {{uuid}}",
    remove: "Supprimer {{name}}",
    conflict: "{{shortcut}} est déjà utilisé par {{command}}.",
    reserved: "{{shortcut}} reste réservé à l’édition du texte (copier, coller, annuler…) : choisissez-en un autre.",
    noEditor: "Ouvre une note dans l'éditeur pour insérer un extrait.",
  },
  cards: {
    title: "Cartes mémoire",
    section: "Cartes",
    review: "Réviser",
    reviewTag: "Réviser #{{tag}}",
    counts: "À réviser : {{due}} · nouvelles : {{new}} · toutes : {{total}}",
    tagCounts: "#{{tag}} : {{due}} à réviser sur {{total}}",
    none: "Pas encore de cartes : ajoutez #card à un bloc et écrivez la réponse dans les blocs en dessous.",
    nothingDue: "Rien à réviser aujourd’hui.",
    progress: "Carte {{current}} sur {{total}}",
    show: "Afficher la réponse",
    noBack: "Aucune réponse n’est écrite sous cette carte.",
    source: "De {{title}}",
    interval: "{{count}} j",
    intervalLabel: "Jours avant la prochaine révision : {{count}}",
    doneTitle: "Séance terminée",
    done: "Cartes révisées : {{count}}",
    doneGrades: "Oubliées {{again}} · difficiles {{hard}} · bien {{good}} · faciles {{easy}}",
    close: "Fermer",
    failed: "Impossible de charger les cartes.",
    saveFailed: "Impossible d’enregistrer la réponse.",
    unsaved: "« {{title}} » a des modifications non enregistrées : enregistrez-la pour garder la progression de cette carte, ou passez la carte.",
    stale: "Cette carte a changé dans sa note depuis le début de la révision. Passez-la, ou fermez la révision et ouvrez la note.",
    skip: "Passer",
    hidden: "réponse masquée",
    macro: "Cartes : {{due}} à réviser sur {{total}}",
    macroReview: "Réviser ces cartes",
    macroError: "Cartes : {{message}}",
    keys: "Espace affiche la réponse · 1 à 4 pour répondre",
    grades: {
      again: "Oubliée",
      hard: "Difficile",
      good: "Bien",
      easy: "Facile",
    },
  },
  history: {
    title: "Historique",
    heading: "Historique de {{title}}",
    close: "Fermer l'historique",
    loading: "Lecture de l'historique…",
    failed: "Impossible de lire l'historique de cette note.",
    versions: "Versions",
    commits: "Commits Git",
    noVersions: "Pas encore de version antérieure. Doku en garde une chaque fois que la note change.",
    versionAria: "Version du {{time}}, {{size}}",
    commitAria: "Commit du {{time}} par {{author}} : {{subject}}",
    left: "Cette version",
    right: "Maintenant",
    same: "Cette version est identique à la note actuelle.",
    summary: "Lignes modifiées : {{removed}} dans cette version, {{added}} maintenant",
    unchanged: "Afficher les lignes inchangées ({{count}})",
    restore: "Restaurer cette version",
    restoreTitle: "Restaurer la version du {{time}} ?",
    restoreMessage: "La note revient à ce texte. Ce qu'elle contient maintenant reste dans son historique.",
    restoreConfirm: "Restaurer",
    cancel: "Annuler",
    restored: "Version du {{time}} restaurée.",
    failedRestore: "Impossible de restaurer la version.",
    openAsNote: "Ouvrir comme nouvelle note",
    openedAsNote: "Version enregistrée sous {{name}}.",
    copyName: "{{title}} (version {{time}})",
    failedOpen: "Impossible d'enregistrer la version comme note.",
    noteUnsaved: "Enregistrez d'abord {{title}} : l'historique travaille sur la note enregistrée.",
    failedVersion: "Impossible de lire cette version.",
    autoCommitAsk: "Ce coffre demande un commit Git toutes les {{minutes}} minutes. Doku ne les fait qu'une fois autorisés sur cet ordinateur.",
    autoCommitAllow: "Autoriser sur cet ordinateur",
    autoCommitOn: "Doku fait un commit Git de ce coffre toutes les {{minutes}} minutes sur cet ordinateur.",
    autoCommitStop: "Arrêter les commits",
    autoCommitBlocked: "Ce coffre demande un commit Git toutes les {{minutes}} minutes, mais son dépôt exécute ses propres commandes de filtre ou garde ses données Git ailleurs : Doku ne fait donc pas de commits automatiques ici.",
    more: "Afficher plus de lignes ({{count}})",
  },
  trash: {
    title: "Corbeille",
    empty: "La corbeille est vide. Les notes supprimées attendent ici jusqu'à ce que vous la vidiez.",
    moveToTrash: "Mettre à la corbeille",
    moved: "{{name}} est dans la corbeille.",
    restoreAria: "Restaurer {{name}}",
    restored: "{{name}} est de retour.",
    restoredAs: "{{name}} est de retour sous {{path}} : sa place était prise.",
    deleteAria: "Supprimer {{name}} définitivement",
    deleteTitle: "Supprimer {{name}} définitivement ?",
    deleteMessage: "Il quitte le coffre et ne pourra pas être restauré.",
    emptyTrash: "Vider la corbeille",
    emptyTitle: "Vider la corbeille ?",
    emptyMessage: "Tout ce qui est dans la corbeille quitte le coffre et ne pourra pas être restauré.",
    deleteConfirm: "Supprimer",
    cancel: "Annuler",
    deletedAt: "Supprimé {{time}} de {{folder}}",
    root: "la racine du coffre",
    failed: "Impossible de mettre {{name}} à la corbeille.",
    failedRestore: "Impossible de restaurer {{name}}.",
    failedDelete: "La suppression de la corbeille a échoué.",
    unsaved: "Enregistrez d'abord {{title}}, puis mettez-le à la corbeille.",
  },
  book: {
    title: "Exporter un livre",
    subtitle: "Plusieurs notes dans un seul PDF : page de titre, table des matières et liens qui mènent d’un chapitre à l’autre.",
    sourceHeading: "Notes",
    modes: {
      pick: "Choisir",
      folder: "Dossier",
      query: "Requête",
      contents: "Note sommaire",
    },
    modeHints: {
      pick: "Cherchez dans le coffre et ajoutez les notes une à une.",
      folder: "Toutes les notes d’un dossier et de ses sous-dossiers, par chemin.",
      query: "Les notes trouvées par une requête, dans son ordre.",
      contents: "Les notes vers lesquelles pointe une note, dans l’ordre de ses liens.",
    },
    searchLabel: "Chercher des notes",
    searchPlaceholder: "Titre ou chemin",
    contentsLabel: "Note avec le sommaire",
    add: "Ajouter",
    addNamed: "Ajouter {{title}}",
    added: "Ajoutée",
    useLinks: "Ajouter ses liens",
    useLinksNamed: "Ajouter les notes vers lesquelles pointe {{title}}",
    moreMatches: "{{count}} de plus : affinez la recherche pour les voir.",
    noMatches: "Aucune note ne correspond.",
    loading: "Chargement des notes…",
    folderLabel: "Dossier",
    vaultRoot: "Tout le coffre",
    addFolder: "Ajouter les notes ({{count}})",
    queryLabel: "Requête, écrite comme dans un bloc doku-query",
    queryPlaceholder: "from: notes\nwhere:\n  - tags contains \"livre\"\nsort: [title asc]",
    runQuery: "Ajouter les résultats",
    queryEmpty: "La requête ne trouve aucune note.",
    linksEmpty: "Cette note ne pointe vers aucune autre note.",
    bookHeading: "Le livre",
    titleLabel: "Titre",
    subtitleLabel: "Sous-titre",
    authorLabel: "Auteur",
    optional: "facultatif",
    tocLabel: "Table des matières",
    tagIndexLabel: "Index des tags à la fin",
    chapters: "Chapitres : {{count}}",
    clear: "Tout retirer",
    empty: "Pas encore de chapitre. Ajoutez des notes depuis la liste de gauche.",
    reorderHint: "Faites glisser un chapitre pour le déplacer, ou sélectionnez-le et appuyez sur Alt avec les flèches.",
    moveUp: "Monter {{title}}",
    moveDown: "Descendre {{title}}",
    remove: "Retirer {{title}}",
    moved: "{{title}} est maintenant le chapitre {{position}}.",
    cancel: "Annuler",
    continue: "Continuer vers le PDF…",
    preparing: "Préparation des chapitres…",
    contentsTitle: "Table des matières",
    tagIndexTitle: "Index des tags",
    errors: {
      read: "Doku n’a pas pu lire « {{title}} ». Vérifiez que la note est toujours dans le coffre.",
      generic: "Un problème est survenu. Réessayez.",
    },
  },
  vaultExport: {
    title: "Exporter le coffre",
    subtitle: "Une copie de toutes les notes, en site web ou en fichiers Markdown. Le coffre lui-même ne change pas.",
    formatHeading: "Format",
    formats: {
      site: {
        name: "Site web",
        hint: "Des pages qui s’ouvrent dans n’importe quel navigateur, même hors ligne, avec les liens entre les notes, la liste des notes qui renvoient à chaque page et une recherche.",
      },
      markdown: {
        name: "Fichiers Markdown",
        hint: "Les notes en fichiers simples avec leurs pièces jointes, pour une autre app ou une archive.",
      },
    },
    siteTitleLabel: "Titre du site",
    linksHeading: "Liens entre les notes",
    linkStyles: {
      wiki: {
        name: "Wikiliens",
        hint: "[[Note]], comme les écrivent Doku et Obsidian.",
      },
      relative: {
        name: "Liens Markdown",
        hint: "[Note](Note.md), lus par toute app Markdown.",
      },
    },
    destinationHeading: "Dossier",
    destinationHint: "Un dossier nouveau ou vide, hors du coffre.",
    chooseFolder: "Choisir un dossier…",
    noFolder: "Aucun dossier choisi",
    cancel: "Annuler",
    close: "Fermer",
    export: "Exporter",
    showFolder: "Afficher le dossier",
    preparing: "Préparation des notes",
    writing: "Écriture des fichiers",
    progress: "{{done}} sur {{total}}",
    doneSite: "Site prêt : {{pages}} {{pages:page|pages}} et {{files}} {{files:fichier|fichiers}}.",
    doneMarkdown: "Export prêt : {{pages}} {{pages:note|notes}} et {{files}} {{files:autre fichier|autres fichiers}}.",
    site: {
      search: "Rechercher",
      searchPlaceholder: "Rechercher dans les notes",
      noResults: "Aucune note trouvée.",
      backlinks: "Citée dans",
      allNotes: "Toutes les notes",
      theme: "Thème sombre",
      vaultRoot: "Coffre",
      skipToContent: "Aller au contenu",
    },
    errors: {
      'no-vault': "Ouvrez d’abord un coffre.",
      'destination-not-empty': "Ce dossier n’est pas vide. Choisissez un dossier nouveau ou vide.",
      'destination-in-vault': "Ce dossier est dans le coffre. Choisissez-en un en dehors.",
      'write-failed': "Doku n’a pas pu écrire l’export. Vérifiez que le dossier est accessible en écriture.",
      busy: "Un autre export est en cours. Attendez qu’il se termine.",
      'runtime-missing': "Doku ne trouve pas les outils dont il a besoin pour écrire le site. Réinstallez Doku et réessayez.",
      empty: "Le coffre n’a aucune note à exporter.",
      read: "Doku n’a pas pu lire « {{title}} ». Vérifiez que la note est toujours dans le coffre.",
    },
  },
  importer: {
    title: "Importer des notes",
    stepLabel: "Étape {{step}} sur 3 : {{name}}",
    steps: {
      source: "Source",
      report: "Rapport",
      destination: "Destination",
    },
    sourceHeading: "D’où viennent les notes ?",
    kinds: {
      obsidian: {
        name: "Obsidian",
        hint: "Le dossier d’un coffre.",
        empty: "Choisissez le dossier du coffre.",
      },
      logseq: {
        name: "Logseq",
        hint: "Le dossier d’un graphe, avec ses pages et journaux.",
        empty: "Choisissez le dossier du graphe.",
      },
      notion: {
        name: "Notion",
        hint: "Une archive ZIP exportée en « Markdown & CSV ».",
        empty: "Choisissez l’archive exportée par Notion.",
      },
    },
    chooseFolder: "Choisir le dossier…",
    chooseArchive: "Choisir l’archive…",
    archiveFilter: "Archives ZIP",
    readOnly: "Doku ne fait que lire la source : rien n’y change.",
    reading: "Lecture…",
    next: "Suivant",
    back: "Retour",
    cancel: "Annuler",
    close: "Fermer",
    reportHeading: "Ce qui sera importé",
    summary: {
      notes: "Notes",
      attachments: "Autres fichiers",
      journals: "Notes du jour",
      databases: "Bases de données",
    },
    allClear: "Tout se convertit tel quel.",
    warningsTitle: "Converti, avec quelque chose à savoir",
    skippedTitle: "Non importé",
    issues: {
      renamed: "Noms changés pour fonctionner sur tous les systèmes : {{count}}",
      "org-not-supported": "Pages Org-mode, que Doku ne convertit pas : {{count}}",
      "whiteboard-not-supported": "Tableaux blancs Logseq, que Doku ne convertit pas : {{count}}",
      "advanced-query-kept": "Requêtes avancées gardées comme code, non exécutées : {{count}}",
      "inline-field-kept": "Notes avec des champs Dataview dans une ligne, gardés comme texte : {{count}}",
      "app-file-skipped": "Dossiers des réglages de l’app, laissés de côté : {{count}}",
      "link-not-found": "Liens vers des fichiers absents de la source : {{count}}",
      "row-without-page": "Lignes de base sans page, devenues des notes : {{count}}",
      unreadable: "Fichiers impossibles à lire : {{count}}",
      "link-skipped": "Liens vers d’autres dossiers, non suivis : {{count}}",
      "too-large": "Fichiers trop volumineux pour être importés : {{count}}",
    },
    issueDetail: "→ {{detail}}",
    moreIssues: "et {{count}} de plus",
    destinationHeading: "Où placer le nouveau coffre ?",
    destinationHint: "Choisissez un dossier nouveau ou vide. Doku y écrit les notes, puis vous pouvez l’ouvrir comme coffre.",
    chooseDestination: "Choisir le dossier…",
    noDestination: "Aucun dossier choisi.",
    importAction: "Importer",
    writing: "Importation",
    progress: "{{done}} fichiers écrits sur {{total}}",
    done: "Importation terminée : {{notes}} {{notes:note|notes}} et {{attachments}} {{attachments:autre fichier|autres fichiers}}.",
    openVault: "Ouvrir le coffre",
    bookmarksTitle: "Signets",
    errors: {
      "source-not-found": "La source est introuvable. Choisissez-la à nouveau.",
      "not-a-zip": "Ce fichier n’est pas une archive ZIP. Dans Notion, exportez en « Markdown & CSV » et choisissez le .zip obtenu.",
      "too-large": "La source est trop volumineuse pour être importée en une fois.",
      corrupt: "L’archive est endommagée. Exportez-la à nouveau.",
      "destination-not-empty": "Ce dossier n’est pas vide. Choisissez un dossier nouveau ou vide.",
      "destination-in-source": "Le nouveau coffre ne peut pas être dans la source, ni la source dans le coffre. Choisissez un autre dossier.",
      "write-failed": "Doku n’a pas pu y écrire les notes. Vérifiez l’espace libre et les droits du dossier.",
      busy: "Une autre importation est en cours. Attendez qu’elle se termine.",
    },
  },
  scripts: {
    title: "Scripts",
    intro: "Les scripts sont des fichiers .js du dossier .doku/scripts du coffre. Ils ne s’exécutent qu’une fois autorisés sur cet ordinateur, dans un bac à sable : ils lisent et écrivent des notes, jamais le réseau ni d’autres fichiers.",
    empty: "Ce coffre n’a pas encore de script. Ajoutez un fichier .js à son dossier .doku/scripts ; le Guide présente l’API et trois exemples.",
    guide: "Ouvrir le Guide",
    allowAria: "Autoriser {{script}} sur cet ordinateur",
    writes: "Écriture dans les notes",
    writesAsk: "Demander d’abord",
    writesAllow: "Sans demander",
    changedHint: "Son texte a changé depuis que vous l’avez autorisé : il ne s’exécute donc pas.",
    allowAgain: "Autoriser cette version",
    startAgain: "Relancer",
    limitHint: "16 scripts au plus s’exécutent en même temps : désactivez-en un pour autoriser celui-ci.",
    limitWaiting: "Autorisé, mais en attente : 16 scripts au plus s’exécutent en même temps. Désactivez-en un autre pour lancer celui-ci.",
    tooLargeHint: "Plus de 256 Ko : Doku ne l’exécute pas.",
    noDescription: "Pas de description.",
    commands: "Commandes : {{list}}",
    errorTimeout: "Il a duré plus de 2 secondes et a été arrêté.",
    errorMemory: "Il a utilisé plus de mémoire que permis et a été arrêté.",
    errorStopped: "Doku a arrêté les scripts après un problème. Désactivez puis réactivez un script pour le relancer.",
    errorOwn: "Erreur : {{message}}",
    activity: "Écritures récentes",
    activityEmpty: "Aucun script n’a encore écrit dans une note.",
    activityRow: "{{script}} a écrit {{note}}",
    close: "Fermer",
    notice: "{{script}} : {{text}}",
    failedNotice: "{{script}} a rencontré un problème : {{message}}",
    promptTitle: "{{script}} demande",
    promptOk: "OK",
    promptCancel: "Annuler",
    writeTitle: "Laisser un script écrire ?",
    writeMessage: "{{script}} veut modifier la note {{note}}.",
    createMessage: "{{script}} veut créer la note {{note}}.",
    writeAllow: "Autoriser",
    writeDeny: "Ne pas autoriser",
    commandCategory: "Scripts",
    listAria: "Scripts du coffre",
    status: { off: "Non autorisé", waiting: "En attente de l’index", running: "Actif", changed: "Modifié", failed: "Arrêté", 'too-large': "Trop volumineux" },
  },
  pdf: {
    fileLabel: "PDF",
    title: "PDF",
    opening: "Ouverture du PDF…",
    failed: "Impossible d'ouvrir ce PDF. Il est peut-être endommagé, protégé par un mot de passe ou plus grand que 200 Mo.",
    close: "Fermer le PDF",
    zoomIn: "Zoom avant",
    zoomOut: "Zoom arrière",
    fitWidth: "Ajuster à la largeur",
    zoomValue: "{{value}} %",
    page: "Page",
    pageOf: "sur {{count}}",
    previousPage: "Page précédente",
    nextPage: "Page suivante",
    searchLabel: "Rechercher dans le PDF",
    searchPrevious: "Résultat précédent",
    searchNext: "Résultat suivant",
    highlightMatch: "Surligner le résultat",
    found: "{{current}} sur {{count}}",
    notFound: "Aucun résultat pour « {{query}} »",
    invert: "Inverser les couleurs",
    sidebar: "Sommaire et surlignages",
    outline: "Sommaire",
    highlights: "Surlignages",
    noOutline: "Ce PDF n'a pas de sommaire.",
    noHighlights: "Aucun surlignage pour l'instant. Sélectionnez du texte et choisissez Surligner, ou dessinez une zone.",
    highlight: "Surligner",
    highlightArea: "Surligner une zone",
    color: "Couleur du surlignage",
    areaLabel: "Zone en page {{page}}",
    openBlock: "Ouvrir dans la note d'annotations",
    remove: "Retirer le surlignage",
    added: "Surlignage ajouté à {{note}}.",
    failedHighlight: "Impossible d'enregistrer le surlignage.",
    failedRemove: "Impossible de retirer le surlignage.",
    noteUnsaved: "Enregistrez d'abord {{title}} : certaines modifications ne sont pas encore enregistrées.",
    colorValue: "Couleur du surlignage : {{color}}",
    missing: "{{name}} n'est pas dans le coffre.",
    pageAria: "Page {{page}}",
    highlightAria: "Surlignage en page {{page}} : {{text}}",
    keys: "Sélectionnez du texte et appuyez sur H pour le surligner, ou trouvez du texte avec Ctrl+F et appuyez sur H pour surligner le résultat. Page préc. et Page suiv. tournent les pages, plus et moins changent le zoom, Échap quitte le mode zone ou ferme le PDF.",
    colors: { yellow: "Jaune", green: "Vert", blue: "Bleu", red: "Rouge", purple: "Violet" },
  },
  canvas: {
    newCanvas: "Nouveau tableau",
    newCanvasPrompt: "Nom du nouveau tableau",
    createError: "Impossible de créer le tableau.",
    fileLabel: "Tableau",
    label: "Tableau {{name}} : {{nodes}} {{nodes:carte|cartes}} et {{edges}} {{edges:liaison|liaisons}}.",
    keys: "Double-cliquez sur le tableau ou appuyez sur N pour ajouter une carte. Tab passe d'une carte à l'autre puis aux liens, les flèches déplacent celles sélectionnées et Maj avec les flèches redimensionne une carte, Entrée les modifie ou les ouvre, Suppr les retire. C relie les deux cartes sélectionnées. Plus et moins changent le zoom, 0 ajuste le tableau à la vue.",
    nodeRole: "carte",
    selectedCount: "{{count}} cartes sélectionnées",
    toolbar: "Outils du tableau",
    addText: "Ajouter une carte",
    addNote: "Ajouter une note",
    addLink: "Ajouter une page web",
    linkPrompt: "Adresse web",
    linkInvalid: "Écrivez une adresse web commençant par http:// ou https://.",
    add: "Ajouter",
    noteSearch: "Chercher une note",
    noNotes: "Aucune note trouvée.",
    group: "Grouper",
    color: "Couleur",
    align: "Aligner",
    toNote: "Transformer en note",
    untitledNote: "Sans titre",
    toNoteError: "Impossible de créer la note.",
    delete: "Supprimer",
    undo: "Annuler",
    redo: "Rétablir",
    zoomIn: "Zoom avant",
    zoomOut: "Zoom arrière",
    zoomLevel: "{{percent}} %",
    fit: "Ajuster à la vue",
    exportImage: "Enregistrer comme image",
    png: "Image PNG",
    svg: "Image SVG",
    exported: "Enregistrée dans {{path}}",
    exportFailed: "Impossible d'enregistrer l'image.",
    emptyTitle: "Un tableau vide",
    emptyBody: "Double-cliquez n'importe où pour ajouter une carte, ou faites glisser ici une note depuis le panneau du coffre.",
    emptyCard: "Carte vide",
    brokenTitle: "Impossible de lire ce tableau.",
    brokenBody: "Une copie du fichier a été conservée sous le nom {{name}} ; ce que vous ajoutez maintenant la remplace.",
    brokenReadOnly: "Aucune copie du fichier n'a pu être faite : il est affiché en lecture seule et laissé tel quel.",
    figureLabel: "Tableau {{name}}",
    connectSelected: "Relier les deux cartes sélectionnées",
    edgeName: "Lien de {{from}} à {{to}}",
    create: "Créer le tableau",
    cancel: "Annuler",
    textNode: "Carte",
    fileNode: "Note {{name}}",
    linkNode: "Page web {{url}}",
    groupNode: "Groupe {{label}}",
    untitledGroup: "Groupe",
    missingFile: "{{name}} n'est pas dans le coffre.",
    openNote: "Ouvrir {{name}}",
    openLink: "Ouvrir dans le navigateur",
    editText: "Texte de la carte",
    groupLabel: "Nom du groupe",
    edgeLabel: "Libellé de la liaison",
    connect: "Faites glisser vers une autre carte pour les relier",
    colors: { none: "Aucune couleur", '1': "Rouge", '2': "Orange", '3': "Jaune", '4': "Vert", '5': "Cyan", '6': "Violet" },
    aligns: { left: "Bords gauches", center: "Centres", right: "Bords droits", top: "Bords supérieurs", middle: "Milieux", bottom: "Bords inférieurs" },
  },
  graph: {
    title: "Graphe",
    open: "Graphe",
    close: "Fermer le graphe",
    summary: "Notes : {{notes}} · liens : {{links}}",
    laying: "Disposition du graphe…",
    failed: "Impossible de charger le graphe. Réessayez dans un instant.",
    empty: "Aucune note ne correspond à ces filtres.",
    emptyVault: "Ce coffre n’a encore aucune note : le graphe apparaît avec la première.",
    searchLabel: "Chercher dans le graphe",
    searchPlaceholder: "Chercher une note…",
    found: "Trouvées : {{count}} · Entrée ouvre la première",
    notFound: "Aucune note ne correspond à « {{query}} ».",
    folder: "Dossier",
    allFolders: "Tout le coffre",
    tag: "Tag",
    allTags: "Tous les tags",
    orphans: "Notes sans liens",
    journal: "Notes du jour",
    tagNodes: "Tags comme nœuds",
    colorBy: "Colorer par",
    byFolder: "Dossier",
    byTag: "Tag",
    zoomIn: "Zoom avant",
    zoomOut: "Zoom arrière",
    fit: "Ajuster à la vue",
    exportPng: "Enregistrer en PNG",
    exportSvg: "Enregistrer en SVG",
    exportMenu: "Enregistrer comme image",
    exported: "Graphe enregistré dans {{path}}.",
    exportFailed: "Impossible d’enregistrer le graphe.",
    canvasLabel: "Graphe de {{notes}} {{notes:note|notes}} et {{links}} {{links:lien|liens}}. Les flèches le déplacent, plus et moins zooment, 0 l’ajuste à la vue.",
    hover: "Rétroliens : {{backlinks}} · liens sortants : {{outlinks}}",
    hoverTag: "Notes : {{count}}",
    local: {
      pane: "Graphe",
      title: "Graphe local",
      depth: "Profondeur",
      noNote: "Ouvrez une note du coffre pour voir les notes autour.",
      alone: "Aucun lien vers ou depuis cette note pour l’instant.",
      openFull: "Ouvrir le graphe complet",
      summary: "Notes : {{notes}} · profondeur {{depth}}",
    },
  },
  commands: {
    categories: {
      search: 'Recherche',
      file: 'Fichier',
      tabs: 'Onglets',
      view: 'Affichage',
      insert: 'Insérer',
      vault: 'Coffre',
      app: 'Doku',
    },
    labels: {
      'search.commands': 'Palette de commandes',
      'search.notes': 'Aller à la note…',
      'search.text': 'Rechercher dans le coffre',
      'search.replace': 'Remplacer dans le coffre',
      'file.new': 'Nouveau document',
      'file.open': 'Ouvrir un fichier…',
      'file.save': 'Enregistrer',
      'file.saveAs': 'Enregistrer sous…',
      'file.export': 'Exporter en PDF…',
      'file.exportBook': "Exporter un livre…",
      'tabs.next': 'Onglet suivant',
      'tabs.previous': 'Onglet précédent',
      'tabs.close': 'Fermer l’onglet',
      'view.write': 'Vue Écriture',
      'view.split': 'Vue Partagée',
      'view.preview': 'Vue Aperçu',
      'view.leftPanel': 'Afficher ou masquer le panneau gauche',
      'view.rightPanel': 'Afficher ou masquer le panneau droit',
      'view.quickActions': 'Afficher ou masquer la barre de mise en forme',
      'view.immersive': 'Lecture immersive',
      'view.outline': "Activer ou désactiver le mode plan",
      'insert.cycleTask': "Faire avancer la tâche : à faire, en cours, faite",
      'vault.open': 'Ouvrir un coffre…',
      'vault.close': 'Fermer le coffre',
      'vault.rename': 'Renommer ou déplacer…',
      'vault.copyBlockReference': "Copier la référence au bloc",
      'vault.today': "Journal du jour",
      'vault.journal': "Journal",
      'insert.template': "Insérer un modèle",
      'vault.newFromTemplate': "Nouvelle note depuis un modèle",
      'vault.agenda': "Agenda",
      'vault.graph': "Graphe",
      'vault.reviewCards': "Réviser les cartes mémoire",
      'vault.newCanvas': "Nouveau tableau",
      'vault.history': "Historique de la note",
      'vault.trash': "Mettre la note à la corbeille",
      'vault.scripts': "Gérer les scripts…",
      'vault.import': "Importer des notes…",
      'vault.export': "Exporter le coffre…",
      'app.guide': 'Guide',
      'app.settings': 'Préférences',
      'app.about': 'À propos de Doku',
    },
  },
  palette: {
    title: 'Palette de commandes',
    modes: {
      commands: 'Commandes',
      notes: 'Notes',
      search: 'Rechercher',
    },
    placeholders: {
      commands: 'Tapez une commande…',
      notes: 'Aller à une note par titre ou alias…',
      search: 'Rechercher dans le coffre : mots, "phrases", tag:, path:…',
    },
    recent: 'Récentes',
    noResults: 'Aucun résultat.',
    noVault: 'Ouvrez un coffre pour trouver des notes et chercher dans leur texte.',
    openVault: 'Ouvrir un coffre…',
    indexing: 'Doku indexe le coffre : les résultats arrivent dans un instant.',
    tryAfterIndexing: 'Doku indexe encore le coffre : réessayez dans un instant.',
    exportWhileIndexing: 'Doku indexe encore le coffre. Exportez de nouveau dans un instant : il manquerait des liens et des contenus intégrés.',
    createNote: 'Créer la note « {{name}} »',
    notesCount: 'Notes : {{count}}',
    resultsCount: 'Notes : {{count}} · lignes : {{lines}}',
    moreLines: '+{{count}} dans cette note',
    line: 'Ligne {{line}}',
    keyboardHint: '↑ ↓ pour se déplacer · Entrée ouvre · Tab change de section · Échap ferme',
    operatorsTitle: 'Opérateurs de recherche',
    operators: [
      {
        syntax: '"phrase exacte"',
        description: 'les mots côte à côte, dans cet ordre',
      },
      {
        syntax: '-mot',
        description: 'les notes sans ce mot (aussi -"phrase")',
      },
      {
        syntax: 'tag:nom',
        description: 'les notes avec ce tag ou un tag imbriqué dessous',
      },
      {
        syntax: 'path:dossier',
        description: 'les notes dont le chemin contient ce texte',
      },
      {
        syntax: 'prop:clé=valeur',
        description: 'les notes avec cette valeur de propriété ; prop:clé pour toute valeur',
      },
      {
        syntax: 'task:todo',
        description: 'les notes avec des tâches ouvertes ; task:done pour les terminées',
      },
      {
        syntax: 'has:link',
        description: 'les notes avec des liens ; aussi has:image, has:tag, has:alias, has:task, has:canvas',
      },
    ],
    replace: {
      toggle: 'Remplacer',
      label: 'Remplacer par',
      placeholder: 'Nouveau texte',
      include: 'Inclure {{name}}',
      apply: 'Tout remplacer ({{count}})',
      confirmTitle: 'Remplacer dans le coffre ?',
      confirmBody: 'Nouveau texte : « {{text}} ». Occurrences : {{count}} · notes : {{files}}. Doku garde d’abord une copie de chaque note dans .doku/history.',
      confirm: 'Remplacer',
      cancel: 'Annuler',
      done: 'Terminé. Occurrences remplacées : {{count}} · notes mises à jour : {{files}}.',
      failed: 'Rien n’a été remplacé : {{error}}',
      nothing: 'Le remplacement porte sur les mots et les phrases recherchés : saisissez-en au moins un.',
    },
  },
  supportPrompt: {
    title: 'Doku vit grâce à celles et ceux qui l’utilisent',
    lead: 'Doku est gratuit et open source, sans publicité ni pistage : vos documents restent sur votre appareil.',
    body: 'Les corrections, les nouvelles fonctions et la maintenance sur Linux, Windows et macOS reposent sur les dons de ses utilisateurs. Si Doku vous est utile, c’est un bon moment pour donner un coup de main : même un petit montant compte.',
    signature: 'Merci, Lorenzo',
    tiersLabel: 'Choisissez votre don',
    suggested: 'Suggéré',
    effects: {
      5: 'Une soirée de corrections',
      10: 'Une nouvelle fonction plus proche',
      25: 'Un mois de maintenance sur trois systèmes',
      50: 'Un sprint de développement financé',
    },
    other: 'Autre montant',
    otherEffect: 'Choisissez la somme sur PayPal',
    donate: 'Donner {{amount}}',
    donateOther: 'Donner avec PayPal',
    later: 'Plus tard',
    note: 'PayPal s’ouvre dans le navigateur. Cet appel revient une fois par mois.',
    thanksTitle: 'Merci de tout cœur',
    thanksBody: 'PayPal s’est ouvert dans le navigateur. Votre soutien garde Doku libre et vivant.',
    close: 'Fermer',
  },
  fontCatalog: {
    categories: {
      sans: 'Sans empattement',
      serif: 'Avec empattement',
      monospace: 'Chasse fixe',
      accessibility: 'Accessibilité',
    },
    use: {
      'Inter': 'Interfaces modernes et apps de bureau',
      'Roboto': 'Texte d’interface polyvalent',
      'Open Sans': 'Apps professionnelles et documents',
      'IBM Plex Sans': 'Logiciels d’entreprise et textes produit',
      'Ubuntu': 'Notes de bureau au ton amical',
      'Source Sans 3': 'Documents longs et interfaces',
      'Work Sans': 'Titres à l’écran et interface',
      'Nunito': 'Notes informelles au ton doux',
      'Manrope': 'Interfaces minimalistes et tableaux de bord',
      'Source Serif 4': 'Rapports, manuels, PDF professionnels',
      'Merriweather': 'Pages imprimées et PDF lisibles',
      'Lora': 'Documents éditoriaux de lecture longue',
      'Libre Baskerville': 'PDF classiques et formels',
      'EB Garamond': 'Livres, essais, PDF classiques',
      'Crimson Pro': 'Fiction et manuscrits',
      'Playfair Display': 'Titres éditoriaux et couvertures',
      'JetBrains Mono': 'Code et données techniques',
      'Fira Code': 'Code avec ligatures',
      'Roboto Mono': 'Tableaux et code',
      'Source Code Pro': 'Code et documentation technique',
      'Inconsolata': 'Code compact et tableaux',
      'OpenDyslexic': 'Lecture facilitée pour la dyslexie',
      'Atkinson Hyperlegible': 'Haute lisibilité pour tous',
      'Lexend': 'Lecture fluide, moins de fatigue',
      'Noto Sans': 'Couverture universelle, toutes langues',
      'Montserrat': 'Titres géométriques et affiches',
      'Raleway': 'Titres élégants et couvertures',
      'Rubik': 'Interfaces arrondies et amicales',
      'Karla': 'Grotesque compacte pour notes',
      'Public Sans': 'Documents institutionnels neutres',
      'Outfit': 'Titres géométriques modernes',
      'DM Sans': 'Interface et texte épurés',
      'Figtree': 'Texte d’interface léger et amical',
      'Noto Serif': 'Serif universelle pour toutes langues',
      'Literata': 'Lecture longue et livres numériques',
      'Bitter': 'Slab serif pour lecture à l’écran',
      'Alegreya': 'Prose littéraire et essais',
      'Vollkorn': 'Texte classique et chaleureux',
      'Newsreader': 'Typographie éditoriale et presse',
      'Cormorant Garamond': 'Serif display pour couvertures',
      'Red Hat Mono': 'Code compact et lisible',
      'Atkinson Hyperlegible Next': 'Lisibilité maximale, plus de graisses',
    },
    preview: {
      sans: 'Écriture d’interface claire',
      serif: 'Prose éditoriale de lecture longue',
      monospace: 'Code, tableaux, métadonnées',
      accessibility: 'Lecture accessible et fluide',
    },
  },
  guideCenter: {
    title: 'Guide Center',
    subtitle: 'Doku s’explique lui-même sans vous faire quitter la page.',
    searchLabel: 'Rechercher dans le guide',
    searchPlaceholder: 'Markdown, panneaux, raccourcis…',
    navLabel: 'Sections du guide',
    noResults: 'Aucune section ne correspond à la recherche actuelle.',
    close: 'Fermer le guide',
    copy: 'Copier l’extrait',
    copied: 'Extrait copié',
    livePreview: 'Aperçu en direct',
    commandShortcutsTitle: "Commandes avec raccourci",
    liveQueriesNeedVault: "Ouvrez un coffre pour voir ces requêtes sur vos notes.",
    stepsTitle: "Pas à pas",
    offTitle: "Fonctions que vous pouvez activer",
    offBody: "Ces parties de Doku sont désactivées pour l’instant. Activez-en une ici, ou dans Préférences → Fonctions en avant-première : sa section rejoint aussitôt ce guide, avec un tutoriel pas à pas. Chacune fonctionne dans un coffre, donc le coffre s’active avec elle.",
    turnOn: "Activer",
    turnOnLabel: "Activer {{name}}",
    resultsCount: '{{count}} sections',
    resultsCountOne: "{{count}} section",
    outlineTitle: 'Sommaire',
    outlineBody: 'Accédez à n’importe quel chapitre du manuel.',
    shortcutKeysHeader: 'Touches',
    shortcutActionHeader: 'Action',
    sections: {
      quickStart: {
        title: 'Démarrage rapide',
        summary: 'Prenez la page et commencez à écrire.',
        intro:
          'Doku est conçu pour réduire la friction de départ : ouvrir, écrire, enregistrer. L’interface reste calme et utile au lieu d’imposer une configuration préalable.',
        bullets: [
          'Utilisez Fichier pour créer un nouveau document ou ouvrir un Markdown existant.',
          'Écrivez au centre, surveillez l’état et le mode d’affichage dans l’en-tête, puis laissez l’auto-enregistrement gérer la routine.',
          'Passez entre Écrire, Aperçu et Split selon le moment de rédaction ou de révision.',
        ],
        snippetLabel: 'Extrait de départ',
        snippet: `# Titre du document

Écrivez le paragraphe d’ouverture sans vous presser.

- Un point clé
- Un détail utile
- Une fin nette`,
      },
      uiTour: {
        title: 'Tour de l’interface',
        summary: 'Comprendre la shell en quelques secondes.',
        intro:
          'L’interface de Doku est répartie en zones simples : un en-tête léger, une page centrale et des panneaux latéraux optionnels. Chaque partie a une seule fonction.',
        bullets: [
          'L’en-tête rassemble fichier, modes d’affichage, enregistrement, guide, export et réglages.',
          'Le panneau gauche montre le contexte du document, les métriques et la structure rapide.',
          'Le panneau droit accueille notes, aide à la lecture et surfaces secondaires.',
        ],
      },
      markdown: {
        title: 'Markdown essentiel',
        summary: 'Les formes de base que vous utilisez le plus.',
        intro:
          'Pour bien écrire en Markdown, quelques motifs récurrents suffisent. Doku les garde lisibles dans l’éditeur comme dans l’aperçu.',
        bullets: [
          'Utilisez `#` et `##` pour poser une hiérarchie claire avant même le texte long.',
          'Listes et citations servent bien pour les notes, plans, révisions et matériaux d’appui.',
          'Le code inline et les blocs délimités sont utiles quand la syntaxe ou les chemins doivent rester précis.',
          'Les formules s’écrivent comme sur GitHub et Obsidian : `$E = mc^2$` dans une ligne, `$$ … $$` sur une ligne à part. Un prix comme $5 reste du texte. Les deux commandes sont dans la barre d’actions rapides et dans le menu `/`.',
        ],
        snippetLabel: 'Exemple Markdown',
        snippet: `# Chapitre un

Un paragraphe avec **accent** et \`code inline\`.

> Une citation brève pour donner le ton.

1. Première idée
2. Deuxième idée
3. Clôture`,
      },
      outline: {
        title: "Plan et blocs",
        summary: "Écrire par blocs, les déplacer, les replier et les réutiliser partout.",
        intro: "En mode plan, une note du coffre est un arbre de blocs : chaque élément de liste est un bloc et les éléments indentés dessous sont ses enfants. Le fichier reste une liste Markdown ordinaire, lisible par n’importe quel éditeur. Les notes de journals/ s’ouvrent en plan ; doku-mode: outline dans le front matter, ou \"defaultMode\": \"outline\" dans .doku/config.json, fait de même pour les autres notes. Le bouton liste de la barre change de mode pour la session sans modifier le fichier.",
        bullets: [
          "Cliquez sur une puce pour zoomer dans son bloc : le reste de la note est masqué et le chemin au-dessus de l’éditeur ramène en arrière. Faites glisser une puce pour déplacer le bloc avec ses enfants.",
          "Repliez un bloc avec la flèche qui apparaît dans la marge, ou avec Ctrl/Cmd+↑ et ↓. Les notes enregistrées par Logseq avec collapsed:: true s’ouvrent avec ces blocs repliés.",
          "Copier la référence au bloc, dans la palette de commandes, donne un id au bloc et copie ((id)). Collé ailleurs, il affiche le texte du bloc. {{embed ((id))}} ou ![[Note#^id]] affiche tout le bloc avec ses enfants ; ![[Note]] et ![[Note#Titre]] affichent une note ou une section, encadrées et titrées par leur note d’origine.",
          "Tapez / pour le menu d’insertion (tâches, dates, liens et intégrations, tableaux, mise en forme) et < en début de ligne pour les citations, le code et les encadrés comme > [!NOTE]. Les menus fonctionnent aussi en mode document.",
          "Le texte hors de la liste reste tel quel ; Convertir en blocs transforme chaque paragraphe et titre en bloc. Dans les PDF, les intégrations sont imprimées en entier comme citations et les références aux blocs deviennent leur texte, avec une note de bas de page qui indique la note.",
        ],
        steps: [
          "Ouvrez une note de votre coffre et exécutez Activer ou désactiver le mode plan depuis la palette de commandes : chaque élément de liste devient un bloc avec une puce. Les notes quotidiennes s’ouvrent déjà ainsi.",
          "Écrivez une ligne et appuyez sur Entrée pour le bloc suivant ; Tab place le bloc sous celui du dessus, Maj+Tab le ressort.",
          "Appuyez sur Ctrl/Cmd+↑ pour replier un bloc avec ses enfants, et sur Ctrl/Cmd+↓ pour le déplier.",
          "Cliquez sur une puce pour zoomer sur son bloc ; le chemin au-dessus de l’éditeur ramène à la note entière.",
          "Exécutez Copier la référence au bloc depuis la palette, puis collez le `((id))` dans une autre note : son aperçu affiche le texte du bloc.",
        ],
        items: [
          { keys: "Entrée", action: "Nouveau bloc (en début de bloc, un nouveau bloc au-dessus)" },
          { keys: "Tab / Maj + Tab", action: "Indenter ou désindenter le bloc avec ses enfants" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Déplacer le bloc parmi ses frères" },
          { keys: "Ctrl/Cmd + ↑ / Ctrl/Cmd + ↓", action: "Replier ou déplier le bloc" },
          { keys: "Alt + → / Alt + ←", action: "Zoomer dans le bloc ou revenir" },
          { keys: "Échap", action: "Sélectionner tout le bloc : ↑ ↓ déplacent la sélection, Échap revient au texte" },
        ],
        snippetLabel: "Un plan à copier",
        snippet: "- Voyage à Naples\n  - Réserver le train\n  - Bagages\n    - Appareil photo\n    - Chargeur\n- Idées\n  collapsed:: true\n  - Visiter le musée",
      },
      journal: {
        title: "Journal, tâches et agenda",
        summary: "Une note pour chaque jour, des tâches datées, une seule liste de ce qui arrive à échéance.",
        intro: "Dans un coffre, chaque jour a sa propre note dans le dossier journals, nommée d’après la date. Les tâches sont des blocs qui commencent par TODO, DOING, LATER, NOW, WAITING ou DONE, ou des cases à cocher GitHub : elles peuvent porter une priorité ([#A], [#B], [#C]) et une date planifiée ou une échéance sur la ligne suivante, comme les écrit Logseq. Le fichier reste du Markdown simple.",
        bullets: [
          "Ctrl/Cmd+Maj+D ouvre la note du jour et la crée à partir de templates/Journal.md quand le coffre a ce fichier. La vue Journal affiche les jours les uns après les autres, du plus récent au plus ancien.",
          "L’onglet Calendrier du panneau de droite signale les jours qui ont une note et ceux qui ont des tâches à échéance ; cliquez sur un jour pour ouvrir sa note.",
          "Ctrl/Cmd+Entrée fait avancer une tâche : TODO, DOING, DONE, puis plus de marqueur. Dans l’aperçu, cochez la case pour terminer une tâche.",
          "Tapez /scheduled ou /deadline pour choisir une date dans un calendrier.",
          "L’Agenda réunit toutes les tâches ouvertes du coffre : en retard, aujourd’hui, 7 prochains jours, plus tard et sans date, regroupées par note, tag ou priorité si vous le souhaitez. La note du jour se termine par les tâches à échéance jusqu’à aujourd’hui ; cette section n’est pas écrite dans le fichier.",
          "Dans .doku/config.json, \"journal\": {\"format\": \"yyyy_MM_dd\"} nomme les notes du jour comme Logseq, et \"tasks\": {\"workflow\": \"now\"} commence le cycle par LATER au lieu de TODO.",
        ],
        steps: [
          "Avec un coffre ouvert, appuyez sur Ctrl/Cmd+Maj+D, ou cliquez sur Aujourd’hui dans le panneau du coffre : la note du jour s’ouvre, et elle est créée si elle n’existe pas encore.",
          "Écrivez une tâche : `- TODO Appeler l’imprimeur`.",
          "Sur la ligne suivante, tapez `/deadline` et choisissez un jour dans le calendrier.",
          "Placez le curseur sur la tâche et appuyez sur Ctrl/Cmd+Entrée : TODO devient DOING, puis DONE.",
          "Ouvrez Agenda, dans le panneau du coffre ou dans la palette, pour voir toutes les tâches ouvertes par date ; l’onglet Calendrier du panneau de droite montre le mois.",
        ],
        items: [
          { keys: "Ctrl/Cmd+Maj+D", action: "Ouvrir la note du jour" },
          { keys: "Ctrl/Cmd+Entrée", action: "Faire avancer le marqueur de la tâche" },
          { keys: "/scheduled, /deadline", action: "Choisir une date pour la tâche" },
          { keys: "Flèches, Page préc./suiv.", action: "Se déplacer dans le calendrier" },
          { keys: "Entrée", action: "Ouvrir la note du jour sélectionné" },
        ],
        snippetLabel: "Des tâches à copier dans une note du jour",
        snippet: "- TODO [#A] Envoyer le devis\n  DEADLINE: <2026-12-22 Tue>\n- DOING Rédiger le rapport\n- LATER Appeler l’imprimeur\n  SCHEDULED: <2026-12-21 Mon>\n- DONE Réserver la salle",
      },
      queries: {
        title: "Requêtes et vues",
        summary: "Listes, tableaux, tableaux kanban et calendriers construits à partir de vos notes.",
        intro: "Un bloc de requête trouve des notes ou des blocs par tag, lien, propriété, tâche ou date, et les affiche dans l’aperçu à la place du bloc. Les requêtes Logseq s’écrivent {{query (and #projet (task TODO))}} ; celles de Doku sont un bloc délimité doku-query avec from, where, sort, group, view et columns. Les fichiers restent du Markdown simple.",
        bullets: [
          "Une doku-query peut s’afficher en liste, tableau, kanban, calendrier ou galerie avec la première image de chaque note.",
          "Dans un tableau, cliquez sur le titre d’une colonne pour trier et faites glisser son bord pour l’élargir ; modifiez une cellule pour écrire cette propriété dans sa note.",
          "Dans un kanban, déplacer une carte vers une autre colonne change la propriété du regroupement ; dans un calendrier, déplacer un élément change sa date.",
          "Une note faite seulement d’une requête est une vue enregistrée : elle figure sous Vues dans le panneau du coffre. Ouvrir comme note transforme n’importe quelle requête en vue.",
          "Les erreurs indiquent la ligne et la colonne ; dans les PDF, chaque vue est imprimée en tableau ou en liste.",
        ],
        steps: [
          "Ouvrez une note de votre coffre et choisissez la vue Split, pour avoir l’aperçu à côté du texte.",
          "Cliquez sur Copier l’extrait dans l’exemple ci-dessous et collez-le dans la note.",
          "L’aperçu affiche le tableau de vos tâches ouvertes : cliquez sur le titre d’une colonne pour la trier.",
          "Remplacez `view: table` par `view: kanban`, `list`, `calendar` ou `gallery` pour voir les mêmes tâches autrement.",
          "Cliquez sur Ouvrir comme note dans l’en-tête de la requête pour la garder comme vue, listée sous Vues dans le panneau du coffre.",
        ],
        items: [
          { keys: "Entrée", action: "Modifier une cellule du tableau, puis l’écrire" },
          { keys: "Échap", action: "Quitter la cellule sans la changer" },
          { keys: "Alt+← / Alt+→", action: "Déplacer une carte vers la colonne voisine, ou un élément d’un jour" },
          { keys: "Alt+↑ / Alt+↓", action: "Déplacer un élément du calendrier d’une semaine" },
        ],
        snippetLabel: "Une requête en direct : vos tâches ouvertes",
        snippet: "```doku-query\nfrom: tasks\nwhere:\n  - task in [TODO, DOING]\nsort: [deadline asc, priority asc]\nview: table\ncolumns: [text, task, priority, deadline, title]\ntitle: Tâches ouvertes\n```\n\n{{query (task TODO DOING)}}",
      },
      templates: {
        title: "Modèles et extraits",
        summary: "Des notes qui commencent déjà structurées, et du texte que vous ne tapez jamais deux fois.",
        intro: "Chaque note du dossier templates d'un coffre est un modèle. En l'insérant, ou en créant une note à partir de lui, ses variables sont remplies : {{title}}, {{date}} ou {{date:dddd D MMMM}}, {{time}}, {{today}}, {{tomorrow}}, {{yesterday}}, {{vault}}, {{folder}}, {{selection}}, {{prop:clé}}, {{uuid}} et {{cursor}} pour l'endroit où va le curseur. Le <% today %> de Logseq fonctionne aussi.",
        bullets: [
          "Tape /template dans une note, ou lance Insérer un modèle depuis la palette, pour placer un modèle au curseur ; ses propriétés s'ajoutent au front matter de la note quand elles manquent.",
          "Nouvelle note depuis un modèle demande un nom et crée la note à côté de celle que vous lisez.",
          "Les notes du jour partent de templates/Journal.md. Dans .doku/config.json, \"templates\": { \"journal\": \"…\", \"byFolder\": { \"Projets\": \"templates/Projet.md\" } } en choisit un autre et donne aux nouvelles notes d'un dossier le leur.",
          "Les extraits sont dans les Préférences : un nom pour la palette, un raccourci facultatif et un texte avec les mêmes variables.",
        ],
        steps: [
          "Ouvrez une note à la racine de votre coffre, appuyez sur Ctrl/Cmd+O, tapez `templates/Réunion` et choisissez la dernière ligne : Doku crée le dossier templates et la note.",
          "Cliquez sur Copier l’extrait dans l’exemple ci-dessous et collez-le dans la nouvelle note.",
          "Ouvrez une autre note, tapez `/template` et choisissez Réunion : il est inséré avec la date du jour et le titre de la note.",
          "Pour démarrer une note entière à partir de lui, exécutez Nouvelle note depuis un modèle dans la palette et donnez un nom à la note.",
          "Pour un texte que vous tapez souvent, ajoutez un extrait dans Préférences → Extraits, avec son propre raccourci si vous le souhaitez.",
        ],
        items: [
          { keys: "/template", action: "Insérer un modèle dans l'éditeur" },
          { keys: "{{cursor}}", action: "Où arrive le curseur après l'insertion" },
          { keys: "Ctrl/⌘+K", action: "Lancer un extrait depuis la palette" },
        ],
        snippetLabel: "Un modèle à enregistrer dans templates/",
        snippet: "---\ntype: réunion\n---\n# {{title}}\n\n{{date:dddd D MMMM}} · {{time}}\n\n## Notes\n\n## Prochaines étapes\n- TODO ",
      },
      cards: {
        title: "Cartes mémoire",
        summary: "Apprenez par répétition espacée, à partir de vos notes.",
        intro: "Un bloc avec le tag #card est une carte mémoire : son texte est la question et les blocs en dessous sont la réponse. Écrivez {{cloze mots}} pour masquer ces mots jusqu’à ce que la réponse s’affiche. Doku planifie chaque révision avec la méthode SM-2 et garde la progression dans .doku/cards.json, jamais dans vos notes.",
        bullets: [
          "Cartes, dans le panneau du coffre, montre ce qui est à réviser aujourd’hui, les nouvelles cartes et toutes, aussi par tag ; Réviser commence par les cartes les plus en retard, puis les nouvelles.",
          "Après chaque réponse, choisissez à quel point vous vous en souveniez : Oubliée ramène la carte demain, Facile l’éloigne le plus.",
          "Une carte reçoit un id de bloc (^id) à sa première révision, ainsi déplacer ou renommer la note garde sa progression.",
          "{{cards (and [[Anatomie]] (property niveau difficile))}} dans une note indique combien de ces cartes sont à réviser, avec un bouton pour ne réviser qu’elles.",
          "Dans les PDF, les cartes sortent comme des blocs ordinaires, avec les mots masqués à leur place.",
        ],
        steps: [
          "Dans une note de votre coffre, écrivez une question sous forme d’élément de liste qui se termine par `#card`.",
          "En dessous, écrivez la réponse sous forme d’élément de liste en retrait d’un cran.",
          "Ouvrez la section Cartes du panneau du coffre et cliquez sur Réviser.",
          "Appuyez sur Espace pour afficher la réponse, puis sur une touche de 1 à 4 pour dire à quel point vous vous en souveniez.",
          "Revenez les jours suivants : la section Cartes compte les cartes à revoir aujourd’hui.",
        ],
        items: [
          { keys: "Espace", action: "Afficher la réponse" },
          { keys: "1 · 2 · 3 · 4", action: "Oubliée · Difficile · Bien · Facile" },
          { keys: "Échap", action: "Terminer la séance" },
        ],
        snippetLabel: "Deux cartes à copier",
        snippet: "- Quelle est la capitale de l’Australie ? #card\n  - Canberra\n- Le cœur a {{cloze quatre}} cavités. #card",
      },
      canvas: {
        title: "Tableau",
        summary: "Disposez idées, notes et liens sur un tableau.",
        intro: "Un tableau est une surface de cartes enregistrée comme fichier .canvas au format JSON Canvas, celui d'Obsidian : le même fichier s'ouvre dans les deux applications. Créez-en un avec Nouveau tableau dans le panneau du coffre.",
        bullets: [
          "Double-cliquez sur le tableau pour ajouter une carte et écrivez-y du Markdown ; faites glisser une note depuis le panneau du coffre pour l'afficher sur le tableau.",
          "Faites glisser une carte pour la déplacer et ses coins pour la redimensionner ; les cartes s'alignent sur une grille (maintenez Alt pour les placer librement). Tracez un cadre pour en sélectionner plusieurs, puis groupez-les, colorez-les ou alignez-les.",
          "Faites glisser le point sur le côté d'une carte jusqu'à une autre pour les relier ; double-cliquez sur une liaison pour la nommer.",
          "Une note affichée sur un tableau compte le tableau parmi ses rétroliens, et déplacer ou renommer la note met le tableau à jour.",
          "Enregistrer comme image produit un PNG ou un SVG de tout le tableau.",
        ],
        steps: [
          "Avec un coffre ouvert, cliquez sur Nouveau tableau dans le panneau du coffre et donnez un nom au tableau.",
          "Double-cliquez sur le tableau, ou appuyez sur N, pour ajouter une carte, et écrivez un peu de Markdown dedans.",
          "Faites glisser une note du panneau du coffre sur le tableau pour l’y afficher.",
          "Faites glisser depuis le point sur le côté d’une carte vers une autre carte pour les relier.",
          "Appuyez sur 0 pour ajuster tout le tableau à la vue ; Enregistrer comme image vous donne un PNG ou un SVG.",
        ],
        items: [
          { keys: "Double-clic · N", action: "Ajouter une carte" },
          { keys: "Entrée", action: "Modifier ou ouvrir la carte sélectionnée" },
          { keys: "C", action: "Relie les deux cartes sélectionnées" },
          { keys: "Espace + glisser · molette", action: "Se déplacer sur le tableau" },
          { keys: "Ctrl + molette · + · −", action: "Zoom" },
          { keys: "0", action: "Ajuster le tableau à la vue" },
        ],
      },
      history: {
        title: "Historique et corbeille",
        summary: "Revenez à une version antérieure d'une note et récupérez les notes supprimées.",
        intro: "Chaque fois qu'une note change, Doku garde le nouveau texte dans le coffre (.doku/versions). Les notes et dossiers supprimés vont dans la corbeille, elle aussi dans le coffre, jusqu'à ce que vous la vidiez.",
        bullets: [
          "Ouvrez Historique depuis le menu ⋯ ou la palette : choisissez une version pour voir, mot à mot, ce qui a changé depuis.",
          "Restaurer remet ce texte ; ce que la note disait juste avant est gardé comme version, rien ne se perd.",
          "Ouvrir comme nouvelle note enregistre l'ancienne version à côté de la note, pour y copier des passages.",
          "Doku garde une version par minute pendant dix minutes, une toutes les dix minutes pendant l'heure, une par heure pendant la journée, puis une par jour, jusqu'à 100 par note et 30 jours (history.keep et history.days dans .doku/config.json).",
          "Si le coffre est dans un dépôt Git et que Git est installé, l'historique liste aussi les commits qui ont touché la note ; si git.autoCommitMinutes dans .doku/config.json demande des commits automatiques, Doku ne les fait qu'une fois autorisés sur cet ordinateur, depuis l'historique.",
        ],
        steps: [
          "Ouvrez une note de votre coffre, changez quelques mots et attendez qu’elle soit enregistrée.",
          "Ouvrez le menu ⋯ et choisissez Historique, ou exécutez Historique de la note depuis la palette de commandes.",
          "Choisissez une version antérieure : les mots qui ont changé depuis sont marqués.",
          "Cliquez sur Restaurer cette version et confirmez pour retrouver ce texte ; ce que la note disait juste avant est aussi gardé comme version.",
          "Pour supprimer une note, sélectionnez-la dans le panneau du coffre et appuyez sur Suppr : elle va dans la section Corbeille, où Restaurer la ramène.",
        ],
        items: [
          { keys: "Suppr, ou Cmd+Retour arrière sur macOS (dans le panneau du coffre)", action: "Mettre le fichier ou le dossier sélectionné à la corbeille" },
          { keys: "⋯ › Historique", action: "Versions de la note ouverte" },
          { keys: "Échap", action: "Fermer l'historique" },
        ],
      },
      scripts: {
        title: "Automatisations",
        summary: "De petits scripts qui travaillent pour vous sur les notes du coffre.",
        intro: "Un script est un fichier .js du dossier .doku/scripts du coffre. Il ne s’exécute qu’une fois autorisé sur cet ordinateur (palette › Gérer les scripts…), dans un bac à sable sans réseau ni autres fichiers : seulement l’objet doku ci-dessous.",
        bullets: [
          "`doku.vault.list()` donne les notes (`{ path, title }`) ; `doku.notes.read(chemin)` et `doku.notes.write(chemin, texte)` lisent et écrivent les notes Markdown du coffre.",
          "`doku.index.query(texte)` exécute une requête comme un bloc de requête et renvoie ses lignes ; `doku.templates.render(nom, valeurs)` remplit un modèle du dossier templates.",
          "`doku.ui.notify(texte)` affiche un message, `doku.ui.prompt(libellé)` demande une ligne de texte (`null` si vous annulez) ; `doku.commands.register(id, nom, fonction)` ajoute une commande à la palette.",
          "`doku.events.on(nom, fonction)` s’exécute sur `'note:saved'` (`{ path, auto }`), `'journal:created'` (`{ path, date }`) et `'vault:opened'` (`{ name }`).",
          "Chaque écriture vous demande d’abord, sauf si vous avez choisi « Sans demander » pour ce script ; avec l’historique des notes activé, Doku garde une version de la note avant et après, et liste les écritures dans la fenêtre des scripts.",
          "Un script qui dure plus de 2 secondes ou utilise trop de mémoire est arrêté. Si son texte change, il attend que vous autorisiez la nouvelle version.",
        ],
        steps: [
          "Avec votre gestionnaire de fichiers ou un autre éditeur, créez le dossier `.doku/scripts` dans votre coffre, et un fichier `bonjour.js` à l’intérieur.",
          "Copiez l’un des exemples ci-dessous dans le fichier et enregistrez-le.",
          "Dans Doku, exécutez Gérer les scripts… depuis la palette de commandes : le script est listé, mais il ne s’exécute pas encore.",
          "Autorisez-le sur cet ordinateur et choisissez si ses écritures vous demandent d’abord confirmation.",
          "Rouvrez la palette : les commandes ajoutées par le script y figurent. Exécutez-en une.",
        ],
        items: [
          { keys: "Palette › Gérer les scripts…", action: "Autoriser les scripts, choisir comment ils écrivent, voir leurs erreurs" },
          { keys: "Palette › une commande de script", action: "Exécuter la commande enregistrée par un script" },
        ],
        snippetLabel: "Trois exemples (un fichier chacun dans .doku/scripts)",
        snippet: `// Rassemble dans une note les tâches ouvertes du coffre.
// Le premier commentaire est ce qu’affiche la fenêtre des scripts.
doku.commands.register('tasks-digest', 'Rassembler les tâches ouvertes', () => {
  const result = doku.index.query('(task TODO)');
  const lines = result.ok ? result.rows.map((row) => \`- [[\${row.path}]] \${row.text ?? ''}\`) : [];
  doku.notes.write('Tâches ouvertes.md', \`# Tâches ouvertes\\n\\n\${lines.join('\\n')}\\n\`);
  doku.ui.notify(\`\${lines.length} tâches ouvertes rassemblées\`);
});

// Demande un titre et crée une note de réunion à partir du modèle "Réunion".
doku.commands.register('new-meeting', 'Nouvelle note de réunion', () => {
  const title = doku.ui.prompt('Titre de la réunion');
  if (!title) return;
  doku.notes.write(\`Réunions/\${title}.md\`, doku.templates.render('Réunion', { title }));
});

// Dit bonjour quand une nouvelle note du jour est créée.
doku.events.on('journal:created', ({ path }) => {
  doku.ui.notify(\`Nouveau jour : \${path}\`);
});`,
      },
      importExport: {
        title: "Import et export",
        summary: "Faire entrer les notes d’autres apps ; sortir le coffre en livre, en site web ou en Markdown.",
        intro: "Doku ne fait que lire les notes des autres apps et écrit chaque export dans un dossier nouveau ou vide : ni la source ni le coffre ne changent.",
        bullets: [
          "Importer des notes… lit un coffre Obsidian, un graphe Logseq ou un export Notion (son archive ZIP), montre ce qu’il va reprendre et ce qu’il laisse de côté, puis écrit les notes dans un nouveau dossier qui s’ouvre comme coffre.",
          "Depuis Logseq, les pages deviennent des notes, les journaux restent des notes quotidiennes et les propriétés `clé:: valeur` sont conservées. Depuis Notion, le code à la fin de chaque nom disparaît, et une base de données devient un dossier de notes, une par ligne, avec une note qui montre ses lignes dans un tableau.",
          "Exporter un livre… imprime plusieurs notes en un seul PDF : choisissez-les une à une, ou prenez un dossier, les résultats d’une requête ou les liens d’une note sommaire. Rangez les chapitres en les faisant glisser, ou avec Alt et les flèches.",
          "Le livre a une page de titre, une table des matières avec les numéros de page, un chapitre par note et, si vous le voulez, un index des tags ; les liens entre chapitres mènent à la bonne page du PDF.",
          "Exporter le coffre… écrit un site web qui s’ouvre dans n’importe quel navigateur, même sans réseau : une page par note, des liens entre les pages, les notes qui renvoient à chaque page, une recherche, et un thème clair et un thème sombre.",
          "La même commande écrit le coffre en fichiers Markdown avec leurs pièces jointes, avec les liens en wikiliens ou en liens Markdown, pour une autre app ou une archive.",
        ],
        steps: [
          "Exécutez Importer des notes… depuis la palette de commandes et choisissez d’où viennent les notes : Obsidian, Logseq ou Notion.",
          "Choisissez le dossier du coffre, le graphe Logseq ou l’export Notion (son archive .zip convient aussi).",
          "Lisez ce qui sera importé et ce qui reste dehors, choisissez un dossier neuf ou vide et cliquez sur Importer : il s’ouvre comme votre coffre.",
          "Pour imprimer plusieurs notes en un seul PDF, exécutez Exporter un livre…, ajoutez les notes ou un dossier, faites glisser les chapitres dans l’ordre et exportez.",
          "Pour publier le coffre comme un site web qui fonctionne sans réseau, exécutez Exporter le coffre… et choisissez un dossier vide.",
        ],
        items: [
          { keys: "Palette › Importer des notes…", action: "Importer depuis Obsidian, Logseq ou Notion" },
          { keys: "Palette › Exporter un livre…", action: "Imprimer plusieurs notes en un seul PDF" },
          { keys: "Palette › Exporter le coffre…", action: "Écrire le coffre en site web ou en Markdown" },
          { keys: "Alt+↑ / Alt+↓", action: "Déplacer le chapitre sélectionné du livre" },
        ],
      },
      assistants: {
        title: "Assistants IA",
        summary: "Laissez Claude, Codex ou un autre assistant chercher et lire dans un coffre, si vous le voulez.",
        intro: "Les assistants compatibles avec MCP peuvent travailler avec vos notes à travers Doku : ils cherchent, lisent, suivent les liens et listent vos tâches. C’est désactivé tant que vous ne l’activez pas, coffre par coffre.",
        bullets: [
          "Tout se passe sur cet ordinateur : Doku n’ouvre aucun port et ne se connecte à rien. C’est l’assistant qui démarre le serveur de Doku, même quand Doku est fermé.",
          "Ce que l’assistant lit est envoyé à l’entreprise qui le gère : ne partagez que les coffres que vous acceptez d’envoyer.",
          "Avec Lecture, il cherche, lit les notes, exécute des requêtes et liste les tâches, les tags et les rétroliens.",
          "Avec Lecture et écriture, il crée aussi des notes, ajoute du texte à la fin d’une note, définit des propriétés et termine des tâches. Il ne supprime et ne renomme jamais, et le texte précédent reste dans l’historique de la note.",
          "Désactivez le coffre dans les Préférences et l’assistant perd aussitôt l’accès.",
        ],
        steps: [
          "Ouvrez les Préférences et allez à Assistants IA.",
          "Choisissez Lecture pour le coffre à partager.",
          "Sous Connecter un assistant, choisissez le vôtre et copiez la configuration.",
          "Pour Claude Code, exécutez la commande dans un terminal ; pour les autres, collez le texte dans leur fichier de configuration et redémarrez-les.",
          "Posez à l’assistant une question sur vos notes, par exemple quelles tâches arrivent à échéance cette semaine.",
        ],
      },
      pdf: {
        title: "PDF",
        summary: "Lisez les PDF du coffre et surlignez l'essentiel.",
        intro: "Les PDF du coffre s'ouvrent dans une visionneuse au-dessus de l'éditeur : cliquez sur l'un d'eux dans le panneau du coffre ou suivez un lien vers lui. Les surlignages sont enregistrés dans une note à côté du PDF : ils apparaissent dans la recherche, les rétroliens et le graphe comme toute autre note.",
        bullets: [
          "Sélectionnez du texte et choisissez Surligner (ou appuyez sur H) pour l'enregistrer dans la couleur choisie ; dessinez une zone pour surligner une figure ou un tableau.",
          "Chaque surlignage devient une ligne de la note « nom.annotations.md », avec un lien vers sa page : [[Paper.pdf#page=3&hl=…]].",
          "Depuis n'importe quelle note, liez une page avec [[Paper.pdf#page=12]] : la visionneuse s'ouvre à cette page.",
          "La recherche trouve des mots dans tout le PDF ; le panneau latéral montre son sommaire et vos surlignages.",
          "Inverser les couleurs rend la lecture d'un PDF clair confortable en thème sombre.",
        ],
        steps: [
          "Avec votre gestionnaire de fichiers, copiez un PDF dans le dossier de votre coffre : il apparaît dans le panneau du coffre.",
          "Cliquez dessus : la visionneuse s’ouvre au-dessus de l’éditeur.",
          "Sélectionnez une phrase et appuyez sur H : le surlignage est enregistré dans la couleur choisie.",
          "Ouvrez la note « nom.annotations.md » que Doku écrit à côté du PDF : chaque surlignage est une ligne avec un lien vers sa page.",
          "Dans n’importe quelle note, écrivez `[[nom.pdf#page=3]]` : suivre le lien ouvre le PDF à cette page.",
        ],
        items: [
          { keys: "H", action: "Surligner le texte sélectionné" },
          { keys: "Ctrl + F, puis H", action: "Surligner le texte trouvé" },
          { keys: "Page préc. · Page suiv.", action: "Page précédente ou suivante" },
          { keys: "+ · −", action: "Zoom" },
          { keys: "Ctrl + F", action: "Rechercher dans le PDF" },
          { keys: "Suppr", action: "Retirer le surlignage sélectionné" },
          { keys: "Échap", action: "Fermer le PDF" },
        ],
        snippetLabel: "Un lien vers une page d’un PDF",
        snippet: "Voir [[Article.pdf#page=12]] pour la figure.",
      },
      graph: {
        title: "Graphe",
        summary: "Voyez comment vos notes sont liées entre elles.",
        intro: "Le graphe dessine chaque note du coffre comme un point et chaque lien entre deux notes comme une ligne. Un point grandit avec les notes qui le lient et prend la couleur de son dossier ou de son premier tag.",
        bullets: [
          "Il s’ouvre depuis Graphe dans le panneau du coffre, ou avec la commande Graphe de la palette. Un clic sur une note l’ouvre ; en la survolant, on voit ses liens.",
          "Les filtres gardent un dossier ou un tag et masquent les notes sans liens ou les notes du jour ; Tags comme nœuds ajoute un nœud par tag, relié à ses notes.",
          "Tapez dans le champ de recherche pour mettre des notes en évidence ; Entrée ouvre la première.",
          "L’onglet Graphe du panneau de droite montre les notes à un, deux ou trois liens de la note que vous lisez.",
          "Enregistrer comme image garde le graphe en PNG ou en SVG.",
        ],
        steps: [
          "Avec un coffre ouvert, cliquez sur Graphe dans le panneau du coffre, ou exécutez Graphe depuis la palette de commandes.",
          "Pointez un point pour voir ses liens, et cliquez dessus pour ouvrir cette note.",
          "Tapez dans le champ de recherche du graphe pour mettre en évidence les notes correspondantes ; Entrée ouvre la première.",
          "Utilisez les filtres pour garder un dossier ou un tag, ou activez Tags comme nœuds.",
          "De retour dans une note, ouvrez l’onglet Graphe du panneau de droite pour ne voir que les notes autour d’elle.",
        ],
        items: [
          { keys: "← ↑ → ↓", action: "Déplacer le graphe" },
          { keys: "+ / −", action: "Zoom avant et arrière" },
          { keys: "0", action: "Ajuster le graphe à la vue" },
          { keys: "Échap", action: "Revenir à l’éditeur" },
        ],
      },
      shortcuts: {
        title: 'Raccourcis et rythme',
        summary: 'Moins de souris, plus de continuité.',
        intro:
          'Doku favorise un flux calme. Les actions fréquentes restent proches, mais le clavier doit pouvoir porter tout le parcours principal.',
        bullets: [
          'Utilisez Échap pour fermer menus et dialogues quand vous voulez revenir immédiatement à la page.',
          'Utilisez Cmd/Ctrl+S pour enregistrer et Cmd/Ctrl+Shift+S pour ouvrir Enregistrer sous.',
          'Enregistrez régulièrement même avec l’auto-enregistrement : l’état vous dit toujours où vous en êtes.',
          'Gardez les panneaux fermés pendant la rédaction et rouvrez-les seulement pour la relecture ou la structure.',
        ],
        items: [
          { keys: 'Ctrl/Cmd + S', action: 'Enregistrer le document' },
          { keys: 'Ctrl/Cmd + Maj + S', action: 'Enregistrer sous…' },
          { keys: 'Ctrl/Cmd + N', action: 'Nouveau document vide' },
          { keys: 'Ctrl/Cmd + W', action: 'Fermer l’onglet actif' },
          { keys: 'Ctrl/Cmd + Tab', action: 'Onglet suivant (Maj pour le précédent)' },
          { keys: 'Ctrl/Cmd + 1…9', action: 'Aller à l’onglet 1…9' },
          { keys: 'Échap', action: 'Ferme menus, boîtes de dialogue et mode immersif' },
          { keys: '↑ ↓ / PgPréc PgSuiv / Début Fin / Espace', action: 'Fait défiler la page d’aperçu' },
          { keys: '← →', action: 'Fait défiler l’aperçu horizontalement lorsqu’il déborde' },
          { keys: "Ctrl/Cmd + clic sur un lien", action: "Ouvre la note liée (coffre) ; avec Maj, l’affiche dans le panneau de droite" },
        ],
      },
      visualBlocks: {
        title: 'Diagrammes et graphiques',
        summary: 'Dessinez avec du texte : Mermaid, Markmap, graphiques.',
        intro:
          'Trois blocs délimités transforment du texte simple en images rendues en direct dans l’aperçu et intégrées comme figures dans chaque PDF exporté.',
        bullets: [
          '`mermaid` dessine organigrammes, séquences, diagrammes de classes et d’états.',
          '`markmap` transforme un plan de titres en carte mentale.',
          '`chart` prend un petit bloc JSON (barres, lignes, aires, camembert) et le dessine avec la palette de l’app.',
          'Insérez un modèle prêt depuis la barre d’actions rapides ; les blocs invalides affichent une erreur claire au lieu de casser la page.',
        ],
        snippetLabel: 'Trois blocs à copier',
        snippet: `## Diagramme

\`\`\`mermaid
flowchart LR
  A[Idée] --> B[Brouillon]
  B --> C[Révision]
  C --> D[PDF]
\`\`\`

## Carte mentale

\`\`\`markmap
# Projet
## Recherche
## Rédaction
### Chapitres
## Publication
\`\`\`

## Graphique

\`\`\`chart
{
  "kind": "chart",
  "chartType": "bar",
  "title": "Mots par chapitre",
  "xKey": "chapitre",
  "yKeys": ["mots"],
  "data": [
    { "chapitre": "1", "mots": 1200 },
    { "chapitre": "2", "mots": 1850 },
    { "chapitre": "3", "mots": 940 }
  ]
}
\`\`\``,
      },
      exportPdf: {
        title: 'Exporter en PDF',
        summary: 'Deux profils, une page A4.',
        intro:
          'Le bouton Exporter produit un vrai document A4, entièrement hors ligne, avec le runtime intégré. Rien n’est jamais coupé et le fichier correspond à ce que montre l’aperçu.',
        bullets: [
          'Typographique (LuaLaTeX) : composition de livre avec microtypographie, code renvoyé à la ligne, tableaux adaptatifs et marges de reliure en miroir.',
          'Web/impression (WeasyPrint) : le jumeau imprimé de la page d’aperçu — même échelle typographique, espacements, couleurs et polices.',
          'Les tableaux larges se réduisent à la colonne, mots longs et URL passent à la ligne, le code ne sort jamais de la feuille, les en-têtes de tableau se répètent d’une page à l’autre.',
          'Les blocs Mermaid, Markmap et chart sont intégrés comme images ; la police d’écriture choisie sert au corps, aux titres et au code.',
        ],
      },
      typography: {
        title: 'Typographie, thème et zoom',
        summary: 'Faites la page à votre main sans la quitter.',
        intro:
          'Doku embarque 42 familles de polices open source, trois thèmes plus une palette personnalisée et un zoom d’interface de 75 % à 150 %.',
        bullets: [
          'Choisissez la police d’écriture dans les Préférences : elle s’applique à l’interface, à l’éditeur, à l’aperçu et à l’export PDF.',
          'Le mode accessibilité passe à OpenDyslexic, Atkinson Hyperlegible ou Lexend pour une lecture sans effort.',
          'Les thèmes clair, sombre et système suivent l’OS ; le thème personnalisé permet de régler chaque couleur de l’interface.',
          'Les couleurs du contenu (liens, titres, code, citations) se règlent depuis la barre d’actions rapides et se réinitialisent en un clic.',
        ],
      },
      workspace: {
        title: 'Espace de travail, panneaux et données',
        summary: 'Où vivent fichiers et état.',
        intro:
          'Le rail gauche est un explorateur en direct du dossier courant ; le droit montre métriques, documents récents et état de session. Tout reste en local.',
        bullets: [
          'Ouvrez un fichier enregistré pour transformer le rail gauche en explorateur : créez fichiers et dossiers, dépliez les répertoires, passez d’un document à l’autre.',
          'Les onglets se souviennent de ce qui était ouvert ; la session et le mode d’affichage sont restaurés au prochain lancement.',
          'L’enregistrement automatique protège les brouillons ; le badge d’état de l’en-tête dit toujours si la page est enregistrée.',
          'Les données vivent dans Documents/Doku (ou dans AppUser à côté de l’exécutable dans la version portable pour Windows).',
        ],
      },
      notes: {
        title: "Coffre, liens et références",
        summary: "Des notes qui se parlent.",
        intro:
          "Un coffre est un simple dossier de fichiers Markdown que Doku indexe sur votre ordinateur. Il sert à relier les notes : écrivez [[Nom]] et une note renvoie à une autre, vous voyez qui cite quoi et vous pouvez renommer sans casser les liens. Les fichiers restent les vôtres, lisibles dans n’importe quel éditeur, et Doku ne les modifie qu’après vous l’avoir demandé.",
        bullets: [
          "Pour commencer : Fichier → Ouvrir un coffre… et choisissez un dossier, même un dossier que vous utilisez déjà avec Obsidian ou Logseq. La carte de gauche compte les notes, les tags et les tâches ouvertes ; l’index suit aussi les modifications faites hors de Doku.",
          "Relier : tapez `[[` et Doku propose les notes par titre ou alias ; `[[Note#` propose ses titres, `((` les blocs qui ont un id. Avec `[[Note|autre texte]]` le lien affiche un autre texte.",
          "Suivre : dans l’aperçu un clic suffit ; dans l’éditeur, Ctrl+clic (⌘+clic sur Mac). En vous arrêtant sur un lien, vous voyez le début de la note sans l’ouvrir. Maj+clic (Ctrl+Maj+clic dans l’éditeur) affiche la note dans le panneau de droite, à côté de celle que vous lisez.",
          "Un lien en pointillés mène à une note qui n’existe pas encore : cliquez et Doku demande s’il faut la créer, et où. C’est le moyen le plus rapide de faire grandir une idée.",
          "Références : dans le panneau de droite, l’onglet à l’icône de lien liste les notes qui renvoient à la note ouverte, avec la ligne du lien, et celles qui la nomment sans lien ; « Lier » transforme la mention en lien après confirmation.",
          "Renommer ou déplacer : Fichier → Renommer ou déplacer…, ou glissez la note sur un dossier. Doku liste d’abord les notes à mettre à jour, puis corrige tous les liens et garde une copie des fichiers dans .doku/history.",
          "Un `^id` en fin de ligne nomme ce bloc, pour le citer ailleurs avec `((id))` ou `[[Note#^id]]`. L’id reste dans le fichier mais ne s’affiche ni dans l’aperçu ni dans le PDF. Le nombre après un bloc indique combien de fois les autres notes y renvoient : cliquez dessus pour voir où.",
          "Images : `![[carte.png]]` affiche une image du coffre où qu'elle soit, trouvée par son nom ; `![[carte.png|Une carte]]` ajoute le texte lu à voix haute et `![[carte.png|300]]` fixe sa largeur. Les PDF l'impriment comme l'aperçu la montre.",
          "Dans les PDF des notes du coffre, les liens se lisent comme du texte, sans adresse. Coffre et liens se désactivent dans Préférences → Fonctions en avant-première ; « Notes avec avertissements » sur la carte signale un front matter à corriger.",
        ],
        steps: [
          "Dans le menu Fichier, choisissez Ouvrir un coffre… et sélectionnez un dossier pour vos notes : un dossier vide, ou un que vous utilisez déjà avec Obsidian ou Logseq.",
          "Attendez que la carte du coffre, à gauche, indique que l’index est à jour, puis cliquez sur une note dans le panneau du coffre pour l’ouvrir.",
          "Pour écrire une nouvelle note, appuyez sur Ctrl/Cmd+O, tapez son nom et choisissez la dernière ligne : Doku la crée et l’ouvre.",
          "Dans la note, tapez `[[`, choisissez une autre note dans la liste et appuyez sur Entrée : le lien est écrit pour vous.",
          "Ouvrez le panneau de droite et choisissez l’onglet à l’icône de lien : il liste les notes qui pointent vers celle que vous lisez.",
        ],
        snippetLabel: "Une note à enregistrer dans votre coffre",
        snippet: `# Projet Alpha

Objectif : livrer la première version d’ici mars. ^objectif

Réunion de lancement dans [[Journal#Lundi]], détails dans le [[Plan|plan de travail]].
Idées encore à écrire : [[Risques]].

Dans une autre note, ((objectif)) reprend la phrase portant l’id.`,
      },
      search: {
        title: "Recherche et palette de commandes",
        summary: "Chaque note, ligne ou action au clavier.",
        intro:
          "Une seule fenêtre à trois onglets : commandes, notes et recherche dans le texte du coffre. Elle s’ouvre au clavier ou avec la loupe de la barre d’outils ; Tab passe d’un onglet à l’autre, les flèches choisissent une ligne et Entrée l’exécute.",
        bullets: [
          "Commandes (Ctrl+K, ⌘K sur Mac) : chaque action de Doku par son nom, avec son raccourci. Quelques lettres suffisent, même éparses : « ens » trouve « Enregistrer sous… ». Les dernières commandes utilisées viennent en premier.",
          "Notes (Ctrl+O) : aller à une note par titre ou alias. Si aucune note ne porte ce nom, la dernière ligne la crée.",
          "Rechercher (Ctrl+Maj+F) : des mots dans n’importe quel ordre, des « phrases exactes » entre guillemets, -mot pour écarter les notes qui le contiennent. Chaque note montre les lignes trouvées ; Entrée ouvre la note à cette ligne.",
          "Les opérateurs affinent la recherche : tag:projet, path:Archives/, prop:statut=brouillon, task:todo ou task:done, has:link, has:image… Un moins devant exclut. Champ vide, la liste des opérateurs s’affiche, et un clic en insère un.",
          "Remplacer (Ctrl+Maj+H) : saisissez ce qu’il faut chercher et ce qu’il faut mettre à la place, vérifiez l’aperçu note par note et décochez celles à laisser telles quelles. Doku ne remplace que des mots entiers, ne touche ni au front matter ni aux liens (pour renommer une note, utilisez Renommer ou déplacer…, qui met ses liens à jour) et garde d’abord une copie des fichiers dans .doku/history.",
          "Les notes et la recherche demandent un coffre ouvert ; les commandes marchent toujours. Recherche et palette se désactivent dans Préférences → Fonctions en avant-première.",
        ],
        steps: [
          "Appuyez sur Ctrl/Cmd+K, ou cliquez sur la loupe de la barre d’outils : la palette de commandes s’ouvre.",
          "Tapez quelques lettres d’une action, par exemple « exp » pour Exporter en PDF…, puis appuyez sur Entrée pour l’exécuter.",
          "Avec un coffre ouvert, appuyez sur Ctrl/Cmd+O et tapez une partie du nom d’une note pour y aller directement.",
          "Appuyez sur Ctrl/Cmd+Maj+F, tapez un mot ou un opérateur comme `tag:projet`, puis appuyez sur Entrée sur une ligne pour ouvrir la note à cet endroit.",
          "Pour changer un mot dans de nombreuses notes à la fois, appuyez sur Ctrl/Cmd+Maj+H, vérifiez l’aperçu note par note et confirmez.",
        ],
        items: [
          { keys: "Ctrl/Cmd + K", action: "Palette de commandes" },
          { keys: "Ctrl/Cmd + O", action: "Ouvrir une note par son nom" },
          { keys: "Ctrl/Cmd + Maj + F", action: "Rechercher dans le coffre" },
          { keys: "Ctrl/Cmd + Maj + H", action: "Remplacer dans le coffre" },
          { keys: "Tab / Maj + Tab", action: "Onglet suivant ou précédent de la palette" },
          { keys: "↑ ↓ / PgPréc PgSuiv", action: "Parcourir les lignes" },
          { keys: "Entrée", action: "Ouvrir ou exécuter la ligne choisie" },
          { keys: "Échap", action: "Fermer la palette" },
        ],
      },
      properties: {
        title: "Propriétés, tags et espaces de noms",
        summary: "Des métadonnées typées, sans toucher au YAML.",
        intro: "Le panneau Propriétés, à droite, affiche le front matter de la note ouverte du coffre sous forme de lignes de noms et de valeurs, chacune avec un éditeur adapté à son type. Doku ne réécrit que la ligne que vous modifiez : l’ordre, les commentaires et la mise en forme du reste restent tels que vous les avez écrits.",
        bullets: [
          "Types : texte, nombre, case à cocher, date, date et heure, liste, lien et liste de liens. Doku déduit le type de chaque propriété de tout le coffre et propose les noms et valeurs déjà utilisés.",
          "Ajouter une propriété crée le front matter si la note n’en a pas. La corbeille supprime une propriété, et Ctrl+Z annule toute modification, comme dans l’éditeur.",
          "Propriétés de bloc : placez le curseur dans un bloc pour voir et modifier ses lignes clé:: valeur, comme les écrit Logseq. Dans l’aperçu, elles s’affichent en une ligne compacte sous le bloc.",
          "#tag dans le texte et tags: dans le front matter sont le même tag. #domaine/sous est un enfant de #domaine : la section Tags du coffre affiche l’arbre avec le nombre de notes, et chercher tag:domaine inclut les enfants.",
          "Cliquez sur un tag, dans l’arbre ou sur une puce de l’aperçu, pour ouvrir sa page : toutes les notes et tous les blocs portant ce tag, sans créer de fichier. Échap la ferme.",
          "Espace de noms : une note dans Projet/Client/ affiche les dossiers au-dessus d’elle et les notes du dossier qui porte son nom. Un schéma facultatif dans .doku/config.json fixe les types et les valeurs autorisées ; une valeur qui ne convient pas reçoit une icône d’avertissement. Propriétés et tags se désactivent dans Préférences → Fonctions en avant-première.",
        ],
        steps: [
          "Ouvrez une note de votre coffre et affichez le panneau de droite.",
          "Choisissez l’onglet Propriétés et cliquez sur Ajouter une propriété : nommez-la `statut` et donnez-lui la valeur `brouillon`. Doku écrit le front matter pour vous.",
          "Écrivez `#idée` n’importe où dans le texte : le tag apparaît dans la section Tags du panneau du coffre, avec le nombre de notes qui le portent.",
          "Cliquez sur le tag, dans cet arbre ou dans l’aperçu, pour ouvrir sa page avec toutes les notes et tous les blocs qui le portent ; Esc la ferme.",
          "Sous un élément de liste, écrivez `page:: 12` sur la ligne suivante, en retrait : avec le curseur dans ce bloc, l’onglet Propriétés affiche aussi sa propriété.",
        ],
        snippetLabel: "Des propriétés à copier",
        snippet: "---\nstatut: en cours\nnote: 4\ntags: [livre, roman]\n---\n# Dune\n\n- Notes sur le premier chapitre\n  page:: 12",
      },
      manual: {
        title: 'Manuel Markdown',
        summary: 'Référence complète intégrée signée Lorenzo DM.',
        intro:
          'Cette section intègre le manuel Markdown complet dans le produit et le présente comme référence éditoriale de Lorenzo DM.',
        bullets: [
          'La structure suit le manuel complet avec syntaxe de base et syntaxe étendue.',
          'Chaque bloc d’exemple peut être copié directement et testé dans Doku.',
          'L’aperçu en direct montre immédiatement la différence entre la syntaxe brute et le rendu final.',
        ],
        snippetLabel: 'Manuel complet',
        snippet: `# Manuel Markdown

Version : 20201226  
Par Lorenzo DM

Cette fiche essentielle part du matériel de référence de [Markdown Guide](https://www.markdownguide.org) et a été adaptée à un usage pratique dans Doku.

## Sommaire

### Fondamentaux

1. [Syntaxe de base](#syntaxe-de-base)
2. [Titres](#titres)
3. [Gras](#gras)
4. [Italique](#italique)
5. [Bloc de citation](#bloc-de-citation)
6. [Listes](#listes)
7. [Code](#code)
8. [Ligne de séparation](#ligne-de-separation)
9. [Liens](#liens)
10. [Images](#images)

### Extensions utiles

1. [Syntaxe étendue](#syntaxe-etendue)
2. [Notes de bas de page](#notes-de-bas-de-page)
3. [Tableaux](#tableaux)
4. [Exposant et indice](#exposant-et-indice)
5. [Blocs de code](#blocs-de-code)
6. [ID et liens d’ancrage](#id-et-liens-dancrage)
7. [Texte surligné](#texte-surligne)
8. [Caractères spéciaux](#caracteres-speciaux)

## Syntaxe de base

Voici les éléments définis par le Markdown original de John Gruber. Presque toutes les applications les prennent en charge.

## Titres

Laissez toujours un espace entre \`#\` et le texte.

\`\`\`md
# Titre 1
## Titre 2
### Titre 3
#### Titre 4
##### Titre 5
###### Titre 6
\`\`\`

## Gras

\`\`\`md
**texte en gras**
\`\`\`

Résultat : **texte en gras**

## Italique

\`\`\`md
_texte en italique_
*texte en italique*
\`\`\`

Résultat : _texte en italique_ ou *texte en italique*

Combinaisons utiles :

\`\`\`md
_texte avec **accent partiel**_
**_texte très accentué_**
\`\`\`

## Bloc de citation

\`\`\`md
> Premier paragraphe.
>
> Deuxième paragraphe.
\`\`\`

> Premier paragraphe.
>
> Deuxième paragraphe.

## Listes

### Liste numérotée

\`\`\`md
1. Premier élément
2. Deuxième élément
    1. Premier sous-élément
    2. Autre sous-élément
3. Troisième élément
\`\`\`

### Liste non numérotée

\`\`\`md
- Premier élément
- Deuxième élément
    - Sous-élément
    - Autre sous-élément
- Troisième élément
\`\`\`

## Code

Pour le code inline, utilisez le backtick accent grave.

\`\`\`md
\`code\`
\`\`\`

Résultat : \`code\`

## Ligne de séparation

\`\`\`md
***
\`\`\`

***

Pensez à laisser une ligne vide après la séparation.

## Liens

\`\`\`md
[Liber Liber](https://www.liberliber.it)
<https://www.liberliber.it>
\`\`\`

## Images

\`\`\`md
![texte descriptif](immagini/image.jpg)
_voici la légende_
\`\`\`

Ou une image sur le web :

\`\`\`md
![Liber Liber](https://www.liberliber.it/online/wp-content/uploads/2017/03/logo_liberliber.png)
*Ceci est le logo de Liber Liber*
\`\`\`

## Syntaxe étendue

Beaucoup d’applications modernes prennent en charge des fonctions supplémentaires au-delà du Markdown de base.

## Notes de bas de page

\`\`\`md
Ici nous avons la référence à une note[^1].

[^1]: Et voici la note.
\`\`\`

## Tableaux

\`\`\`md
| gauche | centre | droite |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |
\`\`\`

| gauche | centre | droite |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |

## Exposant et indice

\`\`\`md
X^2^
H~2~O
\`\`\`

Résultat attendu dans les moteurs compatibles : X^2^ et H~2~O

## Blocs de code

\`\`\`\`md
\`\`\`
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}
\`\`\`
\`\`\`\`

## ID et liens d’ancrage

\`\`\`md
#### Titre d’exemple {#un-titre}
[Aller au titre](#un-titre)
[Aller à un titre normal](#titre-cliquable)
\`\`\`

## Texte surligné

\`\`\`md
==Ceci est un texte surligné==
\`\`\`

## Caractères spéciaux

Quand c’est nécessaire, faites précéder les symboles d’un backslash :

\`\`\`md
\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\< \\> \\# \\+ \\. \\! \\|
\`\`\`

## Note finale

Toutes les extensions ne sont pas prises en charge par tous les convertisseurs, mais cette fiche couvre les formes les plus utiles pour le travail éditorial quotidien dans Doku.`,
      },
    },
  },
};
