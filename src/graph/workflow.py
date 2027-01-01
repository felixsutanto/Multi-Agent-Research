"""LangGraph Workflow for Multi-Agent Research System

This module defines the research workflow graph that orchestrates
all agents to work together on research tasks.
"""

import asyncio
import time
from typing import Literal

from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver

from .state import AgentState, create_initial_state, get_max_iterations
from .tracing import traced
from ..agents.planner import planner_node
from ..agents.researcher import researcher_node
from ..agents.analyst import analyst_node
from ..agents.synthesizer import synthesizer_node
from ..agents.critic import critic_node
from ..utils.logger import setup_logger

logger = setup_logger("workflow")


def should_revise(state: AgentState) -> Literal["synthesizer", "end"]:
    """
    Conditional edge after the critic: loop back for a revision or stop.

    The loop stops when any of these is true, checked in this order:
    1. The critic approved the draft.
    2. The synthesizer has already written ``max_iterations`` drafts.
    3. The critic left no revision requests (for example, the critic failed
       and the draft is delivered unreviewed).

    Returns:
        "synthesizer" if another draft is needed, otherwise "end".
    """
    if state.get("approved", False):
        logger.info("Report approved - ending workflow")
        return "end"

    iteration_count = state.get("iteration_count", 0)
    max_iterations = get_max_iterations(state)
    if iteration_count >= max_iterations:
        logger.warning(f"Max iterations ({max_iterations}) reached - ending with the last draft")
        return "end"

    revision_requests = state.get("revision_requests", [])
    if revision_requests:
        logger.info(f"Revision needed - {len(revision_requests)} requests")
        return "synthesizer"

    return "end"


AGENT_NODES = {
    "planner": planner_node,
    "researcher": researcher_node,
    "analyst": analyst_node,
    "synthesizer": synthesizer_node,
    "critic": critic_node,
}


def create_research_graph(checkpointer=None):
    """
    Create the multi-agent research workflow graph.

    The workflow follows this pattern:
    1. Planner: splits the query into web_search and data_analysis tasks
    2. Researcher: runs the web_search tasks (Tavily + scraping)
    3. Analyst: runs the data_analysis tasks (LLM writes Python, sandbox runs it)
    4. Synthesizer: writes a draft report from everything gathered so far
    5. Critic: scores the draft and approves it or asks for revisions
    6. Critic -> Synthesizer loop until approved or max_iterations drafts

    Every node is wrapped by ``traced()`` so each run carries a step-by-step
    trace in ``state["trace"]``.

    Args:
        checkpointer: Optional LangGraph checkpointer for state persistence

    Returns:
        Compiled graph ready for execution
    """
    workflow = StateGraph(AgentState)

    for name, node in AGENT_NODES.items():
        workflow.add_node(name, traced(name, node))

    # Fixed pipeline
    workflow.set_entry_point("planner")
    workflow.add_edge("planner", "researcher")
    workflow.add_edge("researcher", "analyst")
    workflow.add_edge("analyst", "synthesizer")
    workflow.add_edge("synthesizer", "critic")

    # The only branch: critic approves (end) or asks for another draft
    workflow.add_conditional_edges(
        "critic",
        should_revise,
        {
            "synthesizer": "synthesizer",
            "end": END,
        }
    )

    if checkpointer:
        return workflow.compile(checkpointer=checkpointer)
    return workflow.compile()


def get_memory_checkpointer() -> MemorySaver:
    """
    Create a memory-based checkpointer for state persistence.

    Returns:
        MemorySaver instance
    """
    return MemorySaver()


def _run_config(thread_id: str | None) -> dict:
    config: dict = {}
    if thread_id:
        config["configurable"] = {"thread_id": thread_id}
    return config


async def run_research(
    query: str,
    thread_id: str | None = None,
    use_checkpointer: bool = False,
    max_iterations: int | None = None,
) -> AgentState:
    """
    Run the complete research workflow for a query.

    Args:
        query: The research question to investigate
        thread_id: Optional thread ID for checkpointing
        use_checkpointer: Whether to keep state in an in-memory checkpointer
        max_iterations: Draft/review rounds allowed (defaults to config)

    Returns:
        Final AgentState with all results
    """
    logger.info(f"Starting research workflow for: {query[:100]}...")
    start_time = time.time()

    checkpointer = get_memory_checkpointer() if use_checkpointer else None
    if checkpointer and not thread_id:
        thread_id = "default"

    graph = create_research_graph(checkpointer=checkpointer)
    initial_state = create_initial_state(query, max_iterations=max_iterations)

    try:
        final_state = await graph.ainvoke(initial_state, config=_run_config(thread_id))

        elapsed_time = time.time() - start_time
        if final_state.get("metrics") is None:
            final_state["metrics"] = {}
        final_state["metrics"]["latency_seconds"] = round(elapsed_time, 2)

        logger.info(
            f"Research workflow completed in {elapsed_time:.1f}s",
            {
                "approved": final_state.get("approved"),
                "iterations": final_state.get("iteration_count"),
                "report_length": len(final_state.get("final_report", "")),
            }
        )

        return final_state

    except Exception as e:
        logger.exception(f"Research workflow failed: {e}")
        raise


async def run_research_streaming(
    query: str,
    thread_id: str | None = None,
    max_iterations: int | None = None,
):
    """
    Run the research workflow and yield after every agent step.

    LangGraph's ``astream`` (default "updates" mode) yields only the keys a
    node returned. Callers usually need the whole picture (for example the
    citations written by the synthesizer when the critic finishes), so this
    function merges each update into a running copy of the state. None of the
    fields the agents write use a reducer, so a plain dict merge matches what
    LangGraph itself stores.

    Args:
        query: The research question
        thread_id: Optional thread ID
        max_iterations: Draft/review rounds allowed (defaults to config)

    Yields:
        Tuple of (agent_name, node_update, state_so_far) for each step
    """
    logger.info(f"Starting streaming research for: {query[:100]}...")

    graph = create_research_graph()
    state: dict = dict(create_initial_state(query, max_iterations=max_iterations))

    async for event in graph.astream(state, config=_run_config(thread_id)):
        for node_name, node_output in event.items():
            logger.debug(f"Stream event from {node_name}")
            state = {**state, **(node_output or {})}
            yield node_name, node_output, state


def run_research_sync(query: str, **kwargs) -> AgentState:
    """
    Synchronous wrapper for run_research.

    Args:
        query: The research question
        **kwargs: Additional arguments for run_research

    Returns:
        Final AgentState
    """
    return asyncio.run(run_research(query, **kwargs))
