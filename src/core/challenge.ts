import { dailyNumber } from './date';

export interface ChallengeCode {
  seed: number;
  score: number | null;
}

/** Codes look like "NA-1Z4K9QX-8": a seed for the questions and the challenger's score. */
export function encodeChallenge(seed: number, score: number): string {
  return `NA-${(seed >>> 0).toString(36).toUpperCase().padStart(7, '0')}-${score}`;
}

export function parseChallenge(input: string): ChallengeCode | null {
  const m = input.trim().toUpperCase().match(/^(?:NA-?)?([0-9A-Z]{1,7})(?:-(\d{1,2}))?$/);
  if (!m) return null;
  const seed = parseInt(m[1], 36);
  if (!Number.isFinite(seed) || seed < 0 || seed > 0xffffffff) return null;
  return { seed: seed >>> 0, score: m[2] != null ? Number(m[2]) : null };
}

export function resultGrid(results: boolean[]): string {
  return results.map((r) => (r ? '🟩' : '🟥')).join('');
}

export function dailyShareText(name: string, results: boolean[], streak: number): string {
  const score = results.filter(Boolean).length;
  return [
    `NEURAL ARCADE Daily #${dailyNumber()} — ${score}/${results.length}`,
    resultGrid(results),
    streak > 1 ? `🔥 ${streak}-day streak · ${name}` : `— ${name}`,
  ].join('\n');
}

export function challengeShareText(name: string, code: string, results: boolean[]): string {
  const score = results.filter(Boolean).length;
  return [
    `🤺 ${name} scored ${score}/${results.length} on NEURAL ARCADE. Can you beat it?`,
    resultGrid(results),
    `Challenge code: ${code}`,
    '(Open the app → Daily → Enter challenge code)',
  ].join('\n');
}

export async function shareOrCopy(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'failed';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
