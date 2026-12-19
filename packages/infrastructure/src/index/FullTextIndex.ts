/**
 * In-memory inverted index with BM25 ranking (PRD V2.4.1, V2.4.2; PLAN K1.2).
 *
 * Owns: postings (token -> document -> term frequency) and document lengths.
 * Exposes: add/remove/replace a document, ranked search.
 * Does not: tokenize (callers pass tokens from `@doku/domain`), touch the
 * disk, or keep positions. Positions arrive with phrase search in K3; term
 * frequencies alone keep a 10k-note vault well under the 150 MB budget.
 */

/** Term frequencies of one document: `[token, count]` pairs. */
export type TermFrequencies = ReadonlyArray<readonly [string, number]>;

export interface FullTextHit {
  key: string;
  score: number;
}

const K1 = 1.2;
const B = 0.75;

/** Counts tokens into `[token, count]` pairs, sorted for stable caches. */
export function countTerms(tokens: Iterable<string>): [string, number][] {
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

export class FullTextIndex {
  private readonly postings = new Map<string, Map<number, number>>();
  private readonly docTerms = new Map<number, TermFrequencies>();
  private readonly docLength = new Map<number, number>();
  private readonly idOf = new Map<string, number>();
  private readonly keyOf = new Map<number, string>();
  private nextId = 0;
  private totalLength = 0;

  get size(): number {
    return this.docLength.size;
  }

  /** Adds or replaces the document `key`. */
  set(key: string, terms: TermFrequencies): void {
    this.remove(key);
    const id = this.nextId++;
    this.idOf.set(key, id);
    this.keyOf.set(id, key);
    let length = 0;
    for (const [token, count] of terms) {
      let docs = this.postings.get(token);
      if (!docs) {
        docs = new Map();
        this.postings.set(token, docs);
      }
      docs.set(id, count);
      length += count;
    }
    this.docTerms.set(id, terms);
    this.docLength.set(id, length);
    this.totalLength += length;
  }

  remove(key: string): void {
    const id = this.idOf.get(key);
    if (id === undefined) return;
    for (const [token] of this.docTerms.get(id) ?? []) {
      const docs = this.postings.get(token);
      if (!docs) continue;
      docs.delete(id);
      if (docs.size === 0) this.postings.delete(token);
    }
    this.totalLength -= this.docLength.get(id) ?? 0;
    this.docTerms.delete(id);
    this.docLength.delete(id);
    this.idOf.delete(key);
    this.keyOf.delete(id);
  }

  /** Whether document `key` contains `token` (exact, not as a prefix). */
  has(key: string, token: string): boolean {
    const id = this.idOf.get(key);
    return id !== undefined && this.postings.get(token)?.has(id) === true;
  }

  clear(): void {
    this.postings.clear();
    this.docTerms.clear();
    this.docLength.clear();
    this.idOf.clear();
    this.keyOf.clear();
    this.totalLength = 0;
  }

  /**
   * Ranks documents containing every query token (AND). The last token also
   * matches as a prefix, so results appear while the user is still typing.
   */
  search(queryTokens: readonly string[], limit = 50): FullTextHit[] {
    const unique = [...new Set(queryTokens)].filter(Boolean);
    if (unique.length === 0 || this.size === 0) return [];
    const last = unique[unique.length - 1];
    const exact = unique.slice(0, -1);

    const groups: Map<number, number>[][] = exact.map((token) => {
      const docs = this.postings.get(token);
      return docs ? [docs] : [];
    });
    const lastGroup: Map<number, number>[] = [];
    if (last.length >= 2) {
      for (const [token, docs] of this.postings) {
        if (token.startsWith(last)) lastGroup.push(docs);
      }
    } else {
      const docs = this.postings.get(last);
      if (docs) lastGroup.push(docs);
    }
    groups.push(lastGroup);
    if (groups.some((group) => group.length === 0)) return [];

    const n = this.size;
    const avgLength = this.totalLength / n || 1;
    let candidates: Map<number, number> | null = null;
    // Smallest group first keeps the intersection cheap.
    const ordered = [...groups].sort((a, b) => groupSize(a) - groupSize(b));
    for (const group of ordered) {
      const next = new Map<number, number>();
      const df = groupSize(group);
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      for (const docs of group) {
        for (const [id, tf] of docs) {
          if (candidates && !candidates.has(id)) continue;
          const length = this.docLength.get(id) ?? 0;
          const score = (idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * length) / avgLength));
          const base = next.get(id) ?? candidates?.get(id) ?? 0;
          next.set(id, base + score);
        }
      }
      candidates = next;
      if (candidates.size === 0) return [];
    }

    const hits: FullTextHit[] = [];
    for (const [id, score] of candidates ?? []) {
      const key = this.keyOf.get(id);
      if (key !== undefined) hits.push({ key, score });
    }
    hits.sort((a, b) => b.score - a.score || (a.key < b.key ? -1 : 1));
    return hits.slice(0, limit);
  }
}

function groupSize(group: Map<number, number>[]): number {
  let total = 0;
  for (const docs of group) total += docs.size;
  return total;
}
