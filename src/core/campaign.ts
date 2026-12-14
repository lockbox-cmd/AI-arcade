import { REGIONS } from '../content';
import type { Region, RegionId, Term } from '../content/types';
import type { Profile } from './profile';

export type NodeKind = 'lesson' | 'quiz' | 'boss';

export interface CampaignNode {
  id: string;
  region: RegionId;
  kind: NodeKind;
  index: number;
  title: string;
  terms: Term[];
}

const LESSON_SIZE = 5;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  // Merge a tiny tail into the previous lesson.
  if (out.length > 1 && out[out.length - 1].length < 3) out[out.length - 2].push(...out.pop()!);
  return out;
}

const cache = new Map<RegionId, CampaignNode[]>();

export function regionNodes(region: Region): CampaignNode[] {
  const hit = cache.get(region.id);
  if (hit) return hit;
  const ordered = region.terms
    .map((t, i) => ({ t, i }))
    .sort((a, b) => a.t.tier - b.t.tier || a.i - b.i)
    .map((x) => x.t);
  const lessons = chunk(ordered, LESSON_SIZE);
  const nodes: CampaignNode[] = [];
  let q = 0;
  lessons.forEach((terms, i) => {
    nodes.push({ id: `${region.id}:L${i + 1}`, region: region.id, kind: 'lesson', index: i + 1, title: `Lesson ${i + 1}`, terms });
    const isPairEnd = i % 2 === 1;
    const isLast = i === lessons.length - 1;
    if (isPairEnd || (isLast && i % 2 === 0 && i > 0)) {
      q++;
      const covered = isPairEnd ? [...lessons[i - 1], ...terms] : terms;
      nodes.push({ id: `${region.id}:Q${q}`, region: region.id, kind: 'quiz', index: q, title: `Quiz ${q}`, terms: covered });
    }
  });
  nodes.push({ id: `${region.id}:B`, region: region.id, kind: 'boss', index: 0, title: 'Boss Battle', terms: ordered });
  cache.set(region.id, nodes);
  return nodes;
}

export const ALL_NODES: CampaignNode[] = REGIONS.flatMap(regionNodes);

export function nodeById(id: string): CampaignNode | undefined {
  return ALL_NODES.find((n) => n.id === id);
}

export function regionUnlocked(p: Profile, regionId: RegionId): boolean {
  const idx = REGIONS.findIndex((r) => r.id === regionId);
  if (idx <= 0) return true;
  return (p.campaign[`${REGIONS[idx - 1].id}:B`]?.stars ?? 0) > 0;
}

export function nodeUnlocked(p: Profile, node: CampaignNode): boolean {
  if (!regionUnlocked(p, node.region)) return false;
  const nodes = regionNodes(REGIONS.find((r) => r.id === node.region)!);
  const i = nodes.findIndex((n) => n.id === node.id);
  return i === 0 || (p.campaign[nodes[i - 1].id]?.stars ?? 0) > 0;
}

export function regionProgress(p: Profile, regionId: RegionId): { done: number; total: number; stars: number; maxStars: number } {
  const nodes = regionNodes(REGIONS.find((r) => r.id === regionId)!);
  let done = 0;
  let stars = 0;
  for (const n of nodes) {
    const s = p.campaign[n.id]?.stars ?? 0;
    if (s > 0) done++;
    stars += s;
  }
  return { done, total: nodes.length, stars, maxStars: nodes.length * 3 };
}

export function allBossesBeaten(p: Profile): boolean {
  return REGIONS.every((r) => (p.campaign[`${r.id}:B`]?.stars ?? 0) > 0);
}

/** The next node to play, for the "Continue" button. */
export function nextNode(p: Profile): CampaignNode | undefined {
  return ALL_NODES.find((n) => nodeUnlocked(p, n) && !(p.campaign[n.id]?.stars));
}

export function starsFor(accuracy: number, kind: NodeKind, wrong: number): number {
  if (kind === 'boss') return wrong === 0 ? 3 : wrong === 1 ? 2 : wrong === 2 ? 1 : 0;
  if (accuracy >= 0.9) return 3;
  if (accuracy >= 0.75) return 2;
  if (accuracy >= 0.6) return 1;
  return 0;
}

/** Lore unlock id for a region: 0 after first lesson, 1 after first quiz, 2 after the boss. */
export function loreId(region: RegionId, i: number) {
  return `${region}:${i}`;
}
