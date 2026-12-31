// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import type { PropertyCatalog } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { createCaretLine } from './caretLine.js';
import { PropertiesPanel } from './PropertiesPanel.js';
import type { NamespaceInfo } from './useNamespace.js';

const NOTE = [
  '---',
  'status: open # keep',
  'done: false',
  'tags: [lavoro, idea]',
  'owner: "[[Ada]]"',
  '---',
  '- Task one',
  '  due:: 2026-12-01',
  '- Second',
].join('\n');

const CATALOG: PropertyCatalog = {
  keys: [{ id: 'priority', key: 'priority', type: 'number', count: 2, values: [] }],
  schema: [{ id: 'status', key: 'status', type: 'text', values: ['open', 'closed'] }],
  schemaProblems: [{ code: 'unknown-type', key: 'weight', type: 'kg' }],
};

function setup(overrides: Partial<Parameters<typeof PropertiesPanel>[0]> = {}) {
  const onChange = vi.fn();
  const onOpenTag = vi.fn();
  const onOpenLink = vi.fn();
  const onOpenNote = vi.fn();
  const caret = createCaretLine();
  render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <PropertiesPanel
          content={NOTE}
          caret={caret}
          catalog={CATALOG}
          noteTitles={['Ada', 'Grace']}
          onChange={onChange}
          onOpenTag={onOpenTag}
          onOpenLink={onOpenLink}
          onOpenNote={onOpenNote}
          namespace={null}
          {...overrides}
        />
      </ThemeProvider>
    </I18nProvider>,
  );
  return { onChange, onOpenTag, onOpenLink, onOpenNote, caret };
}

const row = (key: string) => document.querySelector<HTMLElement>(`[data-property="${key}"]`)!;

describe('PropertiesPanel', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('lists the front matter with an editor per type', () => {
    setup();
    expect(screen.getByRole('combobox', { name: 'status' })).toHaveProperty('value', 'open');
    expect(screen.getByRole('switch', { name: 'done' })).toHaveProperty('checked', false);
    expect(within(row('tags')).getByRole('button', { name: '#lavoro' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'owner' })).toHaveProperty('value', 'Ada');
    expect(screen.getByText(/unknown type, “kg”/)).toBeTruthy();
  });

  it('writes one changed value and keeps the rest of the text', () => {
    const { onChange } = setup();
    const input = screen.getByRole('combobox', { name: 'status' });
    fireEvent.change(input, { target: { value: 'closed' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('status: open # keep', 'status: closed # keep'));
    fireEvent.click(screen.getByRole('switch', { name: 'done' }));
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('done: false', 'done: true'));
  });

  it('edits list chips and opens tags and links', () => {
    const { onChange, onOpenTag, onOpenLink } = setup();
    fireEvent.click(within(row('tags')).getByRole('button', { name: 'Remove idea' }));
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('tags: [lavoro, idea]', 'tags: [lavoro]'));
    const add = within(row('tags')).getByRole('textbox', { name: 'Add a value to tags' });
    fireEvent.change(add, { target: { value: '#urgente' } });
    fireEvent.keyDown(add, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('tags: [lavoro, idea]', 'tags: [lavoro, idea, urgente]'));
    fireEvent.click(within(row('tags')).getByRole('button', { name: '#lavoro' }));
    expect(onOpenTag).toHaveBeenCalledWith('lavoro');
    fireEvent.click(within(row('owner')).getByRole('button', { name: 'Open Ada' }));
    expect(onOpenLink).toHaveBeenCalledWith('Ada');
  });

  it('Escape gives back the value a field had, and writes nothing', () => {
    const { onChange } = setup();
    const status = screen.getByRole('combobox', { name: 'status' });
    status.focus();
    fireEvent.change(status, { target: { value: 'half typ' } });
    fireEvent.keyDown(status, { key: 'Escape' });
    expect(status).toHaveProperty('value', 'open');

    const add = within(row('tags')).getByRole('textbox', { name: 'Add a value to tags' });
    add.focus();
    fireEvent.change(add, { target: { value: 'urg' } });
    fireEvent.keyDown(add, { key: 'Escape' });
    expect(add).toHaveProperty('value', '');
    expect(document.activeElement).toBe(document.body);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('flags a value outside the schema with a text tooltip', () => {
    setup({ content: NOTE.replace('status: open', 'status: blocked') });
    expect(within(row('status')).getByRole('img', { name: 'Not an allowed value. Allowed: open, closed.' })).toBeTruthy();
  });

  it('adds and removes a property', () => {
    const { onChange } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add property' }));
    const name = screen.getByRole('combobox', { name: 'Property name' });
    fireEvent.change(name, { target: { value: 'Status' } });
    fireEvent.submit(name.closest('form')!);
    expect(screen.getByRole('alert').textContent).toBe('“Status” is already there.');
    fireEvent.change(name, { target: { value: 'priority' } });
    fireEvent.submit(name.closest('form')!);
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('owner: "[[Ada]]"\n', 'owner: "[[Ada]]"\npriority:\n'));
    fireEvent.click(within(row('done')).getByRole('button', { name: 'Remove done' }));
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('done: false\n', ''));
  });

  it('shows and edits the properties of the block at the caret', () => {
    const { onChange, caret } = setup();
    expect(screen.getByText('Put the caret in a block to see its properties.')).toBeTruthy();
    act(() => caret.set(7));
    expect(screen.getByText('Task one')).toBeTruthy();
    const due = screen.getByLabelText('due');
    expect(due).toHaveProperty('value', '2026-12-01');
    fireEvent.change(due, { target: { value: '2026-12-24' } });
    expect(onChange).toHaveBeenLastCalledWith(NOTE.replace('due:: 2026-12-01', 'due:: 2026-12-24'));
    act(() => caret.set(8));
    expect(screen.getByText('This block has no properties.')).toBeTruthy();
  });

  it('shows the namespace with links to existing parents and children', () => {
    const namespace: NamespaceInfo = {
      title: 'Nota',
      crumbs: [
        { label: 'Progetto', folder: 'Progetto', notePath: 'Progetto.md', exists: true },
        { label: 'Cliente', folder: 'Progetto/Cliente', notePath: 'Progetto/Cliente.md', exists: false },
      ],
      children: [{ path: 'Progetto/Cliente/Nota/Figlia.md', title: 'Figlia', relative: 'Figlia' }],
    };
    const { onOpenNote } = setup({ namespace });
    const nav = screen.getByRole('navigation', { name: 'Where this note sits' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Progetto' }));
    expect(onOpenNote).toHaveBeenCalledWith('Progetto.md');
    expect(within(nav).queryByRole('button', { name: 'Cliente' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Figlia/ }));
    expect(onOpenNote).toHaveBeenLastCalledWith('Progetto/Cliente/Nota/Figlia.md');
  });

  it('asks for a note when nothing is open, and does not offer adding to an unclosed front matter', () => {
    setup({ content: null });
    expect(screen.getByText('Open a note to see its properties.')).toBeTruthy();
    cleanup();
    setup({ content: '---\na: 1\nbody' });
    expect(screen.getAllByRole('note').map((node) => node.textContent).join(' ')).toContain('never closes');
    expect(screen.queryByRole('button', { name: 'Add property' })).toBeNull();
  });
});
