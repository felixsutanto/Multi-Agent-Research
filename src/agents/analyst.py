"""Analyst agent

Reads: ``research_plan`` (the ``data_analysis`` tasks), ``web_results``
Writes: ``analysis_results``, ``code_snippets``

For each analysis task the LLM writes Python from a summary of the search
results, and the sandbox in ``tools/python_repl.py`` runs it. The printed
output becomes the result. With no analysis tasks in the plan, the agent
returns at once.
"""

from typing import Any

from ..graph.state import AgentState, AnalysisResult, ResearchTask
from ..tools.python_repl import execute_python
from ..utils.config import get_config
from ..utils.llm_provider import create_llm
from ..utils.logger import AgentLogger
from .common import append_errors, ask_llm, record_interaction

AGENT_NAME = "analyst"
TASK_TYPE = "data_analysis"
SOURCES_IN_PROMPT = 5
SOURCE_PREVIEW_CHARS = 200
TRACE_CODE_CHARS = 2000
TRACE_OUTPUT_CHARS = 500
NO_RESEARCH_DATA = "No research data available yet."

logger = AgentLogger(AGENT_NAME)

ANALYST_PROMPT = """You are an expert data analyst. Your task is to analyze data
and perform calculations based on the research findings and analysis request.

## Analysis Request
{analysis_task}

## Available Data from Research
{research_data}

## Your Task
1. Identify what calculations or analysis can be performed
2. Write Python code to perform the analysis
3. Interpret the results

## Guidelines
- Use numpy (np) and pandas (pd) for data processing
- Use statistics module for statistical calculations
- Use print() statements to show results
- Include comments explaining your approach
- If the data is insufficient, explain what's missing

## Output Format
Provide your analysis with:
1. **Approach**: What analysis you're performing and why
2. **Code**: Python code to execute (will be run automatically)
3. **Interpretation**: What the results mean

Format your Python code in a ```python code block."""


async def analyst_node(state: AgentState) -> dict:
    tasks = select_analysis_tasks(state.get("research_plan", []))
    if not tasks:
        logger.info("No analysis tasks in plan - skipping")
        return {
            "analysis_results": [],
            "code_snippets": [],
            "current_agent": "synthesizer",
            "agent_interactions": record_interaction(state, AGENT_NAME, "no_tasks"),
        }

    research_summary = summarize_sources(state.get("web_results", []))
    analyses: list[AnalysisResult] = []
    tool_calls: list[dict[str, Any]] = []
    errors: list[str] = []

    for task in tasks:
        logger.info(f"Analyzing: {task['query'][:50]}...")
        try:
            analysis, tool_call = await analyze_one_task(task["query"], research_summary)
        except Exception as error:
            logger.error(f"Analysis failed for task '{task['query']}': {error}")
            errors.append(f"Analysis error: {error}")
            continue

        analyses.append(analysis)
        if tool_call is not None:
            tool_calls.append(tool_call)
            if not tool_call["success"]:
                errors.append(f"Code execution error: {tool_call['error']}")

    code_snippets = [analysis["code"] for analysis in analyses if analysis["code"]]
    logger.info(f"Analysis complete: {len(analyses)} analyses performed")
    return {
        "analysis_results": analyses,
        "code_snippets": code_snippets,
        "current_agent": "synthesizer",
        "errors": append_errors(state, errors),
        "agent_interactions": record_interaction(
            state,
            AGENT_NAME,
            "analysis_complete",
            {
                "tasks_completed": len(analyses),
                "code_executed": len(code_snippets),
                "tool_calls": tool_calls,
            },
        ),
    }


def select_analysis_tasks(plan: list[ResearchTask]) -> list[ResearchTask]:
    """The plan's data_analysis tasks, capped at ``max_analysis_tasks``."""
    analysis_tasks = [task for task in plan if task.get("type") == TASK_TYPE]
    return analysis_tasks[: get_config().agents.max_analysis_tasks]


def summarize_sources(web_results: list[dict[str, Any]]) -> str:
    """One line per source, so the analyst prompt stays small."""
    lines = [
        f"- {result.get('title', 'Untitled')}: {result.get('content', '')[:SOURCE_PREVIEW_CHARS]}..."
        for result in web_results[:SOURCES_IN_PROMPT]
    ]
    return "\n".join(lines) or NO_RESEARCH_DATA


async def analyze_one_task(
    task_query: str,
    research_summary: str,
) -> tuple[AnalysisResult, dict[str, Any] | None]:
    """Return the analysis and, when code ran, the sandbox call for the trace."""
    reply = await ask_llm(
        create_llm(temperature=0),
        ANALYST_PROMPT,
        {"analysis_task": task_query, "research_data": research_summary},
    )
    code = extract_python_code(reply)
    if code is None:
        return create_analysis(task_query, "Qualitative analysis", "", "", reply), None

    execution = execute_python(code)
    tool_call = {
        "tool": "python_repl",
        "input": code[:TRACE_CODE_CHARS],
        "success": bool(execution.get("success")),
        "output": (execution.get("output") or "")[:TRACE_OUTPUT_CHARS],
        "error": (execution.get("error") or "")[:TRACE_OUTPUT_CHARS] or None,
    }
    analysis = create_analysis(task_query, "Python analysis", code, execution.get("output", ""), reply)
    return analysis, tool_call


def create_analysis(task: str, method: str, code: str, result: str, interpretation: str) -> AnalysisResult:
    return {
        "task": task,
        "method": method,
        "code": code,
        "result": result,
        "interpretation": interpretation,
    }


def extract_python_code(reply: str) -> str | None:
    """Return the code in the first ```python (or bare ```) block, if any."""
    if "```python" in reply:
        return reply.split("```python", 1)[1].split("```", 1)[0].strip()
    if "```" not in reply:
        return None

    block = reply.split("```", 2)[1]
    first_line, _, rest = block.partition("\n")
    if first_line.strip() in ("python", "py", ""):
        block = rest
    return block.strip()
