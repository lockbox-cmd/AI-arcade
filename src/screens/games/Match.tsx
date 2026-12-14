import { useEffect, useMemo, useState } from 'preact/hooks';
import { finishMinigame } from '../../core/actions';
import { buzz, sfx } from '../../core/fx';
import { makeRng, randomSeed, shuffle } from '../../core/rng';
import { TopBar } from '../../ui/components';
import { go } from '../../ui/router';
import { GameOver, gameTerms } from './common';

interface Tile { key: string; termId: string; text: string; isTerm: boolean }

export function Match() {
  const [round, setRound] = useState(0);
  return <MatchRound key={round} onAgain={() => setRound(round + 1)} />;
}

function MatchRound({ onAgain }: { onAgain: () => void }) {
  const tiles = useMemo(() => {
    const rng = makeRng(randomSeed());
    const terms = gameTerms(6, rng, (t) => t.simple.length <= 70);
    const list: Tile[] = terms.flatMap((t) => [
      { key: `${t.id}:t`, termId: t.id, text: t.term.replace(/\s*\(.*?\)/g, ''), isTerm: true },
      { key: `${t.id}:d`, termId: t.id, text: t.simple, isTerm: false },
    ]);
    return shuffle(list, rng);
  }, []);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [miss, setMiss] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const done = matched.size === tiles.length / 2;
  const [reward, setReward] = useState({ xp: 0, coins: 0 });

  useEffect(() => {
    if (!done) return;
    const xp = Math.max(25, 130 - moves * 6);
    const coins = Math.max(8, 30 - moves);
    setReward({ xp, coins });
    finishMinigame('match', xp, coins, (p) => {
      if (!p.stats.matchBestMoves || moves < p.stats.matchBestMoves) p.stats.matchBestMoves = moves;
    });
  }, [done]);

  if (done) return <GameOver icon="🧩" title="All matched!" lines={[<span>Finished in <strong>{moves}</strong> moves (perfect is 6).</span>]} xp={reward.xp} coins={reward.coins} onAgain={onAgain} />;

  const flip = (i: number) => {
    if (open.includes(i) || matched.has(tiles[i].termId) || open.length === 2) return;
    sfx('flip');
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      setMoves(moves + 1);
      const [a, b] = next.map((k) => tiles[k]);
      if (a.termId === b.termId && a.isTerm !== b.isTerm) {
        setTimeout(() => { sfx('correct'); buzz(15); setMatched(new Set([...matched, a.termId])); setOpen([]); }, 350);
      } else {
        setTimeout(() => { sfx('wrong'); setMiss(next); }, 500);
        setTimeout(() => { setMiss([]); setOpen([]); }, 1100);
      }
    }
  };

  return (
    <div>
      <TopBar title="Term Match" onBack={() => go('arcade')} right={<span class="chip">Moves {moves}</span>} />
      <p class="small muted">Pair each <span style={{ color: 'var(--accent2)' }}>term</span> with its meaning.</p>
      <div class="match-grid">
        {tiles.map((t, i) => {
          const isOpen = open.includes(i) || matched.has(t.termId);
          const cls = `tile ${isOpen ? (t.isTerm ? 'term' : '') : 'back'} ${open.includes(i) ? 'sel' : ''} ${matched.has(t.termId) ? 'matched' : ''} ${miss.includes(i) ? 'miss' : ''}`;
          return (
            <button class={cls} onClick={() => flip(i)} aria-label={isOpen ? t.text : 'Hidden tile'}>
              {isOpen ? t.text : '❔'}
            </button>
          );
        })}
      </div>
    </div>
  );
}
