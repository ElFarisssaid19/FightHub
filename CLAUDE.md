# FightHub: project rules for Claude Code

FightHub manages combat sports tournaments (kickboxing, boxing, MMA) for Moroccan clubs.
Monorepo: `backend/` (Laravel 13 API, Sanctum SPA auth, Pest, Pint) and `frontend/`
(React + Vite, Tailwind CSS 4, React Router, TanStack Query, Vitest, ESLint, Prettier).
MySQL 8.4 and Adminer run in Docker (`docker-compose.yml`).

When working in `backend/`, also follow `backend/CLAUDE.md` (Laravel Boost guidelines) and
the skills in `backend/.claude/skills`. The Laravel Boost MCP server is configured in
`.mcp.json`: use its `search-docs` tool for Laravel ecosystem docs.

## Hard rules

- **No git commits or pushes.** Never run `git commit`, `git push`, `git rebase`,
  `git reset` (or anything that rewrites history). The user makes all commits.
- **No sudo, no system changes.** If something system-level is needed (PHP version or
  extension, apt package...), stop, give the exact Ubuntu commands, and wait.
- **No browser automation.** Do not install or use Playwright, Puppeteer, headless
  browsers or browser MCP servers. Verify with automated tests, `curl` and build output.
  The user checks the UI in their own browser.
- **Reuse running dev servers.** Before starting a server, check with `ss -ltn` whether
  ports 8010 / 5180 are already listening; if so, use them instead of starting duplicates.
  Only stop servers you started yourself.
- **Keep everything green.** `npm run test` and `npm run lint` (from the root) must pass
  after every change. Run `npm run build` when touching the frontend.
- `.env` files never go to git. Every `.env.example` keeps the same keys as its `.env`,
  with safe placeholder values.
- Run commands non-interactively (pass flags, e.g. `--no-interaction`).
- Use the latest stable versions and follow the current official docs, not memory.

## Team

From Phase 4 on, two developers work in parallel:

- **Said works in `frontend/`; the partner works in `backend/`.** Each Claude Code session
  stays in its own folder: a frontend session never modifies `backend/`, a backend session
  never modifies `frontend/` (reading the other side is fine). If the other side needs a
  change, say so and stop: do not make it yourself.
- **Contract first.** The API contract lives in `docs/contracts/` (one file per phase, e.g.
  `docs/contracts/phase-4.md`) and is the source of truth for both sides. Any API change (new
  endpoint, field, status code, message, business rule) is written there first and agreed by
  both developers before it is implemented. Never implement or rely on behaviour that the
  contract does not describe; if the contract is unclear or wrong, propose an edit to it.
- **Branches:** `feat/phase-N-frontend` and `feat/phase-N-backend`, merged into `main`
  through pull requests, **backend first**; the frontend branch is then updated from `main`
  and merged. Until the backend is merged, the frontend builds and tests against the JSON
  examples of the contract.
- When the backend of a phase is merged, its endpoints are copied into `docs/api.md`; the
  contract file stays as the record of what was agreed.

## Ports (do not clash with other local projects)

| Service       | URL / port                         |
| ------------- | ---------------------------------- |
| Laravel API   | http://localhost:8010              |
| Vite (React)  | http://localhost:5180              |
| MySQL         | 127.0.0.1:3310                     |
| Adminer       | http://localhost:8084              |

Taken by other projects: 3306, 3307, 3308, 8000, 8081, 8082, 8083, 5173. Vite uses
`strictPort`, so it fails instead of moving to another port.
Always open the app as `http://localhost:5180` (not `127.0.0.1`): Sanctum cookies,
CORS and stateful domains are configured for `localhost`.

## Product conventions

- UI language: **French** (all user-facing text, validation messages, API error messages).
  Backend locale `fr` (`backend/lang/fr`, `backend/lang/fr.json`).
- Timezone: **Africa/Casablanca** (`APP_TIMEZONE`). Laravel writes datetimes in the app
  timezone (no conversion), so stored values are Casablanca local time.
- API: JSON only. Every error (422, 401, 403, 404, 500...) is rendered as JSON
  (`backend/bootstrap/app.php`). Routes live in `backend/routes/api.php` under `/api`.
- Auth: Sanctum SPA cookie auth. The frontend uses `src/lib/api.js` (`withCredentials`,
  `withXSRFToken`, CSRF cookie fetched automatically before mutating requests).
- Frontend structure: `src/pages` (route pages), `src/components` (shared UI),
  `src/features/<feature>` (API calls + hooks per feature), `src/lib` (api, query client),
  `src/hooks` (generic hooks). Server state goes through TanStack Query.

## Commands (from the root)

- `npm run dev`: API (8010) + Vite (5180) together
- `npm run test`: Pest (backend) + Vitest (frontend)
- `npm run lint`: Pint `--test` + ESLint + Prettier `--check`
- `npm run format`: Pint + Prettier (write)
- `npm run build`: production build of the frontend
- `npm run db:up` / `npm run db:down`: Docker services
