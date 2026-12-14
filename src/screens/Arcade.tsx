import type { MinigameId } from '../core/actions';
import { profile } from '../core/store';
import { Empty } from '../ui/components';
import { go } from '../ui/router';
import { AiOrNot } from './games/AiOrNot';
import { Crossword } from './games/Crossword';
import { Lightning } from './games/Lightning';
import { Match } from './games/Match';
import { Pipeline } from './games/Pipeline';
import { SortIt } from './games/SortIt';

export const GAMES: { id: MinigameId; icon: string; name: string; desc: string; needs?: number }[] = [
  { id: 'lightning', icon: '🌩️', name: 'Lightning Round', desc: '60 seconds. Match definitions to terms as fast as you can. Combos multiply!' },
  { id: 'match', icon: '🧩', name: 'Term Match', desc: 'Flip tiles to pair each term with its meaning. Fewer moves = more points.' },
  { id: 'sort', icon: '🗂️', name: 'Sort It', desc: 'Sort examples into the right bucket: supervised vs unsupervised, myth vs fact…' },
  { id: 'ainot', icon: '🤔', name: 'AI or Not?', desc: 'Is that gadget actually using AI — or just a simple rule? Trickier than it sounds.' },
  { id: 'pipeline', icon: '🛠️', name: 'Pipeline Builder', desc: 'Put the steps of real AI workflows in the right order.' },
  { id: 'crossword', icon: '✏️', name: 'Crossword', desc: 'A fresh crossword built from terms in your Codex.', needs: 8 },
];

export function Arcade() {
  const p = profile.value!;
  const seen = Object.keys(p.srs).length;
  return (
    <div class="col">
      <h1 class="glow">Arcade</h1>
      <p class="muted small" style={{ margin: 0 }}>Mini-games for quick practice. Each one earns XP, coins and counts toward quests.</p>
      {GAMES.map((g) => {
        const locked = g.needs && seen < g.needs;
        const plays = p.stats.minigames[g.id] ?? 0;
        return (
          <button class={`card tap row ${locked ? 'locked' : ''}`} disabled={Boolean(locked)} onClick={() => go(`game/${g.id}`)}>
            <div style={{ fontSize: '2.2rem', width: 52, textAlign: 'center' }}>{g.icon}</div>
            <div class="spacer">
              <strong>{g.name}</strong>
              <div class="small muted">{locked ? `Collect ${g.needs} terms in your Codex to unlock (${seen}/${g.needs}).` : g.desc}</div>
            </div>
            <span class="small muted">{plays ? `×${plays}` : 'NEW'}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Game({ id }: { id: MinigameId }) {
  switch (id) {
    case 'lightning': return <Lightning />;
    case 'match': return <Match />;
    case 'sort': return <SortIt />;
    case 'ainot': return <AiOrNot />;
    case 'pipeline': return <Pipeline />;
    case 'crossword': return <Crossword />;
    default: return <Empty icon="🕹️" title="Unknown game" />;
  }
}
