"""Parse the JSON object an LLM was asked to return.

Models often wrap JSON in a markdown code fence even when told not to, so
this strips one fence before parsing. Used by the planner, the critic and
the RAG triad evaluator, so all three accept the same reply formats.
"""

import json
from typing import Any

from ..errors import LLMResponseFormatError

CODE_FENCE = "```"


def parse_json_object(reply: str) -> dict[str, Any]:
    """Return the JSON object in ``reply`` or raise ``LLMResponseFormatError``.

    >>> parse_json_object('```json\\n{"approved": true}\\n```')
    {'approved': True}
    """
    candidate = strip_code_fence(reply)
    try:
        parsed = json.loads(candidate)
    except json.JSONDecodeError as error:
        raise LLMResponseFormatError(f"Reply is not valid JSON: {error}") from error

    if not isinstance(parsed, dict):
        raise LLMResponseFormatError(f"Expected a JSON object, got {type(parsed).__name__}")
    return parsed


def strip_code_fence(reply: str) -> str:
    """Return the text inside the first ``` fence, or the reply unchanged."""
    if CODE_FENCE not in reply:
        return reply.strip()

    inside = reply.split(CODE_FENCE, 2)[1]
    first_line, _, rest = inside.partition("\n")
    # Drop a language tag such as ```json on the opening fence
    if first_line.strip().isalpha():
        inside = rest
    return inside.strip()
