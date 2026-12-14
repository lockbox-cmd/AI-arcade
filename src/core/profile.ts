import type { Card } from './srs';

export interface Stats {
  answered: number;
  correct: number;
  bestCombo: number;
  dailiesPlayed: number;
  perfectDailies: number;
  lessons: number;
  quizzes: number;
  bosses: number;
  hardBosses: number;
  reviews: number;
  minigames: Record<string, number>;
  lightningBest: number;
  matchBestMoves: number; // 0 = none yet
  crosswordsSolved: number;
  pipelinesPerfect: number;
  aiQuestions: number;
  tutorChats: number;
  freeTextGraded: number;
  challengesSent: number;
  challengesPlayed: number;
  purchases: number;
  coinsEarned: number;
}

export interface DailyRecord {
  score: number;
  total: number;
  results: boolean[];
}

export interface NodeRecord {
  stars: number;
  best: number; // best accuracy 0..1
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  createdAt: number;
  xp: number;
  coins: number;
  stats: Stats;
  streak: { current: number; best: number; lastDay: number; freezes: number };
  daily: Record<string, DailyRecord>;
  srs: Record<string, Card>;
  campaign: Record<string, NodeRecord>;
  hard: Record<string, NodeRecord>;
  lore: string[];
  achievements: Record<string, number>;
  quests: { week: string; progress: Record<string, number>; claimed: string[] };
  owned: string[];
  equipped: { theme: string; frame: string; sound: string };
  settings: { sound: boolean; haptics: boolean; allowAI: boolean };
  /** Review counts per day, for the activity chart. */
  activity: Record<string, number>;
}

export const AVATARS_FREE = ['🤖', '👾', '🧠', '🦾', '🛸', '🐙', '🦊', '🐱', '🐸', '🦉', '🐲', '🎮'];

export function emptyStats(): Stats {
  return {
    answered: 0,
    correct: 0,
    bestCombo: 0,
    dailiesPlayed: 0,
    perfectDailies: 0,
    lessons: 0,
    quizzes: 0,
    bosses: 0,
    hardBosses: 0,
    reviews: 0,
    minigames: {},
    lightningBest: 0,
    matchBestMoves: 0,
    crosswordsSolved: 0,
    pipelinesPerfect: 0,
    aiQuestions: 0,
    tutorChats: 0,
    freeTextGraded: 0,
    challengesSent: 0,
    challengesPlayed: 0,
    purchases: 0,
    coinsEarned: 0,
  };
}

export function newProfile(name: string, avatar: string): Profile {
  return {
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim().slice(0, 16) || 'Player',
    avatar,
    createdAt: Date.now(),
    xp: 0,
    coins: 50,
    stats: emptyStats(),
    streak: { current: 0, best: 0, lastDay: 0, freezes: 1 },
    daily: {},
    srs: {},
    campaign: {},
    hard: {},
    lore: [],
    achievements: {},
    quests: { week: '', progress: {}, claimed: [] },
    owned: ['theme:synthwave', 'frame:none', 'sound:chip'],
    equipped: { theme: 'theme:synthwave', frame: 'frame:none', sound: 'sound:chip' },
    settings: { sound: true, haptics: true, allowAI: false },
    activity: {},
  };
}

/** Fill in fields added in later versions so old saves keep working. */
export function migrateProfile(p: Profile): Profile {
  const base = newProfile(p.name, p.avatar);
  return {
    ...base,
    ...p,
    stats: { ...base.stats, ...p.stats },
    streak: { ...base.streak, ...p.streak },
    quests: { ...base.quests, ...p.quests },
    equipped: { ...base.equipped, ...p.equipped },
    settings: { ...base.settings, ...p.settings },
  };
}
