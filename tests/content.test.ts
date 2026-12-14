import { describe, expect, it } from 'vitest';
import { ALL_AUTHORED, ALL_TERMS, REGIONS, TERM_BY_ID } from '../src/content';
import { AI_OR_NOT, PIPELINES, SORT_SETS } from '../src/content/minigames';

describe('content bank', () => {
  it('has 12 regions with terms, questions and 3 lore entries each', () => {
    expect(REGIONS).toHaveLength(12);
    for (const r of REGIONS) {
      expect(r.terms.length, r.id).toBeGreaterThanOrEqual(20);
      expect(r.questions.length, r.id).toBeGreaterThanOrEqual(10);
      expect(r.lore, r.id).toHaveLength(3);
    }
  });

  it('term ids are unique', () => {
    const ids = ALL_TERMS.map((t) => t.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes).toEqual([]);
  });

  it('related links and question termIds resolve', () => {
    const missing: string[] = [];
    for (const t of ALL_TERMS) for (const r of t.related) if (!TERM_BY_ID[r]) missing.push(`${t.id} -> ${r}`);
    for (const q of ALL_AUTHORED) if (q.termId && !TERM_BY_ID[q.termId]) missing.push(`${q.id} -> ${q.termId}`);
    expect(missing).toEqual([]);
  });

  it('every region has terms in tiers 1-3 at least', () => {
    for (const r of REGIONS) {
      const tiers = new Set(r.terms.map((t) => t.tier));
      for (const tier of [1, 2, 3]) expect(tiers.has(tier as 1), `${r.id} tier ${tier}`).toBe(true);
    }
  });

  it('multiple-choice questions have 3 distinct wrong answers', () => {
    for (const q of ALL_AUTHORED) {
      if (q.kind !== 'mc') continue;
      expect(q.wrong.length, q.id).toBe(3);
      expect(new Set([q.correct, ...q.wrong]).size, q.id).toBe(4);
    }
  });

  it('mini-game data is well formed', () => {
    for (const s of SORT_SETS) for (const [, b] of s.items) expect(b).toBeLessThan(s.buckets.length);
    expect(AI_OR_NOT.length).toBeGreaterThanOrEqual(30);
    for (const p of PIPELINES) expect(p.steps.length).toBeGreaterThanOrEqual(4);
  });
});
