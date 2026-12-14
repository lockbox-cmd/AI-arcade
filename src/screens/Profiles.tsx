import { useState } from 'preact/hooks';
import { AVATARS_FREE } from '../core/profile';
import { levelInfo, titleFor } from '../core/progress';
import { addProfile, profiles, switchProfile } from '../core/store';
import { sfx } from '../core/fx';
import { Avatar } from '../ui/components';
import { go } from '../ui/router';

export function Profiles() {
  const [creating, setCreating] = useState(profiles.value.length === 0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS_FREE[0]);

  return (
    <div class="col">
      <div class="center" style={{ padding: '28px 0 8px' }}>
        <div class="logo">NEURAL<br />ARCADE</div>
        <p class="muted small">Learn AI, one neon level at a time.</p>
      </div>
      {!creating && (
        <>
          <h2>Who’s playing?</h2>
          {profiles.value.map((p) => {
            const lv = levelInfo(p.xp).level;
            return (
              <button class="card tap row" onClick={() => { sfx('tap'); switchProfile(p.id); go(''); }}>
                <Avatar emoji={p.avatar} frame={p.equipped.frame} size={52} />
                <div class="spacer">
                  <strong>{p.name}</strong>
                  <div class="small muted">Level {lv} · {titleFor(lv)}</div>
                </div>
                <span class="chip fire">🔥 {p.streak.current}</span>
              </button>
            );
          })}
          <button class="btn alt big" onClick={() => setCreating(true)}>＋ New player</button>
        </>
      )}
      {creating && (
        <div class="card neon col">
          <h2>New player</h2>
          <div class="field">
            <label for="pname">Name</label>
            <input id="pname" class="input" maxLength={16} value={name} placeholder="Your name" onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          </div>
          <div class="field">
            <label>Pick an avatar</label>
            <div class="row wrap">
              {AVATARS_FREE.map((a) => (
                <button class="iconbtn" aria-label={`Avatar ${a}`} style={{ borderRadius: 12, outline: a === avatar ? '2px solid var(--accent)' : 'none' }} onClick={() => setAvatar(a)}>{a}</button>
              ))}
            </div>
          </div>
          <button class="btn big" disabled={!name.trim()} onClick={() => { sfx('level'); addProfile(name, avatar); go(''); }}>
            Start playing ▶
          </button>
          {profiles.value.length > 0 && <button class="btn ghost" onClick={() => setCreating(false)}>Cancel</button>}
        </div>
      )}
    </div>
  );
}
