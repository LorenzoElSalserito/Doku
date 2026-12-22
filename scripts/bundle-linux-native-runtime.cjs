#!/usr/bin/env node

const { closeSync, existsSync, openSync, readSync } = require('node:fs');
const fs = require('node:fs/promises');
const { basename, dirname, join } = require('node:path');
const { spawnSync } = require('node:child_process');
const { compareVersions, glibcFloor, isGlibcLibrary } = require('./lib/glibc.cjs');

if (process.platform !== 'linux') process.exit(0);

const rootDir = join(__dirname, '..');
const runtimeDir = join(rootDir, 'build/export-runtime');
const libraryDir = join(runtimeDir, 'lib');
const pythonHome = join(runtimeDir, 'weasy-python');
const pythonBin = join(pythonHome, 'bin/python');
const seeds = [
  pythonBin,
  join(runtimeDir, 'latex/bin/pandoc'),
  join(runtimeDir, 'latex/bin/lualatex'),
  join(runtimeDir, 'latex/bin/kpsewhich'),
];

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

async function main() {
  for (const seed of seeds) {
    if (!existsSync(seed)) throw new Error(`Missing bundled executable: ${seed}`);
  }

  // From scratch: a library left by an earlier build (glibc's own, above all)
  // must not reach the package.
  await fs.rm(libraryDir, { recursive: true, force: true });
  await fs.mkdir(libraryDir, { recursive: true });
  await bundlePythonStandardLibrary();

  const loadedLibraries = probeWeasyLoadedLibraries();
  // dlopen libraries are roots, not dependencies reported by ldd.
  for (const library of loadedLibraries) if (!isGlibc(library)) await copyLibrary(library);
  const queue = [...seeds, ...loadedLibraries, ...await pythonExtensions(pythonHome)];
  const visited = new Set();
  while (queue.length > 0) {
    const binary = queue.shift();
    if (!binary || visited.has(binary)) continue;
    visited.add(binary);

    for (const dependency of resolveLddDependencies(binary)) {
      if (isGlibc(dependency)) continue;
      await copyLibrary(dependency);
      if (!visited.has(dependency)) queue.push(dependency);
    }
  }

  await recordGlibcFloor();
  console.log(`Linux native runtime bundled at ${libraryDir} (${visited.size} ELF objects scanned)`);
}

/**
 * glibc stays the host's (see scripts/lib/glibc.cjs): the runtime records the
 * oldest one its programs run on, so the app can tell a system that is older.
 * DOKU_GLIBC_FLOOR_MAX makes a build that would need a newer one fail.
 */
async function recordGlibcFloor() {
  const { glibc, setBy } = glibcFloor(runtimeDir);
  const ceiling = process.env.DOKU_GLIBC_FLOOR_MAX;
  if (ceiling && compareVersions(glibc, ceiling) > 0) {
    throw new Error(`The export runtime needs glibc ${glibc} (${setBy}), newer than the ${ceiling} this build allows.`);
  }
  await fs.writeFile(join(runtimeDir, 'linux-runtime.json'), `${JSON.stringify({ glibc, setBy }, null, 2)}\n`);
  console.log(`Export runtime runs on glibc ${glibc} or newer (set by ${setBy})`);
}

function isGlibc(library) {
  return isGlibcLibrary(basename(library)) || isGlibcLibrary(resolveSoname(library) ?? '');
}

async function pythonExtensions(directory) {
  const result = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await pythonExtensions(file));
    else if (entry.isFile() && /\.so(?:\.|$)/.test(entry.name)) result.push(file);
  }
  return result;
}

async function copyLibrary(library) {
  for (const name of new Set([basename(library), resolveSoname(library)].filter(Boolean))) {
    await fs.copyFile(library, join(libraryDir, name));
    await fs.chmod(join(libraryDir, name), 0o755);
  }
}

function resolveSoname(binary) {
  const result = spawnSync('objdump', ['-p', binary], { encoding: 'utf8' });
  return result.stdout.match(/^\s*SONAME\s+(\S+)/m)?.[1];
}

async function bundlePythonStandardLibrary() {
  const version = run(pythonBin, ['-c', 'import sys; print(f"python{sys.version_info.major}.{sys.version_info.minor}")']);
  const stdlib = run(pythonBin, ['-c', 'import sysconfig; print(sysconfig.get_path("stdlib"))']);
  const target = join(pythonHome, 'lib', version);
  await removeSymlinks(target);
  await fs.cp(stdlib, target, {
    recursive: true,
    force: true,
    dereference: true,
    filter: (source) => !source.includes(`${join(stdlib, 'site-packages')}`),
  });
}

async function removeSymlinks(directory) {
  if (!existsSync(directory)) return;
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      await fs.rm(path, { force: true });
    } else if (entry.isDirectory() && entry.name !== 'site-packages') {
      await removeSymlinks(path);
    }
  }
}

function probeWeasyLoadedLibraries() {
  const script = [
    'from weasyprint import HTML',
    'HTML(string="<p>Doku dependency probe</p>").write_pdf("/tmp/doku-weasy-dependency-probe.pdf")',
    'import re',
    'print("\\n".join(sorted(set(re.findall(r"(/[^^\\s]+\\.so(?:\\.[0-9]+)*)", open("/proc/self/maps").read())))))',
  ].join('; ');
  const output = run(pythonBin, ['-c', script]);
  return output.split('\n').map((value) => value.trim()).filter((value) => value.startsWith('/') && existsSync(value));
}

function resolveLddDependencies(binary) {
  const result = spawnSync('ldd', [binary], { encoding: 'utf8',
    // LC_ALL=C: ldd's messages are localised ("non è un eseguibile dinamico").
    env: { ...process.env, LC_ALL: 'C', LD_LIBRARY_PATH: `${dirname(binary)}:${libraryDir}:${process.env.LD_LIBRARY_PATH || ''}` },
  });
  // Upstream Pandoc releases are fully static ELF executables: nothing to bundle.
  if (isStaticElf(binary, `${result.stdout}${result.stderr}`)) return [];
  if (result.status !== 0 || result.stdout.includes('not found')) {
    throw new Error(`Unresolved ELF dependencies for ${binary}\n${result.stdout}\n${result.stderr}`);
  }
  const dependencies = [];
  for (const line of result.stdout.split('\n')) {
    const match = line.match(/=>\s+(\/[^\s]+)|^\s*(\/[^\s]+)/);
    const path = match?.[1] ?? match?.[2];
    if (path && existsSync(path)) dependencies.push(path);
  }
  return dependencies;
}

function isStaticElf(binary, lddOutput) {
  if (!/not a dynamic executable|statically linked/.test(lddOutput)) return false;
  const header = Buffer.alloc(4);
  const fd = openSync(binary, 'r');
  try { readSync(fd, header, 0, 4, 0); } finally { closeSync(fd); }
  return header.equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]));
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: rootDir, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(' ')}\n${result.stderr}`);
  }
  return result.stdout.trim();
}
