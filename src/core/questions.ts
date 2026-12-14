import { ALL_AUTHORED, ALL_TERMS, TERM_BY_ID } from '../content';
import type { Authored, PlayQuestion, Term, Tier } from '../content/types';
import { type Rng, pick, sample, shuffle } from './rng';

export type DerivedKind = 'def2term' | 'term2def' | 'example2term' | 'tf';
export const DERIVED_KINDS: DerivedKind[] = ['def2term', 'term2def', 'example2term', 'tf'];

const MASK = '▢▢▢';

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Variants of a term's name to hide when the term itself is the answer. */
export function nameVariants(term: Term): string[] {
  const out = new Set<string>();
  const base = term.term.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  out.add(base);
  // Parenthetical aliases like "(AI)" or "(GOFAI)", but not qualifiers like "(in RL)", "(1956)" or "(Model)".
  for (const m of term.term.matchAll(/\(([^)]+)\)/g)) {
    const alias = m[1];
    if (/^[A-Z][A-Za-z0-9\- ]*$/.test(alias) && !['Model', 'Data'].includes(alias)) out.add(alias);
  }
  out.add(base.replace(/^The\s+/i, ''));
  return [...out].filter((v) => v.length >= 2).sort((a, b) => b.length - a.length);
}

export function maskTerm(text: string, term: Term): string {
  let out = text;
  for (const v of nameVariants(term)) {
    const re = new RegExp(`(^|[^\\w])${escapeRe(v)}(s|es)?(?=$|[^\\w])`, 'gi');
    out = out.replace(re, (_m, pre) => `${pre}${MASK}`);
  }
  return out;
}

export function displayName(term: Term): string {
  return term.term;
}

function distractorTerms(term: Term, rng: Rng, n = 3): Term[] {
  const sameRegion = ALL_TERMS.filter((t) => t.region === term.region && t.id !== term.id);
  const close = sameRegion.filter((t) => Math.abs(t.tier - term.tier) <= 1);
  const pool = close.length >= n ? close : sameRegion.length >= n ? sameRegion : ALL_TERMS.filter((t) => t.id !== term.id);
  return sample(pool, n, rng);
}

function mcFrom(
  id: string,
  term: Term,
  label: string,
  prompt: string,
  correct: string,
  wrongs: string[],
  explain: string,
  rng: Rng,
): PlayQuestion {
  const choices = shuffle([correct, ...wrongs], rng);
  return {
    id,
    kind: 'mc',
    tier: term.tier,
    region: term.region,
    label,
    prompt,
    choices,
    answerIndex: choices.indexOf(correct),
    explain,
    termId: term.id,
  };
}

export function deriveQuestion(term: Term, kind: DerivedKind, rng: Rng): PlayQuestion {
  const others = distractorTerms(term, rng);
  const explainDef = `${term.term}: ${term.def}`;
  switch (kind) {
    case 'def2term':
      return mcFrom(`d:${term.id}:def2term`, term, 'Which term matches this definition?', maskTerm(term.def, term), term.term, others.map((t) => t.term), explainDef, rng);
    case 'term2def':
      return mcFrom(`d:${term.id}:term2def`, term, 'What does this term mean?', term.term, term.simple, others.map((t) => t.simple), explainDef, rng);
    case 'example2term':
      return mcFrom(`d:${term.id}:example2term`, term, 'This is an example of…', maskTerm(term.example, term), term.term, others.map((t) => t.term), `${term.term} — ${term.simple} Example: ${term.example}`, rng);
    case 'tf': {
      const truthful = rng() < 0.5;
      const shown = truthful ? term : others[0];
      const prompt = `“${term.term}” means: ${maskTerm(shown.def, shown)}`;
      const choices = ['True', 'False'];
      return {
        id: `d:${term.id}:tf`,
        kind: 'tf',
        tier: term.tier,
        region: term.region,
        label: 'True or false?',
        prompt,
        choices,
        answerIndex: truthful ? 0 : 1,
        explain: truthful ? explainDef : `That definition describes “${shown.term}”. ${explainDef}`,
        termId: term.id,
      };
    }
  }
}

export function fromAuthored(q: Authored, rng: Rng): PlayQuestion {
  if (q.kind === 'tf') {
    return {
      id: q.id,
      kind: 'tf',
      tier: q.tier,
      region: q.region,
      label: 'True or false?',
      prompt: q.prompt,
      choices: ['True', 'False'],
      answerIndex: q.answer ? 0 : 1,
      explain: q.explain,
      termId: q.termId,
    };
  }
  const choices = shuffle([q.correct, ...q.wrong], rng);
  return {
    id: q.id,
    kind: 'mc',
    tier: q.tier,
    region: q.region,
    label: 'Choose the best answer',
    prompt: q.prompt,
    choices,
    answerIndex: choices.indexOf(q.correct),
    explain: q.explain,
    termId: q.termId,
  };
}

export interface QuizSpec {
  terms: Term[];
  count: number;
  rng: Rng;
  /** Fraction of questions drawn from authored questions when available. */
  authoredShare?: number;
  /** Authored questions eligible for this quiz. Defaults to those linked to `terms`. */
  authored?: Authored[];
  kinds?: DerivedKind[];
}

/** Build a quiz mixing hand-written and term-derived questions without repeating a term when possible. */
export function buildQuiz({ terms, count, rng, authoredShare = 0.3, authored, kinds = DERIVED_KINDS }: QuizSpec): PlayQuestion[] {
  const termIds = new Set(terms.map((t) => t.id));
  const eligible = authored ?? ALL_AUTHORED.filter((q) => q.termId && termIds.has(q.termId));
  const nAuthored = Math.min(eligible.length, Math.round(count * authoredShare));
  const out: PlayQuestion[] = sample(eligible, nAuthored, rng).map((q) => fromAuthored(q, rng));
  const used = new Set(out.map((q) => q.termId));
  let pool = shuffle(terms.filter((t) => !used.has(t.id)), rng);
  while (out.length < count && terms.length > 0) {
    if (pool.length === 0) pool = shuffle(terms, rng);
    const term = pool.pop()!;
    out.push(deriveQuestion(term, pick(kinds, rng), rng));
  }
  return shuffle(out, rng).map((q, i) => ({ ...q, id: `${q.id}#${i}` }));
}

/** Daily-style tiered selection from the whole bank. */
export function buildTieredQuiz(rng: Rng, mix: Record<Tier, number>): PlayQuestion[] {
  const out: PlayQuestion[] = [];
  for (const tier of [1, 2, 3, 4] as Tier[]) {
    const n = mix[tier];
    if (!n) continue;
    const terms = sample(ALL_TERMS.filter((t) => t.tier === tier), n, rng);
    for (const term of terms) {
      const authored = ALL_AUTHORED.filter((q) => q.termId === term.id);
      if (authored.length && rng() < 0.35) out.push(fromAuthored(pick(authored, rng), rng));
      else out.push(deriveQuestion(term, pick(DERIVED_KINDS, rng), rng));
    }
  }
  // Easy-to-hard ordering keeps the daily approachable.
  return out.sort((a, b) => a.tier - b.tier).map((q, i) => ({ ...q, id: `${q.id}#${i}` }));
}

export const DAILY_MIX: Record<Tier, number> = { 1: 4, 2: 3, 3: 2, 4: 1 };

export function termOf(q: PlayQuestion): Term | undefined {
  return q.termId ? TERM_BY_ID[q.termId] : undefined;
}
