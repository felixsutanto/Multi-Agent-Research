"""Critic agent

Reads: ``query``, ``draft_report``, ``web_results``, ``iteration_count``, ``max_iterations``
Writes: ``approved``, ``quality_assessment``, ``revision_requests``, ``final_report``

Scores the draft against the same numbered sources the synthesizer saw, then
approves it or lists concrete revision requests. ``should_revise()`` in
``graph/workflow.py`` reads those fields to pick the next step.

Three outcomes set ``final_report``:
- the critic approves the draft;
- this was the last allowed round (the draft is delivered, ``approved`` stays False);
- the critic itself fails (the draft is delivered unreviewed, ``approved`` False).
"""

from typing import Any

from ..errors import LLMResponseFormatError
from ..graph.state import AgentState, QualityAssessment, get_max_iterations
from ..utils.llm_json import parse_json_object
from ..utils.llm_provider import create_llm
from ..utils.logger import AgentLogger
from .common import append_errors, ask_llm, record_interaction

AGENT_NAME = "critic"
MAX_SOURCES = 10
SOURCE_PREVIEW_CHARS = 300
NO_SOURCES = "No source materials available."
NO_DRAFT_REQUEST = "No draft report was generated. Please create a report."

logger = AgentLogger(AGENT_NAME)

CRITIC_PROMPT = """You are a critical quality reviewer for research reports.
Your job is to identify issues and ensure the report meets high quality standards.

## Original Research Question
{query}

## Draft Report to Review
{draft_report}

## Source Materials (Web Search Results)
{web_results}

## Review Criteria
Evaluate the report on:

1. **Groundedness** (0.0-1.0): Are ALL claims supported by the provided sources?
   - Every factual statement should have a citation
   - Claims should accurately reflect what sources say
   - No speculation presented as fact

2. **Citation Coverage** (0.0-1.0): What percentage of claims have proper citations?
   - Citations use IEEE numbers in square brackets: [1], [2]
   - Source [N] below is the source that citation [N] refers to
   - Verify that each cited number exists in the source materials

3. **Answer Relevance**: Does the report actually answer the research question?

4. **Logical Consistency**: Are there any contradictions or logical errors?

5. **Completeness**: Are there major gaps in the research?

## Output Format
Respond ONLY with a valid JSON object:
{{
    "approved": true/false,
    "groundedness_score": 0.0-1.0,
    "citation_coverage": 0.0-1.0,
    "answer_relevance_score": 0.0-1.0,
    "issues": [
        {{
            "type": "hallucination|missing_citation|logic_error|incomplete",
            "description": "specific issue description",
            "location": "section or paragraph where issue occurs",
            "severity": "high|medium|low"
        }}
    ],
    "revision_requests": [
        "Specific request 1: What to fix and how",
        "Specific request 2: Another fix needed"
    ],
    "summary": "Brief overall assessment"
}}

## Approval Criteria
- Approve if groundedness >= 0.85 AND citation_coverage >= 0.70
- Do NOT approve if there are any HIGH severity issues
- Do NOT approve if there are clear hallucinations

Important: Return ONLY the JSON object, no additional text."""


async def critic_node(state: AgentState) -> dict:
    draft_report = state.get("draft_report", "")
    logger.info("Starting quality review", {"iteration": state.get("iteration_count", 0)})

    if not draft_report:
        logger.warning("No draft report to review")
        return {
            "approved": False,
            "quality_assessment": None,
            "revision_requests": [NO_DRAFT_REQUEST],
            "current_agent": "synthesizer",
            "agent_interactions": record_interaction(state, AGENT_NAME, "no_draft"),
        }

    try:
        assessment = await review_draft(state["query"], draft_report, state.get("web_results", []))
    except LLMResponseFormatError as error:
        logger.error(f"Failed to parse critic response: {error}")
        return deliver_unreviewed(state, draft_report, "parse_error_unreviewed", f"Critic JSON parse error: {error}")
    except Exception as error:
        logger.exception(f"Critic agent failed: {error}")
        return deliver_unreviewed(state, draft_report, "error_unreviewed", f"Critic error: {error}")

    approved = assessment["approved"]
    is_last_round = not approved and state.get("iteration_count", 0) >= get_max_iterations(state)
    if is_last_round:
        logger.warning("Max iterations reached without approval - delivering last draft")
    logger.info(
        f"Review complete: {'APPROVED' if approved else 'REVISIONS NEEDED'}",
        {
            "groundedness": assessment["groundedness_score"],
            "citation_coverage": assessment["citation_coverage"],
            "issues_found": len(assessment["issues"]),
        },
    )

    is_finished = approved or is_last_round
    return {
        "approved": approved,
        "quality_assessment": assessment,
        "revision_requests": assessment["revision_requests"],
        "final_report": draft_report if is_finished else "",
        "current_agent": "end" if is_finished else "synthesizer",
        "agent_interactions": record_interaction(
            state,
            AGENT_NAME,
            "review_complete",
            {
                "approved": approved,
                "groundedness": assessment["groundedness_score"],
                "citation_coverage": assessment["citation_coverage"],
                "issues_count": len(assessment["issues"]),
                "revision_requests": len(assessment["revision_requests"]),
                "stopped_at_max_iterations": is_last_round,
            },
        ),
    }


async def review_draft(query: str, draft_report: str, web_results: list[dict[str, Any]]) -> QualityAssessment:
    reply = await ask_llm(create_llm(temperature=0), CRITIC_PROMPT, {
        "query": query,
        "draft_report": draft_report,
        "web_results": format_sources_for_review(web_results),
    })
    review = parse_json_object(reply)
    return {
        "approved": bool(review.get("approved", False)),
        "groundedness_score": review.get("groundedness_score", 0.0),
        "citation_coverage": review.get("citation_coverage", 0.0),
        "issues": review.get("issues", []),
        "revision_requests": review.get("revision_requests", []),
    }


def format_sources_for_review(web_results: list[dict[str, Any]]) -> str:
    """Same [N] numbering as the synthesizer's format_sources()."""
    if not web_results:
        return NO_SOURCES

    blocks = [
        f"[{number}] URL: {result.get('url', 'N/A')}\n"
        f"Title: {result.get('title', 'Untitled')}\n"
        f"Content: {result.get('content', '')[:SOURCE_PREVIEW_CHARS]}...\n"
        for number, result in enumerate(web_results[:MAX_SOURCES], start=1)
    ]
    return "\n---\n".join(blocks)


def deliver_unreviewed(state: AgentState, draft_report: str, action: str, error_message: str) -> dict:
    """Fail open: hand over the draft marked as not approved.

    ``revision_requests`` is empty, so should_revise() ends the run instead
    of looping, and the API reports ``approved: false``.
    """
    return {
        "approved": False,
        "revision_requests": [],
        "quality_assessment": None,
        "final_report": draft_report,
        "current_agent": "end",
        "errors": append_errors(state, [error_message]),
        "agent_interactions": record_interaction(state, AGENT_NAME, action, {"error": error_message}),
    }
