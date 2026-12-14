import { ALL_TERMS, REGIONS } from '../content';
import { allBossesBeaten, regionNodes } from './campaign';
import type { Profile } from './profile';
import { levelInfo } from './progress';
import { mastery } from './srs';

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  desc: string;
  coins: number;
  test: (p: Profile) => boolean;
  /** Optional progress for display: [current, goal]. */
  progress?: (p: Profile) => [number, number];
}

const masteredCount = (p: Profile) => Object.values(p.srs).filter((c) => mastery(c) === 4).length;
const seenCount = (p: Profile) => Object.keys(p.srs).length;
const minigameKinds = (p: Profile) => Object.keys(p.stats.minigames).filter((k) => p.stats.minigames[k] > 0).length;

function ladder(
  prefix: string,
  icon: string,
  name: (n: number) => string,
  desc: (n: number) => string,
  steps: number[],
  value: (p: Profile) => number,
  coins: (i: number) => number,
): Achievement[] {
  return steps.map((n, i) => ({
    id: `${prefix}${n}`,
    icon,
    name: name(n),
    desc: desc(n),
    coins: coins(i),
    test: (p) => value(p) >= n,
    progress: (p) => [Math.min(value(p), n), n],
  }));
}

export const ACHIEVEMENTS: Achievement[] = [
  ...ladder('correct', '✅', (n) => `${n} Correct`, (n) => `Answer ${n} questions correctly.`, [10, 50, 100, 250, 500, 1000, 2500, 5000], (p) => p.stats.correct, (i) => 20 + i * 20),
  ...ladder('streak', '🔥', (n) => `${n}-Day Streak`, (n) => `Play the Daily Challenge ${n} days in a row.`, [3, 7, 14, 30, 60, 100, 200, 365], (p) => p.streak.best, (i) => 30 + i * 30),
  ...ladder('level', '⭐', (n) => `Level ${n}`, (n) => `Reach player level ${n}.`, [5, 10, 20, 30, 50, 75, 100], (p) => levelInfo(p.xp).level, (i) => 40 + i * 40),
  ...ladder('seen', '📖', (n) => `Collector ${n}`, (n) => `Add ${n} terms to your Codex.`, [25, 100, 200, ALL_TERMS.length], (p) => seenCount(p), (i) => 30 + i * 40),
  ...ladder('mastered', '💠', (n) => `Mastered ${n}`, (n) => `Fully master ${n} terms through review.`, [10, 50, 100, 200, ALL_TERMS.length], (p) => masteredCount(p), (i) => 50 + i * 60),
  ...ladder('daily', '📅', (n) => (n === 1 ? 'First Daily' : `${n} Dailies`), (n) => (n === 1 ? 'Complete your first Daily Challenge.' : `Complete ${n} Daily Challenges.`), [1, 10, 50, 100, 250], (p) => p.stats.dailiesPlayed, (i) => 20 + i * 40),
  ...ladder('perfect', '💯', (n) => (n === 1 ? 'Flawless' : `Flawless ×${n}`), (n) => `Get a perfect Daily ${n} time${n > 1 ? 's' : ''}.`, [1, 10, 30], (p) => p.stats.perfectDailies, (i) => 40 + i * 60),
  ...ladder('combo', '⚡', (n) => `Combo ${n}`, (n) => `Get ${n} correct in a row.`, [10, 25, 50], (p) => p.stats.bestCombo, (i) => 30 + i * 40),
  ...ladder('review', '🔁', (n) => `${n} Reviews`, (n) => `Review ${n} flashcards.`, [25, 100, 500, 1500], (p) => p.stats.reviews, (i) => 25 + i * 40),
  ...REGIONS.map<Achievement>((r) => ({
    id: `boss:${r.id}`,
    icon: r.icon,
    name: `${r.name} Cleared`,
    desc: `Defeat the boss of ${r.name}.`,
    coins: 75,
    test: (p) => (p.campaign[`${r.id}:B`]?.stars ?? 0) > 0,
  })),
  { id: 'all-regions', icon: '🏆', name: 'World Champion', desc: 'Defeat every region boss.', coins: 500, test: allBossesBeaten },
  { id: 'hard1', icon: '☠️', name: 'Prestige Initiate', desc: 'Beat a Prestige Gauntlet boss.', coins: 150, test: (p) => p.stats.hardBosses >= 1 },
  { id: 'hard12', icon: '👑', name: 'Prestige Legend', desc: 'Beat all 12 Prestige Gauntlet bosses.', coins: 1000, test: (p) => REGIONS.every((r) => (p.hard[`${r.id}:B`]?.stars ?? 0) > 0) },
  { id: 'lore-all', icon: '📜', name: 'Lorekeeper', desc: 'Unlock every lore entry.', coins: 200, test: (p) => p.lore.length >= REGIONS.length * 3 },
  { id: 'three-star-region', icon: '🌟', name: 'Perfectionist', desc: 'Earn 3 stars on every node of a region.', coins: 150, test: (p) => REGIONS.some((r) => regionNodes(r).every((n) => p.campaign[n.id]?.stars === 3)) },
  { id: 'mg-all', icon: '🕹️', name: 'Arcade Rat', desc: 'Play all 6 mini-games.', coins: 100, test: (p) => minigameKinds(p) >= 6, progress: (p) => [minigameKinds(p), 6] },
  { id: 'lightning20', icon: '🌩️', name: 'Lightning Brain', desc: 'Score 20+ in a Lightning Round.', coins: 80, test: (p) => p.stats.lightningBest >= 20 },
  { id: 'lightning35', icon: '🌪️', name: 'Storm Mind', desc: 'Score 35+ in a Lightning Round.', coins: 150, test: (p) => p.stats.lightningBest >= 35 },
  { id: 'match-sharp', icon: '🧩', name: 'Total Recall', desc: 'Clear Term Match in 9 moves or fewer.', coins: 80, test: (p) => p.stats.matchBestMoves > 0 && p.stats.matchBestMoves <= 9 },
  { id: 'crossword1', icon: '✏️', name: 'Crossword Coder', desc: 'Solve a crossword.', coins: 60, test: (p) => p.stats.crosswordsSolved >= 1 },
  { id: 'crossword10', icon: '🖋️', name: 'Grid Master', desc: 'Solve 10 crosswords.', coins: 150, test: (p) => p.stats.crosswordsSolved >= 10 },
  { id: 'pipeline5', icon: '🛠️', name: 'Pipeline Pro', desc: 'Build 5 pipelines perfectly.', coins: 80, test: (p) => p.stats.pipelinesPerfect >= 5 },
  { id: 'shop1', icon: '🛍️', name: 'First Upgrade', desc: 'Buy something in the shop.', coins: 20, test: (p) => p.stats.purchases >= 1 },
  { id: 'shop10', icon: '💳', name: 'Collector’s Edition', desc: 'Buy 10 items in the shop.', coins: 100, test: (p) => p.stats.purchases >= 10 },
  { id: 'challenge-send', icon: '📨', name: 'Throw Down', desc: 'Send a family challenge code.', coins: 30, test: (p) => p.stats.challengesSent >= 1 },
  { id: 'challenge-play', icon: '🤺', name: 'Challenge Accepted', desc: 'Play someone’s challenge code.', coins: 30, test: (p) => p.stats.challengesPlayed >= 1 },
  { id: 'tutor1', icon: '🎓', name: 'Curious Mind', desc: 'Ask the AI Tutor a question.', coins: 30, test: (p) => p.stats.tutorChats >= 1 },
  { id: 'endless50', icon: '♾️', name: 'Endless Explorer', desc: 'Answer 50 AI-generated questions.', coins: 100, test: (p) => p.stats.aiQuestions >= 50 },
  { id: 'freetext5', icon: '🗣️', name: 'In My Own Words', desc: 'Get 5 explanations graded by the AI.', coins: 80, test: (p) => p.stats.freeTextGraded >= 5 },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Returns newly unlocked achievements (and records them on the profile). */
export function checkAchievements(p: Profile, today: number): Achievement[] {
  const fresh: Achievement[] = [];
  for (const a of ACHIEVEMENTS) {
    if (p.achievements[a.id]) continue;
    if (a.test(p)) {
      p.achievements[a.id] = today;
      p.coins += a.coins;
      p.stats.coinsEarned += a.coins;
      fresh.push(a);
    }
  }
  return fresh;
}
