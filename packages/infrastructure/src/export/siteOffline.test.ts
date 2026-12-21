import { describe, expect, it } from 'vitest';
import { offlineMedia, siteContentPolicy } from './siteAssets.js';

describe('site pages stay offline', () => {
  it('turns pictures and videos from the web into links, and keeps the site’s own', () => {
    const html = [
      '<figure>\n<img src="https://x.org/m.png" alt="A map" />\n<figcaption aria-hidden="true">A map</figcaption>\n</figure>',
      '<p><img src="//cdn.x/y.gif" /></p>',
      '<img src="img/a.png" alt="Local" />',
      '<video src="https://x.org/v.mp4" controls=""><a href="https://x.org/v.mp4">Clip</a></video>',
      '<img src="data:image/png;base64,AAAA" alt="Data" />',
    ].join('\n');
    expect(offlineMedia(html)).toBe(
      [
        '<figure>\n<a href="https://x.org/m.png">A map</a>\n<figcaption aria-hidden="true">A map</figcaption>\n</figure>',
        '<p><a href="//cdn.x/y.gif">//cdn.x/y.gif</a></p>',
        '<img src="img/a.png" alt="Local" />',
        '<a href="https://x.org/v.mp4">Clip</a>',
        '<img src="data:image/png;base64,AAAA" alt="Data" />',
      ].join('\n'),
    );
  });

  it('allows no network source in the page policy', () => {
    const policy = siteContentPolicy();
    expect(policy).toContain("default-src 'none'");
    expect(policy).not.toMatch(/https?:|\*/);
  });
});

describe('a linked picture from the web', () => {
  it('keeps the outer link and shows the picture’s words, never a link inside a link', () => {
    expect(offlineMedia('<p><a href="https://site.org"><img src="https://img.org/a.png" alt="Logo" /></a></p>')).toBe('<p><a href="https://site.org">Logo</a></p>');
  });
});
