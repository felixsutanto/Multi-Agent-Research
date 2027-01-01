import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { deleteResearchSession, getResearchSession, listResearchSessions } from '@/services/storage/researchHistory';
import type { ResearchResult } from '@/types/research';
import { researchQueryKeys } from './researchQueryKeys';

// History lives in localStorage. Reading it through TanStack Query keeps the
// history page and the research page in sync after a run or a delete.

export function useResearchSessions(): UseQueryResult<ResearchResult[]> {
  return useQuery({
    queryKey: researchQueryKeys.sessions,
    queryFn: listResearchSessions,
  });
}

export function useResearchSession(sessionId: string | null): UseQueryResult<ResearchResult | null> {
  return useQuery({
    queryKey: researchQueryKeys.session(sessionId ?? ''),
    queryFn: () => (sessionId === null ? null : getResearchSession(sessionId)),
    enabled: sessionId !== null,
  });
}

export function useDeleteResearchSession(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => deleteResearchSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: researchQueryKeys.sessions });
    },
  });
}
