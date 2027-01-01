# Quick start: deploy the frontend

1. Push the repository to GitHub.
2. In Vercel, import it with Root Directory `frontend` and Node.js 22.x.
3. Add `VITE_API_URL` with your backend's `https://` address.
4. Deploy.

To try the production build locally:

```bash
cd frontend
npm run build
npm run preview
```

It serves on `http://localhost:3000`. For local development, put `VITE_API_URL=http://localhost:7860` in `frontend/.env.local`.

[DEPLOYMENT.md](./DEPLOYMENT.md) covers the backend, other hosts, checks and troubleshooting.
