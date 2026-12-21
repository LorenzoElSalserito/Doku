import { promises as fs } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export type DestinationProblem = 'invalid' | 'inside-source' | 'not-empty';

export class DestinationError extends Error {
  constructor(readonly problem: DestinationProblem) {
    super(problem);
  }
}

/**
 * The folder an import or export writes into: absolute, new or empty, and
 * neither inside `source` nor containing it (links resolved as the disk sees
 * them). Returns the resolved path; nothing is created.
 */
export async function checkEmptyDestination(source: string, destination: string): Promise<string> {
  if (!isAbsolute(destination)) throw new DestinationError('invalid');
  const target = resolve(destination);
  const real = async (path: string) => fs.realpath(path).catch(() => resolve(path));
  // The nearest folder that exists, as the disk names it (links resolved).
  let existing = target;
  while (!(await fs.stat(existing).catch(() => null))) {
    const parent = dirname(existing);
    if (parent === existing) throw new DestinationError('invalid');
    existing = parent;
  }
  const realTarget = join(await real(existing), relative(existing, target));
  const realSource = await real(source);
  const inside = (child: string, parent: string) =>
    child === parent || child.startsWith(parent.endsWith(sep) ? parent : `${parent}${sep}`);
  if (inside(realTarget, realSource) || inside(realSource, realTarget)) throw new DestinationError('inside-source');
  const stat = await fs.stat(target).catch(() => null);
  if (stat && (!stat.isDirectory() || (await fs.readdir(target)).length > 0)) throw new DestinationError('not-empty');
  return target;
}
