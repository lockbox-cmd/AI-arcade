import { signal } from '@preact/signals';
import { useState } from 'preact/hooks';
import type { Profile } from '../core/profile';
import { type AiModel, checkPin, config, deleteProfile, hashPin, mutate, profile, profiles, replaceProfile, setConfig, toast } from '../core/store';
import { Modal, Toggle, TopBar } from '../ui/components';
import { go } from '../ui/router';

/** Parent zone stays unlocked until the app is closed. */
export const parentUnlocked = signal(false);

function encodeBackup(p: Profile): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, profile: p }));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return `NABACKUP:${btoa(bin)}`;
}

function decodeBackup(text: string): Profile | null {
  try {
    const raw = text.trim().replace(/^NABACKUP:/, '');
    const bin = atob(raw);
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const data = JSON.parse(json);
    const p = data.profile as Profile;
    if (!p?.id || typeof p.xp !== 'number' || !p.srs) return null;
    return p;
  } catch {
    return null;
  }
}

export function Settings() {
  const p = profile.value!;
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  const exportBackup = async () => {
    const code = encodeBackup(p);
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neural-arcade-${p.name.toLowerCase().replace(/\W+/g, '-')}-backup.txt`;
    a.click();
    URL.revokeObjectURL(url);
    try {
      await navigator.clipboard.writeText(code);
      toast({ icon: '💾', title: 'Backup downloaded & copied' });
    } catch {
      toast({ icon: '💾', title: 'Backup downloaded' });
    }
  };

  const doImport = (text: string) => {
    const imported = decodeBackup(text);
    if (!imported) {
      toast({ icon: '⛔', title: 'That backup didn’t work', text: 'Check you pasted the whole thing.' });
      return;
    }
    replaceProfile(imported);
    setShowImport(false);
    toast({ icon: '✅', title: `Restored ${imported.name}` });
  };

  return (
    <div class="col">
      <TopBar title="Settings" onBack={() => go('me')} />
      <div class="card">
        <h3>Game</h3>
        <Toggle label="🔊 Sound effects" on={p.settings.sound} onChange={(v) => mutate((x) => { x.settings.sound = v; })} />
        <Toggle label="📳 Vibration" on={p.settings.haptics} onChange={(v) => mutate((x) => { x.settings.haptics = v; })} />
      </div>

      <div class="card">
        <h3>📲 Install on your phone</h3>
        <p class="small muted" style={{ margin: 0, lineHeight: 1.6 }}>
          <strong>iPhone/iPad (Safari):</strong> tap Share → “Add to Home Screen”.<br />
          <strong>Android (Chrome):</strong> tap ⋮ → “Install app” or “Add to Home screen”.<br />
          Once installed it works offline. Progress is saved on this device — use backups to move it.
        </p>
      </div>

      <div class="card col">
        <h3 style={{ margin: 0 }}>💾 Backup & restore</h3>
        <p class="small muted" style={{ margin: 0 }}>Save {p.name}’s progress to a file, or restore a backup (also how you move progress to a new phone).</p>
        <div class="grid2">
          <button class="btn alt" onClick={exportBackup}>Export</button>
          <button class="btn ghost" onClick={() => setShowImport(true)}>Import</button>
        </div>
      </div>

      <ParentZone />

      {showImport && (
        <Modal onClose={() => setShowImport(false)}>
          <h2>Restore a backup</h2>
          <input type="file" accept=".txt,text/plain" class="input" onChange={async (e) => {
            const f = (e.target as HTMLInputElement).files?.[0];
            if (f) doImport(await f.text());
          }} />
          <p class="small muted center">— or paste the backup text —</p>
          <textarea class="input" value={importText} placeholder="NABACKUP:…" onInput={(e) => setImportText((e.target as HTMLTextAreaElement).value)} />
          <button class="btn big mt" disabled={!importText.trim()} onClick={() => doImport(importText)}>Restore</button>
        </Modal>
      )}
      <p class="small muted center">NEURAL ARCADE · made for curious families · v1.0</p>
    </div>
  );
}

function ParentZone() {
  const [pin, setPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [key, setKey] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const cfg = config.value;

  if (cfg.pinHash && !parentUnlocked.value) {
    return (
      <div class="card col">
        <h3 style={{ margin: 0 }}>🔐 Parent zone</h3>
        <p class="small muted" style={{ margin: 0 }}>AI settings and player management are PIN-protected.</p>
        <input class="input" type="password" inputMode="numeric" placeholder="Parent PIN" value={pin} onInput={(e) => setPin((e.target as HTMLInputElement).value)} />
        <button class="btn" onClick={async () => {
          if (await checkPin(pin)) { parentUnlocked.value = true; setPin(''); }
          else toast({ icon: '⛔', title: 'Wrong PIN' });
        }}>Unlock</button>
      </div>
    );
  }

  return (
    <div class="card col">
      <h3 style={{ margin: 0 }}>🔐 Parent zone</h3>
      <div class="field" style={{ margin: 0 }}>
        <label>{cfg.pinHash ? 'Change parent PIN' : 'Set a parent PIN (recommended before adding an API key)'}</label>
        <div class="row">
          <input class="input" type="password" inputMode="numeric" placeholder="4+ digits" value={newPin} onInput={(e) => setNewPin((e.target as HTMLInputElement).value)} />
          <button class="btn small" disabled={newPin.length < 4} onClick={async () => {
            setConfig({ pinHash: await hashPin(newPin) });
            parentUnlocked.value = true;
            setNewPin('');
            toast({ icon: '🔐', title: 'PIN saved' });
          }}>Save</button>
        </div>
      </div>

      <h3 style={{ margin: '8px 0 0' }}>🤖 Claude AI features (optional)</h3>
      <p class="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
        Add your own Anthropic API key to unlock the AI Tutor, Endless Mode and “Explain it” grading. The key is stored only on this device and sent
        straight from this browser to Anthropic. Each use costs a small amount on your API account. Get a key at console.anthropic.com.
      </p>
      <div class="field" style={{ margin: 0 }}>
        <label>API key {cfg.apiKey ? `(saved: …${cfg.apiKey.slice(-4)})` : ''}</label>
        <div class="row">
          <input class="input" type="password" autoComplete="off" placeholder="sk-ant-…" value={key} onInput={(e) => setKey((e.target as HTMLInputElement).value)} />
          <button class="btn small" disabled={!key.trim().startsWith('sk-')} onClick={() => { setConfig({ apiKey: key.trim() }); setKey(''); toast({ icon: '🔑', title: 'API key saved on this device' }); }}>Save</button>
        </div>
        {cfg.apiKey && <button class="btn ghost small" onClick={() => setConfig({ apiKey: null })}>Remove key</button>}
      </div>
      <div class="field" style={{ margin: 0 }}>
        <label>Model</label>
        <select class="input" value={cfg.model} onChange={(e) => setConfig({ model: (e.target as HTMLSelectElement).value as AiModel })}>
          <option value="claude-opus-5-5">Claude Opus 5.5 — best quality (default)</option>
          <option value="claude-sonnet-5-5">Claude Sonnet 5.5 — fast, lower cost</option>
          <option value="claude-haiku-5-5">Claude Haiku 5.5 — fastest, lowest cost</option>
        </select>
      </div>
      <div>
        <label class="small muted">Allow AI features for:</label>
        {profiles.value.map((x) => (
          <Toggle label={`${x.avatar} ${x.name}`} on={x.settings.allowAI} onChange={(v) => replaceProfile({ ...x, settings: { ...x.settings, allowAI: v } })} />
        ))}
      </div>

      <h3 style={{ margin: '8px 0 0' }}>👥 Players</h3>
      {profiles.value.map((x) => (
        <div class="row between">
          <span>{x.avatar} {x.name}</span>
          <button class="btn ghost small" style={{ borderColor: 'var(--bad)' }} onClick={() => setConfirmDelete(x.id)}>Delete</button>
        </div>
      ))}
      {confirmDelete && (
        <Modal onClose={() => setConfirmDelete(null)}>
          <h2>Delete {profiles.value.find((x) => x.id === confirmDelete)?.name}?</h2>
          <p class="muted">All of their progress on this device will be erased. Export a backup first if you might want it back.</p>
          <div class="grid2">
            <button class="btn ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button class="btn" style={{ borderColor: 'var(--bad)' }} onClick={() => { deleteProfile(confirmDelete); setConfirmDelete(null); if (!profile.value) go('profiles'); }}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
