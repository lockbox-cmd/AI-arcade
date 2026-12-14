import { useEffect } from 'preact/hooks';
import type { RegionId } from './content/types';
import type { MinigameId } from './core/actions';
import { dayNumber } from './core/date';
import { THEMES } from './core/shop';
import { isDue } from './core/srs';
import { aiAvailable, profile, ready } from './core/store';
import { Empty, Toasts } from './ui/components';
import { go, route } from './ui/router';
import { AiExplain, AiEndless, AiTutor } from './screens/Ai';
import { Arcade, Game } from './screens/Arcade';
import { MapScreen, NodeScreen, RegionScreen } from './screens/Campaign';
import { Challenge, Daily } from './screens/Daily';
import { Home } from './screens/Home';
import { Achievements, Me, Shop } from './screens/Me';
import { Profiles } from './screens/Profiles';
import { Settings } from './screens/Settings';
import { Codex, Review } from './screens/Study';

function applyTheme(themeId: string) {
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const [accent, accent2, bg, bg2] = theme.value as string[];
  const root = document.documentElement.style;
  root.setProperty('--accent', accent);
  root.setProperty('--accent2', accent2);
  root.setProperty('--bg', bg);
  root.setProperty('--bg2', bg2);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

const NAV = [
  { path: '', icon: '🏠', label: 'Home' },
  { path: 'map', icon: '🗺️', label: 'Map' },
  { path: 'arcade', icon: '🕹️', label: 'Arcade' },
  { path: 'codex', icon: '📖', label: 'Codex' },
  { path: 'me', icon: '👤', label: 'Me' },
];

function screen(path: string[], query: URLSearchParams) {
  const [a, b] = path;
  switch (a) {
    case undefined: return { el: <Home />, nav: true };
    case 'daily': return { el: b === 'challenge' ? <Challenge /> : <Daily />, nav: false };
    case 'challenge': return { el: <Challenge code={b} />, nav: false };
    case 'map': return { el: <MapScreen />, nav: true };
    case 'region': return { el: <RegionScreen id={b as RegionId} />, nav: true };
    case 'node': return { el: <NodeScreen id={b} hard={query.get('hard') === '1'} />, nav: false };
    case 'review': return { el: <Review />, nav: false };
    case 'codex': return { el: <Codex />, nav: true };
    case 'arcade': return { el: <Arcade />, nav: true };
    case 'game': return { el: <Game id={b as MinigameId} />, nav: false };
    case 'me': return { el: <Me />, nav: true };
    case 'achievements': return { el: <Achievements />, nav: true };
    case 'shop': return { el: <Shop />, nav: true };
    case 'settings': return { el: <Settings />, nav: true };
    case 'ai':
      if (!aiAvailable.value) return { el: <Empty icon="🔒" title="AI features are off" text="A parent can turn them on in Me → ⚙️ Settings → Parent zone." />, nav: true };
      if (b === 'tutor') return { el: <AiTutor termId={query.get('term') ?? undefined} />, nav: true };
      if (b === 'endless') return { el: <AiEndless />, nav: false };
      if (b === 'explain') return { el: <AiExplain />, nav: false };
      return { el: <Empty icon="❓" title="Not found" />, nav: true };
    default: return { el: <Empty icon="❓" title="Page not found"><button class="btn" onClick={() => go('')}>Home</button></Empty>, nav: true };
  }
}

export function App() {
  const p = profile.value;
  const { path, query } = route.value;

  useEffect(() => applyTheme(p?.equipped.theme ?? 'theme:synthwave'), [p?.equipped.theme]);

  if (!ready.value) return <div class="app center" style={{ paddingTop: '40vh' }}><div class="logo">LOADING…</div></div>;

  if (!p || path[0] === 'profiles') {
    return (
      <>
        <div class="backdrop" />
        <div class="app no-nav"><Profiles /></div>
        <Toasts />
      </>
    );
  }

  const { el, nav } = screen(path, query);
  const active = path[0] ?? '';
  const due = Object.values(p.srs).filter((c) => isDue(c, dayNumber())).length;
  const navActive = (n: string) => n === active || (n === 'map' && active === 'region') || (n === 'me' && ['achievements', 'shop', 'settings'].includes(active));

  return (
    <>
      <div class="backdrop" />
      <main class={`app ${nav ? '' : 'no-nav'}`}>{el}</main>
      {nav && (
        <nav class="nav" aria-label="Main">
          <div class="nav-inner">
            {NAV.map((n) => (
              <a href={`#/${n.path}`} class={navActive(n.path) ? 'active' : ''} aria-current={navActive(n.path) ? 'page' : undefined}>
                <span>{n.icon}</span>
                <span>{n.label}</span>
                {n.path === '' && due > 0 && <span class="badge">{due}</span>}
              </a>
            ))}
          </div>
        </nav>
      )}
      <Toasts />
    </>
  );
}
