/**
 * Entry of the automations worker thread (PRD V2.17; PLAN K14.1).
 *
 * Imports the worker straight from its file, not through `@doku/infrastructure`:
 * the package index pulls in Electron and the IPC channels, which a worker
 * thread neither has nor needs.
 */
import { parentPort, workerData } from 'node:worker_threads';
import { runScriptWorker, type ScriptWorkerData } from '../../../../packages/infrastructure/src/scripts/scriptWorker';

if (parentPort) runScriptWorker(parentPort, workerData as ScriptWorkerData);
