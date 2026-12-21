import type {
  ScriptAnswer,
  ScriptEmitRequest,
  ScriptRunRequest,
  ScriptsConfigureRequest,
  ScriptsPush,
  ScriptsState,
} from '@doku/schemas';

/** The vault's automations (PRD V2.17), as the window reaches them. */
export interface ScriptsBridge {
  /** Lets the allowed scripts of the open vault run (and stops the others); null root stops all. */
  configure(request: ScriptsConfigureRequest): Promise<ScriptsState>;
  /** Tells the scripts a note was saved or a journal created. */
  emit(request: ScriptEmitRequest): Promise<void>;
  /** Runs a command a script registered. */
  run(request: ScriptRunRequest): Promise<void>;
  /** Answers a prompt or a write to confirm the scripts asked for. */
  answer(answer: ScriptAnswer): Promise<void>;
  /** State changes, messages, errors and questions from the scripts. */
  onPush(listener: (push: ScriptsPush) => void): () => void;
}
