import { useState, type ReactNode } from 'react';
import type { CommandHandlers } from '../../commands/registry.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { ImportWizard } from './ImportWizard.js';

export interface ImportTools {
  handlers: CommandHandlers;
  overlay: ReactNode;
}

/**
 * Import from other apps (PRD V2.19), behind the `import` flag: the palette command and its
 * wizard. Once imported, the new folder opens as the vault.
 */
export function useImportTools(input: { openVault: (root: string) => void }): ImportTools {
  const enabled = useFeatureFlag('import');
  const bridge = window.doku?.imports;
  const [open, setOpen] = useState(false);
  if (!enabled || !bridge) return { handlers: {}, overlay: null };
  return {
    handlers: { 'vault.import': () => setOpen(true) },
    overlay: (
      <ImportWizard
        open={open}
        onClose={() => setOpen(false)}
        bridge={bridge}
        onOpenVault={(root) => {
          setOpen(false);
          input.openVault(root);
        }}
      />
    ),
  };
}
