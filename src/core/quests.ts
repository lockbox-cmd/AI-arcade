import { hashString, makeRng, sample } from './rng';
import type { Profile } from './profile';

export type QuestEvent = 'correct' | 'daily' | 'review' | 'minigame' | 'node' | 'perfect' | 'lesson' | 'boss' | 'combo10' | 'lore';

export interface QuestDef {
  id: string;
  event: QuestEvent;
  goal: number;
  text: string;
  coins: number;
  xp: number;
}

const POOL: QuestDef[] = [
  { id: 'q-correct-60', event: 'correct', goal: 60, text: 'Answer 60 questions correctly', coins: 60, xp: 150 },
  { id: 'q-correct-120', event: 'correct', goal: 120, text: 'Answer 120 questions correctly', coins: 110, xp: 280 },
  { id: 'q-daily-5', event: 'daily', goal: 5, text: 'Complete 5 Daily Challenges', coins: 80, xp: 200 },
  { id: 'q-daily-7', event: 'daily', goal: 7, text: 'Complete all 7 Dailies this week', coins: 150, xp: 350 },
  { id: 'q-review-40', event: 'review', goal: 40, text: 'Review 40 flashcards', coins: 70, xp: 180 },
  { id: 'q-review-80', event: 'review', goal: 80, text: 'Review 80 flashcards', coins: 120, xp: 300 },
  { id: 'q-mini-5', event: 'minigame', goal: 5, text: 'Play 5 mini-games', coins: 60, xp: 150 },
  { id: 'q-mini-10', event: 'minigame', goal: 10, text: 'Play 10 mini-games', coins: 100, xp: 250 },
  { id: 'q-node-4', event: 'node', goal: 4, text: 'Clear 4 campaign nodes', coins: 80, xp: 200 },
  { id: 'q-lesson-3', event: 'lesson', goal: 3, text: 'Finish 3 campaign lessons', coins: 60, xp: 150 },
  { id: 'q-boss-1', event: 'boss', goal: 1, text: 'Defeat a region boss', coins: 120, xp: 300 },
  { id: 'q-perfect-1', event: 'perfect', goal: 1, text: 'Get a perfect Daily Challenge', coins: 90, xp: 220 },
  { id: 'q-combo-2', event: 'combo10', goal: 2, text: 'Hit a 10-answer combo twice', coins: 80, xp: 200 },
];

/** Three quests per week, identical for the whole family. */
export function questsForWeek(week: string): QuestDef[] {
  const rng = makeRng(hashString(`quests:${week}`));
  const chosen: QuestDef[] = [];
  for (const q of sample(POOL, POOL.length, rng)) {
    if (chosen.some((c) => c.event === q.event)) continue;
    chosen.push(q);
    if (chosen.length === 3) break;
  }
  return chosen;
}

export function ensureWeek(p: Profile, week: string) {
  if (p.quests.week !== week) p.quests = { week, progress: {}, claimed: [] };
}

export function trackQuest(p: Profile, week: string, event: QuestEvent, amount = 1) {
  ensureWeek(p, week);
  for (const q of questsForWeek(week)) {
    if (q.event !== event) continue;
    p.quests.progress[q.id] = Math.min(q.goal, (p.quests.progress[q.id] ?? 0) + amount);
  }
}

export function claimable(p: Profile, week: string): QuestDef[] {
  return questsForWeek(week).filter((q) => (p.quests.progress[q.id] ?? 0) >= q.goal && !p.quests.claimed.includes(q.id));
}
