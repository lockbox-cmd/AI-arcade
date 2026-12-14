import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { ALL_TERMS, TERM_BY_ID } from '../../content';
import type { Term } from '../../content/types';
import { sfx } from '../../core/fx';
import { type Rng, shuffle } from '../../core/rng';
import { profile } from '../../core/store';
import { Confetti } from '../../ui/components';
import { go } from '../../ui/router';

/** Terms for mini-games: the player's Codex first, topped up with easy terms. */
export function gameTerms(n: number, rng: Rng, filter: (t: Term) => boolean = () => true): Term[] {
  const p = profile.value!;
  const seen = shuffle(Object.keys(p.srs).map((id) => TERM_BY_ID[id]).filter((t) => t && filter(t)), rng);
  if (seen.length >= n) return seen.slice(0, n);
  const extra = shuffle(ALL_TERMS.filter((t) => t.tier <= 2 && !p.srs[t.id] && filter(t)), rng);
  return [...seen, ...extra].slice(0, n);
}

export function GameOver({ icon, title, lines, xp, coins, onAgain, win = true, children }: {
  icon: string; title: string; lines: ComponentChildren[]; xp: number; coins: number; onAgain: () => void; win?: boolean; children?: ComponentChildren;
}) {
  useEffect(() => sfx(win ? 'win' : 'lose'), []);
  return (
    <div class="col center">
      {win && <Confetti />}
      <div style={{ fontSize: '3.4rem' }}>{icon}</div>
      <h1 class="glow">{title}</h1>
      {lines.map((l) => <div>{l}</div>)}
      <div class="row" style={{ justifyContent: 'center' }}>
        <span class="chip">+{xp} XP</span>
        <span class="chip gold">+{coins} 🪙</span>
      </div>
      {children}
      <button class="btn big" onClick={onAgain}>↻ Play again</button>
      <button class="btn ghost big" onClick={() => go('arcade')}>Back to Arcade</button>
    </div>
  );
}
