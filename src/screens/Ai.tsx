import { get, set } from 'idb-keyval';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ALL_TERMS, REGIONS, TERM_BY_ID } from '../content';
import type { PlayQuestion, RegionId, Term } from '../content/types';
import { regionUnlocked } from '../core/campaign';
import { weekKey } from '../core/date';
import { sfx } from '../core/fx';
import { trackQuest } from '../core/quests';
import { makeRng, pick, randomSeed, sample } from '../core/rng';
import { mastery } from '../core/srs';
import { mutate, profile } from '../core/store';
import { TopBar } from '../ui/components';
import { QuizRunner, type QuizOutcome } from '../ui/QuizRunner';
import { Results } from '../ui/Results';
import { go } from '../ui/router';
import type { ChatTurn, Grade } from '../ai/claude';

const loadAi = () => import('../ai/claude');

// ---------------- Tutor ----------------

const STARTERS = ['Explain it like I’m 13', 'Give me a game analogy', 'Show a real-world example', 'Quiz me on it'];

export function AiTutor({ termId }: { termId?: string }) {
  const term = termId ? TERM_BY_ID[termId] : undefined;
  const [history, setHistory] = useState<ChatTurn[]>([]);
  const [streaming, setStreaming] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), [history, streaming]);

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const next: ChatTurn[] = [...history, { role: 'user', content: text.trim() }];
    setHistory(next);
    setInput('');
    setBusy(true);
    setError('');
    setStreaming('');
    try {
      const ai = await loadAi();
      const reply = await ai.tutorReply(next, setStreaming);
      setHistory([...next, { role: 'assistant', content: reply }]);
      mutate((p) => { p.stats.tutorChats += 1; p.xp += 5; });
    } catch (e) {
      const ai = await loadAi();
      setError(ai.friendlyError(e));
      setHistory(history); // let them retry the same message
      setInput(text);
    } finally {
      setStreaming('');
      setBusy(false);
    }
  };

  // Opening from a term card starts the conversation automatically.
  useEffect(() => {
    if (term && !started.current) {
      started.current = true;
      void send(`Explain "${term.term}" to me in a different way than this: "${term.def}". Use an analogy, then check my understanding with one question.`);
    }
  }, []);

  return (
    <div>
      <TopBar title="🎓 AI Tutor" onBack={() => go('')} />
      {history.length === 0 && !busy && (
        <div class="card neon2 col">
          <strong>Hi! I’m Byte, your AI tutor.</strong>
          <span class="small muted">Ask me anything about AI — how chatbots work, what a neural network is, whether robots will take over… I’ll keep it short and clear. (I can make mistakes too, so stay curious and double-check!)</span>
          <div class="row wrap">
            {['How does a chatbot decide what to say?', 'What’s the difference between AI and machine learning?', 'Why do AIs hallucinate?', 'How do image generators work?'].map((s) => (
              <button class="btn ghost small" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        </div>
      )}
      <div class="chat mt">
        {history.map((t, i) => (
          <div class={`msg ${t.role === 'user' ? 'user' : 'ai'}`}>
            {t.role === 'user' && i === 0 && term ? `Explain “${term.term}” differently, please!` : t.content}
          </div>
        ))}
        {busy && <div class="msg ai">{streaming || '…thinking'}</div>}
        {error && <div class="feedback bad">{error}</div>}
        <div ref={endRef} />
      </div>
      {history.length > 0 && !busy && (
        <div class="row wrap" style={{ marginBottom: 8 }}>
          {STARTERS.map((s) => <button class="btn ghost small" onClick={() => send(s)}>{s}</button>)}
        </div>
      )}
      <form class="chat-input" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <input class="input" placeholder="Ask about AI…" value={input} maxLength={600} onInput={(e) => setInput((e.target as HTMLInputElement).value)} />
        <button class="btn" type="submit" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}

// ---------------- Endless mode ----------------

const CACHE_KEY = 'na:aiqs';

async function cacheQuestions(qs: PlayQuestion[]) {
  const old = (await get<PlayQuestion[]>(CACHE_KEY)) ?? [];
  await set(CACHE_KEY, [...qs, ...old].slice(0, 240));
}

function weakTerms(): Term[] {
  const p = profile.value!;
  return Object.entries(p.srs)
    .filter(([, c]) => c.lapses > 0 || mastery(c) <= 1)
    .sort((a, b) => b[1].lapses - a[1].lapses)
    .map(([id]) => TERM_BY_ID[id])
    .filter(Boolean)
    .slice(0, 16);
}

export function AiEndless() {
  const p = profile.value!;
  const [phase, setPhase] = useState<'menu' | 'loading' | 'play' | 'done'>('menu');
  const [questions, setQuestions] = useState<PlayQuestion[]>([]);
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const [error, setError] = useState('');
  const [cached, setCached] = useState(0);
  const weak = weakTerms();

  useEffect(() => { void get<PlayQuestion[]>(CACHE_KEY).then((c) => setCached(c?.length ?? 0)); }, [phase]);

  const start = async (scope: RegionId | 'mix' | 'weak') => {
    setPhase('loading');
    setError('');
    try {
      const ai = await loadAi();
      const qs = await ai.generateQuestions(scope === 'weak' ? 'mix' : scope, 8, scope === 'weak' ? weak : []);
      await cacheQuestions(qs);
      setQuestions(qs);
      setPhase('play');
    } catch (e) {
      const ai = await loadAi();
      setError(ai.friendlyError(e));
      setPhase('menu');
    }
  };

  const playCached = async () => {
    const all = (await get<PlayQuestion[]>(CACHE_KEY)) ?? [];
    setQuestions(sample(all, 8, makeRng(randomSeed())).map((q, i) => ({ ...q, id: `${q.id}#c${i}` })));
    setPhase('play');
  };

  if (phase === 'loading') {
    return (
      <div class="col center" style={{ paddingTop: '20vh' }}>
        <div style={{ fontSize: '3rem' }} class="glow">♾️</div>
        <h2>Generating fresh questions…</h2>
        <p class="muted small">Claude is writing new questions grounded in the game’s definitions. This can take up to a minute.</p>
      </div>
    );
  }

  if (phase === 'play') {
    return <QuizRunner title="Endless Mode" questions={questions} options={{ ai: true }} onQuit={() => setPhase('menu')}
      onDone={(o) => { setOutcome(o); setPhase('done'); mutate((x) => trackQuest(x, weekKey(), 'minigame')); }} />;
  }

  if (phase === 'done' && outcome) {
    return (
      <div>
        <TopBar title="Endless Mode" onBack={() => setPhase('menu')} />
        <Results title="Round complete!" results={outcome.results} xp={outcome.xp}>
          <button class="btn big" onClick={() => setPhase('menu')}>♾️ Another round</button>
          <button class="btn ghost big" onClick={() => go('')}>Home</button>
        </Results>
      </div>
    );
  }

  const regions = REGIONS.filter((r) => regionUnlocked(p, r.id));
  return (
    <div class="col">
      <TopBar title="♾️ Endless Mode" onBack={() => go('')} />
      <p class="muted small" style={{ margin: 0 }}>Brand-new questions written by Claude every round, grounded in the game’s own definitions. AI-written questions can occasionally be off — tap the term card to double-check.</p>
      {error && <div class="feedback bad">{error}</div>}
      <button class="btn big" onClick={() => start('mix')}>🎲 Mixed topics</button>
      {weak.length >= 4 && <button class="btn alt big" onClick={() => start('weak')}>🎯 My tricky terms ({weak.length})</button>}
      <div class="grid2">
        {regions.map((r) => <button class="btn ghost" onClick={() => start(r.id)}>{r.icon} {r.name}</button>)}
      </div>
      {cached >= 8 && <button class="btn ghost" onClick={playCached}>📦 Replay saved questions ({cached}) — works offline</button>}
      <button class="btn ghost" onClick={() => go('ai/explain')}>🗣️ Explain it in your own words</button>
    </div>
  );
}

// ---------------- Explain it (free-text grading) ----------------

function pickTerm(): Term {
  const p = profile.value!;
  const rng = makeRng(randomSeed());
  const seen = Object.keys(p.srs).map((id) => TERM_BY_ID[id]).filter(Boolean);
  return seen.length >= 3 ? pick(seen, rng) : pick(ALL_TERMS.filter((t) => t.tier === 1), rng);
}

export function AiExplain() {
  const [term, setTerm] = useState<Term>(pickTerm);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const ai = await loadAi();
      const g = await ai.gradeExplanation(term, text);
      setGrade(g);
      sfx(g.score >= 2 ? 'win' : 'wrong');
      mutate((p) => {
        p.stats.freeTextGraded += 1;
        p.xp += g.score * 15 + 5;
        p.coins += g.score * 3;
        p.stats.coinsEarned += g.score * 3;
      });
    } catch (e) {
      const ai = await loadAi();
      setError(ai.friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const nextTerm = () => { setTerm(pickTerm()); setText(''); setGrade(null); };

  return (
    <div class="col">
      <TopBar title="🗣️ Explain It" onBack={() => go('ai/endless')} />
      <div class="card neon">
        <div class="q-label">Explain in your own words</div>
        <div class="term-title glow2">{term.term}</div>
        <p class="small muted">No peeking! Write what it means and, if you can, an example. Claude will grade it 0–3.</p>
      </div>
      {!grade ? (
        <>
          <textarea class="input" maxLength={1200} placeholder="I think it means…" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
          {error && <div class="feedback bad">{error}</div>}
          <button class="btn big" disabled={busy || text.trim().length < 10} onClick={submit}>{busy ? 'Grading…' : 'Submit ✔'}</button>
          <button class="btn ghost" onClick={nextTerm}>Skip to another term</button>
        </>
      ) : (
        <>
          <div class={`feedback ${grade.score >= 2 ? 'good' : 'bad'}`}>
            <div class="row between"><strong>{grade.verdict}</strong><span>{'⭐'.repeat(grade.score)}{'☆'.repeat(3 - grade.score)}</span></div>
            <p>{grade.feedback}</p>
            <div class="section-label">A strong answer</div>
            <p style={{ margin: 0 }}>{grade.better_answer}</p>
          </div>
          <div class="card small"><div class="section-label">Official definition</div>{term.def}</div>
          <div class="row"><span class="chip">+{grade.score * 15 + 5} XP</span><span class="chip gold">+{grade.score * 3} 🪙</span></div>
          <button class="btn big" onClick={nextTerm}>Next term ›</button>
        </>
      )}
    </div>
  );
}
