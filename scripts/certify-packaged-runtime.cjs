const { join } = require('node:path');
const { verifyExportRuntime } = require('./verify-export-runtime.cjs');
const { certifyExportRuntime } = require('./lib/smoke-export-runtime.cjs');
const { runtimeGlibc } = require('./lib/glibc.cjs');

exports.default = async (context) => {
  const resources = context.electronPlatformName === 'darwin'
    ? join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`, 'Contents/Resources')
    : join(context.appOutDir, 'resources');
  const runtime = join(resources, 'export-runtime');
  verifyExportRuntime(runtime, context.electronPlatformName);
  certifyExportRuntime(runtime);
  if (context.electronPlatformName === 'linux') {
    // The rpm asks for the glibc of this very runtime; the target reads the list after this hook.
    const depends = context.packager.config.rpm.depends;
    depends[depends.indexOf('libc.so.6()(64bit)')] = `libc.so.6(GLIBC_${runtimeGlibc(resources)})(64bit)`;
  }
};
