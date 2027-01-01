"""Synthesizer agent

Reads: ``query``, ``web_results``, ``analysis_results``, ``revision_requests``
Writes: ``draft_report``, ``citations``, ``iteration_count``; clears ``revision_requests``

Writes the report. The first ``MAX_SOURCES`` web results are numbered [1],
[2], ... in the prompt, and ``citations`` is built from the same list, so
the numbers in the text match the reference list. The critic is shown the
same numbering.

Every run, successful or not, counts as one round in ``iteration_count``.
That is what stops the critic -> synthesizer loop.
"""

from datetime import datetime
from typing import Any

from ..graph.state import AgentState, Citation
from ..utils.config import get_config
from ..utils.llm_provider import create_llm
from ..utils.logger import AgentLogger
from .common import append_errors, ask_llm, record_interaction

AGENT_NAME = "synthesizer"
MAX_SOURCES = 10
SOURCE_PREVIEW_CHARS = 500
ANALYSIS_RESULT_CHARS = 300
ANALYSIS_INTERPRETATION_CHARS = 500
NO_WEB_RESULTS = "No web research results available."
NO_ANALYSIS = "No data analysis was performed."

logger = AgentLogger(AGENT_NAME)

SYNTHESIS_PROMPT = """You are an expert research writer. Your task is to synthesize 
research findings into a comprehensive, well-structured report using IEEE citation style.

## Original Research Question
{query}

## Web Research Findings
{web_results}

## Data Analysis Results
{analysis_results}

{revision_context}

## Your Task
Create a comprehensive research report that:
1. Addresses the original research question thoroughly
2. Synthesizes all findings into a coherent narrative
3. USES IEEE CITATION FORMAT: [1], [2], etc. for all claims
4. Includes data analysis insights where applicable
5. Draws meaningful conclusions

## Citation Guidelines (IEEE Style)
- Use numbered citations in square brackets: [1], [2], [3]
- Multiple citations: [1], [2] or [1]-[3]
- Each source should have a unique number
- References section lists all sources by number

## Report Structure
Use this markdown structure:

# [Research Question Rephrased as Title]

## Executive Summary
[2-3 sentence summary of key findings with citations]

## Methodology
- Sources consulted: [N web sources]
- Analysis performed: [Types of analysis]

## Findings

### [Topic 1]
[Detailed findings with IEEE citations like [1], [2]]

### [Topic 2]
[More findings with citations]

## Data Analysis
[If applicable: analysis results and interpretations]

## Conclusions
[Key takeaways and implications]

## References
Format each reference as:
[1] "Title", URL, Accessed: Date.
[2] "Title", URL, Accessed: Date.

## Important Guidelines
- Every factual claim MUST have an IEEE citation [N]
- Use professional, objective language
- Be thorough but concise
- If information is uncertain, acknowledge it
- Make the report actionable and insightful"""


REVISION_PROMPT = """
## Revision Requested
The previous draft was reviewed and the following issues were identified:
{revision_requests}

Please address these issues in your revised report. Pay special attention to:
- Adding missing IEEE citations [N]
- Removing any unsupported claims
- Improving factual accuracy
"""


async def synthesizer_node(state: AgentState) -> dict:
    revision_requests = state.get("revision_requests", [])
    next_iteration = state.get("iteration_count", 0) + 1
    logger.info("Starting synthesis phase", {"iteration": next_iteration})

    try:
        draft_report = await write_draft(state, revision_requests)
    except Exception as error:
        logger.exception(f"Synthesizer agent failed: {error}")
        return {
            "draft_report": state.get("draft_report", ""),
            "current_agent": "critic",
            # Counting the failed round is what lets should_revise() stop a
            # synthesizer that keeps failing.
            "iteration_count": next_iteration,
            "errors": append_errors(state, [f"Synthesizer error: {error}"]),
            "agent_interactions": record_interaction(state, AGENT_NAME, "error", {"error": str(error)}),
        }

    citations = build_citations(state.get("web_results", []), datetime.now())
    logger.info(f"Draft report created: {len(draft_report)} chars, {len(citations)} citations")
    return {
        "draft_report": draft_report,
        "citations": citations,
        "revision_requests": [],
        "current_agent": "critic",
        "iteration_count": next_iteration,
        "agent_interactions": record_interaction(
            state,
            AGENT_NAME,
            "draft_created",
            {
                "report_length": len(draft_report),
                "citations_found": len(citations),
                "is_revision": bool(revision_requests),
            },
        ),
    }


async def write_draft(state: AgentState, revision_requests: list[str]) -> str:
    llm = create_llm(temperature=0.3, max_tokens=get_config().llm.max_tokens)
    return await ask_llm(llm, SYNTHESIS_PROMPT, {
        "query": state["query"],
        "web_results": format_sources(state.get("web_results", [])),
        "analysis_results": format_analyses(state.get("analysis_results", [])),
        "revision_context": format_revision_requests(revision_requests),
    })


def format_sources(web_results: list[dict[str, Any]]) -> str:
    """Number the sources exactly as build_citations() does."""
    if not web_results:
        return NO_WEB_RESULTS

    blocks = [
        f"**[{number}] Source:** {result.get('title', 'Untitled')}\n"
        f"URL: {result.get('url', 'N/A')}\n"
        f"Content: {result.get('content', 'No content')[:SOURCE_PREVIEW_CHARS]}...\n"
        f"(Cite this source as [{number}])"
        for number, result in enumerate(web_results[:MAX_SOURCES], start=1)
    ]
    return "\n---\n".join(blocks)


def format_analyses(analysis_results: list[dict[str, Any]]) -> str:
    if not analysis_results:
        return NO_ANALYSIS

    blocks = [
        f"**Analysis {number}:** {analysis.get('task', 'Unnamed analysis')}\n"
        f"Method: {analysis.get('method', 'N/A')}\n"
        f"Result: {analysis.get('result', 'No result')[:ANALYSIS_RESULT_CHARS]}\n"
        f"Interpretation: {analysis.get('interpretation', 'N/A')[:ANALYSIS_INTERPRETATION_CHARS]}...\n"
        for number, analysis in enumerate(analysis_results, start=1)
    ]
    return "\n---\n".join(blocks)


def format_revision_requests(revision_requests: list[str]) -> str:
    if not revision_requests:
        return ""

    logger.info(f"Addressing {len(revision_requests)} revision requests")
    request_lines = "\n".join(f"- {request}" for request in revision_requests)
    return REVISION_PROMPT.format(revision_requests=request_lines)


def build_citations(web_results: list[dict[str, Any]], accessed_at: datetime) -> list[Citation]:
    """The reference list, numbered like format_sources()."""
    accessed_date = accessed_at.strftime("%Y-%m-%d")
    return [
        {
            "id": number,
            "source": "web",
            "title": result.get("title", "Unknown Title"),
            "url": result.get("url", ""),
            "accessed_date": accessed_date,
        }
        for number, result in enumerate(web_results[:MAX_SOURCES], start=1)
    ]
