import { useMemo, useState } from 'preact/hooks';
import { finishDaily } from '../core/actions';
import { challengeShareText, dailyShareText, encodeChallenge, parseChallenge, shareOrCopy } from '../core/challenge';
import { dailyNumber, dateKey, dayNumber } from '../core/date';
import { liveStreak } from '../core/progress';
import { buildTieredQuiz, DAILY_MIX } from '../core/questions';
import { hashString, makeRng, randomSeed } from '../core/rng';
import { mutate, profile, toast } from '../core/store';
import { TopBar } from '../ui/components';
import { QuizRunner, type QuizOutcome } from '../ui/QuizRunner';
import { Results } from '../ui/Results';
import { go } from '../ui/router';

async function share(text: string) {
  const r = await shareOrCopy(text);
  if (r === 'copied') toast({ icon: '📋', title: 'Copied! Paste it in your family chat.' });
}

export function Daily() {
  const p = profile.value!;
  const key = dateKey();
  const questions = useMemo(() => buildTieredQuiz(makeRng(hashString(`daily:${key}`)), DAILY_MIX), [key]);
  const already = p.daily[key];
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const [started, setStarted] = useState(false);

  if (outcome || already) {
    const results = outcome?.results ?? already!.results;
    const streak = liveStreak(p, dayNumber());
    return (
      <div>
        <TopBar title={`Daily #${dailyNumber()}`} onBack={() => go('')} />
        <Results title={outcome ? 'Daily complete!' : 'Already played today'} results={results} xp={outcome?.xp ?? 0}
          note={<p class="center muted">🔥 Streak: <strong>{streak}</strong> day{streak === 1 ? '' : 's'} · 🧊 Freezes: {p.streak.freezes}</p>}>
          <button class="btn big" onClick={() => share(dailyShareText(p.name, results, streak))}>📤 Share result</button>
          <button class="btn alt big" onClick={() => go('daily/challenge')}>🤺 Challenge your family</button>
          <button class="btn ghost big" onClick={() => go('')}>Home</button>
        </Results>
      </div>
    );
  }

  if (!started) {
    return (
      <div class="col">
        <TopBar title={`Daily #${dailyNumber()}`} onBack={() => go('')} />
        <div class="card neon center col" style={{ alignItems: 'center' }}>
          <div style={{ fontSize: '3rem' }}>🕹️</div>
          <h2>Today’s 10 questions</h2>
          <p class="muted">Everyone in the family gets the same questions today. Four easy, three medium, two hard and one expert.</p>
          <p class="small muted">New terms you meet go into your Codex for review.</p>
          <button class="btn big" onClick={() => setStarted(true)}>Start ▶</button>
        </div>
      </div>
    );
  }

  return (
    <QuizRunner
      title={`Daily #${dailyNumber()}`}
      questions={questions}
      onQuit={() => go('')}
      onDone={(o) => {
        finishDaily(key, o.results, false);
        setOutcome(o);
      }}
    />
  );
}

/** Create a challenge (play a random set, get a code) or play someone else's code. */
export function Challenge({ code }: { code?: string }) {
  const p = profile.value!;
  const parsed = code ? parseChallenge(code) : null;
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'menu' | 'play'>(parsed ? 'play' : 'menu');
  const [seed] = useState(() => parsed?.seed ?? randomSeed());
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const questions = useMemo(() => buildTieredQuiz(makeRng(seed), DAILY_MIX), [seed]);

  if (outcome) {
    const score = outcome.results.filter(Boolean).length;
    const myCode = encodeChallenge(seed, score);
    const theirs = parsed?.score;
    return (
      <div>
        <TopBar title="Challenge" onBack={() => go('')} />
        <Results title={theirs == null ? 'Challenge set!' : score > theirs ? 'You win! 🏆' : score === theirs ? 'It’s a tie!' : 'They win this time'}
          results={outcome.results} xp={outcome.xp} win={theirs == null || score >= theirs}
          note={theirs != null ? <p class="center">Their score: <strong>{theirs}</strong> · Yours: <strong>{score}</strong></p> : null}>
          <div class="card neon2 center">
            <div class="small muted">Your challenge code</div>
            <div class="pixel glow2" style={{ fontSize: '0.9rem', margin: '10px 0' }}>{myCode}</div>
            <div class="small muted">Anyone who enters it gets these exact questions.</div>
          </div>
          <button class="btn big" onClick={() => {
            mutate((x) => { x.stats.challengesSent += 1; });
            void share(challengeShareText(p.name, myCode, outcome.results));
          }}>📤 Send challenge</button>
          <button class="btn ghost big" onClick={() => go('')}>Home</button>
        </Results>
      </div>
    );
  }

  if (mode === 'play') {
    return (
      <QuizRunner title={parsed ? 'Family challenge' : 'New challenge'} questions={questions} onQuit={() => go('')}
        onDone={(o) => {
          finishDaily('challenge', o.results, parsed ? 'code' : 'own');
          setOutcome(o);
        }} />
    );
  }

  const valid = parseChallenge(input);
  return (
    <div class="col">
      <TopBar title="Family challenge" onBack={() => go('')} />
      <div class="card neon col">
        <h2>Got a code?</h2>
        <p class="muted small" style={{ margin: 0 }}>Enter a code from a family member to play their exact questions and try to beat their score.</p>
        <input class="input" placeholder="NA-XXXXXXX-8" value={input} autoCapitalize="characters" onInput={(e) => setInput((e.target as HTMLInputElement).value)} />
        <button class="btn big" disabled={!valid} onClick={() => go(`challenge/${encodeURIComponent(input.trim())}`)}>Play code ▶</button>
      </div>
      <div class="card col">
        <h2>Start a new challenge</h2>
        <p class="muted small" style={{ margin: 0 }}>Play 10 random questions, then send the code so others can try to beat you.</p>
        <button class="btn alt big" onClick={() => setMode('play')}>Create challenge</button>
      </div>
    </div>
  );
}
