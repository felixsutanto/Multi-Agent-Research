"""Web search through the Tavily API (used by the researcher)."""

from typing import Any

from tavily import TavilyClient

from ..utils.config import get_config, get_tavily_api_key
from ..utils.logger import AgentLogger

logger = AgentLogger("web_search")


def web_search(
    query: str,
    max_results: int | None = None,
    include_raw_content: bool | None = None,
) -> list[dict[str, Any]]:
    """Return up to ``max_results`` results as dicts with url, title, content, score.

    Raises on API or key errors; the researcher records the error and moves
    on to its next query.
    """
    search_config = get_config().tools.web_search
    max_results = search_config.max_results if max_results is None else max_results
    include_raw_content = search_config.include_raw_content if include_raw_content is None else include_raw_content
    logger.info(f"Searching web for: {query}", {"max_results": max_results})

    client = TavilyClient(api_key=get_tavily_api_key())
    response = client.search(
        query=query,
        max_results=max_results,
        include_answer=True,
        include_raw_content=include_raw_content,
    )
    results = [
        {
            "url": result.get("url", ""),
            "title": result.get("title", ""),
            "content": result.get("content", ""),
            "score": result.get("score", 0.0),
            "raw_content": result.get("raw_content") if include_raw_content else None,
        }
        for result in response.get("results", [])
    ]

    logger.info(f"Found {len(results)} results", {"query": query})
    return results
