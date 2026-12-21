import { forceLayout, type GraphModel } from '@doku/domain';

/** Node positions for `model`, as `[x0, y0, x1, y1, …]` in the order of `model.nodes`. */
export type GraphPositions = Float64Array;

/** Node index pairs of the edges of `model`. */
export function edgeIndexes(model: GraphModel): Int32Array {
  const index = new Map(model.nodes.map((node, position) => [node.id, position]));
  const pairs = new Int32Array(model.edges.length * 2);
  model.edges.forEach((edge, position) => {
    pairs[2 * position] = index.get(edge.source) ?? -1;
    pairs[2 * position + 1] = index.get(edge.target) ?? -1;
  });
  return pairs;
}

interface Job {
  resolve: (positions: GraphPositions) => void;
  /** The same layout on the main thread, if the worker fails. */
  fallback: () => GraphPositions;
}

let worker: Promise<Worker | null> | null = null;
let nextId = 0;
const pending = new Map<number, Job>();

function failWorker(failed: Worker) {
  failed.terminate();
  worker = Promise.resolve(null);
  for (const job of pending.values()) job.resolve(job.fallback());
  pending.clear();
}

function layoutWorker(): Promise<Worker | null> {
  if (typeof Worker === 'undefined') return Promise.resolve(null);
  worker ??= import('./layout.worker?worker')
    .then(({ default: LayoutWorker }) => {
      const created = new LayoutWorker();
      created.onmessage = (event: MessageEvent<{ id: number; positions: GraphPositions }>) => {
        pending.get(event.data.id)?.resolve(event.data.positions);
        pending.delete(event.data.id);
      };
      created.onerror = () => failWorker(created);
      return created;
    })
    .catch(() => null);
  return worker;
}

/**
 * Lays `model` out in a worker (on the main thread where there is none, as
 * in tests, or when the worker fails). Positions of a model replaced
 * meanwhile are simply ignored by the caller.
 */
export async function runLayout(model: GraphModel): Promise<GraphPositions> {
  const fallback = () => forceLayout(model.nodes.length, edgeIndexes(model));
  const target = await layoutWorker();
  if (!target) return fallback();
  const edges = edgeIndexes(model);
  const id = (nextId += 1);
  return new Promise((resolve) => {
    pending.set(id, { resolve, fallback });
    target.postMessage({ id, count: model.nodes.length, edges }, [edges.buffer]);
  });
}
