import { useContext, useEffect, useMemo, useState } from 'react';
import { Icon, IconButton, Menu, Popover, Toolbar, usePopover } from '@doku/ui';
import { CANVAS_PRESET_COLORS, type AlignMode, type CanvasColor } from '@doku/domain';
import { vaultErrorCodeOf, type NoteSummary } from '@doku/application';
import { useDict } from '../../i18n/I18nProvider.js';
import { IndexReady } from '../vault/indexReady.js';
import { normalizeUrl } from './canvasInteractions.js';

export interface CanvasToolbarProps {
  readOnly: boolean;
  /** Nodes selected (an edge counts for the colour only). */
  selectedNodes: number;
  edgeSelected: boolean;
  /** One text node selected: it can become a note. */
  canMakeNote: boolean;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  /** Vault notes can be added (a vault is open). */
  notes: boolean;
  onAddText: () => void;
  onAddNote: (path: string) => void;
  onAddLink: (url: string) => void;
  /** Two nodes selected: they can be connected. */
  canConnect: boolean;
  onConnect: () => void;
  onGroup: () => void;
  onColor: (color: CanvasColor | undefined) => void;
  onAlign: (mode: AlignMode) => void;
  onMakeNote: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoom: (factor: number) => void;
  onFit: () => void;
  onExport: (format: 'png' | 'svg') => void;
}

/** The canvas toolbar: a pill over the board (DESIGN_BRIEF §9.11). */
export function CanvasToolbar(props: CanvasToolbarProps) {
  const copy = useDict().canvas;
  const { readOnly, selectedNodes, edgeSelected } = props;
  const canEdit = !readOnly;
  const nothingSelected = selectedNodes === 0 && !edgeSelected;
  return (
    <Toolbar label={copy.toolbar} className="canvas-toolbar">
      <IconButton size="sm" label={copy.addText} shortcut="N" disabled={!canEdit} onClick={props.onAddText}>
        <Icon name="card-text" size={16} />
      </IconButton>
      {props.notes ? <NotePicker disabled={!canEdit} onPick={props.onAddNote} /> : null}
      <LinkField disabled={!canEdit} onAdd={props.onAddLink} />
      <span className="canvas-toolbar__separator" aria-hidden="true" />
      <IconButton
        size="sm"
        label={copy.group}
        shortcut="Mod+G"
        disabled={!canEdit || selectedNodes === 0}
        onClick={props.onGroup}
      >
        <Icon name="bounding-box" size={16} />
      </IconButton>
      <IconButton size="sm" label={copy.connectSelected} shortcut="C" disabled={!canEdit || !props.canConnect} onClick={props.onConnect}>
        <Icon name="arrow-right" size={16} />
      </IconButton>
      <ColorPicker disabled={!canEdit || nothingSelected} onPick={props.onColor} />
      {canEdit && selectedNodes >= 2 ? (
        <Menu
          label={copy.align}
          iconOnly
          trigger={<Icon name="align-start" size={16} />}
          entries={(['left', 'center', 'right', 'top', 'middle', 'bottom'] as const).map((mode) => ({
            kind: 'item' as const,
            key: mode,
            label: copy.aligns[mode],
            onSelect: () => props.onAlign(mode),
          }))}
        />
      ) : (
        <IconButton size="sm" label={copy.align} disabled>
          <Icon name="align-start" size={16} />
        </IconButton>
      )}
      <IconButton size="sm" label={copy.toNote} disabled={!canEdit || !props.canMakeNote} onClick={props.onMakeNote}>
        <Icon name="file-earmark-plus" size={16} />
      </IconButton>
      <IconButton
        size="sm"
        label={copy.delete}
        shortcut="Delete"
        disabled={!canEdit || nothingSelected}
        onClick={props.onDelete}
      >
        <Icon name="trash" size={16} />
      </IconButton>
      <span className="canvas-toolbar__separator" aria-hidden="true" />
      <IconButton size="sm" label={copy.undo} shortcut="Mod+Z" disabled={!canEdit || !props.canUndo} onClick={props.onUndo}>
        <Icon name="arrow-counterclockwise" size={16} />
      </IconButton>
      <IconButton size="sm" label={copy.redo} shortcut="Mod+Shift+Z" disabled={!canEdit || !props.canRedo} onClick={props.onRedo}>
        <Icon name="arrow-clockwise" size={16} />
      </IconButton>
      <span className="canvas-toolbar__separator" aria-hidden="true" />
      <IconButton size="sm" label={copy.zoomOut} shortcut="-" onClick={() => props.onZoom(1 / 1.2)}>
        <Icon name="zoom-out" size={16} />
      </IconButton>
      <span className="canvas-toolbar__zoom" aria-live="polite">
        {copy.zoomLevel.replace('{{percent}}', String(Math.round(props.zoom * 100)))}
      </span>
      <IconButton size="sm" label={copy.zoomIn} shortcut="+" onClick={() => props.onZoom(1.2)}>
        <Icon name="zoom-in" size={16} />
      </IconButton>
      <IconButton size="sm" label={copy.fit} shortcut="0" onClick={props.onFit}>
        <Icon name="arrows-fullscreen" size={16} />
      </IconButton>
      <Menu
        label={copy.exportImage}
        iconOnly
        align="end"
        trigger={<Icon name="download" size={16} />}
        entries={[
          { kind: 'item', key: 'png', label: copy.png, icon: 'filetype-png', onSelect: () => props.onExport('png') },
          { kind: 'item', key: 'svg', label: copy.svg, icon: 'filetype-svg', onSelect: () => props.onExport('svg') },
        ]}
      />
    </Toolbar>
  );
}

function ColorPicker({ disabled, onPick }: { disabled: boolean; onPick: (color: CanvasColor | undefined) => void }) {
  const copy = useDict().canvas;
  const popover = usePopover();
  const pick = (color: CanvasColor | undefined) => {
    onPick(color);
    popover.close({ restoreFocus: true });
  };
  return (
    <div className="canvas-toolbar__control" ref={popover.containerRef}>
      <IconButton
        ref={popover.triggerRef}
        size="sm"
        label={copy.color}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={popover.toggle}
      >
        <Icon name="palette" size={16} />
      </IconButton>
      <Popover controller={popover} label={copy.color} className="canvas-colors">
        <button type="button" className="canvas-colors__swatch canvas-colors__swatch--none" aria-label={copy.colors.none} title={copy.colors.none} onClick={() => pick(undefined)} />
        {CANVAS_PRESET_COLORS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="canvas-colors__swatch"
            data-canvas-color={preset}
            aria-label={copy.colors[preset]}
            title={copy.colors[preset]}
            onClick={() => pick(preset)}
          />
        ))}
      </Popover>
    </div>
  );
}

function LinkField({ disabled, onAdd }: { disabled: boolean; onAdd: (url: string) => void }) {
  const copy = useDict().canvas;
  const popover = usePopover();
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    if (!popover.open) {
      setValue('');
      setInvalid(false);
    }
  }, [popover.open]);
  return (
    <div className="canvas-toolbar__control" ref={popover.containerRef}>
      <IconButton
        ref={popover.triggerRef}
        size="sm"
        label={copy.addLink}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={popover.toggle}
      >
        <Icon name="link-45deg" size={16} />
      </IconButton>
      <Popover controller={popover} label={copy.addLink} className="canvas-field">
        <form
          className="canvas-field__form"
          onSubmit={(event) => {
            event.preventDefault();
            const url = normalizeUrl(value);
            if (!url) {
              setInvalid(true);
              return;
            }
            onAdd(url);
            popover.close({ restoreFocus: true });
          }}
        >
          <label className="canvas-field__label">
            {copy.linkPrompt}
            <input
              className="doku-input"
              value={value}
              placeholder="https://"
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${popover.panelId}-error` : undefined}
              onChange={(event) => {
                setValue(event.target.value);
                setInvalid(false);
              }}
            />
          </label>
          {invalid ? (
            <p id={`${popover.panelId}-error`} className="canvas-field__error">
              {copy.linkInvalid}
            </p>
          ) : null}
          <button type="submit" className="doku-button doku-button--primary doku-button--sm">
            {copy.add}
          </button>
        </form>
      </Popover>
    </div>
  );
}

const PICKER_LIMIT = 50;

function NotePicker({ disabled, onPick }: { disabled: boolean; onPick: (path: string) => void }) {
  const dict = useDict();
  const copy = dict.canvas;
  const popover = usePopover();
  const ready = useContext(IndexReady);
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!popover.open) {
      setQuery('');
      return undefined;
    }
    let cancelled = false;
    window.doku.index
      .listNotes({ limit: 5000 })
      .then((list) => {
        if (cancelled) return;
        setNotes(list);
        setProblem(null);
      })
      .catch((error: unknown) => {
        if (!cancelled) setProblem(dict.vault.errors[vaultErrorCodeOf(error)].replace('{{name}}', ''));
      });
    return () => {
      cancelled = true;
    };
  }, [popover.open, ready, dict]);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = (notes ?? []).filter(
      (note) => !needle || note.title.toLowerCase().includes(needle) || note.path.toLowerCase().includes(needle),
    );
    return matching.sort((a, b) => a.title.localeCompare(b.title)).slice(0, PICKER_LIMIT);
  }, [notes, query]);
  return (
    <div className="canvas-toolbar__control" ref={popover.containerRef}>
      <IconButton
        ref={popover.triggerRef}
        size="sm"
        label={copy.addNote}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={popover.toggle}
      >
        <Icon name="file-earmark-text" size={16} />
      </IconButton>
      <Popover controller={popover} label={copy.addNote} className="canvas-picker">
        <input
          className="doku-input"
          value={query}
          placeholder={copy.noteSearch}
          aria-label={copy.noteSearch}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && shown[0]) {
              event.preventDefault();
              onPick(shown[0].path);
              popover.close({ restoreFocus: true });
            }
          }}
        />
        {problem ? (
          <p className="canvas-picker__empty" role="alert">{problem}</p>
        ) : notes === null ? null : shown.length === 0 ? (
          <p className="canvas-picker__empty">{ready ? copy.noNotes : dict.palette.indexing}</p>
        ) : (
          <ul className="canvas-picker__list">
            {shown.map((note) => (
              <li key={note.path}>
                <button
                  type="button"
                  className="canvas-picker__item"
                  title={note.path}
                  onClick={() => {
                    onPick(note.path);
                    popover.close({ restoreFocus: true });
                  }}
                >
                  <span className="canvas-picker__title">{note.title}</span>
                  <span className="canvas-picker__path">{note.path}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Popover>
    </div>
  );
}
