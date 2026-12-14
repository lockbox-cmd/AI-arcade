import { useEffect, useRef, useState } from 'preact/hooks';
import type { PlayQuestion } from '../content/types';
import { recordAnswer } from '../core/actions';
import { buzz, sfx } from '../core/fx';
import { Bar, XpPop } from './components';
import { TermSheet } from './TermSheet';

export interface QuizOptions {
  hearts?: number;
  /** Seconds per question. */
  timer?: number;
  xpMult?: number;
  ai?: boolean;
}

export interface QuizOutcome {
  results: boolean[];
  xp: number;
  wrong: number;
  /** True when the player ran out of hearts. */
  knockedOut: boolean;
}

export function QuizRunner({
  questions,
  options = {},
  title,
  onQuit,
  onDone,
}: {
  questions: PlayQuestion[];
  options?: QuizOptions;
  title: string;
  onQuit: () => void;
  onDone: (o: QuizOutcome) => void;
}) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [lastXp, setLastXp] = useState(0);
  const [hearts, setHearts] = useState(options.hearts ?? 0);
  const [timeLeft, setTimeLeft] = useState(options.timer ?? 0);
  const [sheet, setSheet] = useState<string | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const q = questions[i];
  const answered = picked !== null;
  const done = useRef(false);

  // Per-question timer.
  useEffect(() => {
    if (!options.timer || answered) return;
    setTimeLeft(options.timer);
    const start = Date.now();
    const id = setInterval(() => {
      const left = options.timer! - (Date.now() - start) / 1000;
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(id);
        choose(-1);
      }
    }, 200);
    return () => clearInterval(id);
  }, [i, answered]);

  useEffect(() => {
    if (answered) nextRef.current?.focus();
  }, [answered]);

  // Desktop keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheet) return;
      if (!answered) {
        const n = Number(e.key);
        if (n >= 1 && n <= q.choices.length) choose(n - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function choose(idx: number) {
    if (picked !== null) return;
    const correct = idx === q.answerIndex;
    const newCombo = correct ? combo + 1 : 0;
    setPicked(idx);
    setCombo(newCombo);
    setResults((r) => [...r, correct]);
    const gained = recordAnswer(q, correct, newCombo, { xpMult: options.xpMult, ai: options.ai });
    setXp((x) => x + gained);
    setLastXp(gained);
    if (correct) {
      sfx(newCombo > 0 && newCombo % 5 === 0 ? 'combo' : 'correct');
      buzz(15);
    } else {
      sfx('wrong');
      buzz([40, 40, 40]);
      if (options.hearts) setHearts((h) => h - 1);
    }
  }

  function next() {
    if (done.current) return;
    const knockedOut = Boolean(options.hearts) && hearts <= 0;
    if (i + 1 >= questions.length || knockedOut) {
      done.current = true;
      onDone({ results, xp, wrong: results.filter((r) => !r).length, knockedOut });
      return;
    }
    setI(i + 1);
    setPicked(null);
    setLastXp(0);
  }

  const correct = answered && picked === q.answerIndex;
  const isTf = q.kind === 'tf';

  return (
    <div>
      <div class="q-head">
        <button class="iconbtn" aria-label="Quit" onClick={onQuit}>✕</button>
        <div class="spacer">
          <div class="row between small muted" style={{ marginBottom: 4 }}>
            <span>{title}</span>
            <span>{i + 1}/{questions.length}</span>
          </div>
          <Bar value={i + (answered ? 1 : 0)} max={questions.length} />
        </div>
      </div>
      <div class="row between" style={{ minHeight: 24, marginBottom: 8 }}>
        <span class="combo">{combo >= 2 ? `COMBO ×${combo}` : ''}</span>
        {options.hearts ? <span class="hearts" aria-label={`${hearts} hearts left`}>{'❤️'.repeat(Math.max(0, hearts))}{'🖤'.repeat(Math.max(0, options.hearts - hearts))}</span> : null}
      </div>
      {options.timer ? <div class="timer" style={{ width: `${answered ? 0 : Math.max(0, (timeLeft / options.timer) * 100)}%`, marginBottom: 12 }} /> : null}
      <div class="card neon" key={q.id}>
        <div class="q-label">{q.label}</div>
        <p class={`q-prompt ${q.prompt.length < 40 && q.kind === 'mc' && q.label.startsWith('What does') ? 'big' : ''}`}>{q.prompt}</p>
        <div class={isTf ? 'tf-row' : ''}>
          {q.choices.map((c, idx) => {
            let cls = 'choice';
            if (answered) {
              if (idx === q.answerIndex) cls += ' correct';
              else if (idx === picked) cls += ' wrong';
              else cls += ' dim';
            }
            return (
              <button class={cls} disabled={answered} onClick={() => choose(idx)}>
                {!isTf && <span class="key">{idx + 1}</span>}
                {isTf ? (idx === 0 ? '✔ True' : '✘ False') : c}
              </button>
            );
          })}
        </div>
      </div>
      {answered && (
        <div class={`feedback ${correct ? 'good' : 'bad'}`}>
          <strong>{correct ? pickPraise(combo) : picked === -1 ? '⏰ Time’s up!' : '✘ Not quite'}</strong>
          <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>{q.explain}</p>
          <div class="row mt">
            {q.termId && (
              <button class="btn ghost small" onClick={() => setSheet(q.termId!)}>📖 Term card</button>
            )}
            <span class="spacer" />
            <button ref={nextRef} class="btn" onClick={next}>
              {i + 1 >= questions.length || (options.hearts && hearts <= 0) ? 'Finish' : 'Next ›'}
            </button>
          </div>
        </div>
      )}
      {lastXp > 0 && <XpPop key={i} amount={lastXp} />}
      {sheet && <TermSheet termId={sheet} onClose={() => setSheet(null)} onOpen={setSheet} />}
    </div>
  );
}

const PRAISE = ['✔ Correct!', '✔ Nice!', '✔ Nailed it!', '✔ Big brain!', '✔ Exactly!'];
function pickPraise(combo: number) {
  if (combo >= 10) return `🔥 ${combo} in a row!`;
  if (combo >= 5) return `⚡ ${combo} streak!`;
  return PRAISE[combo % PRAISE.length];
}
