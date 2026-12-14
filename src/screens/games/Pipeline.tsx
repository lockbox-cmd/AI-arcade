import { useEffect, useMemo, useState } from 'preact/hooks';
import { PIPELINES } from '../../content/minigames';
import { finishMinigame } from '../../core/actions';
import { buzz, sfx } from '../../core/fx';
import { makeRng, pick, randomSeed, shuffle } from '../../core/rng';
import { TopBar } from '../../ui/components';
import { go } from '../../ui/router';
import { GameOver } from './common';

export function Pipeline() {
  const [round, setRound] = useState(0);
  return <PipelineRound key={round} onAgain={() => setRound(round + 1)} />;
}

function PipelineRound({ onAgain }: { onAgain: () => void }) {
  const { pipe, shuffled } = useMemo(() => {
    const rng = makeRng(randomSeed());
    const pipe = pick(PIPELINES, rng);
    let s = shuffle(pipe.steps, rng);
    if (s.every((x, i) => x === pipe.steps[i])) s = [...s].reverse();
    return { pipe, shuffled: s };
  }, []);
  const [order, setOrder] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const correct = order.filter((s, i) => s === pipe.steps[i]).length;
  const perfect = correct === pipe.steps.length;
  const xp = correct * 8 + (perfect ? 40 : 0);
  const coins = correct * 2 + (perfect ? 10 : 0);

  useEffect(() => {
    if (!finished) return;
    finishMinigame('pipeline', xp, coins, (p) => { if (perfect) p.stats.pipelinesPerfect += 1; });
  }, [finished]);

  if (finished) {
    return (
      <GameOver icon="🛠️" title={perfect ? 'Flawless pipeline!' : 'Pipeline built'} xp={xp} coins={coins} onAgain={onAgain} win={perfect}
        lines={[<span>{correct}/{pipe.steps.length} steps in the right spot</span>]}>
        <div class="card" style={{ textAlign: 'left' }}>
          <div class="section-label">Correct order</div>
          <ol style={{ margin: '6px 0', paddingLeft: 20, lineHeight: 1.6 }}>{pipe.steps.map((s) => <li>{s}</li>)}</ol>
          <div class="small muted">{pipe.explain}</div>
        </div>
      </GameOver>
    );
  }

  const tap = (s: string) => {
    if (checked) return;
    sfx('tap');
    setOrder(order.includes(s) ? order.filter((x) => x !== s) : [...order, s]);
  };

  return (
    <div>
      <TopBar title="Pipeline Builder" onBack={() => go('arcade')} />
      <h2 class="center">{pipe.title}</h2>
      <p class="small muted center">Tap the steps in the order they happen. Tap again to remove.</p>
      <div class="section-label">Your pipeline</div>
      <div style={{ minHeight: 60 }}>
        {order.length === 0 && <p class="small muted">Nothing yet…</p>}
        {order.map((s, i) => {
          const state = checked ? (s === pipe.steps[i] ? 'good' : 'bad') : 'placed';
          return <button class={`step ${state}`} onClick={() => tap(s)}><span class="n">{i + 1}</span>{s}{checked ? (state === 'good' ? ' ✔' : ' ✘') : ''}</button>;
        })}
      </div>
      {!checked && (
        <>
          <div class="section-label mt">Steps</div>
          {shuffled.filter((s) => !order.includes(s)).map((s) => <button class="step" onClick={() => tap(s)}><span class="n">•</span>{s}</button>)}
        </>
      )}
      <div class="mt">
        {!checked ? (
          <button class="btn big" disabled={order.length !== pipe.steps.length} onClick={() => { setChecked(true); const ok = order.every((s, i) => s === pipe.steps[i]); sfx(ok ? 'win' : 'wrong'); buzz(ok ? 20 : [30, 30, 30]); }}>Check ✔</button>
        ) : (
          <button class="btn big" onClick={() => setFinished(true)}>See results ›</button>
        )}
      </div>
    </div>
  );
}
