"""RAG triad evaluation (LLM as judge)

Runs after the workflow, from the API, when ``include_evaluation`` is true.
These scores are reported to the UI and never change the report; the
critic's own review is what drives revisions.

- Context relevance: are the retrieved sources relevant to the question?
- Groundedness: are the report's claims supported by the sources?
- Answer relevance: does the report answer the question?

    scores = await evaluate_rag_triad(query, context, report)
    scores["groundedness"]["score"]  # 0.0-1.0, or None if the judge failed
    scores["overall_score"]          # weighted average, or None
"""

import asyncio
from typing import Any

from ..utils.config import get_config
from ..utils.llm_json import parse_json_object
from ..utils.llm_provider import create_llm
from ..utils.logger import setup_logger
from ..agents.common import ask_llm

logger = setup_logger("evaluation.rag_triad")

MAX_CONTEXT_CHARS = 5000
MAX_ANSWER_CHARS = 3000
# Groundedness counts double: an unsupported claim is the worst failure.
METRIC_WEIGHTS = {
    "context_relevance": 0.25,
    "groundedness": 0.50,
    "answer_relevance": 0.25,
}

CONTEXT_RELEVANCE_PROMPT = """You are evaluating the relevance of search results to a query.

## Query
{query}

## Retrieved Context
{context}

## Task
Rate how relevant the retrieved context is to answering the query.
Consider:
- Does the context contain information needed to answer the query?
- Is the information directly related or tangential?
- Would this context help in formulating a good answer?

Provide a score from 0.0 to 1.0:
- 0.0-0.3: Not relevant - context doesn't relate to query
- 0.4-0.6: Partially relevant - some useful information
- 0.7-0.8: Relevant - good information for answering
- 0.9-1.0: Highly relevant - excellent, comprehensive context

Respond with ONLY a JSON object:
{{"score": 0.85, "reasoning": "Brief explanation of the score"}}"""


GROUNDEDNESS_PROMPT = """You are evaluating whether an answer is grounded in the provided context.

## Context (Source Material)
{context}

## Answer to Evaluate
{answer}

## Task
Evaluate what percentage of claims in the answer are supported by the context.

For each claim in the answer, check if it can be verified from the context.
Unsupported claims or hallucinations should reduce the score.

Provide a score from 0.0 to 1.0:
- 0.0-0.3: Mostly unsupported - significant hallucinations
- 0.4-0.6: Partially supported - some claims not in context
- 0.7-0.8: Well supported - minor unsupported details
- 0.9-1.0: Fully grounded - all claims verified in context

Respond with ONLY a JSON object:
{{"score": 0.92, "reasoning": "Brief explanation", "unsupported_claims": ["list of unsupported claims if any"]}}"""


ANSWER_RELEVANCE_PROMPT = """You are evaluating whether an answer actually addresses the question asked.

## Original Question
{query}

## Answer
{answer}

## Task
Evaluate how well the answer addresses the specific question asked.

Consider:
- Does the answer directly address what was asked?
- Is the answer complete or does it miss key aspects?
- Is there irrelevant information that doesn't help?

Provide a score from 0.0 to 1.0:
- 0.0-0.3: Off-topic - doesn't address the question
- 0.4-0.6: Partially answers - missing key aspects
- 0.7-0.8: Good answer - addresses main points
- 0.9-1.0: Excellent - comprehensive, directly addresses question

Respond with ONLY a JSON object:
{{"score": 0.88, "reasoning": "Brief explanation"}}"""


class RAGTriadEvaluator:
    """Scores one report on the three RAG triad metrics."""

    def __init__(self) -> None:
        self.llm = create_llm(temperature=0)

    async def evaluate_context_relevance(self, query: str, context: str) -> dict[str, Any]:
        return await self._judge("context_relevance", CONTEXT_RELEVANCE_PROMPT, {
            "query": query,
            "context": context[:MAX_CONTEXT_CHARS],
        })

    async def evaluate_groundedness(self, context: str, answer: str) -> dict[str, Any]:
        verdict = await self._judge("groundedness", GROUNDEDNESS_PROMPT, {
            "context": context[:MAX_CONTEXT_CHARS],
            "answer": answer[:MAX_ANSWER_CHARS],
        })
        verdict.setdefault("unsupported_claims", [])
        return verdict

    async def evaluate_answer_relevance(self, query: str, answer: str) -> dict[str, Any]:
        return await self._judge("answer_relevance", ANSWER_RELEVANCE_PROMPT, {
            "query": query,
            "answer": answer[:MAX_ANSWER_CHARS],
        })

    async def evaluate_all(self, query: str, context: str, answer: str) -> dict[str, Any]:
        """Run the three judges concurrently and combine their scores."""
        context_relevance, groundedness, answer_relevance = await asyncio.gather(
            self.evaluate_context_relevance(query, context),
            self.evaluate_groundedness(context, answer),
            self.evaluate_answer_relevance(query, answer),
        )
        verdicts = {
            "context_relevance": context_relevance,
            "groundedness": groundedness,
            "answer_relevance": answer_relevance,
        }
        return {
            **verdicts,
            "overall_score": calculate_overall_score(verdicts),
            "thresholds_met": check_thresholds(verdicts),
        }

    async def _judge(self, metric: str, template: str, variables: dict[str, Any]) -> dict[str, Any]:
        """One LLM-as-judge call. A failed judge gives ``score: None``, not 0.0,
        so the UI shows "not scored" instead of a misleading zero."""
        try:
            reply = await ask_llm(self.llm, template, variables)
            verdict = parse_json_object(reply)
        except Exception as error:
            logger.error(f"{metric} evaluation failed: {error}")
            return {"metric": metric, "score": None, "error": str(error)}

        result = {"metric": metric, "score": verdict.get("score"), "reasoning": verdict.get("reasoning", "")}
        if "unsupported_claims" in verdict:
            result["unsupported_claims"] = verdict["unsupported_claims"]
        return result


def calculate_overall_score(verdicts: dict[str, dict[str, Any]]) -> float | None:
    """Weighted average of the scores that exist; None when none exist."""
    scored = {metric: verdict["score"] for metric, verdict in verdicts.items() if verdict.get("score") is not None}
    if not scored:
        return None

    total_weight = sum(METRIC_WEIGHTS[metric] for metric in scored)
    weighted_sum = sum(METRIC_WEIGHTS[metric] * score for metric, score in scored.items())
    return round(weighted_sum / total_weight, 3)


def check_thresholds(verdicts: dict[str, dict[str, Any]]) -> dict[str, bool]:
    thresholds = get_config().evaluation
    minimums = {
        "context_relevance": thresholds.context_relevance_threshold,
        "groundedness": thresholds.groundedness_threshold,
        "answer_relevance": thresholds.answer_relevance_threshold,
    }
    return {
        metric: (verdicts[metric].get("score") or 0.0) >= minimum
        for metric, minimum in minimums.items()
    }


async def evaluate_rag_triad(query: str, context: str, answer: str) -> dict[str, Any]:
    return await RAGTriadEvaluator().evaluate_all(query, context, answer)
