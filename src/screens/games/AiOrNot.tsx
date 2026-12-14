import { useEffect, useMemo, useState } from 'preact/hooks';
import { AI_OR_NOT } from '../../content/minigames';
import { finishMinigame } from '../../core/actions';
import { buzz, sfx } from '../../core/fx';
import { makeRng, randomSeed, sample } from '../../core/rng';
import { Bar, TopBar } from '../../ui/components';
import { go } from '../../ui/router';
import { GameOver } from './common';

const ROUND = 10;

export function AiOrNot() {
  const [round, setRound] = useState(0);
  return <AiRound key={round} onAgain={() => setRound(round + 1)} />;
}

function AiRound({ onAgain }: { onAgain: () => void }) {
  const items = useMemo(() => sample(AI_OR_NOT, ROUND, makeRng(randomSeed())), []);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const done = i >= items.length;
  const xp = score * 8 + (score === ROUND ? 30 : 0);
  const coins = score * 2;

  useEffect(() => { if (done) finishMinigame('ainot', xp, coins); }, [done]);
  if (done) return <GameOver icon="🤔" title={score >= 8 ? 'AI detective!' : 'Nice try!'} lines={[<div class="big-score glow2">{score}/{ROUND}</div>, <span class="muted small">Rule of thumb: if it learns from data or recognizes messy real-world patterns, it’s probably AI. Fixed rules and timers aren’t.</span>]} xp={xp} coins={coins} onAgain={onAgain} />;

  const [text, isAi, why] = items[i];
  const answered = picked !== null;
  const choose = (v: boolean) => {
    if (answered) return;
    setPicked(v);
    if (v === isAi) { setScore(score + 1); sfx('correct'); buzz(10); } else { sfx('wrong'); buzz([30, 30, 30]); }
  };

  return (
    <div>
      <TopBar title="AI or Not?" onBack={() => go('arcade')} right={<span class="chip">{score} ✔</span>} />
      <Bar value={i} max={ROUND} />
      <div class="card neon sort-card mt">{text}</div>
      <div class="tf-row mt">
        <button class={`choice ${answered ? (isAi ? 'correct' : picked ? 'wrong' : 'dim') : ''}`} onClick={() => choose(true)}>🤖 Uses AI</button>
        <button class={`choice ${answered ? (!isAi ? 'correct' : !picked ? 'wrong' : 'dim') : ''}`} onClick={() => choose(false)}>⚙️ Not AI</button>
      </div>
      {answered && (
        <div class={`feedback ${picked === isAi ? 'good' : 'bad'}`}>
          <strong>{picked === isAi ? '✔ Correct!' : '✘ Nope'}</strong> <span>{why}</span>
          <div class="row mt"><span class="spacer" /><button class="btn" onClick={() => { setPicked(null); setI(i + 1); }}>Next ›</button></div>
        </div>
      )}
    </div>
  );
}
