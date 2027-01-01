"""Fetch a web page and extract its readable text (used by the researcher)."""

from typing import Any
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup

from ..utils.logger import AgentLogger

logger = AgentLogger("web_scraper")

DEFAULT_TIMEOUT_SECONDS = 30
DEFAULT_MAX_CONTENT_CHARS = 10_000
TRUNCATED_MARKER = "\n... (content truncated)"
NON_CONTENT_TAGS = ["script", "style", "nav", "footer", "header", "aside"]
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
)


def scrape_url(
    url: str,
    timeout: int = DEFAULT_TIMEOUT_SECONDS,
    max_content_length: int = DEFAULT_MAX_CONTENT_CHARS,
) -> dict[str, Any]:
    """Return ``{"success", "url", "title", "content", "error"}``.

    Never raises: a page that cannot be fetched comes back with
    ``success: False`` and the reason in ``error``, because a failed scrape
    is normal and should not stop the research.
    """
    logger.info(f"Scraping URL: {url}")
    if not is_valid_url(url):
        return create_failure(url, "Invalid URL format")

    try:
        html = fetch_html(url, timeout)
    except httpx.HTTPStatusError as error:
        logger.error(f"HTTP error scraping {url}: {error}")
        return create_failure(url, f"HTTP {error.response.status_code}: {error.response.reason_phrase}")
    except httpx.TimeoutException:
        logger.error(f"Timeout scraping {url}")
        return create_failure(url, "Request timed out")
    except Exception as error:
        logger.error(f"Error scraping {url}: {error}")
        return create_failure(url, str(error))

    title, content = extract_text(html)
    if len(content) > max_content_length:
        content = content[:max_content_length] + TRUNCATED_MARKER

    logger.info(f"Successfully scraped {url}", {"content_length": len(content)})
    return {"success": True, "url": url, "title": title, "content": content, "error": None}


def is_valid_url(url: str) -> bool:
    parsed = urlparse(url)
    return bool(parsed.scheme and parsed.netloc)


def fetch_html(url: str, timeout: int) -> str:
    with httpx.Client(timeout=timeout, follow_redirects=True) as client:
        response = client.get(url, headers={"User-Agent": USER_AGENT})
        response.raise_for_status()
    return response.text


def extract_text(html: str) -> tuple[str | None, str]:
    """Return the page title and its visible text, one line per text block."""
    soup = BeautifulSoup(html, "html.parser")
    title_tag = soup.find("title")
    title = title_tag.get_text(strip=True) if title_tag else None

    for element in soup(NON_CONTENT_TAGS):
        element.decompose()
    lines = [line.strip() for line in soup.get_text(separator="\n").splitlines()]
    return title, "\n".join(line for line in lines if line)


def create_failure(url: str, error: str) -> dict[str, Any]:
    return {"success": False, "url": url, "title": None, "content": None, "error": error}
