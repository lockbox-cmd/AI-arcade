import { useState } from 'preact/hooks';
import { ALL_TERMS, REGION_BY_ID } from '../content';
import { claimQuest, hasPlayedDaily, learnTerms, questsForWeek } from '../core/actions';
import { nextNode } from '../core/campaign';
import { dailyShareText, shareOrCopy } from '../core/challenge';
import { dailyNumber, dateKey, dayNumber, daysUntilWeekReset, weekKey } from '../core/date';
import { liveStreak } from '../core/progress';
import { hashString, makeRng, pick } from '../core/rng';
import { isDue } from '../core/srs';
import { aiAvailable, profile, toast } from '../core/store';
import { Avatar, Bar, LevelBadge } from '../ui/components';
import { go } from '../ui/router';
import { TermSheet } from '../ui/TermSheet';

export function wordOfTheDay(key = dateKey()) {
  return pick(ALL_TERMS, makeRng(hashString(`wotd:${key}`)));
}

export function Home() {
  const p = profile.value!;
  const [sheet, setSheet] = useState<string | null>(null);
  const today = dayNumber();
  const key = dateKey();
  const played = hasPlayedDaily(p, key);
  const record = p.daily[key];
  const streak = liveStreak(p, today);
  const due = Object.values(p.srs).filter((c) => isDue(c, today)).length;
  const next = nextNode(p);
  const wotd = wordOfTheDay(key);
  const week = weekKey();
  const quests = questsForWeek(week);

  return (
    <div class="col">
      <div class="row">
        <button class="iconbtn" style={{ padding: 0 }} aria-label="Switch player" onClick={() => go('profiles')}>
          <Avatar emoji={p.avatar} frame={p.equipped.frame} size={52} />
        </button>
        <div class="spacer">
          <strong>{p.name}</strong>
          <LevelBadge />
        </div>
        <div class="col" style={{ gap: 6, alignItems: 'flex-end' }}>
          <span class="chip fire" title="Daily streak">🔥 {streak}</span>
          <span class="chip gold" title="Coins">🪙 {p.coins}</span>
        </div>
      </div>

      <div class="card neon">
        <div class="row between">
          <div>
            <div class="pixel" style={{ color: 'var(--accent)' }}>DAILY #{dailyNumber()}</div>
            <h2 style={{ marginTop: 6 }}>{played ? 'Daily complete!' : 'Today’s Challenge'}</h2>
          </div>
          <div style={{ fontSize: '2.2rem' }}>{played ? '✅' : '🕹️'}</div>
        </div>
        {played && record ? (
          <>
            <p class="muted" style={{ margin: '4px 0 12px' }}>
              You scored <strong>{record.score}/{record.total}</strong>. Same 10 questions for the whole family — compare scores!
            </p>
            <div class="row">
              <button class="btn alt spacer" onClick={async () => {
                const r = await shareOrCopy(dailyShareText(p.name, record.results, streak));
                if (r === 'copied') toast({ icon: '📋', title: 'Copied to clipboard' });
              }}>Share result</button>
              <button class="btn ghost" onClick={() => go('daily/challenge')}>🤺 Challenge</button>
            </div>
          </>
        ) : (
          <>
            <p class="muted" style={{ margin: '4px 0 12px' }}>10 questions, easy → expert. Keep your streak alive!</p>
            <button class="btn big" onClick={() => go('daily')}>Play Daily ▶</button>
          </>
        )}
      </div>

      <div class="grid2">
        <button class="card tap" onClick={() => go('review')}>
          <div style={{ fontSize: '1.6rem' }}>🔁</div>
          <strong>Review</strong>
          <div class="small muted">{due > 0 ? `${due} card${due > 1 ? 's' : ''} due` : 'All caught up'}</div>
        </button>
        <button class="card tap" onClick={() => go(next ? `node/${next.id}` : 'map')}>
          <div style={{ fontSize: '1.6rem' }}>{next ? REGION_BY_ID[next.region].icon : '🏆'}</div>
          <strong>{next ? 'Continue' : 'Campaign'}</strong>
          <div class="small muted">{next ? `${REGION_BY_ID[next.region].name} · ${next.title}` : 'All clear! Try Prestige'}</div>
        </button>
      </div>

      <div class="card neon2">
        <div class="pixel" style={{ color: 'var(--accent2)' }}>WORD OF THE DAY</div>
        <h2 style={{ marginTop: 8 }}>{wotd.term}</h2>
        <p style={{ margin: '0 0 12px' }} class="muted">{wotd.simple}</p>
        <button class="btn alt small" onClick={() => { learnTerms([wotd.id]); setSheet(wotd.id); }}>
          {p.srs[wotd.id] ? 'Open term card' : '＋ Add to Codex'}
        </button>
      </div>

      <div class="card">
        <div class="row between">
          <h2 style={{ margin: 0 }}>Weekly quests</h2>
          <span class="small muted">resets in {daysUntilWeekReset()}d</span>
        </div>
        {quests.map((q) => {
          const prog = p.quests.week === week ? (p.quests.progress[q.id] ?? 0) : 0;
          const claimed = p.quests.claimed.includes(q.id);
          const ready = prog >= q.goal && !claimed;
          return (
            <div style={{ marginTop: 12 }}>
              <div class="row between small">
                <span>{claimed ? '✅ ' : ''}{q.text}</span>
                {ready ? (
                  <button class="btn gold small" onClick={() => claimQuest(q.id)}>Claim</button>
                ) : (
                  <span class="muted">{prog}/{q.goal}</span>
                )}
              </div>
              <div style={{ marginTop: 6 }}><Bar value={prog} max={q.goal} thin /></div>
              <div class="small muted" style={{ marginTop: 4 }}>Reward: {q.xp} XP · {q.coins} 🪙</div>
            </div>
          );
        })}
      </div>

      {aiAvailable.value ? (
        <div class="grid2">
          <button class="card tap" onClick={() => go('ai/endless')}>
            <div style={{ fontSize: '1.6rem' }}>♾️</div>
            <strong>Endless Mode</strong>
            <div class="small muted">Fresh AI-made questions</div>
          </button>
          <button class="card tap" onClick={() => go('ai/tutor')}>
            <div style={{ fontSize: '1.6rem' }}>🎓</div>
            <strong>AI Tutor</strong>
            <div class="small muted">Ask anything about AI</div>
          </button>
        </div>
      ) : null}

      {sheet && <TermSheet termId={sheet} onClose={() => setSheet(null)} onOpen={setSheet} />}
    </div>
  );
}
