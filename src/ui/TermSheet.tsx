import { REGION_BY_ID, TERM_BY_ID } from '../content';
import { dayNumber } from '../core/date';
import { mastery, MASTERY_NAMES } from '../core/srs';
import { aiAvailable, profile } from '../core/store';
import { MasteryPips, Modal } from './components';
import { go } from './router';

export function TermSheet({ termId, onClose, onOpen }: { termId: string; onClose: () => void; onOpen?: (id: string) => void }) {
  const term = TERM_BY_ID[termId];
  const p = profile.value;
  if (!term || !p) return null;
  const card = p.srs[term.id];
  const level = mastery(card);
  const region = REGION_BY_ID[term.region];
  const due = card ? card.due - dayNumber() : null;
  return (
    <Modal onClose={onClose}>
      <div class="col">
        <div class="row between">
          <span class="tag">{region.icon} {region.name} · Tier {term.tier}</span>
          <button class="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div class="term-title glow2">{term.term}</div>
        <div>
          <div class="section-label">Definition</div>
          <div>{term.def}</div>
        </div>
        <div>
          <div class="section-label">In plain words</div>
          <div>{term.simple}</div>
        </div>
        <div>
          <div class="section-label">Example</div>
          <div class="muted">{term.example}</div>
        </div>
        {card && (
          <div class="row small muted">
            <MasteryPips level={level} /> {MASTERY_NAMES[level]}
            <span class="spacer" />
            {due != null && (due <= 0 ? 'Review due' : `Next review in ${due}d`)}
          </div>
        )}
        {term.related.length > 0 && (
          <div>
            <div class="section-label">Related</div>
            <div class="row wrap">
              {term.related.filter((id) => TERM_BY_ID[id]).map((id) => (
                <button class="btn ghost small" onClick={() => onOpen?.(id)}>
                  {p.srs[id] ? TERM_BY_ID[id].term : '❔ Undiscovered'}
                </button>
              ))}
            </div>
          </div>
        )}
        {aiAvailable.value && (
          <button class="btn alt" onClick={() => { onClose(); go(`ai/tutor?term=${term.id}`); }}>
            🎓 Explain it differently (AI Tutor)
          </button>
        )}
      </div>
    </Modal>
  );
}
