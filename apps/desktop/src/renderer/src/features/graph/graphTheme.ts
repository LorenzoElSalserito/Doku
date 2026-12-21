import { useEffect, useState } from 'react';
import { colorGroups, colorKey, nodeRadius, type ColorBy, type GraphModel, type GraphNode } from '@doku/domain';

/** Colours of the graph, read from the theme tokens (`--color-graph-1…8` and the neutral ones). */
export interface GraphTheme {
  palette: string[];
  neutral: string;
  tag: string;
  edge: string;
  match: string;
  center: string;
  label: string;
  surface: string;
  font: string;
}

const PALETTE_SIZE = 8;

function readGraphTheme(): GraphTheme {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    palette: Array.from({ length: PALETTE_SIZE }, (_, index) => token(`--color-graph-${index + 1}`, '#0070a4')),
    neutral: token('--color-text-muted', '#726d68'),
    tag: token('--color-text-secondary', '#5c5753'),
    edge: token('--color-border-strong', '#8a847e'),
    match: token('--color-accent', '#00a3ee'),
    center: token('--color-accent-strong', '#0070a4'),
    label: token('--color-text-primary', '#1a1816'),
    surface: token('--color-surface', '#fdfbf7'),
    font: token('--font-sans', 'sans-serif'),
  };
}

function sameTheme(a: GraphTheme, b: GraphTheme): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * The current theme's graph colours. The theme provider writes `data-theme`
 * and the custom colours on `<html>` in an effect that runs after ours, so
 * the tokens are read again whenever those attributes change.
 */
export function useGraphTheme(): GraphTheme {
  const [theme, setTheme] = useState(readGraphTheme);
  useEffect(() => {
    const refresh = () =>
      setTheme((current) => {
        const next = readGraphTheme();
        return sameTheme(current, next) ? current : next;
      });
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

/** How each node is drawn: colour and radius. */
export interface NodeLook {
  color: string;
  radius: number;
}

/** Colour by folder or tag (the most common ones get the palette, the rest neutral) and size by backlinks. */
export function nodeLooks(model: GraphModel, by: ColorBy, theme: GraphTheme): Map<string, NodeLook> {
  const groups = colorGroups(model, by, theme.palette.length);
  const colorOf = (node: GraphNode) => {
    const key = colorKey(node, by);
    const slot = key === null ? undefined : groups.get(key);
    if (slot !== undefined) return theme.palette[slot]!;
    return node.kind === 'tag' ? theme.tag : theme.neutral;
  };
  return new Map(model.nodes.map((node) => [node.id, { color: colorOf(node), radius: nodeRadius(node.backlinks) }]));
}
