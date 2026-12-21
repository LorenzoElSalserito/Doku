import { describe, expect, it } from 'vitest';
import { forceLayout, layoutSteps } from './layout';

/** A tree of `count` nodes plus one extra link for every other node, always the same. */
function vaultLike(count: number): number[] {
  const edges: number[] = [];
  let seed = 1;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 1; i < count; i += 1) {
    edges.push(i, Math.floor(next() * i));
    if (next() < 0.5) edges.push(i, Math.floor(next() * count));
  }
  return edges;
}

const distance = (p: Float64Array, a: number, b: number) => Math.hypot(p[2 * a]! - p[2 * b]!, p[2 * a + 1]! - p[2 * b + 1]!);

describe('forceLayout', () => {
  it('places nothing for an empty graph and a lone node at the middle', () => {
    expect(forceLayout(0, []).length).toBe(0);
    expect([...forceLayout(1, [])]).toEqual([0, 0]);
  });

  it('gives the same picture for the same graph', () => {
    const edges = vaultLike(120);
    expect(forceLayout(120, edges)).toEqual(forceLayout(120, edges));
  });

  it('keeps linked notes closer than unlinked ones, and nodes apart', () => {
    // Two clusters of five, joined by one link.
    const edges = [0, 1, 0, 2, 0, 3, 0, 4, 1, 2, 5, 6, 5, 7, 5, 8, 5, 9, 6, 7, 4, 9];
    const p = forceLayout(10, edges);
    const inside = (distance(p, 0, 1) + distance(p, 5, 6)) / 2;
    const across = (distance(p, 1, 7) + distance(p, 2, 8)) / 2;
    expect(inside).toBeLessThan(across);
    for (let a = 0; a < 10; a += 1) for (let b = a + 1; b < 10; b += 1) expect(distance(p, a, b)).toBeGreaterThan(5);
  });

  it('ignores loops and links to nodes that do not exist', () => {
    const p = forceLayout(3, [0, 0, 1, 7, -1, 2, 0, 1]);
    expect([...p].every(Number.isFinite)).toBe(true);
  });

  it('keeps unlinked nodes finite and apart', () => {
    const p = forceLayout(50, [], { iterations: 50 });
    expect([...p].every(Number.isFinite)).toBe(true);
    expect(distance(p, 0, 1)).toBeGreaterThan(1);
  });

  it('fewer steps on bigger graphs', () => {
    expect(layoutSteps(100)).toBeGreaterThan(layoutSteps(5000));
  });

  it('lays out 5 000 notes in under 2 seconds', () => {
    const edges = vaultLike(5000);
    const started = performance.now();
    const p = forceLayout(5000, edges);
    const elapsed = performance.now() - started;
    expect([...p].every(Number.isFinite)).toBe(true);
    expect(elapsed).toBeLessThan(2000);
  });
});
