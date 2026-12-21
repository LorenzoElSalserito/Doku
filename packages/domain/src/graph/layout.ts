/**
 * Force-directed layout of the note graph (PRD V2.13; PLAN K9.1).
 *
 * Owns: node positions. Nodes push each other away (Barnes–Hut quadtree,
 * O(n log n) a step), links pull their ends together, a weak pull keeps
 * loose parts near the middle; steps shrink as the layout cools.
 * Deterministic: the same graph always gets the same picture (nodes start
 * on a sunflower spiral, no randomness), so a test can check it and a
 * reopened graph does not jump.
 * Does not: draw, or run off the main thread (the renderer calls it from a
 * worker).
 */

export interface LayoutOptions {
  /** Steps; fewer on big graphs by default (see `layoutSteps`). */
  iterations?: number;
  /** Distance two linked nodes settle at. */
  spacing?: number;
}

/** Barnes–Hut accuracy, squared: a cell narrower than 1.2 × its distance counts as one body. */
const THETA2 = 1.2 * 1.2;
const MAX_DEPTH = 32;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Default steps for `count` nodes: enough to settle, within the time budget. */
export function layoutSteps(count: number): number {
  if (count <= 500) return 300;
  if (count <= 2000) return 150;
  return 60;
}

/** A quadtree over the current positions, rebuilt every step, in flat arrays. */
class QuadTree {
  private capacity: number;
  private size = 0;
  x0: Float64Array;
  y0: Float64Array;
  width: Float64Array;
  mass: Float64Array;
  sumX: Float64Array;
  sumY: Float64Array;
  /** Body held by a leaf; -1 when empty or split. */
  body: Int32Array;
  /** First of four children; -1 for a leaf. */
  child: Int32Array;
  /** Centre of mass of each cell, set by `build`. */
  comX: Float64Array;
  comY: Float64Array;

  constructor(bodies: number) {
    this.capacity = Math.max(16, bodies * 4);
    this.x0 = new Float64Array(this.capacity);
    this.y0 = new Float64Array(this.capacity);
    this.width = new Float64Array(this.capacity);
    this.mass = new Float64Array(this.capacity);
    this.sumX = new Float64Array(this.capacity);
    this.sumY = new Float64Array(this.capacity);
    this.body = new Int32Array(this.capacity);
    this.child = new Int32Array(this.capacity);
    this.comX = new Float64Array(this.capacity);
    this.comY = new Float64Array(this.capacity);
  }

  private grow(): void {
    const next = this.capacity * 2;
    const copy = <T extends Float64Array | Int32Array>(array: T): T => {
      const larger = new (array.constructor as new (length: number) => T)(next);
      larger.set(array);
      return larger;
    };
    this.x0 = copy(this.x0);
    this.y0 = copy(this.y0);
    this.width = copy(this.width);
    this.mass = copy(this.mass);
    this.sumX = copy(this.sumX);
    this.sumY = copy(this.sumY);
    this.body = copy(this.body);
    this.child = copy(this.child);
    this.comX = copy(this.comX);
    this.comY = copy(this.comY);
    this.capacity = next;
  }

  private cell(x0: number, y0: number, width: number): number {
    if (this.size === this.capacity) this.grow();
    const index = this.size++;
    this.x0[index] = x0;
    this.y0[index] = y0;
    this.width[index] = width;
    this.mass[index] = 0;
    this.sumX[index] = 0;
    this.sumY[index] = 0;
    this.body[index] = -1;
    this.child[index] = -1;
    return index;
  }

  private split(node: number): void {
    const half = this.width[node]! / 2;
    const first = this.cell(this.x0[node]!, this.y0[node]!, half);
    this.cell(this.x0[node]! + half, this.y0[node]!, half);
    this.cell(this.x0[node]!, this.y0[node]! + half, half);
    this.cell(this.x0[node]! + half, this.y0[node]! + half, half);
    this.child[node] = first;
  }

  private quadrant(node: number, x: number, y: number): number {
    const half = this.width[node]! / 2;
    const right = x >= this.x0[node]! + half ? 1 : 0;
    const below = y >= this.y0[node]! + half ? 2 : 0;
    return this.child[node]! + right + below;
  }

  build(xs: Float64Array, ys: Float64Array, count: number): void {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < count; i += 1) {
      minX = Math.min(minX, xs[i]!);
      maxX = Math.max(maxX, xs[i]!);
      minY = Math.min(minY, ys[i]!);
      maxY = Math.max(maxY, ys[i]!);
    }
    this.size = 0;
    const width = Math.max(maxX - minX, maxY - minY, 1) * 1.0001;
    this.cell(minX, minY, width);
    for (let i = 0; i < count; i += 1) this.insert(i, xs[i]!, ys[i]!);
    for (let node = 0; node < this.size; node += 1) {
      const mass = this.mass[node]!;
      if (mass === 0) continue;
      this.comX[node] = this.sumX[node]! / mass;
      this.comY[node] = this.sumY[node]! / mass;
    }
  }

  private insert(body: number, x: number, y: number): void {
    let node = 0;
    for (let depth = 0; ; depth += 1) {
      const empty = this.mass[node] === 0;
      this.mass[node]! += 1;
      this.sumX[node]! += x;
      this.sumY[node]! += y;
      if (this.child[node] === -1) {
        if (empty) {
          this.body[node] = body;
          return;
        }
        // Too deep (bodies on the same spot): the leaf keeps them all as one mass.
        if (depth >= MAX_DEPTH) return;
        const held = this.body[node]!;
        this.body[node] = -1;
        this.split(node);
        if (held >= 0) {
          const heldX = this.sumX[node]! - x;
          const heldY = this.sumY[node]! - y;
          const target = this.quadrant(node, heldX, heldY);
          this.mass[target] = 1;
          this.sumX[target] = heldX;
          this.sumY[target] = heldY;
          this.body[target] = held;
        }
      }
      node = this.quadrant(node, x, y);
    }
  }

  /** Adds to `force` the push on body `i` at (x, y) from every other body. */
  repel(i: number, x: number, y: number, strength: number, force: Float64Array, stack: Int32Array): void {
    let top = 0;
    stack[top++] = 0;
    let fx = 0;
    let fy = 0;
    const { mass: masses, body, comX, comY, child, width: widths } = this;
    while (top > 0) {
      const node = stack[--top]!;
      const mass = masses[node]!;
      if (mass === 0 || body[node] === i) continue;
      let dx = x - comX[node]!;
      let dy = y - comY[node]!;
      let d2 = dx * dx + dy * dy;
      const leaf = child[node] === -1;
      const width = widths[node]!;
      if (leaf || width * width < THETA2 * d2) {
        if (d2 < 1e-6) {
          // Same spot: a fixed nudge by index keeps them from sticking together.
          dx = Math.cos(i) * 0.01;
          dy = Math.sin(i) * 0.01;
          d2 = 1e-4;
        }
        const push = (strength * mass) / d2;
        fx += dx * push;
        fy += dy * push;
      } else {
        const first = child[node]!;
        stack[top++] = first;
        stack[top++] = first + 1;
        stack[top++] = first + 2;
        stack[top++] = first + 3;
      }
    }
    force[2 * i]! += fx;
    force[2 * i + 1]! += fy;
  }
}

/**
 * Positions for `count` nodes joined by `edges` (pairs of node indexes), as
 * `[x0, y0, x1, y1, …]`, centred on 0. Edges to unknown indexes or loops are
 * ignored.
 */
export function forceLayout(
  count: number,
  edges: ArrayLike<number>,
  options: LayoutOptions = {},
): Float64Array {
  const positions = new Float64Array(count * 2);
  if (count === 0) return positions;
  const spacing = options.spacing ?? 40;
  const iterations = Math.max(0, Math.floor(options.iterations ?? layoutSteps(count)));
  const xs = new Float64Array(count);
  const ys = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const radius = spacing * Math.sqrt(i + 0.5);
    xs[i] = radius * Math.cos(i * GOLDEN_ANGLE);
    ys[i] = radius * Math.sin(i * GOLDEN_ANGLE);
  }

  const pairs: number[] = [];
  for (let e = 0; e + 1 < edges.length; e += 2) {
    const a = edges[e]!;
    const b = edges[e + 1]!;
    if (a !== b && a >= 0 && b >= 0 && a < count && b < count) pairs.push(a, b);
  }
  const degree = new Float64Array(count);
  for (const index of pairs) degree[index]! += 1;

  const tree = new QuadTree(count);
  const force = new Float64Array(count * 2);
  const stack = new Int32Array(MAX_DEPTH * 4 + 8);
  const repulsion = spacing * spacing;
  // Strong enough that notes without links settle at the rim of the drawing
  // instead of drifting far from it (which would shrink everything on fit).
  const gravity = 0.8;
  const start = spacing * Math.sqrt(count) * 0.5;

  for (let step = 0; step < iterations; step += 1) {
    const temperature = Math.max(spacing * 0.05, start * (1 - step / iterations));
    force.fill(0);
    tree.build(xs, ys, count);
    for (let i = 0; i < count; i += 1) tree.repel(i, xs[i]!, ys[i]!, repulsion, force, stack);
    for (let p = 0; p < pairs.length; p += 2) {
      const a = pairs[p]!;
      const b = pairs[p + 1]!;
      const dx = xs[b]! - xs[a]!;
      const dy = ys[b]! - ys[a]!;
      const distance = Math.sqrt(dx * dx + dy * dy) || 0.01;
      // Hubs move less: the pull is shared by every link of a node.
      const pull = distance / spacing;
      const ax = (dx * pull) / Math.max(1, degree[a]!);
      const ay = (dy * pull) / Math.max(1, degree[a]!);
      const bx = (dx * pull) / Math.max(1, degree[b]!);
      const by = (dy * pull) / Math.max(1, degree[b]!);
      force[2 * a]! += ax;
      force[2 * a + 1]! += ay;
      force[2 * b]! -= bx;
      force[2 * b + 1]! -= by;
    }
    for (let i = 0; i < count; i += 1) {
      const fx = force[2 * i]! - xs[i]! * gravity;
      const fy = force[2 * i + 1]! - ys[i]! * gravity;
      const length = Math.sqrt(fx * fx + fy * fy);
      if (length === 0) continue;
      const move = Math.min(length, temperature) / length;
      xs[i]! += fx * move;
      ys[i]! += fy * move;
    }
  }

  let cx = 0;
  let cy = 0;
  for (let i = 0; i < count; i += 1) {
    cx += xs[i]!;
    cy += ys[i]!;
  }
  cx /= count;
  cy /= count;
  for (let i = 0; i < count; i += 1) {
    positions[2 * i] = xs[i]! - cx;
    positions[2 * i + 1] = ys[i]! - cy;
  }
  return positions;
}
