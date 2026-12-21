import { beforeEach, describe, expect, it, vi } from 'vitest';

const electronMock = vi.hoisted(() => {
  const created: Array<{ options: Record<string, unknown>; showInactive: ReturnType<typeof vi.fn>; loadURL: ReturnType<typeof vi.fn>; ready: () => void }> = [];
  class BrowserWindow {
    constructor(options: Record<string, unknown>) {
      let ready = () => {};
      const instance = {
        options,
        showInactive: vi.fn(),
        loadURL: vi.fn().mockResolvedValue(undefined),
        ready: () => ready(),
      };
      created.push(instance);
      return Object.assign(this, instance, {
        isDestroyed: () => false,
        once: (event: string, callback: () => void) => {
          if (event === 'ready-to-show') ready = callback;
        },
      });
    }
  }
  return {
    created,
    BrowserWindow,
    screen: {
      getCursorScreenPoint: vi.fn(() => ({ x: 2500, y: 300 })),
      getDisplayNearestPoint: vi.fn(() => ({ workArea: { x: 1920, y: 0, width: 1600, height: 900 } })),
    },
  };
});

vi.mock('electron', () => ({ BrowserWindow: electronMock.BrowserWindow, screen: electronMock.screen }));
// What the build defines from the dictionaries.
vi.stubGlobal('__DOKU_SPLASH_LOADING_LABELS__', { en: 'Opening workspace…', it: 'Avvio area di lavoro…' });

const { buildSplashHtml, createSplashWindow, SPLASH_HEIGHT, SPLASH_WIDTH } = await import('./splash.js');

describe('splash window', () => {
  beforeEach(() => {
    electronMock.created.length = 0;
  });

  it('is a small frameless window with rounded corners on a transparent ground', () => {
    createSplashWindow('en');
    const [splash] = electronMock.created;
    expect(splash!.options).toMatchObject({
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      resizable: false,
      skipTaskbar: true,
      focusable: false,
      show: false,
      width: SPLASH_WIDTH,
      height: SPLASH_HEIGHT,
    });
    expect(splash!.options).not.toHaveProperty('alwaysOnTop');
    expect(buildSplashHtml('en')).toContain('border-radius: 20px');
  });

  it('speaks the app language, and English for a language it does not know', () => {
    expect(buildSplashHtml('it')).toContain('<html lang="it">');
    expect(buildSplashHtml('it')).toContain('Avvio area di lavoro…');
    expect(buildSplashHtml('xx')).toContain('<html lang="en">');
    expect(buildSplashHtml('xx')).toContain('Opening workspace…');
  });

  it('opens centred on the display under the pointer, without taking the focus', () => {
    createSplashWindow('en');
    const [splash] = electronMock.created;
    expect(splash!.options).toMatchObject({
      x: Math.round(1920 + (1600 - SPLASH_WIDTH) / 2),
      y: Math.round((900 - SPLASH_HEIGHT) / 2),
    });
    expect(splash!.showInactive).not.toHaveBeenCalled();
    splash!.ready();
    expect(splash!.showInactive).toHaveBeenCalledTimes(1);
  });

  it('loads a self-contained page: no script, no remote resource, still with reduced motion', () => {
    createSplashWindow('en');
    const [splash] = electronMock.created;
    expect(splash!.options.webPreferences).toMatchObject({ sandbox: true, javascript: false, nodeIntegration: false });
    const url = String(splash!.loadURL.mock.calls[0]![0]);
    expect(url.startsWith('data:text/html;charset=utf-8,')).toBe(true);
    const html = buildSplashHtml('en');
    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).toContain('role="status"');
    expect(html).toContain('prefers-reduced-motion: reduce');
  });
});
