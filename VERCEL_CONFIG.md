# Vercel settings

| Setting | Value |
| :--- | :--- |
| Root Directory | `frontend` |
| Framework | Vite (detected) |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js | 22.x |
| Environment variable | `VITE_API_URL=https://felix2712-multi-agent-research.hf.space` |

Only the `frontend/` folder is built; the backend runs on Hugging Face Spaces. `frontend/vercel.json` sends every path to `index.html` so client-side routes load on refresh.
