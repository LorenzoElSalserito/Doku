import { BrowserWindow, screen } from 'electron';
import { PRODUCT_NAME } from '@doku/application';

/** The app icon, embedded at build time (no file to find at run time). */
const SPLASH_LOGO_BASE64 = typeof __DOKU_SPLASH_ICON_BASE64__ === 'string' ? __DOKU_SPLASH_ICON_BASE64__ : '';
/** The loading line in each language, from the dictionaries at build time. */
const SPLASH_LOADING_LABELS: Record<string, string> =
  typeof __DOKU_SPLASH_LOADING_LABELS__ === 'object' ? __DOKU_SPLASH_LOADING_LABELS__ : {};

/** The card, plus room around it for its shadow. */
const CARD_WIDTH = 420;
const CARD_HEIGHT = 304;
const SHADOW_ROOM = 18;
export const SPLASH_WIDTH = CARD_WIDTH + SHADOW_ROOM * 2;
export const SPLASH_HEIGHT = CARD_HEIGHT + SHADOW_ROOM * 2;

/**
 * A small window shown while the main one loads hidden, then closed when the
 * main window appears. Transparent around a card with rounded corners: where
 * no compositor draws transparency, the corners show black.
 */
export function createSplashWindow(language: string): BrowserWindow {
  const window = new BrowserWindow({
    ...centeredOnCursorDisplay(),
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    title: PRODUCT_NAME,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      javascript: false,
    },
  });
  window.once('ready-to-show', () => {
    if (!window.isDestroyed()) window.showInactive();
  });
  void window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(buildSplashHtml(language))}`);
  return window;
}

/** The display the user is looking at: the one under the pointer. */
function centeredOnCursorDisplay(): { x?: number; y?: number; width: number; height: number } {
  try {
    const { workArea } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    return {
      x: Math.round(workArea.x + (workArea.width - SPLASH_WIDTH) / 2),
      y: Math.round(workArea.y + (workArea.height - SPLASH_HEIGHT) / 2),
      width: SPLASH_WIDTH,
      height: SPLASH_HEIGHT,
    };
  } catch {
    return { width: SPLASH_WIDTH, height: SPLASH_HEIGHT };
  }
}

export function buildSplashHtml(language: string): string {
  const lang = language in SPLASH_LOADING_LABELS ? language : 'en';
  const label = escapeHtml(SPLASH_LOADING_LABELS[lang] ?? '');
  const logo = SPLASH_LOGO_BASE64
    ? `<img src="data:image/png;base64,${SPLASH_LOGO_BASE64}" alt="">`
    : '';
  // Before any theme loads: the same dark card the main window showed while loading.
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
  <title>${PRODUCT_NAME}</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      overflow: hidden;
      background: transparent;
      color: #e8e6e2;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      -webkit-font-smoothing: antialiased;
      user-select: none;
    }
    body {
      display: grid;
      place-items: center;
      padding: ${SHADOW_ROOM}px;
    }
    .splash {
      width: 100%;
      height: 100%;
      display: grid;
      grid-template-rows: 1fr auto auto auto;
      justify-items: center;
      align-items: center;
      gap: 20px;
      padding: 36px 40px 40px;
      border: 1px solid #2e2e34;
      border-radius: 20px;
      background: radial-gradient(120% 80% at 50% 0%, #242428 0%, #1a1a1e 60%, #18181c 100%);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.04);
    }
    .logo {
      width: 112px;
      height: 112px;
      display: grid;
      place-items: center;
      align-self: end;
    }
    .logo img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      filter: drop-shadow(0 6px 18px rgba(0, 163, 238, 0.25));
    }
    .status {
      color: #9a9590;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.18em;
      line-height: 1;
      text-transform: uppercase;
    }
    .name {
      color: #918b87;
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
    }
    .bar {
      width: 220px;
      height: 6px;
      position: relative;
      overflow: hidden;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
    }
    .bar::after {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      width: 42%;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, rgba(0, 163, 238, 0) 0%, #00a3ee 45%, #66cfff 100%);
      box-shadow: 0 0 12px rgba(0, 163, 238, 0.45);
      animation: loading 1.4s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
    }
    @keyframes loading {
      from { transform: translateX(-110%); }
      to { transform: translateX(260%); }
    }
    @media (prefers-reduced-motion: reduce) {
      .bar::after { width: 100%; animation: none; transform: none; }
    }
  </style>
</head>
<body>
  <main class="splash" role="status" aria-live="polite">
    <div class="logo" aria-hidden="true">${logo}</div>
    <span class="status">${label}</span>
    <span class="bar" aria-hidden="true"></span>
    <span class="name">${PRODUCT_NAME}</span>
  </main>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
