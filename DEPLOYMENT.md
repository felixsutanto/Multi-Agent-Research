# Deployment

The backend runs in Docker on Hugging Face Spaces. The frontend is a static Vite build on Vercel.

## Backend on Hugging Face Spaces

1. Create a Space at [huggingface.co/new-space](https://huggingface.co/new-space) with the Docker SDK and the blank template. The free CPU tier is enough.
2. Add `GROQ_API_KEY` and `TAVILY_API_KEY` as secrets in the Space settings.
3. Push this repository to the Space. It builds the repository's `Dockerfile`, which runs `app.py` and serves the API on port 7860.

CORS currently allows every origin (`src/api/main.py`). Restrict it to your Vercel domain before real use.

## Backend in your own Docker host

```bash
docker build -t multi-agent-research-backend .
docker run -d -p 7860:7860 \
  -e GROQ_API_KEY="your_groq_key" \
  -e TAVILY_API_KEY="your_tavily_key" \
  multi-agent-research-backend
```

## Frontend on Vercel

1. Import the GitHub repository at [vercel.com/new](https://vercel.com/new).
2. Set Root Directory to `frontend`. Vercel then detects Vite; the build command is `npm run build` and the output directory is `dist`.
3. Set the Node.js version to 22.x.
4. Add `VITE_API_URL` with your backend's `https://` address, for example `https://felix2712-multi-agent-research.hf.space`.
5. Deploy.

`frontend/vercel.json` sends every path to `index.html`, so routes such as `/research` load on refresh. With the Vercel CLI, run `vercel` from the `frontend/` folder and add the variable with `vercel env add VITE_API_URL production`.

## Frontend on another static host

`npm run build` in `frontend/` writes a static site to `frontend/dist`. Any static host works if it serves `index.html` for unknown paths.

`VITE_API_URL` is read at build time. Set it before building; changing it later needs a new build.

## Environment variables

| Variable | Where | Purpose |
| :--- | :--- | :--- |
| `VITE_API_URL` | Frontend, at build time | Base URL of the API |
| `GROQ_API_KEY` | Backend | LLM calls |
| `TAVILY_API_KEY` | Backend | Web search |

## Checks after deploying

- The home page loads, and the theme and language switches work.
- One research query returns a report, a run log and sources. The run log fills in when the run ends, because the UI uses `POST /research` rather than the WebSocket endpoint.
- Copy, Markdown and PDF export work on the report.
- A finished run can be reopened from History.
- The pages work on a phone-sized screen.

## Troubleshooting

If the Vercel build fails, check that Root Directory is `frontend` and Node.js is 22.x, then clear the build cache and redeploy.

If research requests fail from the deployed site, check that `VITE_API_URL` starts with `https://` (an HTTPS page cannot call an HTTP API) and rebuild after changing it.

If the API returns errors or empty reports, check that `GROQ_API_KEY` and `TAVILY_API_KEY` are set on the backend host.
