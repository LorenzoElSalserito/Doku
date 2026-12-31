import type { Dictionary } from '../keys.js';

export const es: Dictionary = {
  app: {
    name: 'Doku',
    loading: 'Abriendo el espacio de trabajo…',
    errorTitle: 'Algo salió mal.',
    unknownError: 'Error desconocido',
    skipToEditor: 'Saltar al editor',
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
    light: 'Claro',
    lightDescription: 'Warm Ivory — tono editorial diurno con acento azul',
    dark: 'Oscuro',
    darkDescription: 'Deep Slate — tono tenue con acento azul',
    custom: 'Personalizado',
    customDescription: 'Una paleta editorial definida por ti',
    system: 'Sistema',
    systemDescription: 'Sigue las preferencias del sistema',
  },
  wizard: {
    eyebrow: 'Te damos la bienvenida a Doku',
    steps: {
      language: 'Idioma',
      theme: 'Tema',
      font: 'Fuente',
      confirm: 'Listo',
    },
    language: {
      title: 'Elige tu idioma',
      subtitle: 'Doku hablará el idioma que prefieras. Puedes cambiarlo en cualquier momento.',
    },
    theme: {
      title: 'Elige la atmósfera',
      subtitle: 'Dos identidades editoriales de igual calidad. La vista previa se actualiza al instante.',
      previewHeading: 'Una página que vale la pena cuidar',
      previewBody:
        'Doku entiende la página como el corazón de tu oficio. Cada superficie, cada espacio y cada detalle tipográfico está pensado para que las palabras queden en primer plano.',
    },
    font: {
      title: 'Elige tu fuente de escritura',
      subtitle:
        'Elige la tipografía que Doku usará en interfaz, editor, vista previa y exportación PDF.',
      previewLabel: 'Vista previa',
      sampleText:
        'Un párrafo claro facilita leer, editar y exportar notas largas.',
    },
    confirm: {
      title: 'Todo listo — abre tu estudio',
      subtitle: 'Tus preferencias se guardan en este dispositivo.',
      languageLabel: 'Idioma',
      themeLabel: 'Tema',
      fontLabel: 'Fuente',
      nextSteps:
        'Después del asistente entras directamente en la página. Puedes cambiar estas opciones cuando quieras en Preferencias.',
    },
    actions: {
      back: 'Atrás',
      next: 'Continuar',
      finish: 'Entrar en Doku',
    },
  },
  workspace: {
    breadcrumbHome: 'Inicio',
    breadcrumbWorkspace: 'Workspace',
    untitledDocument: 'Documento sin título',
    statusLocal: 'Local-first',
    statusReady: 'Shell lista',
    documentTitleLabel: 'Título del documento',
    documentTitlePlaceholder: 'Título del documento',
    leftPanelLabel: 'Panel izquierdo',
    rightPanelLabel: 'Panel derecho',
    guide: 'Guía',
    export: 'Exportar',
    settings: 'Preferencias',
    info: 'Acerca de',
    fileMenu: {
      trigger: 'Archivo',
      newDocument: 'Nuevo documento',
      openFile: 'Abrir archivo…',
      recentHeading: 'Recientes',
      recentEmpty: 'Sin documentos recientes',
      openVault: 'Abrir bóveda…',
      closeVault: 'Cerrar bóveda',
      recentVaultsHeading: 'Bóvedas recientes',
    },
    tabs: {
      label: 'Documentos abiertos',
      close: 'Cerrar documento',
      closeDirtyConfirm: 'Este documento tiene cambios sin guardar. ¿Cerrar de todos modos?',
      closeDirtyTitle: '¿Cerrar sin guardar?',
      closeDirtyAction: 'Cerrar sin guardar',
      closeDirtyCancel: 'Seguir editando',
      missingDocumentFile: 'El archivo ya no está disponible en el disco.',
      reopenFromDisk: 'Reabrir desde disco',
      scrollPrev: 'Desplazar pestañas a la izquierda',
      scrollNext: 'Desplazar pestañas a la derecha',
    },
    quickActions: {
      toggleShow: 'Mostrar acciones rápidas',
      toggleHide: 'Ocultar acciones rápidas',
      barLabel: 'Acciones rápidas Markdown',
      tableButton: 'Tabla',
      tableRows: 'Filas',
      tableColumns: 'Columnas',
      tableInsert: 'Insertar tabla',
      h1: 'H1',
      h2: 'H2',
      bold: 'Negrita',
      italic: 'Cursiva',
      link: 'Enlace',
      image: 'Imagen',
      bulletList: 'Viñetas',
      orderedList: 'Numerada',
      checklist: 'Checklist',
      quote: 'Cita',
      inlineCode: 'Código inline',
      codeBlock: 'Bloque código',
      inlineFormula: 'Fórmula inline',
      formulaBlock: 'Bloque fórmula',
      divider: 'Separador',
      mermaidDiagram: 'Diagrama',
      markmapMindmap: 'Mapa mental',
      chartBlock: 'Gráfico',
    },
    immersive: {
      enter: 'Modo inmersivo',
      exit: 'Salir del modo inmersivo',
    },
    contentColors: {
      button: 'Colores',
      title: 'Colores del contenido',
      link: 'Enlaces',
      heading: 'Títulos',
      code: 'Bloques de código',
      quote: 'Citas',
      tableHeader: 'Cabecera de tablas',
      tableText: 'Texto de tablas',
      math: 'Fórmulas',
      readable: 'También se usan en el PDF Web/impresión. Si un color se lee mal en la página, Doku lo aclara o lo oscurece.',
      reset: 'Restablecer',
    },
    previewZoom: {
      label: 'Zoom de vista previa',
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
      reset: 'Restablecer zoom',
      fitWidth: 'Ajustar al ancho',
      fitPage: 'Ajustar al alto',
    },
    previewInvert: {
      invert: 'Invertir los colores de la vista previa',
      restore: 'Restaurar los colores de la vista previa',
    },
    visualBlocks: {
      loading: 'Cargando bloque visual…',
      fallback: 'Bloque visual',
      errorTitle: 'Bloque visual no válido',
      footnoteBack: 'Volver a la llamada de la nota',
      mermaidLabel: 'Diagrama Mermaid',
      markmapLabel: 'Mapa mental Markmap',
      chartLabel: 'Gráfico Recharts',
    },
    workspaceExplorer: {
      title: 'Workspace',
      body: 'Los archivos de la carpeta actual permanecen cerca para que te muevas por el proyecto sin salir de la página.',
      empty: 'Todavía no hay archivos visibles en esta carpeta.',
      unreadable: 'No se ha podido leer esta carpeta. Comprueba que siga ahí y que puedas abrirla.',
      draftHint: 'Guarda este borrador para convertir el panel izquierdo en un explorador real del workspace.',
      openFolder: 'Carpeta actual',
      newFile: 'Nuevo archivo',
      newFolder: 'Nueva carpeta',
      newFilePrompt: 'Nombre del nuevo archivo Markdown',
      newFolderPrompt: 'Nombre de la nueva carpeta',
      createFileError: 'No se pudo crear el archivo. Revisa el nombre e inténtalo de nuevo.',
      createFolderError: 'No se pudo crear la carpeta. Revisa el nombre e inténtalo de nuevo.',
      openCreatedError: 'El archivo se creó, pero no se pudo abrir. Ábrelo desde la lista de la carpeta.',
      cancel: "Cancelar",
      create: "Crear",
      directory: 'Carpeta',
      markdown: 'Archivo Markdown',
      asset: 'Asset',
      other: 'Archivo',
    },
    inspector: { label: 'Inspector', document: 'Documento' },
    moreActions: 'Más',
    projectPanelTitle: 'Tu segunda mente',
    projectPanelBody:
      'Este lado alojará navegación, secciones recientes y contexto del proyecto. Por ahora define ritmo, jerarquía y aire.',
    projectPanelMeta: 'El ancho del panel ya se guarda entre sesiones.',
    outlineTitle: 'Placeholder de estructura',
    outlineBody: 'Aquí tienes títulos, estructura y saltos rápidos para moverte por el contenido sin perder el contexto.',
    notesTitle: 'Placeholder de contexto',
    notesBody: 'Notas, metadatos y contexto editorial pueden vivir en este lado sin quitar protagonismo a la página.',
    previewTitle: 'Placeholder de preview',
    previewBody: 'Exportaciones, controles de estilo y ayudas de lectura llegarán aquí gradualmente.',
    editorEyebrow: 'Área de escritura',
    editorBody:
      'Esta shell fija proporciones, transiciones y la calma necesarias para el verdadero workspace Markdown.',
    editorLoading: 'Preparando la página…',
    editorErrorTitle: 'No se pudo cargar el documento',
    editorErrorBody: 'Comprueba la ruta del archivo o vuelve a abrirlo desde el launcher.',
    outsideEditKept: 'Esta nota también cambió fuera del editor, en las mismas líneas. Se ha conservado tu texto; la otra versión está en el historial de la nota.',
    outsideEditReplaced: 'Este archivo también cambió fuera del editor. Se ha conservado tu versión, que ha sustituido a la otra.',
    leaveUnsavedTitle: '¿Cerrar sin guardar?',
    leaveUnsavedMessage:
      'Algunos cambios no se han podido guardar. Comprueba que la carpeta esté disponible y que puedas escribir en ella. Si cierras Doku ahora, esos cambios se perderán.',
    leaveUnsavedConfirm: 'Cerrar sin guardar',
    leaveUnsavedCancel: 'Mantener Doku abierto',
    missingDocumentNotice:
      'El documento seleccionado ya no está disponible. Doku mantuvo la pestaña abierta y eliminó la referencia obsoleta de los recientes.',
    save: 'Guardar',
    saveAs: 'Guardar como',
    writeMode: 'Escribir',
    previewMode: 'Vista previa',
    splitMode: 'Split',
    previewEyebrow: 'Vista previa',
    previewEmpty: 'Empieza a escribir y la vista editorial aparecerá aquí.',
    imageDropzoneEyebrow: 'Soltar imagen',
    imageDropzoneTitle: 'Suelta la imagen para importarla en este documento.',
    imageImportSuccess: 'Imagen añadida: {{fileName}}',
    imageImportSaveFirst: 'Guarda el documento antes de importar imágenes.',
    imageImportUnsupported: 'Este formato de imagen no es compatible.',
    imageImportMissingSource: 'La imagen seleccionada ya no está disponible.',
    imageImportAllocationFailed: 'Doku no pudo reservar una ruta local limpia para la imagen.',
    savedStatus: 'Guardado',
    dirtyStatus: 'Cambios sin guardar',
    savingStatus: 'Guardando…',
    errorStatus: 'Error al guardar',
    savedAtLabel: 'Último guardado',
    autosaveLabel: 'Autoguardado activo',
    draftLabel: 'Borrador',
    fileLabel: 'Archivo Markdown',
    wordCountLabel: 'Palabras',
    charCountLabel: 'Caracteres',
    recentDocumentsTitle: 'Documentos recientes',
    recentDocumentsBody: 'Vuelve rápido a las páginas que tocaste más recientemente.',
    sessionBody: 'Una lectura rápida del guardado, la vista activa y el estado local del documento.',
    sessionUpdatedLabel: 'Actualizado',
    sessionViewModeLabel: 'Vista',
    sessionStorageLabel: 'Almacenamiento',
    sessionStorageDraft: 'Borrador local',
    sessionStorageFile: 'Archivo vinculado',
    untitledPlaceholderBody: 'Una página en blanco, lista para la primera línea.',
    leftPanelToggleCollapse: 'Cerrar panel izquierdo',
    leftPanelToggleExpand: 'Abrir panel izquierdo',
    rightPanelToggleCollapse: 'Cerrar panel derecho',
    rightPanelToggleExpand: 'Abrir panel derecho',
    resizeLeftPanel: 'Redimensionar panel izquierdo',
    resizeRightPanel: 'Redimensionar panel derecho',
  },
  settings: {
    sections: {
      navLabel: 'Secciones de preferencias',
      general: 'General',
      appearance: 'Apariencia',
      files: 'Archivos',
      advanced: 'Avanzado',
    },
    title: 'Preferencias',
    subtitle: 'Todo permanece en este dispositivo.',
    languageLabel: 'Idioma',
    languageHint: 'Se aplica al instante, sin reiniciar.',
    themeLabel: 'Tema',
    themeHint: 'Claro, oscuro o siguiendo el sistema.',
    zoomLabel: 'Zoom de la app',
    zoomHint: 'Escala toda la interfaz sin cambiar la fuente de Doku seleccionada.',
    restartNotice: 'Reinicia Doku para aplicar los cambios visuales de forma limpia.',
    fontLabel: 'Tipografía',
    fontHint: 'Todas las fuentes vienen incluidas en Doku y funcionan sin conexión, agrupadas por tipo.',
    fontLoading: 'Cargando fuentes del sistema…',
    fontDefault: 'Predeterminado de Doku',
    fontLatexNotice: 'La exportación PDF usa la misma fuente para el texto; el código sigue siendo monoespaciado (JetBrains Mono si la fuente elegida no lo es).',
    fontProfileLabel: 'Configuración de fuentes',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF y vista previa',
    fontMonoLabel: 'Código',
    fontAccessibilityLabel: 'Accesibilidad',
    fontAccessibilityMode: 'Usar la fuente accesible en la interfaz y el área de escritura',
    fontProfiles: {
      professional: 'Profesional',
      allPurpose: 'Multiuso',
    },
    openDefaultApps: 'Abrir preferencias de apps predeterminadas',
    defaultAppLabel: 'App predeterminada para archivos .md',
    defaultAppsHint: 'También puedes configurar Doku como app predeterminada para archivos .md desde los ajustes del sistema.',
    uninstallPreparationLabel: 'Preparación para la desinstalación',
    uninstallPreparationButton: 'Preparación para la desinstalación',
    uninstallPreparationWorking: 'Limpiando…',
    uninstallPreparationHint:
      'Elimina ajustes, autoguardados, logs y datos locales de Doku, y después cierra la app. Úsalo antes de desinstalar.',
    uninstallPreparationConfirm:
      '¿Eliminar definitivamente todos los datos de usuario de Doku y cerrar la app?',
    uninstallPreparationTitle: '¿Eliminar todos los datos de Doku?',
    uninstallPreparationAction: 'Eliminar y cerrar',
    uninstallPreparationCancel: 'Cancelar',
    vault: {
      title: 'Bóveda',
      reopenLast: 'Reabrir la última bóveda al iniciar',
      reopenLastHint: 'Si la bóveda ya no está disponible, Doku se abre igualmente en tu último documento.',
    },
    previewFeatures: {
      title: 'Funciones en vista previa',
      hint: 'Las funciones de la v2. Las terminadas están activas por defecto; puedes desactivarlas cuando quieras. Ninguna modifica tus archivos sin preguntarte.',
      flags: {
        vault: {
          label: 'Bóveda',
          description: 'Abre una carpeta como bóveda con un índice local de todas las notas.',
        },
        links: {
          label: 'Enlaces y retroenlaces',
          description: '[[Wikilinks]], alias, retroenlaces y cambios de nombre seguros.',
        },
        search: {
          label: 'Búsqueda y paleta de comandos',
          description: 'Búsqueda de texto completo con operadores, cambio rápido y paleta de comandos.',
        },
        properties: {
          label: 'Propiedades y etiquetas',
          description: 'Front matter tipado, etiquetas y espacios de nombres.',
        },
        outline: {
          label: 'Esquema y bloques',
          description: 'Bloques al estilo Logseq con id, referencias e incrustaciones.',
        },
        journal: {
          label: 'Diario y tareas',
          description: 'Notas diarias, marcadores de tareas, fechas programadas y límite, agenda.',
        },
        queries: {
          label: 'Consultas y vistas',
          description: 'Consultas guardadas como lista, tabla, kanban, calendario y galería.',
        },
        templates: {
          label: 'Plantillas',
          description: 'Plantillas, fragmentos y variables.',
        },
        graph: {
          label: 'Grafo',
          description: 'Grafo global y local de las notas enlazadas.',
        },
        cards: {
          label: 'Tarjetas',
          description: 'Tarjetas y huecos con repetición espaciada.',
        },
        canvas: {
          label: 'Lienzo',
          description: 'Lienzo infinito guardado como JSON Canvas.',
        },
        pdf: {
          label: 'Visor de PDF',
          description: 'Lee y anota PDF dentro de la bóveda.',
        },
        history: {
          label: 'Historial y papelera',
          description: 'Historial local de versiones con diferencias, restauración y papelera.',
        },
        scripts: {
          label: 'Automatizaciones locales',
          description: 'Scripts locales aislados con una API restringida.',
        },
        import: {
          label: 'Importar y exportar',
          description: 'Importa desde Obsidian, Logseq y Notion; PDF de libro y sitio estático.',
        },
      },
    },
    customThemeOpen: 'Editar tema personalizado',
    customThemeHint: 'Ajusta los tokens principales de la paleta y aplícalos a Doku.',
    close: 'Hecho',
    customTheme: {
      title: 'Tema personalizado',
      adjusted: 'Ajustado para la legibilidad: {{ratio}}:1',
      subtitle: 'Crea tu propia paleta editorial y aplícala sin reiniciar la aplicación.',
      reset: 'Restablecer',
      apply: 'Aplicar',
      close: 'Cerrar',
      modeLabel: 'Base del tema',
      previewLabel: 'Vista previa',
      fields: {
        base: 'Base',
        surface: 'Surface',
        elevated: 'Elevated',
        accent: 'Accent',
        accentSoft: 'Accent soft',
        textPrimary: 'Texto primario',
        textSecondary: 'Texto secundario',
        border: 'Borde',
        focusRing: 'Focus ring',
      },
    },
  },
  defaultAppPrompt: {
    title: 'Configurar Doku como app predeterminada para archivos .md',
    subtitle: 'Doku solo abrirá las preferencias del sistema. No cambiará nada en silencio.',
    openPreferences: 'Abrir preferencias del sistema',
    notNow: 'Ahora no',
    dontAskAgain: 'No volver a preguntar',
    linuxHint: 'En Linux, la ruta exacta depende de tu entorno de escritorio.',
  },
  exportDialog: {
    title: 'Exportar PDF',
    subtitle: 'Elige el perfil PDF más adecuado para este documento y genéralo localmente.',
    profileLabel: 'Perfil PDF',
    profiles: {
      lualatex: {
        label: 'Tipográfico',
        title: 'PDF tipográfico',
        description:
          'Más editorial y cercano a la página impresa. Ideal cuando importan la jerarquía, el ritmo serif y el tono de libro.',
      },
      weasy: {
        label: 'Web/impresión',
        title: 'PDF estilo web',
        description:
          'Más cercano a HTML y print CSS. Útil cuando quieres una página moderna, parecida al navegador.',
      },
    },
    documentLabel: 'Documento',
    outputLabel: 'Ruta de salida',
    outputHint: 'Doku está preparando el PDF y guardándolo en el destino elegido.',
    confirm: 'Exportar PDF',
    exporting: 'Exportando…',
    close: 'Cerrar',
    successTitle: 'Exportación completada',
    successBody: 'El PDF se generó correctamente en esta ruta.',
    errorTitle: 'La exportación falló',
    errorGeneric: 'La exportación PDF falló antes de generar el archivo.',
    errorGlibc:
      'La exportación PDF necesita una biblioteca C más reciente que la de este sistema Linux: glibc {{required}} o posterior, y este sistema tiene la {{system}}. Actualiza el sistema o usa Doku en una versión de Linux más reciente.',
    resultEngineLabel: 'Perfil usado',
    capturing: 'Generando diagramas y gráficos para el PDF…',
    visualNote: 'Los diagramas Mermaid, los mapas Markmap y los gráficos se incrustan como imágenes, exactamente como los muestra la vista previa.',
    a4Note: 'Hoja A4, márgenes de encuadernación espejados, números de página: el PDF coincide con la página de la vista previa.',
  },
  vault: {
    empty: {
      title: 'Ninguna bóveda abierta',
      body: 'Abre una carpeta para enlazar, buscar y reencontrar tus notas. Puedes seguir escribiendo documentos sueltos como siempre.',
      action: 'Abrir bóveda…',
      moreRecent: 'Más en el menú Archivo',
    },
    counts: {
      label: 'Contenido de la bóveda',
      notes: 'Notas',
      tags: 'Etiquetas',
      openTasks: 'Tareas abiertas',
      warnings: 'Notas con avisos',
      warningsHint: 'Front matter no válido: estas notas están indexadas, pero conviene revisar sus propiedades.',
    },
    sections: {
      files: 'Archivos',
    },
    index: {
      opening: 'Abriendo la bóveda…',
      indexing: 'Indexando · {{indexed}} de {{total}} notas',
      indexingUnknown: 'Indexando…',
      reconciling: 'Actualizando el índice…',
      ready: 'Índice actualizado',
      readyAnnouncement: 'Índice listo. Notas: {{count}}',
    },
    errors: {
      title: 'No se puede leer la bóveda',
      'not-found': 'La bóveda «{{name}}» ya no está disponible en esta ubicación.',
      'not-a-directory': 'Este elemento no es una carpeta. Elige una carpeta para usarla como bóveda.',
      'permission-denied': 'Doku no tiene permiso para leer esta carpeta.',
      'index-failed': 'Algo salió mal durante la indexación. Tus notas no se han modificado.',
      'outside-vault': 'Este archivo está fuera de la bóveda abierta.',
      'no-vault-open': 'Algo salió mal durante la indexación. Tus notas no se han modificado.',
      'already-exists': 'Ya existe un elemento con este nombre.',
      'invalid-name': 'Este nombre no se puede usar para un archivo.',
      'invalid-request': 'Solicitud no válida.',
      'stale-content': 'La nota ha cambiado mientras tanto: actualiza la lista y vuelve a intentarlo.',
      retry: 'Reintentar',
      removeRecent: 'Quitar de recientes',
    },
    announce: {
      opened: 'Bóveda «{{name}}» abierta',
    },
    warnings: {
      open: "Mostrar las notas con avisos ({{count}})",
      title: "Notas con avisos",
      body: "Su front matter tiene líneas que Doku no puede leer. Las notas siguen indexadas; abre una para corregirla.",
      close: "Cerrar",
      loading: "Cargando…",
      empty: "Ahora ninguna nota tiene avisos.",
      line: "línea {{line}}",
      codes: {
        "frontmatter-malformed": "Front matter ilegible",
        "frontmatter-unclosed": "Front matter sin cerrar",
      },
    },
  },
  info: {
    title: 'Doku',
    subtitle: 'Tu segunda mente',
    versionLabel: 'Versión',
    licenseLabel: 'Licencia',
    local: 'Todo permanece en este dispositivo.',
    support: {
      title: 'Apoya a Doku',
      body: 'Doku es gratuito, de código abierto y vive solo en tu dispositivo. Una donación lo mantiene así y financia las próximas funciones.',
      cta: 'Apóyame con una donación',
      note: 'Página segura de PayPal, se abre en el navegador.',
    },
    reportBug: 'Reportar un error',
    close: 'Cerrar',
  },
  links: {
    pane: 'Referencias',
    linkedTitle: 'Referencias enlazadas',
    unlinkedTitle: 'Referencias sin enlazar',
    filterLabel: 'Filtrar referencias',
    filterPlaceholder: 'Filtrar…',
    loading: 'Cargando referencias…',
    emptyLinked: 'Ninguna nota enlaza aquí todavía.',
    emptyUnlinked: 'Ninguna mención sin enlace.',
    emptyFilter: 'Ninguna referencia coincide con el filtro.',
    notInVault: 'Abre una nota de la bóveda para ver quién la menciona.',
    countLabel: '{{count}} referencias',
    countLabelOne: '{{count}} referencia',
    openNote: 'Abrir «{{note}}»',
    link: 'Enlazar',
    linkConfirmTitle: '¿Enlazar esta mención?',
    linkConfirmBody: 'En «{{note}}», el texto «{{text}}» se convierte en un enlace a «{{target}}». El texto visible no cambia.',
    linkDone: 'Mención enlazada.',
    unsavedBlocked: 'Guarda primero los cambios en: {{titles}}.',
    rename: 'Renombrar o mover…',
    renameTitle: 'Renombrar o mover la nota',
    renameSubtitle: 'Los enlaces de las demás notas se actualizan.',
    nameLabel: 'Nombre',
    folderLabel: 'Carpeta',
    rootFolder: 'Carpeta raíz de la bóveda',
    filesHeading: 'Notas que se actualizarán',
    noFiles: 'Ninguna otra nota enlaza aquí: solo cambia el archivo.',
    fileLinks: '{{count}} enlaces',
    fileLinksOne: "{{count}} enlace",
    renameConfirm: 'Renombrar y actualizar',
    cancel: 'Cancelar',
    snapshotNote: 'Antes de escribir, Doku guarda una copia de cada archivo en .doku/history.',
    renameDone: 'Nota renombrada. Notas actualizadas: {{count}}.',
    planning: 'Buscando los enlaces que actualizar…',
    missingNote: 'Nota inexistente: haz clic para crearla',
    missingPicture: "La bóveda no tiene ninguna imagen llamada {{name}}.",
    createConfirmTitle: '¿Crear esta nota?',
    createConfirmBody: 'Doku crea «{{name}}» en {{folder}}.',
    create: 'Crear',
    ambiguous: 'Varias notas se llaman así: {{list}}. Añade la carpeta al enlace.',
    aliasOf: 'alias de {{title}}',
    blockRef: 'bloque',
    followHint: 'Ctrl+clic para abrir',
    beside: {
      pane: "Nota al lado",
      open: "Abrir en una pestaña",
      close: "Cerrar",
      missing: "Esta nota o sección ya no está en la bóveda.",
    },
    blockReferences: {
      one: "1 referencia a este bloque",
      other: "{{count}} referencias a este bloque",
      only: "Solo las referencias a un bloque",
      all: "Mostrar todas",
    },
  },
  properties: {
    pane: "Propiedades",
    noteSection: "Nota",
    blockSection: "Bloque del cursor",
    namespaceSection: "Espacio de nombres",
    empty: "Esta nota aún no tiene propiedades.",
    blockEmpty: "Este bloque no tiene propiedades.",
    blockNone: "Coloca el cursor en un bloque para ver sus propiedades.",
    blockUntitled: "Bloque sin texto",
    noDocument: "Abre una nota para ver sus propiedades.",
    malformed: "Algunas líneas del front matter no se pueden leer; Doku las deja como están.",
    unclosed: "El front matter se abre con --- pero no se cierra: ciérralo en el editor para editar aquí las propiedades.",
    addProperty: "Añadir propiedad",
    addToBlock: "Añadir propiedad al bloque",
    keyLabel: "Nombre de la propiedad",
    keyPlaceholder: "Nombre, por ejemplo estado",
    add: "Añadir",
    cancel: "Cancelar",
    remove: "Quitar {{key}}",
    addItem: "Añadir un valor a {{key}}",
    addItemPlaceholder: "Añadir…",
    removeItem: "Quitar {{value}}",
    openLink: "Abrir {{note}}",
    linkPlaceholder: "Nombre de la nota",
    emptyValue: "Vacío",
    yes: "Sí",
    no: "No",
    types: {
      text: "Texto",
      number: "Número",
      boolean: "Casilla",
      date: "Fecha",
      datetime: "Fecha y hora",
      list: "Lista",
      link: "Enlace",
      linkList: "Enlaces",
    },
    mismatchType: "Tipo esperado: {{type}}. Este valor es de otro tipo.",
    mismatchValue: "Valor no permitido. Permitidos: {{values}}.",
    keyProblems: {
      empty: "Escribe un nombre.",
      invalid: "“{{key}}” no puede ser un nombre aquí: empieza con una letra o un dígito y evita “:” y “#” (en las propiedades de bloque, también los espacios).",
      duplicate: "“{{key}}” ya existe.",
    },
    schemaProblem: "Esquema de propiedades en .doku/config.json: {{detail}}",
    schemaProblems: {
      "invalid-json": "el archivo no es JSON válido.",
      "invalid-shape": "“properties” debe ser un objeto de nombres y tipos.",
      "unknown-type": "“{{key}}” tiene un tipo desconocido, “{{type}}”.",
      "invalid-entry": "“{{key}}” necesita un tipo y, si acaso, una lista de valores.",
    },
    namespaceLabel: "Dónde está esta nota",
    namespaceChildren: "Notas dentro",
  },
  tags: {
    section: "Etiquetas",
    treeLabel: "Etiquetas de la bóveda",
    empty: "Aún no hay etiquetas: escribe #etiqueta en una nota o tags: en su front matter.",
    notesCount: "Notas: {{count}}",
    summary: "Notas: {{notes}} · bloques etiquetados: {{blocks}}",
    close: "Cerrar la página de la etiqueta",
    children: "Dentro de esta etiqueta",
    noteTagged: "Nota entera",
    loading: "Cargando las notas…",
    pageEmpty: "Ninguna nota lleva ya esta etiqueta.",
    error: "No se pudieron leer las notas de esta etiqueta. Inténtalo de nuevo en un momento.",
    openTag: "Notas con la etiqueta #{{tag}}",
    openAtLine: "abrir en la línea {{line}}",
  },
  outline: {
    toggle: "Modo esquema",
    bullet: "Clic para ampliar el bloque · arrastra para moverlo con sus hijos",
    breadcrumb: "Ruta del bloque ampliado",
    wholeNote: "Nota completa",
    looseText: "Parte del texto está fuera de la lista: se queda como está escrito, pero no se pliega ni se mueve como un bloque.",
    convert: "Convertir en bloques",
    referenceCopied: "Copiado {{reference}}: pégalo en cualquier nota para mostrar este bloque.",
    referenceUnavailable: "Pon el cursor en un elemento de la lista para copiar su referencia.",
  },
  slash: {
    tableColumn: "Columna",
    items: {
      todo: "Tarea por hacer",
      doing: "Tarea en curso",
      later: "Tarea para luego",
      now: "Tarea para ahora",
      done: "Tarea hecha",
      today: "Fecha de hoy",
      tomorrow: "Fecha de mañana",
      yesterday: "Fecha de ayer",
      time: "Hora actual",
      scheduled: "Fecha programada",
      deadline: "Fecha límite",
      pageReference: "Enlace a una nota",
      blockReference: "Referencia a un bloque",
      pageEmbed: "Incrustar una nota",
      blockEmbed: "Incrustar un bloque",
      table: "Tabla",
      query: "Consulta",
      template: "Plantilla",
      card: "Tarjeta",
      cloze: "Cloze",
      quote: "Cita",
      code: "Bloque de código",
      note: "Recuadro de nota",
      tip: "Recuadro de consejo",
      important: "Recuadro importante",
      warning: "Recuadro de aviso",
      caution: "Recuadro de precaución",
    },
  },
  embeds: {
    from: "De {{title}}",
    loop: "Esta incrustación se contiene a sí misma, así que se muestra una sola vez.",
    missing: "Contenido incrustado no encontrado: puede que la nota, el bloque o el título se hayan renombrado o eliminado.",
    loading: "Cargando el contenido incrustado…",
    callouts: {
      note: "Nota",
      tip: "Consejo",
      important: "Importante",
      warning: "Aviso",
      caution: "Precaución",
    },
  },
  journal: {
    section: "Diario",
    today: "Hoy",
    view: "Diario",
    agenda: "Agenda",
    close: "Cerrar",
    calendar: "Calendario",
    previousMonth: "Mes anterior",
    nextMonth: "Mes siguiente",
    backToToday: "Volver a hoy",
    hasNote: "nota del día",
    dueCount: "Pendientes: {{count}}",
    overdue: "vencidas",
    dueOn: "Para el {{date}}",
    nothingDue: "Nada pendiente este día.",
    summary: "{{count}} notas diarias",
    summaryOne: "{{count}} nota diaria",
    noToday: "Todavía no hay nota para hoy.",
    createToday: "Escribir la nota de hoy",
    loadOlder: "Mostrar días anteriores",
    loading: "Cargando…",
    empty: "Aún no hay notas diarias: Ctrl/Cmd+Mayús+D abre la de hoy.",
    emptyDay: "Esta nota está vacía.",
    error: "Doku no ha podido leer este día.",
    dueTitle: "Vencimientos y programadas",
    dueHint: "De todas las notas de la bóveda; no se escribe en este archivo.",
    openNote: "Abrir {{title}}",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} tareas abiertas",
    summaryOne: "{{count}} tarea abierta",
    groupBy: "Agrupar por",
    groups: {
      none: "Fecha",
      note: "Nota",
      tag: "Etiqueta",
      priority: "Prioridad",
    },
    buckets: {
      overdue: "Vencidas",
      today: "Hoy",
      upcoming: "Próximos 7 días",
      later: "Más adelante",
      undated: "Sin fecha",
    },
    noTag: "Sin etiqueta",
    noPriority: "Sin prioridad",
    empty: "No hay tareas abiertas. Escribe TODO al inicio de un bloque o pulsa Ctrl/Cmd+Intro sobre él.",
    loading: "Cargando las tareas…",
    error: "Doku no ha podido leer las tareas.",
    openAt: "Abrir {{title}} en la línea {{line}}",
  },
  tasks: {
    markers: {
      TODO: "Por hacer",
      DOING: "En curso",
      LATER: "Más tarde",
      NOW: "Ahora",
      WAITING: "En espera",
      "IN-PROGRESS": "En curso",
      DONE: "Hecha",
      CANCELED: "Cancelada",
      CANCELLED: "Cancelada",
    },
    markDone: "Marcar como hecha: {{text}}",
    markOpen: "Marcar como no hecha: {{text}}",
    scheduled: "Programada",
    deadline: "Fecha límite",
    priority: "Prioridad {{priority}}",
    stale: "La nota ha cambiado entretanto, así que la tarea se ha quedado como estaba.",
    unsaved: "{{title}} tiene cambios sin guardar: completa la tarea en la nota abierta.",
    failed: "Doku no ha podido cambiar la tarea.",
    removeDate: "Quitar la fecha",
  },
  queries: {
    untitled: "Consulta",
    count: "{{count}} resultados",
    countOne: "1 resultado",
    countLimited: "{{count}} de {{total}} resultados",
    loading: "Ejecutando la consulta…",
    empty: "Nada coincide con esta consulta.",
    failed: "Doku no pudo ejecutar esta consulta.",
    openAsNote: "Abrir como nota",
    savedAs: "Guardada como {{title}} en la carpeta Views.",
    views: {
      list: "Lista",
      table: "Tabla",
      kanban: "Kanban",
      calendar: "Calendario",
      gallery: "Galería",
    },
    fields: {
      title: "Título",
      path: "Ruta",
      tags: "Etiquetas",
      created: "Creada",
      modified: "Modificada",
      text: "Bloque",
      task: "Tarea",
      priority: "Prioridad",
      scheduled: "Programada",
      deadline: "Fecha límite",
    },
    noValue: "Sin valor",
    yes: "Sí",
    no: "No",
    compact: "Filas compactas",
    sortBy: "Ordenar por {{field}}",
    resize: "Ancho de la columna {{field}}",
    editCell: "{{field}} de {{title}}",
    openNote: "Abrir {{title}}",
    moveHint: "Arrastra una tarjeta a otra columna, o pulsa Alt+← o Alt+→ sobre ella.",
    movedTo: "Movida a {{value}}.",
    month: "Mes",
    week: "Semana",
    previous: "Anterior",
    next: "Siguiente",
    today: "Hoy",
    openDay: "Abrir la nota del {{date}}",
    more: "+{{count}} más",
    dayHint: "Arrastra un elemento a otro día, o pulsa Alt con las flechas sobre él. Haz clic en un día para abrir su nota.",
    advanced: "Las consultas avanzadas (#+BEGIN_QUERY) no se admiten: la consulta se muestra como código. Reescríbela como {{query …}} o como bloque doku-query.",
    errorTitle: "Esta consulta tiene un error",
    errorAt: "Línea {{line}}, columna {{column}}",
    errors: {
      empty: "La consulta está vacía.",
      "too-long": "La consulta es demasiado larga.",
      "too-deep": "La consulta anida demasiados paréntesis.",
      "unclosed-paren": "Un paréntesis no está cerrado.",
      "unexpected-close": "Sobra un paréntesis de cierre.",
      "unclosed-string": "Unas comillas no están cerradas.",
      "unclosed-link": "Un [[enlace]] no está cerrado.",
      "unknown-filter": "Filtro desconocido: {{detail}}.",
      "missing-argument": "{{detail}} necesita un valor.",
      "bad-argument": "Valor no permitido aquí: {{detail}}.",
      "bad-date": "No es una fecha: {{detail}}. Escribe today, -7d, +2w o 2026-10-01.",
      "unknown-key": "Clave desconocida: {{detail}}. Usa from, where, sort, group, view, columns, limit, title o date.",
      "duplicate-key": "{{detail}} está escrito dos veces.",
      "bad-value": "Valor no permitido: {{detail}}.",
      "bad-line": "Escribe \"clave: valor\" o un elemento \"- item\" de una lista: {{detail}}.",
      "bad-condition": "Escribe una condición como \"campo operador valor\": {{detail}}.",
      "unknown-operator": "Operador desconocido: {{detail}}. Usa =, !=, <, <=, >, >=, contains, startswith, exists, between o in.",
      "kanban-group": "Un kanban necesita \"group:\" con la propiedad que forma las columnas.",
    },
    viewsTitle: "Vistas",
    noViews: "Aquí aparecen las notas hechas de una sola consulta.",
  },
  templates: {
    insertTitle: "Insertar plantilla",
    newTitle: "Nueva nota desde plantilla",
    search: "Buscar una plantilla",
    name: "Nombre de la nota",
    namePlaceholder: "Reunión con Acme",
    nameRequired: "Ponle un nombre a la nueva nota.",
    inFolder: "Carpeta: {{folder}}",
    root: "raíz de la bóveda",
    untitled: "Sin título",
    empty: "Todavía no hay plantillas. Las notas de la carpeta templates de la bóveda son plantillas.",
    noMatch: "Ninguna plantilla coincide.",
    loading: "Cargando…",
    count: "{{count}} plantillas",
    countOne: "1 plantilla",
    preview: "Vista previa",
    previewEmpty: "Elige una plantilla para verla aquí.",
    insert: "Insertar",
    create: "Crear nota",
    cancel: "Cancelar",
    created: "{{title}} creada desde {{template}}.",
    failed: "Doku no pudo usar esta plantilla.",
    exists: "Ya existe una nota con este nombre aquí.",
    invalidName: "Este nombre no se puede usar para una nota.",
    noEditor: "Abre una nota en el editor para insertar una plantilla.",
    hint: "↑ ↓ para elegir, Intro para confirmar, Esc para cerrar",
  },
  assistants: {
    title: "Asistentes de IA",
    description: "Permite que un asistente de este ordenador, como Claude o Codex, trabaje con una bóveda mediante MCP. Doku no comparte nada hasta que actives una bóveda aquí.",
    notice: "Lo que lee un asistente se envía a la empresa que lo gestiona.",
    empty: "Abre primero una bóveda: aparecerá aquí.",
    accessLabel: "Acceso a {{name}}",
    off: "Desactivado",
    read: "Lectura",
    write: "Lectura y escritura",
    readHint: "Puede buscar y leer las notas, no modificarlas.",
    writeHint: "También puede crear notas, añadir texto, definir propiedades y completar tareas. No puede eliminar ni renombrar. El texto anterior queda en el historial de la nota.",
    connect: "Conectar un asistente",
    formatLabel: "Asistente",
    others: "Otros",
    formats: {
      claude: "Ejecuta este comando en un terminal, una sola vez.",
      codex: "Añade estas líneas a ~/.codex/config.toml.",
      json: "Para Claude Desktop, Gemini CLI y otros asistentes: añade esto a su archivo de configuración MCP.",
    },
    configLabel: "Configuración para copiar",
    copy: "Copiar",
    copied: "Copiado",
    unavailable: "Doku no ha podido preparar el servidor para los asistentes. Reinicia Doku y vuelve a intentarlo.",
  },
  snippets: {
    title: "Fragmentos",
    description: "Textos que insertas a menudo. Cada uno es un comando de la paleta, con un atajo opcional, y admite las mismas variables que las plantillas.",
    empty: "Todavía no hay fragmentos.",
    add: "Añadir fragmento",
    untitled: "Nuevo fragmento",
    name: "Nombre",
    namePlaceholder: "Firma",
    shortcut: "Atajo",
    shortcutNone: "Ninguno",
    shortcutRecord: "Pulsa las teclas…",
    shortcutClear: "Quitar el atajo",
    body: "Texto",
    bodyHint: "Variables: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{today}}, {{title}}, {{selection}}, {{cursor}}, {{prop:key}}, {{uuid}}",
    remove: "Eliminar {{name}}",
    conflict: "{{shortcut}} ya lo usa {{command}}.",
    reserved: "{{shortcut}} ya sirve para editar texto (copiar, pegar, deshacer…): elige otro.",
    noEditor: "Abre una nota en el editor para insertar un fragmento.",
  },
  cards: {
    title: "Tarjetas",
    section: "Tarjetas",
    review: "Repasar",
    reviewTag: "Repasar #{{tag}}",
    counts: "Pendientes: {{due}} · nuevas: {{new}} · todas: {{total}}",
    tagCounts: "#{{tag}}: {{due}} pendientes de {{total}}",
    none: "Aún no hay tarjetas: añade #card a un bloque y escribe la respuesta en los bloques de debajo.",
    nothingDue: "Nada que repasar hoy.",
    progress: "Tarjeta {{current}} de {{total}}",
    show: "Mostrar la respuesta",
    noBack: "Esta tarjeta no tiene una respuesta debajo.",
    source: "De {{title}}",
    interval: "{{count}} d",
    intervalLabel: "Próximo repaso en días: {{count}}",
    doneTitle: "Sesión terminada",
    done: "Tarjetas repasadas: {{count}}",
    doneGrades: "Olvidadas {{again}} · difíciles {{hard}} · bien {{good}} · fáciles {{easy}}",
    close: "Cerrar",
    failed: "No se pudieron cargar las tarjetas.",
    saveFailed: "No se pudo guardar la respuesta.",
    unsaved: "«{{title}}» tiene cambios sin guardar: guárdala para conservar el progreso de esta tarjeta, o salta la tarjeta.",
    stale: "La tarjeta cambió en su nota después de empezar el repaso. Sáltala, o cierra el repaso y abre la nota.",
    skip: "Saltar",
    hidden: "respuesta oculta",
    macro: "Tarjetas: {{due}} por repasar de {{total}}",
    macroReview: "Repasar estas tarjetas",
    macroError: "Tarjetas: {{message}}",
    keys: "Espacio muestra la respuesta · de 1 a 4 responde",
    grades: {
      again: "Olvidada",
      hard: "Difícil",
      good: "Bien",
      easy: "Fácil",
    },
  },
  history: {
    title: "Historial",
    heading: "Historial de {{title}}",
    close: "Cerrar el historial",
    loading: "Leyendo el historial…",
    failed: "No se pudo leer el historial de esta nota.",
    versions: "Versiones",
    commits: "Commits de Git",
    noVersions: "Aún no hay versiones anteriores. Doku guarda una cada vez que la nota cambia.",
    versionAria: "Versión del {{time}}, {{size}}",
    commitAria: "Commit del {{time}} de {{author}}: {{subject}}",
    left: "Esta versión",
    right: "Ahora",
    same: "Esta versión es igual a la nota de ahora.",
    summary: "Líneas cambiadas: {{removed}} en esta versión, {{added}} ahora",
    unchanged: "Mostrar las líneas sin cambios ({{count}})",
    restore: "Restaurar esta versión",
    restoreTitle: "¿Restaurar la versión del {{time}}?",
    restoreMessage: "La nota vuelve a este texto. Lo que dice ahora se guarda en su historial.",
    restoreConfirm: "Restaurar",
    cancel: "Cancelar",
    restored: "Versión del {{time}} restaurada.",
    failedRestore: "No se pudo restaurar la versión.",
    openAsNote: "Abrir como nota nueva",
    openedAsNote: "Versión guardada como {{name}}.",
    copyName: "{{title}} (versión {{time}})",
    failedOpen: "No se pudo guardar la versión como nota.",
    noteUnsaved: "Guarda primero {{title}}: el historial trabaja sobre la nota guardada.",
    failedVersion: "No se pudo leer esta versión.",
    autoCommitAsk: "Esta bóveda pide un commit de Git cada {{minutes}} minutos. Doku solo los hace cuando lo permites en este ordenador.",
    autoCommitAllow: "Permitir en este ordenador",
    autoCommitOn: "Doku hace un commit de Git de esta bóveda cada {{minutes}} minutos en este ordenador.",
    autoCommitStop: "Detener los commits",
    autoCommitBlocked: "Esta bóveda pide un commit de Git cada {{minutes}} minutos, pero su repositorio ejecuta sus propios comandos de filtro o guarda sus datos de Git en otro lugar, así que Doku no hace commits automáticos aquí.",
    more: "Mostrar más líneas ({{count}})",
  },
  trash: {
    title: "Papelera",
    empty: "La papelera está vacía. Las notas eliminadas esperan aquí hasta que la vacíes.",
    moveToTrash: "Mover a la papelera",
    moved: "{{name}} está en la papelera.",
    restoreAria: "Restaurar {{name}}",
    restored: "{{name}} ha vuelto.",
    restoredAs: "{{name}} ha vuelto como {{path}}: su sitio estaba ocupado.",
    deleteAria: "Eliminar {{name}} definitivamente",
    deleteTitle: "¿Eliminar {{name}} definitivamente?",
    deleteMessage: "Sale de la bóveda y no se podrá restaurar.",
    emptyTrash: "Vaciar la papelera",
    emptyTitle: "¿Vaciar la papelera?",
    emptyMessage: "Todo lo que está en la papelera sale de la bóveda y no se podrá restaurar.",
    deleteConfirm: "Eliminar",
    cancel: "Cancelar",
    deletedAt: "Eliminado {{time}} de {{folder}}",
    root: "la raíz de la bóveda",
    failed: "No se pudo mover {{name}} a la papelera.",
    failedRestore: "No se pudo restaurar {{name}}.",
    failedDelete: "No se pudo eliminar de la papelera.",
    unsaved: "Guarda primero {{title}} y luego muévelo a la papelera.",
  },
  book: {
    title: "Exportar un libro",
    subtitle: "Varias notas en un solo PDF: portada, índice y enlaces que llevan de un capítulo a otro.",
    sourceHeading: "Notas",
    modes: {
      pick: "Elegir",
      folder: "Carpeta",
      query: "Consulta",
      contents: "Nota índice",
    },
    modeHints: {
      pick: "Busca en la bóveda y añade las notas una a una.",
      folder: "Todas las notas de una carpeta y sus subcarpetas, por ruta.",
      query: "Las notas que encuentra una consulta, en su orden.",
      contents: "Las notas a las que enlaza una nota, en el orden de sus enlaces.",
    },
    searchLabel: "Buscar notas",
    searchPlaceholder: "Título o ruta",
    contentsLabel: "Nota con el índice",
    add: "Añadir",
    addNamed: "Añadir {{title}}",
    added: "Añadida",
    useLinks: "Añadir sus enlaces",
    useLinksNamed: "Añadir las notas a las que enlaza {{title}}",
    moreMatches: "{{count}} más: acota la búsqueda para verlas.",
    noMatches: "Ninguna nota coincide.",
    loading: "Cargando las notas…",
    folderLabel: "Carpeta",
    vaultRoot: "Toda la bóveda",
    addFolder: "Añadir las notas ({{count}})",
    queryLabel: "Consulta, escrita como en un bloque doku-query",
    queryPlaceholder: "from: notes\nwhere:\n  - tags contains \"libro\"\nsort: [title asc]",
    runQuery: "Añadir los resultados",
    queryEmpty: "La consulta no encuentra notas.",
    linksEmpty: "Esta nota no enlaza a ninguna otra.",
    bookHeading: "El libro",
    titleLabel: "Título",
    subtitleLabel: "Subtítulo",
    authorLabel: "Autor",
    optional: "opcional",
    tocLabel: "Índice",
    tagIndexLabel: "Índice de etiquetas al final",
    chapters: "Capítulos: {{count}}",
    clear: "Quitar todos",
    empty: "Aún no hay capítulos. Añade notas desde la lista de la izquierda.",
    reorderHint: "Arrastra un capítulo para moverlo, o selecciónalo y pulsa Alt con las flechas.",
    moveUp: "Subir {{title}}",
    moveDown: "Bajar {{title}}",
    remove: "Quitar {{title}}",
    moved: "{{title}} es ahora el capítulo {{position}}.",
    cancel: "Cancelar",
    continue: "Continuar al PDF…",
    preparing: "Preparando los capítulos…",
    contentsTitle: "Índice",
    tagIndexTitle: "Índice de etiquetas",
    errors: {
      read: "Doku no pudo leer «{{title}}». Comprueba que la nota siga en la bóveda.",
      generic: "Algo salió mal. Inténtalo de nuevo.",
    },
  },
  vaultExport: {
    title: "Exportar la bóveda",
    subtitle: "Una copia de todas las notas, como sitio web o como archivos Markdown. La bóveda no cambia.",
    formatHeading: "Formato",
    formats: {
      site: {
        name: "Sitio web",
        hint: "Páginas que se abren en cualquier navegador, incluso sin conexión, con enlaces entre notas, la lista de notas que enlazan a cada página y una búsqueda.",
      },
      markdown: {
        name: "Archivos Markdown",
        hint: "Las notas como archivos sencillos con sus adjuntos, para otra app o un archivo.",
      },
    },
    siteTitleLabel: "Título del sitio",
    linksHeading: "Enlaces entre notas",
    linkStyles: {
      wiki: {
        name: "Wikienlaces",
        hint: "[[Nota]], como los escriben Doku y Obsidian.",
      },
      relative: {
        name: "Enlaces Markdown",
        hint: "[Nota](Nota.md), que lee cualquier app Markdown.",
      },
    },
    destinationHeading: "Carpeta",
    destinationHint: "Una carpeta nueva o vacía, fuera de la bóveda.",
    chooseFolder: "Elegir carpeta…",
    noFolder: "Ninguna carpeta elegida",
    cancel: "Cancelar",
    close: "Cerrar",
    export: "Exportar",
    showFolder: "Mostrar carpeta",
    preparing: "Preparando las notas",
    writing: "Escribiendo los archivos",
    progress: "{{done}} de {{total}}",
    doneSite: "Sitio listo: {{pages}} {{pages:página|páginas}} y {{files}} {{files:archivo|archivos}}.",
    doneMarkdown: "Exportación lista: {{pages}} {{pages:nota|notas}} y {{files}} {{files:archivo|archivos}} más.",
    site: {
      search: "Buscar",
      searchPlaceholder: "Buscar en las notas",
      noResults: "No se encontraron notas.",
      backlinks: "Enlazada desde",
      allNotes: "Todas las notas",
      theme: "Tema oscuro",
      vaultRoot: "Bóveda",
      skipToContent: "Ir al contenido",
    },
    errors: {
      'no-vault': "Abre primero una bóveda.",
      'destination-not-empty': "Esta carpeta no está vacía. Elige una nueva o vacía.",
      'destination-in-vault': "Esta carpeta está dentro de la bóveda. Elige una fuera de ella.",
      'write-failed': "Doku no pudo escribir la exportación. Comprueba que se pueda escribir en la carpeta.",
      busy: "Hay otra exportación en curso. Espera a que termine.",
      'runtime-missing': "Doku no encuentra las herramientas que necesita para escribir el sitio. Reinstala Doku y vuelve a intentarlo.",
      empty: "La bóveda no tiene notas que exportar.",
      read: "Doku no pudo leer «{{title}}». Comprueba que la nota siga en la bóveda.",
    },
  },
  importer: {
    title: "Importar notas",
    stepLabel: "Paso {{step}} de 3: {{name}}",
    steps: {
      source: "Origen",
      report: "Informe",
      destination: "Destino",
    },
    sourceHeading: "¿De dónde vienen las notas?",
    kinds: {
      obsidian: {
        name: "Obsidian",
        hint: "La carpeta de una bóveda.",
        empty: "Elige la carpeta de la bóveda.",
      },
      logseq: {
        name: "Logseq",
        hint: "La carpeta de un grafo, con páginas y diarios.",
        empty: "Elige la carpeta del grafo.",
      },
      notion: {
        name: "Notion",
        hint: "Un archivo ZIP exportado como «Markdown & CSV».",
        empty: "Elige el archivo que exportó Notion.",
      },
    },
    chooseFolder: "Elegir carpeta…",
    chooseArchive: "Elegir archivo…",
    archiveFilter: "Archivos ZIP",
    readOnly: "Doku solo lee el origen: nada cambia en él.",
    reading: "Leyendo…",
    next: "Siguiente",
    back: "Atrás",
    cancel: "Cancelar",
    close: "Cerrar",
    reportHeading: "Lo que se importará",
    summary: {
      notes: "Notas",
      attachments: "Otros archivos",
      journals: "Notas diarias",
      databases: "Bases de datos",
    },
    allClear: "Todo se convierte tal cual.",
    warningsTitle: "Convertido, con algo que saber",
    skippedTitle: "No importado",
    issues: {
      renamed: "Nombres cambiados para que funcionen en cualquier sistema: {{count}}",
      "org-not-supported": "Páginas Org-mode, que Doku no convierte: {{count}}",
      "whiteboard-not-supported": "Pizarras de Logseq, que Doku no convierte: {{count}}",
      "advanced-query-kept": "Consultas avanzadas guardadas como código, sin ejecutar: {{count}}",
      "inline-field-kept": "Notas con campos de Dataview dentro de una línea, guardados como texto: {{count}}",
      "app-file-skipped": "Carpetas con los ajustes de la app, dejadas fuera: {{count}}",
      "link-not-found": "Enlaces a archivos que no están en el origen: {{count}}",
      "row-without-page": "Filas de base de datos sin página, convertidas en notas: {{count}}",
      unreadable: "Archivos que no se pudieron leer: {{count}}",
      "link-skipped": "Enlaces a otras carpetas, no seguidos: {{count}}",
      "too-large": "Archivos demasiado grandes para importar: {{count}}",
    },
    issueDetail: "→ {{detail}}",
    moreIssues: "y {{count}} más",
    destinationHeading: "¿Dónde va la nueva bóveda?",
    destinationHint: "Elige una carpeta nueva o vacía. Doku escribe allí las notas y luego puedes abrirla como bóveda.",
    chooseDestination: "Elegir carpeta…",
    noDestination: "Aún no has elegido una carpeta.",
    importAction: "Importar",
    writing: "Importando",
    progress: "{{done}} de {{total}} archivos escritos",
    done: "Importación terminada: {{notes}} {{notes:nota|notas}} y {{attachments}} {{attachments:archivo|archivos}} más.",
    openVault: "Abrir la bóveda",
    bookmarksTitle: "Marcadores",
    errors: {
      "source-not-found": "El origen ya no se encuentra. Elígelo de nuevo.",
      "not-a-zip": "Este archivo no es un ZIP. En Notion, exporta como «Markdown & CSV» y elige el .zip que genera.",
      "too-large": "El origen es demasiado grande para importarlo de una vez.",
      corrupt: "El archivo está dañado. Expórtalo de nuevo.",
      "destination-not-empty": "Esta carpeta no está vacía. Elige una carpeta nueva o vacía.",
      "destination-in-source": "La nueva bóveda no puede estar dentro del origen, ni el origen dentro de ella. Elige otra carpeta.",
      "write-failed": "Doku no pudo escribir las notas allí. Revisa el espacio libre y los permisos de la carpeta.",
      busy: "Hay otra importación en curso. Espera a que termine.",
    },
  },
  scripts: {
    title: "Scripts",
    intro: "Los scripts son archivos .js en la carpeta .doku/scripts de la bóveda. Solo se ejecutan cuando los permites en este equipo, dentro de un entorno aislado: leen y escriben notas, nunca la red ni otros archivos.",
    empty: "Esta bóveda aún no tiene scripts. Añade un archivo .js a su carpeta .doku/scripts; la Guía muestra la API y tres ejemplos.",
    guide: "Abrir la Guía",
    allowAria: "Permitir {{script}} en este equipo",
    writes: "Escritura en notas",
    writesAsk: "Preguntar antes",
    writesAllow: "Sin preguntar",
    changedHint: "Su texto cambió desde que lo permitiste, así que no se ejecuta.",
    allowAgain: "Permitir esta versión",
    startAgain: "Iniciar de nuevo",
    limitHint: "Como máximo 16 scripts a la vez: desactiva uno para permitir este.",
    limitWaiting: "Permitido, pero en espera: como máximo 16 scripts a la vez. Desactiva otro para iniciar este.",
    tooLargeHint: "Supera los 256 KB: Doku no lo ejecuta.",
    noDescription: "Sin descripción.",
    commands: "Comandos: {{list}}",
    errorTimeout: "Tardó más de 2 segundos y se detuvo.",
    errorMemory: "Usó más memoria de la permitida y se detuvo.",
    errorStopped: "Doku detuvo los scripts tras un problema. Desactiva y vuelve a activar un script para iniciarlo de nuevo.",
    errorOwn: "Error: {{message}}",
    activity: "Escrituras recientes",
    activityEmpty: "Ningún script ha escrito todavía en una nota.",
    activityRow: "{{script}} escribió {{note}}",
    close: "Cerrar",
    notice: "{{script}}: {{text}}",
    failedNotice: "{{script}} tuvo un problema: {{message}}",
    promptTitle: "{{script}} pregunta",
    promptOk: "Aceptar",
    promptCancel: "Cancelar",
    writeTitle: "¿Dejar que un script escriba?",
    writeMessage: "{{script}} quiere modificar la nota {{note}}.",
    createMessage: "{{script}} quiere crear la nota {{note}}.",
    writeAllow: "Permitir",
    writeDeny: "No permitir",
    commandCategory: "Scripts",
    listAria: "Scripts de la bóveda",
    status: { off: "No permitido", waiting: "A la espera del índice", running: "En ejecución", changed: "Modificado", failed: "Detenido", 'too-large': "Demasiado grande" },
  },
  pdf: {
    fileLabel: "PDF",
    title: "PDF",
    opening: "Abriendo el PDF…",
    failed: "No se pudo abrir este PDF. Puede estar dañado, protegido con contraseña o ser mayor de 200 MB.",
    close: "Cerrar el PDF",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fitWidth: "Ajustar al ancho",
    zoomValue: "{{value}} %",
    page: "Página",
    pageOf: "de {{count}}",
    previousPage: "Página anterior",
    nextPage: "Página siguiente",
    searchLabel: "Buscar en el PDF",
    searchPrevious: "Resultado anterior",
    searchNext: "Resultado siguiente",
    highlightMatch: "Resaltar el resultado",
    found: "{{current}} de {{count}}",
    notFound: "Sin resultados para “{{query}}”",
    invert: "Invertir los colores",
    sidebar: "Índice y resaltados",
    outline: "Índice",
    highlights: "Resaltados",
    noOutline: "Este PDF no tiene índice.",
    noHighlights: "Aún no hay resaltados. Selecciona texto y elige Resaltar, o dibuja un área.",
    highlight: "Resaltar",
    highlightArea: "Resaltar un área",
    color: "Color del resaltado",
    areaLabel: "Área en la página {{page}}",
    openBlock: "Abrir en la nota de anotaciones",
    remove: "Quitar el resaltado",
    added: "Resaltado añadido a {{note}}.",
    failedHighlight: "No se pudo guardar el resaltado.",
    failedRemove: "No se pudo quitar el resaltado.",
    noteUnsaved: "Guarda primero {{title}}: tiene cambios sin guardar.",
    colorValue: "Color del resaltado: {{color}}",
    missing: "{{name}} no está en la bóveda.",
    pageAria: "Página {{page}}",
    highlightAria: "Resaltado en la página {{page}}: {{text}}",
    keys: "Selecciona texto y pulsa H para resaltarlo, o busca texto con Ctrl+F y pulsa H para resaltar el resultado. Re Pág y Av Pág pasan las páginas, más y menos cambian el zoom, Esc sale del modo área o cierra el PDF.",
    colors: { yellow: "Amarillo", green: "Verde", blue: "Azul", red: "Rojo", purple: "Morado" },
  },
  canvas: {
    newCanvas: "Nuevo lienzo",
    newCanvasPrompt: "Nombre del nuevo lienzo",
    createError: "No se pudo crear el lienzo.",
    fileLabel: "Lienzo",
    label: "Lienzo {{name}}: {{nodes}} {{nodes:tarjeta|tarjetas}} y {{edges}} {{edges:conexión|conexiones}}.",
    keys: "Haz doble clic en el lienzo o pulsa N para añadir una tarjeta. Tab pasa de una tarjeta a otra y luego a las conexiones, las flechas mueven las seleccionadas y Mayús con las flechas cambia el tamaño de una tarjeta, Intro las edita o las abre, Supr las quita. C conecta las dos tarjetas seleccionadas. Más y menos cambian el zoom, 0 ajusta el lienzo a la vista.",
    nodeRole: "tarjeta",
    selectedCount: "{{count}} tarjetas seleccionadas",
    toolbar: "Herramientas del lienzo",
    addText: "Añadir tarjeta",
    addNote: "Añadir nota",
    addLink: "Añadir página web",
    linkPrompt: "Dirección web",
    linkInvalid: "Escribe una dirección web que empiece por http:// o https://.",
    add: "Añadir",
    noteSearch: "Buscar una nota",
    noNotes: "No se encontraron notas.",
    group: "Agrupar",
    color: "Color",
    align: "Alinear",
    toNote: "Convertir en nota",
    untitledNote: "Sin título",
    toNoteError: "No se pudo crear la nota.",
    delete: "Eliminar",
    undo: "Deshacer",
    redo: "Rehacer",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    zoomLevel: "{{percent}} %",
    fit: "Ajustar a la vista",
    exportImage: "Guardar como imagen",
    png: "Imagen PNG",
    svg: "Imagen SVG",
    exported: "Guardada en {{path}}",
    exportFailed: "No se pudo guardar la imagen.",
    emptyTitle: "Un lienzo vacío",
    emptyBody: "Haz doble clic en cualquier lugar para añadir una tarjeta, o arrastra aquí una nota desde el panel de la bóveda.",
    emptyCard: "Tarjeta vacía",
    brokenTitle: "No se pudo leer este lienzo.",
    brokenBody: "Se guardó una copia del archivo como {{name}}; lo que añadas ahora lo sustituye.",
    brokenReadOnly: "No se pudo hacer una copia del archivo, así que se muestra en solo lectura y se deja como está.",
    figureLabel: "Lienzo {{name}}",
    connectSelected: "Conectar las dos tarjetas seleccionadas",
    edgeName: "Conexión de {{from}} a {{to}}",
    create: "Crear lienzo",
    cancel: "Cancelar",
    textNode: "Tarjeta",
    fileNode: "Nota {{name}}",
    linkNode: "Página web {{url}}",
    groupNode: "Grupo {{label}}",
    untitledGroup: "Grupo",
    missingFile: "{{name}} no está en la bóveda.",
    openNote: "Abrir {{name}}",
    openLink: "Abrir en el navegador",
    editText: "Texto de la tarjeta",
    groupLabel: "Nombre del grupo",
    edgeLabel: "Etiqueta de la conexión",
    connect: "Arrastra a otra tarjeta para conectarlas",
    colors: { none: "Sin color", '1': "Rojo", '2': "Naranja", '3': "Amarillo", '4': "Verde", '5': "Cian", '6': "Morado" },
    aligns: { left: "Bordes izquierdos", center: "Centros", right: "Bordes derechos", top: "Bordes superiores", middle: "Medios", bottom: "Bordes inferiores" },
  },
  graph: {
    title: "Grafo",
    open: "Grafo",
    close: "Cerrar el grafo",
    summary: "Notas: {{notes}} · enlaces: {{links}}",
    laying: "Distribuyendo el grafo…",
    failed: "No se pudo cargar el grafo. Vuelve a intentarlo en un momento.",
    empty: "Ninguna nota coincide con estos filtros.",
    emptyVault: "Esta bóveda aún no tiene notas: el grafo aparece con la primera.",
    searchLabel: "Buscar en el grafo",
    searchPlaceholder: "Busca una nota…",
    found: "Encontradas: {{count}} · Intro abre la primera",
    notFound: "Ninguna nota coincide con «{{query}}».",
    folder: "Carpeta",
    allFolders: "Toda la bóveda",
    tag: "Etiqueta",
    allTags: "Todas las etiquetas",
    orphans: "Notas sin enlaces",
    journal: "Notas diarias",
    tagNodes: "Etiquetas como nodos",
    colorBy: "Colorear por",
    byFolder: "Carpeta",
    byTag: "Etiqueta",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Ajustar a la vista",
    exportPng: "Guardar como PNG",
    exportSvg: "Guardar como SVG",
    exportMenu: "Guardar como imagen",
    exported: "Grafo guardado en {{path}}.",
    exportFailed: "No se pudo guardar el grafo.",
    canvasLabel: "Grafo de {{notes}} {{notes:nota|notas}} y {{links}} {{links:enlace|enlaces}}. Las flechas lo mueven, más y menos cambian el zoom, 0 lo ajusta a la vista.",
    hover: "Backlinks: {{backlinks}} · enlaces salientes: {{outlinks}}",
    hoverTag: "Notas: {{count}}",
    local: {
      pane: "Grafo",
      title: "Grafo local",
      depth: "Profundidad",
      noNote: "Abre una nota de la bóveda para ver las notas de alrededor.",
      alone: "Todavía no hay enlaces desde o hacia esta nota.",
      openFull: "Abrir el grafo completo",
      summary: "Notas: {{notes}} · profundidad {{depth}}",
    },
  },
  commands: {
    categories: {
      search: 'Búsqueda',
      file: 'Archivo',
      tabs: 'Pestañas',
      view: 'Vista',
      insert: 'Insertar',
      vault: 'Bóveda',
      app: 'Doku',
    },
    labels: {
      'search.commands': 'Paleta de comandos',
      'search.notes': 'Ir a la nota…',
      'search.text': 'Buscar en la bóveda',
      'search.replace': 'Reemplazar en la bóveda',
      'file.new': 'Documento nuevo',
      'file.open': 'Abrir archivo…',
      'file.save': 'Guardar',
      'file.saveAs': 'Guardar como…',
      'file.export': 'Exportar a PDF…',
      'file.exportBook': "Exportar un libro…",
      'tabs.next': 'Pestaña siguiente',
      'tabs.previous': 'Pestaña anterior',
      'tabs.close': 'Cerrar pestaña',
      'view.write': 'Vista Escritura',
      'view.split': 'Vista Dividida',
      'view.preview': 'Vista Previa',
      'view.leftPanel': 'Mostrar u ocultar el panel izquierdo',
      'view.rightPanel': 'Mostrar u ocultar el panel derecho',
      'view.quickActions': 'Mostrar u ocultar la barra de formato',
      'view.immersive': 'Lectura inmersiva',
      'view.outline': "Activar o desactivar el modo esquema",
      'insert.cycleTask': "Ciclo de la tarea: por hacer, en curso, hecha",
      'vault.open': 'Abrir bóveda…',
      'vault.close': 'Cerrar bóveda',
      'vault.rename': 'Renombrar o mover…',
      'vault.copyBlockReference': "Copiar referencia al bloque",
      'vault.today': "Diario de hoy",
      'vault.journal': "Diario",
      'insert.template': "Insertar plantilla",
      'vault.newFromTemplate': "Nueva nota desde plantilla",
      'vault.agenda': "Agenda",
      'vault.graph': "Grafo",
      'vault.reviewCards': "Repasar tarjetas",
      'vault.newCanvas': "Nuevo lienzo",
      'vault.history': "Historial de la nota",
      'vault.trash': "Mover la nota a la papelera",
      'vault.scripts': "Gestionar scripts…",
      'vault.import': "Importar notas…",
      'vault.export': "Exportar la bóveda…",
      'app.guide': 'Guía',
      'app.settings': 'Preferencias',
      'app.about': 'Acerca de Doku',
    },
  },
  palette: {
    title: 'Paleta de comandos',
    modes: {
      commands: 'Comandos',
      notes: 'Notas',
      search: 'Buscar',
    },
    placeholders: {
      commands: 'Escribe un comando…',
      notes: 'Ir a una nota por título o alias…',
      search: 'Buscar en la bóveda: palabras, "frases", tag:, path:…',
    },
    recent: 'Recientes',
    noResults: 'Sin resultados.',
    noVault: 'Abre una bóveda para encontrar notas y buscar en su texto.',
    openVault: 'Abrir bóveda…',
    indexing: 'Doku está indexando la bóveda: los resultados llegan en un momento.',
    tryAfterIndexing: 'Doku todavía está indexando la bóveda: vuelve a intentarlo en un momento.',
    exportWhileIndexing: 'Doku todavía está indexando la bóveda. Vuelve a exportar en un momento: ahora faltarían enlaces y contenidos incrustados.',
    createNote: 'Crear la nota “{{name}}”',
    notesCount: 'Notas: {{count}}',
    resultsCount: 'Notas: {{count}} · líneas: {{lines}}',
    moreLines: '+{{count}} en esta nota',
    line: 'Línea {{line}}',
    keyboardHint: '↑ ↓ para moverte · Intro abre · Tab cambia de sección · Esc cierra',
    operatorsTitle: 'Operadores de búsqueda',
    operators: [
      {
        syntax: '"frase exacta"',
        description: 'las palabras juntas, en este orden',
      },
      {
        syntax: '-palabra',
        description: 'las notas sin esta palabra (también -"frase")',
      },
      {
        syntax: 'tag:nombre',
        description: 'las notas con esta etiqueta o una anidada debajo',
      },
      {
        syntax: 'path:carpeta',
        description: 'las notas cuya ruta contiene este texto',
      },
      {
        syntax: 'prop:clave=valor',
        description: 'las notas con este valor de propiedad; prop:clave para cualquier valor',
      },
      {
        syntax: 'task:todo',
        description: 'las notas con tareas abiertas; task:done para las completadas',
      },
      {
        syntax: 'has:link',
        description: 'las notas con enlaces; también has:image, has:tag, has:alias, has:task, has:canvas',
      },
    ],
    replace: {
      toggle: 'Reemplazar',
      label: 'Reemplazar por',
      placeholder: 'Texto nuevo',
      include: 'Incluir {{name}}',
      apply: 'Reemplazar todo ({{count}})',
      confirmTitle: '¿Reemplazar en la bóveda?',
      confirmBody: 'Texto nuevo: “{{text}}”. Apariciones: {{count}} · notas: {{files}}. Antes, Doku guarda una copia de cada nota en .doku/history.',
      confirm: 'Reemplazar',
      cancel: 'Cancelar',
      done: 'Hecho. Apariciones reemplazadas: {{count}} · notas actualizadas: {{files}}.',
      failed: 'No se reemplazó nada: {{error}}',
      nothing: 'El reemplazo se aplica a las palabras y frases que buscas: escribe al menos una.',
    },
  },
  supportPrompt: {
    title: 'Doku vive gracias a quienes lo usan',
    lead: 'Doku es gratuito y de código abierto, sin publicidad y sin rastreo: tus documentos se quedan en tu dispositivo.',
    body: 'Las correcciones, las nuevas funciones y el mantenimiento en Linux, Windows y macOS se sostienen con las donaciones de quienes lo usan. Si Doku te resulta útil, este es un buen momento para echar una mano: incluso una cantidad pequeña marca la diferencia.',
    signature: 'Gracias, Lorenzo',
    tiersLabel: 'Elige cuánto donar',
    suggested: 'Sugerido',
    effects: {
      5: 'Una tarde de correcciones',
      10: 'Una nueva función, más cerca',
      25: 'Un mes de mantenimiento en tres sistemas',
      50: 'Un sprint de desarrollo financiado',
    },
    other: 'Otra cantidad',
    otherEffect: 'Elige tú la cifra en PayPal',
    donate: 'Donar {{amount}}',
    donateOther: 'Donar con PayPal',
    later: 'Más tarde',
    note: 'PayPal se abre en el navegador. Esta invitación vuelve una vez al mes.',
    thanksTitle: 'Muchas gracias',
    thanksBody: 'PayPal se ha abierto en el navegador. Tu apoyo mantiene Doku libre y vivo.',
    close: 'Cerrar',
  },
  fontCatalog: {
    categories: {
      sans: 'Sin serifa',
      serif: 'Con serifa',
      monospace: 'Monoespaciadas',
      accessibility: 'Accesibilidad',
    },
    use: {
      'Inter': 'Interfaces modernas y apps de escritorio',
      'Roboto': 'Texto de interfaz de uso general',
      'Open Sans': 'Apps profesionales y documentos',
      'IBM Plex Sans': 'Software empresarial y textos de producto',
      'Ubuntu': 'Notas de escritorio con tono amable',
      'Source Sans 3': 'Documentos largos e interfaces',
      'Work Sans': 'Títulos en pantalla e interfaz',
      'Nunito': 'Notas informales de tono suave',
      'Manrope': 'Interfaces minimalistas y paneles',
      'Source Serif 4': 'Informes, manuales, PDF profesionales',
      'Merriweather': 'Páginas impresas y PDF legibles',
      'Lora': 'Documentos editoriales de lectura larga',
      'Libre Baskerville': 'PDF clásicos y formales',
      'EB Garamond': 'Libros, ensayos, PDF clásicos',
      'Crimson Pro': 'Narrativa y manuscritos',
      'Playfair Display': 'Títulos editoriales y portadas',
      'JetBrains Mono': 'Código y datos técnicos',
      'Fira Code': 'Código con ligaduras',
      'Roboto Mono': 'Tablas y código',
      'Source Code Pro': 'Código y documentación técnica',
      'Inconsolata': 'Código compacto y tablas',
      'OpenDyslexic': 'Lectura facilitada para la dislexia',
      'Atkinson Hyperlegible': 'Alta legibilidad para todos',
      'Lexend': 'Lectura fluida, menos fatiga',
      'Noto Sans': 'Cobertura universal, cualquier idioma',
      'Montserrat': 'Títulos geométricos y carteles',
      'Raleway': 'Títulos elegantes y portadas',
      'Rubik': 'Interfaces redondeadas y amables',
      'Karla': 'Grotesca compacta para notas',
      'Public Sans': 'Documentos institucionales neutros',
      'Outfit': 'Títulos geométricos modernos',
      'DM Sans': 'Interfaz y texto limpios',
      'Figtree': 'Texto de interfaz ligero y amable',
      'Noto Serif': 'Serif universal para cualquier idioma',
      'Literata': 'Lectura larga y libros electrónicos',
      'Bitter': 'Slab serif para lectura en pantalla',
      'Alegreya': 'Prosa literaria y ensayos',
      'Vollkorn': 'Texto clásico y cálido',
      'Newsreader': 'Tipografía editorial y periodística',
      'Cormorant Garamond': 'Serif display para portadas',
      'Red Hat Mono': 'Código compacto y legible',
      'Atkinson Hyperlegible Next': 'Máxima legibilidad, más pesos',
    },
    preview: {
      sans: 'Escritura de interfaz clara',
      serif: 'Prosa editorial de lectura larga',
      monospace: 'Código, tablas, metadatos',
      accessibility: 'Lectura accesible y fluida',
    },
  },
  guideCenter: {
    title: 'Guide Center',
    subtitle: 'Doku se explica a sí mismo sin sacarte de la página.',
    searchLabel: 'Buscar en la guía',
    searchPlaceholder: 'Markdown, paneles, atajos…',
    navLabel: 'Secciones de la guía',
    noResults: 'Ninguna sección coincide con la búsqueda actual.',
    close: 'Cerrar guía',
    copy: 'Copiar fragmento',
    copied: 'Fragmento copiado',
    livePreview: 'Vista previa en vivo',
    commandShortcutsTitle: "Comandos con atajo",
    liveQueriesNeedVault: "Abre una bóveda para ver estas consultas sobre tus notas.",
    stepsTitle: "Paso a paso",
    offTitle: "Funciones que puedes activar",
    offBody: "Estas partes de Doku están desactivadas ahora. Actívalas aquí, o en Preferencias → Funciones en vista previa: su sección se une enseguida a esta guía, con un tutorial paso a paso. Cada una funciona dentro de una bóveda, así que la bóveda se activa con ella.",
    turnOn: "Activar",
    turnOnLabel: "Activar {{name}}",
    resultsCount: '{{count}} secciones',
    resultsCountOne: "{{count}} sección",
    outlineTitle: 'Índice',
    outlineBody: 'Salta a cualquier capítulo del manual.',
    shortcutKeysHeader: 'Teclas',
    shortcutActionHeader: 'Acción',
    sections: {
      quickStart: {
        title: 'Inicio rápido',
        summary: 'Toma la página y empieza a escribir.',
        intro:
          'Doku está pensado para reducir la fricción inicial: abres, escribes y guardas. La interfaz permanece tranquila y útil, sin pedir configuración prematura.',
        bullets: [
          'Usa Archivo para crear un documento nuevo o abrir un Markdown existente.',
          'Escribe en el centro, controla estado y modo de vista desde el encabezado y deja que el autoguardado cubra la rutina.',
          'Alterna entre Escribir, Vista previa y Split según el momento de redacción o revisión.',
        ],
        snippetLabel: 'Fragmento inicial',
        snippet: `# Título del documento

Escribe el párrafo inicial con calma.

- Un punto clave
- Un detalle útil
- Un cierre limpio`,
      },
      uiTour: {
        title: 'Recorrido de la interfaz',
        summary: 'Entiende la shell en segundos.',
        intro:
          'La interfaz de Doku se divide en zonas simples: encabezado ligero, página central y paneles laterales opcionales. Cada parte tiene una sola función.',
        bullets: [
          'El encabezado reúne archivo, modos de vista, guardado, guía, exportación y ajustes.',
          'El panel izquierdo muestra contexto del documento, métricas y estructura rápida.',
          'El panel derecho alberga notas, apoyo de lectura y superficies secundarias.',
        ],
      },
      markdown: {
        title: 'Markdown básico',
        summary: 'Las formas esenciales que más usas.',
        intro:
          'Para escribir bien en Markdown basta con un pequeño conjunto de patrones recurrentes. Doku los mantiene legibles tanto en el editor como en la vista previa.',
        bullets: [
          'Usa `#` y `##` para construir una jerarquía clara antes del texto largo.',
          'Las listas y citas sirven bien para notas, esquemas, revisiones y material de apoyo.',
          'El código en línea y los bloques cercados ayudan cuando necesitas sintaxis o rutas exactas.',
          'Las fórmulas se escriben como en GitHub y Obsidian: `$E = mc^2$` dentro de una línea, `$$ … $$` en una línea aparte. Un precio como $5 sigue siendo texto. Los dos comandos están en la barra de acciones rápidas y en el menú `/`.',
        ],
        snippetLabel: 'Ejemplo Markdown',
        snippet: `# Capítulo uno

Un párrafo con **énfasis** y \`código inline\`.

> Una cita breve para fijar el tono.

1. Primera idea
2. Segunda idea
3. Cierre`,
      },
      outline: {
        title: "Esquema y bloques",
        summary: "Escribe en bloques, muévelos, pliégalos y reutilízalos donde quieras.",
        intro: "En modo esquema una nota de la bóveda es un árbol de bloques: cada elemento de la lista es un bloque y los elementos sangrados debajo son sus hijos. El archivo sigue siendo una lista Markdown normal que cualquier editor puede leer. Las notas de journals/ se abren como esquema; doku-mode: outline en el front matter, o \"defaultMode\": \"outline\" en .doku/config.json, hace lo mismo con otras notas. El botón de lista de la barra cambia de modo durante la sesión sin modificar el archivo.",
        bullets: [
          "Haz clic en una viñeta para ampliar su bloque: el resto de la nota se oculta y la ruta encima del editor te devuelve. Arrastra una viñeta para mover el bloque con sus hijos.",
          "Pliega un bloque con la flecha que aparece en el margen, o con Ctrl/Cmd+↑ y ↓. Las notas que Logseq guardó con collapsed:: true se abren con esos bloques plegados.",
          "Copiar referencia al bloque, en la paleta de comandos, da al bloque un id y copia ((id)). Pegado en otro sitio muestra el texto del bloque. {{embed ((id))}} o ![[Nota#^id]] muestra el bloque entero con sus hijos; ![[Nota]] y ![[Nota#Título]] muestran una nota o una sección, enmarcadas y encabezadas por la nota de origen.",
          "Escribe / para el menú de inserción (tareas, fechas, enlaces e incrustaciones, tablas, formato) y < al principio de una línea para citas, código y recuadros como > [!NOTE]. Los menús también funcionan en modo documento.",
          "El texto fuera de la lista se queda como está; Convertir en bloques transforma cada párrafo y título en un bloque. En los PDF las incrustaciones se imprimen completas como citas y las referencias a bloques pasan a ser su texto, con una nota al pie que indica la nota.",
        ],
        steps: [
          "Abre una nota de tu bóveda y ejecuta Activar o desactivar el modo esquema desde la paleta de comandos: cada elemento de lista se convierte en un bloque con viñeta. Las notas diarias ya se abren así.",
          "Escribe una línea y pulsa Intro para el bloque siguiente; Tab mete el bloque bajo el de arriba, Mayús+Tab lo saca.",
          "Pulsa Ctrl/Cmd+↑ para plegar un bloque con sus hijos y Ctrl/Cmd+↓ para desplegarlo.",
          "Haz clic en una viñeta para acercarte a su bloque; la ruta sobre el editor te lleva de vuelta a toda la nota.",
          "Ejecuta Copiar referencia al bloque desde la paleta y pega el `((id))` en otra nota: su vista previa muestra el texto del bloque.",
        ],
        items: [
          { keys: "Intro", action: "Nuevo bloque (al principio de un bloque, uno nuevo encima)" },
          { keys: "Tab / Mayús + Tab", action: "Sangrar o quitar sangría al bloque con sus hijos" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Mover el bloque entre sus hermanos" },
          { keys: "Ctrl/Cmd + ↑ / Ctrl/Cmd + ↓", action: "Plegar o desplegar el bloque" },
          { keys: "Alt + → / Alt + ←", action: "Ampliar el bloque o volver" },
          { keys: "Esc", action: "Seleccionar el bloque entero: ↑ ↓ mueven la selección, Esc vuelve al texto" },
        ],
        snippetLabel: "Un esquema para copiar",
        snippet: "- Viaje a Nápoles\n  - Reservar el tren\n  - Equipaje\n    - Cámara\n    - Cargador\n- Ideas\n  collapsed:: true\n  - Visitar el museo",
      },
      journal: {
        title: "Diario, tareas y agenda",
        summary: "Una nota para cada día, tareas con fechas y una sola lista de lo pendiente.",
        intro: "En una bóveda cada día tiene su nota en la carpeta journals, con la fecha como nombre. Las tareas son bloques que empiezan por TODO, DOING, LATER, NOW, WAITING o DONE, o casillas de GitHub: pueden llevar una prioridad ([#A], [#B], [#C]) y una fecha programada o una fecha límite en la línea siguiente, como las escribe Logseq. El archivo sigue siendo Markdown sencillo.",
        bullets: [
          "Ctrl/Cmd+Mayús+D abre la nota de hoy y, si la bóveda tiene templates/Journal.md, la crea a partir de ese archivo. La vista Diario muestra los días uno tras otro, del más reciente al más antiguo.",
          "La pestaña Calendario del panel derecho marca los días con nota y los días con tareas pendientes; haz clic en un día para abrir su nota.",
          "Ctrl/Cmd+Intro hace avanzar una tarea: TODO, DOING, DONE y después sin marcador. En la vista previa, marca la casilla para completar una tarea.",
          "Escribe /scheduled o /deadline para elegir una fecha en un calendario.",
          "La Agenda reúne todas las tareas abiertas de la bóveda: vencidas, hoy, próximos 7 días, más adelante y sin fecha, agrupadas por nota, etiqueta o prioridad si quieres. La nota de hoy termina con las tareas pendientes hasta hoy; esa sección no se escribe en el archivo.",
          "En .doku/config.json, \"journal\": {\"format\": \"yyyy_MM_dd\"} nombra las notas diarias como Logseq, y \"tasks\": {\"workflow\": \"now\"} empieza el ciclo en LATER en lugar de TODO.",
        ],
        steps: [
          "Con una bóveda abierta, pulsa Ctrl/Cmd+Mayús+D, o haz clic en Hoy en el panel de la bóveda: se abre la nota de hoy, y se crea si aún no existe.",
          "Escribe una tarea: `- TODO Llamar a la imprenta`.",
          "En la línea siguiente escribe `/deadline` y elige un día en el calendario.",
          "Pon el cursor en la tarea y pulsa Ctrl/Cmd+Intro: TODO pasa a DOING y luego a DONE.",
          "Abre Agenda, en el panel de la bóveda o en la paleta, para ver todas las tareas abiertas por fecha; la pestaña Calendario del panel derecho muestra el mes.",
        ],
        items: [
          { keys: "Ctrl/Cmd+Mayús+D", action: "Abrir la nota de hoy" },
          { keys: "Ctrl/Cmd+Intro", action: "Hacer avanzar el marcador de la tarea" },
          { keys: "/scheduled, /deadline", action: "Elegir una fecha para la tarea" },
          { keys: "Flechas, Re Pág/Av Pág", action: "Moverse por el calendario" },
          { keys: "Intro", action: "Abrir la nota del día seleccionado" },
        ],
        snippetLabel: "Tareas para copiar en una nota del día",
        snippet: "- TODO [#A] Enviar el presupuesto\n  DEADLINE: <2026-12-22 Tue>\n- DOING Escribir el informe\n- LATER Llamar a la imprenta\n  SCHEDULED: <2026-12-21 Mon>\n- DONE Reservar la sala",
      },
      queries: {
        title: "Consultas y vistas",
        summary: "Listas, tablas, tableros y calendarios hechos con tus notas.",
        intro: "Un bloque de consulta encuentra notas o bloques por etiqueta, enlace, propiedad, tarea o fecha, y los muestra en la vista previa en lugar del bloque. Las consultas de Logseq se escriben {{query (and #proyecto (task TODO))}}; las de Doku son un bloque cercado doku-query con from, where, sort, group, view y columns. Los archivos siguen siendo Markdown simple.",
        bullets: [
          "Una doku-query se puede mostrar como lista, tabla, tablero kanban, calendario o galería con la primera imagen de cada nota.",
          "En una tabla, haz clic en el título de una columna para ordenar y arrastra su borde para ensancharla; edita una celda para escribir esa propiedad en su nota.",
          "En un kanban, mover una tarjeta a otra columna cambia la propiedad del agrupamiento; en un calendario, mover un elemento cambia su fecha.",
          "Una nota hecha solo de una consulta es una vista guardada: aparece en Vistas en el panel de la bóveda. Abrir como nota convierte cualquier consulta en una.",
          "Los errores indican la línea y la columna; en los PDF cada vista se imprime como tabla o lista.",
        ],
        steps: [
          "Abre una nota de tu bóveda y elige la Vista Dividida, para tener la vista previa junto al texto.",
          "Haz clic en Copiar fragmento en el ejemplo de abajo y pégalo en la nota.",
          "La vista previa muestra la tabla de tus tareas abiertas: haz clic en el título de una columna para ordenarla.",
          "Cambia `view: table` por `view: kanban`, `list`, `calendar` o `gallery` para ver las mismas tareas de otra forma.",
          "Haz clic en Abrir como nota en la cabecera de la consulta para conservarla como vista, en la lista de Vistas del panel de la bóveda.",
        ],
        items: [
          { keys: "Intro", action: "Editar una celda de la tabla y escribirla" },
          { keys: "Esc", action: "Salir de la celda sin cambiarla" },
          { keys: "Alt+← / Alt+→", action: "Mover una tarjeta a la columna de al lado, o un elemento un día" },
          { keys: "Alt+↑ / Alt+↓", action: "Mover un elemento del calendario una semana" },
        ],
        snippetLabel: "Una consulta en vivo: tus tareas abiertas",
        snippet: "```doku-query\nfrom: tasks\nwhere:\n  - task in [TODO, DOING]\nsort: [deadline asc, priority asc]\nview: table\ncolumns: [text, task, priority, deadline, title]\ntitle: Tareas abiertas\n```\n\n{{query (task TODO DOING)}}",
      },
      templates: {
        title: "Plantillas y fragmentos",
        summary: "Notas que nacen ya estructuradas y texto que nunca escribes dos veces.",
        intro: "Cada nota de la carpeta templates de una bóveda es una plantilla. Al insertarla, o al crear una nota desde ella, se rellenan sus variables: {{title}}, {{date}} o {{date:dddd D MMMM}}, {{time}}, {{today}}, {{tomorrow}}, {{yesterday}}, {{vault}}, {{folder}}, {{selection}}, {{prop:clave}}, {{uuid}} y {{cursor}} para dónde queda el cursor. También funciona <% today %> de Logseq.",
        bullets: [
          "Escribe /template en una nota, o ejecuta Insertar plantilla desde la paleta, para poner una plantilla donde está el cursor; sus propiedades se añaden al front matter de la nota si faltan.",
          "Nueva nota desde plantilla pide un nombre y crea la nota junto a la que estás leyendo.",
          "Las notas diarias empiezan desde templates/Journal.md. En .doku/config.json, \"templates\": { \"journal\": \"…\", \"byFolder\": { \"Proyectos\": \"templates/Proyecto.md\" } } elige otra y da a las notas nuevas de una carpeta la suya.",
          "Los fragmentos están en Preferencias: un nombre para la paleta, un atajo opcional y un texto con las mismas variables.",
        ],
        steps: [
          "Abre una nota en la raíz de tu bóveda, pulsa Ctrl/Cmd+O, escribe `templates/Reunión` y elige la última fila: Doku crea la carpeta templates y la nota.",
          "Haz clic en Copiar fragmento en el ejemplo de abajo y pégalo en la nota nueva.",
          "Abre otra nota, escribe `/template` y elige Reunión: se inserta con la fecha de hoy y el título de la nota.",
          "Para empezar una nota entera con ella, ejecuta Nueva nota desde plantilla en la paleta y ponle un nombre.",
          "Para el texto que escribes a menudo, añade un fragmento en Preferencias → Fragmentos, con su propio atajo si quieres.",
        ],
        items: [
          { keys: "/template", action: "Insertar una plantilla en el editor" },
          { keys: "{{cursor}}", action: "Dónde queda el cursor al insertar" },
          { keys: "Ctrl/⌘+K", action: "Ejecutar un fragmento desde la paleta" },
        ],
        snippetLabel: "Una plantilla para guardar en templates/",
        snippet: "---\ntype: reunión\n---\n# {{title}}\n\n{{date:dddd D MMMM}} · {{time}}\n\n## Notas\n\n## Próximos pasos\n- TODO ",
      },
      cards: {
        title: "Tarjetas",
        summary: "Aprende con repetición espaciada, a partir de tus notas.",
        intro: "Un bloque con la etiqueta #card es una tarjeta: su texto es la pregunta y los bloques de debajo son la respuesta. Escribe {{cloze palabras}} para ocultar esas palabras hasta mostrar la respuesta. Doku planifica cada repaso con el método SM-2 y guarda el progreso en .doku/cards.json, nunca en tus notas.",
        bullets: [
          "Tarjetas, en el panel de la bóveda, muestra lo pendiente de hoy, las tarjetas nuevas y todas, también por etiqueta; Repasar empieza por las más atrasadas y sigue con las nuevas.",
          "Tras cada respuesta, elige cuánto recordabas: Olvidada la trae mañana, Fácil la aleja más.",
          "Una tarjeta recibe un id de bloque (^id) en su primer repaso, así mover o renombrar la nota no pierde su progreso.",
          "{{cards (and [[Anatomía]] (property nivel difícil))}} en una nota muestra cuántas de esas tarjetas están pendientes, con un botón para repasar solo esas.",
          "En los PDF las tarjetas salen como bloques normales, con las palabras ocultas en su sitio.",
        ],
        steps: [
          "En una nota de tu bóveda, escribe una pregunta como elemento de lista que termine con `#card`.",
          "Debajo, escribe la respuesta como elemento de lista con un nivel de sangría.",
          "Abre la sección Tarjetas del panel de la bóveda y haz clic en Repasar.",
          "Pulsa la barra espaciadora para ver la respuesta y luego una tecla del 1 al 4 para decir qué tan bien la recordaste.",
          "Vuelve los días siguientes: la sección Tarjetas cuenta las tarjetas que tocan hoy.",
        ],
        items: [
          { keys: "Espacio", action: "Mostrar la respuesta" },
          { keys: "1 · 2 · 3 · 4", action: "Olvidada · Difícil · Bien · Fácil" },
          { keys: "Esc", action: "Terminar la sesión" },
        ],
        snippetLabel: "Dos tarjetas para copiar",
        snippet: "- ¿Cuál es la capital de Australia? #card\n  - Canberra\n- El corazón tiene {{cloze cuatro}} cavidades. #card",
      },
      canvas: {
        title: "Lienzo",
        summary: "Organiza ideas, notas y enlaces en un tablero.",
        intro: "Un lienzo es un tablero de tarjetas guardado como archivo .canvas en el formato JSON Canvas, el mismo que usa Obsidian: puedes abrir el mismo archivo en ambas aplicaciones. Crea uno con Nuevo lienzo en el panel de la bóveda.",
        bullets: [
          "Haz doble clic en el lienzo para añadir una tarjeta y escribe Markdown en ella; arrastra una nota desde el panel de la bóveda para mostrarla en el lienzo.",
          "Arrastra una tarjeta para moverla y sus esquinas para cambiar su tamaño; las tarjetas se alinean a una cuadrícula (mantén Alt para colocarlas libremente). Arrastra un recuadro para seleccionar varias y luego agrúpalas, colorealas o alinéalas.",
          "Arrastra desde el punto del lado de una tarjeta hasta otra para conectarlas; haz doble clic en una conexión para ponerle nombre.",
          "Una nota que aparece en un lienzo muestra el lienzo entre sus backlinks, y mover o renombrar la nota actualiza el lienzo.",
          "Guardar como imagen crea un PNG o un SVG de todo el lienzo.",
        ],
        steps: [
          "Con una bóveda abierta, haz clic en Nuevo lienzo en el panel de la bóveda y ponle un nombre al tablero.",
          "Haz doble clic en el tablero, o pulsa N, para añadir una tarjeta y escribe algo de Markdown en ella.",
          "Arrastra una nota del panel de la bóveda al tablero para mostrarla ahí.",
          "Arrastra desde el punto del lateral de una tarjeta hasta otra tarjeta para conectarlas.",
          "Pulsa 0 para ajustar todo el tablero a la vista; Guardar como imagen te da un PNG o un SVG.",
        ],
        items: [
          { keys: "Doble clic · N", action: "Añadir una tarjeta" },
          { keys: "Intro", action: "Editar o abrir la tarjeta seleccionada" },
          { keys: "C", action: "Conecta las dos tarjetas seleccionadas" },
          { keys: "Espacio + arrastrar · rueda", action: "Moverse por el lienzo" },
          { keys: "Ctrl + rueda · + · −", action: "Zoom" },
          { keys: "0", action: "Ajustar el lienzo a la vista" },
        ],
      },
      history: {
        title: "Historial y papelera",
        summary: "Vuelve a una versión anterior de una nota y recupera las notas eliminadas.",
        intro: "Cada vez que una nota cambia, Doku guarda el texto nuevo en la bóveda (.doku/versions). Las notas y carpetas eliminadas van a la papelera, también dentro de la bóveda, hasta que la vacíes.",
        bullets: [
          "Abre Historial desde el menú ⋯ o la paleta: elige una versión para ver, palabra por palabra, qué cambió desde entonces.",
          "Restaurar vuelve a poner ese texto; lo que la nota decía justo antes se guarda como versión, así no se pierde nada.",
          "Abrir como nota nueva guarda la versión antigua junto a la nota, para copiar de ella.",
          "Doku guarda una versión por minuto durante diez minutos, una cada diez minutos durante la hora, una por hora durante el día y después una al día, hasta 100 por nota y 30 días (history.keep e history.days en .doku/config.json).",
          "Si la bóveda está en un repositorio Git y Git está instalado, el historial también muestra los commits que tocaron la nota; si git.autoCommitMinutes en .doku/config.json pide commits automáticos, Doku solo los hace cuando lo permites en este ordenador, desde el historial.",
        ],
        steps: [
          "Abre una nota de tu bóveda, cambia unas palabras y espera a que se guarde.",
          "Abre el menú ⋯ y elige Historial, o ejecuta Historial de la nota desde la paleta de comandos.",
          "Elige una versión anterior: se marcan las palabras que han cambiado desde entonces.",
          "Haz clic en Restaurar esta versión y confirma para recuperar ese texto; lo que la nota decía justo antes también se guarda como versión.",
          "Para eliminar una nota, selecciónala en el panel de la bóveda y pulsa Supr: va a la sección Papelera, donde Restaurar la devuelve.",
        ],
        items: [
          { keys: "Supr, o Cmd+Retroceso en macOS (en el panel de la bóveda)", action: "Mover el archivo o la carpeta seleccionados a la papelera" },
          { keys: "⋯ › Historial", action: "Versiones de la nota abierta" },
          { keys: "Esc", action: "Cerrar el historial" },
        ],
      },
      scripts: {
        title: "Automatizaciones",
        summary: "Pequeños scripts que trabajan por ti en las notas de la bóveda.",
        intro: "Un script es un archivo .js en la carpeta .doku/scripts de la bóveda. Solo se ejecuta después de que lo permitas en este equipo (paleta › Gestionar scripts…), dentro de un entorno aislado sin red ni otros archivos: solo el objeto doku de abajo.",
        bullets: [
          "`doku.vault.list()` da las notas (`{ path, title }`); `doku.notes.read(ruta)` y `doku.notes.write(ruta, texto)` leen y escriben notas Markdown de la bóveda.",
          "`doku.index.query(texto)` ejecuta una consulta como un bloque de consulta y devuelve sus filas; `doku.templates.render(nombre, valores)` rellena una plantilla de la carpeta templates.",
          "`doku.ui.notify(texto)` muestra un mensaje, `doku.ui.prompt(etiqueta)` pide una línea de texto (`null` si cancelas); `doku.commands.register(id, nombre, función)` añade un comando a la paleta.",
          "`doku.events.on(nombre, función)` se ejecuta con `'note:saved'` (`{ path, auto }`), `'journal:created'` (`{ path, date }`) y `'vault:opened'` (`{ name }`).",
          "Cada escritura te pregunta antes, salvo que hayas elegido “Sin preguntar” para ese script; con el historial de notas activado, Doku guarda una versión de la nota antes y después, y lista las escrituras en la ventana de scripts.",
          "Un script que tarda más de 2 segundos o usa demasiada memoria se detiene. Si su texto cambia, espera a que permitas la nueva versión.",
        ],
        steps: [
          "Con tu gestor de archivos u otro editor, crea la carpeta `.doku/scripts` dentro de tu bóveda, y en ella un archivo `hola.js`.",
          "Copia uno de los ejemplos de abajo en el archivo y guárdalo.",
          "En Doku, ejecuta Gestionar scripts… desde la paleta de comandos: el script aparece en la lista, pero aún no se ejecuta.",
          "Permítelo en este ordenador y elige si sus escrituras te preguntan antes.",
          "Abre la paleta otra vez: los comandos que añadió el script aparecen ahí. Ejecuta uno.",
        ],
        items: [
          { keys: "Paleta › Gestionar scripts…", action: "Permitir scripts, elegir cómo escriben, ver sus errores" },
          { keys: "Paleta › un comando de un script", action: "Ejecutar el comando que registró un script" },
        ],
        snippetLabel: "Tres ejemplos (un archivo cada uno en .doku/scripts)",
        snippet: `// Reúne en una nota las tareas abiertas de la bóveda.
// El primer comentario es lo que muestra la ventana de scripts.
doku.commands.register('tasks-digest', 'Reunir tareas abiertas', () => {
  const result = doku.index.query('(task TODO)');
  const lines = result.ok ? result.rows.map((row) => \`- [[\${row.path}]] \${row.text ?? ''}\`) : [];
  doku.notes.write('Tareas abiertas.md', \`# Tareas abiertas\\n\\n\${lines.join('\\n')}\\n\`);
  doku.ui.notify(\`\${lines.length} tareas abiertas reunidas\`);
});

// Pide un título y crea una nota de reunión con la plantilla "Reunión".
doku.commands.register('new-meeting', 'Nueva nota de reunión', () => {
  const title = doku.ui.prompt('Título de la reunión');
  if (!title) return;
  doku.notes.write(\`Reuniones/\${title}.md\`, doku.templates.render('Reunión', { title }));
});

// Saluda cuando se crea una nueva nota del día.
doku.events.on('journal:created', ({ path }) => {
  doku.ui.notify(\`Nuevo día: \${path}\`);
});`,
      },
      importExport: {
        title: "Importar y exportar",
        summary: "Trae notas de otras apps; saca la bóveda como libro, sitio web o Markdown.",
        intro: "Doku solo lee las notas de otras apps y escribe cada exportación en una carpeta nueva o vacía: ni el origen ni la bóveda cambian.",
        bullets: [
          "Importar notas… lee una bóveda de Obsidian, un grafo de Logseq o una exportación de Notion (su archivo ZIP), muestra qué traerá y qué dejará fuera, y luego escribe las notas en una carpeta nueva que se abre como bóveda.",
          "De Logseq, las páginas pasan a ser notas, los diarios siguen siendo notas diarias y se conservan las propiedades `clave:: valor`. De Notion desaparece el código al final de cada nombre, y una base de datos pasa a ser una carpeta de notas, una por fila, con una nota que muestra sus filas en una tabla.",
          "Exportar un libro… imprime varias notas en un solo PDF: elígelas una a una, o toma una carpeta, los resultados de una consulta o los enlaces de una nota índice. Ordena los capítulos arrastrándolos, o con Alt y las flechas.",
          "El libro tiene portada, índice con números de página, un capítulo por nota y, si lo quieres, un índice de etiquetas; los enlaces entre capítulos saltan dentro del PDF.",
          "Exportar la bóveda… escribe un sitio web que se abre en cualquier navegador, incluso sin red: una página por nota, enlaces entre las páginas, las notas que enlazan a cada página, una búsqueda y un tema claro y otro oscuro.",
          "El mismo comando escribe la bóveda como archivos Markdown con sus adjuntos, con los enlaces como wikienlaces o como enlaces Markdown, para otra app o un archivo.",
        ],
        steps: [
          "Ejecuta Importar notas… desde la paleta de comandos y elige de dónde vienen las notas: Obsidian, Logseq o Notion.",
          "Elige la carpeta de la bóveda, el grafo de Logseq o la exportación de Notion (su archivo .zip también sirve).",
          "Lee lo que se importará y lo que se queda fuera, elige una carpeta nueva o vacía y haz clic en Importar: se abre como tu bóveda.",
          "Para imprimir varias notas como un solo PDF, ejecuta Exportar un libro…, añade las notas o una carpeta, arrastra los capítulos al orden que quieras y exporta.",
          "Para publicar la bóveda como un sitio web que funciona sin red, ejecuta Exportar la bóveda… y elige una carpeta vacía.",
        ],
        items: [
          { keys: "Paleta › Importar notas…", action: "Importar de Obsidian, Logseq o Notion" },
          { keys: "Paleta › Exportar un libro…", action: "Imprimir varias notas en un solo PDF" },
          { keys: "Paleta › Exportar la bóveda…", action: "Escribir la bóveda como sitio web o como Markdown" },
          { keys: "Alt+↑ / Alt+↓", action: "Mover el capítulo enfocado del libro" },
        ],
      },
      assistants: {
        title: "Asistentes de IA",
        summary: "Deja que Claude, Codex u otro asistente busque y lea en una bóveda, si quieres.",
        intro: "Los asistentes compatibles con MCP pueden trabajar con tus notas a través de Doku: buscan, leen, siguen los enlaces y enumeran tus tareas. Está desactivado hasta que lo actives, bóveda por bóveda.",
        bullets: [
          "Todo ocurre en este ordenador: Doku no abre puertos ni se conecta a nada. Es el asistente quien inicia el servidor de Doku, incluso con Doku cerrado.",
          "Lo que lee el asistente se envía a la empresa que lo gestiona: comparte solo las bóvedas que aceptes enviar.",
          "Con Lectura busca, lee notas, ejecuta consultas y enumera tareas, etiquetas y enlaces entrantes.",
          "Con Lectura y escritura también crea notas, añade texto al final de una nota, define propiedades y completa tareas. Nunca elimina ni renombra, y el texto anterior queda en el historial de la nota.",
          "Desactiva la bóveda en Preferencias y el asistente pierde el acceso al momento.",
        ],
        steps: [
          "Abre Preferencias y ve a Asistentes de IA.",
          "Elige Lectura para la bóveda que quieras compartir.",
          "En Conectar un asistente, elige el tuyo y copia la configuración.",
          "Para Claude Code, ejecuta el comando en un terminal; para los demás, pega el texto en su archivo de configuración y reinícialos.",
          "Pregunta al asistente algo sobre tus notas, por ejemplo qué tareas vencen esta semana.",
        ],
      },
      pdf: {
        title: "PDF",
        summary: "Lee los PDF de la bóveda y resalta lo importante.",
        intro: "Los PDF de la bóveda se abren en un visor sobre el editor: haz clic en uno en el panel de la bóveda o sigue un enlace a él. Los resaltados se guardan en una nota junto al PDF, así aparecen en la búsqueda, los backlinks y el grafo como cualquier otra nota.",
        bullets: [
          "Selecciona texto y elige Resaltar (o pulsa H) para guardarlo en el color elegido; dibuja un área para resaltar una figura o una tabla.",
          "Cada resaltado se convierte en una línea de la nota “nombre.annotations.md”, con un enlace a su página: [[Paper.pdf#page=3&hl=…]].",
          "Enlaza una página desde cualquier nota con [[Paper.pdf#page=12]]: el visor se abre en esa página.",
          "La búsqueda encuentra palabras en todo el PDF; el panel lateral muestra su índice y tus resaltados.",
          "Invertir los colores hace cómoda la lectura de un PDF claro con el tema oscuro.",
        ],
        steps: [
          "Con tu gestor de archivos, copia un PDF en la carpeta de tu bóveda: aparece en el panel de la bóveda.",
          "Haz clic en él: el visor se abre sobre el editor.",
          "Selecciona una frase y pulsa H: el resaltado se guarda con el color que elegiste.",
          "Abre la nota “nombre.annotations.md” que Doku escribe junto al PDF: cada resaltado es una línea con un enlace de vuelta a su página.",
          "En cualquier nota, escribe `[[nombre.pdf#page=3]]`: al seguir el enlace se abre el PDF en esa página.",
        ],
        items: [
          { keys: "H", action: "Resaltar el texto seleccionado" },
          { keys: "Ctrl + F, luego H", action: "Resaltar el texto encontrado" },
          { keys: "Re Pág · Av Pág", action: "Página anterior o siguiente" },
          { keys: "+ · −", action: "Zoom" },
          { keys: "Ctrl + F", action: "Buscar en el PDF" },
          { keys: "Supr", action: "Quitar el resaltado enfocado" },
          { keys: "Esc", action: "Cerrar el PDF" },
        ],
        snippetLabel: "Un enlace a una página de un PDF",
        snippet: "Mira [[Artículo.pdf#page=12]] para ver la figura.",
      },
      graph: {
        title: "Grafo",
        summary: "Mira cómo se enlazan tus notas entre sí.",
        intro: "El grafo dibuja cada nota de la bóveda como un punto y cada enlace entre dos notas como una línea. Un punto crece con las notas que lo enlazan y toma el color de su carpeta o de su primera etiqueta.",
        bullets: [
          "Se abre desde Grafo en el panel de la bóveda, o con el comando Grafo de la paleta. Un clic en una nota la abre; al pasar por encima se ven sus enlaces.",
          "Los filtros dejan una carpeta o una etiqueta y ocultan las notas sin enlaces o las notas diarias; Etiquetas como nodos añade un nodo por etiqueta, unido a sus notas.",
          "Escribe en el campo de búsqueda para resaltar notas; Intro abre la primera.",
          "La pestaña Grafo del panel derecho muestra las notas a uno, dos o tres enlaces de la nota que estás leyendo.",
          "Guardar como imagen conserva el grafo en PNG o en SVG.",
        ],
        steps: [
          "Con una bóveda abierta, haz clic en Grafo en el panel de la bóveda, o ejecuta Grafo desde la paleta de comandos.",
          "Pasa el cursor por un punto para ver sus enlaces y haz clic para abrir esa nota.",
          "Escribe en el campo de búsqueda del grafo para resaltar las notas que coinciden; Intro abre la primera.",
          "Usa los filtros para quedarte con una carpeta o una etiqueta, o activa Etiquetas como nodos.",
          "De vuelta en una nota, abre la pestaña Grafo del panel derecho para ver solo las notas a su alrededor.",
        ],
        items: [
          { keys: "← ↑ → ↓", action: "Mover el grafo" },
          { keys: "+ / −", action: "Acercar y alejar" },
          { keys: "0", action: "Ajustar el grafo a la vista" },
          { keys: "Esc", action: "Volver al editor" },
        ],
      },
      shortcuts: {
        title: 'Atajos y ritmo',
        summary: 'Menos ratón, más continuidad.',
        intro:
          'Doku premia un flujo sereno. Las acciones frecuentes están cerca, pero el teclado debe sostener todo el recorrido base.',
        bullets: [
          'Usa Escape para cerrar menús y diálogos cuando quieras volver enseguida a la página.',
          'Usa Cmd/Ctrl+S para guardar y Cmd/Ctrl+Shift+S para abrir Guardar como.',
          'Guarda con regularidad aunque el autoguardado esté activo: el estado siempre te dice dónde estás.',
          'Mantén los paneles cerrados al redactar y ábrelos solo durante revisión o control de estructura.',
        ],
        items: [
          { keys: 'Ctrl/Cmd + S', action: 'Guardar el documento' },
          { keys: 'Ctrl/Cmd + Mayús + S', action: 'Guardar como…' },
          { keys: 'Ctrl/Cmd + N', action: 'Nuevo documento vacío' },
          { keys: 'Ctrl/Cmd + W', action: 'Cerrar la pestaña activa' },
          { keys: 'Ctrl/Cmd + Tab', action: 'Pestaña siguiente (Mayús para la anterior)' },
          { keys: 'Ctrl/Cmd + 1…9', action: 'Ir a la pestaña 1…9' },
          { keys: 'Esc', action: 'Cierra menús, diálogos y modo inmersivo' },
          { keys: '↑ ↓ / RePág AvPág / Inicio Fin / Espacio', action: 'Desplaza la página de la vista previa' },
          { keys: '← →', action: 'Desplaza la vista previa en horizontal cuando desborda' },
          { keys: "Ctrl/Cmd + clic en un enlace", action: "Abre la nota enlazada (bóveda); con Mayús, la muestra en el panel derecho" },
        ],
      },
      visualBlocks: {
        title: 'Diagramas y gráficos',
        summary: 'Dibuja con texto: Mermaid, Markmap, gráficos.',
        intro:
          'Tres bloques cercados convierten texto simple en imágenes renderizadas en vivo en la vista previa e incrustadas como figuras en cada PDF exportado.',
        bullets: [
          '`mermaid` dibuja diagramas de flujo, secuencia, clases y estados.',
          '`markmap` convierte un esquema de títulos en un mapa mental.',
          '`chart` toma un pequeño bloque JSON (barras, líneas, áreas, tarta) y lo dibuja con la paleta de la app.',
          'Inserta una plantilla lista desde la barra de acciones rápidas; los bloques inválidos muestran un error claro en lugar de romper la página.',
        ],
        snippetLabel: 'Tres bloques para copiar',
        snippet: `## Diagrama

\`\`\`mermaid
flowchart LR
  A[Idea] --> B[Borrador]
  B --> C[Revisión]
  C --> D[PDF]
\`\`\`

## Mapa mental

\`\`\`markmap
# Proyecto
## Investigación
## Escritura
### Capítulos
## Publicación
\`\`\`

## Gráfico

\`\`\`chart
{
  "kind": "chart",
  "chartType": "bar",
  "title": "Palabras por capítulo",
  "xKey": "capítulo",
  "yKeys": ["palabras"],
  "data": [
    { "capítulo": "1", "palabras": 1200 },
    { "capítulo": "2", "palabras": 1850 },
    { "capítulo": "3", "palabras": 940 }
  ]
}
\`\`\``,
      },
      exportPdf: {
        title: 'Exportar a PDF',
        summary: 'Dos perfiles, una página A4.',
        intro:
          'El botón Exportar produce un documento A4 real, totalmente sin conexión, con el runtime incluido. Nada se recorta y el archivo coincide con lo que muestra la vista previa.',
        bullets: [
          'Tipográfico (LuaLaTeX): composición de libro con microtipografía, código con saltos, tablas adaptativas y márgenes de encuadernación espejados.',
          'Web/impresión (WeasyPrint): el gemelo impreso de la página de vista previa — misma escala tipográfica, espaciado, colores y fuentes.',
          'Las tablas anchas se ajustan a la columna, las palabras largas y las URL saltan de línea, el código nunca se sale de la hoja, los encabezados de tabla se repiten entre páginas.',
          'Los bloques Mermaid, Markmap y chart se incrustan como imágenes; la fuente de escritura elegida se usa para cuerpo, títulos y código.',
        ],
      },
      typography: {
        title: 'Tipografía, tema y zoom',
        summary: 'Haz tuya la página sin salir de ella.',
        intro:
          'Doku incluye 42 familias de fuentes de código abierto, tres temas más una paleta personalizada y zoom de interfaz del 75% al 150%.',
        bullets: [
          'Elige la fuente de escritura en Preferencias: se aplica a la interfaz, el editor, la vista previa y la exportación PDF.',
          'El modo de accesibilidad cambia a OpenDyslexic, Atkinson Hyperlegible o Lexend para una lectura sin esfuerzo.',
          'Los temas claro, oscuro y del sistema siguen al SO; el tema personalizado permite fijar cada color de la interfaz.',
          'Los colores del contenido (enlaces, títulos, código, citas) se ajustan desde la barra de acciones rápidas y se restablecen con un clic.',
        ],
      },
      workspace: {
        title: 'Espacio de trabajo, paneles y datos',
        summary: 'Dónde viven archivos y estado.',
        intro:
          'La barra izquierda es un explorador en vivo de la carpeta actual; la derecha muestra métricas, documentos recientes y estado de sesión. Todo se guarda en local.',
        bullets: [
          'Abre un archivo guardado para convertir la barra izquierda en un explorador: crea archivos y carpetas, expande directorios, salta entre documentos.',
          'Las pestañas recuerdan lo que estaba abierto; la sesión y el modo de vista se restauran en el siguiente inicio.',
          'El autoguardado protege los borradores; la insignia de estado del encabezado siempre indica si la página está guardada.',
          'Los datos viven en Documentos/Doku (o en AppUser junto al ejecutable en la versión portable para Windows).',
        ],
      },
      notes: {
        title: "Bóveda, enlaces y referencias",
        summary: "Notas que hablan entre sí.",
        intro:
          "Una bóveda es una carpeta normal de archivos Markdown que Doku indexa en tu ordenador. Sirve para conectar notas: escribe [[Nombre]] y una nota remite a otra, ves quién cita qué y puedes renombrar sin romper los enlaces. Los archivos siguen siendo tuyos, legibles en cualquier editor, y Doku solo los modifica después de preguntarte.",
        bullets: [
          "Para empezar: Archivo → Abrir bóveda… y elige una carpeta, también una que ya uses con Obsidian o Logseq. La tarjeta de la izquierda cuenta notas, etiquetas y tareas abiertas; el índice sigue también los cambios hechos fuera de Doku.",
          "Enlazar: escribe `[[` y Doku propone notas por título o alias; `[[Nota#` propone sus títulos, `((` los bloques con un id. Con `[[Nota|otro texto]]` el enlace muestra un texto distinto.",
          "Seguir: en la vista previa basta un clic; en el editor, Ctrl+clic (⌘+clic en Mac). Si te detienes sobre un enlace ves el inicio de la nota sin abrirla. Mayús+clic (Ctrl+Mayús+clic en el editor) muestra la nota en el panel derecho, junto a la que estás leyendo.",
          "Un enlace discontinuo lleva a una nota que aún no existe: haz clic y Doku pregunta si crearla y dónde. Es la forma más rápida de hacer crecer una idea.",
          "Referencias: en el panel derecho, la pestaña con el icono de enlace muestra las notas que remiten a la abierta, con la línea del enlace, y las que la nombran sin enlace; “Enlazar” convierte la mención en enlace tras una confirmación.",
          "Renombrar o mover: Archivo → Renombrar o mover…, o arrastra la nota a una carpeta. Doku enumera primero las notas que actualizará, luego corrige todos los enlaces y guarda una copia de los archivos en .doku/history.",
          "Un `^id` al final de una línea da nombre a ese bloque, para citarlo en otro sitio con `((id))` o `[[Nota#^id]]`. El id se queda en el archivo pero no se ve en la vista previa ni en el PDF. El número después de un bloque dice cuántas veces remiten a él otras notas: haz clic para ver dónde.",
          "Imágenes: `![[mapa.png]]` muestra una imagen de la bóveda esté donde esté, buscada por su nombre; `![[mapa.png|Un mapa]]` añade el texto que se lee en voz alta y `![[mapa.png|300]]` fija su ancho. Los PDF la imprimen como la muestra la vista previa.",
          "En los PDF de las notas de la bóveda los enlaces se leen como texto, sin dirección. Bóveda y enlaces se desactivan en Preferencias → Funciones en vista previa; “Notas con avisos” en la tarjeta señala un front matter que corregir.",
        ],
        steps: [
          "En el menú Archivo elige Abrir bóveda… y escoge una carpeta para tus notas: una vacía, o una que ya uses con Obsidian o Logseq.",
          "Espera a que la tarjeta de la bóveda, a la izquierda, diga que el índice está al día; luego haz clic en una nota del panel de la bóveda para abrirla.",
          "Para escribir una nota nueva, pulsa Ctrl/Cmd+O, escribe su nombre y elige la última fila: Doku la crea y la abre.",
          "En la nota, escribe `[[`, elige otra nota de la lista y pulsa Intro: el enlace se escribe solo.",
          "Abre el panel derecho y elige la pestaña con el icono de enlace: lista las notas que apuntan a la que estás leyendo.",
        ],
        snippetLabel: "Una nota para guardar en tu bóveda",
        snippet: `# Proyecto Alfa

Objetivo: entregar la primera versión antes de marzo. ^objetivo

Reunión de inicio en [[Diario#Lunes]], detalles en el [[Plan|plan de trabajo]].
Ideas aún por escribir: [[Riesgos]].

En otra nota, ((objetivo)) recupera la frase con el id.`,
      },
      search: {
        title: "Búsqueda y paleta de comandos",
        summary: "Cualquier nota, línea o acción desde el teclado.",
        intro:
          "Una sola ventana con tres pestañas: comandos, notas y búsqueda en el texto de la bóveda. Se abre desde el teclado o con la lupa de la barra superior; Tab pasa de una pestaña a otra, las flechas eligen una fila e Intro la ejecuta.",
        bullets: [
          "Comandos (Ctrl+K, ⌘K en Mac): cada acción de Doku por su nombre, con su atajo. Bastan unas letras, aunque estén sueltas: «gcm» encuentra «Guardar como…». Los últimos comandos usados aparecen primero.",
          "Notas (Ctrl+O): salta a una nota por título o alias. Si ninguna nota tiene ese nombre, la última fila la crea.",
          "Buscar (Ctrl+Mayús+F): palabras en cualquier orden, “frases exactas” entre comillas, -palabra para dejar fuera las notas que la contienen. Cada nota muestra las líneas encontradas; Intro abre la nota en esa línea.",
          "Los operadores acotan la búsqueda: tag:proyecto, path:Archivo/, prop:estado=borrador, task:todo o task:done, has:link, has:image… Un menos delante excluye. Con el campo vacío aparece la lista de operadores, y un clic inserta uno.",
          "Reemplazar (Ctrl+Mayús+H): escribe qué buscar y qué poner en su lugar, revisa la vista previa nota por nota y desmarca las que quieras dejar igual. Doku solo reemplaza palabras completas, no toca el front matter ni los enlaces (para renombrar una nota está Renombrar o mover…, que actualiza sus enlaces) y antes guarda una copia de los archivos en .doku/history.",
          "Notas y búsqueda necesitan una bóveda abierta; los comandos funcionan siempre. Búsqueda y paleta se pueden desactivar en Preferencias → Funciones en vista previa.",
        ],
        steps: [
          "Pulsa Ctrl/Cmd+K, o haz clic en la lupa de la barra de herramientas: se abre la paleta de comandos.",
          "Escribe unas letras de una acción, por ejemplo “exp” para Exportar a PDF…, y pulsa Intro para ejecutarla.",
          "Con una bóveda abierta, pulsa Ctrl/Cmd+O y escribe parte del nombre de una nota para saltar a ella.",
          "Pulsa Ctrl/Cmd+Mayús+F, escribe una palabra o un operador como `tag:proyecto`, y pulsa Intro en una línea para abrir la nota justo ahí.",
          "Para cambiar una palabra en muchas notas a la vez, pulsa Ctrl/Cmd+Mayús+H, revisa la vista previa nota por nota y confirma.",
        ],
        items: [
          { keys: "Ctrl/Cmd + K", action: "Paleta de comandos" },
          { keys: "Ctrl/Cmd + O", action: "Abrir una nota por nombre" },
          { keys: "Ctrl/Cmd + Mayús + F", action: "Buscar en la bóveda" },
          { keys: "Ctrl/Cmd + Mayús + H", action: "Reemplazar en la bóveda" },
          { keys: "Tab / Mayús + Tab", action: "Pestaña siguiente o anterior de la paleta" },
          { keys: "↑ ↓ / RePág AvPág", action: "Recorrer las filas" },
          { keys: "Intro", action: "Abrir o ejecutar la fila elegida" },
          { keys: "Esc", action: "Cerrar la paleta" },
        ],
      },
      properties: {
        title: "Propiedades, etiquetas y espacios de nombres",
        summary: "Metadatos con tipo, sin tocar el YAML.",
        intro: "El panel Propiedades, a la derecha, muestra el front matter de la nota de la bóveda abierta como filas de nombres y valores, cada una con un editor según su tipo. Doku solo reescribe la línea que cambias: el orden, los comentarios y el formato del resto quedan como los escribiste.",
        bullets: [
          "Tipos: texto, número, casilla, fecha, fecha y hora, lista, enlace y lista de enlaces. Doku deduce el tipo de cada propiedad a partir de toda la bóveda y sugiere los nombres y valores que ya se usan.",
          "Añadir propiedad crea el front matter si la nota no lo tiene. La papelera quita una propiedad, y Ctrl+Z deshace cualquier cambio, como en el editor.",
          "Propiedades de bloque: coloca el cursor en un bloque para ver y editar sus líneas clave:: valor, como las escribe Logseq. En la vista previa aparecen como una fila compacta bajo el bloque.",
          "#etiqueta en el texto y tags: en el front matter son la misma etiqueta. #área/sub es hija de #área: la sección Etiquetas de la bóveda muestra el árbol con el número de notas, y buscar tag:área incluye las hijas.",
          "Haz clic en una etiqueta, en el árbol o en un chip de la vista previa, para abrir su página: todas las notas y bloques con esa etiqueta, sin crear ningún archivo. Esc la cierra.",
          "Espacio de nombres: una nota en Proyecto/Cliente/ muestra las carpetas por encima y las notas de la carpeta con su nombre. Un esquema opcional en .doku/config.json fija tipos y valores permitidos; un valor que no encaja recibe un icono de aviso. Propiedades y etiquetas se pueden desactivar en Preferencias → Funciones en vista previa.",
        ],
        steps: [
          "Abre una nota de tu bóveda y muestra el panel derecho.",
          "Elige la pestaña Propiedades y haz clic en Añadir propiedad: ponle de nombre `estado` y de valor `borrador`. Doku escribe el front matter por ti.",
          "Escribe `#idea` en cualquier parte del texto: la etiqueta aparece en la sección Etiquetas del panel de la bóveda, con el número de notas que la llevan.",
          "Haz clic en la etiqueta, en ese árbol o en la vista previa, para abrir su página con todas las notas y bloques que la llevan; Esc la cierra.",
          "Bajo un elemento de lista, escribe `page:: 12` en la línea siguiente, con sangría: con el cursor en ese bloque, la pestaña Propiedades muestra también su propiedad.",
        ],
        snippetLabel: "Propiedades para copiar",
        snippet: "---\nestado: leyendo\nvaloración: 4\ntags: [libro, novela]\n---\n# Dune\n\n- Notas del primer capítulo\n  página:: 12",
      },
      manual: {
        title: 'Manual Markdown',
        summary: 'Referencia italiana integrada firmada por Lorenzo DM.',
        intro:
          'Esta sección integra el manual Markdown completo en italiano proporcionado para Doku y lo presenta dentro del producto como referencia editorial de Lorenzo DM.',
        bullets: [
          'El manual se mantiene en italiano porque ese es el texto autoral integrado en el producto.',
          'Puedes copiar cualquier bloque de ejemplo y probarlo directamente dentro de Doku.',
          'La vista previa en vivo permite comparar inmediatamente la sintaxis y el resultado renderizado.',
        ],
        snippetLabel: 'Manual completo',
        snippet: `# Manual Markdown

Versión: 20201226  
Por Lorenzo DM

Esta ficha esencial parte del material de referencia de [Markdown Guide](https://www.markdownguide.org) y ha sido adaptada para un uso práctico dentro de Doku.

## Sumario

### Fundamentos

1. [Sintaxis básica](#sintaxis-basica)
2. [Títulos](#titulos)
3. [Negrita](#negrita)
4. [Cursiva](#cursiva)
5. [Bloque de cita](#bloque-de-cita)
6. [Listas](#listas)
7. [Código](#codigo)
8. [Línea de separación](#linea-de-separacion)
9. [Enlaces](#enlaces)
10. [Imágenes](#imagenes)

### Extensiones útiles

1. [Sintaxis extendida](#sintaxis-extendida)
2. [Notas al pie](#notas-al-pie)
3. [Tablas](#tablas)
4. [Superíndice y subíndice](#superindice-y-subindice)
5. [Bloques de código](#bloques-de-codigo)
6. [ID y enlaces a encabezados](#id-y-enlaces-a-encabezados)
7. [Texto resaltado](#texto-resaltado)
8. [Caracteres especiales](#caracteres-especiales)

## Sintaxis básica

Estos son los elementos definidos por el Markdown original de John Gruber. Son los que casi cualquier aplicación soporta.

## Títulos

Deja siempre un espacio entre \`#\` y el texto.

\`\`\`md
# Título 1
## Título 2
### Título 3
#### Título 4
##### Título 5
###### Título 6
\`\`\`

## Negrita

\`\`\`md
**texto en negrita**
\`\`\`

Resultado: **texto en negrita**

## Cursiva

\`\`\`md
_texto en cursiva_
*texto en cursiva*
\`\`\`

Resultado: _texto en cursiva_ o *texto en cursiva*

Combinaciones útiles:

\`\`\`md
_texto con **énfasis parcial**_
**_texto muy enfatizado_**
\`\`\`

## Bloque de cita

\`\`\`md
> Primer párrafo.
>
> Segundo párrafo.
\`\`\`

> Primer párrafo.
>
> Segundo párrafo.

## Listas

### Lista numerada

\`\`\`md
1. Primer elemento
2. Segundo elemento
    1. Primer subelemento
    2. Otro subelemento
3. Tercer elemento
\`\`\`

### Lista no numerada

\`\`\`md
- Primer elemento
- Segundo elemento
    - Subelemento
    - Otro subelemento
- Tercer elemento
\`\`\`

## Código

Para el código en línea usa el acento grave.

\`\`\`md
\`código\`
\`\`\`

Resultado: \`código\`

## Línea de separación

\`\`\`md
***
\`\`\`

***

Recuerda dejar una línea vacía después.

## Enlaces

\`\`\`md
[Liber Liber](https://www.liberliber.it)
<https://www.liberliber.it>
\`\`\`

## Imágenes

\`\`\`md
![texto descriptivo](immagini/image.jpg)
_esta es la leyenda_
\`\`\`

O una imagen en la web:

\`\`\`md
![Liber Liber](https://www.liberliber.it/online/wp-content/uploads/2017/03/logo_liberliber.png)
*Este es el logo de Liber Liber*
\`\`\`

## Sintaxis extendida

Muchas aplicaciones modernas soportan funciones adicionales además del Markdown básico.

## Notas al pie

\`\`\`md
Aquí tenemos la referencia a una nota[^1].

[^1]: Y esta es la nota.
\`\`\`

## Tablas

\`\`\`md
| izquierda | centro | derecha |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |
\`\`\`

| izquierda | centro | derecha |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |

## Superíndice y subíndice

\`\`\`md
X^2^
H~2~O
\`\`\`

Resultado esperado en renderizadores compatibles: X^2^ y H~2~O

## Bloques de código

\`\`\`\`md
\`\`\`
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}
\`\`\`
\`\`\`\`

## ID y enlaces a encabezados

\`\`\`md
#### Título de ejemplo {#un-titulo}
[Ir al título](#un-titulo)
[Ir a un título normal](#titulo-clicable)
\`\`\`

## Texto resaltado

\`\`\`md
==Este es un texto resaltado==
\`\`\`

## Caracteres especiales

Cuando sea necesario, antepón una barra invertida:

\`\`\`md
\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\< \\> \\# \\+ \\. \\! \\|
\`\`\`

## Nota final

No todas las extensiones son soportadas por todos los convertidores, pero esta ficha cubre las formas más útiles para el trabajo editorial cotidiano dentro de Doku.`,
      },
    },
  },
};
