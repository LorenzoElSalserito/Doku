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
      draftHint: 'Enregistrez ce brouillon pour transformer le panneau gauche en véritable explorateur de workspace.',
      openFolder: 'Dossier courant',
      newFile: 'Nouveau fichier',
      newFolder: 'Nouveau dossier',
      newFilePrompt: 'Nom du nouveau fichier Markdown',
      newFolderPrompt: 'Nom du nouveau dossier',
      createFileError: 'Impossible de créer le fichier. Vérifiez le nom puis réessayez.',
      createFolderError: 'Impossible de créer le dossier. Vérifiez le nom puis réessayez.',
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
    editorTitle: 'L’éditeur arrive au prochain sprint',
    editorBody:
      'Cette shell fixe les proportions, les transitions et le calme nécessaires au vrai workspace Markdown.',
    editorHint: 'Prochain sprint : Monaco, ouverture/enregistrement et première page éditable.',
    editorLoading: 'Préparation de la page…',
    editorErrorTitle: 'Impossible de charger le document',
    editorErrorBody: 'Vérifiez le chemin du fichier ou rouvrez-le depuis le launcher.',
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
    zoomHint: 'Agrandit toute l’interface sans changer la police Doku selectionnee.',
    restartNotice: 'Redemarrez Doku pour appliquer proprement les changements visuels.',
    fontLabel: 'Typographie',
    fontHint: 'Toutes les polices sont incluses dans Doku et fonctionnent hors ligne, regroupées par type.',
    fontLoading: 'Chargement des polices système…',
    fontDefault: 'Police Doku par défaut',
    fontLatexNotice: 'L’export PDF utilise la même police pour le texte ; le code reste à chasse fixe (JetBrains Mono si la police choisie ne l’est pas).',
    fontProfileLabel: 'Configuration des polices',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF et apercu',
    fontMonoLabel: 'Code',
    fontAccessibilityLabel: 'Accessibilite',
    fontAccessibilityMode: 'Utiliser la police accessible dans l’interface et la zone d’ecriture',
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
          label: 'Propriétés et étiquettes',
          description: 'Front matter typé, étiquettes et espaces de noms.',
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
      readyAnnouncement: 'Index prêt : {{count}} notes',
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
    notInVault: 'Ouvrez une note du vault pour voir qui la mentionne.',
    countLabel: '{{count}} références',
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
    rootFolder: 'Dossier racine du vault',
    filesHeading: 'Notes à mettre à jour',
    noFiles: 'Aucune autre note ne renvoie ici : seul le fichier change.',
    fileLinks: '{{count}} liens',
    renameConfirm: 'Renommer et mettre à jour',
    cancel: 'Annuler',
    snapshotNote: 'Avant d’écrire, Doku garde une copie de chaque fichier dans .doku/history.',
    renameDone: 'Note renommée, {{count}} notes mises à jour.',
    planning: 'Recherche des liens à mettre à jour…',
    missingNote: 'Note inexistante : cliquez pour la créer',
    createConfirmTitle: 'Créer cette note ?',
    createConfirmBody: 'Doku crée « {{name}} » dans {{folder}}.',
    create: 'Créer',
    ambiguous: 'Plusieurs notes portent ce nom : {{list}}. Ajoutez le dossier au lien.',
    aliasOf: 'alias de {{title}}',
    blockRef: 'bloc',
    followHint: 'Ctrl+clic pour ouvrir',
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
    resultsCount: '{{count}} sections',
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
          'Passez entre Écriture, Aperçu et Split selon le moment de rédaction ou de révision.',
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
        ],
        snippetLabel: 'Exemple Markdown',
        snippet: `# Chapitre un

Un paragraphe avec **accent** et \`code inline\`.

> Une citation brève pour donner le ton.

1. Première idée
2. Deuxième idée
3. Clôture`,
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
          { keys: "Ctrl/Cmd + clic sur un lien", action: "Ouvre la note liée (coffre)" },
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
          "Suivre : dans l’aperçu un clic suffit ; dans l’éditeur, Ctrl+clic (⌘+clic sur Mac). En vous arrêtant sur un lien, vous voyez le début de la note sans l’ouvrir.",
          "Un lien en pointillés mène à une note qui n’existe pas encore : cliquez et Doku demande s’il faut la créer, et où. C’est le moyen le plus rapide de faire grandir une idée.",
          "Références : dans le panneau de droite, l’onglet à l’icône de lien liste les notes qui renvoient à la note ouverte, avec la ligne du lien, et celles qui la nomment sans lien ; « Lier » transforme la mention en lien après confirmation.",
          "Renommer ou déplacer : Fichier → Renommer ou déplacer…, ou glissez la note sur un dossier. Doku liste d’abord les notes à mettre à jour, puis corrige tous les liens et garde une copie des fichiers dans .doku/history.",
          "Un `^id` en fin de ligne nomme ce bloc, pour le citer ailleurs avec `((id))` ou `[[Note#^id]]`. L’id reste dans le fichier mais ne s’affiche ni dans l’aperçu ni dans le PDF.",
          "Dans les PDF des notes du coffre, les liens se lisent comme du texte, sans adresse. Coffre et liens se désactivent dans Préférences → Fonctions en avant-première ; « Notes avec avertissements » sur la carte signale un front matter à corriger.",
        ],
        snippetLabel: "Une note à enregistrer dans votre coffre",
        snippet: `# Projet Alpha

Objectif : livrer la première version d’ici mars. ^objectif

Réunion de lancement dans [[Journal#Lundi]], détails dans le [[Plan|plan de travail]].
Idées encore à écrire : [[Risques]].

Dans une autre note, ((objectif)) reprend la phrase portant l’id.`,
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
