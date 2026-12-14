import { useMemo, useState } from 'preact/hooks';
import { REGION_BY_ID, REGIONS } from '../content';
import type { RegionId } from '../content/types';
import { finishNode, learnTerms, type NodeResult } from '../core/actions';
import { allBossesBeaten, type CampaignNode, loreId, nodeById, nodeUnlocked, regionNodes, regionProgress, regionUnlocked } from '../core/campaign';
import { sfx } from '../core/fx';
import { buildQuiz } from '../core/questions';
import { makeRng, randomSeed } from '../core/rng';
import { profile } from '../core/store';
import { Bar, Empty, Modal, TopBar } from '../ui/components';
import { QuizRunner, type QuizOutcome } from '../ui/QuizRunner';
import { Results } from '../ui/Results';
import { go } from '../ui/router';

export function MapScreen() {
  const p = profile.value!;
  const prestige = allBossesBeaten(p);
  return (
    <div class="col">
      <h1 class="glow">World Map</h1>
      <p class="muted small" style={{ margin: 0 }}>Clear each region’s lessons, quizzes and boss to unlock the next.</p>
      {REGIONS.map((r, i) => {
        const open = regionUnlocked(p, r.id);
        const prog = regionProgress(p, r.id);
        const cleared = (p.campaign[`${r.id}:B`]?.stars ?? 0) > 0;
        return (
          <button class={`card tap region-card ${open ? '' : 'locked'}`} disabled={!open} onClick={() => go(`region/${r.id}`)}>
            <div class="region-icon" style={{ background: `${r.color}22`, border: `2px solid ${r.color}`, boxShadow: open ? `0 0 14px ${r.color}66` : 'none' }}>
              {open ? r.icon : '🔒'}
            </div>
            <div class="spacer">
              <div class="row between">
                <strong>{i + 1}. {r.name}</strong>
                {cleared && <span title="Cleared">🏆</span>}
              </div>
              <div class="small muted" style={{ margin: '2px 0 8px' }}>{open ? r.blurb : 'Defeat the previous boss to unlock.'}</div>
              <Bar value={prog.done} max={prog.total} thin />
              <div class="small muted" style={{ marginTop: 4 }}>{prog.done}/{prog.total} nodes · ⭐ {prog.stars}/{prog.maxStars}</div>
            </div>
          </button>
        );
      })}
      <div class={`card ${prestige ? 'neon' : 'locked'}`}>
        <h2>☠️ Prestige Gauntlet</h2>
        <p class="muted small">{prestige ? 'Every boss again: 12-second timer, 2 hearts, double XP.' : 'Defeat all 12 region bosses to unlock the hardest challenge.'}</p>
        {prestige && (
          <div class="grid3">
            {REGIONS.map((r) => (
              <button class="btn ghost small" onClick={() => go(`node/${r.id}:B?hard=1`)}>
                {r.icon} {(p.hard[`${r.id}:B`]?.stars ?? 0) > 0 ? '✅' : ''}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const NODE_ICON = { lesson: '📘', quiz: '❓', boss: '👾' } as const;

export function RegionScreen({ id }: { id: RegionId }) {
  const p = profile.value!;
  const region = REGION_BY_ID[id];
  const [lore, setLore] = useState<number | null>(null);
  if (!region) return <Empty icon="🗺️" title="Region not found" />;
  if (!regionUnlocked(p, id)) return <Empty icon="🔒" title="Locked" text="Defeat the previous region’s boss first." />;
  const nodes = regionNodes(region);
  return (
    <div>
      <TopBar title={`${region.icon} ${region.name}`} onBack={() => go('map')} />
      <p class="muted small">{region.blurb}</p>
      <div class="path">
        {nodes.map((n, i) => {
          const rec = p.campaign[n.id];
          const unlocked = nodeUnlocked(p, n);
          const done = (rec?.stars ?? 0) > 0;
          const cls = `node ${n.kind === 'boss' ? 'boss' : ''} ${done ? 'done' : unlocked ? 'open' : 'locked'}`;
          return (
            <>
              {i > 0 && <div class={`connector ${unlocked ? 'lit' : ''}`} />}
              <div class="center" style={{ transform: `translateX(${n.kind === 'boss' ? 0 : Math.sin(i * 1.3) * 70}px)` }}>
                <button class={cls} disabled={!unlocked} aria-label={`${n.title}${done ? ', done' : unlocked ? '' : ', locked'}`}
                  onClick={() => { sfx('tap'); go(`node/${n.id}`); }} style={unlocked && !done ? { borderColor: region.color } : {}}>
                  {unlocked ? NODE_ICON[n.kind] : '🔒'}
                  {done && <span class="node-stars">{'⭐'.repeat(rec!.stars)}</span>}
                </button>
                <div class="node-label">{n.title}</div>
              </div>
            </>
          );
        })}
      </div>
      <h2>📜 Lore</h2>
      <div class="col">
        {region.lore.map((l, i) => {
          const have = p.lore.includes(loreId(id, i));
          return (
            <button class={`card tap ${have ? '' : 'locked'}`} disabled={!have} onClick={() => setLore(i)}>
              <strong>{have ? l.title : '??? Locked lore'}</strong>
              <div class="small muted">{have ? 'Tap to read' : ['Finish a lesson to unlock', 'Pass a quiz to unlock', 'Defeat the boss to unlock'][i]}</div>
            </button>
          );
        })}
      </div>
      {lore !== null && (
        <Modal onClose={() => setLore(null)}>
          <div class="pixel" style={{ color: region.color }}>{region.name.toUpperCase()} · LORE {lore + 1}</div>
          <h2 style={{ marginTop: 10 }}>{region.lore[lore].title}</h2>
          <p style={{ lineHeight: 1.6 }}>{region.lore[lore].text}</p>
          <button class="btn big" onClick={() => setLore(null)}>Close</button>
        </Modal>
      )}
    </div>
  );
}

export function NodeScreen({ id, hard }: { id: string; hard: boolean }) {
  const p = profile.value!;
  const node = nodeById(id);
  if (!node) return <Empty icon="❓" title="Not found" />;
  if (!hard && !nodeUnlocked(p, node)) return <Empty icon="🔒" title="Locked" text="Finish the previous node first." />;
  if (hard && (!allBossesBeaten(p) || node.kind !== 'boss')) return <Empty icon="🔒" title="Locked" />;
  return <Replayable node={node} hard={hard} />;
}

function Replayable({ node, hard }: { node: CampaignNode; hard: boolean }) {
  const [round, setRound] = useState(0);
  const replay = () => setRound((r) => r + 1);
  if (node.kind === 'lesson') return <Lesson key={`${node.id}${round}`} node={node} onReplay={replay} />;
  return <Battle key={`${node.id}${round}${hard}`} node={node} hard={hard} onReplay={replay} />;
}

function NodeResults({ node, outcome, result, hard, onReplay }: { node: CampaignNode; outcome: QuizOutcome; result: NodeResult; hard?: boolean; onReplay: () => void }) {
  const region = REGION_BY_ID[node.region];
  const passed = result.stars > 0;
  const nodes = regionNodes(region);
  const next = nodes[nodes.findIndex((n) => n.id === node.id) + 1];
  return (
    <Results title={passed ? (node.kind === 'boss' ? 'Boss defeated!' : 'Cleared!') : outcome.knockedOut ? 'Knocked out!' : 'Not quite…'}
      results={outcome.results} xp={outcome.xp + result.xp} coins={result.coins} stars={result.stars} win={passed}
      note={
        <>
          {!passed && <p class="center muted">{node.kind === 'boss' ? 'You can make at most 2 mistakes. Review the terms and try again!' : 'Get 60% or more to pass. Try again!'}</p>}
          {result.lore.map((t) => <div class="card neon2 center">📜 Lore unlocked: <strong>{t}</strong></div>)}
          {passed && node.kind === 'boss' && !hard && (
            <div class="card neon center">🎉 {region.name} cleared! {REGIONS[REGIONS.indexOf(region) + 1] ? `${REGIONS[REGIONS.indexOf(region) + 1].name} is now open.` : 'You’ve conquered the whole map!'}</div>
          )}
        </>
      }>
      {passed && next && !hard ? <button class="btn big" onClick={() => go(`node/${next.id}`)}>Next: {next.title} ▶</button> : null}
      <button class={`btn ${passed ? 'ghost' : ''} big`} onClick={onReplay}>↻ Replay</button>
      <button class="btn ghost big" onClick={() => go(hard ? 'map' : `region/${node.region}`)}>Back to map</button>
    </Results>
  );
}

function Lesson({ node, onReplay }: { node: CampaignNode; onReplay: () => void }) {
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<'learn' | 'check' | 'done'>('learn');
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const [result, setResult] = useState<NodeResult | null>(null);
  const region = REGION_BY_ID[node.region];
  const questions = useMemo(
    () => buildQuiz({ terms: node.terms, count: node.terms.length, rng: makeRng(randomSeed()), authoredShare: 0.2, kinds: ['def2term', 'example2term', 'term2def'] }),
    [node.id],
  );

  if (phase === 'done' && outcome && result) return <div><TopBar title={node.title} onBack={() => go(`region/${node.region}`)} /><NodeResults node={node} outcome={outcome} result={result} onReplay={onReplay} /></div>;

  if (phase === 'check') {
    return (
      <QuizRunner title={`${node.title} · Check`} questions={questions} onQuit={() => go(`region/${node.region}`)}
        onDone={(o) => {
          const correct = o.results.filter(Boolean).length;
          setResult(finishNode(node, correct, o.results.length, o.wrong));
          setOutcome(o);
          setPhase('done');
        }} />
    );
  }

  const term = node.terms[step];
  return (
    <div>
      <TopBar title={`${region.icon} ${node.title}`} onBack={() => go(`region/${node.region}`)} />
      <Bar value={step + 1} max={node.terms.length} />
      <div class="card neon term-card mt" key={term.id}>
        <div class="row between">
          <span class="tag">New term {step + 1}/{node.terms.length}</span>
          <span class="tag">Tier {term.tier}</span>
        </div>
        <div class="term-title glow2">{term.term}</div>
        <div><div class="section-label">Definition</div>{term.def}</div>
        <div><div class="section-label">In plain words</div>{term.simple}</div>
        <div><div class="section-label">Example</div><span class="muted">{term.example}</span></div>
      </div>
      <div class="row mt">
        <button class="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>‹ Back</button>
        <span class="spacer" />
        {step + 1 < node.terms.length ? (
          <button class="btn" onClick={() => { sfx('flip'); setStep(step + 1); }}>Next term ›</button>
        ) : (
          <button class="btn gold" onClick={() => { learnTerms(node.terms.map((t) => t.id)); setPhase('check'); }}>Quick check ▶</button>
        )}
      </div>
    </div>
  );
}

function Battle({ node, hard, onReplay }: { node: CampaignNode; hard: boolean; onReplay: () => void }) {
  const region = REGION_BY_ID[node.region];
  const isBoss = node.kind === 'boss';
  const [started, setStarted] = useState(false);
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const [result, setResult] = useState<NodeResult | null>(null);
  const questions = useMemo(() => {
    const rng = makeRng(randomSeed());
    if (!isBoss) return buildQuiz({ terms: node.terms, count: 10, rng, authoredShare: 0.3 });
    const terms = hard ? node.terms.filter((t) => t.tier >= 2) : node.terms;
    return buildQuiz({ terms, count: 15, rng, authoredShare: 0.4, authored: region.questions.filter((q) => !hard || q.tier >= 2) });
  }, [node.id, hard]);
  const options = isBoss ? (hard ? { hearts: 2, timer: 12, xpMult: 2 } : { hearts: 3, timer: 25 }) : {};

  if (outcome && result) return <div><TopBar title={node.title} onBack={() => go(`region/${node.region}`)} /><NodeResults node={node} outcome={outcome} result={result} hard={hard} onReplay={onReplay} /></div>;

  if (!started) {
    return (
      <div class="col">
        <TopBar title={`${region.icon} ${hard ? 'Prestige: ' : ''}${node.title}`} onBack={() => go(hard ? 'map' : `region/${node.region}`)} />
        <div class={`card ${isBoss ? 'neon' : 'neon2'} center col`} style={{ alignItems: 'center' }}>
          <div style={{ fontSize: '3.4rem' }}>{isBoss ? (hard ? '☠️' : '👾') : '❓'}</div>
          <h2>{isBoss ? `${region.name} Boss` : node.title}</h2>
          {isBoss ? (
            <p class="muted">{questions.length} questions from the whole region. {options.hearts} hearts — lose them all and you’re out. {options.timer} seconds per question.{hard ? ' Double XP!' : ''}</p>
          ) : (
            <p class="muted">10 questions on the terms from your last lessons. Score 60% to pass, 90% for 3 stars.</p>
          )}
          <button class="btn big" onClick={() => setStarted(true)}>{isBoss ? 'Fight! ⚔️' : 'Start ▶'}</button>
        </div>
      </div>
    );
  }

  return (
    <QuizRunner title={node.title} questions={questions} options={options} onQuit={() => go(hard ? 'map' : `region/${node.region}`)}
      onDone={(o) => {
        const correct = o.results.filter(Boolean).length;
        // A knockout before the end counts every unanswered question as missed.
        setResult(finishNode(node, correct, questions.length, o.knockedOut ? 99 : o.wrong, hard));
        setOutcome(o);
      }} />
  );
}
