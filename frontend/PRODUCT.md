# Product

Multi-Agent Research takes one research question and returns a written report with numbered citations. Five agents built on LangGraph do the work in order: a planner, a researcher, an analyst, a synthesizer and a critic. The critic can send a draft back to the synthesizer, up to a round limit the user picks.

## Who uses it

The first audience is people reviewing this project: hiring managers and engineers who want to see how the agents coordinate and whether the output can be trusted. The second is anyone with a question that needs more than a search result, such as a policy change, a market, or a technical comparison.

## What the interface is for

This is an operate-and-read tool. A visitor should be able to ask a question within a few seconds of landing, wait without being misled about progress, and then read a long report comfortably and check where each claim came from.

## Principles

1. Evidence first. Citations, sources and the critic's verdict are the most visible things after the answer itself.
2. Say what is true about progress. The API answers once, at the end of a run, so the interface shows elapsed time and the agent order. It never pretends to know which agent is working.
3. One main action per screen. Home starts a run, the research page runs and reads, history reopens.
4. Calm by default. No decoration that competes with the report. Color marks actions, evidence and status, nothing else.
5. Bilingual. Every label exists in English and Indonesian, and switching language changes the whole interface.

## Constraints

The frontend is a static Vite build deployed on Vercel; the FastAPI backend runs on Hugging Face Spaces. History lives in the browser's localStorage (the last 10 runs). The app must work with a keyboard and a screen reader, in light and dark mode, and on a 360px wide phone.
