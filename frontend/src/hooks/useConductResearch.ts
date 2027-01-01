import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { httpService } from '@/services/http';
import { saveResearchSession } from '@/services/storage/researchHistory';
import type { ResearchRequest, ResearchResult } from '@/types/research';
import { researchQueryKeys } from './researchQueryKeys';

// Runs one research request and saves the finished result to history.
//
//   const conductResearch = useConductResearch();
//   conductResearch.mutate({ query, maxIterations: 1, includeEvaluation: true });
//   conductResearch.data // ResearchResult once it finishes
export function useConductResearch(): UseMutationResult<ResearchResult, Error, ResearchRequest> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: httpService.conductResearch,
    onSuccess: (result) => {
      saveResearchSession(result);
      void queryClient.invalidateQueries({ queryKey: researchQueryKeys.sessions });
    },
  });
}
