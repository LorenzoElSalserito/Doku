import { describe, expect, it } from 'vitest';
import { toHostPath, toVaultPath, vaultFolder, vaultTitle } from './vaultPaths.js';

describe('vault paths in the renderer', () => {
  it('converts host paths inside the vault', () => {
    expect(toVaultPath('/home/u/Vault/a/b.md', '/home/u/Vault')).toBe('a/b.md');
    expect(toVaultPath('/home/u/Vault/a/b.md', '/home/u/Vault/')).toBe('a/b.md');
    expect(toVaultPath('/home/u/Vaultish/b.md', '/home/u/Vault')).toBeNull();
    expect(toVaultPath('C:\\Users\\u\\Vault\\Note.md', 'c:\\users\\u\\vault')).toBe('Note.md');
    expect(toVaultPath(null, '/x')).toBeNull();
  });

  it('builds host paths with the separator of the root', () => {
    expect(toHostPath('a/b.md', '/home/u/Vault')).toBe('/home/u/Vault/a/b.md');
    expect(toHostPath('a/b.md', 'C:\\Vault\\')).toBe('C:\\Vault\\a\\b.md');
  });

  it('splits folder and title', () => {
    expect(vaultFolder('a/b/Nota.md')).toBe('a/b');
    expect(vaultFolder('Nota.md')).toBe('');
    expect(vaultTitle('a/Nota.v2.md')).toBe('Nota.v2');
  });
});
