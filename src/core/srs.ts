/** Spaced repetition: a compact SM-2 variant. Intervals are in days. */

export interface Card {
  ease: number;
  interval: number;
  reps: number;
  lapses: number;
  due: number; // day number
  seen: number; // day first seen
  lastReview?: number;
}

export type Grade = 0 | 1 | 2 | 3; // again | hard | good | easy

export function newCard(today: number): Card {
  return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today + 1, seen: today };
}

export function review(card: Card, grade: Grade, today: number): Card {
  const c = { ...card, lastReview: today };
  if (grade === 0) {
    c.reps = 0;
    c.lapses += 1;
    c.interval = 1;
    c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = today + 1;
    return c;
  }
  c.reps += 1;
  if (c.reps === 1) c.interval = grade === 3 ? 3 : 1;
  else if (c.reps === 2) c.interval = grade === 1 ? 3 : grade === 2 ? 4 : 6;
  else {
    const mult = grade === 1 ? 1.2 : grade === 3 ? c.ease * 1.3 : c.ease;
    c.interval = Math.max(c.interval + 1, Math.round(c.interval * mult));
  }
  c.ease = Math.min(3.0, Math.max(1.3, c.ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0)));
  c.interval = Math.min(c.interval, 365);
  c.due = today + c.interval;
  return c;
}

/** Quiz answers nudge the schedule: misses become lapses, hits count as "good" if the card was due. */
export function applyQuizAnswer(card: Card, correct: boolean, today: number): Card {
  if (!correct) return review(card, 0, today);
  if (card.due <= today) return review(card, 2, today);
  return card;
}

export type MasteryLevel = 0 | 1 | 2 | 3 | 4;
export const MASTERY_NAMES = ['New', 'Learning', 'Familiar', 'Strong', 'Mastered'] as const;

export function mastery(card: Card | undefined): MasteryLevel {
  if (!card || card.reps === 0) return card ? 1 : 0;
  if (card.interval >= 21) return 4;
  if (card.interval >= 10) return 3;
  if (card.interval >= 4) return 2;
  return 1;
}

export function isDue(card: Card, today: number): boolean {
  return card.due <= today;
}
