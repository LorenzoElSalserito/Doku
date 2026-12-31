// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from './Button.js';
import { useConfirm } from './ConfirmDialog.js';
import { IconButton } from './IconButton.js';
import { Menu, type MenuEntry } from './Menu.js';
import { Popover } from './Popover.js';
import { ListRow } from './ListRow.js';
import { ProgressBar } from './ProgressBar.js';
import { RailSection } from './Rail.js';
import { Switch } from './Switch.js';
import { Toolbar } from './Toolbar.js';
import { usePopover } from './usePopover.js';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  });
});

function entries(onSelect: (key: string) => void): MenuEntry[] {
  return [
    { kind: 'item', key: 'new', label: 'New', onSelect: () => onSelect('new') },
    { kind: 'separator', key: 'sep' },
    { kind: 'heading', key: 'head', label: 'Recent' },
    { kind: 'item', key: 'a', label: 'A.md', meta: 'notes/A.md', onSelect: () => onSelect('a') },
    { kind: 'item', key: 'b', label: 'B.md', onSelect: () => onSelect('b') },
  ];
}

describe('Menu', () => {
  it('opens from the keyboard, cycles with the arrows and runs the chosen item', () => {
    const onSelect = vi.fn();
    render(<Menu label="File" trigger="File" entries={entries(onSelect)} />);
    const trigger = screen.getByRole('button', { name: 'File' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const items = screen.getAllByRole('menuitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(items[0]!, { key: 'ArrowUp' });
    expect(screen.getAllByRole('menuitem')[2]).toHaveFocus();
    fireEvent.keyDown(screen.getAllByRole('menuitem')[2]!, { key: 'Home' });
    expect(screen.getAllByRole('menuitem')[0]).toHaveFocus();

    fireEvent.click(screen.getByRole('menuitem', { name: /A\.md/ }));
    expect(onSelect).toHaveBeenCalledWith('a');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('says whether an item that switches something is on', () => {
    const item = { kind: 'item' as const, key: 'outline', label: 'Outline', onSelect: vi.fn() };
    render(<Menu label="More" trigger="More" entries={[{ ...item, checked: true }, { ...item, key: 'plain', label: 'Export' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('menuitemcheckbox', { name: 'Outline' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitem', { name: 'Export' })).not.toHaveAttribute('aria-checked');
  });

  it('closes on Escape and gives focus back to the trigger', () => {
    render(<Menu label="More" trigger={<span>…</span>} iconOnly entries={entries(vi.fn())} />);
    const trigger = screen.getByRole('button', { name: 'More' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.getByRole('menu', { name: 'More' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
  });
});

describe('Popover', () => {
  function Harness() {
    const popover = usePopover();
    return (
      <div>
        <div ref={popover.containerRef}>
          <button ref={popover.triggerRef} type="button" onClick={popover.toggle}>
            Colours
          </button>
          <Popover controller={popover} label="Content colours">
            <input aria-label="Link" />
          </Popover>
        </div>
        <button type="button">Outside</button>
      </div>
    );
  }

  it('closes on a press outside, but not on a press inside', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Colours' }));
    fireEvent.pointerDown(screen.getByRole('textbox', { name: 'Link' }));
    expect(screen.getByRole('dialog', { name: 'Content colours' })).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Toolbar', () => {
  it('keeps a single tab stop and moves it with the arrows, skipping disabled buttons', () => {
    render(
      <Toolbar label="Format">
        <button type="button">Bold</button>
        <button type="button" disabled>
          Italic
        </button>
        <button type="button">Link</button>
      </Toolbar>,
    );
    const bold = screen.getByRole('button', { name: 'Bold' });
    const link = screen.getByRole('button', { name: 'Link' });
    expect(screen.getByRole('toolbar', { name: 'Format' })).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    );
    expect(bold.tabIndex).toBe(0);
    expect(link.tabIndex).toBe(-1);

    bold.focus();
    fireEvent.keyDown(bold, { key: 'ArrowRight' });
    expect(link).toHaveFocus();
    expect(link.tabIndex).toBe(0);
    expect(bold.tabIndex).toBe(-1);

    fireEvent.keyDown(link, { key: 'ArrowRight' });
    expect(bold).toHaveFocus();
  });
});

describe('IconButton tooltip', () => {
  it('names the control, exposes the shortcut and shows the bubble after the hover delay', () => {
    vi.useFakeTimers();
    render(
      <IconButton label="Save" shortcut="Mod+S">
        <svg />
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S');
    expect(button).not.toHaveAttribute('title');

    fireEvent.pointerEnter(button);
    expect(document.querySelector('.doku-tooltip')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    const bubble = document.querySelector('.doku-tooltip');
    expect(bubble).toHaveTextContent('SaveCtrl+S');
    expect(bubble).toHaveAttribute('aria-hidden', 'true');

    fireEvent.pointerLeave(button);
    expect(document.querySelector('.doku-tooltip')).toBeNull();
  });
});

describe('Switch, ProgressBar, Button', () => {
  it('exposes switch state, progress values and the busy button', () => {
    const onClick = vi.fn();
    render(
      <>
        <label>
          Vault
          <Switch checked readOnly />
        </label>
        <ProgressBar value={3} max={12} valueText="3 of 12" label="Indexing" />
        <Button variant="danger" loading onClick={onClick}>
          Delete
        </Button>
      </>,
    );
    expect(screen.getByRole('switch', { name: 'Vault' })).toBeChecked();
    const progress = screen.getByRole('progressbar', { name: 'Indexing' });
    expect(progress).toHaveAttribute('aria-valuenow', '3');
    expect(progress).toHaveAttribute('aria-valuetext', '3 of 12');

    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveClass('doku-button--danger');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('useConfirm', () => {
  function Harness({ onAnswer }: { onAnswer: (value: boolean) => void }) {
    const [confirm, element] = useConfirm();
    const [asked, setAsked] = useState(0);
    return (
      <>
        <button
          type="button"
          onClick={async () => {
            setAsked((value) => value + 1);
            onAnswer(
              await confirm({
                title: 'Close without saving?',
                message: 'Changes will be lost.',
                confirmLabel: 'Close',
                cancelLabel: 'Keep editing',
                tone: 'danger',
              }),
            );
          }}
        >
          Ask {asked}
        </button>
        {element}
      </>
    );
  }

  it('resolves true on confirm and false on cancel', async () => {
    const onAnswer = vi.fn();
    render(<Harness onAnswer={onAnswer} />);

    fireEvent.click(screen.getByRole('button', { name: /Ask/ }));
    expect(screen.getByRole('dialog', { name: 'Close without saving?' })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    });
    expect(onAnswer).toHaveBeenLastCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /Ask/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    });
    expect(onAnswer).toHaveBeenLastCalledWith(false);
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });
});

describe('RailSection and ListRow', () => {
  it('is a heading-level disclosure named by its title that remembers its state', () => {
    window.localStorage.clear();
    const { unmount } = render(
      <RailSection id="files" title="Files">
        <ListRow label="A.md" meta="notes" icon="file-earmark-text" current />
      </RailSection>,
    );
    const toggle = screen.getByRole('button', { name: 'Files' });
    expect(toggle.closest('h3')).not.toBeNull();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /A\.md/ })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /A\.md/ })).toBeNull();
    unmount();

    render(
      <RailSection id="files" title="Files">
        <span>tree</span>
      </RailSection>,
    );
    expect(screen.getByRole('button', { name: 'Files' })).toHaveAttribute('aria-expanded', 'false');
  });
});
