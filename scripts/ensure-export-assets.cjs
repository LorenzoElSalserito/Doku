#!/usr/bin/env node

const fs = require('node:fs/promises');
const { join } = require('node:path');

const rootDir = join(__dirname, '..');
const sourceExportDir = join(rootDir, 'packages/infrastructure/src/export');
const runtimeDir = join(rootDir, 'build/export-runtime');

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

async function main() {
  await fs.mkdir(join(runtimeDir, 'scripts'), { recursive: true });
  await fs.copyFile(
    join(sourceExportDir, 'printStylesheet.css'),
    join(runtimeDir, 'printStylesheet.css'),
  );
  await fs.copyFile(
    join(sourceExportDir, 'scripts/render_weasy_pdf.py'),
    join(runtimeDir, 'scripts/render_weasy_pdf.py'),
  );
  await fs.copyFile(
    join(sourceExportDir, 'latexPreamble.tex'),
    join(runtimeDir, 'latexPreamble.tex'),
  );
  await fs.copyFile(
    join(sourceExportDir, 'tableWidths.lua'),
    join(runtimeDir, 'tableWidths.lua'),
  );
  await copyDirIfExists(
    join(sourceExportDir, 'fonts'),
    join(runtimeDir, 'fonts'),
  );

  await fs.writeFile(join(runtimeDir, 'fontconfig.conf'), `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir prefix="xdg">fonts</dir>
  <cachedir prefix="xdg">fontconfig</cachedir>
  <!-- The bundled fonts have no italic face. Like the preview (Chromium),
       slant the roman face when italic is asked for, instead of printing
       emphasis upright (fontconfig's own 90-synthetic.conf rule). -->
  <match target="font">
    <test name="slant" compare="eq"><const>roman</const></test>
    <test target="pattern" name="slant" compare="not_eq"><const>roman</const></test>
    <edit name="matrix" mode="assign">
      <times>
        <name>matrix</name>
        <matrix><double>1</double><double>0.2</double><double>0</double><double>1</double></matrix>
      </times>
    </edit>
    <edit name="slant" mode="assign"><const>oblique</const></edit>
    <edit name="embeddedbitmap" mode="assign"><bool>false</bool></edit>
  </match>
</fontconfig>
`);

  console.log(`Portable export assets ready at ${runtimeDir}`);
}

async function copyDirIfExists(source, destination) {
  try {
    await fs.access(source);
  } catch {
    return;
  }

  await fs.cp(source, destination, { recursive: true, force: true });
}
