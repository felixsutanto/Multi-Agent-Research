"""Researcher agent

Reads: ``research_plan`` (the ``web_search`` tasks)
Writes: ``web_results``, ``scraped_content``

Calls tools only and makes no LLM call: for each task it searches with
Tavily and scrapes the top result. The synthesizer is the agent that turns
these raw results into prose.
"""

from typing import Any

from ..graph.state import AgentState, ResearchTask
from ..tools.web_scraper import scrape_url
from ..tools.web_search import web_search
from ..utils.config import get_config
from ..utils.logger import AgentLogger
from .common import append_errors, record_interaction

AGENT_NAME = "researcher"
TASK_TYPE = "web_search"
MAX_SCRAPED_CHARS = 3000

logger = AgentLogger(AGENT_NAME)


async def researcher_node(state: AgentState) -> dict:
    tasks = select_search_tasks(state.get("research_plan", []))
    if not tasks:
        logger.warning("No web search tasks in plan")
        return {
            "web_results": [],
            "current_agent": "analyst",
            "agent_interactions": record_interaction(state, AGENT_NAME, "no_tasks"),
        }

    findings = SearchFindings()
    for task in tasks:
        search_one_task(task["query"], findings)

    logger.info(f"Research complete: {len(findings.results)} results from {len(tasks)} queries")
    return {
        "web_results": findings.results,
        "scraped_content": findings.scraped_pages,
        "current_agent": "analyst",
        "errors": append_errors(state, findings.errors),
        "agent_interactions": record_interaction(
            state,
            AGENT_NAME,
            "web_search_complete",
            {
                "queries_executed": len(tasks),
                "results_found": len(findings.results),
                "pages_scraped": len(findings.scraped_pages),
                "tool_calls": findings.tool_calls,
            },
        ),
    }


class SearchFindings:
    """Everything the researcher collects across its tasks."""

    def __init__(self) -> None:
        self.results: list[dict[str, Any]] = []
        self.scraped_pages: list[dict[str, str]] = []
        self.errors: list[str] = []
        self.tool_calls: list[dict[str, Any]] = []


def select_search_tasks(plan: list[ResearchTask]) -> list[ResearchTask]:
    """The plan's web_search tasks, capped at ``max_research_tasks``."""
    search_tasks = [task for task in plan if task.get("type") == TASK_TYPE]
    return search_tasks[: get_config().agents.max_research_tasks]


def search_one_task(query: str, findings: SearchFindings) -> None:
    """Search one query, scrape its top result, and add both to ``findings``.

    A failed search is recorded and skipped, so one bad query does not stop
    the other tasks.
    """
    logger.info(f"Executing search: {query[:50]}...")
    try:
        results = web_search(query)
    except Exception as error:
        logger.error(f"Search failed for query '{query}': {error}")
        findings.errors.append(f"Search error for '{query}': {error}")
        findings.tool_calls.append({"tool": "web_search", "input": query, "error": str(error)})
        return

    findings.tool_calls.append({
        "tool": "web_search",
        "input": query,
        "results": len(results),
        "urls": [result.get("url", "") for result in results],
    })
    if not results:
        logger.warning(f"No results for query: {query}")
        return

    findings.results.extend(results)
    top_url = results[0].get("url")
    if top_url:
        scrape_top_result(top_url, findings)


def scrape_top_result(url: str, findings: SearchFindings) -> None:
    page = scrape_url(url)
    is_scraped = bool(page.get("success"))
    findings.tool_calls.append({"tool": "scrape_url", "input": url, "success": is_scraped})
    if not is_scraped:
        return

    findings.scraped_pages.append({
        "url": url,
        "title": page.get("title") or "",
        "content": (page.get("content") or "")[:MAX_SCRAPED_CHARS],
    })
