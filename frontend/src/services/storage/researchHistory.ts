import type { ResearchResult } from '@/types/research';

// Finished runs are kept in the browser only; the backend stores nothing.
const STORAGE_KEY = 'research-sessions';
const MAX_STORED_SESSIONS = 10;

export function listResearchSessions(): ResearchResult[] {
  const storedJson = localStorage.getItem(STORAGE_KEY);
  if (storedJson === null) {
    return [];
  }

  try {
    const sessions: unknown = JSON.parse(storedJson);
    return Array.isArray(sessions) ? sessions.filter(isResearchResult) : [];
  } catch {
    return [];
  }
}

export function getResearchSession(sessionId: string): ResearchResult | null {
  return listResearchSessions().find((session) => session.sessionId === sessionId) ?? null;
}

export function saveResearchSession(session: ResearchResult): void {
  const sessions = [session, ...listResearchSessions()].slice(0, MAX_STORED_SESSIONS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function deleteResearchSession(sessionId: string): void {
  const sessions = listResearchSessions().filter((session) => session.sessionId !== sessionId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

// Sessions saved by older versions of the app have a different shape
// (finalReport instead of report). They are skipped instead of crashing
// the history page.
function isResearchResult(value: unknown): value is ResearchResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return 'sessionId' in value && 'report' in value && 'metrics' in value;
}
