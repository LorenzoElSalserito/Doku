import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { COMMAND_DEFINITIONS, type FeatureFlagId } from '@doku/application';
import { Button, Dialog, Icon, Input, type BootstrapIconName } from '@doku/ui';
import { MarkdownPreview, type PreviewQueries } from '../workspace/MarkdownPreview.js';
import { countText } from '../../i18n/countText.js';
import { useI18n } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';

type GuideSectionId =
  | 'quickStart'
  | 'uiTour'
  | 'markdown'
  | 'visualBlocks'
  | 'exportPdf'
  | 'typography'
  | 'workspace'
  | 'notes'
  | 'search'
  | 'properties'
  | 'outline'
  | 'journal'
  | 'queries'
  | 'templates'
  | 'graph'
  | 'cards'
  | 'canvas'
  | 'pdf'
  | 'history'
  | 'scripts'
  | 'importExport'
  | 'assistants'
  | 'shortcuts'
  | 'manual';

interface GuideDialogProps {
  open: boolean;
  onClose: () => void;
  /** Query blocks of the open vault: the examples of the queries section run on it. */
  liveQueries?: PreviewQueries;
  /** Switches features on from the guide; without it the guide only says where they are. */
  onTurnOn?: (flags: FeatureFlagId[]) => void;
}

interface GuideSection {
  id: GuideSectionId;
  icon: BootstrapIconName;
  title: string;
  summary: string;
  intro: string;
  bullets: string[];
  /** The tutorial: numbered steps to start using the feature. */
  steps?: string[];
  snippetLabel?: string;
  snippet?: string;
  shortcuts?: { keys: string; action: string }[];
  /** The other commands with a shortcut (shortcuts section, with the palette on). */
  commands?: { keys: string; action: string }[];
}

/** `flag`: the section explains a v2 feature and shows only while it is on. */
type SectionFlag =
  | 'vault'
  | 'search'
  | 'properties'
  | 'outline'
  | 'journal'
  | 'queries'
  | 'templates'
  | 'graph'
  | 'cards'
  | 'canvas'
  | 'pdf'
  | 'history'
  | 'scripts'
  | 'import';

const SECTION_ORDER: ReadonlyArray<{
  id: GuideSectionId;
  icon: BootstrapIconName;
  flag?: SectionFlag;
}> = [
  { id: 'quickStart', icon: 'lightning-charge' },
  { id: 'uiTour', icon: 'layout-sidebar' },
  { id: 'markdown', icon: 'markdown' },
  { id: 'visualBlocks', icon: 'diagram-3' },
  { id: 'exportPdf', icon: 'file-earmark-pdf' },
  { id: 'typography', icon: 'fonts' },
  { id: 'workspace', icon: 'folder2-open' },
  { id: 'notes', icon: 'journals', flag: 'vault' },
  { id: 'search', icon: 'search', flag: 'search' },
  { id: 'properties', icon: 'card-list', flag: 'properties' },
  { id: 'outline', icon: 'list-nested', flag: 'outline' },
  { id: 'journal', icon: 'calendar3', flag: 'journal' },
  { id: 'queries', icon: 'funnel', flag: 'queries' },
  { id: 'templates', icon: 'file-earmark-ruled', flag: 'templates' },
  { id: 'graph', icon: 'diagram-3', flag: 'graph' },
  { id: 'cards', icon: 'stack', flag: 'cards' },
  { id: 'canvas', icon: 'easel2', flag: 'canvas' },
  { id: 'pdf', icon: 'file-earmark-pdf', flag: 'pdf' },
  { id: 'history', icon: 'clock-history', flag: 'history' },
  { id: 'scripts', icon: 'braces', flag: 'scripts' },
  { id: 'importExport', icon: 'box-arrow-up-right', flag: 'import' },
  { id: 'assistants', icon: 'robot' },
  { id: 'shortcuts', icon: 'keyboard' },
  { id: 'manual', icon: 'book' },
];

const SESSION_STORAGE_KEY = 'doku.guide.active-section';

/** Sections whose snippet is code, not Markdown: shown without the live preview. */
const CODE_SNIPPETS: ReadonlySet<GuideSectionId> = new Set(['scripts', 'templates']);

export function GuideDialog({ open, onClose, liveQueries, onTurnOn }: GuideDialogProps) {
  const { dict, language } = useI18n();
  const commandsHeadingId = useId();
  const stepsHeadingId = useId();
  const offHeadingId = useId();
  const vaultOn = useFeatureFlag('vault');
  const searchOn = useFeatureFlag('search');
  const propertiesOn = useFeatureFlag('properties');
  const outlineOn = useFeatureFlag('outline');
  const journalOn = useFeatureFlag('journal');
  const queriesOn = useFeatureFlag('queries');
  const templatesOn = useFeatureFlag('templates');
  const graphOn = useFeatureFlag('graph');
  const cardsOn = useFeatureFlag('cards');
  const canvasOn = useFeatureFlag('canvas');
  const pdfOn = useFeatureFlag('pdf');
  const historyOn = useFeatureFlag('history');
  const scriptsOn = useFeatureFlag('scripts');
  const importOn = useFeatureFlag('import');
  const [query, setQuery] = useState('');
  const [copiedSection, setCopiedSection] = useState<GuideSectionId | null>(null);
  const articlePreviewRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);
  const manualOutlineRef = useRef<Array<HTMLButtonElement | null>>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  /** The section just turned on: its title takes the focus once it shows. */
  const turnedOnRef = useRef<GuideSectionId | null>(null);
  const sectionNavRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeSectionId, setActiveSectionId] = useState<GuideSectionId>(() => {
    if (typeof window === 'undefined') {
      return 'quickStart';
    }
    const stored = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    return isGuideSectionId(stored) ? stored : 'quickStart';
  });

  const flagOn = useMemo<Record<SectionFlag, boolean>>(
    () => ({
      vault: vaultOn,
      search: searchOn,
      properties: propertiesOn,
      outline: outlineOn,
      journal: journalOn,
      queries: queriesOn,
      templates: templatesOn,
      graph: graphOn,
      cards: cardsOn,
      canvas: canvasOn,
      pdf: pdfOn,
      history: historyOn,
      scripts: scriptsOn,
      import: importOn,
    }),
    [
      vaultOn,
      searchOn,
      propertiesOn,
      outlineOn,
      journalOn,
      queriesOn,
      templatesOn,
      graphOn,
      cardsOn,
      canvasOn,
      pdfOn,
      historyOn,
      scriptsOn,
      importOn,
    ],
  );

  const sections = useMemo<GuideSection[]>(
    () =>
      SECTION_ORDER.filter(
        ({ id, flag }) =>
          (!flag || flagOn[flag]) &&
          // Shown with the same rule as its section in Preferences.
          (id !== 'assistants' || (vaultOn && window.doku?.assistants !== undefined)),
      ).map(({ id, icon }) => {
        const copy = dict.guideCenter.sections[id];
        return {
          id,
          icon,
          title: copy.title,
          summary: copy.summary,
          intro: copy.intro,
          bullets: copy.bullets,
          steps: 'steps' in copy ? copy.steps : undefined,
          snippetLabel: 'snippetLabel' in copy ? copy.snippetLabel : undefined,
          snippet: 'snippet' in copy ? copy.snippet : undefined,
          shortcuts: 'items' in copy ? copy.items : undefined,
          commands:
            id === 'shortcuts' && searchOn && 'items' in copy
              ? commandShortcuts(copy.items, dict.commands.labels, {
                  vault: vaultOn,
                  journal: journalOn,
                })
              : undefined,
        };
      }),
    [dict.commands.labels, dict.guideCenter.sections, flagOn, searchOn, vaultOn, journalOn],
  );

  /** Features that are off: the quick start says how to turn each one on. */
  const offFeatures = useMemo(
    () =>
      SECTION_ORDER.flatMap(({ id, icon, flag }) =>
        flag && !flagOn[flag]
          ? [{ id, icon, title: dict.guideCenter.sections[id].title, summary: dict.guideCenter.sections[id].summary, flags: flagsToTurnOn(flag) }]
          : [],
      ),
    [dict.guideCenter.sections, flagOn],
  );

  const filteredSections = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return sections;
    }
    return sections.filter((section) =>
      [
        section.title,
        section.summary,
        section.intro,
        ...section.bullets,
        ...(section.steps ?? []),
        section.snippet ?? '',
        ...(section.shortcuts ?? []).flatMap((item) => [item.keys, item.action]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query, sections]);

  const activeSection =
    filteredSections.find((section) => section.id === activeSectionId) ??
    filteredSections[0] ??
    null;
  useEffect(() => {
    if (activeSection && activeSection.id === turnedOnRef.current) {
      turnedOnRef.current = null;
      titleRef.current?.focus();
    }
  }, [activeSection]);
  const manualOutline = useMemo(
    () => (activeSection?.id === 'manual' ? extractManualOutline(activeSection.snippet ?? '') : []),
    [activeSection],
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, activeSectionId);
  }, [activeSectionId]);

  useEffect(() => {
    if (!copiedSection) {
      return;
    }
    const timeoutId = window.setTimeout(() => setCopiedSection(null), 1800);
    return () => window.clearTimeout(timeoutId);
  }, [copiedSection]);

  useEffect(() => {
    if (!open) {
      return;
    }
    // The dialog stays mounted between openings: each one starts unfiltered.
    setQuery('');
    const timeoutId = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timeoutId);
  }, [open]);

  // A new section always starts at its top.
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [activeSection?.id]);

  const handleCopySnippet = async (section: GuideSection) => {
    if (!section.snippet) {
      return;
    }
    await navigator.clipboard.writeText(section.snippet);
    setCopiedSection(section.id);
  };

  const handleManualOutlineKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === 'Home') {
      event.preventDefault();
      manualOutlineRef.current[0]?.focus();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      manualOutlineRef.current[manualOutline.length - 1]?.focus();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      manualOutlineRef.current[(index + 1) % manualOutline.length]?.focus();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      manualOutlineRef.current[(index - 1 + manualOutline.length) % manualOutline.length]?.focus();
    }
  };

  const handleJumpToHeading = (headingId: string) => {
    const heading = articlePreviewRef.current?.querySelector<HTMLElement>(
      `#${CSS.escape(headingId)}`,
    );
    if (!heading) {
      return;
    }
    heading.scrollIntoView({ block: 'start', behavior: 'smooth' });
    heading.focus({ preventScroll: true });
  };

  const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowDown' || filteredSections.length === 0) {
      return;
    }
    event.preventDefault();
    sectionNavRefs.current[0]?.focus();
  };

  const handleSectionNavKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'Home') {
      event.preventDefault();
      sectionNavRefs.current[0]?.focus();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      sectionNavRefs.current[filteredSections.length - 1]?.focus();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      sectionNavRefs.current[(index + 1) % filteredSections.length]?.focus();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      sectionNavRefs.current[
        (index - 1 + filteredSections.length) % filteredSections.length
      ]?.focus();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      searchInputRef.current?.focus();
    }
  };

  const renderCopyButton = (section: GuideSection) => (
    <Button
      variant={copiedSection === section.id ? 'secondary' : 'ghost'}
      size="sm"
      className="guide-center__copy"
      onClick={() => void handleCopySnippet(section)}
    >
      <Icon name={copiedSection === section.id ? 'clipboard-check' : 'clipboard'} size={14} />
      <span>{copiedSection === section.id ? dict.guideCenter.copied : dict.guideCenter.copy}</span>
    </Button>
  );

  const renderShortcutTable = (
    items: { keys: string; action: string }[],
    className: string,
    labelledBy?: string,
  ) => (
    <table className={className} aria-labelledby={labelledBy}>
      <thead>
        <tr>
          <th scope="col">{dict.guideCenter.shortcutKeysHeader}</th>
          <th scope="col">{dict.guideCenter.shortcutActionHeader}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.keys}>
            <td>{renderKeys(item.keys)}</td>
            <td>{item.action}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={dict.guideCenter.title}
      subtitle={dict.guideCenter.subtitle}
      className="doku-dialog--guide"
      footer={
        <Button variant="primary" onClick={onClose}>
          {dict.guideCenter.close}
        </Button>
      }
    >
      <div className="guide-center">
        <aside className="guide-center__sidebar">
          <label className="guide-center__search" htmlFor="guide-center-search">
            <span className="guide-center__search-label">{dict.guideCenter.searchLabel}</span>
            <span className="guide-center__search-field">
              <Icon name="search" size={14} className="guide-center__search-icon" />
              <Input
                id="guide-center-search"
                ref={searchInputRef}
                data-dialog-autofocus
                aria-label={dict.guideCenter.searchLabel}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={dict.guideCenter.searchPlaceholder}
                onKeyDown={handleSearchKeyDown}
              />
            </span>
            <span className="guide-center__search-count" aria-live="polite">
              {countText(dict.guideCenter.resultsCountOne, dict.guideCenter.resultsCount, filteredSections.length, language)}
            </span>
          </label>

          <nav className="guide-center__nav" aria-label={dict.guideCenter.navLabel}>
            {filteredSections.length === 0 ? (
              <p className="guide-center__empty">{dict.guideCenter.noResults}</p>
            ) : (
              filteredSections.map((section, index) => (
                <button
                  key={section.id}
                  ref={(node) => {
                    sectionNavRefs.current[index] = node;
                  }}
                  type="button"
                  className={
                    section.id === activeSection?.id
                      ? 'guide-center__nav-item guide-center__nav-item--active'
                      : 'guide-center__nav-item'
                  }
                  aria-current={section.id === activeSection?.id ? 'true' : undefined}
                  onClick={() => setActiveSectionId(section.id)}
                  onKeyDown={(event) => handleSectionNavKeyDown(event, index)}
                >
                  <span className="guide-center__nav-icon" aria-hidden="true">
                    <Icon name={section.icon} size={16} />
                  </span>
                  <span className="guide-center__nav-copy">
                    <span className="guide-center__nav-title">{section.title}</span>
                    <span className="guide-center__nav-summary">{section.summary}</span>
                  </span>
                </button>
              ))
            )}
          </nav>
        </aside>

        <section
          ref={contentRef}
          className="guide-center__content"
          aria-live="polite"
          data-section={activeSection?.id}
        >
          {activeSection ? (
            <>
              <header className="guide-center__content-header">
                <span className="guide-center__content-icon" aria-hidden="true">
                  <Icon name={activeSection.icon} size={22} />
                </span>
                <div className="guide-center__content-heading">
                  <span className="guide-center__eyebrow">{activeSection.summary}</span>
                  <h3 ref={titleRef} tabIndex={-1} className="guide-center__title">
                    {activeSection.title}
                  </h3>
                  <p className="guide-center__intro">{activeSection.intro}</p>
                </div>
              </header>

              {activeSection.steps?.length ? (
                <section className="guide-center__steps" aria-labelledby={stepsHeadingId}>
                  <h4 id={stepsHeadingId} className="guide-center__subhead">
                    {dict.guideCenter.stepsTitle}
                  </h4>
                  <ol className="guide-center__steps-list">
                    {activeSection.steps.map((step) => (
                      <li key={step}>
                        <span>{renderInlineCode(step)}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              <ul className="guide-center__list">
                {activeSection.bullets.map((bullet) => (
                  <li key={bullet}>
                    <Icon name="check2" size={14} className="guide-center__list-icon" />
                    <span>{renderInlineCode(bullet)}</span>
                  </li>
                ))}
              </ul>

              {activeSection.id === 'quickStart' && offFeatures.length > 0 ? (
                <section className="guide-center__panel guide-center__off" aria-labelledby={offHeadingId}>
                  <h4 id={offHeadingId} className="guide-center__panel-title">
                    {dict.guideCenter.offTitle}
                  </h4>
                  <p className="guide-center__off-body">{dict.guideCenter.offBody}</p>
                  <ul className="guide-center__off-list">
                    {offFeatures.map((feature) => (
                      <li key={feature.id} className="guide-center__off-item">
                        <span className="guide-center__nav-icon" aria-hidden="true">
                          <Icon name={feature.icon} size={16} />
                        </span>
                        <span className="guide-center__off-copy">
                          <span className="guide-center__off-name">{feature.title}</span>
                          <span className="guide-center__off-summary">{feature.summary}</span>
                        </span>
                        {onTurnOn ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label={dict.guideCenter.turnOnLabel.replace('{{name}}', feature.title)}
                            onClick={() => {
                              onTurnOn(feature.flags);
                              turnedOnRef.current = feature.id;
                              setActiveSectionId(feature.id);
                            }}
                          >
                            {dict.guideCenter.turnOn}
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {activeSection.shortcuts
                ? renderShortcutTable(activeSection.shortcuts, 'guide-center__shortcuts')
                : null}

              {activeSection.commands?.length ? (
                <>
                  <h4 id={commandsHeadingId} className="guide-center__subhead">
                    {dict.guideCenter.commandShortcutsTitle}
                  </h4>
                  {renderShortcutTable(
                    activeSection.commands,
                    'guide-center__commands',
                    commandsHeadingId,
                  )}
                </>
              ) : null}

              {activeSection.snippet ? (
                activeSection.id === 'manual' ? (
                  <div className="guide-center__article-layout">
                    {manualOutline.length > 0 ? (
                      <aside className="guide-center__panel guide-center__article-index">
                        <div className="guide-center__panel-head">
                          <div>
                            <span className="guide-center__panel-eyebrow">
                              {dict.guideCenter.outlineTitle}
                            </span>
                            <h4 className="guide-center__panel-title">{activeSection.title}</h4>
                          </div>
                        </div>
                        <p className="guide-center__article-index-body">
                          {dict.guideCenter.outlineBody}
                        </p>
                        <nav
                          className="guide-center__article-nav"
                          aria-label={dict.guideCenter.outlineTitle}
                        >
                          {manualOutline.map((item, index) => (
                            <button
                              key={item.id}
                              ref={(node) => {
                                manualOutlineRef.current[index] = node;
                              }}
                              type="button"
                              className={`guide-center__article-link guide-center__article-link--level-${item.level}`}
                              onClick={() => handleJumpToHeading(item.id)}
                              onKeyDown={(event) => handleManualOutlineKeyDown(event, index)}
                            >
                              {item.title}
                            </button>
                          ))}
                        </nav>
                      </aside>
                    ) : null}

                    <section className="guide-center__panel guide-center__panel--article">
                      <div className="guide-center__panel-head">
                        <div>
                          <span className="guide-center__panel-eyebrow">
                            {activeSection.snippetLabel}
                          </span>
                          <h4 className="guide-center__panel-title">{activeSection.title}</h4>
                        </div>
                        {renderCopyButton(activeSection)}
                      </div>
                      <div ref={articlePreviewRef} className="guide-center__article-preview">
                        <MarkdownPreview
                          content={activeSection.snippet}
                          emptyLabel={dict.workspace.previewEmpty}
                          visualLabels={dict.workspace.visualBlocks}
                        />
                      </div>
                    </section>
                  </div>
                ) : (
                  <div
                    className={`guide-center__snippet-grid${CODE_SNIPPETS.has(activeSection.id) ? ' guide-center__snippet-grid--code' : ''}`}
                  >
                    <section className="guide-center__panel">
                      <div className="guide-center__panel-head">
                        <div>
                          <span className="guide-center__panel-eyebrow">
                            {activeSection.snippetLabel}
                          </span>
                          <h4 className="guide-center__panel-title">{activeSection.title}</h4>
                        </div>
                        {renderCopyButton(activeSection)}
                      </div>
                      <pre className="guide-center__snippet">
                        <code>{activeSection.snippet}</code>
                      </pre>
                    </section>

                    {CODE_SNIPPETS.has(activeSection.id) ? null : (
                      <section className="guide-center__panel guide-center__panel--preview">
                        <span className="guide-center__panel-eyebrow">
                          {dict.guideCenter.livePreview}
                        </span>
                        {activeSection.id === 'queries' && !liveQueries ? (
                          <p className="guide-center__preview-note">
                            {dict.guideCenter.liveQueriesNeedVault}
                          </p>
                        ) : null}
                        <div className="guide-center__preview-frame">
                          <MarkdownPreview
                            content={activeSection.snippet}
                            emptyLabel={dict.workspace.previewEmpty}
                            visualLabels={dict.workspace.visualBlocks}
                            queries={activeSection.id === 'queries' ? liveQueries : undefined}
                          />
                        </div>
                      </section>
                    )}
                  </div>
                )
              ) : null}
            </>
          ) : (
            <p className="guide-center__empty">{dict.guideCenter.noResults}</p>
          )}
        </section>
      </div>
    </Dialog>
  );
}

function isGuideSectionId(value: string | null): value is GuideSectionId {
  return SECTION_ORDER.some((section) => section.id === value);
}

/** Renders `code` spans inside guide copy as inline code. */
function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g).filter(Boolean);
  return parts.map((part, index) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code key={index} className="guide-center__inline-code">
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

/** The flags a guide section needs: every feature works inside a vault, with its links. */
function flagsToTurnOn(flag: SectionFlag): FeatureFlagId[] {
  return flag === 'vault' ? ['vault', 'links'] : [flag, 'vault', 'links'];
}

/** Commands the journal feature brings (their keys do nothing with it off). */
const JOURNAL_COMMANDS = new Set(['vault.today', 'insert.cycleTask']);

/** `Mod+Shift+F` written as the guide writes keys: `Ctrl/Cmd + Shift + F`. */
function guideKeys(shortcut: string): string {
  return shortcut
    .split('+')
    .map((key) => (key === 'Mod' ? 'Ctrl/Cmd' : key))
    .join(' + ');
}

/**
 * Every command with a shortcut that `items` does not list already, read from the command
 * registry with the palette's words, so the guide never lists a key the app lacks.
 */
function commandShortcuts(
  items: ReadonlyArray<{ keys: string; action: string }>,
  labels: Readonly<Record<string, string>>,
  on: { vault: boolean; journal: boolean },
): Array<{ keys: string; action: string }> {
  const listed = new Set(items.map((item) => item.keys.replace(/\s+/g, '')));
  return COMMAND_DEFINITIONS.flatMap((definition) => {
    const shortcut = 'shortcut' in definition ? definition.shortcut : undefined;
    const label = labels[definition.id];
    if (!shortcut || !label) return [];
    // A key whose feature is off does nothing: the guide leaves it out.
    if (
      ('requires' in definition && definition.requires === 'vault' && !on.vault) ||
      (JOURNAL_COMMANDS.has(definition.id) && !on.journal)
    )
      return [];
    const keys = guideKeys(shortcut);
    return listed.has(keys.replace(/\s+/g, '')) ? [] : [{ keys, action: label.replace(/…$/, '') }];
  });
}

/** "Ctrl/Cmd + Shift + S" → a row of <kbd> chips. */
function renderKeys(keys: string) {
  const chords = keys.split(' / ');
  return chords.map((chord, chordIndex) => (
    <span key={chord} className="guide-center__chord">
      {chordIndex > 0 ? <span className="guide-center__chord-separator">/</span> : null}
      {chord.split(' + ').map((key, keyIndex) => (
        <span key={`${chord}-${key}`}>
          {keyIndex > 0 ? <span className="guide-center__key-plus">+</span> : null}
          <kbd className="guide-center__key">{key}</kbd>
        </span>
      ))}
    </span>
  ));
}

function extractManualOutline(snippet: string) {
  return snippet
    .split('\n')
    .map((line) => /^(#{2,3})\s+(.*)$/.exec(line.trim()))
    .filter((match): match is RegExpExecArray => Boolean(match))
    .map((match) => ({
      level: match[1].length,
      title: match[2],
      id: slugifyHeading(match[2]),
    }));
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}
