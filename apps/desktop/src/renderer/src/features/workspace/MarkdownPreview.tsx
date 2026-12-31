import MarkdownIt from 'markdown-it';
import markdownItFootnote from 'markdown-it-footnote';
import { Fragment, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { classifyCodeFence } from './visualBlocks/visualBlockParser.js';
import { VisualBlockView } from './visualBlocks/VisualBlockView.js';
import { A4_TABLE_WIDTH_EM, layoutTableColumns } from './tableColumnLayout.js';
import { markdownItMath } from './markdownItMath.js';
import { MathView, mathPlainText } from './MathView.js';
import { markdownItWikilinks } from '../links/markdownItWikilinks.js';
import { isPictureEmbed, noteHrefTarget, type WrittenLink } from '../links/linkSyntax.js';
import { BlockReferencesButton, NoteLink } from '../links/NoteLink.js';
import { writtenLinkLabel } from '../links/linkLabel.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import { markdownItProperties, type PreviewBlockProperty } from '../properties/markdownItProperties.js';
import { PreviewFrontmatter, PropertyValueView, TagChip } from '../properties/PreviewProperties.js';
import {
  parseFrontmatter,
  pictureAlt,
  vaultPathBasename,
  type CalloutType,
  type PlanningKind,
  type Property,
  type TransclusionRef,
} from '@doku/domain';
import { Icon, type BootstrapIconName } from '@doku/ui';
import { markdownItBlocks } from '../outline/markdownItBlocks.js';
import { CANVAS_FENCE, CanvasEmbed, CanvasFigure, isCanvasEmbed } from '../canvas/CanvasEmbed.js';
import { PreviewEmbed, type PreviewBlocks } from '../outline/PreviewEmbed.js';
import { markdownItTasks, type TaskMeta } from '../journal/markdownItTasks.js';
import { DateChip, MarkerChip, PriorityChip, markerNeedsChip } from '../journal/TaskParts.js';
import { markdownItQueries, type QueryTokenMeta } from '../queries/markdownItQueries.js';
import { markdownItCards } from '../cards/markdownItCards.js';
import { toFileUrl } from './fileUrl.js';
import type { Dictionary } from '../../i18n/keys.js';

const CALLOUT_ICONS: Record<CalloutType, BootstrapIconName> = {
  note: 'info-circle',
  tip: 'lightning-charge',
  important: 'exclamation-circle',
  warning: 'exclamation-triangle',
  caution: 'exclamation-triangle',
};

export interface MarkdownPreviewVisualLabels {
  loading: string;
  fallback: string;
  errorTitle: string;
  footnoteBack: string;
}

interface MarkdownPreviewProps {
  content: string;
  emptyLabel: string;
  sourcePath?: string;
  visualLabels?: MarkdownPreviewVisualLabels;
  /** Note links (PLAN K2.3): present when the `links` flag is on and the note is in a vault. */
  links?: PreviewLinks;
  /** Properties feature: front matter as a card, tag chips, block property rows. */
  properties?: PreviewProperties;
  /** Outline feature: embeds, block reference text and callouts. */
  blocks?: PreviewBlocks;
  /** Journal feature: task markers, priorities, dates, and clickable checkboxes. */
  tasks?: PreviewTasks;
  /** Queries feature: query blocks run and drawn in place. */
  queries?: PreviewQueries;
  /** Flashcards feature: cloze deletions and `{{cards …}}` decks. */
  cards?: PreviewCards;
  /** The sheet of the full preview: its own light or dark colours, whatever the app theme. */
  theme?: 'light' | 'dark';
}

/** What the preview needs to draw flashcards. */
export interface PreviewCards {
  /** True on the front of a card in review: cloze deletions are hidden. */
  hideClozes?: boolean;
  /** Accessible name of a hidden cloze. */
  hiddenLabel: string;
  /** Draws a `{{cards …}}` deck (query null for every card); absent where decks are not run (cards in review). */
  render?: (query: string | null) => ReactNode;
}

/** What the preview needs to draw query blocks. */
export interface PreviewQueries {
  render: (meta: QueryTokenMeta) => ReactNode;
}

/** What the preview needs to draw tasks. */
export interface PreviewTasks {
  today: string;
  language: string;
  /** Marks the task at a 0-based source line done or open again; absent for read-only previews (embeds). */
  toggle?: (line: number, done: boolean) => void;
  labels: Dictionary['tasks'];
}

/** What the preview needs to draw properties and tags. */
export interface PreviewProperties {
  /** Opens the tag page; absent outside a vault (chips are drawn, not clickable). */
  openTag?: (tag: string) => void;
  labels: {
    /** Name of the front matter card. */
    properties: string;
    /** Tooltip of a tag chip, with `{{tag}}`. */
    openTag: string;
    yes: string;
    no: string;
  };
}

type Token = ReturnType<MarkdownIt['parse']>[number];
type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];

const DEFAULT_VISUAL_LABELS: MarkdownPreviewVisualLabels = {
  loading: 'Loading visual block…',
  fallback: 'Visual block',
  errorTitle: 'Visual block error',
  footnoteBack: 'Back to the footnote reference',
};

/**
 * The preview parses GitHub-flavoured Markdown with the same feature set the
 * PDF exports get from `pandoc --from=gfm-raw_html-implicit_figures`: tables,
 * task lists, strikethrough, autolinks, footnotes and `$` formulas, no raw HTML. Rendering
 * stays in React so the preview keeps its class names, theme tokens and the
 * live visual blocks (Mermaid, Markmap, charts).
 */
const parsers = new Map<string, MarkdownIt>();

/**
 * The parser for a set of features: v1 Markdown, plus `[[...]]` and `((id))`
 * with note links, plus tags and block properties with the Properties feature,
 * plus embeds and callouts with the outline feature.
 */
function parserFor(
  links: boolean,
  properties: boolean,
  blocks: boolean,
  tasks: boolean,
  queries: boolean,
  cards: boolean,
): MarkdownIt {
  const key = `${links}:${properties}:${blocks}:${tasks}:${queries}:${cards}`;
  let parser = parsers.get(key);
  if (!parser) {
    parser = new MarkdownIt({ html: false, linkify: true, typographer: false, breaks: false }).use(
      // The plugin ships typings for an older @types/markdown-it; the runtime API is the same.
      markdownItFootnote as unknown as Parameters<MarkdownIt['use']>[0],
    );
    parser.use(markdownItMath);
    if (links) parser.use(markdownItWikilinks);
    if (properties) parser.use(markdownItProperties);
    if (blocks) parser.use(markdownItBlocks);
    if (tasks) parser.use(markdownItTasks);
    if (queries) parser.use(markdownItQueries);
    if (cards) parser.use(markdownItCards);
    parser.core.ruler.after('inline', 'doku_task_list', markTaskListItems);
    parsers.set(key, parser);
  }
  return parser;
}

/**
 * Front matter read for the card above the note, and the text the parser
 * sees: the front matter lines left blank, so line numbers do not move.
 */
function splitFrontmatter(content: string): { properties: Property[]; body: string } {
  const front = parseFrontmatter(content);
  if (!front.present) return { properties: [], body: content };
  const lines = content.split('\n');
  for (let index = 0; index < front.bodyStart && index < lines.length; index += 1) lines[index] = '';
  return { properties: front.properties, body: lines.join('\n') };
}

/** Marks `- [ ]` / `- [x]` items the way pandoc does, keeping the box out of the text. */
function markTaskListItems(state: StateCore): void {
  const tokens = state.tokens;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token || token.type !== 'list_item_open') {
      continue;
    }
    const paragraph = tokens[index + 1];
    const inline = tokens[index + 2];
    if (!paragraph || paragraph.type !== 'paragraph_open' || !inline || inline.type !== 'inline') {
      continue;
    }
    const first = inline.children?.[0];
    if (!first || first.type !== 'text') {
      continue;
    }
    const match = /^\[([ xX])\](?:\s+|$)/.exec(first.content);
    if (!match) {
      continue;
    }
    first.content = first.content.slice(match[0].length);
    token.attrSet('data-task', match[1] === ' ' ? 'open' : 'done');
  }
}

export function MarkdownPreview({
  content,
  emptyLabel,
  sourcePath,
  visualLabels,
  links,
  properties,
  blocks,
  tasks,
  queries,
  cards,
  theme,
}: MarkdownPreviewProps) {
  const labels = visualLabels ?? DEFAULT_VISUAL_LABELS;
  const withProperties = Boolean(properties);
  const parser = parserFor(Boolean(links), withProperties, Boolean(blocks), Boolean(tasks), Boolean(queries), Boolean(cards));
  const { front, tree } = useMemo(() => {
    const split = withProperties ? splitFrontmatter(content) : { properties: [], body: content };
    return {
      front: split.properties,
      tree: split.body.trim() ? buildTree(parser.parse(split.body, {})) : null,
    };
  }, [content, parser, withProperties]);

  if (!tree && front.length === 0) {
    return <p className="markdown-preview__empty">{emptyLabel}</p>;
  }

  const context: RenderContext = { sourcePath, visualLabels: labels, links, properties, blocks, tasks, queries, cards, key: 0, queryCount: 0 };
  return (
    <div className="markdown-preview" data-theme={theme}>
      {properties && front.length > 0 ? (
        <PreviewFrontmatter properties={front} links={links} options={properties} />
      ) : null}
      {tree ? renderNodes(tree, context) : null}
    </div>
  );
}

/** A task list item: a real checkbox that writes the file, its marker chip and its text. */
function renderTaskItem(key: string, meta: TaskMeta, children: TreeNode[], context: RenderContext): ReactNode {
  const tasks = context.tasks!;
  const label = (meta.done ? tasks.labels.markOpen : tasks.labels.markDone).replace('{{text}}', meta.text);
  const toggle = tasks.toggle;
  return (
    <li key={key} className="markdown-preview__task" data-task={meta.done ? 'done' : 'open'}>
      {toggle && meta.line !== null ? (
        <input
          type="checkbox"
          className={`doku-task doku-task--input${meta.done ? ' doku-task--checked' : ''}`}
          checked={meta.done}
          aria-label={label}
          onChange={() => toggle(meta.line!, !meta.done)}
        />
      ) : (
        <span className={`doku-task${meta.done ? ' doku-task--checked' : ''}`} aria-hidden="true" />
      )}
      <span className="markdown-preview__task-text">
        {markerNeedsChip(meta.marker, meta.checkbox) ? <MarkerChip marker={meta.marker} labels={tasks.labels} /> : null}
        {renderNodes(children, { ...context, task: meta })}
      </span>
    </li>
  );
}

/** The task `markdownItTasks` put on a list item or paragraph, if any. */
function taskMetaOf(token: Token): TaskMeta | undefined {
  return (token.meta as { task?: TaskMeta } | null)?.task;
}

/* ------------------------------------------------------------------ tree */

interface TreeNode {
  token: Token;
  children: TreeNode[];
}

function buildTree(tokens: Token[]): TreeNode[] {
  const root: TreeNode = { token: { type: 'root', nesting: 0 } as Token, children: [] };
  const stack: TreeNode[] = [root];

  for (const token of tokens) {
    const parent = stack[stack.length - 1]!;
    if (token.nesting === 1) {
      const node: TreeNode = { token, children: [] };
      parent.children.push(node);
      stack.push(node);
    } else if (token.nesting === -1) {
      if (stack.length > 1) {
        stack.pop();
      }
    } else if (token.type === 'inline') {
      parent.children.push({ token, children: buildTree(token.children ?? []) });
    } else {
      parent.children.push({ token, children: [] });
    }
  }

  return root.children;
}

/* ------------------------------------------------------------- rendering */

interface RenderContext {
  sourcePath?: string;
  visualLabels: MarkdownPreviewVisualLabels;
  links?: PreviewLinks;
  properties?: PreviewProperties;
  blocks?: PreviewBlocks;
  tasks?: PreviewTasks;
  /** The task being drawn, for its date chips. */
  task?: TaskMeta;
  queries?: PreviewQueries;
  cards?: PreviewCards;
  key: number;
  /** Query blocks drawn so far: their keys stay the same while the text around them changes. */
  queryCount: number;
}

function nextKey(context: RenderContext, prefix: string): string {
  context.key += 1;
  return `${prefix}-${context.key}`;
}

function MathBlock({ source }: { source: string }) {
  return (
    <div className="markdown-preview__math-block">
      <MathView source={source} display />
    </div>
  );
}

function renderNodes(nodes: TreeNode[], context: RenderContext): ReactNode[] {
  return nodes.map((node) => renderNode(node, context));
}

function renderNode(node: TreeNode, context: RenderContext): ReactNode {
  const { token, children } = node;
  const key = nextKey(context, token.type);

  switch (token.type) {
    case 'inline':
      return <Fragment key={key}>{renderNodes(children, context)}</Fragment>;
    case 'text':
      return <Fragment key={key}>{token.content}</Fragment>;
    case 'softbreak':
      return <Fragment key={key}>{' '}</Fragment>;
    case 'hardbreak':
      return <br key={key} />;
    case 'strong_open':
      return <strong key={key}>{renderNodes(children, context)}</strong>;
    case 'em_open':
      return <em key={key}>{renderNodes(children, context)}</em>;
    case 's_open':
      return <del key={key}>{renderNodes(children, context)}</del>;
    case 'code_inline':
      return (
        <code key={key} className="markdown-preview__inline-code">
          {token.content}
        </code>
      );
    case 'doku_math_inline':
      return <MathView key={key} source={token.content} display={(token.meta as { display: boolean }).display} />;
    case 'doku_math_block':
      return <MathBlock key={key} source={token.content} />;
    case 'doku_tag': {
      const tag = (token.meta as { tag: string }).tag;
      if (!context.properties) return <Fragment key={key}>{token.content}</Fragment>;
      return <TagChip key={key} tag={tag} label={token.content} options={context.properties} />;
    }
    case 'doku_block_props': {
      const rows = (token.meta as { properties: PreviewBlockProperty[] }).properties;
      return (
        <div key={key} className="markdown-preview__block-props">
          {rows.map((row, index) => (
            <span key={index} className="markdown-preview__block-prop">
              <span className="markdown-preview__block-prop-key">{row.key}</span>
              <PropertyValueView propertyKey={row.key} raw={row.raw} links={context.links} options={context.properties} />
            </span>
          ))}
        </div>
      );
    }
    case 'doku_wikilink': {
      const link = token.meta as WrittenLink;
      if (!context.links) return <Fragment key={key}>{`[[${token.content}]]`}</Fragment>;
      if (isPictureEmbed(link.kind, link.target) && context.links.picture) {
        // `![[map.png]]`: the picture, once the index found it; a missing one stays a link.
        const src = context.links.picture(link);
        if (src !== null) return <EmbeddedPicture key={key} link={link} src={src} />;
      }
      const blockText = link.kind === 'blockRef' ? context.blocks?.blockText(link.target) : undefined;
      if (blockText) {
        return (
          <NoteLink key={key} link={link} links={context.links} className="markdown-preview__blockref">
            {blockText}
          </NoteLink>
        );
      }
      const label =
        link.kind === 'blockRef'
          ? `((${link.target}))`
          : writtenLinkLabel(link, context.links.labels.pdfPage);
      return (
        <NoteLink key={key} link={link} links={context.links}>
          {label}
        </NoteLink>
      );
    }
    case 'doku_block_id':
      return context.links?.blockReferences ? (
        <BlockReferencesButton key={key} id={(token.meta as { id: string }).id} references={context.links.blockReferences} />
      ) : null;
    case 'doku_cloze_open': {
      // Only parsed with the cards plugin, which comes with `context.cards`.
      if (context.cards?.hideClozes) {
        return (
          <span key={key} className="markdown-preview__cloze markdown-preview__cloze--hidden">
            <span aria-hidden="true">[…]</span>
            <span className="sr-only">{context.cards.hiddenLabel}</span>
          </span>
        );
      }
      return (
        <mark key={key} className="markdown-preview__cloze">
          {renderNodes(children, context)}
        </mark>
      );
    }
    case 'doku_cards': {
      const { query } = token.meta as { query: string | null };
      return context.cards?.render ? <Fragment key={key}>{context.cards.render(query)}</Fragment> : null;
    }
    case 'doku_priority': {
      if (!context.tasks) return null;
      const { priority } = token.meta as { priority: 'A' | 'B' | 'C' };
      return <PriorityChip key={key} priority={priority} labels={context.tasks.labels} />;
    }
    case 'doku_planning': {
      if (!context.tasks) return null;
      const { kind, date, extra } = token.meta as { kind: PlanningKind; date: string; extra: string };
      return (
        <DateChip
          key={key}
          kind={kind}
          date={date}
          extra={extra}
          today={context.tasks.today}
          open={!context.task?.done}
          language={context.tasks.language}
          labels={context.tasks.labels}
        />
      );
    }
    case 'doku_query': {
      if (!context.queries) return null;
      context.queryCount += 1;
      // Keyed by note too: another note's queries run at once, edits of this one's wait for a pause.
      return (
        <Fragment key={`doku-query-${context.sourcePath ?? ''}-${context.queryCount}`}>
          {context.queries.render(token.meta as QueryTokenMeta)}
        </Fragment>
      );
    }
    case 'doku_embed': {
      const ref = (token.meta as { ref: TransclusionRef }).ref;
      if (!context.blocks) return null;
      if (context.blocks.loadCanvas && isCanvasEmbed(ref)) {
        return (
          <CanvasEmbed
            key={key}
            target={ref.target}
            load={context.blocks.loadCanvas}
            revision={context.blocks.revision}
            openNote={context.blocks.openNote}
            labels={context.blocks.labels}
          />
        );
      }
      return <PreviewEmbed key={key} refSpec={ref} blocks={context.blocks} properties={context.properties} />;
    }
    case 'link_open': {
      const href = token.attrGet('href') ?? '';
      const note = context.links ? noteHrefTarget(href) : null;
      if (note && context.links) {
        const link: WrittenLink = {
          kind: 'markdown',
          target: note.target,
          heading: note.heading,
          blockId: null,
          alias: inlineText(children) || null,
        };
        return (
          <NoteLink key={key} link={link} links={context.links}>
            {renderNodes(children, context)}
          </NoteLink>
        );
      }
      const isHashLink = href.startsWith('#');
      return (
        <a
          key={key}
          className="markdown-preview__link"
          href={href}
          target={isHashLink ? undefined : '_blank'}
          rel={isHashLink ? undefined : 'noreferrer'}
        >
          {renderNodes(children, context)}
        </a>
      );
    }
    case 'image': {
      const alt = inlineText(children);
      return (
        <span key={key} className="markdown-preview__inline-image">
          {renderImage(alt, token.attrGet('src') ?? '', context.sourcePath)}
        </span>
      );
    }
    case 'footnote_ref': {
      const id = footnoteId(token);
      const label = String((token.meta?.id ?? 0) + 1);
      return (
        <sup key={key} className="markdown-preview__footnote-ref">
          <a href={`#fn-${id}`} id={`fnref-${id}${token.meta?.subId ? `-${token.meta.subId}` : ''}`}>
            {label}
          </a>
        </sup>
      );
    }

    case 'heading_open': {
      const level = Number(token.tag.slice(1)) || 1;
      const Tag = token.tag as keyof JSX.IntrinsicElements;
      const text = inlineText(children);
      return (
        <Tag
          key={key}
          id={slugifyHeading(text)}
          className={`markdown-preview__heading markdown-preview__heading--${level}`}
          tabIndex={-1}
        >
          {renderNodes(children, context)}
        </Tag>
      );
    }
    case 'paragraph_open': {
      const paragraphTask = taskMetaOf(token);
      if (paragraphTask && context.tasks) {
        return (
          <p key={key} className="markdown-preview__task-paragraph" data-task={paragraphTask.done ? 'done' : 'open'}>
            <MarkerChip marker={paragraphTask.marker} labels={context.tasks.labels} />
            <span className="markdown-preview__task-text">{renderNodes(children, { ...context, task: paragraphTask })}</span>
          </p>
        );
      }
      const inner = renderNodes(children, context);
      if (token.hidden) {
        // Tight list items: pandoc's `Plain`, no paragraph box.
        return <Fragment key={key}>{inner}</Fragment>;
      }
      const only = children.length === 1 ? children[0] : null;
      const onlyImage = only?.children.length === 1 && only.children[0]?.token.type === 'image';
      if (onlyImage) {
        return (
          <figure key={key} className="markdown-preview__figure">
            {inner}
          </figure>
        );
      }
      return (
        <p key={key} className="markdown-preview__paragraph">
          {inner}
        </p>
      );
    }
    case 'blockquote_open': {
      const callout = token.meta as { callout?: CalloutType; title: string | null } | null;
      if (callout?.callout && context.blocks) {
        const name = context.blocks.labels.callouts[callout.callout];
        return (
          <aside
            key={key}
            className={`markdown-preview__callout markdown-preview__callout--${callout.callout}`}
            aria-label={callout.title ?? name}
          >
            <p className="markdown-preview__callout-title">
              <Icon name={CALLOUT_ICONS[callout.callout]} size={15} />
              <span>{callout.title ?? name}</span>
            </p>
            {renderNodes(children, context)}
          </aside>
        );
      }
      return (
        <blockquote key={key} className="markdown-preview__quote">
          {renderNodes(children, context)}
        </blockquote>
      );
    }
    case 'bullet_list_open':
      return (
        <ul key={key} className="markdown-preview__list">
          {renderNodes(children, context)}
        </ul>
      );
    case 'ordered_list_open': {
      const start = token.attrGet('start');
      return (
        <ol
          key={key}
          className="markdown-preview__list markdown-preview__list--ordered"
          start={start ? Number(start) : undefined}
        >
          {renderNodes(children, context)}
        </ol>
      );
    }
    case 'list_item_open': {
      const task = token.attrGet('data-task');
      const meta = taskMetaOf(token);
      if (meta && context.tasks) return renderTaskItem(key, meta, children, context);
      if (task) {
        return (
          <li key={key} className="markdown-preview__task" data-task={task}>
            <span
              className={`doku-task${task === 'done' ? ' doku-task--checked' : ''}`}
              aria-hidden="true"
            />
            <span className="markdown-preview__task-text">{renderNodes(children, context)}</span>
          </li>
        );
      }
      return <li key={key}>{renderNodes(children, context)}</li>;
    }
    case 'hr':
      return <hr key={key} className="markdown-preview__rule" />;
    case 'fence':
    case 'code_block': {
      const language = token.type === 'fence' ? token.info.trim().split(/\s+/)[0] || null : null;
      const source = token.content.replace(/\n$/, '');
      if (language === 'math' && source.trim() !== '') return <MathBlock key={key} source={source.trim()} />;
      if (language?.toLowerCase() === CANVAS_FENCE) {
        const title = token.info.trim().split(/\s+/)[1];
        return <CanvasFigure key={key} json={source} title={title ? safeDecode(title) : ''} print />;
      }
      const visualBlock = classifyCodeFence({ language, source });
      if (visualBlock) {
        return (
          <div key={key} className={`markdown-preview__visual markdown-preview__visual--${visualBlock.kind}`}>
            <VisualBlockView
              block={visualBlock}
              loadingLabel={context.visualLabels.loading}
              fallbackLabel={context.visualLabels.fallback}
              errorTitle={context.visualLabels.errorTitle}
            />
          </div>
        );
      }
      return (
        <pre key={key} className="markdown-preview__code">
          <code>{source}</code>
        </pre>
      );
    }
    case 'table_open':
      return <TableBlock key={key} node={node} context={context} />;
    case 'thead_open':
      return <thead key={key}>{renderNodes(children, context)}</thead>;
    case 'tbody_open':
      return <tbody key={key}>{renderNodes(children, context)}</tbody>;
    case 'tr_open':
      return <tr key={key}>{renderNodes(children, context)}</tr>;
    case 'th_open':
    case 'td_open': {
      const Tag = token.tag as 'th' | 'td';
      const style = token.attrGet('style');
      const align = style?.includes('center') ? 'center' : style?.includes('right') ? 'right' : undefined;
      return (
        <Tag key={key} style={align ? { textAlign: align } : undefined}>
          {renderNodes(children, context)}
        </Tag>
      );
    }
    case 'footnote_block_open':
      return (
        <section key={key} className="markdown-preview__footnotes">
          <ol>{renderNodes(children, context)}</ol>
        </section>
      );
    case 'footnote_open': {
      const id = footnoteId(token);
      return (
        <li key={key} id={`fn-${id}`}>
          {renderNodes(children, context)}
        </li>
      );
    }
    case 'footnote_anchor': {
      const id = footnoteId(token);
      return (
        <a
          key={key}
          className="markdown-preview__footnote-back"
          href={`#fnref-${id}${token.meta?.subId ? `-${token.meta.subId}` : ''}`}
          aria-label={context.visualLabels.footnoteBack}
        >
          <span aria-hidden="true">↩</span>
        </a>
      );
    }
    case 'html_block':
    case 'html_inline':
      // Raw HTML is disabled: these never appear, but keep the text if they do.
      return <Fragment key={key}>{token.content}</Fragment>;
    default:
      return <Fragment key={key}>{renderNodes(children, context)}</Fragment>;
  }
}

function footnoteId(token: Token): string {
  const id = Number(token.meta?.id ?? 0) + 1;
  return token.meta?.label ? String(token.meta.label) : String(id);
}

function inlineText(nodes: TreeNode[]): string {
  let text = '';
  for (const node of nodes) {
    const { token } = node;
    if (token.type === 'text' || token.type === 'code_inline') {
      text += token.content;
    } else if (token.type === 'doku_math_inline') {
      text += mathPlainText(token.content);
    } else if (token.type === 'softbreak' || token.type === 'hardbreak') {
      text += ' ';
    } else if (token.type === 'image') {
      text += inlineText(node.children);
    } else {
      text += inlineText(node.children);
    }
  }
  return text;
}

/* ---------------------------------------------------------------- tables */

interface TableBlockProps {
  node: TreeNode;
  context: RenderContext;
}

/**
 * Column widths come from the shared layout (see tableColumnLayout.ts): the
 * available width is measured so Split and Preview wrap identically to the
 * exported page, where it is the A4 text column.
 */
function TableBlock({ node, context }: TableBlockProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [availableEm, setAvailableEm] = useState(A4_TABLE_WIDTH_EM);

  const columns = useMemo(() => collectColumns(node), [node]);
  const layout = useMemo(() => layoutTableColumns(columns, availableEm), [columns, availableEm]);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const measure = () => {
      const table = wrap.querySelector('table');
      const fontSize = table ? parseFloat(getComputedStyle(table).fontSize) : 0;
      const width = wrap.clientWidth;
      if (fontSize > 0 && width > 0) {
        const em = width / fontSize;
        setAvailableEm((current) => (Math.abs(current - em) < 0.05 ? current : em));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`markdown-preview__table-wrap markdown-preview__table-wrap--${layout.mode}`}
      data-table-mode={layout.mode}
    >
      <table className={`markdown-preview__table markdown-preview__table--${layout.mode}`}>
        <colgroup>
          {layout.fractions.map((fraction, index) => (
            <col key={`col-${index}`} style={{ width: `${(fraction * 100).toFixed(2)}%` }} />
          ))}
        </colgroup>
        {renderNodes(node.children, context)}
      </table>
    </div>
  );
}

function collectColumns(node: TreeNode): { header: string; cells: string[] }[] {
  const columns: { header: string; cells: string[] }[] = [];
  const visitRows = (section: TreeNode, isHeader: boolean) => {
    for (const row of section.children) {
      if (row.token.type !== 'tr_open') continue;
      row.children.forEach((cell, index) => {
        if (!columns[index]) {
          columns[index] = { header: '', cells: [] };
        }
        const text = inlineText(cell.children);
        if (isHeader) {
          if (text.length > columns[index]!.header.length) columns[index]!.header = text;
        } else {
          columns[index]!.cells.push(text);
        }
      });
    }
  };
  for (const section of node.children) {
    if (section.token.type === 'thead_open') visitRows(section, true);
    if (section.token.type === 'tbody_open') visitRows(section, false);
  }
  return columns;
}

/* ---------------------------------------------------------------- images */

/** `![[map.png]]`, `![[map.png|A map]]` or `![[map.png|300]]` (a width, or `300x200`). */
function EmbeddedPicture({ link, src }: { link: WrittenLink; src: string | undefined }) {
  const alt = pictureAlt(link.alias) || vaultPathBasename(link.target);
  if (src === undefined) return <span className="markdown-preview__image-fallback">{alt}</span>;
  const size = /^(\d+)(?:x(\d+))?$/.exec(link.alias?.trim() ?? '');
  return (
    <img
      className="markdown-preview__image"
      src={src}
      alt={alt}
      loading="lazy"
      {...(size ? { width: Number(size[1]), ...(size[2] ? { height: Number(size[2]) } : {}) } : {})}
    />
  );
}

function renderImage(alt: string, target: string, sourcePath?: string): ReactNode {
  const imageUrl = resolveAssetUrl(target, sourcePath);
  if (!imageUrl) {
    return <span className="markdown-preview__image-fallback">{alt || target}</span>;
  }

  return (
    <img
      className="markdown-preview__image"
      src={imageUrl}
      alt={alt || 'Image'}
      loading="lazy"
    />
  );
}

export function resolveAssetUrl(target: string, sourcePath?: string): string | null {
  if (!target.trim()) {
    return null;
  }

  if (/^(https?:|file:|data:|blob:)/i.test(target)) {
    return target;
  }

  try {
    if (sourcePath) {
      return new URL(target, toFileUrl(sourcePath)).toString();
    }
    return target;
  } catch {
    return null;
  }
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

/** A URI-encoded fence word, or the word as written when it does not decode. */
function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
