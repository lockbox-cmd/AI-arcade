import { useEffect, useMemo, useState } from 'preact/hooks';
import { SORT_SETS } from '../../content/minigames';
import { finishMinigame } from '../../core/actions';
import { buzz, sfx } from '../../core/fx';
import { makeRng, pick, randomSeed, shuffle } from '../../core/rng';
import { Bar, TopBar } from '../../ui/components';
import { go } from '../../ui/router';
import { GameOver } from './common';

export function SortIt() {
  const [round, setRound] = useState(0);
  return <SortRound key={round} onAgain={() => setRound(round + 1)} />;
}

function SortRound({ onAgain }: { onAgain: () => void }) {
  const { set, items } = useMemo(() => {
    const rng = makeRng(randomSeed());
    const set = pick(SORT_SETS, rng);
    return { set, items: shuffle(set.items, rng) };
  }, []);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<{ ok: boolean; why: string; bucket: string } | null>(null);
  const done = i >= items.length;
  const xp = score * 8 + (score === items.length ? 30 : 0);
  const coins = score * 2;

  useEffect(() => { if (done) finishMinigame('sort', xp, coins); }, [done]);

  if (done) return <GameOver icon="🗂️" title={score === items.length ? 'Perfect sort!' : 'Sorted!'} lines={[<span>{set.title}</span>, <div class="big-score glow2">{score}/{items.length}</div>]} xp={xp} coins={coins} onAgain={onAgain} />;

  const [text, answer, why] = items[i];
  const choose = (b: number) => {
    const ok = b === answer;
    if (ok) { setScore(score + 1); sfx('correct'); buzz(10); } else { sfx('wrong'); buzz([30, 30, 30]); }
    setLast({ ok, why, bucket: set.buckets[answer] });
    setI(i + 1);
  };

  return (
    <div>
      <TopBar title="Sort It" onBack={() => go('arcade')} right={<span class="chip">{score} ✔</span>} />
      <h2 class="center">{set.title}</h2>
      <Bar value={i} max={items.length} />
      <div class="card neon sort-card mt" key={i}>{text}</div>
      <div class="buckets mt" style={{ gridTemplateColumns: `repeat(${set.buckets.length}, 1fr)` }}>
        {set.buckets.map((b, bi) => <button class={`btn ${bi === 0 ? '' : bi === 1 ? 'alt' : 'gold'}`} onClick={() => choose(bi)}>{b}</button>)}
      </div>
      {last && (
        <div class={`feedback ${last.ok ? 'good' : 'bad'} mt`} key={i}>
          {last.ok ? '✔ ' : `✘ It was “${last.bucket}”. `}<span class="muted">{last.why}</span>
        </div>
      )}
    </div>
  );
}
