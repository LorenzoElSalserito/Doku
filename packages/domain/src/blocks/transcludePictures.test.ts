import { describe, expect, it } from 'vitest';
import { expandTransclusions } from './transclude';

const LABELS = { from: 'From {{title}}', loop: 'Embed loop stopped', missing: 'Embedded note not found' };

describe('pictures in printed notes', () => {
  it('leaves a picture embed for the export to draw, and still expands note embeds', async () => {
    const resolve = async () => ({ path: 'Shared.md', title: 'Shared', markdown: 'Shared text.' });
    const printed = await expandTransclusions('![[map.png]]\n\n![[Photos/Trip.JPG|300]]\n\n![[Shared]]', resolve, LABELS, 'Home.md');
    expect(printed).toBe('![[map.png]]\n\n![[Photos/Trip.JPG|300]]\n\n> **From Shared**\n>\n> Shared text.');
  });
});
