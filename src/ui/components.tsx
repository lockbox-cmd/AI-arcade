import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { MASTERY_NAMES, type MasteryLevel } from '../core/srs';
import { itemById } from '../core/shop';
import { profile, toasts } from '../core/store';
import { levelInfo } from '../core/progress';
import { back } from './router';
import { sfx } from '../core/fx';

export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: ComponentChildren }) {
  return (
    <div class="topbar">
      <button class="iconbtn" aria-label="Back" onClick={() => { sfx('tap'); (onBack ?? (() => back()))(); }}>‹</button>
      <h1 class="spacer">{title}</h1>
      {right}
    </div>
  );
}

export function Bar({ value, max, thin }: { value: number; max: number; thin?: boolean }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div class={`bar ${thin ? 'thin' : ''}`} role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Avatar({ emoji, frame, size = 48 }: { emoji: string; frame?: string; size?: number }) {
  const cls = (itemById(frame ?? 'frame:none')?.value as string) ?? 'frame-none';
  return (
    <span class={`avatar ${cls}`} style={{ width: size, height: size, fontSize: size * 0.55 }}>
      {emoji}
    </span>
  );
}

export function Stars({ n, max = 3 }: { n: number; max?: number }) {
  return (
    <div class="stars" aria-label={`${n} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span class={i < n ? '' : 'off'}>⭐</span>
      ))}
    </div>
  );
}

export function MasteryPips({ level }: { level: MasteryLevel }) {
  return (
    <span class="mastery" title={MASTERY_NAMES[level]} aria-label={`Mastery: ${MASTERY_NAMES[level]}`}>
      {[1, 2, 3, 4].map((i) => (
        <i class={level >= i ? 'on' : ''} />
      ))}
    </span>
  );
}

export function Modal({ onClose, children }: { onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div class="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="modal" role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div class="switch">
      <span>{label}</span>
      <button class={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
    </div>
  );
}

export function Toasts() {
  return (
    <div class="toasts" aria-live="polite">
      {toasts.value.map((t) => (
        <div key={t.id} class={`toast ${t.kind ?? ''}`}>
          <span class="icon">{t.icon}</span>
          <div>
            <strong>{t.title}</strong>
            {t.text && <div class="small muted">{t.text}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function XpPop({ amount }: { amount: number }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setShow(false), 900);
    return () => clearTimeout(id);
  }, [amount]);
  return show && amount > 0 ? <div class="xp-pop">+{amount} XP</div> : null;
}

export function Confetti() {
  const colors = ['var(--accent)', 'var(--accent2)', 'var(--gold)', '#9b3dff', '#3dff8b'];
  return (
    <div class="confetti" aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => (
        <i
          style={{
            left: `${Math.random() * 100}%`,
            background: colors[i % colors.length],
            animationDuration: `${1.6 + Math.random() * 1.8}s`,
            animationDelay: `${Math.random() * 0.4}s`,
          }}
        />
      ))}
    </div>
  );
}

export function LevelBadge() {
  const p = profile.value;
  if (!p) return null;
  const { level, into, need } = levelInfo(p.xp);
  return (
    <div style={{ minWidth: 120 }}>
      <div class="row between small"><span class="pixel">LV {level}</span><span class="muted">{need ? `${into}/${need}` : 'MAX'}</span></div>
      <Bar value={into} max={need || 1} thin />
    </div>
  );
}

export function Empty({ icon, title, text, children }: { icon: string; title: string; text?: string; children?: ComponentChildren }) {
  return (
    <div class="card center col" style={{ alignItems: 'center', padding: 28 }}>
      <div style={{ fontSize: '2.6rem' }}>{icon}</div>
      <h2>{title}</h2>
      {text && <p class="muted" style={{ margin: 0 }}>{text}</p>}
      {children}
    </div>
  );
}
