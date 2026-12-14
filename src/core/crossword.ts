import type { Term } from '../content/types';
import { maskTerm, nameVariants } from './questions';
import { type Rng, shuffle } from './rng';

export interface CwWord {
  answer: string;
  clue: string;
  termId: string;
  row: number;
  col: number;
  dir: 'across' | 'down';
  num: number;
}

export interface Crossword {
  rows: number;
  cols: number;
  /** Solution letters; '' for blocks. */
  grid: string[][];
  words: CwWord[];
}

/** Best single-token answer for a term (3–10 letters), or null if none fits. */
export function answerFor(term: Term): string | null {
  // Prefer the full name; multi-word names are joined, crossword-style ("Data Bias" -> DATABIAS).
  for (const v of nameVariants(term)) {
    const clean = v.toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length >= 3 && clean.length <= 10) return clean;
  }
  return null;
}

const SIZE = 13;

interface Placed { answer: string; row: number; col: number; dir: 'across' | 'down'; term: Term }

function canPlace(grid: string[][], word: string, row: number, col: number, dir: 'across' | 'down'): number {
  const dr = dir === 'down' ? 1 : 0;
  const dc = dir === 'across' ? 1 : 0;
  const endR = row + dr * (word.length - 1);
  const endC = col + dc * (word.length - 1);
  if (row < 0 || col < 0 || endR >= SIZE || endC >= SIZE) return -1;
  // Cells just before and after the word must be empty.
  const br = row - dr, bc = col - dc, ar = endR + dr, ac = endC + dc;
  if (br >= 0 && bc >= 0 && grid[br][bc]) return -1;
  if (ar < SIZE && ac < SIZE && grid[ar][ac]) return -1;
  let crossings = 0;
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i, c = col + dc * i;
    const cell = grid[r][c];
    if (cell) {
      if (cell !== word[i]) return -1;
      crossings++;
    } else {
      // Side neighbours must be empty, or words would touch side by side.
      const n1 = dir === 'across' ? grid[r - 1]?.[c] : grid[r]?.[c - 1];
      const n2 = dir === 'across' ? grid[r + 1]?.[c] : grid[r]?.[c + 1];
      if (n1 || n2) return -1;
    }
  }
  return crossings;
}

function place(grid: string[][], p: Placed) {
  for (let i = 0; i < p.answer.length; i++) {
    const r = p.row + (p.dir === 'down' ? i : 0);
    const c = p.col + (p.dir === 'across' ? i : 0);
    grid[r][c] = p.answer[i];
  }
}

export function generateCrossword(terms: Term[], rng: Rng, target = 8): Crossword | null {
  const candidates = shuffle(
    terms.map((t) => ({ t, a: answerFor(t) })).filter((x): x is { t: Term; a: string } => Boolean(x.a)),
    rng,
  );
  // Unique answers only.
  const seen = new Set<string>();
  const words = candidates.filter((x) => (seen.has(x.a) ? false : (seen.add(x.a), true)));
  if (words.length < 4) return null;
  words.sort((a, b) => b.a.length - a.a.length);

  const grid: string[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
  const placed: Placed[] = [];
  const first = words.shift()!;
  const start = { answer: first.a, row: Math.floor(SIZE / 2), col: Math.floor((SIZE - first.a.length) / 2), dir: 'across' as const, term: first.t };
  place(grid, start);
  placed.push(start);

  for (const w of words) {
    if (placed.length >= target) break;
    let best: Placed | null = null;
    let bestScore = 0;
    for (const p of placed) {
      for (let i = 0; i < p.answer.length; i++) {
        for (let j = 0; j < w.a.length; j++) {
          if (p.answer[i] !== w.a[j]) continue;
          const dir = p.dir === 'across' ? 'down' : 'across';
          const pr = p.row + (p.dir === 'down' ? i : 0);
          const pc = p.col + (p.dir === 'across' ? i : 0);
          const row = dir === 'down' ? pr - j : pr;
          const col = dir === 'across' ? pc - j : pc;
          const score = canPlace(grid, w.a, row, col, dir);
          if (score > bestScore || (score === bestScore && score > 0 && rng() < 0.3)) {
            bestScore = score;
            best = { answer: w.a, row, col, dir, term: w.t };
          }
        }
      }
    }
    if (best && bestScore > 0) {
      place(grid, best);
      placed.push(best);
    }
  }
  if (placed.length < 4) return null;

  // Crop to used area.
  let minR = SIZE, maxR = 0, minC = SIZE, maxC = 0;
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (grid[r][c]) {
    minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c);
  }
  const cropped = grid.slice(minR, maxR + 1).map((row) => row.slice(minC, maxC + 1));

  // Number words in reading order.
  const starts = placed
    .map((p) => ({ ...p, row: p.row - minR, col: p.col - minC }))
    .sort((a, b) => a.row - b.row || a.col - b.col);
  const numAt = new Map<string, number>();
  let n = 0;
  const out: CwWord[] = starts.map((p) => {
    const k = `${p.row},${p.col}`;
    if (!numAt.has(k)) numAt.set(k, ++n);
    return { answer: p.answer, row: p.row, col: p.col, dir: p.dir, num: numAt.get(k)!, termId: p.term.id, clue: maskTerm(p.term.def, p.term) };
  });
  return { rows: cropped.length, cols: cropped[0].length, grid: cropped, words: out };
}

export function wordCells(w: CwWord): [number, number][] {
  return Array.from({ length: w.answer.length }, (_, i) => [w.row + (w.dir === 'down' ? i : 0), w.col + (w.dir === 'across' ? i : 0)]);
}
