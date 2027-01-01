"""HTTP and WebSocket API for the research workflow.

    POST /research      run the whole workflow, return the report and metrics
    WS   /ws/research   same run, with one message per finished agent step
    GET  /health        liveness check

Run locally with: uvicorn src.api.main:app --reload
"""

from datetime import datetime
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ..evaluation.custom_metrics import evaluate_all_custom_metrics
from ..evaluation.rag_triad import evaluate_rag_triad
from ..graph.tracing import build_trace
from ..graph.workflow import run_research, run_research_streaming
from ..utils.config import get_config
from ..utils.logger import setup_logger

logger = setup_logger("api")

API_VERSION = "1.0.0"
MIN_QUERY_LENGTH = 10
MIN_ITERATIONS = 1
MAX_ITERATIONS = 5
DEFAULT_ITERATIONS = 3
# The RAG triad judges read the first few sources, like the synthesizer does
EVALUATION_SOURCE_COUNT = 5


class ResearchRequest(BaseModel):
    query: str = Field(..., min_length=MIN_QUERY_LENGTH, description="The research question")
    max_iterations: int = Field(
        default=DEFAULT_ITERATIONS, ge=MIN_ITERATIONS, le=MAX_ITERATIONS, description="Drafts allowed"
    )
    include_evaluation: bool = Field(default=True, description="Include RAG evaluation metrics")
    include_trace: bool = Field(default=False, description="Include the step-by-step run trace")


class Citation(BaseModel):
    id: int
    source: str
    title: str
    url: str | None
    accessed_date: str


class QualityMetrics(BaseModel):
    """Scores are 0.0-1.0; None means the score was not computed."""
    context_relevance: float | None = None
    groundedness: float | None = None
    answer_relevance: float | None = None
    overall_score: float | None = None
    citation_coverage: float | None = None
    task_success: bool = False
    latency_seconds: float | None = None


class AgentLog(BaseModel):
    agent: str
    action: str
    timestamp: str
    output: dict[str, Any] | None = None


class ResearchResponse(BaseModel):
    query: str
    report: str
    citations: list[Citation]
    metrics: QualityMetrics
    agent_log: list[AgentLog]
    iterations: int
    approved: bool
    errors: list[str]
    trace: dict[str, Any] | None = None


app = FastAPI(
    title="Multi-Agent Research System",
    description="Five LangGraph agents that research a question and write a cited report",
    version=API_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO(felix): restrict to the Vercel frontend domain before production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "timestamp": datetime.now().isoformat(), "version": API_VERSION}


@app.get("/")
async def root() -> dict[str, Any]:
    return {
        "name": "Multi-Agent Research System",
        "version": API_VERSION,
        "endpoints": {
            "/health": "Health check",
            "/research": "POST - Conduct research",
            "/ws/research": "WebSocket - Streaming research",
        },
    }


@app.post("/research", response_model=ResearchResponse)
async def conduct_research(request: ResearchRequest) -> ResearchResponse:
    logger.info(f"Research request received: {request.query[:100]}...")
    try:
        final_state = await run_research(request.query, max_iterations=request.max_iterations)
    except Exception as error:
        logger.exception(f"Research failed: {error}")
        raise HTTPException(status_code=500, detail=str(error)) from error

    report = select_report(final_state)
    metrics = await build_quality_metrics(request, final_state, report)
    return ResearchResponse(
        query=request.query,
        report=report,
        citations=[Citation(**citation) for citation in final_state.get("citations", [])],
        metrics=metrics,
        agent_log=[AgentLog(**interaction) for interaction in final_state.get("agent_interactions", [])],
        iterations=final_state.get("iteration_count", 0),
        approved=final_state.get("approved", False),
        errors=final_state.get("errors", []),
        trace=build_trace(final_state) if request.include_trace else None,
    )


def select_report(state: dict) -> str:
    """The final report, or the last draft when the run ended without one."""
    return state.get("final_report") or state.get("draft_report", "")


async def build_quality_metrics(request: ResearchRequest, state: dict, report: str) -> QualityMetrics:
    latency_seconds = (state.get("metrics") or {}).get("latency_seconds")
    if not request.include_evaluation or not report:
        return QualityMetrics(latency_seconds=latency_seconds)

    custom_metrics = evaluate_all_custom_metrics(state)
    rag_scores = await score_rag_triad(request.query, state.get("web_results", []), report)
    return QualityMetrics(
        **rag_scores,
        citation_coverage=custom_metrics["citation_coverage"]["score"],
        task_success=custom_metrics["task_success"]["success"],
        latency_seconds=latency_seconds,
    )


async def score_rag_triad(query: str, web_results: list[dict], report: str) -> dict[str, float | None]:
    """RAG triad scores for the response; all None when there are no sources or the judges fail."""
    context = "\n".join(result.get("content", "") for result in web_results[:EVALUATION_SOURCE_COUNT])
    unscored = {"context_relevance": None, "groundedness": None, "answer_relevance": None, "overall_score": None}
    if not context:
        return unscored

    try:
        verdicts = await evaluate_rag_triad(query=query, context=context, answer=report)
    except Exception as error:
        logger.warning(f"RAG evaluation failed: {error}")
        return unscored

    return {
        "context_relevance": verdicts["context_relevance"].get("score"),
        "groundedness": verdicts["groundedness"].get("score"),
        "answer_relevance": verdicts["answer_relevance"].get("score"),
        "overall_score": verdicts["overall_score"],
    }


@app.websocket("/ws/research")
async def research_websocket(websocket: WebSocket) -> None:
    """Stream a run over a WebSocket.

    Client sends: {"query": "research question", "max_iterations": 3}
    Server sends one {"type": "agent_update", "agent", "data", "step"} per
    finished agent step ("step" is the trace entry), then {"type": "complete"}.
    """
    await websocket.accept()
    logger.info("WebSocket connection accepted")
    try:
        message = await websocket.receive_json()
        query = message.get("query")
        max_iterations = message.get("max_iterations")
        validation_error = validate_websocket_request(query, max_iterations)
        if validation_error:
            await websocket.send_json({"type": "error", "message": validation_error})
            return

        logger.info(f"WebSocket research started: {query[:100]}...")
        state = None
        async for agent_name, _update, state in run_research_streaming(query, max_iterations=max_iterations):
            await websocket.send_json(create_agent_update(agent_name, state))

        if state:
            await websocket.send_json(create_complete_message(state))
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as error:
        logger.exception(f"WebSocket error: {error}")
        await send_error_quietly(websocket, str(error))
    finally:
        await close_quietly(websocket)


def validate_websocket_request(query: Any, max_iterations: Any) -> str | None:
    """Return an error message, or None when the request is valid."""
    if not query:
        return "Missing 'query' field"

    is_valid_iterations = (
        max_iterations is None
        or (isinstance(max_iterations, int) and MIN_ITERATIONS <= max_iterations <= MAX_ITERATIONS)
    )
    if not is_valid_iterations:
        return f"'max_iterations' must be an integer from {MIN_ITERATIONS} to {MAX_ITERATIONS}"
    return None


def create_agent_update(agent_name: str, state: dict) -> dict[str, Any]:
    trace_steps = state.get("trace", [])
    return {
        "type": "agent_update",
        "agent": agent_name,
        "timestamp": datetime.now().isoformat(),
        "data": {
            "current_agent": state.get("current_agent"),
            "iteration": state.get("iteration_count", 0),
            "approved": state.get("approved", False),
            "has_report": bool(state.get("draft_report")),
        },
        "step": trace_steps[-1] if trace_steps else None,
    }


def create_complete_message(state: dict) -> dict[str, Any]:
    citations = state.get("citations", [])
    return {
        "type": "complete",
        "data": {
            "report": select_report(state),
            "approved": state.get("approved", False),
            "iterations": state.get("iteration_count", 0),
            "citations_count": len(citations),
            "citations": citations,
            "errors": state.get("errors", []),
        },
    }


async def send_error_quietly(websocket: WebSocket, message: str) -> None:
    """The socket may already be closed; a failed send is not worth another error."""
    try:
        await websocket.send_json({"type": "error", "message": message})
    except Exception:
        logger.debug("Could not send error over a closed WebSocket")


async def close_quietly(websocket: WebSocket) -> None:
    try:
        await websocket.close()
    except Exception:
        logger.debug("WebSocket was already closed")


if __name__ == "__main__":
    import uvicorn

    api_config = get_config().api
    uvicorn.run("src.api.main:app", host=api_config.host, port=api_config.port, reload=api_config.reload)
