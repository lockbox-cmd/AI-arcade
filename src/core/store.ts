import { computed, signal } from '@preact/signals';
import { get, set } from 'idb-keyval';
import { checkAchievements } from './achievements';
import { dayNumber, weekKey } from './date';
import { migrateProfile, newProfile, type Profile } from './profile';
import { levelInfo, titleFor } from './progress';
import { ensureWeek } from './quests';

// ---------------- app-wide config (shared by all profiles on this device) ----------------

export type AiModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5';

export interface AppConfig {
  activeId: string | null;
  pinHash: string | null;
  apiKey: string | null;
  model: AiModel;
}

const DEFAULT_CONFIG: AppConfig = { activeId: null, pinHash: null, apiKey: null, model: 'claude-opus-5-5' };

export const config = signal<AppConfig>(DEFAULT_CONFIG);
export const profiles = signal<Profile[]>([]);
export const ready = signal(false);

export const profile = computed(() => profiles.value.find((p) => p.id === config.value.activeId) ?? null);

const KEY_PROFILES = 'na:profiles';
const KEY_CONFIG = 'na:config';

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void set(KEY_PROFILES, profiles.value);
    void set(KEY_CONFIG, config.value);
  }, 200);
}

export async function loadStore() {
  try {
    const [ps, cfg] = await Promise.all([get<Profile[]>(KEY_PROFILES), get<AppConfig>(KEY_CONFIG)]);
    profiles.value = (ps ?? []).map(migrateProfile);
    config.value = { ...DEFAULT_CONFIG, ...(cfg ?? {}) };
    if (config.value.activeId && !profiles.value.some((p) => p.id === config.value.activeId)) {
      config.value = { ...config.value, activeId: null };
    }
  } catch (e) {
    console.error('Failed to load saved data', e);
  }
  // Ask the browser not to evict our data under storage pressure.
  void navigator.storage?.persist?.();
  ready.value = true;
}

export function setConfig(patch: Partial<AppConfig>) {
  config.value = { ...config.value, ...patch };
  scheduleSave();
}

export function addProfile(name: string, avatar: string): Profile {
  const p = newProfile(name, avatar);
  profiles.value = [...profiles.value, p];
  setConfig({ activeId: p.id });
  return p;
}

export function switchProfile(id: string | null) {
  setConfig({ activeId: id });
}

export function deleteProfile(id: string) {
  profiles.value = profiles.value.filter((p) => p.id !== id);
  if (config.value.activeId === id) setConfig({ activeId: null });
  else scheduleSave();
}

export function replaceProfile(p: Profile) {
  const migrated = migrateProfile(p);
  const exists = profiles.value.some((x) => x.id === migrated.id);
  profiles.value = exists ? profiles.value.map((x) => (x.id === migrated.id ? migrated : x)) : [...profiles.value, migrated];
  scheduleSave();
}

// ---------------- toasts ----------------

export interface Toast {
  id: number;
  icon: string;
  title: string;
  text?: string;
  kind?: 'level' | 'achievement' | 'info' | 'quest';
}

export const toasts = signal<Toast[]>([]);
let toastId = 0;

export function toast(t: Omit<Toast, 'id'>) {
  const item = { ...t, id: ++toastId };
  toasts.value = [...toasts.value, item];
  setTimeout(() => {
    toasts.value = toasts.value.filter((x) => x.id !== item.id);
  }, 2800);
}

// ---------------- mutations ----------------

/**
 * Apply a change to the active profile, then handle level-ups, achievements and saving.
 * All game progress goes through here.
 */
export function mutate(fn: (p: Profile) => void) {
  const current = profile.value;
  if (!current) return;
  const p = (typeof structuredClone === 'function' ? structuredClone(current) : JSON.parse(JSON.stringify(current)));
  const beforeLevel = levelInfo(p.xp).level;
  ensureWeek(p, weekKey());
  fn(p);
  const afterLevel = levelInfo(p.xp).level;
  if (afterLevel > beforeLevel) {
    const bonus = (afterLevel - beforeLevel) * 25;
    p.coins += bonus;
    p.stats.coinsEarned += bonus;
    toast({ icon: '⬆️', title: `Level ${afterLevel}!`, text: `${titleFor(afterLevel)} · +${bonus} coins`, kind: 'level' });
  }
  for (const a of checkAchievements(p, dayNumber())) {
    toast({ icon: a.icon, title: `Achievement: ${a.name}`, text: `+${a.coins} coins`, kind: 'achievement' });
  }
  profiles.value = profiles.value.map((x) => (x.id === p.id ? p : x));
  scheduleSave();
}

// ---------------- parent PIN ----------------

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`neural-arcade:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function checkPin(pin: string): Promise<boolean> {
  if (!config.value.pinHash) return true;
  return (await hashPin(pin)) === config.value.pinHash;
}

/** AI features need a key on this device and the parent's permission for this profile. */
export const aiAvailable = computed(() => Boolean(config.value.apiKey && profile.value?.settings.allowAI));
