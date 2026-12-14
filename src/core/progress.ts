import type { Profile } from './profile';

export const MAX_LEVEL = 100;

/** XP needed to go from `level` to `level + 1`. */
export function xpForNext(level: number): number {
  return 100 + 25 * (level - 1);
}

export function levelInfo(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let rest = xp;
  while (level < MAX_LEVEL && rest >= xpForNext(level)) {
    rest -= xpForNext(level);
    level++;
  }
  return { level, into: rest, need: level >= MAX_LEVEL ? 0 : xpForNext(level) };
}

const TITLES: [number, string][] = [
  [1, 'Script Kiddie'],
  [5, 'Bit Tinkerer'],
  [10, 'Data Wrangler'],
  [15, 'Pattern Spotter'],
  [20, 'Model Builder'],
  [30, 'Neural Navigator'],
  [40, 'Gradient Surfer'],
  [50, 'Transformer Tamer'],
  [60, 'Prompt Wizard'],
  [70, 'Agent Architect'],
  [80, 'Alignment Guardian'],
  [90, 'Frontier Pioneer'],
  [100, 'Singularity'],
];

export function titleFor(level: number): string {
  let t = TITLES[0][1];
  for (const [lv, name] of TITLES) if (level >= lv) t = name;
  return t;
}

export function nextTitle(level: number): [number, string] | undefined {
  return TITLES.find(([lv]) => lv > level);
}

/** Points for one correct answer, with a bonus for harder tiers and combos. */
export function answerXp(tier: number, combo: number): number {
  return 10 + 3 * (tier - 1) + Math.min(10, Math.floor(combo / 3) * 2);
}

/**
 * Record that the player completed today's daily. Missing days are covered by streak freezes when available.
 * Returns how many freezes were used.
 */
export function bumpStreak(p: Profile, today: number): number {
  const s = p.streak;
  if (s.lastDay === today) return 0;
  let used = 0;
  if (s.lastDay === today - 1) s.current += 1;
  else if (s.lastDay > 0 && today - s.lastDay - 1 <= s.freezes) {
    used = today - s.lastDay - 1;
    s.freezes -= used;
    s.current += 1;
  } else s.current = 1;
  s.lastDay = today;
  s.best = Math.max(s.best, s.current);
  return used;
}

/** Streak shown to the player: 0 if they missed yesterday and have no freezes to cover it. */
export function liveStreak(p: Profile, today: number): number {
  const s = p.streak;
  if (s.lastDay >= today - 1) return s.current;
  if (s.lastDay > 0 && today - s.lastDay - 1 <= s.freezes) return s.current;
  return 0;
}
