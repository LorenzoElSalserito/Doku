import { lazy, Suspense, useEffect, type CSSProperties, type HTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { Card } from '@doku/ui';
import type { DocumentSession } from '@doku/application';
import { useDict } from '../../i18n/I18nProvider.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import type { EditorLinkSource } from '../links/monacoLinks.js';
import type { EditorOutlineSource } from '../outline/monacoOutline.js';
import type { EditorSlashSource } from '../outline/monacoSlash.js';
import type { PreviewBlocks } from '../outline/PreviewEmbed.js';
import {
  MarkdownPreview,
  type PreviewCards,
  type PreviewProperties,
  type PreviewQueries,
  type PreviewTasks,
} from './MarkdownPreview.js';
import type { EditorTaskSource } from '../journal/monacoTasks.js';
import type { MonacoEditorHandle } from './MonacoEditor.js';
import { PlainTextEditor } from './PlainTextEditor.js';
import { PreviewZoomBar } from './PreviewZoomBar.js';
import type { ImageDropControls } from './hooks/useImageDrop.js';
import type { PreviewZoomControls } from './hooks/usePreviewZoom.js';
import type { LoadState, ViewMode } from './workspaceTypes.js';
import { logWorkspaceEvent } from './workspaceDocuments.js';
import { ImmersiveEnterIcon, ImmersiveExitIcon } from './WorkspaceIcons.js';

const MonacoEditor = lazy(async () => {
  logWorkspaceEvent('monaco-module-load-started');
  try {
    const module = await import('./MonacoEditor.js');
    logWorkspaceEvent('monaco-module-load-finished');
    return { default: module.MonacoEditor };
  } catch (error: unknown) {
    logWorkspaceEvent('monaco-module-load-failed', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
});

/**
 * The box the preview scrolls in. It listens to the wheel by itself: React's
 * `onWheel` is passive, so it could not keep the browser from scrolling the
 * preview while the split view scrolls it together with the text.
 */
function PreviewScroller({
  scrollRef,
  onWheel,
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, 'onWheel'> & {
  scrollRef: MutableRefObject<HTMLDivElement | null>;
  onWheel: (event: WheelEvent) => void;
}) {
  useEffect(() => {
    const scroller = scrollRef.current;
    scroller?.addEventListener('wheel', onWheel, { passive: false });
    return () => scroller?.removeEventListener('wheel', onWheel);
  }, [onWheel, scrollRef]);
  return <div {...props} ref={scrollRef} className="workspace__preview-scroll" />;
}

interface EditorPanesProps {
  /** Formatting toolbar shown at the top of the card (quick actions). */
  toolbar?: ReactNode;
  /** Note links in the preview (PLAN K2.3); absent when the `links` flag is off. */
  previewLinks?: PreviewLinks;
  /** Note links in the editor (PLAN K2.2). */
  editorLinks?: EditorLinkSource | null;
  /** Outline mode of the open note; null in document mode. */
  editorOutline?: EditorOutlineSource | null;
  /** Shown above the editor (outline breadcrumb and notices). */
  editorBar?: ReactNode;
  /** The editor's `/` and `<` menus; absent to leave them off. */
  editorSlash?: EditorSlashSource | null;
  document: DocumentSession | null;
  loadState: LoadState;
  errorMessage: string | null;
  noticeMessage: string | null;
  viewMode: ViewMode;
  useTextareaEditor: boolean;
  monacoEditorRef: MutableRefObject<MonacoEditorHandle | null>;
  previewScrollRef: MutableRefObject<HTMLDivElement | null>;
  imageDrop: ImageDropControls;
  zoom: PreviewZoomControls;
  contentColorStyle: CSSProperties;
  immersive: boolean;
  onToggleImmersive: () => void;
  onContentChange: (value: string) => void;
  onEditorScrollChange: (state: {
    scrollTop: number;
    scrollHeight: number;
    viewportHeight: number;
  }) => void;
  onPreviewWheel: (event: WheelEvent) => void;
  onMonacoReady: () => void;
  onMonacoError: (error: Error) => void;
  /** 0-based caret line in the editor (Properties pane). */
  onCaretLineChange?: (line: number) => void;
  /** Preview options of the Properties feature (front matter, tags, block properties). */
  previewProperties?: PreviewProperties;
  /** Preview options of the outline feature (embeds, block references, callouts). */
  previewBlocks?: PreviewBlocks;
  /** A view drawn over the editor card (the tag page); the editor stays mounted, inert. */
  overlay?: ReactNode;
  /** Task markers in the editor (Ctrl/Cmd+Enter, colours); absent to leave them off. */
  editorTasks?: EditorTaskSource | null;
  /** Preview options of the journal feature (task checkboxes, markers, dates). */
  previewTasks?: PreviewTasks;
  previewQueries?: PreviewQueries;
  previewCards?: PreviewCards;
  /** Drawn under the preview, not part of the note (tasks due, on today's journal). */
  previewAfter?: ReactNode;
  /** An editor drawn instead of the Markdown panes (the canvas editor of a `.canvas` file). */
  replacement?: ReactNode;
}

/** Central card: loading / error states, the editor pane and the preview pane. */
export function EditorPanes({
  toolbar,
  previewLinks,
  editorLinks,
  editorOutline = null,
  editorBar,
  editorSlash = null,
  document,
  loadState,
  errorMessage,
  noticeMessage,
  viewMode,
  useTextareaEditor,
  monacoEditorRef,
  previewScrollRef,
  imageDrop,
  zoom,
  contentColorStyle,
  immersive,
  onToggleImmersive,
  onContentChange,
  onEditorScrollChange,
  onPreviewWheel,
  onMonacoReady,
  onMonacoError,
  onCaretLineChange,
  previewProperties,
  previewBlocks,
  overlay,
  editorTasks = null,
  previewTasks,
  previewQueries,
  previewCards,
  previewAfter,
  replacement,
}: EditorPanesProps) {
  const dict = useDict();
  const previewContent = document?.content ?? '';
  const { previewZoom, previewInverted } = zoom;

  const renderImmersiveToggle = () => (
    <button
      type="button"
      className="workspace__immersive-toggle"
      aria-pressed={immersive}
      title={immersive ? dict.workspace.immersive.exit : dict.workspace.immersive.enter}
      aria-label={immersive ? dict.workspace.immersive.exit : dict.workspace.immersive.enter}
      onClick={onToggleImmersive}
    >
      {immersive ? <ImmersiveExitIcon /> : <ImmersiveEnterIcon />}
    </button>
  );

  return (
    <main className="workspace__editor" id="workspace-editor" tabIndex={-1}>
      <Card
        elevated
        className="workspace__editor-card"
        ref={(node) => {
          if (node) node.inert = Boolean(overlay);
        }}
        aria-hidden={overlay ? true : undefined}
      >
        {loadState === 'loading' ? (
          <div className="workspace__editor-loading">{dict.workspace.editorLoading}</div>
        ) : loadState === 'missing' || loadState === 'error' ? (
          <div className="workspace__editor-error" role="alert">
            <h2 className="workspace__editor-title">{dict.workspace.editorErrorTitle}</h2>
            <p className="workspace__editor-body">
              {errorMessage ?? dict.workspace.editorErrorBody}
            </p>
          </div>
        ) : replacement ? (
          <div className="workspace__editor-shell workspace__editor-shell--replaced">
            {noticeMessage ? <div className="workspace__editor-notice" role="status">{noticeMessage}</div> : null}
            {replacement}
          </div>
        ) : (
          <div className={`workspace__editor-shell workspace__editor-shell--${viewMode}`}>
            {toolbar}
            {noticeMessage ? <div className="workspace__editor-notice" role="status">{noticeMessage}</div> : null}
            <div className={`workspace__editor-panels workspace__editor-panels--${viewMode}`}>
              {(viewMode === 'write' || viewMode === 'split') && (
                <section
                  className={`workspace__editor-pane workspace__editor-pane--write${
                    imageDrop.editorDropActive ? ' workspace__editor-pane--drop-active' : ''
                  }`}
                  onDragEnter={imageDrop.handleEditorDragEnter}
                  onDragOver={imageDrop.handleEditorDragOver}
                  onDragLeave={imageDrop.handleEditorDragLeave}
                  onDrop={imageDrop.handleEditorDrop}
                >
                  {imageDrop.editorDropActive ? (
                    <div className="workspace__editor-dropzone">
                      <span className="workspace__editor-dropzone-eyebrow">
                        {dict.workspace.imageDropzoneEyebrow}
                      </span>
                      <strong className="workspace__editor-dropzone-title">
                        {dict.workspace.imageDropzoneTitle}
                      </strong>
                    </div>
                  ) : null}
                  {editorBar}
                  {useTextareaEditor ? (
                    <PlainTextEditor
                      ref={monacoEditorRef}
                      value={document?.content ?? ''}
                      onChange={onContentChange}
                      onScrollChange={onEditorScrollChange}
                      onCaretLineChange={onCaretLineChange}
                    />
                  ) : (
                    <Suspense
                      fallback={
                        <div className="workspace__editor-loading">
                          {dict.workspace.editorLoading}
                        </div>
                      }
                    >
                      <MonacoEditor
                        ref={monacoEditorRef}
                        value={document?.content ?? ''}
                        documentKey={document?.id ?? null}
                        onChange={onContentChange}
                        onScrollChange={onEditorScrollChange}
                        onReady={onMonacoReady}
                        onError={onMonacoError}
                        links={editorLinks}
                        outline={editorOutline}
                        slash={editorSlash}
                        tasks={editorTasks}
                        onCaretLineChange={onCaretLineChange}
                      />
                    </Suspense>
                  )}
                  {viewMode === 'write' ? renderImmersiveToggle() : null}
                </section>
              )}

              {(viewMode === 'preview' || viewMode === 'split') && (
                <section
                  className={`workspace__editor-pane workspace__editor-pane--preview${
                    viewMode === 'preview' ? ' workspace__editor-pane--preview-page' : ''
                  }${
                    viewMode === 'preview' && previewInverted
                      ? ' workspace__editor-pane--preview-inverted'
                      : ''
                  }`}
                  data-preview-inverted={viewMode === 'preview' ? previewInverted : undefined}
                  style={contentColorStyle}
                >
                  <PreviewScroller
                    scrollRef={previewScrollRef}
                    onWheel={onPreviewWheel}
                    // In the full preview the scroller is a focusable
                    // region so arrow / page keys reach it natively too.
                    tabIndex={viewMode === 'preview' ? 0 : undefined}
                    role={viewMode === 'preview' ? 'region' : undefined}
                    aria-label={viewMode === 'preview' ? dict.workspace.previewEyebrow : undefined}
                    data-testid="preview-scroll"
                  >
                    <div
                      className="workspace__preview-zoom"
                      style={
                        viewMode === 'preview'
                          ? ({ zoom: previewZoom } as CSSProperties)
                          : undefined
                      }
                    >
                      <MarkdownPreview
                        content={previewContent}
                        sourcePath={document?.path}
                        emptyLabel={dict.workspace.previewEmpty}
                        visualLabels={dict.workspace.visualBlocks}
                        links={previewLinks}
                        properties={previewProperties}
                        blocks={previewBlocks}
                        tasks={previewTasks}
                        queries={previewQueries}
                        cards={previewCards}
                        theme={viewMode === 'preview' ? (previewInverted ? 'dark' : 'light') : undefined}
                      />
                      {previewAfter}
                    </div>
                  </PreviewScroller>
                  {viewMode === 'preview' ? <PreviewZoomBar zoom={zoom} /> : null}
                  {renderImmersiveToggle()}
                </section>
              )}
            </div>
          </div>
        )}
      </Card>
      {overlay}
    </main>
  );
}
