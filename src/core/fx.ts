/** Synthesized sound effects (no audio files) and haptics. */
import { profile } from './store';
import { itemById } from './shop';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

type Sfx = 'tap' | 'correct' | 'wrong' | 'combo' | 'level' | 'coin' | 'win' | 'lose' | 'flip';

const NOTES: Record<Sfx, [number, number][]> = {
  tap: [[660, 0.04]],
  flip: [[520, 0.05], [780, 0.05]],
  correct: [[660, 0.07], [990, 0.11]],
  wrong: [[220, 0.12], [165, 0.18]],
  combo: [[784, 0.06], [988, 0.06], [1319, 0.12]],
  coin: [[1319, 0.05], [1760, 0.1]],
  level: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.22]],
  win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.12], [784, 0.08], [1047, 0.3]],
  lose: [[392, 0.15], [330, 0.15], [262, 0.35]],
};

export function sfx(name: Sfx) {
  const p = profile.value;
  if (p && !p.settings.sound) return;
  const ac = audio();
  if (!ac) return;
  const wave = (itemById(p?.equipped.sound ?? 'sound:chip')?.value as OscillatorType) ?? 'square';
  let t = ac.currentTime;
  for (const [freq, dur] of NOTES[name]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(wave === 'sine' ? 0.18 : 0.07, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    t += dur * 0.9;
  }
}

export function buzz(pattern: number | number[]) {
  const p = profile.value;
  if (p && !p.settings.haptics) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}
