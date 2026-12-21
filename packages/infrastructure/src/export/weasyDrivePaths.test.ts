import { describe, expect, it } from 'vitest';
import { withDriveFileUrls } from './weasyPdfExportService.js';

/** WeasyPrint loads a picture at a Windows path only as a `file:` URL. */
describe('withDriveFileUrls', () => {
  it('turns Windows picture paths into file URLs', () => {
    expect(withDriveFileUrls('<p><img src="C:/Users/Ada/Vault/img/map%20one.png" alt="Map" /></p>')).toBe(
      '<p><img src="file:///C:/Users/Ada/Vault/img/map%20one.png" alt="Map" /></p>',
    );
    expect(withDriveFileUrls('<img class="x" src="d:/Notes/a.png">')).toBe('<img class="x" src="file:///d:/Notes/a.png">');
  });

  it('leaves other pictures and text alone', () => {
    const html = '<img src="/vault/a.png"><img src="https://x.org/a.png"><img src="file:///C:/a.png"><p>src="C:/x"</p><img src="assets/b.png">';
    expect(withDriveFileUrls(html)).toBe(html);
  });
});
