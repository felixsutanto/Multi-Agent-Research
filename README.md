---
title: Multi-Agent Research System
emoji: 🔬
colorFrom: blue
colorTo: purple
sdk: docker
pinned: false
license: mit
---

# Multi-Agent Research System

Five agents built on LangGraph turn one research question into a written report with numbered citations. A FastAPI backend runs the agents; a Vite + React frontend sends the question and shows the report, the run log and the quality scores.

## Features

Backend:
- Five agents: planner, researcher, analyst, synthesizer and critic.
- Web search with Tavily, plus scraping of the top result for each search task.
- A Python REPL with a limited set of builtins for the analyst's calculations. It is not a hard sandbox and has no enforced timeout yet.
- A critic that scores groundedness and citation coverage and sends the draft back until it passes or the round limit is reached.
- RAG Triad scores (context relevance, groundedness, answer relevance) for the final report.
- A JSON trace of every agent step: input, tool calls, output and timing.
- A WebSocket endpoint that streams each step. The UI does not use it yet; it calls `POST /research` and shows the run log when the run ends.

Frontend:
- The report rendered as text, never as HTML, with citation marks that link to their sources.
- Quality scores and the critic's approval status next to the report.
- Example questions, export to Markdown or PDF, and the last 10 runs saved in the browser.
- Light and dark modes, English and Indonesian. The design system is in [frontend/DESIGN.md](./frontend/DESIGN.md).

## How the agents work together

The agents are nodes in a LangGraph `StateGraph` (`src/graph/workflow.py`). They never call each other. Each agent reads a shared, typed state (`src/graph/state.py`), does its job and returns the fields it changed. The first four run in a fixed order; the critic then approves the draft or sends revision requests back to the synthesizer. Research is not repeated during revisions.

```mermaid
flowchart LR
    start([query]) --> planner
    planner -->|research_plan| researcher
    researcher -->|web_results| analyst
    analyst -->|analysis_results| synthesizer
    synthesizer -->|draft_report, citations| critic
    critic -->|should_revise| decision{approved?}
    decision -->|"no, with revision requests"| synthesizer
    decision -->|"yes, or max_iterations drafts"| done([final_report])
```

| Agent | What it does | Uses |
| :--- | :--- | :--- |
| Planner | Splits the question into 3 to 6 `web_search` and `data_analysis` tasks (JSON). | LLM |
| Researcher | Runs each `web_search` task and scrapes the top result. No LLM call. | Tavily, web scraper |
| Analyst | For each `data_analysis` task, asks the LLM for Python and runs it. Skipped when the plan has none. | LLM, Python REPL |
| Synthesizer | Writes the markdown report with citations `[1]`, `[2]` that match the numbered sources, and rewrites it when the critic asks. | LLM |
| Critic | Scores groundedness and citation coverage against the sources, then approves or lists revision requests. | LLM (JSON rubric) |

The loop stops when the critic approves, when the synthesizer has written `max_iterations` drafts (default 3, set per request from 1 to 5), or when the critic leaves no revision requests. A report that hits the limit is still returned, with `approved: false`.

[docs/HOW_IT_WORKS.md](./docs/HOW_IT_WORKS.md) covers the state fields, stopping rules, failure handling and common interview questions.

## Stack

| Part | Technology |
| :--- | :--- |
| API | FastAPI, Python 3.11 |
| Agents | LangGraph |
| LLM | Groq (Llama 3.3 70B) |
| Search | Tavily |
| Frontend | Vite, React 19, React Router, TanStack Query |
| Styling | Tailwind CSS v4 tokens and a few shadcn/ui primitives |

## Getting started

You need Node.js 22 or newer, Python 3.11 or newer, [uv](https://github.com/astral-sh/uv), a [Groq API key](https://console.groq.com) and a [Tavily API key](https://tavily.com).

```bash
git clone https://github.com/felixsutanto/multi-agent-research-system.git
cd multi-agent-research-system
```

Create `.env` in the root folder:

```env
GROQ_API_KEY=your_groq_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
```

Create `frontend/.env.local`. Vite reads it at build time and exposes only variables that start with `VITE_`:

```env
VITE_API_URL=http://localhost:7860
```

Start the API on `http://localhost:7860`:

```bash
python -m uv sync
python -m uv run python app.py
```

Start the frontend on `http://localhost:3000`:

```bash
cd frontend
npm install
npm run dev
```

Other frontend scripts are `npm run build`, `npm run lint` and `npm run format`.

To run one question without the server, use the CLI:

```bash
python main.py "How does LangGraph handle cycles between agents?" --max-iterations 2 --trace runs/langgraph.json
```

`--trace` writes one JSON entry per agent step. The API returns the same trace when the request body includes `"include_trace": true`.

## Quality checks

There are two. Inside the loop, the critic decides whether a draft needs another round: it approves at groundedness of at least 0.85 and citation coverage of at least 0.70 with no high-severity issues. After the run, the API scores the final report against the RAG Triad. These scores are only reported; they never trigger a revision.

| Metric | Target | Checks that |
| :--- | :--- | :--- |
| Context relevance | `> 0.80` | the sources match the question |
| Groundedness | `> 0.90` | the report's claims are backed by the sources |
| Answer relevance | `> 0.85` | the report answers the question |

The targets are in `config/config.yaml` under `evaluation`.

## Deployment

The backend runs on Hugging Face Spaces with the repository's `Dockerfile`, and the frontend on Vercel. See [DEPLOYMENT.md](./DEPLOYMENT.md).

## License

MIT. See [LICENSE](./LICENSE).
