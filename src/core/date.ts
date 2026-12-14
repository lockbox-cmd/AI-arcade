/** Local-calendar day helpers. Day numbers count days since 1970-01-01 in local time. */

export function dateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dayNumber(d = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

export function dayNumberFromKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/** Launch day of the game; Daily #1 is this day. */
export const LAUNCH_DAY = dayNumberFromKey('2026-12-14');

export function dailyNumber(d = new Date()): number {
  return dayNumber(d) - LAUNCH_DAY + 1;
}

/** ISO-like week key (Monday-based), e.g. "2026-W51". */
export function weekKey(d = new Date()): string {
  const day = dayNumber(d);
  // 1970-01-01 was a Thursday; shift so weeks start Monday.
  const monday = day - ((day + 3) % 7);
  return `W${monday}`;
}

export function daysUntilWeekReset(d = new Date()): number {
  const day = dayNumber(d);
  return 7 - ((day + 3) % 7);
}
