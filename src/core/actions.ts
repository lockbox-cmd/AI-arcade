import { REGION_BY_ID } from '../content';
import type { PlayQuestion } from '../content/types';
import { type CampaignNode, loreId, starsFor } from './campaign';
import { dateKey, dayNumber, weekKey } from './date';
import type { Profile } from './profile';
import { answerXp, bumpStreak, levelInfo } from './progress';
import { claimable, questsForWeek, trackQuest } from './quests';
import { FREEZE_ITEM, MAX_FREEZES, type ShopItem } from './shop';
import { applyQuizAnswer, type Grade, newCard, review } from './srs';
import { mutate, toast } from './store';

function award(p: Profile, xp: number, coins = 0) {
  p.xp += Math.round(xp);
  p.coins += Math.round(coins);
  p.stats.coinsEarned += Math.round(coins);
}

/** Add a term to the Codex (if new) or update its schedule from a quiz answer. */
function touchTerm(p: Profile, termId: string | undefined, correct: boolean) {
  if (!termId) return;
  const today = dayNumber();
  const card = p.srs[termId];
  p.srs[termId] = card ? applyQuizAnswer(card, correct, today) : newCard(today);
}

/** Record one answered question. Returns XP earned. */
export function recordAnswer(q: PlayQuestion, correct: boolean, combo: number, opts: { xpMult?: number; ai?: boolean } = {}): number {
  let gained = 0;
  mutate((p) => {
    p.stats.answered += 1;
    if (correct) {
      p.stats.correct += 1;
      p.stats.bestCombo = Math.max(p.stats.bestCombo, combo);
      gained = Math.round(answerXp(q.tier, combo) * (opts.xpMult ?? 1));
      award(p, gained);
      trackQuest(p, weekKey(), 'correct');
      if (combo > 0 && combo % 10 === 0) trackQuest(p, weekKey(), 'combo10');
    }
    if (opts.ai) p.stats.aiQuestions += 1;
    touchTerm(p, q.termId, correct);
  });
  return gained;
}

export function finishDaily(key: string, results: boolean[], challenge: false | 'own' | 'code') {
  const score = results.filter(Boolean).length;
  mutate((p) => {
    if (challenge) {
      if (challenge === 'code') p.stats.challengesPlayed += 1;
      award(p, 20 + score * 3, 5 + score);
      return;
    }
    if (p.daily[key]) return; // already counted today
    p.daily[key] = { score, total: results.length, results };
    // Keep the last 120 days of history.
    const keys = Object.keys(p.daily).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 120))) delete p.daily[k];
    p.stats.dailiesPlayed += 1;
    const perfect = score === results.length;
    if (perfect) {
      p.stats.perfectDailies += 1;
      trackQuest(p, weekKey(), 'perfect');
    }
    const used = bumpStreak(p, dayNumber());
    if (used) toast({ icon: '🧊', title: 'Streak saved!', text: `Used ${used} streak freeze${used > 1 ? 's' : ''}` });
    const streakBonus = Math.min(50, p.streak.current * 5);
    award(p, 50 + score * 10 + (perfect ? 50 : 0) + streakBonus, 20 + score * 2 + (perfect ? 20 : 0));
    // Earn a free freeze every 7-day milestone.
    if (p.streak.current % 7 === 0 && p.streak.freezes < MAX_FREEZES) {
      p.streak.freezes += 1;
      toast({ icon: '🧊', title: 'Free streak freeze!', text: `${p.streak.current}-day milestone` });
    }
    trackQuest(p, weekKey(), 'daily');
  });
}

export function hasPlayedDaily(p: Profile, key = dateKey()) {
  return Boolean(p.daily[key]);
}

export interface NodeResult {
  stars: number;
  newBest: boolean;
  xp: number;
  coins: number;
  lore: string[];
}

export function finishNode(node: CampaignNode, correct: number, total: number, wrong: number, hard = false): NodeResult {
  const accuracy = total ? correct / total : 0;
  const stars = starsFor(accuracy, node.kind, wrong);
  const result: NodeResult = { stars, newBest: false, xp: 0, coins: 0, lore: [] };
  mutate((p) => {
    const book = hard ? p.hard : p.campaign;
    const prev = book[node.id];
    const firstClear = stars > 0 && !(prev?.stars);
    if (!prev || stars > prev.stars || accuracy > prev.best) {
      book[node.id] = { stars: Math.max(prev?.stars ?? 0, stars), best: Math.max(prev?.best ?? 0, accuracy) };
      result.newBest = stars > (prev?.stars ?? 0);
    }
    if (stars === 0) {
      award(p, 10);
      result.xp = 10;
      return;
    }
    const base = node.kind === 'boss' ? 150 : node.kind === 'quiz' ? 40 : 30;
    const mult = (hard ? 2 : 1) * (firstClear ? 1 : 0.4);
    result.xp = Math.round((base + stars * 15) * mult);
    result.coins = Math.round((node.kind === 'boss' ? 60 : node.kind === 'quiz' ? 20 : 10) * mult + (stars === 3 ? 5 : 0));
    award(p, result.xp, result.coins);
    if (node.kind === 'lesson') p.stats.lessons += 1;
    if (node.kind === 'quiz') p.stats.quizzes += 1;
    if (node.kind === 'boss') {
      if (hard) p.stats.hardBosses += firstClear ? 1 : 0;
      else p.stats.bosses += firstClear ? 1 : 0;
    }
    if (firstClear) {
      trackQuest(p, weekKey(), 'node');
      if (node.kind === 'lesson') trackQuest(p, weekKey(), 'lesson');
      if (node.kind === 'boss') trackQuest(p, weekKey(), 'boss');
    }
    if (!hard) {
      const loreIdx = node.kind === 'lesson' ? 0 : node.kind === 'quiz' ? 1 : 2;
      const id = loreId(node.region, loreIdx);
      if (!p.lore.includes(id)) {
        p.lore.push(id);
        result.lore.push(REGION_BY_ID[node.region].lore[loreIdx].title);
      }
    }
  });
  return result;
}

/** Mark lesson terms as seen in the Codex. */
export function learnTerms(termIds: string[]) {
  mutate((p) => {
    const today = dayNumber();
    for (const id of termIds) if (!p.srs[id]) p.srs[id] = newCard(today);
  });
}

export function reviewCard(termId: string, grade: Grade) {
  mutate((p) => {
    const today = dayNumber();
    const card = p.srs[termId] ?? newCard(today);
    p.srs[termId] = review(card, grade, today);
    p.stats.reviews += 1;
    const key = dateKey();
    p.activity[key] = (p.activity[key] ?? 0) + 1;
    award(p, grade === 0 ? 2 : 5, grade === 0 ? 0 : 1);
    trackQuest(p, weekKey(), 'review');
  });
}

export type MinigameId = 'match' | 'lightning' | 'sort' | 'crossword' | 'ainot' | 'pipeline';

export function finishMinigame(id: MinigameId, xp: number, coins: number, extra: (p: Profile) => void = () => {}) {
  mutate((p) => {
    p.stats.minigames[id] = (p.stats.minigames[id] ?? 0) + 1;
    award(p, xp, coins);
    extra(p);
    trackQuest(p, weekKey(), 'minigame');
  });
}

export function buyItem(item: ShopItem): string | null {
  let error: string | null = null;
  mutate((p) => {
    const level = levelInfo(p.xp).level;
    if (item.minLevel && level < item.minLevel) error = `Unlocks at level ${item.minLevel}`;
    else if (item.id !== FREEZE_ITEM.id && p.owned.includes(item.id)) error = 'Already owned';
    else if (item.id === FREEZE_ITEM.id && p.streak.freezes >= MAX_FREEZES) error = `You can hold ${MAX_FREEZES} freezes`;
    else if (p.coins < item.price) error = 'Not enough coins';
    if (error) return;
    p.coins -= item.price;
    p.stats.purchases += 1;
    if (item.id === FREEZE_ITEM.id) p.streak.freezes += 1;
    else p.owned.push(item.id);
    if (item.kind === 'theme') p.equipped.theme = item.id;
    if (item.kind === 'frame') p.equipped.frame = item.id;
    if (item.kind === 'sound') p.equipped.sound = item.id;
    if (item.kind === 'avatar') p.avatar = String(item.value);
  });
  return error;
}

export function equipItem(item: ShopItem) {
  mutate((p) => {
    if (item.price > 0 && !p.owned.includes(item.id)) return;
    if (item.kind === 'theme') p.equipped.theme = item.id;
    if (item.kind === 'frame') p.equipped.frame = item.id;
    if (item.kind === 'sound') p.equipped.sound = item.id;
    if (item.kind === 'avatar') p.avatar = String(item.value);
  });
}

export function claimQuest(id: string) {
  mutate((p) => {
    const week = weekKey();
    const q = claimable(p, week).find((x) => x.id === id);
    if (!q) return;
    p.quests.claimed.push(q.id);
    award(p, q.xp, q.coins);
    toast({ icon: '🎯', title: 'Quest complete!', text: `+${q.xp} XP · +${q.coins} coins`, kind: 'quest' });
  });
}

export { questsForWeek };
