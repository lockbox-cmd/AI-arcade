import { useEffect, useMemo, useState } from 'preact/hooks';
import { ALL_TERMS } from '../../content';
import { finishMinigame } from '../../core/actions';
import { type CwWord, generateCrossword, wordCells } from '../../core/crossword';
import { buzz, sfx } from '../../core/fx';
import { makeRng, randomSeed } from '../../core/rng';
import { Empty, TopBar } from '../../ui/components';
import { go } from '../../ui/router';
import { GameOver, gameTerms } from './common';

const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM⌫'];

export function Crossword() {
  const [round, setRound] = useState(0);
  return <CrosswordRound key={round} onAgain={() => setRound(round + 1)} />;
}

function CrosswordRound({ onAgain }: { onAgain: () => void }) {
  const cw = useMemo(() => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const rng = makeRng(randomSeed());
      const pool = gameTerms(40, rng);
      const c = generateCrossword(pool.length >= 12 ? pool : ALL_TERMS, rng, 7);
      if (c && c.words.length >= 5) return c;
    }
    return null;
  }, []);
  const [fill, setFill] = useState<string[][]>(() => cw?.grid.map((r) => r.map(() => '')) ?? []);
  const [active, setActive] = useState<CwWord | null>(cw?.words[0] ?? null);
  const [cursor, setCursor] = useState<[number, number] | null>(cw ? [cw.words[0].row, cw.words[0].col] : null);
  const [hints, setHints] = useState(0);
  const solvedWords = cw ? cw.words.filter((w) => wordCells(w).every(([r, c]) => fill[r][c] === cw.grid[r][c])) : [];
  const allSolved = cw && solvedWords.length === cw.words.length;
  const xp = cw ? Math.max(30, 60 + cw.words.length * 10 - hints * 6) : 0;
  const coins = cw ? Math.max(10, cw.words.length * 4 - hints * 2) : 0;

  useEffect(() => {
    if (!allSolved) return;
    finishMinigame('crossword', xp, coins, (p) => { p.stats.crosswordsSolved += 1; });
  }, [allSolved]);

  // Physical keyboard support.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Backspace') { e.preventDefault(); type('⌫'); }
      else if (/^[a-z]$/i.test(e.key)) type(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!cw) return <div><TopBar title="Crossword" onBack={() => go('arcade')} /><Empty icon="✏️" title="Couldn’t build a puzzle" text="Collect a few more terms and try again." /></div>;
  if (allSolved) return <GameOver icon="✏️" title="Puzzle solved!" lines={[<span>{cw.words.length} words · {hints} hint{hints === 1 ? '' : 's'} used</span>]} xp={xp} coins={coins} onAgain={onAgain} />;

  const activeCells = new Set(active ? wordCells(active).map(([r, c]) => `${r},${c}`) : []);
  const numbers = new Map(cw.words.map((w) => [`${w.row},${w.col}`, w.num]));

  function selectCell(r: number, c: number) {
    if (!cw?.grid[r][c]) return;
    sfx('tap');
    const here = cw.words.filter((w) => wordCells(w).some(([wr, wc]) => wr === r && wc === c));
    // Tapping the cursor cell again toggles direction.
    const sameCell = cursor && cursor[0] === r && cursor[1] === c;
    const next = sameCell && here.length > 1 ? here.find((w) => w !== active)! : here.find((w) => w === active) ?? here[0];
    setActive(next);
    setCursor([r, c]);
  }

  function type(k: string) {
    if (!cw || !active || !cursor) return;
    const cells = wordCells(active);
    const idx = cells.findIndex(([r, c]) => r === cursor[0] && c === cursor[1]);
    const copy = fill.map((row) => row.slice());
    if (k === '⌫') {
      const [r, c] = cursor;
      if (copy[r][c]) copy[r][c] = '';
      else if (idx > 0) { const [pr, pc] = cells[idx - 1]; copy[pr][pc] = ''; setCursor([pr, pc]); }
    } else {
      const [r, c] = cursor;
      copy[r][c] = k;
      sfx('tap');
      buzz(5);
      if (idx < cells.length - 1) setCursor(cells[idx + 1]);
    }
    setFill(copy);
  }

  function hint() {
    if (!cw || !active) return;
    const cell = wordCells(active).find(([r, c]) => fill[r][c] !== cw.grid[r][c]);
    if (!cell) return;
    const copy = fill.map((row) => row.slice());
    copy[cell[0]][cell[1]] = cw.grid[cell[0]][cell[1]];
    setFill(copy);
    setHints(hints + 1);
  }

  const solvedSet = new Set(solvedWords);
  return (
    <div>
      <TopBar title="Crossword" onBack={() => go('arcade')} right={<button class="btn ghost small" onClick={hint}>💡 Hint</button>} />
      <div class="cw-grid" style={{ gridTemplateColumns: `repeat(${cw.cols}, 1fr)`, maxWidth: Math.min(520, cw.cols * 40) }}>
        {cw.grid.flatMap((row, r) => row.map((sol, c) => {
          if (!sol) return <div class="cw-cell block" />;
          const k = `${r},${c}`;
          const isCursor = cursor && cursor[0] === r && cursor[1] === c;
          const right = cw.words.some((w) => solvedSet.has(w) && wordCells(w).some(([a, b]) => a === r && b === c));
          return (
            <button class={`cw-cell ${right ? 'right' : ''} ${activeCells.has(k) ? 'active' : ''} ${isCursor ? 'cursor' : ''}`} onClick={() => selectCell(r, c)} aria-label={`Row ${r + 1} column ${c + 1}`}>
              {numbers.has(k) && <span class="num">{numbers.get(k)}</span>}
              {fill[r][c]}
            </button>
          );
        }))}
      </div>
      {active && (
        <div class="card neon2 mt small">
          <strong>{active.num} {active.dir === 'across' ? 'Across' : 'Down'} ({active.answer.length})</strong> — {active.clue}
        </div>
      )}
      <div class="mt" style={{ userSelect: 'none' }}>
        {KEYS.map((row) => (
          <div class="row" style={{ justifyContent: 'center', gap: 4, marginBottom: 4 }}>
            {[...row].map((k) => (
              <button class="btn ghost" style={{ minWidth: 0, flex: k === '⌫' ? 1.6 : 1, padding: '10px 0', minHeight: 44, fontSize: '0.9rem' }} onClick={() => type(k)}>{k}</button>
            ))}
          </div>
        ))}
      </div>
      <div class="mt">
        {(['across', 'down'] as const).map((dir) => (
          <div>
            <div class="section-label mt">{dir}</div>
            {cw.words.filter((w) => w.dir === dir).map((w) => (
              <div class={`cw-clue ${w === active ? 'active' : ''} ${solvedSet.has(w) ? 'solved' : ''}`} onClick={() => { setActive(w); setCursor([w.row, w.col]); }}>
                <strong>{w.num}.</strong> {w.clue} <span class="muted">({w.answer.length})</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
