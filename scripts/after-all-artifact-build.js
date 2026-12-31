const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const meta = require('./lib/release-meta')

function hasCommand(command) { return spawnSync('sh', ['-c', `command -v ${command}`], { stdio: 'ignore' }).status === 0 }
exports.default = async function (context) {
  for (const rpm of (context.artifactPaths || []).filter((file) => file.endsWith('.rpm'))) {
    require('./lib/rpm-runtime.cjs').certifyRpm(rpm)
  }
  const debs = (context.artifactPaths || []).filter((file) => file.endsWith('.deb'))
  if (debs.length && !hasCommand('fakeroot')) throw new Error('fakeroot is required to finalize .deb packages (apt install fakeroot)')
  for (const deb of debs) {
    const result = spawnSync('fakeroot', [process.execPath, path.join(__dirname, 'deb-finalize.js'), deb], { stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error(`deb-finalize failed for ${deb}`)
  }
  const linux = (context.artifactPaths || []).filter((file) => /\.(deb|rpm|AppImage)$/.test(file))
  if (linux.length) require('./verify-linux-packages.cjs').verify(linux)
  if (fs.existsSync(meta.paths.pendingRelease)) fs.unlinkSync(meta.paths.pendingRelease)
}
