import type {
  AgentActivity,
  AgentName,
  Citation,
  QualityMetrics,
  ResearchRequest,
  ResearchResult,
} from '@/types/research';
import { AGENT_NAMES } from '@/types/research';
import { HOST, RESEARCH_TIMEOUT_MS } from './constants';
import { HttpError } from './errors';

// Shapes of the JSON the FastAPI backend returns (src/api/main.py).
interface ApiCitation {
  id: number;
  source: string;
  title: string;
  url: string | null;
  accessed_date: string;
}

interface ApiMetrics {
  context_relevance: number | null;
  groundedness: number | null;
  answer_relevance: number | null;
  overall_score: number | null;
  citation_coverage: number | null;
  latency_seconds: number | null;
}

interface ApiAgentLog {
  agent: string;
  action: string;
  timestamp: string;
  output: Record<string, unknown> | null;
}

interface ApiResearchResponse {
  query: string;
  report: string;
  citations: ApiCitation[];
  metrics: ApiMetrics;
  agent_log: ApiAgentLog[];
  iterations: number;
  approved: boolean;
  errors: string[];
}

interface ApiErrorBody {
  detail?: unknown;
}

// Runs the whole five-agent workflow and resolves with the finished result.
export async function conductResearch(request: ResearchRequest): Promise<ResearchResult> {
  const { query, maxIterations, includeEvaluation } = request;
  const response = await fetch(`${HOST}/research`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      max_iterations: maxIterations,
      include_evaluation: includeEvaluation,
    }),
    signal: AbortSignal.timeout(RESEARCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new HttpError(response.status, await readErrorMessage(response));
  }

  const body: ApiResearchResponse = await response.json();
  return toResearchResult(body, new Date().toISOString());
}

async function readErrorMessage(response: Response): Promise<string> {
  const fallbackMessage = `Research request failed with status ${response.status}`;
  try {
    const body: ApiErrorBody = await response.json();
    return typeof body.detail === 'string' ? body.detail : fallbackMessage;
  } catch {
    return fallbackMessage;
  }
}

function toResearchResult(body: ApiResearchResponse, createdAt: string): ResearchResult {
  return {
    sessionId: crypto.randomUUID(),
    query: body.query,
    report: body.report,
    isApproved: body.approved,
    iterations: body.iterations,
    citations: body.citations.map(toCitation),
    metrics: toQualityMetrics(body.metrics),
    agentActivities: body.agent_log.filter(isKnownAgentLog).map(toAgentActivity),
    errors: body.errors,
    createdAt,
  };
}

function toCitation(citation: ApiCitation): Citation {
  return {
    id: citation.id,
    title: citation.title,
    url: citation.url ?? '',
    accessedDate: citation.accessed_date,
  };
}

function toQualityMetrics(metrics: ApiMetrics): QualityMetrics {
  return {
    contextRelevance: metrics.context_relevance,
    groundedness: metrics.groundedness,
    answerRelevance: metrics.answer_relevance,
    overallScore: metrics.overall_score,
    citationCoverage: metrics.citation_coverage,
    latencySeconds: metrics.latency_seconds,
  };
}

function isKnownAgentLog(log: ApiAgentLog): log is ApiAgentLog & { agent: AgentName } {
  return (AGENT_NAMES as readonly string[]).includes(log.agent);
}

function toAgentActivity(log: ApiAgentLog & { agent: AgentName }): AgentActivity {
  return {
    agent: log.agent,
    action: log.action,
    timestamp: log.timestamp,
    details: log.output,
  };
}
