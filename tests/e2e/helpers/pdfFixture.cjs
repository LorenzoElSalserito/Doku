/**
 * A small PDF written by hand for the viewer tests: A4 pages of Helvetica text
 * (a standard font, so the viewer must load its bundled font data) and an
 * outline whose entries point at pages.
 *
 * makePdf({ pages: [['line', 'line'], ['line']], outline: [{ title, page }] }) -> Buffer
 */
function escapeText(text) {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function makePdf({ pages, outline = [] }) {
  const objects = [];
  const add = (body) => {
    objects.push(body);
    return objects.length;
  };
  const catalog = add(null);
  const pagesId = add(null);
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const pageIds = pages.map((lines) => {
    const stream = ['BT', '/F1 18 Tf', '72 770 Td', '26 TL', ...lines.map((line) => `(${escapeText(line)}) Tj T*`), 'ET'].join('\n');
    const content = add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
    return add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`,
    );
  });
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let outlinesRef = '';
  if (outline.length > 0) {
    const outlinesId = add(null);
    const itemIds = outline.map(() => add(null));
    outline.forEach((item, index) => {
      const links = [
        `/Title (${escapeText(item.title)})`,
        `/Parent ${outlinesId} 0 R`,
        `/Dest [${pageIds[item.page - 1]} 0 R /XYZ 0 842 0]`,
        index > 0 ? `/Prev ${itemIds[index - 1]} 0 R` : '',
        index < itemIds.length - 1 ? `/Next ${itemIds[index + 1]} 0 R` : '',
      ];
      objects[itemIds[index] - 1] = `<< ${links.filter(Boolean).join(' ')} >>`;
    });
    objects[outlinesId - 1] = `<< /Type /Outlines /First ${itemIds[0]} 0 R /Last ${itemIds.at(-1)} 0 R /Count ${itemIds.length} >>`;
    outlinesRef = ` /Outlines ${outlinesId} 0 R /PageMode /UseOutlines`;
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R${outlinesRef} >>`;

  let pdf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

/** The PDF of the viewer tests: three pages, each with a word found only there. */
const PAPER_PDF = () =>
  makePdf({
    pages: [
      ['Introduction MARK_ONE', 'Doku reads PDF files of the vault.', 'Highlights become blocks of a note.'],
      ['Method MARK_TWO', 'The second page holds the method.', 'Alpha beta gamma delta.'],
      ['Results MARK_THREE', 'The third page holds the results.', 'Omega closes the paper.'],
    ],
    outline: [
      { title: 'Introduction', page: 1 },
      { title: 'Method', page: 2 },
      { title: 'Results', page: 3 },
    ],
  });

module.exports = { makePdf, PAPER_PDF };
