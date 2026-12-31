import type { Dictionary } from '../keys.js';

export const pt: Dictionary = {
  app: {
    name: 'Doku',
    loading: 'A abrir a área de trabalho…',
    errorTitle: 'Algo correu mal.',
    unknownError: 'Erro desconhecido',
    skipToEditor: 'Saltar para o editor',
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
    lightDescription: 'Warm Ivory — tom editorial diurno com acento azul',
    dark: 'Escuro',
    darkDescription: 'Deep Slate — tom suave com acento azul',
    custom: 'Personalizado',
    customDescription: 'Uma paleta editorial definida por si',
    system: 'Sistema',
    systemDescription: 'Acompanha as preferências do sistema',
  },
  wizard: {
    eyebrow: 'Bem-vindo ao Doku',
    steps: {
      language: 'Idioma',
      theme: 'Tema',
      font: 'Fonte',
      confirm: 'Pronto',
    },
    language: {
      title: 'Escolha o seu idioma',
      subtitle: 'O Doku falará consigo no idioma que preferir. Pode mudar a qualquer momento.',
    },
    theme: {
      title: 'Escolha a atmosfera',
      subtitle: 'Duas identidades editoriais no mesmo nível. A pré-visualização atualiza ao vivo.',
      previewHeading: 'Uma página digna de cuidado',
      previewBody:
        'O Doku trata a página como o coração do seu ofício. Cada superfície, cada espaço e cada detalhe tipográfico foram afinados para manter as palavras em primeiro plano.',
    },
    font: {
      title: 'Escolha a fonte de escrita',
      subtitle:
        'Escolha a tipografia que o Doku usará na interface, editor, pré-visualização e exportação PDF.',
      previewLabel: 'Pré-visualização',
      sampleText:
        'Um parágrafo claro facilita ler, editar e exportar notas longas.',
    },
    confirm: {
      title: 'Tudo pronto — abra o seu estúdio',
      subtitle: 'As suas preferências são guardadas neste dispositivo.',
      languageLabel: 'Idioma',
      themeLabel: 'Tema',
      fontLabel: 'Fonte',
      nextSteps:
        'Depois do assistente, entra diretamente na página. Pode mudar estas escolhas quando quiser nas Preferências.',
    },
    actions: {
      back: 'Voltar',
      next: 'Continuar',
      finish: 'Entrar no Doku',
    },
  },
  workspace: {
    breadcrumbHome: 'Início',
    breadcrumbWorkspace: 'Workspace',
    untitledDocument: 'Documento sem título',
    statusLocal: 'Local-first',
    statusReady: 'Shell pronta',
    documentTitleLabel: 'Título do documento',
    documentTitlePlaceholder: 'Título do documento',
    leftPanelLabel: 'Painel esquerdo',
    rightPanelLabel: 'Painel direito',
    guide: 'Guia',
    export: 'Exportar',
    settings: 'Preferências',
    info: 'Sobre',
    fileMenu: {
      trigger: 'Ficheiro',
      newDocument: 'Novo documento',
      openFile: 'Abrir ficheiro…',
      recentHeading: 'Recentes',
      recentEmpty: 'Nenhum documento recente',
      openVault: 'Abrir cofre…',
      closeVault: 'Fechar cofre',
      recentVaultsHeading: 'Cofres recentes',
    },
    tabs: {
      label: 'Documentos abertos',
      close: 'Fechar documento',
      closeDirtyConfirm: 'Este documento tem alterações não guardadas. Fechar mesmo assim?',
      closeDirtyTitle: 'Fechar sem guardar?',
      closeDirtyAction: 'Fechar sem guardar',
      closeDirtyCancel: 'Continuar a editar',
      missingDocumentFile: 'O ficheiro já não está disponível no disco.',
      reopenFromDisk: 'Reabrir do disco',
      scrollPrev: 'Deslocar os separadores para a esquerda',
      scrollNext: 'Deslocar os separadores para a direita',
    },
    quickActions: {
      toggleShow: 'Mostrar ações rápidas',
      toggleHide: 'Ocultar ações rápidas',
      barLabel: 'Ações rápidas Markdown',
      tableButton: 'Tabela',
      tableRows: 'Linhas',
      tableColumns: 'Colunas',
      tableInsert: 'Inserir tabela',
      h1: 'H1',
      h2: 'H2',
      bold: 'Negrito',
      italic: 'Itálico',
      link: 'Ligação',
      image: 'Imagem',
      bulletList: 'Pontos',
      orderedList: 'Numerada',
      checklist: 'Checklist',
      quote: 'Citação',
      inlineCode: 'Código inline',
      codeBlock: 'Bloco código',
      inlineFormula: 'Fórmula inline',
      formulaBlock: 'Bloco fórmula',
      divider: 'Separador',
      mermaidDiagram: 'Diagrama',
      markmapMindmap: 'Mapa mental',
      chartBlock: 'Gráfico',
    },
    immersive: {
      enter: 'Modo imersivo',
      exit: 'Sair do modo imersivo',
    },
    contentColors: {
      button: 'Cores',
      title: 'Cores do conteúdo',
      link: 'Links',
      heading: 'Títulos',
      code: 'Blocos de código',
      quote: 'Citações',
      tableHeader: 'Cabeçalho das tabelas',
      tableText: 'Texto das tabelas',
      math: 'Fórmulas',
      readable: 'Valem também no PDF Web/impressão. Se uma cor for difícil de ler na página, o Doku a clareia ou escurece.',
      reset: 'Redefinir',
    },
    previewZoom: {
      label: 'Zoom da pré-visualização',
      zoomIn: 'Ampliar',
      zoomOut: 'Reduzir',
      reset: 'Redefinir zoom',
      fitWidth: 'Ajustar à largura',
      fitPage: 'Ajustar à altura',
    },
    previewInvert: {
      invert: 'Inverter as cores da pré-visualização',
      restore: 'Restaurar as cores da pré-visualização',
    },
    visualBlocks: {
      loading: 'A carregar bloco visual…',
      fallback: 'Bloco visual',
      errorTitle: 'Bloco visual inválido',
      footnoteBack: 'Voltar à chamada da nota',
      mermaidLabel: 'Diagrama Mermaid',
      markmapLabel: 'Mapa mental Markmap',
      chartLabel: 'Gráfico Recharts',
    },
    workspaceExplorer: {
      title: 'Workspace',
      body: 'Os ficheiros da pasta atual ficam por perto para que possa navegar no projeto sem sair da página.',
      empty: 'Ainda não existem ficheiros visíveis nesta pasta.',
      unreadable: 'Não foi possível ler esta pasta. Verifique se ainda existe e se a pode abrir.',
      draftHint: 'Guarde este rascunho para transformar o painel esquerdo num verdadeiro explorador de workspace.',
      openFolder: 'Pasta atual',
      newFile: 'Novo ficheiro',
      newFolder: 'Nova pasta',
      newFilePrompt: 'Nome do novo ficheiro Markdown',
      newFolderPrompt: 'Nome da nova pasta',
      createFileError: 'Não foi possível criar o ficheiro. Verifique o nome e tente novamente.',
      createFolderError: 'Não foi possível criar a pasta. Verifique o nome e tente novamente.',
      openCreatedError: 'O ficheiro foi criado, mas não foi possível abri-lo. Abra-o a partir da lista da pasta.',
      cancel: "Cancelar",
      create: "Criar",
      directory: 'Pasta',
      markdown: 'Ficheiro Markdown',
      asset: 'Asset',
      other: 'Ficheiro',
    },
    inspector: { label: 'Inspetor', document: 'Documento' },
    moreActions: 'Mais',
    projectPanelTitle: 'A sua segunda mente',
    projectPanelBody:
      'Este lado vai acolher navegação, secções recentes e contexto do projeto. Por agora define ritmo, hierarquia e respiração.',
    projectPanelMeta: 'A largura do painel já permanece entre sessões.',
    outlineTitle: 'Placeholder de estrutura',
    outlineBody: 'Títulos, estrutura e saltos rápidos estão disponíveis aqui para navegar pelo conteúdo sem perder o contexto.',
    notesTitle: 'Placeholder de contexto',
    notesBody: 'Notas, metadados e contexto editorial podem viver deste lado sem roubar foco da página.',
    previewTitle: 'Placeholder de preview',
    previewBody: 'Exportações, verificações de estilo e ajudas de leitura chegarão aqui gradualmente.',
    editorEyebrow: 'Área de escrita',
    editorBody:
      'Esta shell estabelece as proporções, transições e calma necessárias para o verdadeiro workspace Markdown.',
    editorLoading: 'A preparar a página…',
    editorErrorTitle: 'Não foi possível carregar o documento',
    editorErrorBody: 'Verifique o caminho do ficheiro ou volte a abri-lo a partir do launcher.',
    outsideEditKept: 'Esta nota também mudou fora do editor, nas mesmas linhas. O seu texto ficou; a outra versão está no histórico da nota.',
    outsideEditReplaced: 'Este ficheiro também mudou fora do editor. A sua versão ficou e substituiu a outra.',
    leaveUnsavedTitle: 'Fechar sem guardar?',
    leaveUnsavedMessage:
      'Não foi possível guardar algumas alterações. Verifique se a pasta está disponível e se pode escrever nela. Se fechar o Doku agora, essas alterações perdem-se.',
    leaveUnsavedConfirm: 'Fechar sem guardar',
    leaveUnsavedCancel: 'Manter o Doku aberto',
    missingDocumentNotice:
      'O documento selecionado já não está disponível. O Doku manteve o separador aberto e removeu a entrada obsoleta dos recentes.',
    save: 'Guardar',
    saveAs: 'Guardar como',
    writeMode: 'Escrever',
    previewMode: 'Pré-visualizar',
    splitMode: 'Split',
    previewEyebrow: 'Pré-visualização',
    previewEmpty: 'Comece a escrever e a pré-visualização editorial aparecerá aqui.',
    imageDropzoneEyebrow: 'Largar imagem',
    imageDropzoneTitle: 'Largue a imagem para a importar para este documento.',
    imageImportSuccess: 'Imagem adicionada: {{fileName}}',
    imageImportSaveFirst: 'Guarde o documento antes de importar imagens.',
    imageImportUnsupported: 'Este formato de imagem não é suportado.',
    imageImportMissingSource: 'A imagem selecionada já não está disponível.',
    imageImportAllocationFailed: 'O Doku não conseguiu reservar um caminho local limpo para a imagem.',
    savedStatus: 'Guardado',
    dirtyStatus: 'Alterações por guardar',
    savingStatus: 'A guardar…',
    errorStatus: 'Erro ao guardar',
    savedAtLabel: 'Último guardado',
    autosaveLabel: 'Autosave ativo',
    draftLabel: 'Rascunho',
    fileLabel: 'Ficheiro Markdown',
    wordCountLabel: 'Palavras',
    charCountLabel: 'Caracteres',
    recentDocumentsTitle: 'Documentos recentes',
    recentDocumentsBody: 'Volte rapidamente às páginas em que mexeu mais recentemente.',
    sessionBody: 'Uma leitura rápida do estado de gravação, da vista ativa e do estado local do documento.',
    sessionUpdatedLabel: 'Atualizado',
    sessionViewModeLabel: 'Vista',
    sessionStorageLabel: 'Armazenamento',
    sessionStorageDraft: 'Rascunho local',
    sessionStorageFile: 'Ficheiro ligado',
    untitledPlaceholderBody: 'Uma página em branco, pronta para a primeira linha.',
    leftPanelToggleCollapse: 'Fechar painel esquerdo',
    leftPanelToggleExpand: 'Abrir painel esquerdo',
    rightPanelToggleCollapse: 'Fechar painel direito',
    rightPanelToggleExpand: 'Abrir painel direito',
    resizeLeftPanel: 'Redimensionar painel esquerdo',
    resizeRightPanel: 'Redimensionar painel direito',
  },
  settings: {
    sections: {
      navLabel: 'Secções das preferências',
      general: 'Geral',
      appearance: 'Aparência',
      files: 'Ficheiros',
      advanced: 'Avançado',
    },
    title: 'Preferências',
    subtitle: 'Tudo fica neste dispositivo.',
    languageLabel: 'Idioma',
    languageHint: 'Aplicado de imediato, sem reinício.',
    themeLabel: 'Tema',
    themeHint: 'Claro, escuro ou de acordo com o sistema.',
    zoomLabel: 'Zoom da app',
    zoomHint: 'Dimensiona toda a interface sem alterar a fonte Doku selecionada.',
    restartNotice: 'Reinicie o Doku para aplicar as alterações visuais corretamente.',
    fontLabel: 'Tipografia',
    fontHint: 'Todas as fontes vêm incluídas no Doku e funcionam sem internet, agrupadas por tipo.',
    fontLoading: 'A carregar fontes do sistema…',
    fontDefault: 'Predefinição do Doku',
    fontLatexNotice: 'A exportação PDF usa a mesma fonte para o texto; o código continua monoespaçado (JetBrains Mono se a fonte escolhida não for).',
    fontProfileLabel: 'Configuração de fontes',
    fontUiLabel: 'UI',
    fontPdfLabel: 'PDF e pré-visualização',
    fontMonoLabel: 'Código',
    fontAccessibilityLabel: 'Acessibilidade',
    fontAccessibilityMode: 'Usar a fonte acessível na interface e na área de escrita',
    fontProfiles: {
      professional: 'Profissional',
      allPurpose: 'Versátil',
    },
    openDefaultApps: 'Abrir preferências de apps predefinidas',
    defaultAppLabel: 'App predefinida para ficheiros .md',
    defaultAppsHint: 'Também pode configurar o Doku como app predefinida para ficheiros .md nas definições do sistema.',
    uninstallPreparationLabel: 'Preparação para desinstalação',
    uninstallPreparationButton: 'Preparação para desinstalação',
    uninstallPreparationWorking: 'A limpar…',
    uninstallPreparationHint:
      'Elimina definições, gravações automáticas, logs e dados locais do Doku, e depois fecha a app. Use antes de desinstalar.',
    uninstallPreparationConfirm:
      'Eliminar definitivamente todos os dados de utilizador do Doku e fechar a app?',
    uninstallPreparationTitle: 'Eliminar todos os dados do Doku?',
    uninstallPreparationAction: 'Eliminar e fechar',
    uninstallPreparationCancel: 'Cancelar',
    vault: {
      title: 'Cofre',
      reopenLast: 'Reabrir o último cofre ao iniciar',
      reopenLastHint: 'Se o cofre já não estiver disponível, o Doku abre mesmo assim no seu último documento.',
    },
    previewFeatures: {
      title: 'Funções em pré-visualização',
      hint: 'As funções da v2. As concluídas estão ativas por omissão; pode desligá-las quando quiser. Nenhuma altera os seus ficheiros sem lhe perguntar.',
      flags: {
        vault: {
          label: 'Cofre',
          description: 'Abrir uma pasta como cofre com um índice local de todas as notas.',
        },
        links: {
          label: 'Links e backlinks',
          description: '[[Wikilinks]], aliases, backlinks e renomeação segura.',
        },
        search: {
          label: 'Pesquisa e paleta de comandos',
          description: 'Pesquisa de texto completo com operadores, troca rápida e paleta de comandos.',
        },
        properties: {
          label: 'Propriedades e tags',
          description: 'Front matter tipado, tags e namespaces.',
        },
        outline: {
          label: 'Estrutura e blocos',
          description: 'Blocos no estilo Logseq com ids, referências e incorporações.',
        },
        journal: {
          label: 'Diário e tarefas',
          description: 'Notas diárias, marcadores de tarefas, datas agendadas e prazos, agenda.',
        },
        queries: {
          label: 'Consultas e vistas',
          description: 'Consultas guardadas como lista, tabela, kanban, calendário e galeria.',
        },
        templates: {
          label: 'Modelos',
          description: 'Modelos, trechos e variáveis.',
        },
        graph: {
          label: 'Grafo',
          description: 'Grafo global e local das notas ligadas.',
        },
        cards: {
          label: 'Flashcards',
          description: 'Cartões e lacunas com repetição espaçada.',
        },
        canvas: {
          label: 'Canvas',
          description: 'Canvas infinito guardado como JSON Canvas.',
        },
        pdf: {
          label: 'Visualizador de PDF',
          description: 'Ler e anotar PDFs dentro do cofre.',
        },
        history: {
          label: 'Histórico e lixo',
          description: 'Histórico local de versões com diferenças, restauração e lixo.',
        },
        scripts: {
          label: 'Automações locais',
          description: 'Scripts locais em sandbox com uma API restrita.',
        },
        import: {
          label: 'Importar e exportar',
          description: 'Importar do Obsidian, Logseq e Notion; PDF em livro e site estático.',
        },
      },
    },
    customThemeOpen: 'Editar tema personalizado',
    customThemeHint: 'Ajuste os tokens centrais da paleta e aplique-os ao Doku.',
    close: 'Concluído',
    customTheme: {
      title: 'Tema personalizado',
      adjusted: 'Ajustado para legibilidade: {{ratio}}:1',
      subtitle: 'Crie a sua própria paleta editorial e aplique-a sem reiniciar a aplicação.',
      reset: 'Repor',
      apply: 'Aplicar',
      close: 'Fechar',
      modeLabel: 'Base do tema',
      previewLabel: 'Pré-visualização',
      fields: {
        base: 'Base',
        surface: 'Surface',
        elevated: 'Elevated',
        accent: 'Accent',
        accentSoft: 'Accent soft',
        textPrimary: 'Texto principal',
        textSecondary: 'Texto secundário',
        border: 'Borda',
        focusRing: 'Focus ring',
      },
    },
  },
  defaultAppPrompt: {
    title: 'Definir o Doku como app predefinida para ficheiros .md',
    subtitle: 'O Doku apenas abre as preferências do sistema. Não altera nada em silêncio.',
    openPreferences: 'Abrir preferências do sistema',
    notNow: 'Agora não',
    dontAskAgain: 'Não voltar a perguntar',
    linuxHint: 'No Linux, o caminho exato depende do ambiente de trabalho usado.',
  },
  exportDialog: {
    title: 'Exportar PDF',
    subtitle: 'Escolha o perfil PDF mais adequado ao documento e gere-o localmente.',
    profileLabel: 'Perfil PDF',
    profiles: {
      lualatex: {
        label: 'Tipográfico',
        title: 'PDF tipográfico',
        description:
          'Mais editorial e mais próximo da página impressa. Ideal quando contam hierarquia, ritmo serif e tom de livro.',
      },
      weasy: {
        label: 'Web/impressão',
        title: 'PDF estilo web',
        description:
          'Mais próximo de HTML e print CSS. Útil quando quer uma página moderna, mais parecida com o browser.',
      },
    },
    documentLabel: 'Documento',
    outputLabel: 'Caminho de saída',
    outputHint: 'O Doku está a preparar o PDF e a guardá-lo no destino escolhido.',
    confirm: 'Exportar PDF',
    exporting: 'A exportar…',
    close: 'Fechar',
    successTitle: 'Exportação concluída',
    successBody: 'O PDF foi gerado com sucesso neste caminho.',
    errorTitle: 'Falha na exportação',
    errorGeneric: 'A exportação PDF falhou antes de gerar o ficheiro.',
    errorGlibc:
      'A exportação PDF precisa de uma biblioteca C mais recente do que a deste sistema Linux: glibc {{required}} ou posterior, e este sistema tem a {{system}}. Atualize o sistema ou use o Doku numa versão mais recente do Linux.',
    resultEngineLabel: 'Perfil usado',
    capturing: 'A renderizar diagramas e gráficos para o PDF…',
    visualNote: 'Diagramas Mermaid, mapas Markmap e gráficos são incorporados como imagens, exatamente como a pré-visualização os mostra.',
    a4Note: 'Folha A4, margens de encadernação espelhadas, números de página: o PDF corresponde à página da pré-visualização.',
  },
  vault: {
    empty: {
      title: 'Nenhum cofre aberto',
      body: 'Abra uma pasta para ligar, pesquisar e reencontrar as suas notas. Pode continuar a escrever documentos avulsos como sempre.',
      action: 'Abrir cofre…',
      moreRecent: 'Mais no menu Ficheiro',
    },
    counts: {
      label: 'Conteúdo do cofre',
      notes: 'Notas',
      tags: 'Tags',
      openTasks: 'Tarefas abertas',
      warnings: 'Notas com avisos',
      warningsHint: 'Front matter inválido: estas notas estão indexadas, mas as propriedades devem ser verificadas.',
    },
    sections: {
      files: 'Ficheiros',
    },
    index: {
      opening: 'A abrir o cofre…',
      indexing: 'A indexar · {{indexed}} de {{total}} notas',
      indexingUnknown: 'A indexar…',
      reconciling: 'A atualizar o índice…',
      ready: 'Índice atualizado',
      readyAnnouncement: 'Índice pronto. Notas: {{count}}',
    },
    errors: {
      title: 'Não é possível ler o cofre',
      'not-found': 'O cofre «{{name}}» já não está disponível neste local.',
      'not-a-directory': 'Este item não é uma pasta. Escolha uma pasta para usar como cofre.',
      'permission-denied': 'O Doku não tem permissão para ler esta pasta.',
      'index-failed': 'Algo correu mal durante a indexação. As suas notas não foram alteradas.',
      'outside-vault': 'Este ficheiro está fora do cofre aberto.',
      'no-vault-open': 'Algo correu mal durante a indexação. As suas notas não foram alteradas.',
      'already-exists': 'Já existe um item com este nome.',
      'invalid-name': 'Este nome não pode ser usado para um ficheiro.',
      'invalid-request': 'Pedido inválido.',
      'stale-content': 'A nota mudou entretanto: atualize a lista e tente novamente.',
      retry: 'Tentar novamente',
      removeRecent: 'Remover dos recentes',
    },
    announce: {
      opened: 'Cofre «{{name}}» aberto',
    },
    warnings: {
      open: "Mostrar as notas com avisos ({{count}})",
      title: "Notas com avisos",
      body: "O front matter delas tem linhas que o Doku não consegue ler. As notas continuam indexadas; abra uma para a corrigir.",
      close: "Fechar",
      loading: "A carregar…",
      empty: "Nenhuma nota tem avisos agora.",
      line: "linha {{line}}",
      codes: {
        "frontmatter-malformed": "Front matter ilegível",
        "frontmatter-unclosed": "Front matter não fechado",
      },
    },
  },
  info: {
    title: 'Doku',
    subtitle: 'A sua segunda mente',
    versionLabel: 'Versão',
    licenseLabel: 'Licença',
    local: 'Tudo fica neste dispositivo.',
    support: {
      title: 'Apoie o Doku',
      body: 'O Doku é gratuito, open source e vive apenas no seu dispositivo. Uma doação mantém-no assim e financia as próximas funcionalidades.',
      cta: 'Apoie-me com uma doação',
      note: 'Página PayPal segura, abre no navegador.',
    },
    reportBug: 'Reportar um bug',
    close: 'Fechar',
  },
  links: {
    pane: 'Referências',
    linkedTitle: 'Referências ligadas',
    unlinkedTitle: 'Referências não ligadas',
    filterLabel: 'Filtrar referências',
    filterPlaceholder: 'Filtrar…',
    loading: 'A carregar referências…',
    emptyLinked: 'Nenhuma nota liga aqui ainda.',
    emptyUnlinked: 'Nenhuma menção sem ligação.',
    emptyFilter: 'Nenhuma referência corresponde ao filtro.',
    notInVault: 'Abra uma nota do cofre para ver quem a menciona.',
    countLabel: '{{count}} referências',
    countLabelOne: '{{count}} referência',
    openNote: 'Abrir “{{note}}”',
    link: 'Ligar',
    linkConfirmTitle: 'Ligar esta menção?',
    linkConfirmBody: 'Em “{{note}}”, o texto “{{text}}” passa a ser uma ligação para “{{target}}”. O texto visível não muda.',
    linkDone: 'Menção ligada.',
    unsavedBlocked: 'Guarde primeiro as alterações em: {{titles}}.',
    rename: 'Renomear ou mover…',
    renameTitle: 'Renomear ou mover a nota',
    renameSubtitle: 'As ligações nas outras notas são atualizadas.',
    nameLabel: 'Nome',
    folderLabel: 'Pasta',
    rootFolder: 'Pasta principal do cofre',
    filesHeading: 'Notas a atualizar',
    noFiles: 'Nenhuma outra nota liga aqui: só o ficheiro muda.',
    fileLinks: '{{count}} ligações',
    fileLinksOne: "{{count}} ligação",
    renameConfirm: 'Renomear e atualizar',
    cancel: 'Cancelar',
    snapshotNote: 'Antes de escrever, o Doku guarda uma cópia de cada ficheiro em .doku/history.',
    renameDone: 'Nota renomeada. Notas atualizadas: {{count}}.',
    planning: 'A procurar as ligações a atualizar…',
    missingNote: 'Nota inexistente: clique para a criar',
    missingPicture: "O cofre não tem nenhuma imagem chamada {{name}}.",
    createConfirmTitle: 'Criar esta nota?',
    createConfirmBody: 'O Doku cria “{{name}}” em {{folder}}.',
    create: 'Criar',
    ambiguous: 'Várias notas têm este nome: {{list}}. Acrescente a pasta à ligação.',
    aliasOf: 'alias de {{title}}',
    blockRef: 'bloco',
    followHint: 'Ctrl+clique para abrir',
    beside: {
      pane: "Nota ao lado",
      open: "Abrir num separador",
      close: "Fechar",
      missing: "Esta nota ou secção já não está no cofre.",
    },
    blockReferences: {
      one: "1 referência a este bloco",
      other: "{{count}} referências a este bloco",
      only: "Só as referências a um bloco",
      all: "Mostrar todas",
    },
  },
  properties: {
    pane: "Propriedades",
    noteSection: "Nota",
    blockSection: "Bloco do cursor",
    namespaceSection: "Espaço de nomes",
    empty: "Esta nota ainda não tem propriedades.",
    blockEmpty: "Este bloco não tem propriedades.",
    blockNone: "Coloque o cursor num bloco para ver as suas propriedades.",
    blockUntitled: "Bloco sem texto",
    noDocument: "Abra uma nota para ver as suas propriedades.",
    malformed: "Algumas linhas do front matter não se conseguem ler; o Doku deixa-as como estão.",
    unclosed: "O front matter abre com --- mas nunca fecha: feche-o no editor para editar aqui as propriedades.",
    addProperty: "Adicionar propriedade",
    addToBlock: "Adicionar propriedade ao bloco",
    keyLabel: "Nome da propriedade",
    keyPlaceholder: "Nome, por exemplo estado",
    add: "Adicionar",
    cancel: "Cancelar",
    remove: "Remover {{key}}",
    addItem: "Adicionar um valor a {{key}}",
    addItemPlaceholder: "Adicionar…",
    removeItem: "Remover {{value}}",
    openLink: "Abrir {{note}}",
    linkPlaceholder: "Nome da nota",
    emptyValue: "Vazio",
    yes: "Sim",
    no: "Não",
    types: {
      text: "Texto",
      number: "Número",
      boolean: "Caixa de seleção",
      date: "Data",
      datetime: "Data e hora",
      list: "Lista",
      link: "Ligação",
      linkList: "Ligações",
    },
    mismatchType: "Tipo esperado: {{type}}. Este valor é de outro tipo.",
    mismatchValue: "Valor não permitido. Permitidos: {{values}}.",
    keyProblems: {
      empty: "Escreva um nome.",
      invalid: "“{{key}}” não pode ser um nome aqui: comece com uma letra ou um dígito e evite “:” e “#” (nas propriedades de bloco, também os espaços).",
      duplicate: "“{{key}}” já existe.",
    },
    schemaProblem: "Esquema de propriedades em .doku/config.json: {{detail}}",
    schemaProblems: {
      "invalid-json": "o ficheiro não é JSON válido.",
      "invalid-shape": "“properties” tem de ser um objeto de nomes e tipos.",
      "unknown-type": "“{{key}}” tem um tipo desconhecido, “{{type}}”.",
      "invalid-entry": "“{{key}}” precisa de um tipo e, se for o caso, de uma lista de valores.",
    },
    namespaceLabel: "Onde está esta nota",
    namespaceChildren: "Notas dentro",
  },
  tags: {
    section: "Tags",
    treeLabel: "Tags do cofre",
    empty: "Ainda sem tags: escreva #tag numa nota ou tags: no seu front matter.",
    notesCount: "Notas: {{count}}",
    summary: "Notas: {{notes}} · blocos com tag: {{blocks}}",
    close: "Fechar a página da tag",
    children: "Dentro desta tag",
    noteTagged: "Nota inteira",
    loading: "A carregar as notas…",
    pageEmpty: "Nenhuma nota tem já esta tag.",
    error: "Não foi possível ler as notas desta tag. Tente de novo daqui a pouco.",
    openTag: "Notas com a tag #{{tag}}",
    openAtLine: "abrir na linha {{line}}",
  },
  outline: {
    toggle: "Modo de tópicos",
    bullet: "Clique para ampliar o bloco · arraste para o mover com os filhos",
    breadcrumb: "Caminho do bloco ampliado",
    wholeNote: "Nota inteira",
    looseText: "Parte do texto está fora da lista: fica como está escrito, mas não se dobra nem se move como um bloco.",
    convert: "Converter em blocos",
    referenceCopied: "{{reference}} copiado: cole-o em qualquer nota para mostrar este bloco.",
    referenceUnavailable: "Coloque o cursor num item da lista para copiar a sua referência.",
  },
  slash: {
    tableColumn: "Coluna",
    items: {
      todo: "Tarefa por fazer",
      doing: "Tarefa em curso",
      later: "Tarefa para depois",
      now: "Tarefa para agora",
      done: "Tarefa feita",
      today: "Data de hoje",
      tomorrow: "Data de amanhã",
      yesterday: "Data de ontem",
      time: "Hora atual",
      scheduled: "Data agendada",
      deadline: "Prazo",
      pageReference: "Ligação a uma nota",
      blockReference: "Referência a um bloco",
      pageEmbed: "Incorporar uma nota",
      blockEmbed: "Incorporar um bloco",
      table: "Tabela",
      query: "Consulta",
      template: "Modelo",
      card: "Cartão de estudo",
      cloze: "Lacuna",
      quote: "Citação",
      code: "Bloco de código",
      note: "Caixa de nota",
      tip: "Caixa de dica",
      important: "Caixa importante",
      warning: "Caixa de aviso",
      caution: "Caixa de cuidado",
    },
  },
  embeds: {
    from: "De {{title}}",
    loop: "Esta incorporação contém-se a si própria, por isso aparece uma só vez.",
    missing: "Conteúdo incorporado não encontrado: a nota, o bloco ou o título podem ter sido renomeados ou removidos.",
    loading: "A carregar o conteúdo incorporado…",
    callouts: {
      note: "Nota",
      tip: "Dica",
      important: "Importante",
      warning: "Aviso",
      caution: "Cuidado",
    },
  },
  journal: {
    section: "Diário",
    today: "Hoje",
    view: "Diário",
    agenda: "Agenda",
    close: "Fechar",
    calendar: "Calendário",
    previousMonth: "Mês anterior",
    nextMonth: "Próximo mês",
    backToToday: "Voltar a hoje",
    hasNote: "nota do dia",
    dueCount: "{{count}} a vencer",
    overdue: "atrasadas",
    dueOn: "Para {{date}}",
    nothingDue: "Nada a vencer neste dia.",
    summary: "{{count}} notas diárias",
    summaryOne: "{{count}} nota diária",
    noToday: "Ainda não há nota para hoje.",
    createToday: "Escrever a nota de hoje",
    loadOlder: "Mostrar dias anteriores",
    loading: "A carregar…",
    empty: "Ainda não há notas diárias: Ctrl/Cmd+Shift+D abre a de hoje.",
    emptyDay: "Esta nota está vazia.",
    error: "O Doku não conseguiu ler este dia.",
    dueTitle: "Prazos e agendadas",
    dueHint: "De todas as notas do cofre; não é gravado neste ficheiro.",
    openNote: "Abrir {{title}}",
  },
  agenda: {
    title: "Agenda",
    summary: "{{count}} tarefas abertas",
    summaryOne: "{{count}} tarefa aberta",
    groupBy: "Agrupar por",
    groups: {
      none: "Data",
      note: "Nota",
      tag: "Tag",
      priority: "Prioridade",
    },
    buckets: {
      overdue: "Atrasadas",
      today: "Hoje",
      upcoming: "Próximos 7 dias",
      later: "Mais tarde",
      undated: "Sem data",
    },
    noTag: "Sem tag",
    noPriority: "Sem prioridade",
    empty: "Nenhuma tarefa aberta. Escreva TODO no início de um bloco, ou prima Ctrl/Cmd+Enter nele.",
    loading: "A carregar as tarefas…",
    error: "O Doku não conseguiu ler as tarefas.",
    openAt: "Abrir {{title}} na linha {{line}}",
  },
  tasks: {
    markers: {
      TODO: "A fazer",
      DOING: "Em curso",
      LATER: "Mais tarde",
      NOW: "Agora",
      WAITING: "Em espera",
      "IN-PROGRESS": "Em curso",
      DONE: "Feita",
      CANCELED: "Cancelada",
      CANCELLED: "Cancelada",
    },
    markDone: "Marcar como feita: {{text}}",
    markOpen: "Marcar como não feita: {{text}}",
    scheduled: "Agendada",
    deadline: "Prazo",
    priority: "Prioridade {{priority}}",
    stale: "A nota mudou nesse meio-tempo, então a tarefa ficou como estava.",
    unsaved: "{{title}} tem alterações não guardadas: conclua a tarefa na nota aberta.",
    failed: "O Doku não conseguiu alterar a tarefa.",
    removeDate: "Remover a data",
  },
  queries: {
    untitled: "Consulta",
    count: "{{count}} resultados",
    countOne: "1 resultado",
    countLimited: "{{count}} de {{total}} resultados",
    loading: "A executar a consulta…",
    empty: "Nada corresponde a esta consulta.",
    failed: "O Doku não conseguiu executar esta consulta.",
    openAsNote: "Abrir como nota",
    savedAs: "Guardada como {{title}} na pasta Views.",
    views: {
      list: "Lista",
      table: "Tabela",
      kanban: "Kanban",
      calendar: "Calendário",
      gallery: "Galeria",
    },
    fields: {
      title: "Título",
      path: "Caminho",
      tags: "Tags",
      created: "Criada",
      modified: "Modificada",
      text: "Bloco",
      task: "Tarefa",
      priority: "Prioridade",
      scheduled: "Agendada",
      deadline: "Prazo",
    },
    noValue: "Sem valor",
    yes: "Sim",
    no: "Não",
    compact: "Linhas compactas",
    sortBy: "Ordenar por {{field}}",
    resize: "Largura da coluna {{field}}",
    editCell: "{{field}} de {{title}}",
    openNote: "Abrir {{title}}",
    moveHint: "Arraste um cartão para outra coluna, ou prima Alt+← ou Alt+→ sobre ele.",
    movedTo: "Movido para {{value}}.",
    month: "Mês",
    week: "Semana",
    previous: "Anterior",
    next: "Seguinte",
    today: "Hoje",
    openDay: "Abrir a nota de {{date}}",
    more: "+{{count}} mais",
    dayHint: "Arraste um item para outro dia, ou prima Alt com as setas sobre ele. Clique num dia para abrir a sua nota.",
    advanced: "As consultas avançadas (#+BEGIN_QUERY) não são suportadas: a consulta é mostrada como código. Reescreva-a como {{query …}} ou como bloco doku-query.",
    errorTitle: "Esta consulta tem um erro",
    errorAt: "Linha {{line}}, coluna {{column}}",
    errors: {
      empty: "A consulta está vazia.",
      "too-long": "A consulta é demasiado longa.",
      "too-deep": "A consulta aninha demasiados parênteses.",
      "unclosed-paren": "Um parêntese não está fechado.",
      "unexpected-close": "Há um parêntese de fecho a mais.",
      "unclosed-string": "Umas aspas não estão fechadas.",
      "unclosed-link": "Um [[link]] não está fechado.",
      "unknown-filter": "Filtro desconhecido: {{detail}}.",
      "missing-argument": "{{detail}} precisa de um valor.",
      "bad-argument": "Valor não permitido aqui: {{detail}}.",
      "bad-date": "Não é uma data: {{detail}}. Escreva today, -7d, +2w ou 2026-10-01.",
      "unknown-key": "Chave desconhecida: {{detail}}. Use from, where, sort, group, view, columns, limit, title ou date.",
      "duplicate-key": "{{detail}} está escrito duas vezes.",
      "bad-value": "Valor não permitido: {{detail}}.",
      "bad-line": "Escreva \"chave: valor\" ou um item \"- item\" de uma lista: {{detail}}.",
      "bad-condition": "Escreva uma condição como \"campo operador valor\": {{detail}}.",
      "unknown-operator": "Operador desconhecido: {{detail}}. Use =, !=, <, <=, >, >=, contains, startswith, exists, between ou in.",
      "kanban-group": "Um kanban precisa de \"group:\" com a propriedade que forma as colunas.",
    },
    viewsTitle: "Vistas",
    noViews: "Aqui aparecem as notas feitas de uma só consulta.",
  },
  templates: {
    insertTitle: "Inserir modelo",
    newTitle: "Nova nota a partir de modelo",
    search: "Procurar um modelo",
    name: "Nome da nota",
    namePlaceholder: "Reunião com a Acme",
    nameRequired: "Dê um nome à nova nota.",
    inFolder: "Pasta: {{folder}}",
    root: "raiz do cofre",
    untitled: "Sem título",
    empty: "Ainda não há modelos. As notas da pasta templates do cofre são modelos.",
    noMatch: "Nenhum modelo corresponde.",
    loading: "A carregar…",
    count: "{{count}} modelos",
    countOne: "1 modelo",
    preview: "Pré-visualização",
    previewEmpty: "Escolha um modelo para o ver aqui.",
    insert: "Inserir",
    create: "Criar nota",
    cancel: "Cancelar",
    created: "{{title}} criada a partir de {{template}}.",
    failed: "O Doku não conseguiu usar este modelo.",
    exists: "Já existe aqui uma nota com este nome.",
    invalidName: "Este nome não pode ser usado para uma nota.",
    noEditor: "Abra uma nota no editor para inserir um modelo.",
    hint: "↑ ↓ para escolher, Enter para confirmar, Esc para fechar",
  },
  assistants: {
    title: "Assistentes de IA",
    description: "Permita que um assistente neste computador, como o Claude ou o Codex, trabalhe com um cofre através do MCP. O Doku não partilha nada até ativar um cofre aqui.",
    notice: "O que um assistente lê é enviado à empresa que o gere.",
    empty: "Abra primeiro um cofre: ele aparecerá aqui.",
    accessLabel: "Acesso a {{name}}",
    off: "Desligado",
    read: "Leitura",
    write: "Leitura e escrita",
    readHint: "Pode procurar e ler as notas, não alterá-las.",
    writeHint: "Também pode criar notas, acrescentar texto, definir propriedades e concluir tarefas. Não pode eliminar nem renomear. O texto anterior fica no histórico da nota.",
    connect: "Ligar um assistente",
    formatLabel: "Assistente",
    others: "Outros",
    formats: {
      claude: "Execute este comando num terminal, uma só vez.",
      codex: "Acrescente estas linhas a ~/.codex/config.toml.",
      json: "Para o Claude Desktop, o Gemini CLI e outros assistentes: acrescente isto ao ficheiro de configuração MCP deles.",
    },
    configLabel: "Configuração para copiar",
    copy: "Copiar",
    copied: "Copiado",
    unavailable: "O Doku não conseguiu preparar o servidor para os assistentes. Reinicie o Doku e tente de novo.",
  },
  snippets: {
    title: "Trechos",
    description: "Textos que insere com frequência. Cada um é um comando da paleta, com um atalho opcional, e aceita as mesmas variáveis dos modelos.",
    empty: "Ainda não há trechos.",
    add: "Adicionar trecho",
    untitled: "Novo trecho",
    name: "Nome",
    namePlaceholder: "Assinatura",
    shortcut: "Atalho",
    shortcutNone: "Nenhum",
    shortcutRecord: "Prima as teclas…",
    shortcutClear: "Remover o atalho",
    body: "Texto",
    bodyHint: "Variáveis: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{today}}, {{title}}, {{selection}}, {{cursor}}, {{prop:key}}, {{uuid}}",
    remove: "Eliminar {{name}}",
    conflict: "{{shortcut}} já é usado por {{command}}.",
    reserved: "{{shortcut}} fica para a edição de texto (copiar, colar, desfazer…): escolha outro.",
    noEditor: "Abra uma nota no editor para inserir um trecho.",
  },
  cards: {
    title: "Cartões",
    section: "Cartões",
    review: "Rever",
    reviewTag: "Rever #{{tag}}",
    counts: "Por rever: {{due}} · novos: {{new}} · todos: {{total}}",
    tagCounts: "#{{tag}}: {{due}} por rever de {{total}}",
    none: "Ainda não há cartões: acrescente #card a um bloco e escreva a resposta nos blocos abaixo.",
    nothingDue: "Nada para rever hoje.",
    progress: "Cartão {{current}} de {{total}}",
    show: "Mostrar a resposta",
    noBack: "Não há resposta escrita abaixo deste cartão.",
    source: "De {{title}}",
    interval: "{{count}} d",
    intervalLabel: "Próxima revisão em dias: {{count}}",
    doneTitle: "Sessão terminada",
    done: "Cartões revistos: {{count}}",
    doneGrades: "Esquecidos {{again}} · difíceis {{hard}} · bons {{good}} · fáceis {{easy}}",
    close: "Fechar",
    failed: "Não foi possível carregar os cartões.",
    saveFailed: "Não foi possível guardar a resposta.",
    unsaved: "«{{title}}» tem alterações por guardar: guarde-a para manter o progresso deste cartão, ou salte o cartão.",
    stale: "O cartão mudou na sua nota desde o início da revisão. Salte-o, ou feche a revisão e abra a nota.",
    skip: "Saltar",
    hidden: "resposta escondida",
    macro: "Cartões: {{due}} por rever de {{total}}",
    macroReview: "Rever estes cartões",
    macroError: "Cartões: {{message}}",
    keys: "Espaço mostra a resposta · 1 a 4 responde",
    grades: {
      again: "Esquecido",
      hard: "Difícil",
      good: "Bom",
      easy: "Fácil",
    },
  },
  history: {
    title: "Histórico",
    heading: "Histórico de {{title}}",
    close: "Fechar o histórico",
    loading: "A ler o histórico…",
    failed: "Não foi possível ler o histórico desta nota.",
    versions: "Versões",
    commits: "Commits do Git",
    noVersions: "Ainda não há versões anteriores. O Doku guarda uma sempre que a nota muda.",
    versionAria: "Versão de {{time}}, {{size}}",
    commitAria: "Commit de {{time}} por {{author}}: {{subject}}",
    left: "Esta versão",
    right: "Agora",
    same: "Esta versão é igual à nota de agora.",
    summary: "Linhas alteradas: {{removed}} nesta versão, {{added}} agora",
    unchanged: "Mostrar as linhas sem alterações ({{count}})",
    restore: "Restaurar esta versão",
    restoreTitle: "Restaurar a versão de {{time}}?",
    restoreMessage: "A nota volta a este texto. O que diz agora fica guardado no histórico.",
    restoreConfirm: "Restaurar",
    cancel: "Cancelar",
    restored: "Versão de {{time}} restaurada.",
    failedRestore: "Não foi possível restaurar a versão.",
    openAsNote: "Abrir como nova nota",
    openedAsNote: "Versão guardada como {{name}}.",
    copyName: "{{title}} (versão {{time}})",
    failedOpen: "Não foi possível guardar a versão como nota.",
    noteUnsaved: "Guarde primeiro {{title}}: o histórico trabalha sobre a nota guardada.",
    failedVersion: "Não foi possível ler esta versão.",
    autoCommitAsk: "Este cofre pede um commit Git a cada {{minutes}} minutos. O Doku só os faz depois de os permitir neste computador.",
    autoCommitAllow: "Permitir neste computador",
    autoCommitOn: "O Doku faz um commit Git deste cofre a cada {{minutes}} minutos neste computador.",
    autoCommitStop: "Parar os commits",
    autoCommitBlocked: "Este cofre pede um commit Git a cada {{minutes}} minutos, mas o seu repositório executa comandos de filtro próprios ou guarda os dados Git noutro lugar, por isso o Doku não faz commits automáticos aqui.",
    more: "Mostrar mais linhas ({{count}})",
  },
  trash: {
    title: "Lixo",
    empty: "O lixo está vazio. As notas eliminadas ficam aqui até o esvaziar.",
    moveToTrash: "Mover para o lixo",
    moved: "{{name}} está no lixo.",
    restoreAria: "Restaurar {{name}}",
    restored: "{{name}} voltou.",
    restoredAs: "{{name}} voltou como {{path}}: o lugar estava ocupado.",
    deleteAria: "Eliminar {{name}} definitivamente",
    deleteTitle: "Eliminar {{name}} definitivamente?",
    deleteMessage: "Sai do cofre e não poderá ser restaurado.",
    emptyTrash: "Esvaziar o lixo",
    emptyTitle: "Esvaziar o lixo?",
    emptyMessage: "Tudo o que está no lixo sai do cofre e não poderá ser restaurado.",
    deleteConfirm: "Eliminar",
    cancel: "Cancelar",
    deletedAt: "Eliminado {{time}} de {{folder}}",
    root: "a raiz do cofre",
    failed: "Não foi possível mover {{name}} para o lixo.",
    failedRestore: "Não foi possível restaurar {{name}}.",
    failedDelete: "Não foi possível eliminar do lixo.",
    unsaved: "Guarde primeiro {{title}} e depois mova-o para o lixo.",
  },
  book: {
    title: "Exportar um livro",
    subtitle: "Várias notas num só PDF: folha de rosto, sumário e links que levam de um capítulo a outro.",
    sourceHeading: "Notas",
    modes: {
      pick: "Escolher",
      folder: "Pasta",
      query: "Consulta",
      contents: "Nota de sumário",
    },
    modeHints: {
      pick: "Pesquise no cofre e adicione as notas uma a uma.",
      folder: "Todas as notas de uma pasta e das subpastas, por caminho.",
      query: "As notas que uma consulta encontra, na ordem dela.",
      contents: "As notas para as quais uma nota aponta, na ordem dos links.",
    },
    searchLabel: "Pesquisar notas",
    searchPlaceholder: "Título ou caminho",
    contentsLabel: "Nota com o sumário",
    add: "Adicionar",
    addNamed: "Adicionar {{title}}",
    added: "Adicionada",
    useLinks: "Adicionar os links",
    useLinksNamed: "Adicionar as notas para as quais {{title}} aponta",
    moreMatches: "Mais {{count}}: refine a pesquisa para vê-las.",
    noMatches: "Nenhuma nota corresponde.",
    loading: "A carregar as notas…",
    folderLabel: "Pasta",
    vaultRoot: "O cofre inteiro",
    addFolder: "Adicionar as notas ({{count}})",
    queryLabel: "Consulta, escrita como num bloco doku-query",
    queryPlaceholder: "from: notes\nwhere:\n  - tags contains \"livro\"\nsort: [title asc]",
    runQuery: "Adicionar os resultados",
    queryEmpty: "A consulta não encontra notas.",
    linksEmpty: "Esta nota não aponta para nenhuma outra.",
    bookHeading: "O livro",
    titleLabel: "Título",
    subtitleLabel: "Subtítulo",
    authorLabel: "Autor",
    optional: "opcional",
    tocLabel: "Sumário",
    tagIndexLabel: "Índice de tags no fim",
    chapters: "Capítulos: {{count}}",
    clear: "Remover todos",
    empty: "Ainda não há capítulos. Adicione notas pela lista à esquerda.",
    reorderHint: "Arraste um capítulo para o mover, ou selecione-o e prima Alt com as setas.",
    moveUp: "Subir {{title}}",
    moveDown: "Descer {{title}}",
    remove: "Remover {{title}}",
    moved: "{{title}} agora é o capítulo {{position}}.",
    cancel: "Cancelar",
    continue: "Continuar para o PDF…",
    preparing: "A preparar os capítulos…",
    contentsTitle: "Sumário",
    tagIndexTitle: "Índice de tags",
    errors: {
      read: "O Doku não conseguiu ler “{{title}}”. Verifique se a nota ainda está no cofre.",
      generic: "Algo deu errado. Tente de novo.",
    },
  },
  vaultExport: {
    title: "Exportar o cofre",
    subtitle: "Uma cópia de todas as notas, como site ou como ficheiros Markdown. O cofre em si não muda.",
    formatHeading: "Formato",
    formats: {
      site: {
        name: "Site",
        hint: "Páginas que abrem em qualquer navegador, mesmo offline, com links entre as notas, a lista das notas que apontam para cada página e uma pesquisa.",
      },
      markdown: {
        name: "Ficheiros Markdown",
        hint: "As notas como ficheiros simples com os seus anexos, para outra app ou um arquivo.",
      },
    },
    siteTitleLabel: "Título do site",
    linksHeading: "Links entre notas",
    linkStyles: {
      wiki: {
        name: "Wikilinks",
        hint: "[[Nota]], como o Doku e o Obsidian os escrevem.",
      },
      relative: {
        name: "Links Markdown",
        hint: "[Nota](Nota.md), lidos por qualquer app de Markdown.",
      },
    },
    destinationHeading: "Pasta",
    destinationHint: "Uma pasta nova ou vazia, fora do cofre.",
    chooseFolder: "Escolher pasta…",
    noFolder: "Nenhuma pasta escolhida",
    cancel: "Cancelar",
    close: "Fechar",
    export: "Exportar",
    showFolder: "Mostrar pasta",
    preparing: "A preparar as notas",
    writing: "A gravar os ficheiros",
    progress: "{{done}} de {{total}}",
    doneSite: "Site pronto: {{pages}} {{pages:página|páginas}} e {{files}} {{files:ficheiro|ficheiros}}.",
    doneMarkdown: "Exportação pronta: {{pages}} {{pages:nota|notas}} e {{files}} {{files:outro ficheiro|outros ficheiros}}.",
    site: {
      search: "Pesquisar",
      searchPlaceholder: "Pesquisar nas notas",
      noResults: "Nenhuma nota encontrada.",
      backlinks: "Citada em",
      allNotes: "Todas as notas",
      theme: "Tema escuro",
      vaultRoot: "Cofre",
      skipToContent: "Ir para o conteúdo",
    },
    errors: {
      'no-vault': "Abra um cofre primeiro.",
      'destination-not-empty': "Esta pasta não está vazia. Escolha uma pasta nova ou vazia.",
      'destination-in-vault': "Esta pasta está dentro do cofre. Escolha uma fora dele.",
      'write-failed': "O Doku não conseguiu gravar a exportação. Verifique se a pasta permite gravação.",
      busy: "Outra exportação está em andamento. Aguarde até terminar.",
      'runtime-missing': "O Doku não encontra as ferramentas de que precisa para gravar o site. Reinstale o Doku e tente de novo.",
      empty: "O cofre não tem notas para exportar.",
      read: "O Doku não conseguiu ler “{{title}}”. Verifique se a nota ainda está no cofre.",
    },
  },
  importer: {
    title: "Importar notas",
    stepLabel: "Passo {{step}} de 3: {{name}}",
    steps: {
      source: "Origem",
      report: "Relatório",
      destination: "Destino",
    },
    sourceHeading: "De onde vêm as notas?",
    kinds: {
      obsidian: {
        name: "Obsidian",
        hint: "A pasta de um cofre.",
        empty: "Escolha a pasta do cofre.",
      },
      logseq: {
        name: "Logseq",
        hint: "A pasta de um grafo, com páginas e diários.",
        empty: "Escolha a pasta do grafo.",
      },
      notion: {
        name: "Notion",
        hint: "Um ficheiro ZIP exportado como “Markdown & CSV”.",
        empty: "Escolha o ficheiro exportado pelo Notion.",
      },
    },
    chooseFolder: "Escolher pasta…",
    chooseArchive: "Escolher ficheiro…",
    archiveFilter: "Ficheiros ZIP",
    readOnly: "O Doku apenas lê a origem: nada nela muda.",
    reading: "A ler…",
    next: "Avançar",
    back: "Voltar",
    cancel: "Cancelar",
    close: "Fechar",
    reportHeading: "O que será importado",
    summary: {
      notes: "Notas",
      attachments: "Outros ficheiros",
      journals: "Notas diárias",
      databases: "Bancos de dados",
    },
    allClear: "Tudo é convertido como está.",
    warningsTitle: "Convertido, com algo a saber",
    skippedTitle: "Não importado",
    issues: {
      renamed: "Nomes alterados para funcionar em qualquer sistema: {{count}}",
      "org-not-supported": "Páginas Org-mode, que o Doku não converte: {{count}}",
      "whiteboard-not-supported": "Quadros brancos do Logseq, que o Doku não converte: {{count}}",
      "advanced-query-kept": "Consultas avançadas mantidas como código, não executadas: {{count}}",
      "inline-field-kept": "Notas com campos do Dataview dentro de uma linha, mantidos como texto: {{count}}",
      "app-file-skipped": "Pastas com as definições da app, deixadas de fora: {{count}}",
      "link-not-found": "Links para ficheiros que não estão na origem: {{count}}",
      "row-without-page": "Linhas de banco de dados sem página, transformadas em notas: {{count}}",
      unreadable: "Ficheiros que não puderam ser lidos: {{count}}",
      "link-skipped": "Atalhos para outras pastas, não seguidos: {{count}}",
      "too-large": "Ficheiros grandes demais para importar: {{count}}",
    },
    issueDetail: "→ {{detail}}",
    moreIssues: "e mais {{count}}",
    destinationHeading: "Onde fica o novo cofre?",
    destinationHint: "Escolha uma pasta nova ou vazia. O Doku grava as notas nela e depois pode abri-la como cofre.",
    chooseDestination: "Escolher pasta…",
    noDestination: "Nenhuma pasta escolhida.",
    importAction: "Importar",
    writing: "A importar",
    progress: "{{done}} de {{total}} ficheiros gravados",
    done: "Importação concluída: {{notes}} {{notes:nota|notas}} e {{attachments}} {{attachments:outro ficheiro|outros ficheiros}}.",
    openVault: "Abrir o cofre",
    bookmarksTitle: "Favoritos",
    errors: {
      "source-not-found": "A origem não foi encontrada. Escolha-a de novo.",
      "not-a-zip": "Este ficheiro não é um ZIP. No Notion, exporte como “Markdown & CSV” e escolha o .zip gerado.",
      "too-large": "A origem é grande demais para importar de uma vez.",
      corrupt: "O ficheiro está danificado. Exporte-o de novo.",
      "destination-not-empty": "Esta pasta não está vazia. Escolha uma pasta nova ou vazia.",
      "destination-in-source": "O novo cofre não pode ficar dentro da origem, nem a origem dentro dele. Escolha outra pasta.",
      "write-failed": "O Doku não conseguiu gravar as notas ali. Verifique o espaço livre e as permissões da pasta.",
      busy: "Outra importação está em andamento. Aguarde terminar.",
    },
  },
  scripts: {
    title: "Scripts",
    intro: "Os scripts são ficheiros .js na pasta .doku/scripts do cofre. Só são executados depois de os permitir neste computador, dentro de uma área isolada: leem e escrevem notas, nunca a rede nem outros ficheiros.",
    empty: "Este cofre ainda não tem scripts. Adicione um ficheiro .js à pasta .doku/scripts; o Guia mostra a API e três exemplos.",
    guide: "Abrir o Guia",
    allowAria: "Permitir {{script}} neste computador",
    writes: "Escrita em notas",
    writesAsk: "Perguntar antes",
    writesAllow: "Sem perguntar",
    changedHint: "O texto mudou desde que o permitiu, por isso não é executado.",
    allowAgain: "Permitir esta versão",
    startAgain: "Iniciar de novo",
    limitHint: "No máximo 16 scripts ao mesmo tempo: desative um para permitir este.",
    limitWaiting: "Permitido, mas em espera: no máximo 16 scripts ao mesmo tempo. Desative outro para iniciar este.",
    tooLargeHint: "Mais de 256 KB: o Doku não o executa.",
    noDescription: "Sem descrição.",
    commands: "Comandos: {{list}}",
    errorTimeout: "Demorou mais de 2 segundos e foi parado.",
    errorMemory: "Usou mais memória do que o permitido e foi parado.",
    errorStopped: "O Doku parou os scripts após um problema. Desative e reative um script para o iniciar de novo.",
    errorOwn: "Erro: {{message}}",
    activity: "Escritas recentes",
    activityEmpty: "Nenhum script escreveu ainda numa nota.",
    activityRow: "{{script}} escreveu {{note}}",
    close: "Fechar",
    notice: "{{script}}: {{text}}",
    failedNotice: "{{script}} teve um problema: {{message}}",
    promptTitle: "{{script}} pergunta",
    promptOk: "OK",
    promptCancel: "Cancelar",
    writeTitle: "Deixar um script escrever?",
    writeMessage: "{{script}} quer alterar a nota {{note}}.",
    createMessage: "{{script}} quer criar a nota {{note}}.",
    writeAllow: "Permitir",
    writeDeny: "Não permitir",
    commandCategory: "Scripts",
    listAria: "Scripts do cofre",
    status: { off: "Não permitido", waiting: "À espera do índice", running: "Em execução", changed: "Alterado", failed: "Parado", 'too-large': "Grande demais" },
  },
  pdf: {
    fileLabel: "PDF",
    title: "PDF",
    opening: "A abrir o PDF…",
    failed: "Não foi possível abrir este PDF. Pode estar danificado, protegido por palavra-passe ou ter mais de 200 MB.",
    close: "Fechar o PDF",
    zoomIn: "Aumentar o zoom",
    zoomOut: "Diminuir o zoom",
    fitWidth: "Ajustar à largura",
    zoomValue: "{{value}} %",
    page: "Página",
    pageOf: "de {{count}}",
    previousPage: "Página anterior",
    nextPage: "Página seguinte",
    searchLabel: "Pesquisar no PDF",
    searchPrevious: "Resultado anterior",
    searchNext: "Resultado seguinte",
    highlightMatch: "Destacar o resultado",
    found: "{{current}} de {{count}}",
    notFound: "Nenhum resultado para “{{query}}”",
    invert: "Inverter as cores",
    sidebar: "Índice e destaques",
    outline: "Índice",
    highlights: "Destaques",
    noOutline: "Este PDF não tem índice.",
    noHighlights: "Ainda não há destaques. Selecione texto e escolha Destacar, ou desenhe uma área.",
    highlight: "Destacar",
    highlightArea: "Destacar uma área",
    color: "Cor do destaque",
    areaLabel: "Área na página {{page}}",
    openBlock: "Abrir na nota de anotações",
    remove: "Remover o destaque",
    added: "Destaque adicionado a {{note}}.",
    failedHighlight: "Não foi possível guardar o destaque.",
    failedRemove: "Não foi possível remover o destaque.",
    noteUnsaved: "Guarde primeiro {{title}}: tem alterações ainda não guardadas.",
    colorValue: "Cor do destaque: {{color}}",
    missing: "{{name}} não está no cofre.",
    pageAria: "Página {{page}}",
    highlightAria: "Destaque na página {{page}}: {{text}}",
    keys: "Selecione texto e prima H para o destacar, ou encontre texto com Ctrl+F e prima H para destacar o resultado. Page Up e Page Down mudam de página, mais e menos mudam o zoom, Esc sai do modo área ou fecha o PDF.",
    colors: { yellow: "Amarelo", green: "Verde", blue: "Azul", red: "Vermelho", purple: "Roxo" },
  },
  canvas: {
    newCanvas: "Nova tela",
    newCanvasPrompt: "Nome da nova tela",
    createError: "Não foi possível criar a tela.",
    fileLabel: "Tela",
    label: "Tela {{name}}: {{nodes}} {{nodes:cartão|cartões}} e {{edges}} {{edges:ligação|ligações}}.",
    keys: "Clique duas vezes na tela ou prima N para adicionar um cartão. Tab passa de um cartão a outro e depois às ligações, as setas movem os selecionados e Shift com as setas redimensiona um cartão, Enter edita-os ou abre-os, Delete remove-os. C liga os dois cartões selecionados. Mais e menos mudam o zoom, 0 ajusta a tela à vista.",
    nodeRole: "cartão",
    selectedCount: "{{count}} cartões selecionados",
    toolbar: "Ferramentas da tela",
    addText: "Adicionar cartão",
    addNote: "Adicionar nota",
    addLink: "Adicionar página web",
    linkPrompt: "Endereço web",
    linkInvalid: "Escreva um endereço web que comece por http:// ou https://.",
    add: "Adicionar",
    noteSearch: "Procurar uma nota",
    noNotes: "Nenhuma nota encontrada.",
    group: "Agrupar",
    color: "Cor",
    align: "Alinhar",
    toNote: "Transformar em nota",
    untitledNote: "Sem título",
    toNoteError: "Não foi possível criar a nota.",
    delete: "Eliminar",
    undo: "Desfazer",
    redo: "Refazer",
    zoomIn: "Aproximar",
    zoomOut: "Afastar",
    zoomLevel: "{{percent}}%",
    fit: "Ajustar à vista",
    exportImage: "Guardar como imagem",
    png: "Imagem PNG",
    svg: "Imagem SVG",
    exported: "Guardada em {{path}}",
    exportFailed: "Não foi possível guardar a imagem.",
    emptyTitle: "Uma tela vazia",
    emptyBody: "Clique duas vezes em qualquer lugar para adicionar um cartão, ou arraste para aqui uma nota do painel do cofre.",
    emptyCard: "Cartão vazio",
    brokenTitle: "Não foi possível ler esta tela.",
    brokenBody: "Uma cópia do ficheiro foi guardada como {{name}}; o que adicionar agora substitui-o.",
    brokenReadOnly: "Não foi possível fazer uma cópia do ficheiro, por isso é mostrado só para leitura e fica como está.",
    figureLabel: "Tela {{name}}",
    connectSelected: "Ligar os dois cartões selecionados",
    edgeName: "Ligação de {{from}} a {{to}}",
    create: "Criar tela",
    cancel: "Cancelar",
    textNode: "Cartão",
    fileNode: "Nota {{name}}",
    linkNode: "Página web {{url}}",
    groupNode: "Grupo {{label}}",
    untitledGroup: "Grupo",
    missingFile: "{{name}} não está no cofre.",
    openNote: "Abrir {{name}}",
    openLink: "Abrir no navegador",
    editText: "Texto do cartão",
    groupLabel: "Nome do grupo",
    edgeLabel: "Etiqueta da ligação",
    connect: "Arraste para outro cartão para os ligar",
    colors: { none: "Sem cor", '1': "Vermelho", '2': "Laranja", '3': "Amarelo", '4': "Verde", '5': "Ciano", '6': "Roxo" },
    aligns: { left: "Margens esquerdas", center: "Centros", right: "Margens direitas", top: "Margens superiores", middle: "Meios", bottom: "Margens inferiores" },
  },
  graph: {
    title: "Grafo",
    open: "Grafo",
    close: "Fechar o grafo",
    summary: "Notas: {{notes}} · ligações: {{links}}",
    laying: "A dispor o grafo…",
    failed: "Não foi possível carregar o grafo. Tente novamente daqui a pouco.",
    empty: "Nenhuma nota corresponde a estes filtros.",
    emptyVault: "Este cofre ainda não tem notas: o grafo aparece com a primeira.",
    searchLabel: "Procurar no grafo",
    searchPlaceholder: "Procure uma nota…",
    found: "Encontradas: {{count}} · Enter abre a primeira",
    notFound: "Nenhuma nota corresponde a “{{query}}”.",
    folder: "Pasta",
    allFolders: "Todo o cofre",
    tag: "Tag",
    allTags: "Todas as tags",
    orphans: "Notas sem ligações",
    journal: "Notas diárias",
    tagNodes: "Tags como nós",
    colorBy: "Colorir por",
    byFolder: "Pasta",
    byTag: "Tag",
    zoomIn: "Ampliar",
    zoomOut: "Reduzir",
    fit: "Ajustar à vista",
    exportPng: "Guardar como PNG",
    exportSvg: "Guardar como SVG",
    exportMenu: "Guardar como imagem",
    exported: "Grafo guardado em {{path}}.",
    exportFailed: "Não foi possível guardar o grafo.",
    canvasLabel: "Grafo de {{notes}} {{notes:nota|notas}} e {{links}} {{links:ligação|ligações}}. As setas movem-no, mais e menos mudam o zoom, 0 ajusta-o à vista.",
    hover: "Backlinks: {{backlinks}} · ligações de saída: {{outlinks}}",
    hoverTag: "Notas: {{count}}",
    local: {
      pane: "Grafo",
      title: "Grafo local",
      depth: "Profundidade",
      noNote: "Abra uma nota do cofre para ver as notas à volta.",
      alone: "Ainda não há ligações de ou para esta nota.",
      openFull: "Abrir o grafo completo",
      summary: "Notas: {{notes}} · profundidade {{depth}}",
    },
  },
  commands: {
    categories: {
      search: 'Pesquisa',
      file: 'Ficheiro',
      tabs: 'Separadores',
      view: 'Vista',
      insert: 'Inserir',
      vault: 'Cofre',
      app: 'Doku',
    },
    labels: {
      'search.commands': 'Paleta de comandos',
      'search.notes': 'Ir para a nota…',
      'search.text': 'Pesquisar no cofre',
      'search.replace': 'Substituir no cofre',
      'file.new': 'Novo documento',
      'file.open': 'Abrir ficheiro…',
      'file.save': 'Guardar',
      'file.saveAs': 'Guardar como…',
      'file.export': 'Exportar para PDF…',
      'file.exportBook': "Exportar um livro…",
      'tabs.next': 'Separador seguinte',
      'tabs.previous': 'Separador anterior',
      'tabs.close': 'Fechar separador',
      'view.write': 'Vista Escrita',
      'view.split': 'Vista Dividida',
      'view.preview': 'Vista Pré-visualização',
      'view.leftPanel': 'Mostrar ou ocultar o painel esquerdo',
      'view.rightPanel': 'Mostrar ou ocultar o painel direito',
      'view.quickActions': 'Mostrar ou ocultar a barra de formatação',
      'view.immersive': 'Leitura imersiva',
      'view.outline': "Ativar ou desativar o modo de tópicos",
      'insert.cycleTask': "Avançar a tarefa: a fazer, em andamento, feita",
      'vault.open': 'Abrir cofre…',
      'vault.close': 'Fechar cofre',
      'vault.rename': 'Renomear ou mover…',
      'vault.copyBlockReference': "Copiar referência ao bloco",
      'vault.today': "Diário de hoje",
      'vault.journal': "Diário",
      'insert.template': "Inserir modelo",
      'vault.newFromTemplate': "Nova nota a partir de modelo",
      'vault.agenda': "Agenda",
      'vault.graph': "Grafo",
      'vault.reviewCards': "Rever cartões",
      'vault.newCanvas': "Nova tela",
      'vault.history': "Histórico da nota",
      'vault.trash': "Mover a nota para o lixo",
      'vault.scripts': "Gerir scripts…",
      'vault.import': "Importar notas…",
      'vault.export': "Exportar o cofre…",
      'app.guide': 'Guia',
      'app.settings': 'Preferências',
      'app.about': 'Acerca do Doku',
    },
  },
  palette: {
    title: 'Paleta de comandos',
    modes: {
      commands: 'Comandos',
      notes: 'Notas',
      search: 'Pesquisar',
    },
    placeholders: {
      commands: 'Escreva um comando…',
      notes: 'Ir para uma nota pelo título ou alias…',
      search: 'Pesquisar no cofre: palavras, "frases", tag:, path:…',
    },
    recent: 'Recentes',
    noResults: 'Sem resultados.',
    noVault: 'Abra um cofre para encontrar notas e pesquisar no seu texto.',
    openVault: 'Abrir cofre…',
    indexing: 'O Doku está a indexar o cofre: os resultados chegam num instante.',
    tryAfterIndexing: 'O Doku ainda está a indexar o cofre: tente de novo dentro de momentos.',
    exportWhileIndexing: 'O Doku ainda está a indexar o cofre. Exporte de novo dentro de momentos: agora faltariam ligações e conteúdos incorporados.',
    createNote: 'Criar a nota “{{name}}”',
    notesCount: 'Notas: {{count}}',
    resultsCount: 'Notas: {{count}} · linhas: {{lines}}',
    moreLines: '+{{count}} nesta nota',
    line: 'Linha {{line}}',
    keyboardHint: '↑ ↓ para mover · Enter abre · Tab muda de secção · Esc fecha',
    operatorsTitle: 'Operadores de pesquisa',
    operators: [
      {
        syntax: '"frase exata"',
        description: 'as palavras lado a lado, por esta ordem',
      },
      {
        syntax: '-palavra',
        description: 'as notas sem esta palavra (também -"frase")',
      },
      {
        syntax: 'tag:nome',
        description: 'as notas com esta tag ou uma aninhada por baixo',
      },
      {
        syntax: 'path:pasta',
        description: 'as notas cujo caminho contém este texto',
      },
      {
        syntax: 'prop:chave=valor',
        description: 'as notas com este valor de propriedade; prop:chave para qualquer valor',
      },
      {
        syntax: 'task:todo',
        description: 'as notas com tarefas abertas; task:done para as concluídas',
      },
      {
        syntax: 'has:link',
        description: 'as notas com ligações; também has:image, has:tag, has:alias, has:task, has:canvas',
      },
    ],
    replace: {
      toggle: 'Substituir',
      label: 'Substituir por',
      placeholder: 'Texto novo',
      include: 'Incluir {{name}}',
      apply: 'Substituir tudo ({{count}})',
      confirmTitle: 'Substituir no cofre?',
      confirmBody: 'Texto novo: “{{text}}”. Ocorrências: {{count}} · notas: {{files}}. Antes, o Doku guarda uma cópia de cada nota em .doku/history.',
      confirm: 'Substituir',
      cancel: 'Cancelar',
      done: 'Concluído. Ocorrências substituídas: {{count}} · notas atualizadas: {{files}}.',
      failed: 'Nada foi substituído: {{error}}',
      nothing: 'A substituição aplica-se às palavras e frases que pesquisa: escreva pelo menos uma.',
    },
  },
  supportPrompt: {
    title: 'O Doku vive graças a quem o usa',
    lead: 'O Doku é gratuito e de código aberto, sem publicidade e sem rastreamento: os seus documentos ficam no seu dispositivo.',
    body: 'Correções, novas funções e a manutenção em Linux, Windows e macOS são sustentadas pelas doações de quem o usa. Se o Doku lhe é útil, este é um bom momento para dar uma ajuda: até um valor pequeno faz a diferença.',
    signature: 'Obrigado, Lorenzo',
    tiersLabel: 'Escolha quanto doar',
    suggested: 'Sugerido',
    effects: {
      5: 'Uma noite de correções',
      10: 'Uma nova função mais perto',
      25: 'Um mês de manutenção em três sistemas',
      50: 'Um sprint de desenvolvimento financiado',
    },
    other: 'Outro valor',
    otherEffect: 'Escolha a quantia no PayPal',
    donate: 'Doar {{amount}}',
    donateOther: 'Doar com PayPal',
    later: 'Mais tarde',
    note: 'O PayPal abre no navegador. Este convite volta uma vez por mês.',
    thanksTitle: 'Muito obrigado',
    thanksBody: 'O PayPal abriu no navegador. O seu apoio mantém o Doku livre e vivo.',
    close: 'Fechar',
  },
  fontCatalog: {
    categories: {
      sans: 'Sem serifa',
      serif: 'Com serifa',
      monospace: 'Monoespaçadas',
      accessibility: 'Acessibilidade',
    },
    use: {
      'Inter': 'Interfaces modernas e apps de desktop',
      'Roboto': 'Texto de interface de uso geral',
      'Open Sans': 'Apps profissionais e documentos',
      'IBM Plex Sans': 'Software empresarial e textos de produto',
      'Ubuntu': 'Notas de desktop com tom amigável',
      'Source Sans 3': 'Documentos longos e interfaces',
      'Work Sans': 'Títulos no ecrã e interface',
      'Nunito': 'Notas informais de tom suave',
      'Manrope': 'Interfaces minimalistas e painéis',
      'Source Serif 4': 'Relatórios, manuais, PDF profissionais',
      'Merriweather': 'Páginas impressas e PDF legíveis',
      'Lora': 'Documentos editoriais de leitura longa',
      'Libre Baskerville': 'PDF clássicos e formais',
      'EB Garamond': 'Livros, ensaios, PDF clássicos',
      'Crimson Pro': 'Ficção e manuscritos',
      'Playfair Display': 'Títulos editoriais e capas',
      'JetBrains Mono': 'Código e dados técnicos',
      'Fira Code': 'Código com ligaduras',
      'Roboto Mono': 'Tabelas e código',
      'Source Code Pro': 'Código e documentação técnica',
      'Inconsolata': 'Código compacto e tabelas',
      'OpenDyslexic': 'Leitura facilitada para a dislexia',
      'Atkinson Hyperlegible': 'Alta legibilidade para todos',
      'Lexend': 'Leitura fluida, menos fadiga',
      'Noto Sans': 'Cobertura universal, qualquer idioma',
      'Montserrat': 'Títulos geométricos e cartazes',
      'Raleway': 'Títulos elegantes e capas',
      'Rubik': 'Interfaces arredondadas e amigáveis',
      'Karla': 'Grotesca compacta para notas',
      'Public Sans': 'Documentos institucionais neutros',
      'Outfit': 'Títulos geométricos modernos',
      'DM Sans': 'Interface e texto limpos',
      'Figtree': 'Texto de interface leve e amigável',
      'Noto Serif': 'Serif universal para qualquer idioma',
      'Literata': 'Leitura longa e e-books',
      'Bitter': 'Slab serif para leitura no ecrã',
      'Alegreya': 'Prosa literária e ensaios',
      'Vollkorn': 'Texto clássico e caloroso',
      'Newsreader': 'Tipografia editorial e jornalística',
      'Cormorant Garamond': 'Serif display para capas',
      'Red Hat Mono': 'Código compacto e legível',
      'Atkinson Hyperlegible Next': 'Legibilidade máxima, mais pesos',
    },
    preview: {
      sans: 'Escrita de interface clara',
      serif: 'Prosa editorial de leitura longa',
      monospace: 'Código, tabelas, metadados',
      accessibility: 'Leitura acessível e fluida',
    },
  },
  guideCenter: {
    title: 'Guide Center',
    subtitle: 'O Doku explica-se sem o tirar da página.',
    searchLabel: 'Pesquisar no guia',
    searchPlaceholder: 'Markdown, painéis, atalhos…',
    navLabel: 'Secções do guia',
    noResults: 'Nenhuma secção corresponde à pesquisa atual.',
    close: 'Fechar guia',
    copy: 'Copiar trecho',
    copied: 'Trecho copiado',
    livePreview: 'Prévia ao vivo',
    commandShortcutsTitle: "Comandos com atalho",
    liveQueriesNeedVault: "Abra um cofre para ver estas consultas nas suas notas.",
    stepsTitle: "Passo a passo",
    offTitle: "Funções que pode ativar",
    offBody: "Estas partes do Doku estão desativadas neste momento. Ative uma aqui, ou em Preferências → Funções em pré-visualização: a sua secção junta-se logo a este guia, com um tutorial passo a passo. Cada uma funciona dentro de um cofre, por isso o cofre é ativado com ela.",
    turnOn: "Ativar",
    turnOnLabel: "Ativar {{name}}",
    resultsCount: '{{count}} secções',
    resultsCountOne: "{{count}} secção",
    outlineTitle: 'Índice',
    outlineBody: 'Salte para qualquer capítulo do manual.',
    shortcutKeysHeader: 'Teclas',
    shortcutActionHeader: 'Ação',
    sections: {
      quickStart: {
        title: 'Início rápido',
        summary: 'Abra a página e comece a escrever.',
        intro:
          'O Doku foi pensado para reduzir o atrito inicial: abrir, escrever e guardar. A interface permanece calma e útil, sem exigir configuração antes do trabalho.',
        bullets: [
          'Use Ficheiro para criar um novo documento ou abrir um Markdown existente.',
          'Escreva no centro, acompanhe estado e modo de visualização no cabeçalho e deixe o autosave cuidar da rotina.',
          'Alterne entre Escrever, Pré-visualizar e Split conforme o momento de rascunho ou revisão.',
        ],
        snippetLabel: 'Trecho inicial',
        snippet: `# Título do documento

Escreva o parágrafo inicial com calma.

- Um ponto-chave
- Um detalhe útil
- Um fecho limpo`,
      },
      uiTour: {
        title: 'Tour da interface',
        summary: 'Entenda a shell em segundos.',
        intro:
          'A interface do Doku divide-se em zonas simples: cabeçalho leve, página central e painéis laterais opcionais. Cada parte tem uma função só.',
        bullets: [
          'O cabeçalho reúne ficheiro, modos de visualização, guardar, guia, exportação e preferências.',
          'O painel esquerdo mostra contexto do documento, métricas e estrutura rápida.',
          'O painel direito acolhe notas, apoio de leitura e superfícies secundárias.',
        ],
      },
      markdown: {
        title: 'Markdown básico',
        summary: 'As formas essenciais do dia a dia.',
        intro:
          'Para escrever bem em Markdown basta um pequeno conjunto de padrões recorrentes. O Doku mantém tudo legível tanto no editor como na pré-visualização.',
        bullets: [
          'Use `#` e `##` para construir uma hierarquia clara antes do texto mais longo.',
          'Listas e citações funcionam bem para notas, estruturas, revisões e material de apoio.',
          'Código inline e blocos cercados ajudam quando a sintaxe ou os caminhos têm de ficar exatos.',
          'As fórmulas escrevem-se como no GitHub e no Obsidian: `$E = mc^2$` dentro de uma linha, `$$ … $$` numa linha própria. Um preço como $5 continua texto. Os dois comandos estão na barra de ações rápidas e no menu `/`.',
        ],
        snippetLabel: 'Exemplo Markdown',
        snippet: `# Capítulo um

Um parágrafo com **ênfase** e \`código inline\`.

> Uma citação breve para definir o tom.

1. Primeira ideia
2. Segunda ideia
3. Fecho`,
      },
      outline: {
        title: "Tópicos e blocos",
        summary: "Escreva por blocos, mova-os, dobre-os e reutilize-os em qualquer lado.",
        intro: "No modo de tópicos, uma nota do cofre é uma árvore de blocos: cada item da lista é um bloco e os itens indentados por baixo são os seus filhos. O ficheiro continua a ser uma lista Markdown normal, legível por qualquer editor. As notas em journals/ abrem como tópicos; doku-mode: outline no front matter, ou \"defaultMode\": \"outline\" em .doku/config.json, faz o mesmo para outras notas. O botão de lista na barra muda o modo durante a sessão sem alterar o ficheiro.",
        bullets: [
          "Clique num marcador para ampliar o seu bloco: o resto da nota fica oculto e o caminho acima do editor leva de volta. Arraste um marcador para mover o bloco com os filhos.",
          "Dobre um bloco com a seta que aparece na margem, ou com Ctrl/Cmd+↑ e ↓. As notas que o Logseq guardou com collapsed:: true abrem com esses blocos dobrados.",
          "Copiar referência ao bloco, na paleta de comandos, dá um id ao bloco e copia ((id)). Colado noutro sítio mostra o texto do bloco. {{embed ((id))}} ou ![[Nota#^id]] mostra o bloco inteiro com os filhos; ![[Nota]] e ![[Nota#Título]] mostram uma nota ou uma secção, emolduradas e encabeçadas pela nota de origem.",
          "Escreva / para o menu de inserção (tarefas, datas, ligações e incorporações, tabelas, formatação) e < no início de uma linha para citações, código e caixas como > [!NOTE]. Os menus também funcionam no modo documento.",
          "O texto fora da lista fica como está; Converter em blocos transforma cada parágrafo e título num bloco. Nos PDF, as incorporações são impressas por inteiro como citações e as referências a blocos passam a ser o seu texto, com uma nota de rodapé que indica a nota.",
        ],
        steps: [
          "Abra uma nota do seu cofre e execute Ativar ou desativar o modo de tópicos na paleta de comandos: cada item de lista passa a ser um bloco com marcador. As notas diárias já abrem assim.",
          "Escreva uma linha e prima Enter para o bloco seguinte; Tab mete o bloco debaixo do de cima, Shift+Tab tira-o de lá.",
          "Prima Ctrl/Cmd+↑ para recolher um bloco com os seus filhos e Ctrl/Cmd+↓ para o expandir.",
          "Clique num marcador para aproximar o seu bloco; o caminho acima do editor leva de volta à nota inteira.",
          "Execute Copiar referência ao bloco na paleta e cole o `((id))` noutra nota: a pré-visualização dela mostra o texto do bloco.",
        ],
        items: [
          { keys: "Enter", action: "Novo bloco (no início de um bloco, um novo bloco acima)" },
          { keys: "Tab / Shift + Tab", action: "Indentar ou desindentar o bloco com os filhos" },
          { keys: "Alt + ↑ / Alt + ↓", action: "Mover o bloco entre os irmãos" },
          { keys: "Ctrl/Cmd + ↑ / Ctrl/Cmd + ↓", action: "Dobrar ou desdobrar o bloco" },
          { keys: "Alt + → / Alt + ←", action: "Ampliar o bloco ou voltar" },
          { keys: "Esc", action: "Selecionar o bloco inteiro: ↑ ↓ movem a seleção, Esc volta ao texto" },
        ],
        snippetLabel: "Um esquema para copiar",
        snippet: "- Viagem a Nápoles\n  - Reservar o comboio\n  - Bagagem\n    - Câmara\n    - Carregador\n- Ideias\n  collapsed:: true\n  - Visitar o museu",
      },
      journal: {
        title: "Diário, tarefas e agenda",
        summary: "Uma nota para cada dia, tarefas com datas, uma só lista do que vence.",
        intro: "Num cofre, cada dia tem a sua nota na pasta journals, com a data como nome. As tarefas são blocos que começam com TODO, DOING, LATER, NOW, WAITING ou DONE, ou caixas de seleção do GitHub: podem ter uma prioridade ([#A], [#B], [#C]) e uma data agendada ou um prazo na linha de baixo, como o Logseq as escreve. O ficheiro continua a ser Markdown simples.",
        bullets: [
          "Ctrl/Cmd+Shift+D abre a nota de hoje e, se o cofre tiver templates/Journal.md, cria-a a partir desse ficheiro. A vista Diário mostra os dias um após o outro, do mais recente para o mais antigo.",
          "O separador Calendário do painel direito marca os dias com nota e os dias com tarefas a vencer; clique num dia para abrir a sua nota.",
          "Ctrl/Cmd+Enter avança uma tarefa: TODO, DOING, DONE e depois sem marcador. Na pré-visualização, marque a caixa para concluir uma tarefa.",
          "Escreva /scheduled ou /deadline para escolher uma data num calendário.",
          "A Agenda reúne todas as tarefas abertas do cofre: atrasadas, hoje, próximos 7 dias, mais tarde e sem data, agrupadas por nota, tag ou prioridade se quiser. A nota de hoje termina com as tarefas que vencem até hoje; essa secção não é gravada no ficheiro.",
          "Em .doku/config.json, \"journal\": {\"format\": \"yyyy_MM_dd\"} dá às notas diárias os nomes do Logseq, e \"tasks\": {\"workflow\": \"now\"} começa o ciclo em LATER em vez de TODO.",
        ],
        steps: [
          "Com um cofre aberto, prima Ctrl/Cmd+Shift+D, ou clique em Hoje no painel do cofre: a nota de hoje abre-se, e é criada se ainda não existir.",
          "Escreva uma tarefa: `- TODO Ligar à gráfica`.",
          "Na linha seguinte escreva `/deadline` e escolha um dia no calendário.",
          "Ponha o cursor na tarefa e prima Ctrl/Cmd+Enter: TODO passa a DOING e depois a DONE.",
          "Abra Agenda, no painel do cofre ou na paleta, para ver todas as tarefas em aberto por data; o separador Calendário do painel direito mostra o mês.",
        ],
        items: [
          { keys: "Ctrl/Cmd+Shift+D", action: "Abrir a nota de hoje" },
          { keys: "Ctrl/Cmd+Enter", action: "Avançar o marcador da tarefa" },
          { keys: "/scheduled, /deadline", action: "Escolher uma data para a tarefa" },
          { keys: "Setas, Page Up/Down", action: "Mover-se no calendário" },
          { keys: "Enter", action: "Abrir a nota do dia selecionado" },
        ],
        snippetLabel: "Tarefas para copiar para uma nota do dia",
        snippet: "- TODO [#A] Enviar o orçamento\n  DEADLINE: <2026-12-22 Tue>\n- DOING Escrever o relatório\n- LATER Ligar à gráfica\n  SCHEDULED: <2026-12-21 Mon>\n- DONE Reservar a sala",
      },
      queries: {
        title: "Consultas e vistas",
        summary: "Listas, tabelas, quadros e calendários feitos a partir das suas notas.",
        intro: "Um bloco de consulta encontra notas ou blocos por tag, link, propriedade, tarefa ou data, e mostra-os na pré-visualização no lugar do bloco. As consultas do Logseq escrevem-se {{query (and #projeto (task TODO))}}; as do Doku são um bloco delimitado doku-query com from, where, sort, group, view e columns. Os ficheiros continuam a ser Markdown simples.",
        bullets: [
          "Uma doku-query pode ser mostrada como lista, tabela, quadro kanban, calendário ou galeria com a primeira imagem de cada nota.",
          "Numa tabela, clique no título de uma coluna para ordenar e arraste a margem para a alargar; edite uma célula para escrever essa propriedade na sua nota.",
          "Num kanban, mover um cartão para outra coluna altera a propriedade do agrupamento; num calendário, mover um item altera a sua data.",
          "Uma nota feita só de uma consulta é uma vista guardada: aparece em Vistas no painel do cofre. Abrir como nota transforma qualquer consulta numa vista.",
          "Os erros indicam a linha e a coluna; nos PDF cada vista é impressa como tabela ou lista.",
        ],
        steps: [
          "Abra uma nota do seu cofre e escolha a vista Split, para ter a pré-visualização ao lado do texto.",
          "Clique em Copiar trecho no exemplo abaixo e cole-o na nota.",
          "A pré-visualização mostra a tabela das suas tarefas em aberto: clique no título de uma coluna para a ordenar.",
          "Mude `view: table` para `view: kanban`, `list`, `calendar` ou `gallery` para ver as mesmas tarefas de outra forma.",
          "Clique em Abrir como nota no cabeçalho da consulta para a guardar como vista, listada em Vistas no painel do cofre.",
        ],
        items: [
          { keys: "Enter", action: "Editar uma célula da tabela e escrevê-la" },
          { keys: "Esc", action: "Sair da célula sem a alterar" },
          { keys: "Alt+← / Alt+→", action: "Mover um cartão para a coluna ao lado, ou um item um dia" },
          { keys: "Alt+↑ / Alt+↓", action: "Mover um item do calendário uma semana" },
        ],
        snippetLabel: "Uma consulta ao vivo: as suas tarefas em aberto",
        snippet: "```doku-query\nfrom: tasks\nwhere:\n  - task in [TODO, DOING]\nsort: [deadline asc, priority asc]\nview: table\ncolumns: [text, task, priority, deadline, title]\ntitle: Tarefas em aberto\n```\n\n{{query (task TODO DOING)}}",
      },
      templates: {
        title: "Modelos e trechos",
        summary: "Notas que já começam estruturadas e texto que nunca escreve duas vezes.",
        intro: "Cada nota da pasta templates de um cofre é um modelo. Ao inseri-lo, ou ao criar uma nota a partir dele, as variáveis são preenchidas: {{title}}, {{date}} ou {{date:dddd D MMMM}}, {{time}}, {{today}}, {{tomorrow}}, {{yesterday}}, {{vault}}, {{folder}}, {{selection}}, {{prop:chave}}, {{uuid}} e {{cursor}} para onde fica o cursor. O <% today %> do Logseq também funciona.",
        bullets: [
          "Escreva /template numa nota, ou execute Inserir modelo a partir da paleta, para colocar um modelo onde está o cursor; as propriedades dele juntam-se ao front matter da nota quando faltam.",
          "Nova nota a partir de modelo pede um nome e cria a nota ao lado da que está a ler.",
          "As notas diárias começam por templates/Journal.md. Em .doku/config.json, \"templates\": { \"journal\": \"…\", \"byFolder\": { \"Projetos\": \"templates/Projeto.md\" } } escolhe outro e dá às novas notas de uma pasta o seu.",
          "Os trechos ficam nas Preferências: um nome para a paleta, um atalho opcional e um texto com as mesmas variáveis.",
        ],
        steps: [
          "Abra uma nota na raiz do seu cofre, prima Ctrl/Cmd+O, escreva `templates/Reunião` e escolha a última linha: o Doku cria a pasta templates e a nota.",
          "Clique em Copiar trecho no exemplo abaixo e cole-o na nota nova.",
          "Abra outra nota, escreva `/template` e escolha Reunião: é inserido com a data de hoje e o título da nota.",
          "Para começar uma nota inteira a partir dele, execute Nova nota a partir de modelo na paleta e dê um nome à nota.",
          "Para o texto que escreve com frequência, adicione um trecho em Preferências → Trechos, com um atalho próprio se quiser.",
        ],
        items: [
          { keys: "/template", action: "Inserir um modelo no editor" },
          { keys: "{{cursor}}", action: "Onde fica o cursor depois de inserir" },
          { keys: "Ctrl/⌘+K", action: "Executar um trecho a partir da paleta" },
        ],
        snippetLabel: "Um modelo para guardar em templates/",
        snippet: "---\ntype: reunião\n---\n# {{title}}\n\n{{date:dddd D MMMM}} · {{time}}\n\n## Notas\n\n## Próximos passos\n- TODO ",
      },
      cards: {
        title: "Cartões",
        summary: "Aprenda com repetição espaçada, a partir das suas notas.",
        intro: "Um bloco com a tag #card é um cartão: o seu texto é a pergunta e os blocos abaixo são a resposta. Escreva {{cloze palavras}} para esconder essas palavras até a resposta aparecer. O Doku planeia cada revisão com o método SM-2 e guarda o progresso em .doku/cards.json, nunca nas suas notas.",
        bullets: [
          "Cartões, no painel do cofre, mostra o que há para rever hoje, os cartões novos e todos, também por tag; Rever começa pelos cartões mais atrasados e depois os novos.",
          "Depois de cada resposta, escolha quão bem se lembrava: Esquecido traz o cartão amanhã, Fácil afasta-o mais.",
          "Um cartão recebe um id de bloco (^id) na primeira revisão, assim mover ou renomear a nota mantém o seu progresso.",
          "{{cards (and [[Anatomia]] (property nivel dificil))}} numa nota mostra quantos desses cartões estão por rever, com um botão para rever só esses.",
          "Nos PDF os cartões saem como blocos normais, com as palavras escondidas no seu lugar.",
        ],
        steps: [
          "Numa nota do seu cofre, escreva uma pergunta como item de lista que termine com `#card`.",
          "Por baixo, escreva a resposta como item de lista com um nível de avanço.",
          "Abra a secção Cartões do painel do cofre e clique em Rever.",
          "Prima Espaço para mostrar a resposta e depois uma tecla de 1 a 4 para dizer o quanto se lembrou.",
          "Volte nos dias seguintes: a secção Cartões conta os cartões a rever hoje.",
        ],
        items: [
          { keys: "Espaço", action: "Mostrar a resposta" },
          { keys: "1 · 2 · 3 · 4", action: "Esquecido · Difícil · Bom · Fácil" },
          { keys: "Esc", action: "Terminar a sessão" },
        ],
        snippetLabel: "Dois cartões para copiar",
        snippet: "- Qual é a capital da Austrália? #card\n  - Canberra\n- O coração tem {{cloze quatro}} cavidades. #card",
      },
      canvas: {
        title: "Tela",
        summary: "Organize ideias, notas e ligações num quadro.",
        intro: "Uma tela é um quadro de cartões guardado como ficheiro .canvas no formato JSON Canvas, o mesmo do Obsidian: pode abrir o mesmo ficheiro nas duas aplicações. Crie uma com Nova tela no painel do cofre.",
        bullets: [
          "Clique duas vezes na tela para adicionar um cartão e escreva Markdown nele; arraste uma nota do painel do cofre para a mostrar na tela.",
          "Arraste um cartão para o mover e os seus cantos para mudar o tamanho; os cartões alinham-se a uma grelha (mantenha Alt para os colocar livremente). Arraste um retângulo para selecionar vários e depois agrupe-os, pinte-os ou alinhe-os.",
          "Arraste do ponto no lado de um cartão até outro para os ligar; clique duas vezes numa ligação para lhe dar um nome.",
          "Uma nota mostrada numa tela inclui a tela entre os seus backlinks, e mover ou mudar o nome da nota atualiza a tela.",
          "Guardar como imagem cria um PNG ou SVG de toda a tela.",
        ],
        steps: [
          "Com um cofre aberto, clique em Nova tela no painel do cofre e dê um nome ao quadro.",
          "Faça duplo clique no quadro, ou prima N, para adicionar um cartão e escreva nele algum Markdown.",
          "Arraste uma nota do painel do cofre para o quadro para a mostrar lá.",
          "Arraste a partir do ponto do lado de um cartão até outro cartão para os ligar.",
          "Prima 0 para ajustar o quadro inteiro à vista; Guardar como imagem dá-lhe um PNG ou um SVG.",
        ],
        items: [
          { keys: "Duplo clique · N", action: "Adicionar um cartão" },
          { keys: "Enter", action: "Editar ou abrir o cartão selecionado" },
          { keys: "C", action: "Liga os dois cartões selecionados" },
          { keys: "Espaço + arrastar · roda", action: "Mover-se pela tela" },
          { keys: "Ctrl + roda · + · −", action: "Zoom" },
          { keys: "0", action: "Ajustar a tela à vista" },
        ],
      },
      history: {
        title: "Histórico e lixo",
        summary: "Volte a uma versão anterior de uma nota e recupere notas eliminadas.",
        intro: "Sempre que uma nota muda, o Doku guarda o novo texto no cofre (.doku/versions). As notas e pastas eliminadas vão para o lixo, também dentro do cofre, até o esvaziar.",
        bullets: [
          "Abra Histórico no menu ⋯ ou na paleta: escolha uma versão para ver, palavra a palavra, o que mudou desde então.",
          "Restaurar repõe esse texto; o que a nota dizia logo antes fica guardado como versão, nada se perde.",
          "Abrir como nova nota guarda a versão antiga ao lado da nota, para copiar dela.",
          "O Doku guarda uma versão por minuto durante dez minutos, uma a cada dez minutos durante a hora, uma por hora durante o dia e depois uma por dia, até 100 por nota e 30 dias (history.keep e history.days em .doku/config.json).",
          "Se o cofre estiver num repositório Git e o Git estiver instalado, o histórico mostra também os commits que alteraram a nota; se git.autoCommitMinutes em .doku/config.json pedir commits automáticos, o Doku só os faz depois de os permitir neste computador, a partir do histórico.",
        ],
        steps: [
          "Abra uma nota do seu cofre, mude algumas palavras e espere que seja guardada.",
          "Abra o menu ⋯ e escolha Histórico, ou execute Histórico da nota na paleta de comandos.",
          "Escolha uma versão anterior: as palavras que mudaram desde então ficam marcadas.",
          "Clique em Restaurar esta versão e confirme para repor esse texto; o que a nota dizia logo antes também fica guardado como versão.",
          "Para eliminar uma nota, selecione-a no painel do cofre e prima Delete: vai para a secção Lixo, onde Restaurar a traz de volta.",
        ],
        items: [
          { keys: "Delete, ou Cmd+Backspace no macOS (no painel do cofre)", action: "Mover o ficheiro ou a pasta selecionados para o lixo" },
          { keys: "⋯ › Histórico", action: "Versões da nota aberta" },
          { keys: "Esc", action: "Fechar o histórico" },
        ],
      },
      scripts: {
        title: "Automatizações",
        summary: "Pequenos scripts que trabalham por si nas notas do cofre.",
        intro: "Um script é um ficheiro .js na pasta .doku/scripts do cofre. Só é executado depois de o permitir neste computador (paleta › Gerir scripts…), dentro de uma área isolada sem rede nem outros ficheiros: apenas o objeto doku abaixo.",
        bullets: [
          "`doku.vault.list()` devolve as notas (`{ path, title }`); `doku.notes.read(caminho)` e `doku.notes.write(caminho, texto)` leem e escrevem notas Markdown do cofre.",
          "`doku.index.query(texto)` executa uma consulta como um bloco de consulta e devolve as linhas; `doku.templates.render(nome, valores)` preenche um modelo da pasta templates.",
          "`doku.ui.notify(texto)` mostra uma mensagem, `doku.ui.prompt(rótulo)` pede uma linha de texto (`null` se cancelar); `doku.commands.register(id, nome, função)` adiciona um comando à paleta.",
          "`doku.events.on(nome, função)` corre em `'note:saved'` (`{ path, auto }`), `'journal:created'` (`{ path, date }`) e `'vault:opened'` (`{ name }`).",
          "Cada escrita pergunta-lhe antes, a não ser que tenha escolhido “Sem perguntar” para esse script; com o histórico de notas ativo, o Doku guarda uma versão da nota antes e depois, e lista as escritas na janela dos scripts.",
          "Um script que demora mais de 2 segundos ou usa demasiada memória é parado. Se o texto mudar, espera até permitir a nova versão.",
        ],
        steps: [
          "Com o gestor de ficheiros ou outro editor, crie a pasta `.doku/scripts` dentro do seu cofre e nela um ficheiro `ola.js`.",
          "Copie um dos exemplos abaixo para o ficheiro e guarde-o.",
          "No Doku, execute Gerir scripts… na paleta de comandos: o script aparece na lista, mas ainda não corre.",
          "Permita-o neste computador e escolha se as suas escritas lhe perguntam primeiro.",
          "Abra a paleta outra vez: os comandos que o script adicionou estão lá. Execute um.",
        ],
        items: [
          { keys: "Paleta › Gerir scripts…", action: "Permitir scripts, escolher como escrevem, ver os erros" },
          { keys: "Paleta › um comando de um script", action: "Executar o comando que um script registou" },
        ],
        snippetLabel: "Três exemplos (um ficheiro cada em .doku/scripts)",
        snippet: `// Reúne numa nota as tarefas abertas do cofre.
// O primeiro comentário é o que a janela dos scripts mostra.
doku.commands.register('tasks-digest', 'Reunir tarefas abertas', () => {
  const result = doku.index.query('(task TODO)');
  const lines = result.ok ? result.rows.map((row) => \`- [[\${row.path}]] \${row.text ?? ''}\`) : [];
  doku.notes.write('Tarefas abertas.md', \`# Tarefas abertas\\n\\n\${lines.join('\\n')}\\n\`);
  doku.ui.notify(\`\${lines.length} tarefas abertas reunidas\`);
});

// Pede um título e cria uma nota de reunião a partir do modelo "Reunião".
doku.commands.register('new-meeting', 'Nova nota de reunião', () => {
  const title = doku.ui.prompt('Título da reunião');
  if (!title) return;
  doku.notes.write(\`Reuniões/\${title}.md\`, doku.templates.render('Reunião', { title }));
});

// Cumprimenta quando é criada uma nova nota do dia.
doku.events.on('journal:created', ({ path }) => {
  doku.ui.notify(\`Novo dia: \${path}\`);
});`,
      },
      importExport: {
        title: "Importar e exportar",
        summary: "Traga notas de outras apps; leve o cofre para fora como livro, site ou Markdown.",
        intro: "O Doku só lê as notas de outras apps e grava cada exportação numa pasta nova ou vazia: nem a origem nem o cofre mudam.",
        bullets: [
          "Importar notas… lê um cofre do Obsidian, um grafo do Logseq ou uma exportação do Notion (o ficheiro ZIP), mostra o que vai trazer e o que vai deixar de fora, e depois grava as notas numa pasta nova que abre como cofre.",
          "Do Logseq, as páginas viram notas, os diários continuam notas diárias e as propriedades `chave:: valor` são mantidas. Do Notion, some o código no fim de cada nome, e um banco de dados vira uma pasta de notas, uma por linha, com uma nota que mostra as linhas numa tabela.",
          "Exportar um livro… imprime várias notas num só PDF: escolha uma a uma, ou use uma pasta, os resultados de uma consulta ou os links de uma nota de sumário. Ordene os capítulos arrastando, ou com Alt e as setas.",
          "O livro tem folha de rosto, sumário com números de página, um capítulo por nota e, se quiser, um índice de tags; os links entre capítulos levam à página certa do PDF.",
          "Exportar o cofre… grava um site que abre em qualquer navegador, mesmo sem rede: uma página por nota, links entre as páginas, as notas que apontam para cada página, uma pesquisa e um tema claro e um escuro.",
          "O mesmo comando grava o cofre como ficheiros Markdown com os anexos, com os links como wikilinks ou como links Markdown, para outra app ou um arquivo.",
        ],
        steps: [
          "Execute Importar notas… na paleta de comandos e escolha de onde vêm as notas: Obsidian, Logseq ou Notion.",
          "Escolha a pasta do cofre, o grafo do Logseq ou a exportação do Notion (o ficheiro .zip também serve).",
          "Leia o que será importado e o que fica de fora, escolha uma pasta nova ou vazia e clique em Importar: abre-se como o seu cofre.",
          "Para imprimir várias notas como um só PDF, execute Exportar um livro…, adicione as notas ou uma pasta, arraste os capítulos para a ordem certa e exporte.",
          "Para publicar o cofre como um site que funciona sem rede, execute Exportar o cofre… e escolha uma pasta vazia.",
        ],
        items: [
          { keys: "Paleta › Importar notas…", action: "Importar do Obsidian, Logseq ou Notion" },
          { keys: "Paleta › Exportar um livro…", action: "Imprimir várias notas num só PDF" },
          { keys: "Paleta › Exportar o cofre…", action: "Gravar o cofre como site ou como Markdown" },
          { keys: "Alt+↑ / Alt+↓", action: "Mover o capítulo em foco no livro" },
        ],
      },
      assistants: {
        title: "Assistentes de IA",
        summary: "Deixe o Claude, o Codex ou outro assistente procurar e ler num cofre, se quiser.",
        intro: "Os assistentes compatíveis com MCP podem trabalhar com as suas notas através do Doku: procuram, leem, seguem as ligações e listam as suas tarefas. Está desligado até o ativar, um cofre de cada vez.",
        bullets: [
          "Tudo acontece neste computador: o Doku não abre portas nem se liga a nada. É o assistente que inicia o servidor do Doku, mesmo com o Doku fechado.",
          "O que o assistente lê é enviado à empresa que o gere: partilhe apenas os cofres que aceita enviar.",
          "Com Leitura, procura, lê notas, executa consultas e lista tarefas, tags e ligações de entrada.",
          "Com Leitura e escrita, também cria notas, acrescenta texto no fim de uma nota, define propriedades e conclui tarefas. Nunca elimina nem renomeia, e o texto anterior fica no histórico da nota.",
          "Desligue o cofre nas Preferências e o assistente perde logo o acesso.",
        ],
        steps: [
          "Abra as Preferências e vá a Assistentes de IA.",
          "Escolha Leitura para o cofre que quer partilhar.",
          "Em Ligar um assistente, escolha o seu e copie a configuração.",
          "Para o Claude Code, execute o comando num terminal; para os outros, cole o texto no ficheiro de configuração deles e reinicie-os.",
          "Pergunte ao assistente algo sobre as suas notas, por exemplo que tarefas vencem esta semana.",
        ],
      },
      pdf: {
        title: "PDF",
        summary: "Leia os PDF do cofre e destaque o que importa.",
        intro: "Os PDF do cofre abrem num visualizador por cima do editor: clique num deles no painel do cofre ou siga uma ligação para ele. Os destaques são guardados numa nota ao lado do PDF, por isso aparecem na pesquisa, nas backlinks e no grafo como qualquer outra nota.",
        bullets: [
          "Selecione texto e escolha Destacar (ou prima H) para o guardar na cor escolhida; desenhe uma área para destacar uma figura ou uma tabela.",
          "Cada destaque torna-se uma linha da nota “nome.annotations.md”, com uma ligação para a sua página: [[Paper.pdf#page=3&hl=…]].",
          "Ligue uma página a partir de qualquer nota com [[Paper.pdf#page=12]]: o visualizador abre nessa página.",
          "A pesquisa encontra palavras em todo o PDF; o painel lateral mostra o índice e os seus destaques.",
          "Inverter as cores torna confortável ler um PDF claro com o tema escuro.",
        ],
        steps: [
          "Com o gestor de ficheiros, copie um PDF para a pasta do seu cofre: aparece no painel do cofre.",
          "Clique nele: o visualizador abre-se sobre o editor.",
          "Selecione uma frase e prima H: o realce é guardado na cor que escolheu.",
          "Abra a nota “nome.annotations.md” que o Doku escreve ao lado do PDF: cada realce é uma linha com um link de volta à sua página.",
          "Em qualquer nota, escreva `[[nome.pdf#page=3]]`: seguir o link abre o PDF nessa página.",
        ],
        items: [
          { keys: "H", action: "Destacar o texto selecionado" },
          { keys: "Ctrl + F, depois H", action: "Destacar o texto encontrado" },
          { keys: "Page Up · Page Down", action: "Página anterior ou seguinte" },
          { keys: "+ · −", action: "Zoom" },
          { keys: "Ctrl + F", action: "Pesquisar no PDF" },
          { keys: "Delete", action: "Remover o destaque em foco" },
          { keys: "Esc", action: "Fechar o PDF" },
        ],
        snippetLabel: "Uma ligação para uma página de um PDF",
        snippet: "Veja [[Artigo.pdf#page=12]] para a figura.",
      },
      graph: {
        title: "Grafo",
        summary: "Veja como as suas notas se ligam entre si.",
        intro: "O grafo desenha cada nota do cofre como um ponto e cada ligação entre duas notas como uma linha. Um ponto cresce com as notas que ligam a ele e toma a cor da sua pasta ou da sua primeira tag.",
        bullets: [
          "Abre-se em Grafo no painel do cofre, ou com o comando Grafo da paleta. Um clique numa nota abre-a; ao passar por cima, vê as suas ligações.",
          "Os filtros mantêm uma pasta ou uma tag e escondem as notas sem ligações ou as notas diárias; Tags como nós acrescenta um nó por tag, ligado às suas notas.",
          "Escreva no campo de pesquisa para destacar notas; Enter abre a primeira.",
          "O separador Grafo do painel direito mostra as notas a uma, duas ou três ligações da nota que está a ler.",
          "Guardar como imagem guarda o grafo em PNG ou em SVG.",
        ],
        steps: [
          "Com um cofre aberto, clique em Grafo no painel do cofre, ou execute Grafo na paleta de comandos.",
          "Aponte para um ponto para ver as suas ligações e clique nele para abrir essa nota.",
          "Escreva no campo de pesquisa do grafo para realçar as notas que correspondem; Enter abre a primeira.",
          "Use os filtros para manter uma pasta ou uma tag, ou ative Tags como nós.",
          "De volta a uma nota, abra o separador Grafo do painel direito para ver só as notas à sua volta.",
        ],
        items: [
          { keys: "← ↑ → ↓", action: "Mover o grafo" },
          { keys: "+ / −", action: "Ampliar e reduzir" },
          { keys: "0", action: "Ajustar o grafo à vista" },
          { keys: "Esc", action: "Voltar ao editor" },
        ],
      },
      shortcuts: {
        title: 'Atalhos e ritmo',
        summary: 'Menos rato, mais continuidade.',
        intro:
          'O Doku favorece um fluxo calmo. As ações frequentes ficam por perto, mas o teclado tem de bastar para todo o caminho principal.',
        bullets: [
          'Use Escape para fechar menus e diálogos quando quiser voltar imediatamente à página.',
          'Use Cmd/Ctrl+S para guardar e Cmd/Ctrl+Shift+S para abrir Guardar como.',
          'Guarde com regularidade mesmo com autosave ativo: o estado mostra sempre em que ponto está.',
          'Mantenha os painéis fechados durante a escrita e abra-os só para revisão ou estrutura.',
        ],
        items: [
          { keys: 'Ctrl/Cmd + S', action: 'Guardar o documento' },
          { keys: 'Ctrl/Cmd + Shift + S', action: 'Guardar como…' },
          { keys: 'Ctrl/Cmd + N', action: 'Novo documento vazio' },
          { keys: 'Ctrl/Cmd + W', action: 'Fechar o separador ativo' },
          { keys: 'Ctrl/Cmd + Tab', action: 'Separador seguinte (Shift para o anterior)' },
          { keys: 'Ctrl/Cmd + 1…9', action: 'Ir para o separador 1…9' },
          { keys: 'Esc', action: 'Fecha menus, diálogos e modo imersivo' },
          { keys: '↑ ↓ / PgUp PgDn / Home End / Espaço', action: 'Desloca a página de pré-visualização' },
          { keys: '← →', action: 'Desloca a pré-visualização na horizontal quando transborda' },
          { keys: "Ctrl/Cmd + clique num link", action: "Abre a nota ligada (cofre); com Shift, mostra-a no painel direito" },
        ],
      },
      visualBlocks: {
        title: 'Diagramas e gráficos',
        summary: 'Desenhe com texto: Mermaid, Markmap, gráficos.',
        intro:
          'Três blocos delimitados transformam texto simples em imagens renderizadas ao vivo na pré-visualização e incorporadas como figuras em cada PDF exportado.',
        bullets: [
          '`mermaid` desenha fluxogramas, sequências, diagramas de classes e de estados.',
          '`markmap` transforma um esquema de títulos num mapa mental.',
          '`chart` recebe um pequeno bloco JSON (barras, linhas, áreas, circular) e desenha-o com a paleta da app.',
          'Insira um modelo pronto a partir da barra de ações rápidas; blocos inválidos mostram um erro claro em vez de quebrar a página.',
        ],
        snippetLabel: 'Três blocos para copiar',
        snippet: `## Diagrama

\`\`\`mermaid
flowchart LR
  A[Ideia] --> B[Rascunho]
  B --> C[Revisão]
  C --> D[PDF]
\`\`\`

## Mapa mental

\`\`\`markmap
# Projeto
## Pesquisa
## Escrita
### Capítulos
## Publicação
\`\`\`

## Gráfico

\`\`\`chart
{
  "kind": "chart",
  "chartType": "bar",
  "title": "Palavras por capítulo",
  "xKey": "capítulo",
  "yKeys": ["palavras"],
  "data": [
    { "capítulo": "1", "palavras": 1200 },
    { "capítulo": "2", "palavras": 1850 },
    { "capítulo": "3", "palavras": 940 }
  ]
}
\`\`\``,
      },
      exportPdf: {
        title: 'Exportar para PDF',
        summary: 'Dois perfis, uma página A4.',
        intro:
          'O botão Exportar produz um documento A4 real, totalmente offline, a partir do runtime incluído. Nada é cortado e o ficheiro corresponde ao que a pré-visualização mostra.',
        bullets: [
          'Tipográfico (LuaLaTeX): composição de livro com microtipografia, código com quebras, tabelas adaptativas e margens de encadernação espelhadas.',
          'Web/impressão (WeasyPrint): o gémeo impresso da página de pré-visualização — mesma escala tipográfica, espaçamentos, cores e fontes.',
          'Tabelas largas ajustam-se à coluna, palavras longas e URLs quebram, o código nunca sai da folha, os cabeçalhos das tabelas repetem-se entre páginas.',
          'Os blocos Mermaid, Markmap e chart são incorporados como imagens; a fonte de escrita escolhida é usada para corpo, títulos e código.',
        ],
      },
      typography: {
        title: 'Tipografia, tema e zoom',
        summary: 'Torne a página sua sem sair dela.',
        intro:
          'O Doku inclui 42 famílias de fontes open source, três temas mais uma paleta personalizada e zoom da interface de 75% a 150%.',
        bullets: [
          'Escolha a fonte de escrita nas Preferências: aplica-se à interface, ao editor, à pré-visualização e à exportação PDF.',
          'O modo de acessibilidade muda para OpenDyslexic, Atkinson Hyperlegible ou Lexend para uma leitura sem esforço.',
          'Os temas claro, escuro e do sistema seguem o SO; o tema personalizado permite definir cada cor da interface.',
          'As cores do conteúdo (ligações, títulos, código, citações) ajustam-se na barra de ações rápidas e repõem-se com um clique.',
        ],
      },
      workspace: {
        title: 'Área de trabalho, painéis e dados',
        summary: 'Onde vivem ficheiros e estado.',
        intro:
          'A barra esquerda é um explorador ao vivo da pasta atual; a direita mostra métricas, documentos recentes e estado da sessão. Tudo fica local.',
        bullets: [
          'Abra um ficheiro guardado para transformar a barra esquerda num explorador: crie ficheiros e pastas, expanda diretórios, salte entre documentos.',
          'Os separadores lembram o que estava aberto; a sessão e o modo de vista são repostos no próximo arranque.',
          'A gravação automática protege os rascunhos; o distintivo de estado no cabeçalho diz sempre se a página está guardada.',
          'Os dados vivem em Documentos/Doku (ou em AppUser junto ao executável na versão portable para Windows).',
        ],
      },
      notes: {
        title: "Cofre, links e referências",
        summary: "Notas que falam entre si.",
        intro:
          "Um cofre é uma pasta normal de ficheiros Markdown que o Doku indexa no seu computador. Serve para ligar notas: escreva [[Nome]] e uma nota remete para outra, vê quem cita o quê e pode renomear sem partir as ligações. Os ficheiros continuam seus, legíveis em qualquer editor, e o Doku só os altera depois de lhe perguntar.",
        bullets: [
          "Para começar: Ficheiro → Abrir cofre… e escolha uma pasta, mesmo uma que já use com Obsidian ou Logseq. O cartão à esquerda conta notas, tags e tarefas abertas; o índice acompanha também as alterações feitas fora do Doku.",
          "Ligar: escreva `[[` e o Doku sugere notas por título ou alias; `[[Nota#` sugere os seus títulos, `((` os blocos com um id. Com `[[Nota|outro texto]]` o link mostra um texto diferente.",
          "Seguir: na pré-visualização basta um clique; no editor, Ctrl+clique (⌘+clique no Mac). Ao parar sobre um link vê o início da nota sem a abrir. Shift+clique (Ctrl+Shift+clique no editor) mostra a nota no painel direito, ao lado da que está a ler.",
          "Um link tracejado leva a uma nota que ainda não existe: clique e o Doku pergunta se a deve criar, e onde. É a forma mais rápida de fazer crescer uma ideia.",
          "Referências: no painel direito, o separador com o ícone de link mostra as notas que remetem para a aberta, com a linha do link, e as que a nomeiam sem link; “Ligar” transforma a menção em link após uma confirmação.",
          "Renomear ou mover: Ficheiro → Renomear ou mover…, ou arraste a nota para uma pasta. O Doku lista primeiro as notas a atualizar, depois corrige todos os links e guarda uma cópia dos ficheiros em .doku/history.",
          "Um `^id` no fim de uma linha dá nome a esse bloco, para o citar noutro lado com `((id))` ou `[[Nota#^id]]`. O id fica no ficheiro mas não aparece na pré-visualização nem no PDF. O número depois de um bloco diz quantas vezes as outras notas remetem para ele: clique para ver onde.",
          "Imagens: `![[mapa.png]]` mostra uma imagem do cofre onde quer que esteja, encontrada pelo nome; `![[mapa.png|Um mapa]]` acrescenta o texto lido em voz alta e `![[mapa.png|300]]` define a largura. Os PDF imprimem-na como a pré-visualização a mostra.",
          "Nos PDF das notas do cofre os links leem-se como texto, sem endereço. Cofre e links desligam-se em Preferências → Funções em pré-visualização; “Notas com avisos” no cartão assinala um front matter a corrigir.",
        ],
        steps: [
          "No menu Ficheiro, escolha Abrir cofre… e selecione uma pasta para as suas notas: uma vazia, ou uma que já use com o Obsidian ou o Logseq.",
          "Espere até o cartão do cofre, à esquerda, indicar que o índice está atualizado; depois clique numa nota no painel do cofre para a abrir.",
          "Para escrever uma nota nova, prima Ctrl/Cmd+O, escreva o nome e escolha a última linha: o Doku cria-a e abre-a.",
          "Na nota, escreva `[[`, escolha outra nota da lista e prima Enter: o link é escrito por si.",
          "Abra o painel direito e escolha o separador com o ícone de link: lista as notas que apontam para aquela que está a ler.",
        ],
        snippetLabel: "Uma nota para guardar no seu cofre",
        snippet: `# Projeto Alfa

Objetivo: entregar a primeira versão até março. ^objetivo

Reunião de arranque em [[Diário#Segunda]], detalhes no [[Plano|plano de trabalho]].
Ideias ainda por escrever: [[Riscos]].

Noutra nota, ((objetivo)) recupera a frase com o id.`,
      },
      search: {
        title: "Pesquisa e paleta de comandos",
        summary: "Qualquer nota, linha ou ação pelo teclado.",
        intro:
          "Uma só janela com três separadores: comandos, notas e pesquisa no texto do cofre. Abre-se pelo teclado ou com a lupa da barra de ferramentas; Tab muda de separador, as setas escolhem uma linha e Enter executa-a.",
        bullets: [
          "Comandos (Ctrl+K, ⌘K no Mac): cada ação do Doku pelo nome, com o seu atalho. Bastam algumas letras, mesmo soltas: «gcm» encontra «Guardar como…». Os últimos comandos usados aparecem primeiro.",
          "Notas (Ctrl+O): salta para uma nota pelo título ou alias. Se nenhuma nota tiver esse nome, a última linha cria-a.",
          "Pesquisar (Ctrl+Shift+F): palavras em qualquer ordem, “frases exatas” entre aspas, -palavra para deixar de fora as notas que a contêm. Cada nota mostra as linhas encontradas; Enter abre a nota nessa linha.",
          "Os operadores restringem a pesquisa: tag:projeto, path:Arquivo/, prop:estado=rascunho, task:todo ou task:done, has:link, has:image… Um menos à frente exclui. Com o campo vazio aparece a lista de operadores, e um clique insere um.",
          "Substituir (Ctrl+Shift+H): escreva o que procurar e o que pôr no lugar, verifique a pré-visualização nota a nota e desmarque as que ficam como estão. O Doku só substitui palavras inteiras, não mexe no front matter nem nos links (para renomear uma nota existe Renomear ou mover…, que atualiza os links) e guarda antes uma cópia dos ficheiros em .doku/history.",
          "Notas e pesquisa precisam de um cofre aberto; os comandos funcionam sempre. Pesquisa e paleta podem ser desativadas em Preferências → Funções em pré-visualização.",
        ],
        steps: [
          "Prima Ctrl/Cmd+K, ou clique na lupa da barra de ferramentas: a paleta de comandos abre-se.",
          "Escreva algumas letras de uma ação, por exemplo “exp” para Exportar para PDF…, e prima Enter para a executar.",
          "Com um cofre aberto, prima Ctrl/Cmd+O e escreva parte do nome de uma nota para saltar para ela.",
          "Prima Ctrl/Cmd+Shift+F, escreva uma palavra ou um operador como `tag:projeto` e prima Enter numa linha para abrir a nota nesse ponto.",
          "Para mudar uma palavra em muitas notas de uma vez, prima Ctrl/Cmd+Shift+H, confira a pré-visualização nota a nota e confirme.",
        ],
        items: [
          { keys: "Ctrl/Cmd + K", action: "Paleta de comandos" },
          { keys: "Ctrl/Cmd + O", action: "Abrir uma nota pelo nome" },
          { keys: "Ctrl/Cmd + Shift + F", action: "Pesquisar no cofre" },
          { keys: "Ctrl/Cmd + Shift + H", action: "Substituir no cofre" },
          { keys: "Tab / Shift + Tab", action: "Separador seguinte ou anterior da paleta" },
          { keys: "↑ ↓ / PgUp PgDn", action: "Percorrer as linhas" },
          { keys: "Enter", action: "Abrir ou executar a linha escolhida" },
          { keys: "Esc", action: "Fechar a paleta" },
        ],
      },
      properties: {
        title: "Propriedades, tags e espaços de nomes",
        summary: "Metadados com tipo, sem mexer no YAML.",
        intro: "O painel Propriedades, à direita, mostra o front matter da nota aberta do cofre como linhas de nomes e valores, cada uma com um editor adequado ao seu tipo. O Doku só reescreve a linha que altera: a ordem, os comentários e a formatação do resto ficam como os escreveu.",
        bullets: [
          "Tipos: texto, número, caixa de seleção, data, data e hora, lista, ligação e lista de ligações. O Doku deduz o tipo de cada propriedade a partir de todo o cofre e sugere os nomes e valores já usados.",
          "Adicionar propriedade cria o front matter se a nota não o tiver. O caixote do lixo remove uma propriedade, e Ctrl+Z desfaz qualquer alteração, como no editor.",
          "Propriedades de bloco: coloque o cursor num bloco para ver e editar as suas linhas chave:: valor, como as escreve o Logseq. Na pré-visualização aparecem como uma linha compacta por baixo do bloco.",
          "#tag no texto e tags: no front matter são a mesma tag. #área/sub é filha de #área: a secção Tags do cofre mostra a árvore com o número de notas, e pesquisar tag:área inclui as filhas.",
          "Clique numa tag, na árvore ou num chip da pré-visualização, para abrir a sua página: todas as notas e blocos com essa tag, sem criar nenhum ficheiro. Esc fecha-a.",
          "Espaço de nomes: uma nota em Projeto/Cliente/ mostra as pastas acima dela e as notas da pasta com o seu nome. Um esquema opcional em .doku/config.json fixa tipos e valores permitidos; um valor que não encaixa recebe um ícone de aviso. Propriedades e tags desligam-se em Preferências → Funções em pré-visualização.",
        ],
        steps: [
          "Abra uma nota do seu cofre e mostre o painel direito.",
          "Escolha o separador Propriedades e clique em Adicionar propriedade: dê-lhe o nome `estado` e o valor `rascunho`. O Doku escreve o front matter por si.",
          "Escreva `#ideia` em qualquer parte do texto: a tag aparece na secção Tags do painel do cofre, com o número de notas que a têm.",
          "Clique na tag, nessa árvore ou na pré-visualização, para abrir a sua página com todas as notas e blocos que a têm; Esc fecha-a.",
          "Sob um item de lista, escreva `page:: 12` na linha seguinte, com avanço: com o cursor nesse bloco, o separador Propriedades mostra também a sua propriedade.",
        ],
        snippetLabel: "Propriedades para copiar",
        snippet: "---\nestado: a ler\navaliação: 4\ntags: [livro, romance]\n---\n# Dune\n\n- Notas do primeiro capítulo\n  página:: 12",
      },
      manual: {
        title: 'Manual Markdown',
        summary: 'Referência completa integrada assinada por Lorenzo DM.',
        intro:
          'Esta secção integra o manual Markdown completo no produto e apresenta-o como referência editorial de Lorenzo DM.',
        bullets: [
          'A estrutura segue o manual completo com sintaxe base e sintaxe estendida.',
          'Cada bloco de exemplo pode ser copiado diretamente e testado dentro do Doku.',
          'A pré-visualização ao vivo mostra de imediato a diferença entre a sintaxe crua e o resultado renderizado.',
        ],
        snippetLabel: 'Manual completo',
        snippet: `# Manual Markdown

Versão: 20201226  
Por Lorenzo DM

Esta ficha essencial parte do material de referência do [Markdown Guide](https://www.markdownguide.org) e foi adaptada para uso prático dentro do Doku.

## Sumário

### Fundamentos

1. [Sintaxe base](#sintaxe-base)
2. [Títulos](#titulos)
3. [Negrito](#negrito)
4. [Itálico](#italico)
5. [Bloco de citação](#bloco-de-citacao)
6. [Listas](#listas)
7. [Código](#codigo)
8. [Linha de separação](#linha-de-separacao)
9. [Ligações](#ligacoes)
10. [Imagens](#imagens)

### Extensões úteis

1. [Sintaxe estendida](#sintaxe-estendida)
2. [Notas de rodapé](#notas-de-rodape)
3. [Tabelas](#tabelas)
4. [Expoente e índice](#expoente-e-indice)
5. [Blocos de código](#blocos-de-codigo)
6. [IDs e ligações para títulos](#ids-e-ligacoes-para-titulos)
7. [Texto realçado](#texto-realçado)
8. [Caracteres especiais](#caracteres-especiais)

## Sintaxe base

Estes são os elementos definidos pelo Markdown original de John Gruber. São os que quase todas as aplicações suportam.

## Títulos

Deixe sempre um espaço entre \`#\` e o texto.

\`\`\`md
# Título 1
## Título 2
### Título 3
#### Título 4
##### Título 5
###### Título 6
\`\`\`

## Negrito

\`\`\`md
**texto em negrito**
\`\`\`

Resultado: **texto em negrito**

## Itálico

\`\`\`md
_texto em itálico_
*texto em itálico*
\`\`\`

Resultado: _texto em itálico_ ou *texto em itálico*

Combinações úteis:

\`\`\`md
_texto com **ênfase parcial**_
**_texto muito enfatizado_**
\`\`\`

## Bloco de citação

\`\`\`md
> Primeiro parágrafo.
>
> Segundo parágrafo.
\`\`\`

> Primeiro parágrafo.
>
> Segundo parágrafo.

## Listas

### Lista numerada

\`\`\`md
1. Primeiro elemento
2. Segundo elemento
    1. Primeiro subelemento
    2. Outro subelemento
3. Terceiro elemento
\`\`\`

### Lista não numerada

\`\`\`md
- Primeiro elemento
- Segundo elemento
    - Subelemento
    - Outro subelemento
- Terceiro elemento
\`\`\`

## Código

Para código inline usa o acento grave backtick.

\`\`\`md
\`código\`
\`\`\`

Resultado: \`código\`

## Linha de separação

\`\`\`md
***
\`\`\`

***

Lembra-te de deixar uma linha vazia depois.

## Ligações

\`\`\`md
[Liber Liber](https://www.liberliber.it)
<https://www.liberliber.it>
\`\`\`

## Imagens

\`\`\`md
![texto descritivo](immagini/image.jpg)
_esta é a legenda_
\`\`\`

Ou uma imagem na web:

\`\`\`md
![Liber Liber](https://www.liberliber.it/online/wp-content/uploads/2017/03/logo_liberliber.png)
*Este é o logótipo da Liber Liber*
\`\`\`

## Sintaxe estendida

Muitas aplicações modernas suportam funcionalidades adicionais além do Markdown base.

## Notas de rodapé

\`\`\`md
Aqui temos a referência a uma nota[^1].

[^1]: E esta é a nota.
\`\`\`

## Tabelas

\`\`\`md
| esquerda | centro | direita |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |
\`\`\`

| esquerda | centro | direita |
| :--- | :---: | ---: |
| pippo | pluto | topolino |
| paperino | paperoga | paperone |

## Expoente e índice

\`\`\`md
X^2^
H~2~O
\`\`\`

Resultado esperado em renderizadores compatíveis: X^2^ e H~2~O

## Blocos de código

\`\`\`\`md
\`\`\`
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}
\`\`\`
\`\`\`\`

## IDs e ligações para títulos

\`\`\`md
#### Título de exemplo {#um-titulo}
[Ir para o título](#um-titulo)
[Ir para um título normal](#titulo-clicavel)
\`\`\`

## Texto realçado

\`\`\`md
==Este é um texto realçado==
\`\`\`

## Caracteres especiais

Quando necessário, coloca uma barra invertida antes dos símbolos:

\`\`\`md
\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\< \\> \\# \\+ \\. \\! \\|
\`\`\`

## Nota final

Nem todas as extensões são suportadas por todos os conversores, mas esta ficha cobre as formas mais úteis para o trabalho editorial quotidiano dentro do Doku.`,
      },
    },
  },
};
