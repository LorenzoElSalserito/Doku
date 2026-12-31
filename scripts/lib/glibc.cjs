// The GNU C library is the one part of the Linux export runtime that comes from
// the host. Every program the runtime starts uses the host's loader
// (/lib64/ld-linux-x86-64.so.2), and the loader only works with its own libc:
// a bundled libc.so.6 next to the host's loader crashes as soon as their
// versions differ. So the runtime ships every other library it needs and none
// of glibc's, and records the oldest glibc its programs can run on.
const { spawnSync } = require('node:child_process');
const { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } = require('node:fs');
const { join, relative } = require('node:path');

/** The shared objects glibc itself installs (x86_64 and aarch64). */
const GLIBC_LIBRARY = new RegExp(
  '^(?:' +
    [
      'ld-linux(?:-x86-64|-aarch64)?\\.so\\.\\d+',
      'libc\\.so\\.6',
      'libm\\.so\\.6',
      'libmvec\\.so\\.1',
      'libpthread\\.so\\.0',
      'libdl\\.so\\.2',
      'librt\\.so\\.1',
      'libutil\\.so\\.1',
      'libanl\\.so\\.1',
      'libresolv\\.so\\.2',
      'libnsl\\.so\\.1',
      'libnss_[a-z0-9]+\\.so\\.2',
      'libBrokenLocale\\.so\\.1',
      'libthread_db\\.so\\.1',
      'libcidn\\.so\\.1',
      'libc_malloc_debug\\.so\\.0',
      'libmemusage\\.so',
      'libpcprofile\\.so',
      'libSegFault\\.so',
    ].join('|') +
    ')$',
);

function isGlibcLibrary(name) {
  return GLIBC_LIBRARY.test(name);
}

function compareVersions(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

/** The newest `GLIBC_x.y` symbol version in `objdump -T` output, or null. */
function newestGlibcVersion(objdumpOutput) {
  let newest = null;
  for (const match of objdumpOutput.matchAll(/\bGLIBC_(\d+(?:\.\d+)+)\b/g)) {
    if (!newest || compareVersions(match[1], newest) > 0) newest = match[1];
  }
  return newest;
}

function isElf(file) {
  const header = Buffer.alloc(4);
  let fd;
  try {
    fd = openSync(file, 'r');
    return readSync(fd, header, 0, 4, 0) === 4 && header.equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]));
  } catch {
    return false;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function elfFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...elfFiles(path));
    else if (entry.isFile() && statSync(path).size > 0 && isElf(path)) files.push(path);
  }
  return files;
}

/**
 * The oldest glibc every ELF object under `runtime` can run on, and the object
 * that sets it. Throws when the runtime carries a library of glibc's own.
 */
function glibcFloor(runtime) {
  let floor = null;
  let setBy = null;
  const bundled = [];
  for (const file of elfFiles(runtime)) {
    const name = relative(runtime, file);
    if (isGlibcLibrary(name.split('/').pop())) bundled.push(name);
    const result = spawnSync('objdump', ['-T', file], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
    const version = result.status === 0 ? newestGlibcVersion(result.stdout) : null;
    if (version && (!floor || compareVersions(version, floor) > 0)) {
      floor = version;
      setBy = name;
    }
  }
  if (bundled.length) throw new Error(`glibc libraries in the export runtime:\n${bundled.join('\n')}`);
  if (!floor) throw new Error(`No glibc symbol versions found under ${runtime}`);
  return { glibc: floor, setBy };
}

/** The glibc a packaged runtime declares for itself, under the `resources` of the app; nothing when it has none. */
function runtimeGlibc(resources) {
  const file = join(resources, 'export-runtime/linux-runtime.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).glibc : null;
}

/**
 * What the runtime takes from the host: every library its ELF objects resolve
 * outside `runtime`, with `LD_LIBRARY_PATH` on its `lib` as the app sets it.
 * Anything but glibc there, or a library not found, is a package dependency.
 */
function hostDependencies(runtime) {
  const libraryPath = join(runtime, 'lib');
  const host = new Set();
  const problems = [];
  for (const file of elfFiles(runtime)) {
    const result = spawnSync('ldd', [file], {
      encoding: 'utf8',
      env: { ...process.env, LC_ALL: 'C', LD_LIBRARY_PATH: libraryPath },
    });
    const output = `${result.stdout}${result.stderr}`;
    // Static programs (Pandoc) and objects ldd cannot load have nothing to resolve.
    if (/not a dynamic executable|statically linked/.test(output)) continue;
    for (const line of result.stdout.split('\n')) {
      if (/=>\s*not found/.test(line)) problems.push(`${relative(runtime, file)}: ${line.trim()}`);
      // Paths may hold spaces (the smoke copies the runtime under "doku portable").
      const path = line.match(/=>\s+(\/.*?)\s+\(0x[0-9a-f]+\)\s*$|^\s*(\/.*?)\s+\(0x[0-9a-f]+\)\s*$/)?.slice(1).find(Boolean);
      if (!path || path.startsWith(`${runtime}/`)) continue;
      if (isGlibcLibrary(path.split('/').pop())) host.add(path);
      else problems.push(`${relative(runtime, file)}: ${path} comes from the host`);
    }
  }
  return { host: [...host].sort(), problems };
}

/** The host's glibc version, e.g. "2.41", or null off glibc. */
function hostGlibcVersion() {
  const header = process.report?.getReport?.().header;
  return header?.glibcVersionRuntime ?? null;
}

module.exports = { isGlibcLibrary, compareVersions, newestGlibcVersion, glibcFloor, hostDependencies, hostGlibcVersion, runtimeGlibc };
