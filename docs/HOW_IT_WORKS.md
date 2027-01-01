# How the agents coordinate

How the five agents work together on one research question. Each section points to the file that implements it.

## The short version

The system is a LangGraph `StateGraph` with five nodes. The nodes never call each other. Each one reads a shared state dictionary, does its job, and returns the fields it changed. LangGraph merges those fields into the state and moves to the next node.

The first four steps are a fixed pipeline: planner, researcher, analyst, synthesizer. Then comes the only decision point: the critic reviews the draft, and `should_revise` either ends the run or sends the draft back to the synthesizer with the critic's revision requests. Only the writing is repeated, never the research.

In one sentence: "It's a supervisor-free pipeline with a single reflection loop, where agents coordinate through typed shared state instead of messages, and a critic decides when the report is good enough."

## The graph

```mermaid
flowchart LR
    start([query]) --> planner
    planner -->|research_plan| researcher
    researcher -->|web_results, scraped_content| analyst
    analyst -->|analysis_results| synthesizer
    synthesizer -->|draft_report, citations| critic
    critic -->|should_revise| decision{approved?}
    decision -->|"no, with revision_requests,<br/>and drafts < max_iterations"| synthesizer
    decision -->|"yes, or drafts = max_iterations,<br/>or no requests"| done([final_report])
```

The graph is built in `src/graph/workflow.py` (`create_research_graph`).

## What each agent does

The planner (`src/agents/planner.py`) is an LLM call at temperature 0. It turns the user's question into a JSON list of three to six tasks. Each task has a `type` of `web_search` or `data_analysis`, a `query`, and a priority. The list is capped by `max_research_tasks + max_analysis_tasks` in `config/config.yaml`. If the LLM returns text that is not valid JSON, the planner falls back to a single `web_search` task with the original question, and records the parse error.

The researcher (`src/agents/researcher.py`) makes no LLM call. It filters the plan for `web_search` tasks, runs each query through Tavily (`src/tools/web_search.py`), and scrapes the top result of each query (`src/tools/web_scraper.py`). It writes `web_results` and `scraped_content`. A failed search is logged in `errors` and the loop moves on to the next query, so one bad query does not stop the run.

The analyst (`src/agents/analyst.py`) filters the plan for `data_analysis` tasks. If there are none, it returns immediately. For each task, it sends the task and a summary of the first five web results to the LLM, extracts the Python code block from the reply, and runs it in a restricted sandbox (`src/tools/python_repl.py`). The sandbox allows a short list of built-ins plus `numpy`, `pandas`, `statistics`, `math` and `json`, and has no `import`, file or network access. The printed output becomes the analysis result.

The synthesizer (`src/agents/synthesizer.py`) writes the report. It numbers the first ten web results as sources `[1]` to `[10]`, adds the analysis results, and asks the LLM for a markdown report with IEEE-style citations that use those numbers. It also builds the `citations` list from the same ten sources, so the numbers in the text and the reference list match. It increments `iteration_count` every time it runs, so `iteration_count` is the number of drafts written. When `revision_requests` is not empty, the synthesizer adds them to the prompt, and then clears them.

The critic (`src/agents/critic.py`) is an LLM call at temperature 0 that compares the draft with the same numbered sources. It returns JSON with `approved`, a groundedness score, a citation coverage score, a list of issues, and a list of concrete `revision_requests`. The prompt tells it to approve only when groundedness is at least 0.85, citation coverage is at least 0.70, and there are no high-severity issues.

## How information moves between agents

Agents share one typed dictionary, `AgentState`, defined in `src/graph/state.py`. Each node returns only the keys it changed. LangGraph merges that partial update into the state before the next node runs. None of the fields the agents write use a reducer, so the last writer wins.

| Field | Written by | Read by |
| --- | --- | --- |
| `query` | caller | all agents |
| `research_plan` | planner | researcher, analyst |
| `web_results`, `scraped_content` | researcher | analyst, synthesizer, critic |
| `analysis_results` | analyst | synthesizer |
| `draft_report`, `citations` | synthesizer | critic |
| `revision_requests` | critic (set), synthesizer (cleared) | synthesizer, `should_revise` |
| `approved`, `quality_assessment`, `final_report` | critic | `should_revise`, API |
| `iteration_count` | synthesizer | critic, `should_revise` |
| `max_iterations` | caller | critic, `should_revise` |
| `errors`, `agent_interactions` | every agent appends | API, trace |
| `trace` | the `traced()` wrapper | API, CLI |

Each agent can be tested on its own by handing it a dictionary, and the whole run is one object you can log or replay.

## The revision loop and when it stops

After every critic run, `should_revise(state)` in `src/graph/workflow.py` checks, in order:

1. If `approved` is true, the run ends.
2. If `iteration_count >= max_iterations`, the run ends. Because the synthesizer counts drafts, `max_iterations = 3` means at most three drafts.
3. If there are `revision_requests`, the run goes back to the synthesizer. Otherwise it ends.

The limit can be set per request (`max_iterations` in the POST body or the WebSocket message, `--max-iterations` in the CLI) and falls back to `agents.max_iterations` in the config.

When the limit is reached without approval, the critic delivers the last draft as `final_report` and leaves `approved` false.

## What happens when something fails

Errors are raised where the problem is found and caught at one boundary per agent: the node function. A missing key raises `MissingApiKeyError` in `src/utils/config.py`, and an LLM reply that is not the JSON the prompt asked for raises `LLMResponseFormatError` in `src/utils/llm_json.py` (both in `src/errors.py`). The node function catches them and returns a normal state update with the error added to `errors`. The graph never sees an exception from an agent, so a failure turns into a weaker report instead of a crash.

| Failure | What the agent does | Effect on the run |
| --- | --- | --- |
| Planner returns invalid JSON | One `web_search` task with the original question | Run continues with less focused research |
| Planner LLM call fails | Empty plan | Researcher and analyst do nothing; synthesizer writes from no sources |
| A Tavily search fails | Skips that query, logs the error | Other queries still run |
| Analyst code raises | Keeps the output so far and the traceback | Synthesizer sees the failure in the analysis text |
| Synthesizer LLM call fails | Keeps the previous draft and still counts the round | Critic sees no draft and asks again, until `max_iterations` |
| Critic returns invalid JSON or fails | Delivers the draft with `approved = false` and no requests | `should_revise` ends the run |

Counting a failed synthesizer round matters. Without it, a synthesizer that keeps failing would bounce between the critic ("no draft") and itself until LangGraph's recursion limit raised an error.

## Streaming and traces

`run_research_streaming()` uses LangGraph's `astream`, which yields one event per finished node. In its default mode each event holds only that node's update, so the function merges every update into a running copy of the state and yields `(agent_name, update, state_so_far)`. The WebSocket endpoint sends one `agent_update` message per step and a `complete` message with the report and citations at the end.

Every node is wrapped by `traced()` in `src/graph/tracing.py` when the graph is built. The wrapper records how long the node took, a short summary of what it read from the state, the action it reported, its tool calls (searches, scrapes, sandbox runs) and any new errors. `build_trace()` turns the final state into one JSON document. You can get it from the CLI with `--trace run.json` or from the API with `"include_trace": true`.

## Where the quality scores come from

There are two separate evaluations.

The critic's scores are part of the loop. They come from one LLM review of the draft and they decide whether the draft is revised.

The RAG triad scores (context relevance, groundedness, answer relevance in `src/evaluation/rag_triad.py`) are computed by the API after the graph has finished, when `include_evaluation` is true. They are reported to the UI and never change the report. The overall score is a weighted average with groundedness counting double, defined once in `calculate_overall_score()`. A judge call that fails gives `None` instead of 0.0, so the UI shows "not scored" rather than a score nobody measured. The citation coverage in `src/evaluation/custom_metrics.py` is a regular-expression count of sentences that contain a citation.

## How the code is organized

Each agent module has the same shape. A docstring at the top says which state fields it reads and writes. The node function (`planner_node`, `critic_node`, ...) is first and is the only place that catches errors. The helpers it calls come after it, in the order they are used. Logic that every agent needs lives in `src/agents/common.py`: `record_interaction()` builds the log entry, `append_errors()` extends the error list, and `ask_llm()` fills a prompt and returns the reply text. The planner, critic and RAG triad all parse LLM JSON with the same `parse_json_object()`, so they accept the same reply formats.

The frontend is a Vite + React + TypeScript single-page app in `frontend/`. Pages live in `frontend/src/pages/<Page>/` with their own `components/` folder; only components used on more than one page sit in `frontend/src/components/`. Every API call goes through `httpService` in `frontend/src/services/http/`, which uses `fetch`, checks `response.ok`, throws an `HttpError`, and maps the API's snake_case JSON to camelCase types in one place. Saved runs go through `frontend/src/services/storage/researchHistory.ts`. Components read data through hooks in `frontend/src/hooks/` built on TanStack Query. Every label is in `frontend/src/locales/en.ts` and `id.ts`, so the language switch covers the whole UI. The visual system (tokens, type, components, states) is described in `frontend/DESIGN.md`.

The report text comes from an LLM that read scraped web pages, so the frontend treats it as untrusted. `frontend/src/utils/markdown.ts` parses it into plain data (headings, paragraphs, lists, bold, code and `[N]` citations) and React renders that data as text, which escapes any HTML. Source links are rendered only for `http` and `https` URLs.

## Design choices and their trade-offs

A fixed pipeline is easy to reason about and cheap to run, because every question costs the same number of LLM calls plus revisions. The cost is flexibility: the planner cannot ask for more research after it has seen the results, and the critic can only send work back to the synthesizer. A natural next step would be a conditional edge from the critic to the researcher when the issue is missing evidence rather than missing citations.

The researcher uses no LLM, which keeps it fast and deterministic. The trade-off is that raw search snippets go straight into the synthesizer prompt, so prompt size grows with the number of results (it is capped at ten sources of 500 characters each).

The critic fails open: when it cannot produce a review, the user still gets the draft, marked as unapproved. Failing closed would return nothing whenever the critic's LLM call has a problem.

Agents coordinate through state, not messages. LangGraph supports message passing (`messages` with the `add_messages` reducer is in the state for compatibility), but typed fields make each agent's contract explicit and easy to test.

## Questions you should be ready for

"Why does the critic loop back to the synthesizer and not to the researcher?" Most review failures in practice are missing or wrong citations, which the synthesizer can fix with the sources it already has. Looping to research would repeat paid API calls. Adding a research loop for "missing evidence" issues is a reasonable extension.

"How do you stop infinite loops?" With `max_iterations`, counted in drafts, checked in both the critic and `should_revise`, and by counting failed synthesizer rounds. LangGraph's recursion limit (25 steps by default) is a last safety net that the normal settings never reach.

"How do you test an LLM system?" Replace the LLM with a scripted fake per agent and the web tools with canned results, then run the real graph and check the order of agents, what each prompt contained, the loop and its limits, and every failure path. Tests that call real APIs stay separate and run only when keys are present. The frontend's pure functions (markdown parsing, time and text helpers, history storage) get unit tests. This project's test files are kept out of the public repository.

"Is the Python sandbox safe?" It is a restricted `exec` with a whitelist of built-ins and no `import`. That blocks casual misuse, but it is not a security boundary: restricted `exec` in CPython can be escaped. For untrusted users it should run in a separate process or container with a timeout. The `timeout` in the config is currently not enforced.

"What would you change for production?" Enforce the sandbox timeout, run independent web searches concurrently with `asyncio.gather`, restrict CORS to the frontend's domain, persist runs with a real checkpointer, and wire the React frontend to the WebSocket endpoint (it currently uses the blocking POST endpoint).
