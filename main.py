"""Command-line entry point for the multi-agent research system.

Runs the same LangGraph workflow that the API uses, without starting a server.

Examples:
    python main.py "How does LangGraph handle cycles between agents?"
    python main.py "Compare PostgreSQL and MongoDB" --max-iterations 2 --trace runs/pg-vs-mongo.json
    python main.py "What is RAG?" --report-only > report.md

Needs GROQ_API_KEY (or OPENAI_API_KEY) and TAVILY_API_KEY in the environment
or in a .env file. See .env.example.

To start the HTTP/WebSocket API instead, run: python app.py
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import sys

from src.graph.tracing import build_trace, write_trace
from src.graph.workflow import run_research_streaming


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run the five-agent research workflow on one question.",
    )
    parser.add_argument("query", help="The research question")
    parser.add_argument(
        "--max-iterations",
        type=int,
        default=None,
        help="Drafts the synthesizer may write before the run stops (default: config/config.yaml)",
    )
    parser.add_argument(
        "--trace",
        metavar="PATH",
        help="Write the step-by-step run trace as JSON to PATH",
    )
    parser.add_argument(
        "--quiet",
        action="store_true",
        help="Do not print a line per agent step",
    )
    parser.add_argument(
        "--report-only",
        action="store_true",
        help="Print only the final report (useful with shell redirection)",
    )
    args = parser.parse_args(argv)
    if args.max_iterations is not None and args.max_iterations < 1:
        parser.error("--max-iterations must be 1 or more")
    return args


def describe_step(step: dict) -> str:
    """One readable line per trace step."""
    seconds = step.get("duration_ms", 0) / 1000
    line = (
        f"[{step['step']:>2}] {step['agent']:<11} round {step['iteration']}"
        f"  {seconds:5.1f}s  {step['action']}"
    )
    if step.get("next"):
        line += f" -> {step['next']}"
    if step.get("errors"):
        line += f"  ({len(step['errors'])} error(s))"
    return line


async def run(args: argparse.Namespace) -> int:
    state: dict = {}
    async for _agent, _update, state in run_research_streaming(
        args.query, max_iterations=args.max_iterations
    ):
        if not args.quiet and not args.report_only:
            steps = state.get("trace", [])
            if steps:
                print(describe_step(steps[-1]), file=sys.stderr, flush=True)

    report = state.get("final_report") or state.get("draft_report", "")

    if args.trace:
        path = write_trace(build_trace(state), args.trace)
        if not args.report_only:
            print(f"\nTrace written to {path}", file=sys.stderr)

    if not args.report_only:
        status = "approved" if state.get("approved") else "NOT approved by the critic"
        print(
            f"\nFinished after {state.get('iteration_count', 0)} draft(s), {status}.",
            file=sys.stderr,
        )
        for error in state.get("errors", []):
            print(f"  error: {error}", file=sys.stderr)
        print("", file=sys.stderr)

    print(report or "(no report was produced)")
    return 0 if report else 1


def send_logs_to_stderr() -> None:
    """The project's loggers write to stdout; move them so stdout holds only the report."""
    for logger in [logging.getLogger(), *logging.Logger.manager.loggerDict.values()]:
        for handler in getattr(logger, "handlers", []):
            if isinstance(handler, logging.StreamHandler) and handler.stream is sys.stdout:
                handler.setStream(sys.stderr)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    send_logs_to_stderr()
    return asyncio.run(run(args))


if __name__ == "__main__":
    raise SystemExit(main())
