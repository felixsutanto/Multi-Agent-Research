// Domain types shared by the HTTP service, the history store and the pages.
// Field names are camelCase here; the service maps them from the API's
// snake_case response in one place (services/http/research.ts).

export const AGENT_NAMES = ['planner', 'researcher', 'analyst', 'synthesizer', 'critic'] as const;

export type AgentName = (typeof AGENT_NAMES)[number];

export interface ResearchRequest {
  query: string;
  maxIterations: number;
  includeEvaluation: boolean;
}

export interface Citation {
  id: number;
  title: string;
  url: string;
  accessedDate: string;
}

export interface AgentActivity {
  agent: AgentName;
  action: string;
  timestamp: string;
  details: Record<string, unknown> | null;
}

// Every score is between 0 and 1. A score is null when the API did not
// compute it (for example when evaluation was turned off).
export interface QualityMetrics {
  contextRelevance: number | null;
  groundedness: number | null;
  answerRelevance: number | null;
  overallScore: number | null;
  citationCoverage: number | null;
  latencySeconds: number | null;
}

export interface ResearchResult {
  sessionId: string;
  query: string;
  report: string;
  isApproved: boolean;
  iterations: number;
  citations: Citation[];
  metrics: QualityMetrics;
  agentActivities: AgentActivity[];
  errors: string[];
  createdAt: string;
}
