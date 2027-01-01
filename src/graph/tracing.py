"""Run tracing for the research workflow

Every agent node is wrapped by ``traced()`` when the graph is built. The
wrapper times the node, summarizes what the node read from the shared state,
and appends one step to ``state["trace"]``. ``build_trace()`` turns the final
state into a JSON-serializable document that describes the whole run:

    {
      "schema_version": "1",
      "trace_id": "...",
      "query": "...",
      "steps": [
        {"step": 1, "agent": "planner", "iteration": 0, "duration_ms": 812,
         "input": {...}, "action": "created_research_plan", "output": {...},
         "tool_calls": [], "errors": []},
        ...
      ],
      "result": {"approved": true, "iterations": 1, "final_report": "...", ...}
    }

The trace is meant for debugging and for review tools that need to show,
step by step, what each agent received and produced.
"""

from __future__ import annotations

import functools
import json
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Awaitable, Callable

TRACE_SCHEMA_VERSION = "1"

NodeFn = Callable[[dict], Awaitable[dict]]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def summarize_input(agent: str, state: dict) -> dict[str, Any]:
    """Describe the part of the shared state an agent reads.

    Kept small on purpose: a trace should show what the agent worked from
    without copying every search result into every step.
    """
    plan = state.get("research_plan", []) or []
    if agent == "planner":
        return {"query": state.get("query", "")}
    if agent == "researcher":
        return {
            "web_search_tasks": [t.get("query", "") for t in plan if t.get("type") == "web_search"],
        }
    if agent == "analyst":
        return {
            "analysis_tasks": [t.get("query", "") for t in plan if t.get("type") == "data_analysis"],
            "web_results_available": len(state.get("web_results", []) or []),
        }
    if agent == "synthesizer":
        return {
            "web_results": len(state.get("web_results", []) or []),
            "analysis_results": len(state.get("analysis_results", []) or []),
            "revision_requests": list(state.get("revision_requests", []) or []),
        }
    if agent == "critic":
        return {
            "draft_chars": len(state.get("draft_report", "") or ""),
            "sources": len(state.get("web_results", []) or []),
        }
    return {}


def traced(agent: str, node: NodeFn) -> NodeFn:
    """Wrap a LangGraph node so each call adds one step to ``state["trace"]``."""

    @functools.wraps(node)
    async def wrapper(state: dict) -> dict:
        started_at = _now_iso()
        start = time.perf_counter()
        interactions_before = len(state.get("agent_interactions", []) or [])
        errors_before = len(state.get("errors", []) or [])

        update = await node(state)

        duration_ms = round((time.perf_counter() - start) * 1000)
        new_interactions = (update.get("agent_interactions") or [])[interactions_before:]
        new_errors = (update.get("errors") or [])[errors_before:] if "errors" in update else []

        last = new_interactions[-1] if new_interactions else {}
        output = dict(last.get("output") or {})
        tool_calls = output.pop("tool_calls", [])

        previous = list(state.get("trace", []) or [])
        step = {
            "step": len(previous) + 1,
            "agent": agent,
            # Synthesizer increments the counter itself; report the round it worked on.
            "iteration": update.get("iteration_count", state.get("iteration_count", 0)),
            "started_at": started_at,
            "ended_at": _now_iso(),
            "duration_ms": duration_ms,
            "input": summarize_input(agent, state),
            "action": last.get("action", "unknown"),
            "output": output,
            "tool_calls": tool_calls,
            "errors": new_errors,
            "next": update.get("current_agent"),
        }
        return {**update, "trace": previous + [step]}

    return wrapper


def build_trace(final_state: dict, trace_id: str | None = None) -> dict[str, Any]:
    """Build the JSON trace document for a finished run."""
    steps = list(final_state.get("trace", []) or [])
    started_at = steps[0]["started_at"] if steps else None
    ended_at = steps[-1]["ended_at"] if steps else None
    total_ms = sum(s.get("duration_ms", 0) for s in steps)
    report = final_state.get("final_report") or final_state.get("draft_report", "")

    return {
        "schema_version": TRACE_SCHEMA_VERSION,
        "trace_id": trace_id or str(uuid.uuid4()),
        "query": final_state.get("query", ""),
        "started_at": started_at,
        "ended_at": ended_at,
        "total_duration_ms": total_ms,
        "steps": steps,
        "result": {
            "approved": bool(final_state.get("approved", False)),
            "iterations": final_state.get("iteration_count", 0),
            "max_iterations": final_state.get("max_iterations"),
            "quality_assessment": final_state.get("quality_assessment"),
            "final_report": report,
            "citations": final_state.get("citations", []),
            "errors": final_state.get("errors", []),
        },
    }


def write_trace(trace: dict[str, Any], path: str | Path) -> Path:
    """Write a trace document to disk as pretty-printed JSON."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(trace, indent=2, ensure_ascii=False, default=str), encoding="utf-8")
    return path
