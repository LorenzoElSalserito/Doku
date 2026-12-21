import { describe, expect, it, vi } from 'vitest';
import { placePictures, type PicturePlaces } from './book';

/** A note printed on its own shows the pictures the preview shows. */
describe('placePictures', () => {
  const places = (): PicturePlaces => ({
    embedded: vi.fn((target: string) => ({ 'coast.jpg': '/vault/Photos/coast.jpg' })[target] ?? null),
    relative: vi.fn((target: string) => (target === 'lost.png' ? null : `/vault/Atlas/${target}`)),
  });

  it('points relative pictures and picture embeds at their file', () => {
    const note = '---\ntitle: Plan\n---\n# Plan\n\n![Map](img/map.png)\n\n![[coast.jpg]] and ![[coast.jpg|The coast]]\n';
    expect(placePictures('Atlas/Plan.md', note, places())).toBe(
      '---\ntitle: Plan\n---\n# Plan\n\n![Map](</vault/Atlas/img/map.png>)\n\n![](</vault/Photos/coast.jpg>) and ![The coast](</vault/Photos/coast.jpg>)\n',
    );
  });

  it('asks each place only about its own kind of picture', () => {
    const asked = places();
    placePictures('Atlas/Plan.md', '![[coast.jpg]] ![M](coast.jpg) ![[Other note]]\n', asked);
    expect(asked.embedded).toHaveBeenCalledTimes(1);
    expect(asked.embedded).toHaveBeenCalledWith('coast.jpg');
    expect(asked.relative).toHaveBeenCalledTimes(1);
    expect(asked.relative).toHaveBeenCalledWith('coast.jpg');
  });

  it('leaves web pictures, note embeds, code and unplaced pictures as written', () => {
    const note = '![Web](https://x.org/a.png) ![[Other note]] ![[notes.pdf]] ![[gone.png]] ![Gone](lost.png)\n\n```\n![Map](img/map.png)\n```\n';
    expect(placePictures('Atlas/Plan.md', note, places())).toBe(note);
  });

  it('writes a path pandoc reads whole', () => {
    const odd = { embedded: () => null, relative: () => '/vault/a #1?<b>.png' };
    expect(placePictures('a.md', '![A](<a b.png>)\n', odd)).toBe('![A](</vault/a %231%3F%3Cb%3E.png>)\n');
  });

  it('keeps the text unchanged when there is nothing to place', () => {
    const note = 'Plain\r\ntext\r\n';
    expect(placePictures('a.md', note, places())).toBe(note);
  });
});
