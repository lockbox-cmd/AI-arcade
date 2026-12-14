import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { resultGrid } from '../core/challenge';
import { sfx } from '../core/fx';
import { Confetti, Stars } from './components';

export function Results({
  title,
  results,
  xp,
  coins,
  stars,
  win = true,
  note,
  children,
}: {
  title: string;
  results: boolean[];
  xp: number;
  coins?: number;
  stars?: number;
  win?: boolean;
  note?: ComponentChildren;
  children?: ComponentChildren;
}) {
  const score = results.filter(Boolean).length;
  const great = win && score / Math.max(1, results.length) >= 0.8;
  useEffect(() => sfx(win ? 'win' : 'lose'), []);
  return (
    <div class="col">
      {great && <Confetti />}
      <h1 class="center glow">{title}</h1>
      {stars !== undefined && <Stars n={stars} />}
      <div class="big-score glow2">{score}/{results.length}</div>
      <div class="grid-emoji">{resultGrid(results)}</div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <span class="chip">+{xp} XP</span>
        {coins ? <span class="chip gold">+{coins} 🪙</span> : null}
      </div>
      {note}
      {children}
    </div>
  );
}
