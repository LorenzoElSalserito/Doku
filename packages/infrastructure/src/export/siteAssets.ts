import { createHash } from 'node:crypto';

/**
 * The files every exported website carries (PRD V2.18): its stylesheet, made
 * of the app's own theme tokens (light and dark), and the script for the
 * offline search and the theme switch. Nothing is fetched from the network.
 */

/** Fonts of the app copied next to the pages (file name in the export runtime → family). */
export const SITE_FONTS: readonly { file: string; family: string; style: 'normal' | 'italic' }[] = [
  { file: 'Inter.ttf', family: 'Inter', style: 'normal' },
  { file: 'Inter-Italic.ttf', family: 'Inter', style: 'italic' },
  { file: 'JetBrainsMono.ttf', family: 'JetBrains Mono', style: 'normal' },
];

/** The app's token sheet without its `@font-face` rules (they point at the app's own files). */
export function siteThemeTokens(theme: string): string {
  return theme.replace(/@font-face\s*\{[^}]*\}/g, '').trim();
}

export function siteStylesheet(theme: string, fonts: readonly { file: string; family: string; style: string }[]): string {
  const faces = fonts
    .map(
      (font) =>
        `@font-face {\n  font-family: '${font.family}';\n  font-style: ${font.style};\n  src: url('fonts/${font.file}') format('truetype');\n  font-display: swap;\n}`,
    )
    .join('\n\n');
  return `${faces}\n\n${siteThemeTokens(theme)}\n\n${SITE_CSS}`;
}

const SITE_CSS = `
/* ------------------------------------------------------------- site */

*, *::before, *::after { box-sizing: border-box; }

html {
  color-scheme: light;
  background: var(--color-base);
  color: var(--color-text-primary);
  font-family: var(--font-sans), system-ui, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  -webkit-text-size-adjust: 100%;
}

html[data-theme='dark'] { color-scheme: dark; }

body { margin: 0; }

a { color: var(--color-accent-strong); text-underline-offset: 0.18em; }
a:hover { color: var(--color-accent); }
a:focus-visible, button:focus-visible, input:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

.site-skip {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: 10;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-elevated);
  transform: translateY(-200%);
}
.site-skip:focus { transform: none; }

.site-header {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-bottom: 1px solid var(--color-border-subtle);
  background: color-mix(in srgb, var(--color-base) 92%, transparent);
  backdrop-filter: blur(8px);
}

.site-header__title {
  margin-right: auto;
  color: var(--color-text-primary);
  font-weight: 600;
  text-decoration: none;
}

.site-search { position: relative; flex: 0 1 22rem; min-width: 12rem; }

.site-search input {
  width: 100%;
  min-height: 36px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-sm);
}

.site-search__results {
  position: absolute;
  top: calc(100% + var(--space-1));
  right: 0;
  left: 0;
  max-height: min(70vh, 28rem);
  margin: 0;
  padding: var(--space-1);
  overflow: auto;
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-elevated);
  box-shadow: var(--shadow-popover);
  list-style: none;
}

.site-search__results[hidden] { display: none; }

.site-search__results a {
  display: block;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  text-decoration: none;
}

.site-search__results a:hover,
.site-search__results a[aria-selected='true'] { background: var(--color-fill-hover); }

.site-search__path,
.site-search__snippet {
  display: block;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
}

.site-search__empty { padding: var(--space-2) var(--space-3); color: var(--color-text-secondary); font-size: var(--font-size-sm); }

.site-theme {
  min-width: 36px;
  min-height: 36px;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.site-theme:hover { background: var(--color-fill-hover); }

.site-main {
  width: min(72ch, 100%);
  margin: 0 auto;
  padding: var(--space-6) var(--space-5) var(--space-8);
}

.site-breadcrumb { margin: 0 0 var(--space-2); color: var(--color-text-secondary); font-size: var(--font-size-sm); }

.site-main h1, .site-main h2, .site-main h3, .site-main h4 {
  color: var(--color-text-primary);
  line-height: 1.25;
  text-wrap: balance;
}

.site-main h1 { margin: 0 0 var(--space-5); font-size: var(--font-size-3xl); letter-spacing: -0.01em; }
.site-main h2 { margin: var(--space-6) 0 var(--space-3); font-size: var(--font-size-2xl); }
.site-main h3 { margin: var(--space-5) 0 var(--space-2); font-size: var(--font-size-xl); }
.site-main h4 { margin: var(--space-4) 0 var(--space-2); font-size: var(--font-size-lg); }

.site-main p, .site-main ul, .site-main ol, .site-main blockquote, .site-main pre, .site-main .doku-table { margin: 0 0 var(--space-4); }

.site-main img, .site-main svg { max-width: 100%; height: auto; }

.site-main blockquote {
  padding: var(--space-2) var(--space-4);
  border-left: 3px solid var(--color-border-strong);
  color: var(--color-text-secondary);
}

.site-main code {
  padding: 0.1em 0.35em;
  border-radius: var(--radius-sm);
  background: var(--color-fill-hover);
  font-family: var(--font-mono), ui-monospace, monospace;
  font-size: 0.9em;
}

.site-main pre {
  padding: var(--space-3) var(--space-4);
  overflow: auto;
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.site-main pre code { padding: 0; background: none; }

.site-main .doku-table { overflow-x: auto; }
.site-main table { width: 100%; border-collapse: collapse; border: 1px solid var(--color-doc-line); font-size: var(--font-size-sm); }
.site-main th, .site-main td { padding: var(--space-2) var(--space-3); border-bottom: 1px solid var(--color-doc-line); text-align: left; vertical-align: top; }
.site-main th { background: var(--color-doc-table-head); }

.site-main math { color: var(--color-text-primary); font-size: 1.08em; }
.site-main math[display='block'] { max-width: 100%; padding: var(--space-2) 0; overflow-x: auto; overflow-y: hidden; }

.site-main hr { margin: var(--space-6) 0; border: 0; border-top: 1px solid var(--color-border-subtle); }

.doku-task-list ul { padding-left: 0; list-style: none; }
.doku-task {
  display: inline-block;
  width: 0.95em;
  height: 0.95em;
  margin-right: 0.45em;
  vertical-align: -0.1em;
  border: 1.5px solid var(--color-border-strong);
  border-radius: 3px;
}
.doku-task--checked { border-color: var(--color-accent); background: var(--color-accent); }

.doku-note-link { color: var(--color-text-secondary); text-decoration: underline dotted; text-underline-offset: 0.18em; }

.site-tags { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0 0 var(--space-5); padding: 0; list-style: none; }
.site-tags li {
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
}

.site-backlinks {
  margin-top: var(--space-7);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border-subtle);
}

.site-backlinks h2 { margin: 0 0 var(--space-2); color: var(--color-text-secondary); font-size: var(--font-size-sm); font-weight: 600; }
.site-backlinks ul { margin: 0; padding-left: var(--space-5); }

.site-index h2 { margin-top: var(--space-5); color: var(--color-text-secondary); font-size: var(--font-size-sm); font-weight: 600; }
.site-index ul { margin: 0 0 var(--space-3); padding-left: var(--space-5); }

@media (max-width: 640px) {
  .site-header { padding: var(--space-2) var(--space-3); }
  .site-search { flex-basis: 100%; order: 3; }
  .site-main { padding: var(--space-4) var(--space-3) var(--space-6); }
  .site-main h1 { font-size: var(--font-size-2xl); }
}

@media (prefers-reduced-motion: reduce) {
  * { scroll-behavior: auto !important; transition: none !important; }
}

@media print {
  .site-header, .site-skip { display: none; }
}
`;

/**
 * Runs in every page: the theme switch (remembered when the browser lets a
 * local file keep it), and the search over the index of the site, with the
 * arrow keys to move through the results.
 */
export const SITE_SCRIPT = `(function () {
  var root = document.documentElement;
  var base = root.getAttribute('data-site-root') || '';
  var toggle = document.querySelector('.site-theme');
  if (toggle) {
    var sync = function () { toggle.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false'); };
    sync();
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('doku-site-theme', next); } catch (e) {}
      sync();
    });
  }
  var input = document.querySelector('.site-search input');
  var list = document.querySelector('.site-search__results');
  var pages = (window.DOKU_SITE && window.DOKU_SITE.pages) || [];
  if (!input || !list) return;
  var empty = list.getAttribute('data-empty') || '';
  var selected = -1;
  var fold = function (text) { return text.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); };
  var folded = pages.map(function (page) { return { page: page, title: fold(page.t), text: fold(page.x) }; });
  var close = function () { list.hidden = true; input.setAttribute('aria-expanded', 'false'); selected = -1; };
  var choose = function (index) {
    var links = list.querySelectorAll('a');
    selected = Math.max(-1, Math.min(index, links.length - 1));
    for (var i = 0; i < links.length; i++) links[i].setAttribute('aria-selected', i === selected ? 'true' : 'false');
    if (selected >= 0) input.setAttribute('aria-activedescendant', links[selected].id);
    else input.removeAttribute('aria-activedescendant');
  };
  var snippet = function (page, word) {
    var at = fold(page.x).indexOf(word);
    if (at < 0) return page.x.slice(0, 120);
    var start = Math.max(0, at - 40);
    return (start > 0 ? '… ' : '') + page.x.slice(start, start + 140);
  };
  var search = function () {
    var words = fold(input.value).split(/\\s+/).filter(Boolean);
    list.textContent = '';
    if (words.length === 0) return close();
    var hits = folded
      .filter(function (entry) { return words.every(function (word) { return entry.title.indexOf(word) >= 0 || entry.text.indexOf(word) >= 0; }); })
      .sort(function (a, b) {
        var ta = words.every(function (word) { return a.title.indexOf(word) >= 0; }) ? 0 : 1;
        var tb = words.every(function (word) { return b.title.indexOf(word) >= 0; }) ? 0 : 1;
        return ta - tb || a.page.t.localeCompare(b.page.t);
      })
      .slice(0, 20);
    if (hits.length === 0) {
      var none = document.createElement('li');
      none.className = 'site-search__empty';
      none.textContent = empty;
      list.appendChild(none);
    }
    hits.forEach(function (entry, index) {
      var item = document.createElement('li');
      item.setAttribute('role', 'presentation');
      var link = document.createElement('a');
      link.id = 'site-hit-' + index;
      link.setAttribute('role', 'option');
      link.href = base + entry.page.p.split('/').map(encodeURIComponent).join('/');
      var title = document.createElement('strong');
      title.textContent = entry.page.t;
      var path = document.createElement('span');
      path.className = 'site-search__path';
      path.textContent = entry.page.p.replace(/\\.html$/, '');
      var text = document.createElement('span');
      text.className = 'site-search__snippet';
      text.textContent = snippet(entry.page, words[0]);
      link.appendChild(title);
      link.appendChild(path);
      link.appendChild(text);
      item.appendChild(link);
      list.appendChild(item);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    choose(-1);
  };
  input.addEventListener('input', search);
  input.addEventListener('keydown', function (event) {
    var links = list.querySelectorAll('a');
    if (event.key === 'ArrowDown') { event.preventDefault(); if (list.hidden) search(); choose(selected + 1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); choose(selected - 1); }
    else if (event.key === 'Enter' && selected >= 0 && links[selected]) { event.preventDefault(); links[selected].click(); }
    else if (event.key === 'Escape') { input.value = ''; list.textContent = ''; close(); }
  });
  document.addEventListener('click', function (event) {
    if (!event.target.closest || !event.target.closest('.site-search')) close();
  });
})();
`;

/** Set before the page paints, so a dark page never flashes light. */
export const SITE_THEME_BOOT =
  "(function(){var t=null;try{t=localStorage.getItem('doku-site-theme')}catch(e){}" +
  "if(t!=='light'&&t!=='dark')t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';" +
  "document.documentElement.setAttribute('data-theme',t)})();";

/**
 * What a page of the site may load: only its own files (opened from disk or from a server),
 * never the network. The theme script is the one inline script, allowed by its hash.
 */
export function siteContentPolicy(): string {
  const boot = createHash('sha256').update(SITE_THEME_BOOT).digest('base64');
  return [
    "default-src 'none'",
    "img-src 'self' file: data:",
    "media-src 'self' file:",
    "font-src 'self' file: data:",
    "style-src 'self' file: 'unsafe-inline'",
    `script-src 'self' file: 'sha256-${boot}'`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

const REMOTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const LOCAL_SCHEMES = /^(?:file|data):/i;

/**
 * Pictures, videos and sounds of a note that live on the web become links to them: the site
 * opens without fetching anything (no tracking pixel), and the reader can still follow them.
 */
export function offlineMedia(html: string): string {
  const remote = (src: string) => REMOTE.test(src) && !LOCAL_SCHEMES.test(src);
  const attribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
  return html
    .replace(/<(video|audio)\b[^>]*>([\s\S]*?)<\/\1>/g, (element, _name: string, inner: string) => {
      const src = attribute(element.slice(0, element.indexOf('>') + 1), 'src');
      return src && remote(src) ? inner.replace(/<source\b[^>]*>/g, '') : element;
    })
    .replace(/<img\b[^>]*>/g, (tag, offset: number, whole: string) => {
      const src = attribute(tag, 'src');
      if (!remote(src)) return tag;
      const label = attribute(tag, 'alt') || src;
      // A linked picture keeps its own link: its words only, never a link inside a link.
      const insideLink = whole.lastIndexOf('<a ', offset) > whole.lastIndexOf('</a>', offset);
      return insideLink ? label : `<a href="${src}">${label}</a>`;
    });
}
