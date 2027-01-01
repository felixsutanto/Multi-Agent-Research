"""Helpers every agent node shares.

Each node returns a partial state update. Two parts of that update are the
same for every agent: the new ``agent_interactions`` entry and any new
``errors``. Building them here keeps the nodes short and the log format in
one place.
"""

from datetime import datetime
from typing import Any

from langchain_core.prompts import ChatPromptTemplate

from ..graph.state import AgentInteraction, AgentState


def record_interaction(
    state: AgentState,
    agent: str,
    action: str,
    output: dict[str, Any] | None = None,
) -> list[AgentInteraction]:
    """Return the interaction log with one new entry appended.

    The state is never mutated; LangGraph replaces the field with this list.
    """
    interaction: AgentInteraction = {
        "agent": agent,
        "action": action,
        "timestamp": datetime.now().isoformat(),
        "output": output,
    }
    return [*state.get("agent_interactions", []), interaction]


def append_errors(state: AgentState, new_errors: list[str]) -> list[str]:
    """Return the error list with ``new_errors`` appended."""
    return [*state.get("errors", []), *new_errors]


async def ask_llm(llm: Any, template: str, variables: dict[str, Any]) -> str:
    """Fill a prompt template, send it to ``llm`` and return the reply text."""
    prompt = ChatPromptTemplate.from_template(template)
    reply = await (prompt | llm).ainvoke(variables)
    return reply.content


def truncate(text: str, max_chars: int) -> str:
    """Cut ``text`` to ``max_chars`` and mark the cut with an ellipsis."""
    if len(text) <= max_chars:
        return text
    return f"{text[:max_chars]}..."
