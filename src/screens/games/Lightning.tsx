import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { finishMinigame } from '../../core/actions';
import { buzz, sfx } from '../../core/fx';
import { deriveQuestion } from '../../core/questions';
import { makeRng, randomSeed } from '../../core/rng';
import { profile } from '../../core/store';
import { TopBar } from '../../ui/components';
import { go } from '../../ui/router';
import { GameOver, gameTerms } from './common';

const DURATION = 60;

export function Lightning() {
  const [round, setRound] = useState(0);
  return <LightningRound key={round} onAgain={() => setRound(round + 1)} />;
}

function LightningRound({ onAgain }: { onAgain: () => void }) {
  const best = profile.value!.stats.lightningBest;
  const rng = useMemo(() => makeRng(randomSeed()), []);
  const terms = useMemo(() => gameTerms(80, rng), []);
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [flash, setFlash] = useState<'good' | 'bad' | null>(null);
  const [left, setLeft] = useState(DURATION);
  const [over, setOver] = useState(false);
  const penalty = useRef(0);
  const reward = useRef<{ xp: number; coins: number }>({ xp: 0, coins: 0 });
  const q = useMemo(() => deriveQuestion(terms[idx % terms.length], 'def2term', rng), [idx]);

  useEffect(() => {
    if (!started || over) return;
    const start = Date.now();
    const id = setInterval(() => {
      const l = DURATION - (Date.now() - start) / 1000 - penalty.current;
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        setOver(true);
      }
    }, 100);
    return () => clearInterval(id);
  }, [started, over]);

  useEffect(() => {
    if (!over) return;
    const xp = score * 4 + maxCombo * 2;
    const coins = Math.round(score * 1.5);
    reward.current = { xp, coins };
    finishMinigame('lightning', xp, coins, (p) => { p.stats.lightningBest = Math.max(p.stats.lightningBest, score); });
  }, [over]);

  if (over) {
    return (
      <GameOver icon="🌩️" title={score > best ? 'New record!' : 'Time!'} onAgain={onAgain} xp={reward.current.xp} coins={reward.current.coins}
        lines={[<div class="big-score glow2">{score}</div>, <span class="muted">Best combo ×{maxCombo} · Previous best {best}</span>]} />
    );
  }

  if (!started) {
    return (
      <div class="col">
        <TopBar title="Lightning Round" onBack={() => go('arcade')} />
        <div class="card neon center col" style={{ alignItems: 'center' }}>
          <div style={{ fontSize: '3rem' }}>🌩️</div>
          <p>Pick the term that matches each definition. You have <strong>60 seconds</strong>. Wrong answers cost 3 seconds.</p>
          <p class="muted small">Your best: {best}</p>
          <button class="btn big" onClick={() => setStarted(true)}>GO! ⚡</button>
        </div>
      </div>
    );
  }

  const answer = (i: number) => {
    const ok = i === q.answerIndex;
    if (ok) {
      setScore(score + 1);
      setCombo(combo + 1);
      setMaxCombo(Math.max(maxCombo, combo + 1));
      sfx((combo + 1) % 5 === 0 ? 'combo' : 'correct');
      buzz(10);
    } else {
      setCombo(0);
      penalty.current += 3;
      sfx('wrong');
      buzz([30, 30, 30]);
    }
    setFlash(ok ? 'good' : 'bad');
    setTimeout(() => setFlash(null), 180);
    setIdx(idx + 1);
  };

  return (
    <div>
      <div class="row between" style={{ marginBottom: 8 }}>
        <span class="pixel glow2">SCORE {score}</span>
        <span class="combo">{combo >= 2 ? `×${combo}` : ''}</span>
        <span class="pixel" style={{ color: left < 10 ? 'var(--bad)' : 'var(--text)' }}>{Math.max(0, Math.ceil(left))}s</span>
      </div>
      <div class="timer" style={{ width: `${Math.max(0, (left / DURATION) * 100)}%`, marginBottom: 12 }} />
      <div class={`card ${flash === 'bad' ? '' : 'neon'}`} style={flash === 'bad' ? { borderColor: 'var(--bad)' } : flash === 'good' ? { borderColor: 'var(--good)' } : {}}>
        <p class="q-prompt" style={{ fontSize: '1rem' }}>{q.prompt}</p>
        {q.choices.map((c, i) => <button class="choice" onClick={() => answer(i)}>{c}</button>)}
      </div>
    </div>
  );
}
