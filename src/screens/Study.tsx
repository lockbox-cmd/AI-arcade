import { useMemo, useState } from 'preact/hooks';
import { ALL_TERMS, REGIONS, TERM_BY_ID } from '../content';
import { reviewCard } from '../core/actions';
import { dateKey, dayNumber } from '../core/date';
import { buzz, sfx } from '../core/fx';
import { hashString, makeRng, shuffle } from '../core/rng';
import { type Grade, isDue, mastery, MASTERY_NAMES, review } from '../core/srs';
import { profile } from '../core/store';
import { Bar, Empty, MasteryPips, TopBar } from '../ui/components';
import { go } from '../ui/router';
import { TermSheet } from '../ui/TermSheet';

const DAILY_CAP = 30;

/** Preview the next interval for a grade, shown on the grade buttons. */
function intervalLabel(termId: string, grade: Grade): string {
  const p = profile.value!;
  const card = p.srs[termId];
  if (!card) return '';
  const today = dayNumber();
  const d = review(card, grade, today).interval;
  return d >= 30 ? `${Math.round(d / 30)}mo` : `${d}d`;
}

export function Review() {
  const p = profile.value!;
  const today = dayNumber();
  const [extra, setExtra] = useState(false);
  // Snapshot the queue when the session starts so cards don't vanish mid-flip.
  const queue = useMemo(() => {
    const due = Object.entries(p.srs)
      .filter(([, c]) => isDue(c, today))
      .sort((a, b) => a[1].due - b[1].due)
      .map(([id]) => id);
    const list = extra
      ? shuffle(Object.keys(p.srs).filter((id) => !due.includes(id)), makeRng(hashString(`cram:${dateKey()}:${Date.now()}`))).slice(0, 15)
      : due.slice(0, DAILY_CAP);
    return list;
  }, [extra]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reverse] = useState(() => Math.random() < 0.5);

  if (Object.keys(p.srs).length === 0) {
    return (
      <div>
        <TopBar title="Review" onBack={() => go('')} />
        <Empty icon="📭" title="No cards yet" text="Play the Daily Challenge or a campaign lesson to collect terms. They’ll show up here for review.">
          <button class="btn" onClick={() => go('map')}>Go to the map</button>
        </Empty>
      </div>
    );
  }

  if (i >= queue.length) {
    return (
      <div>
        <TopBar title="Review" onBack={() => go('')} />
        <Empty icon="🧠" title={queue.length ? 'Session complete!' : 'All caught up!'} text={queue.length ? `You reviewed ${queue.length} card${queue.length > 1 ? 's' : ''}. See you tomorrow.` : 'No cards are due right now. Spaced repetition brings each term back right before you’d forget it.'}>
          <button class="btn alt" onClick={() => { setExtra(true); setI(0); setFlipped(false); }}>Extra practice (15 cards)</button>
          <button class="btn ghost" onClick={() => go('')}>Home</button>
        </Empty>
      </div>
    );
  }

  const term = TERM_BY_ID[queue[i]];
  const rev = reverse && i % 2 === 1; // alternate direction for variety
  const grade = (g: Grade) => {
    sfx(g === 0 ? 'wrong' : 'correct');
    buzz(10);
    reviewCard(term.id, g);
    setFlipped(false);
    setI(i + 1);
  };

  return (
    <div>
      <TopBar title={extra ? 'Extra practice' : 'Review'} onBack={() => go('')} right={<span class="small muted">{i + 1}/{queue.length}</span>} />
      <Bar value={i} max={queue.length} />
      <div class={`flash mt ${flipped ? 'flipped' : ''}`} onClick={() => { if (!flipped) { sfx('flip'); setFlipped(true); } }}>
        <div class="flash-inner">
          <div class="card neon flash-face center">
            <div class="q-label">{rev ? 'What term is this?' : 'Do you remember?'}</div>
            {rev ? <p class="q-prompt">{term.simple}</p> : <div class="term-title glow2">{term.term}</div>}
            <p class="small muted">Tap to flip</p>
          </div>
          <div class="card neon2 flash-face flash-back">
            <div class="term-title" style={{ fontSize: '1.2rem' }}>{term.term}</div>
            <div><div class="section-label">Definition</div>{term.def}</div>
            <div><div class="section-label">Example</div><span class="muted">{term.example}</span></div>
          </div>
        </div>
      </div>
      {flipped ? (
        <>
          <p class="center small muted" style={{ marginTop: 0 }}>How well did you know it?</p>
          <div class="grades">
            <button class="btn ghost" style={{ borderColor: 'var(--bad)' }} onClick={() => grade(0)}>Again<small>{intervalLabel(term.id, 0)}</small></button>
            <button class="btn ghost" onClick={() => grade(1)}>Hard<small>{intervalLabel(term.id, 1)}</small></button>
            <button class="btn alt" onClick={() => grade(2)}>Good<small>{intervalLabel(term.id, 2)}</small></button>
            <button class="btn" onClick={() => grade(3)}>Easy<small>{intervalLabel(term.id, 3)}</small></button>
          </div>
        </>
      ) : (
        <button class="btn big" onClick={() => { sfx('flip'); setFlipped(true); }}>Show answer</button>
      )}
    </div>
  );
}

export function Codex() {
  const p = profile.value!;
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('all');
  const [sheet, setSheet] = useState<string | null>(null);
  const seen = Object.keys(p.srs).length;
  const mastered = Object.values(p.srs).filter((c) => mastery(c) === 4).length;
  const q = query.trim().toLowerCase();
  const list = ALL_TERMS.filter((t) => (region === 'all' || t.region === region) && (!q || (p.srs[t.id] && (t.term.toLowerCase().includes(q) || t.def.toLowerCase().includes(q)))));

  return (
    <div class="col">
      <h1 class="glow">Codex</h1>
      <div class="grid3">
        <div class="card center"><div class="pixel">FOUND</div><strong style={{ fontSize: '1.3rem' }}>{seen}</strong><div class="small muted">of {ALL_TERMS.length}</div></div>
        <div class="card center"><div class="pixel">MASTERED</div><strong style={{ fontSize: '1.3rem' }}>{mastered}</strong><div class="small muted">terms</div></div>
        <div class="card center"><div class="pixel">REVIEWS</div><strong style={{ fontSize: '1.3rem' }}>{p.stats.reviews}</strong><div class="small muted">total</div></div>
      </div>
      <Bar value={seen} max={ALL_TERMS.length} />
      <input class="search" placeholder="Search your terms…" value={query} onInput={(e) => setQuery((e.target as HTMLInputElement).value)} />
      <select class="input" value={region} onChange={(e) => setRegion((e.target as HTMLSelectElement).value)} aria-label="Filter by region">
        <option value="all">All regions</option>
        {REGIONS.map((r) => <option value={r.id}>{r.icon} {r.name}</option>)}
      </select>
      <div>
        {list.map((t) => {
          const card = p.srs[t.id];
          const level = mastery(card);
          return (
            <button class="term-row" disabled={!card} onClick={() => setSheet(t.id)}>
              <span style={{ width: 28 }}>{REGIONS.find((r) => r.id === t.region)!.icon}</span>
              <span class={`spacer ${card ? '' : 'unknown'}`}>{card ? t.term : t.term.replace(/[A-Za-z]/g, '?')}</span>
              {card ? <><span class="small muted">{MASTERY_NAMES[level]}</span><MasteryPips level={level} /></> : <span class="small muted">🔒</span>}
            </button>
          );
        })}
      </div>
      {sheet && <TermSheet termId={sheet} onClose={() => setSheet(null)} onOpen={setSheet} />}
    </div>
  );
}
