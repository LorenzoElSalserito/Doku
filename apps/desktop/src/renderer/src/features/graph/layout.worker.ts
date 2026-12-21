/// <reference lib="webworker" />
import { forceLayout } from '@doku/domain';

/** Lays the graph out off the main thread (PRD V2.13: the view stays responsive on big vaults). */
self.onmessage = (event: MessageEvent<{ id: number; count: number; edges: Int32Array }>) => {
  const { id, count, edges } = event.data;
  const positions = forceLayout(count, edges);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, positions }, [positions.buffer]);
};
