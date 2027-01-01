const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

export interface ElapsedTime {
  unit: 'day' | 'hour' | 'minute' | 'second';
  amount: number;
}

// nowMs is a parameter so the function stays pure and testable.
export function calculateElapsedTime(timestamp: string, nowMs: number): ElapsedTime {
  const elapsedSeconds = Math.trunc((nowMs - Date.parse(timestamp)) / MS_PER_SECOND);
  const elapsedMinutes = Math.trunc(elapsedSeconds / SECONDS_PER_MINUTE);
  const elapsedHours = Math.trunc(elapsedMinutes / MINUTES_PER_HOUR);
  const elapsedDays = Math.trunc(elapsedHours / HOURS_PER_DAY);

  if (elapsedDays > 0) {
    return { unit: 'day', amount: elapsedDays };
  }
  if (elapsedHours > 0) {
    return { unit: 'hour', amount: elapsedHours };
  }
  if (elapsedMinutes > 0) {
    return { unit: 'minute', amount: elapsedMinutes };
  }
  return { unit: 'second', amount: Math.max(elapsedSeconds, 0) };
}

// Intl picks the right words and plural form for each language.
export function formatRelativeTime(timestamp: string, nowMs: number, locale: string): string {
  const { unit, amount } = calculateElapsedTime(timestamp, nowMs);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  return formatter.format(-amount, unit);
}

// 75_000 -> "1:15". Used for the running clock, so it never goes below zero.
export function formatElapsed(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / MS_PER_SECOND));
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
