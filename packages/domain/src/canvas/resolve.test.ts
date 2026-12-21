import { describe, expect, it } from 'vitest';
import { applyTextEdits } from '../links/rename';
import { planCanvasLinkRewrites, resolveCanvasTarget } from './resolve';

const CANVASES = ['Boards/Trip.canvas', 'Work/Boards/Trip.canvas', 'Work/Plan.canvas', 'Map.canvas'];

describe('canvas links from notes', () => {
  it('finds a canvas by file name, ignoring case', () => {
    expect(resolveCanvasTarget('map.CANVAS', 'Notes/a.md', CANVASES)).toEqual({ status: 'resolved', path: 'Map.canvas' });
    expect(resolveCanvasTarget('Plan.canvas', 'a.md', CANVASES)).toEqual({ status: 'resolved', path: 'Work/Plan.canvas' });
  });

  it('takes the nearest of two canvases with the same name, and reports a tie', () => {
    expect(resolveCanvasTarget('Trip.canvas', 'Work/notes.md', CANVASES)).toEqual({ status: 'resolved', path: 'Work/Boards/Trip.canvas' });
    expect(resolveCanvasTarget('Trip.canvas', 'Boards/x.md', CANVASES)).toEqual({ status: 'resolved', path: 'Boards/Trip.canvas' });
    expect(resolveCanvasTarget('Trip.canvas', 'Other/x.md', ['A/Trip.canvas', 'B/Trip.canvas'])).toEqual({
      status: 'ambiguous',
      candidates: ['A/Trip.canvas', 'B/Trip.canvas'],
    });
  });

  it('keeps to the folders written in the link', () => {
    expect(resolveCanvasTarget('work/boards/Trip.canvas', 'x.md', CANVASES)).toEqual({ status: 'resolved', path: 'Work/Boards/Trip.canvas' });
    expect(resolveCanvasTarget('Nope/Trip.canvas', 'x.md', CANVASES)).toEqual({ status: 'missing' });
  });

  it('tries a path relative to the note last, and refuses what is not a canvas', () => {
    expect(resolveCanvasTarget('../Map.canvas', 'Notes/a.md', CANVASES)).toEqual({ status: 'resolved', path: 'Map.canvas' });
    expect(resolveCanvasTarget('Missing.canvas', 'a.md', CANVASES)).toEqual({ status: 'missing' });
    expect(resolveCanvasTarget('Trip', 'a.md', CANVASES)).toEqual({ status: 'missing' });
  });
});

describe('planCanvasLinkRewrites', () => {
  const rewrite = (source: string, fromPath: string, toPath: string) => {
    const after = CANVASES.map((path) => (path === fromPath ? toPath : path));
    return applyTextEdits(
      source,
      planCanvasLinkRewrites({ source, sourcePath: 'Notes/a.md', fromPath, toPath, before: CANVASES, after }),
    );
  };

  it('keeps the bare name while it still finds the canvas, else writes its path', () => {
    expect(rewrite('![[Map.canvas|map]] and [[Map.canvas]]', 'Map.canvas', 'Atlas/World.canvas')).toBe(
      '![[World.canvas|map]] and [[World.canvas]]',
    );
    // Another Trip.canvas stays: the bare name would be ambiguous.
    expect(rewrite('![[Work/Boards/Trip.canvas]]', 'Work/Boards/Trip.canvas', 'Work/Trip.canvas')).toBe('![[Work/Trip.canvas]]');
  });

  it('writes Markdown links relative to the note, encoded or in angle brackets as written', () => {
    expect(rewrite('[m](../Map.canvas) [n](<../Map.canvas>)', 'Map.canvas', 'Big maps/Map.canvas')).toBe(
      '[m](../Big%20maps/Map.canvas) [n](<../Big maps/Map.canvas>)',
    );
  });

  it('leaves links to other canvases and notes alone', () => {
    const source = '![[Plan.canvas]] [[Map]] [[Boards/Trip.canvas]]';
    expect(rewrite(source, 'Map.canvas', 'World.canvas')).toBe(source);
  });
});
