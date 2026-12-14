import { useState } from 'preact/hooks';
import { ALL_TERMS, REGIONS } from '../content';
import { ACHIEVEMENTS } from '../core/achievements';
import { buyItem, equipItem } from '../core/actions';
import { regionProgress } from '../core/campaign';
import { dateKey, dayNumber } from '../core/date';
import { sfx } from '../core/fx';
import { levelInfo, liveStreak, nextTitle, titleFor } from '../core/progress';
import { AVATAR_ITEMS, FRAMES, FREEZE_ITEM, MAX_FREEZES, type ShopItem, SOUNDS, THEMES } from '../core/shop';
import { mastery } from '../core/srs';
import { profile, toast } from '../core/store';
import { AVATARS_FREE } from '../core/profile';
import { Avatar, Bar, TopBar } from '../ui/components';
import { go } from '../ui/router';

export function Me() {
  const p = profile.value!;
  const { level, into, need } = levelInfo(p.xp);
  const nt = nextTitle(level);
  const mastered = Object.values(p.srs).filter((c) => mastery(c) === 4).length;
  const accuracy = p.stats.answered ? Math.round((p.stats.correct / p.stats.answered) * 100) : 0;
  const unlocked = Object.keys(p.achievements).length;

  // Last 28 days of activity: dailies + reviews.
  const today = new Date();
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (27 - i));
    const k = dateKey(d);
    const n = (p.daily[k] ? 10 : 0) + (p.activity[k] ?? 0);
    return n === 0 ? '' : n < 10 ? 'l1' : n < 25 ? 'l2' : 'l3';
  });

  return (
    <div class="col">
      <div class="row between">
        <h1 class="glow" style={{ margin: 0 }}>Player</h1>
        <button class="iconbtn" aria-label="Settings" onClick={() => go('settings')}>⚙️</button>
      </div>
      <div class="card neon row">
        <Avatar emoji={p.avatar} frame={p.equipped.frame} size={72} />
        <div class="spacer">
          <h2 style={{ margin: 0 }}>{p.name}</h2>
          <div class="pixel" style={{ color: 'var(--accent2)', margin: '6px 0' }}>LV {level} · {titleFor(level).toUpperCase()}</div>
          <Bar value={into} max={need || 1} />
          <div class="small muted" style={{ marginTop: 4 }}>{need ? `${need - into} XP to level ${level + 1}` : 'Max level!'}{nt ? ` · “${nt[1]}” at ${nt[0]}` : ''}</div>
        </div>
      </div>
      <div class="grid3">
        <Stat label="STREAK" value={`🔥${liveStreak(p, dayNumber())}`} sub={`best ${p.streak.best}`} />
        <Stat label="COINS" value={`🪙${p.coins}`} sub={`🧊 ${p.streak.freezes}/${MAX_FREEZES}`} />
        <Stat label="ACCURACY" value={`${accuracy}%`} sub={`${p.stats.correct} correct`} />
        <Stat label="CODEX" value={`${Object.keys(p.srs).length}`} sub={`of ${ALL_TERMS.length}`} />
        <Stat label="MASTERED" value={`${mastered}`} sub="terms" />
        <Stat label="BADGES" value={`${unlocked}`} sub={`of ${ACHIEVEMENTS.length}`} />
      </div>
      <div class="card">
        <div class="row between"><h3 style={{ margin: 0 }}>Last 4 weeks</h3><span class="small muted">{p.stats.dailiesPlayed} dailies</span></div>
        <div class="heat mt">{days.map((c) => <i class={c} />)}</div>
      </div>
      <div class="grid2">
        <button class="btn gold" onClick={() => go('shop')}>🛍️ Shop</button>
        <button class="btn alt" onClick={() => go('achievements')}>🏅 Badges</button>
      </div>
      <div class="card">
        <h3>Region mastery</h3>
        {REGIONS.map((r) => {
          const prog = regionProgress(p, r.id);
          const seen = r.terms.filter((t) => p.srs[t.id]).length;
          const m = r.terms.filter((t) => mastery(p.srs[t.id]) === 4).length;
          return (
            <div style={{ marginTop: 10 }}>
              <div class="row between small"><span>{r.icon} {r.name}</span><span class="muted">⭐{prog.stars} · {m}/{r.terms.length} mastered</span></div>
              <div style={{ marginTop: 4 }}><Bar value={seen + m} max={r.terms.length * 2} thin /></div>
            </div>
          );
        })}
      </div>
      <button class="btn ghost" onClick={() => go('profiles')}>👥 Switch player</button>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div class="card center" style={{ padding: 12 }}>
      <div class="pixel" style={{ fontSize: '0.45rem' }}>{label}</div>
      <strong style={{ fontSize: '1.15rem', display: 'block', margin: '4px 0' }}>{value}</strong>
      <div class="small muted" style={{ fontSize: '0.72rem' }}>{sub}</div>
    </div>
  );
}

export function Achievements() {
  const p = profile.value!;
  const [sel, setSel] = useState<string | null>(null);
  const a = ACHIEVEMENTS.find((x) => x.id === sel);
  return (
    <div>
      <TopBar title={`Badges ${Object.keys(p.achievements).length}/${ACHIEVEMENTS.length}`} onBack={() => go('me')} />
      {a && (
        <div class="card neon center mb">
          <div style={{ fontSize: '2.4rem' }}>{a.icon}</div>
          <strong>{a.name}</strong>
          <div class="small muted">{a.desc} · Reward {a.coins} 🪙</div>
          {a.progress && !p.achievements[a.id] && (() => { const [c, g] = a.progress!(p); return <div class="mt"><Bar value={c} max={g} thin /><div class="small muted">{c}/{g}</div></div>; })()}
          {p.achievements[a.id] ? <div class="small" style={{ color: 'var(--good)' }}>Unlocked ✔</div> : null}
        </div>
      )}
      <div class="badge-grid">
        {ACHIEVEMENTS.map((x) => (
          <button class={`card badge ${p.achievements[x.id] ? '' : 'off'}`} onClick={() => setSel(x.id)}>
            <span class="b-icon">{x.icon}</span>
            {x.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Shop() {
  const p = profile.value!;
  const level = levelInfo(p.xp).level;
  const [tab, setTab] = useState<'theme' | 'frame' | 'avatar' | 'sound' | 'items'>('theme');
  const owned = (i: ShopItem) => i.price === 0 || p.owned.includes(i.id);
  const equipped = (i: ShopItem) => p.equipped.theme === i.id || p.equipped.frame === i.id || p.equipped.sound === i.id || (i.kind === 'avatar' && p.avatar === i.value);

  const act = (i: ShopItem) => {
    if (owned(i)) { equipItem(i); sfx('tap'); return; }
    const err = buyItem(i);
    if (err) toast({ icon: '⛔', title: err });
    else { sfx('coin'); toast({ icon: '🛍️', title: `Unlocked ${i.name}!` }); }
  };

  const list: ShopItem[] = tab === 'theme' ? THEMES : tab === 'frame' ? FRAMES : tab === 'sound' ? SOUNDS : tab === 'avatar' ? AVATAR_ITEMS : [];

  return (
    <div>
      <TopBar title="Shop" onBack={() => go('me')} right={<span class="chip gold">🪙 {p.coins}</span>} />
      <div class="row wrap mb">
        {(['theme', 'frame', 'avatar', 'sound', 'items'] as const).map((t) => (
          <button class={`btn small ${tab === t ? '' : 'ghost'}`} onClick={() => setTab(t)}>{{ theme: '🎨 Themes', frame: '🖼️ Frames', avatar: '😺 Avatars', sound: '🔊 Sounds', items: '🧊 Items' }[t]}</button>
        ))}
      </div>
      {tab === 'items' ? (
        <div class="card col">
          <div class="row"><span style={{ fontSize: '2rem' }}>🧊</span><div class="spacer"><strong>{FREEZE_ITEM.name}</strong><div class="small muted">{FREEZE_ITEM.desc}</div></div></div>
          <div class="row between"><span class="small">You have {p.streak.freezes}/{MAX_FREEZES}</span><button class="btn gold small" onClick={() => act(FREEZE_ITEM)}>Buy · {FREEZE_ITEM.price} 🪙</button></div>
          <p class="small muted" style={{ margin: 0 }}>You also earn a free freeze every 7-day streak milestone.</p>
        </div>
      ) : (
        <div class="grid3">
          {tab === 'avatar' && AVATARS_FREE.map((e) => (
            <button class={`card shop-item ${p.avatar === e ? 'neon' : ''}`} onClick={() => equipItem({ id: `avatar:${e}`, kind: 'avatar', name: e, price: 0, value: e })}>
              <span style={{ fontSize: '2rem' }}>{e}</span><span class="small muted">{p.avatar === e ? 'Equipped' : 'Free'}</span>
            </button>
          ))}
          {list.map((i) => {
            const lockedLv = i.minLevel && level < i.minLevel;
            return (
              <button class={`card shop-item ${equipped(i) ? 'neon' : ''} ${lockedLv ? 'locked' : ''}`} onClick={() => act(i)}>
                {i.kind === 'theme' && <div class="swatch" style={{ background: `linear-gradient(90deg, ${(i.value as string[])[0]}, ${(i.value as string[])[1]})`, boxShadow: `inset 0 -14px 0 ${(i.value as string[])[3]}` }} />}
                {i.kind === 'frame' && <Avatar emoji={p.avatar} frame={i.id} size={44} />}
                {i.kind === 'avatar' && <span style={{ fontSize: '2rem' }}>{i.value}</span>}
                {i.kind === 'sound' && <span style={{ fontSize: '2rem' }}>🔊</span>}
                <span class="small"><strong>{i.kind === 'avatar' ? '' : i.name}</strong></span>
                <span class="small muted">{equipped(i) ? 'Equipped' : owned(i) ? 'Owned' : lockedLv ? `🔒 Lv ${i.minLevel}` : `${i.price} 🪙`}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
