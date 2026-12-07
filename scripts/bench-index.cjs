#!/usr/bin/env node
/**
 * Vault indexing benchmark (PLAN Part 2, K0.3; budgets in PRD V2.4.2).
 *
 * Generates deterministic synthetic vaults (default 1k and 10k notes of about
 * 20 KB each, the size the PRD budget assumes: 20 MB per 1,000 notes) with
 * front matter, headings, wikilinks, tags and tasks, then measures the K1
 * index (IndexBuilder, bundled on the fly with esbuild): cold build, reopen
 * from the shard cache, search latency and index heap. The run fails when a
 * PRD V2.4.2 budget is exceeded, so it can gate CI.
 *
 * Usage:
 *   npm run bench:index
 *   node scripts/bench-index.cjs --sizes 1000,10000 --runs 3 --out /path --keep
 *   node scripts/bench-index.cjs --note-kb 2          (smaller notes)
 *   node scripts/bench-index.cjs --no-enforce         (report only)
 *   node scripts/bench-index.cjs --indexer baseline   (K0 regex scan, for comparison)
 *   node scripts/bench-index.cjs --indexer ./path/to/indexer.cjs
 *     (module exporting `async buildIndex(rootDir) => { notes: number }`)
 *
 * Vaults go under --out, else $TMPDIR, else the OS temp folder; on machines
 * where /tmp is a small tmpfs point TMPDIR to a folder on disk.
 */
const { mkdtempSync, promises: fs } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { performance } = require('node:perf_hooks');

function parseArgs(argv) {
  const options = {
    sizes: [1000, 10000],
    runs: 3,
    out: null,
    keep: false,
    indexer: 'k1',
    noteKb: 20,
    enforce: true,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = () => {
      index += 1;
      if (index >= argv.length) throw new Error(`Missing value for ${arg}`);
      return argv[index];
    };
    if (arg === '--sizes')
      options.sizes = next()
        .split(',')
        .map((value) => Number(value));
    else if (arg === '--runs') options.runs = Number(next());
    else if (arg === '--out') options.out = resolve(next());
    else if (arg === '--indexer') {
      const value = next();
      options.indexer = value === 'k1' || value === 'baseline' ? value : resolve(value);
    } else if (arg === '--note-kb') options.noteKb = Number(next());
    else if (arg === '--no-enforce') options.enforce = false;
    else if (arg === '--keep') options.keep = true;
    else if (arg === '--help') {
      console.log(require('node:fs').readFileSync(__filename, 'utf-8').split('*/')[0]);
      process.exit(0);
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  if (options.sizes.some((size) => !Number.isInteger(size) || size < 1)) {
    throw new Error('--sizes takes positive integers, e.g. 1000,10000');
  }
  if (!Number.isInteger(options.runs) || options.runs < 1) {
    throw new Error('--runs takes a positive integer');
  }
  return options;
}

/** Small deterministic PRNG (mulberry32) so every run builds the same vault. */
function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORDS = (
  'local first note vault index link graph block query task journal template card ' +
  'canvas history script export import search property tag outline daily review ' +
  'project research decision meeting idea draft summary source reference archive'
).split(' ');
const TAGS = ['reading', 'method', 'people', 'project', 'idea', 'review', 'method/zettelkasten'];
const FOLDERS = ['pages', 'projects', 'journals', 'areas/work', 'areas/home', 'archive'];

function sentence(random, length) {
  const words = [];
  for (let index = 0; index < length; index += 1) {
    words.push(WORDS[Math.floor(random() * WORDS.length)]);
  }
  const text = words.join(' ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function noteName(index) {
  return `Note ${String(index).padStart(5, '0')}`;
}

async function generateVault(rootDir, size, noteKb) {
  const random = createRandom(size);
  for (const folder of FOLDERS) {
    await fs.mkdir(join(rootDir, ...folder.split('/')), { recursive: true });
  }
  let bytes = 0;
  for (let index = 0; index < size; index += 1) {
    const folder = FOLDERS[index % FOLDERS.length];
    const links = Array.from({ length: 1 + Math.floor(random() * 6) }, () =>
      // 2% of links point to notes that do not exist (unresolved links).
      random() < 0.02
        ? `[[Missing ${Math.floor(random() * 50)}]]`
        : `[[${noteName(Math.floor(random() * size))}]]`,
    );
    const tags = Array.from(
      { length: Math.floor(random() * 3) },
      () => `#${TAGS[Math.floor(random() * TAGS.length)]}`,
    );
    const paragraphs = Array.from({ length: 2 + Math.floor(random() * 6) }, () =>
      sentence(random, 12 + Math.floor(random() * 40)),
    );
    const tasks =
      random() < 0.3 ? `\n- [ ] ${sentence(random, 6)}\n- [x] ${sentence(random, 5)}\n` : '';
    let content =
      `---\ntype: ${folder.split('/')[0]}\ncreated: 2026-${String(1 + (index % 12)).padStart(2, '0')}-${String(1 + (index % 28)).padStart(2, '0')}\nrating: ${index % 5}\n---\n\n` +
      `# ${noteName(index)}\n\n${paragraphs[0]} ${links.join(' ')}\n\n## Details\n\n${paragraphs.slice(1).join('\n\n')}\n${tasks}\n${tags.join(' ')}\n`;
    if (noteKb > 0) {
      // Pad with prose until the note reaches the target size.
      const target = noteKb * 1024;
      const extra = ['\n## Notes\n'];
      let length = Buffer.byteLength(content);
      while (length < target) {
        const paragraph = `\n${sentence(random, 40 + Math.floor(random() * 40))}\n`;
        extra.push(paragraph);
        length += Buffer.byteLength(paragraph);
      }
      content += extra.join('');
    }
    bytes += Buffer.byteLength(content);
    await fs.writeFile(
      join(rootDir, ...folder.split('/'), `${noteName(index)}.md`),
      content,
      'utf-8',
    );
  }
  return bytes;
}

/** Baseline indexer: one pass over every note with regular expressions. */
async function baselineIndex(rootDir) {
  const entries = await fs.readdir(rootDir, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => join(entry.parentPath ?? entry.path, entry.name));
  const titles = new Set(files.map((file) => file.slice(file.lastIndexOf('/') + 1, -3)));
  let links = 0;
  let unresolved = 0;
  let tags = 0;
  let headings = 0;
  let tasks = 0;
  for (const file of files) {
    const text = await fs.readFile(file, 'utf-8');
    for (const match of text.matchAll(/\[\[([^\]|#^]+)[^\]]*\]\]/g)) {
      links += 1;
      if (!titles.has(match[1].trim())) unresolved += 1;
    }
    tags += (text.match(/(^|\s)#[\p{L}\p{N}_/-]+/gu) ?? []).length;
    headings += (text.match(/^#{1,6}\s/gm) ?? []).length;
    tasks += (text.match(/^\s*- \[[ xX]\]/gm) ?? []).length;
  }
  return { notes: files.length, links, unresolved, tags, headings, tasks };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** PRD V2.4.2 budgets, by vault size. */
const BUDGETS = {
  1000: { coldMs: 3000, reopenMs: 400 },
  10000: { coldMs: 30000, reopenMs: 2000, searchMs: 50, memoryMb: 150 },
};

/** Bundles scripts/bench/k1Indexer.ts with esbuild and returns its `measure`. */
async function loadK1Indexer(workDir) {
  const esbuild = require('esbuild');
  const outfile = join(workDir, 'k1-indexer.cjs');
  await esbuild.build({
    entryPoints: [join(__dirname, 'bench', 'k1Indexer.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    outfile,
    logLevel: 'warning',
  });
  return require(outfile).measure;
}

/** Compares one K1 result row with its budget; returns the violations. */
function checkBudget(row) {
  const budget = BUDGETS[row.notes];
  if (!budget) return [];
  const failures = [];
  if (row.coldMs > budget.coldMs) failures.push(`cold build ${row.coldMs} ms > ${budget.coldMs} ms`);
  if (row.reopenMs > budget.reopenMs) failures.push(`reopen ${row.reopenMs} ms > ${budget.reopenMs} ms`);
  if (budget.searchMs && row.searchMedianMs > budget.searchMs) {
    failures.push(`search ${row.searchMedianMs} ms > ${budget.searchMs} ms`);
  }
  if (budget.memoryMb && row.memoryMb > budget.memoryMb) {
    failures.push(`index heap ${row.memoryMb} MB > ${budget.memoryMb} MB`);
  }
  return failures.map((text) => `${row.notes} notes: ${text}`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const base = options.out ?? mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'doku-bench-'));
  await fs.mkdir(base, { recursive: true });
  const k1 = options.indexer === 'k1' ? await loadK1Indexer(base) : null;
  const legacy =
    options.indexer === 'baseline' ? baselineIndex : k1 ? null : require(options.indexer).buildIndex;
  const results = [];

  try {
    for (const size of options.sizes) {
      const vaultDir = join(base, `vault-${size}`);
      await fs.rm(vaultDir, { recursive: true, force: true });
      const generationStart = performance.now();
      const bytes = await generateVault(vaultDir, size, options.noteKb);
      const generationMs = performance.now() - generationStart;
      const row = {
        notes: size,
        megabytes: Number((bytes / 1024 / 1024).toFixed(2)),
        generationMs: Math.round(generationMs),
      };

      if (k1) {
        const runs = [];
        for (let run = 0; run < options.runs; run += 1) runs.push(await k1(vaultDir));
        if (runs.some((run) => run.notes !== size)) {
          throw new Error(`Index saw ${runs[0].notes} notes, expected ${size}`);
        }
        const pick = (key) => median(runs.map((run) => run[key]));
        Object.assign(row, {
          coldMs: Math.round(pick('coldMs')),
          reopenMs: Math.round(pick('reopenMs')),
          searchMedianMs: pick('searchMedianMs'),
          memoryMb: Math.round(pick('memoryMb')),
        });
      } else {
        const timings = [];
        let summary = null;
        for (let run = 0; run < options.runs; run += 1) {
          const start = performance.now();
          summary = await legacy(vaultDir);
          timings.push(performance.now() - start);
        }
        if (!summary || summary.notes !== size) {
          throw new Error(`Indexer saw ${summary?.notes} notes, expected ${size}`);
        }
        Object.assign(row, {
          indexMedianMs: Math.round(median(timings)),
          notesPerSecond: Math.round(size / (median(timings) / 1000)),
        });
      }
      results.push(row);
    }
  } finally {
    if (!options.keep) {
      // With --out only the generated vaults go; the folder itself is the user's.
      const targets = options.out
        ? [...options.sizes.map((size) => join(base, `vault-${size}`)), join(base, 'k1-indexer.cjs')]
        : [base];
      for (const target of targets) {
        await fs.rm(target, { recursive: true, force: true });
      }
    }
  }

  const indexerName = options.indexer;
  console.log(`Doku index benchmark, indexer: ${indexerName}, runs: ${options.runs}`);
  console.table(results);
  console.log(JSON.stringify({ indexer: indexerName, node: process.version, results }, null, 2));
  if (options.keep) console.log(`Vaults kept in ${base}`);

  const failures = k1 && options.enforce ? results.flatMap(checkBudget) : [];
  if (failures.length > 0) {
    console.error(`PRD V2.4.2 budget exceeded:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  if (k1 && options.enforce) console.log('PRD V2.4.2 budgets: OK');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
