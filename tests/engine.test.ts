import { describe, expect, it } from 'vitest';
import { ALL_TERMS, REGIONS, TERM_BY_ID } from '../src/content';
import { ALL_NODES, regionNodes, starsFor } from '../src/core/campaign';
import { encodeChallenge, parseChallenge } from '../src/core/challenge';
import { newProfile } from '../src/core/profile';
import { bumpStreak, levelInfo, liveStreak, xpForNext } from '../src/core/progress';
import { questsForWeek } from '../src/core/quests';
import { buildQuiz, buildTieredQuiz, DAILY_MIX, DERIVED_KINDS, deriveQuestion, maskTerm } from '../src/core/questions';
import { hashString, makeRng } from '../src/core/rng';
import { mastery, newCard, review } from '../src/core/srs';

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = makeRng(42), b = makeRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('questions', () => {
  it('every derived question has a valid answer and distinct choices', () => {
    const rng = makeRng(1);
    for (const term of ALL_TERMS) {
      for (const kind of DERIVED_KINDS) {
        const q = deriveQuestion(term, kind, rng);
        expect(q.answerIndex, `${term.id} ${kind}`).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex).toBeLessThan(q.choices.length);
        expect(new Set(q.choices).size, `${term.id} ${kind} ${q.choices}`).toBe(q.choices.length);
      }
    }
  });

  it('masks the answer term in its own definition', () => {
    const t = TERM_BY_ID['artificial-intelligence'];
    expect(maskTerm('Artificial Intelligence (AI) is neat; AI rocks', t)).not.toMatch(/\bAI\b|Artificial Intelligence/);
    expect(maskTerm('Overfitting happens', TERM_BY_ID['overfitting'])).toContain('▢');
    // qualifiers in parentheses are not masked
    expect(maskTerm('in a neuron', TERM_BY_ID['bias-term'])).toBe('in a neuron');
  });

  it('daily quiz is identical for the same seed and has 10 questions', () => {
    const a = buildTieredQuiz(makeRng(hashString('daily:2026-12-14')), DAILY_MIX);
    const b = buildTieredQuiz(makeRng(hashString('daily:2026-12-14')), DAILY_MIX);
    expect(a).toHaveLength(10);
    expect(a.map((q) => [q.id, q.choices, q.answerIndex])).toEqual(b.map((q) => [q.id, q.choices, q.answerIndex]));
  });

  it('buildQuiz returns the requested count', () => {
    const qs = buildQuiz({ terms: REGIONS[0].terms.slice(0, 5), count: 10, rng: makeRng(3) });
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.id)).size).toBe(10);
  });
});

describe('srs', () => {
  it('grows intervals with good answers and resets on lapses', () => {
    let c = newCard(100);
    c = review(c, 2, 101); expect(c.interval).toBe(1);
    c = review(c, 2, 102); expect(c.interval).toBe(4);
    c = review(c, 2, 106); expect(c.interval).toBeGreaterThanOrEqual(10);
    c = review(c, 3, 116); expect(c.interval).toBeGreaterThanOrEqual(21);
    expect(mastery(c)).toBe(4);
    c = review(c, 0, 140); expect(c.interval).toBe(1); expect(c.lapses).toBe(1);
  });
});

describe('progression', () => {
  it('levels up at the right thresholds', () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(xpForNext(1)).level).toBe(2);
    expect(levelInfo(10_000_000).level).toBe(100);
  });

  it('tracks streaks with freezes', () => {
    const p = newProfile('t', '🤖');
    p.streak.freezes = 1;
    bumpStreak(p, 10); expect(p.streak.current).toBe(1);
    bumpStreak(p, 11); expect(p.streak.current).toBe(2);
    bumpStreak(p, 11); expect(p.streak.current).toBe(2);
    expect(bumpStreak(p, 13)).toBe(1); // one missed day covered
    expect(p.streak.current).toBe(3);
    expect(liveStreak(p, 16)).toBe(0);
    bumpStreak(p, 16); expect(p.streak.current).toBe(1);
    expect(p.streak.best).toBe(3);
  });

  it('boss stars depend on mistakes', () => {
    expect(starsFor(1, 'boss', 0)).toBe(3);
    expect(starsFor(0.8, 'boss', 3)).toBe(0);
    expect(starsFor(0.5, 'quiz', 5)).toBe(0);
  });

  it('weekly quests are 3 distinct events', () => {
    const qs = questsForWeek('W20000');
    expect(qs).toHaveLength(3);
    expect(new Set(qs.map((q) => q.event)).size).toBe(3);
  });
});

describe('campaign', () => {
  it('every region has lessons, quizzes and a boss covering all terms', () => {
    for (const r of REGIONS) {
      const nodes = regionNodes(r);
      expect(nodes.at(-1)!.kind).toBe('boss');
      expect(nodes.some((n) => n.kind === 'quiz')).toBe(true);
      const lessonTerms = nodes.filter((n) => n.kind === 'lesson').flatMap((n) => n.terms.map((t) => t.id));
      expect(new Set(lessonTerms).size).toBe(r.terms.length);
    }
    expect(ALL_NODES.length).toBeGreaterThan(100);
  });
});

describe('challenge codes', () => {
  it('round-trips', () => {
    const code = encodeChallenge(4294967295, 8);
    expect(parseChallenge(code)).toEqual({ seed: 4294967295, score: 8 });
    expect(parseChallenge(code.toLowerCase())).toEqual({ seed: 4294967295, score: 8 });
    expect(parseChallenge('nope!')).toBeNull();
  });
});

import { generateCrossword, wordCells } from '../src/core/crossword';

describe('crossword', () => {
  it('generates valid, consistent grids', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const cw = generateCrossword(ALL_TERMS, makeRng(seed), 7);
      expect(cw, `seed ${seed}`).not.toBeNull();
      for (const w of cw!.words) {
        wordCells(w).forEach(([r, c], i) => expect(cw!.grid[r][c]).toBe(w.answer[i]));
        expect(w.clue.length).toBeGreaterThan(10);
      }
    }
  });
});
