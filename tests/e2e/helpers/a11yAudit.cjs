/**
 * Accessibility checks on what the window shows, without any library:
 *
 * - `unnamedControls`: controls in Chromium's accessibility tree that have no
 *   accessible name (a screen reader would announce only their role);
 * - `lowContrastText`: visible text whose colour, against the background
 *   actually painted under it, is below WCAG AA (4.5:1, or 3:1 for large text);
 * - `focusWithoutIndicator`: elements reached with Tab that show no focus ring.
 *
 * Each returns a list of short descriptions, empty when all is well.
 */

const NAMED_ROLES = new Set([
  'button',
  'link',
  'textbox',
  'searchbox',
  'combobox',
  'checkbox',
  'radio',
  'switch',
  'slider',
  'spinbutton',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'tab',
  'treeitem',
  'option',
  'listbox',
  'tree',
  'grid',
  'application',
  'dialog',
]);

async function unnamedControls(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const out = [];
    for (const node of nodes) {
      if (node.ignored || !NAMED_ROLES.has(node.role?.value) || (node.name?.value ?? '').trim()) continue;
      let html = '';
      if (node.backendDOMNodeId) {
        const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: node.backendDOMNodeId });
        const { result } = await cdp.send('Runtime.callFunctionOn', {
          objectId: object.objectId,
          functionDeclaration: 'function () { return this.outerHTML ? this.outerHTML.slice(0, 160) : String(this.nodeName); }',
          returnByValue: true,
        });
        html = result.value;
      }
      out.push(`${node.role.value}: ${html}`);
    }
    return out;
  } finally {
    await cdp.detach();
  }
}

/** Runs in the page: text below AA contrast, with the colours found. */
function contrastInPage() {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (css) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, below) => [0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3])).concat(1);
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  /**
   * The colour painted under `element`, and the opacity that fades the text
   * against it (the opacity of the boxes between the two; higher ones fade
   * both alike). Null when an image or gradient is part of the background.
   */
  const backdrop = (element) => {
    const layers = [];
    let opacity = 1;
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') return null;
      const color = rgba(style.backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] >= 1) break;
      opacity *= Number(style.opacity);
    }
    let base = [255, 255, 255, 1];
    for (let index = layers.length - 1; index >= 0; index -= 1) base = over(layers[index], base);
    return { color: base, opacity };
  };
  const out = [];
  const seen = new Set();
  // Behind a modal dialog the page is inert and veiled: only the dialog is read.
  const modals = [...document.querySelectorAll('dialog')].filter((dialog) => dialog.matches(':modal'));
  const walker = document.createTreeWalker(modals.at(-1) ?? document.body, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (!text.textContent.trim()) continue;
    const element = text.parentElement;
    if (!element || seen.has(element)) continue;
    seen.add(element);
    if (element.closest('[aria-hidden="true"], .monaco-editor, canvas, svg, script, style, [inert]')) continue;
    if (element.closest(':disabled, [aria-disabled="true"]')) continue;
    if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const box = element.getBoundingClientRect();
    if (box.width < 1 || box.height < 1 || box.bottom < 0 || box.right < 0 || box.top > innerHeight || box.left > innerWidth) continue;
    const style = getComputedStyle(element);
    const painted = backdrop(element);
    if (!painted) continue;
    const bg = painted.color;
    const fg = rgba(style.color);
    fg[3] *= painted.opacity;
    // Transparent on purpose (the selectable text over a PDF page): not text anyone reads.
    if (fg[3] === 0) continue;
    const value = ratio(over(fg, bg), bg);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const needed = large ? 3 : 4.5;
    if (value + 0.01 < needed) {
      const label = `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`;
      out.push(`${value.toFixed(2)} < ${needed} "${text.textContent.trim().slice(0, 40)}" ${label} fg=${style.color} bg=rgb(${bg.slice(0, 3).map(Math.round).join(',')})`);
    }
  }
  return out;
}

function lowContrastText(page) {
  return page.evaluate(contrastInPage);
}

/** Presses Tab up to `steps` times and lists the focused elements that show no ring, outline or shadow. */
async function focusWithoutIndicator(page, steps = 40) {
  const out = [];
  const visited = new Set();
  for (let step = 0; step < steps; step += 1) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate(() => {
      let element = document.activeElement;
      while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
      if (!element || element === document.body) return null;
      const id = `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}|${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30)}`;
      if (element.closest('.monaco-editor')) return { id, ok: true };
      const style = getComputedStyle(element);
      const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      const shadow = style.boxShadow !== 'none';
      return { id, ok: outline || shadow };
    });
    if (!found || visited.has(found.id)) continue;
    visited.add(found.id);
    if (!found.ok) out.push(found.id);
  }
  return out;
}

module.exports = { focusWithoutIndicator, lowContrastText, unnamedControls };
