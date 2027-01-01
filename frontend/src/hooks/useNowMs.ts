import { useEffect, useState } from 'react';

const DEFAULT_REFRESH_MS = 60 * 1000;

// The current time as state, refreshed on an interval, so components that
// show "5 minutes ago" stay pure: they receive nowMs instead of calling
// Date.now() while rendering.
export function useNowMs(refreshMs: number = DEFAULT_REFRESH_MS): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = setInterval(() => setNowMs(Date.now()), refreshMs);
    return () => clearInterval(intervalId);
  }, [refreshMs]);

  return nowMs;
}
