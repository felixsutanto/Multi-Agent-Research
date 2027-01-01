"""Multi-Agent Research System - Graph Package

The agents import ``src.graph.state`` and ``src.graph.workflow`` imports the
agents. Importing the workflow eagerly here would create a circular import
whenever ``src.agents`` is imported first, so the workflow and tracing names
are loaded on first use instead.
"""

from importlib import import_module

from .state import AgentState

_LAZY = {
    "create_research_graph": ".workflow",
    "run_research": ".workflow",
    "run_research_streaming": ".workflow",
    "build_trace": ".tracing",
    "write_trace": ".tracing",
}

__all__ = ["AgentState", *_LAZY]


def __getattr__(name: str):
    if name in _LAZY:
        return getattr(import_module(_LAZY[name], __name__), name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
