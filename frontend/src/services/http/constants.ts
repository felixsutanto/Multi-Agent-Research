// Base URL of the FastAPI backend. Vite replaces import.meta.env at build
// time, so changing VITE_API_URL needs a new build.
export const HOST = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// A full run (five agents plus revisions) can take minutes on free tiers.
export const RESEARCH_TIMEOUT_MS = 10 * 60 * 1000;
