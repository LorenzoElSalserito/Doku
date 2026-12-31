const { execFileSync } = require('node:child_process');
const { DEBIAN } = require('./linux-libraries.cjs');

/** A library every desktop system has, asked for by name: `libgbm.so.1()(64bit)`, or glibc with its oldest version. */
function systemLibrary(entry) {
  const [, name, version] = /^(\S+?)\((|GLIBC_[\d.]+)\)\(64bit\)$/.exec(entry) ?? [];
  return Object.hasOwn(DEBIAN, name ?? '') && (version === '' || name === 'libc.so.6');
}

function verifyRequirements(requirements) {
  // /bin/sh runs installer scriptlets; rpmlib capabilities belong to RPM itself.
  const external = requirements.filter(
    (entry) => entry !== '/bin/sh' && entry !== 'xdg-utils' && !entry.startsWith('rpmlib(') && !systemLibrary(entry),
  );
  if (external.length) throw new Error(`RPM contains external runtime requirements:\n${external.join('\n')}`);
}

function certifyRpm(file) {
  const output = execFileSync('rpm', ['-qpR', '--dbpath', '/tmp/doku-rpmdb', file], { encoding: 'utf8' });
  verifyRequirements(output.trim().split('\n').filter(Boolean));
}

module.exports = { verifyRequirements, certifyRpm };
