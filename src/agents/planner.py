"""Planner agent

Reads: ``query``
Writes: ``research_plan``

Turns the question into a short list of tasks. Each task has a ``type`` that
decides which agent runs it: ``web_search`` tasks go to the researcher and
``data_analysis`` tasks go to the analyst.

    tasks = await create_research_plan("How does LangGraph handle cycles?")
    # [{"type": "web_search", "query": "LangGraph cycles", ...}, ...]
"""

from ..errors import LLMResponseFormatError
from ..graph.state import AgentState, ResearchTask
from ..utils.config import get_config
from ..utils.llm_json import parse_json_object
from ..utils.llm_provider import create_llm
from ..utils.logger import AgentLogger
from .common import append_errors, ask_llm, record_interaction

AGENT_NAME = "planner"
logger = AgentLogger(AGENT_NAME)

PLANNER_PROMPT = """You are an expert research planning agent. Your task is to decompose 
complex research questions into specific, actionable sub-tasks.

## Research Question
{query}

## Your Task
Create a structured research plan with specific tasks for:
1. **Web Search Tasks** - Queries to search the internet for current information
2. **Data Analysis Tasks** - Quantitative analysis or calculations needed (if applicable)

## Guidelines
- Be specific with search queries - they should be targeted and searchable
- Only include data analysis tasks if the question requires quantitative analysis
- Prioritize tasks (1 = highest priority)
- Keep the total number of tasks manageable (3-6 tasks)

## Output Format
Respond ONLY with a valid JSON object in this exact format:
{{
    "research_summary": "Brief summary of the research approach",
    "tasks": [
        {{
            "type": "web_search",
            "query": "specific search query",
            "priority": 1,
            "agent": "researcher",
            "status": "pending"
        }},
        {{
            "type": "data_analysis",
            "query": "what to analyze and how",
            "priority": 2,
            "agent": "analyst",
            "status": "pending"
        }}
    ]
}}

Important: Return ONLY the JSON object, no additional text or markdown formatting."""


async def planner_node(state: AgentState) -> dict:
    query = state["query"]
    logger.info("Creating research plan", {"query": query[:100]})

    try:
        summary, tasks = await create_research_plan(query)
    except LLMResponseFormatError as error:
        # Keep going with the question itself as the only search
        logger.error(f"Failed to parse planner response: {error}")
        return {
            "research_plan": [create_fallback_task(query)],
            "current_agent": "researcher",
            "errors": append_errors(state, [f"Planner JSON parse error: {error}"]),
            "agent_interactions": record_interaction(state, AGENT_NAME, "fallback_plan_created"),
        }
    except Exception as error:
        logger.exception(f"Planner agent failed: {error}")
        return {
            "research_plan": [],
            "errors": append_errors(state, [f"Planner error: {error}"]),
            "agent_interactions": record_interaction(state, AGENT_NAME, "error", {"error": str(error)}),
        }

    logger.info(f"Created plan with {len(tasks)} tasks")
    return {
        "research_plan": tasks,
        "current_agent": "researcher",
        "agent_interactions": record_interaction(
            state,
            AGENT_NAME,
            "created_research_plan",
            {"summary": summary, "task_count": len(tasks)},
        ),
    }


async def create_research_plan(query: str) -> tuple[str, list[ResearchTask]]:
    """Ask the LLM for a plan; return ``(summary, tasks)``, capped by config."""
    reply = await ask_llm(create_llm(temperature=0), PLANNER_PROMPT, {"query": query})
    plan = parse_json_object(reply)

    agents_config = get_config().agents
    max_tasks = agents_config.max_research_tasks + agents_config.max_analysis_tasks
    tasks = plan.get("tasks", [])[:max_tasks]
    return plan.get("research_summary", ""), tasks


def create_fallback_task(query: str) -> ResearchTask:
    return {
        "type": "web_search",
        "query": query,
        "priority": 1,
        "agent": "researcher",
        "status": "pending",
    }
