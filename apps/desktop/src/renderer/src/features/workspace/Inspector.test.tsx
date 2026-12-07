// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Inspector, type InspectorPane } from './Inspector.js';

const DOCUMENT: InspectorPane = { id: 'document', label: 'Document', icon: 'file-earmark-text', content: <p>Words 35</p> };
const REFERENCES: InspectorPane = { id: 'references', label: 'References', icon: 'link-45deg', content: <p>No links</p> };

describe('Inspector', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it('shows a single pane directly, without a tab strip', () => {
    render(<Inspector label="Inspector" panes={[DOCUMENT]} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByText('Words 35')).toBeInTheDocument();
  });

  it('switches panes with the arrow keys and remembers the choice', () => {
    const { unmount } = render(<Inspector label="Inspector" panes={[DOCUMENT, REFERENCES]} />);
    const tablist = screen.getByRole('tablist', { name: 'Inspector' });
    const documentTab = screen.getByRole('tab', { name: 'Document' });
    expect(documentTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Document' })).toHaveTextContent('Words 35');

    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    const referencesTab = screen.getByRole('tab', { name: 'References' });
    expect(referencesTab).toHaveAttribute('aria-selected', 'true');
    expect(referencesTab).toHaveFocus();
    expect(screen.getByText('No links')).toBeInTheDocument();
    unmount();

    render(<Inspector label="Inspector" panes={[DOCUMENT, REFERENCES]} />);
    expect(screen.getByRole('tab', { name: 'References' })).toHaveAttribute('aria-selected', 'true');
  });
});
