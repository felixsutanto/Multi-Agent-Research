// Query keys in one place, so every hook invalidates the same cache entries.
export const researchQueryKeys = {
  sessions: ['research-sessions'] as const,
  session: (sessionId: string) => ['research-sessions', sessionId] as const,
};
