import { signal } from '@preact/signals';

function parse(): { path: string[]; query: URLSearchParams } {
  const raw = location.hash.replace(/^#\/?/, '');
  const [p, q = ''] = raw.split('?');
  return { path: p.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q) };
}

export const route = signal(parse());

window.addEventListener('hashchange', () => {
  route.value = parse();
  window.scrollTo(0, 0);
});

export function go(path: string) {
  const target = `#/${path.replace(/^\/+/, '')}`;
  if (location.hash === target) route.value = parse();
  else location.hash = target;
}

export function back(fallback = '') {
  if (history.length > 1) history.back();
  else go(fallback);
}
