import { useMemo } from 'react';
import { Menu, type MenuEntry } from '@doku/ui';
import type { DocumentSummary, VaultInfo } from '@doku/application';
import { stripMarkdown } from './workspaceDocuments.js';

interface FileMenuLabels {
  trigger: string;
  newDocument: string;
  openFile: string;
  recentHeading: string;
  recentEmpty: string;
}

/** Vault entries of the menu (PLAN K1.4); absent while the `vault` flag is off. */
export interface FileMenuVaultSection {
  labels: {
    openVault: string;
    closeVault: string;
    recentHeading: string;
    rename?: string;
  };
  isOpen: boolean;
  recents: VaultInfo[];
  onOpen: () => void;
  onClose: () => void;
  onSelectRecent: (vault: VaultInfo) => void;
  /** Rename or move the open note (PLAN K2.5); present when it is in the vault and links are on. */
  onRename?: () => void;
}

interface FileMenuProps {
  labels: FileMenuLabels;
  recents: DocumentSummary[];
  onNew: () => void;
  onOpen: () => void;
  onSelectRecent: (summary: DocumentSummary) => void;
  vault?: FileMenuVaultSection;
}

export function FileMenu({ labels, recents, onNew, onOpen, onSelectRecent, vault }: FileMenuProps) {
  const entries = useMemo<MenuEntry[]>(() => {
    const list: MenuEntry[] = [
      { kind: 'item', key: 'new', label: labels.newDocument, icon: 'file-earmark-plus', onSelect: onNew },
      { kind: 'item', key: 'open', label: labels.openFile, icon: 'folder2-open', onSelect: onOpen },
    ];
    if (vault) {
      list.push({ kind: 'item', key: 'open-vault', label: vault.labels.openVault, icon: 'journals', onSelect: vault.onOpen });
      if (vault.isOpen) {
        list.push({
          kind: 'item',
          key: 'close-vault',
          label: vault.labels.closeVault,
          icon: 'box-arrow-left',
          onSelect: vault.onClose,
        });
      }
      if (vault.onRename && vault.labels.rename) {
        list.push({
          kind: 'item',
          key: 'rename-note',
          label: vault.labels.rename,
          icon: 'pencil-square',
          onSelect: vault.onRename,
        });
      }
    }
    list.push({ kind: 'separator', key: 'sep-recent' }, { kind: 'heading', key: 'recent', label: labels.recentHeading });
    if (recents.length === 0) {
      list.push({ kind: 'note', key: 'recent-empty', label: labels.recentEmpty });
    }
    for (const summary of recents) {
      list.push({
        kind: 'item',
        key: `recent:${summary.id}`,
        label: summary.title,
        meta: describeRecent(summary),
        title: summary.path ?? summary.title,
        onSelect: () => onSelectRecent(summary),
      });
    }
    if (vault && vault.recents.length > 0) {
      list.push({ kind: 'separator', key: 'sep-vaults' }, { kind: 'heading', key: 'vaults', label: vault.labels.recentHeading });
      for (const info of vault.recents) {
        list.push({
          kind: 'item',
          key: `vault:${info.rootPath}`,
          label: info.name,
          meta: info.rootPath,
          title: info.rootPath,
          onSelect: () => vault.onSelectRecent(info),
        });
      }
    }
    return list;
  }, [labels, onNew, onOpen, onSelectRecent, recents, vault]);

  return (
    <Menu
      label={labels.trigger}
      trigger={labels.trigger}
      entries={entries}
      className="file-menu"
      triggerClassName="file-menu__trigger"
    />
  );
}

function describeRecent(summary: DocumentSummary): string {
  const snippet = stripMarkdown(summary.snippet);
  if (snippet) {
    return snippet;
  }

  if (summary.path) {
    const filename = summary.path.split(/[\\/]/).pop();
    return filename ?? summary.path;
  }

  return summary.lastOpenedAt;
}
