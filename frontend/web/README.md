# Skillora Web workspace

This React/Vite app provides role-selection previews for Support Officer, Administrator, and Company. The previews do not authenticate users or grant permissions.

Run `npm run web` from `frontend/`. The Vite proxy forwards `/api` requests to `http://localhost:8080` by default. Configure a different target with `API_PROXY_TARGET` in `.env`; configure the API base with `VITE_API_BASE_URL`.

The feature-specific workspaces belong under `src/features`, and reusable Web-only components belong under `src/components`. Put platform-neutral JavaScript in `../shared`.
